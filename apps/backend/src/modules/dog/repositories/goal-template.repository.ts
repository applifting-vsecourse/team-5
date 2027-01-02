import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { recordClientActivity } from '@/modules/billing/repositories/trainer-activity.repository';
import { Goal } from '@/modules/dog/domain/goal';
import {
  countTemplateContent,
  GoalTemplateContent,
  parseGoalTemplateContent,
  sameDisciplineName,
  SnapshotTraining,
} from '@/modules/dog/domain/goal-template-content';
import { Injectable, NotFoundException } from '@nestjs/common';

const withAuthor = {
  createdBy: { select: { id: true, name: true } },
} as const;

const templateInclude = {
  discipline: { select: { id: true, name: true } },
} as const;

type TemplateRow = Prisma.GoalTemplateGetPayload<{
  include: typeof templateInclude;
}>;

export type GoalTemplateSummary = {
  id: string;
  title: string;
  disciplineId: string;
  discipline: string;
  trainingCount: number;
  stepCount: number;
  updatedAt: Date;
};

export type GoalTemplateRecord = GoalTemplateSummary & {
  content: GoalTemplateContent;
};

export type TemplateClash = { id: string; title: string };

@Injectable()
export class GoalTemplateRepository {
  constructor(private readonly prisma: PrismaService) {}

  async activeDisciplineNames(dogId: string): Promise<string[]> {
    const rows = await this.prisma.dogDiscipline.findMany({
      where: { dogId, isArchived: false },
      include: { discipline: { select: { name: true } } },
    });
    return rows.map((row) => row.discipline.name);
  }

  async trainingsOf(goalId: string): Promise<SnapshotTraining[]> {
    const trainings = await this.prisma.goalTraining.findMany({
      where: { goalId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: {
        steps: { orderBy: [{ position: 'asc' }, { id: 'asc' }] },
      },
    });
    return trainings.map((training) => ({
      title: training.title,
      position: training.position,
      isArchived: training.isArchived,
      steps: training.steps.map((step) => ({
        id: step.id,
        parentId: step.parentId,
        position: step.position,
        title: step.title,
        durationMinutes: step.durationMinutes,
        instruction: step.instruction,
        criterion: step.criterion,
      })),
    }));
  }

  async listForTrainer(
    trainerId: string,
    disciplineName?: string,
  ): Promise<GoalTemplateSummary[]> {
    const rows = await this.prisma.goalTemplate.findMany({
      where: {
        trainerId,
        ...(disciplineName
          ? {
              discipline: {
                name: { equals: disciplineName.trim(), mode: 'insensitive' },
              },
            }
          : {}),
      },
      include: templateInclude,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toSummary);
  }

  async listForDog(
    trainerId: string,
    activeDisciplineNames: string[],
  ): Promise<GoalTemplateSummary[]> {
    const names = activeDisciplineNames
      .map((name) => name.trim())
      .filter(Boolean);
    if (names.length === 0) return [];
    const rows = await this.prisma.goalTemplate.findMany({
      where: {
        trainerId,
        OR: names.map((name) => ({
          discipline: { name: { equals: name, mode: 'insensitive' } },
        })),
      },
      include: templateInclude,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
    });
    return rows
      .filter((row) =>
        names.some((name) => sameDisciplineName(name, row.discipline.name)),
      )
      .map(toSummary);
  }

  async findOwned(
    trainerId: string,
    templateId: string,
  ): Promise<GoalTemplateRecord | null> {
    const row = await this.prisma.goalTemplate.findFirst({
      where: { id: templateId, trainerId },
      include: templateInclude,
    });
    return row ? toRecord(row) : null;
  }

  async save(data: {
    trainerId: string;
    disciplineId: string;
    disciplineName: string;
    title: string;
    content: GoalTemplateContent;
    replaceTemplateId?: string;
  }): Promise<{ template: GoalTemplateRecord } | { clash: TemplateClash }> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`goal-template:${data.trainerId}`}))`;
      const clash = await tx.goalTemplate.findFirst({
        where: {
          trainerId: data.trainerId,
          title: { equals: data.title, mode: 'insensitive' },
          discipline: {
            name: { equals: data.disciplineName.trim(), mode: 'insensitive' },
          },
          ...(data.replaceTemplateId
            ? { id: { not: data.replaceTemplateId } }
            : {}),
        },
        select: { id: true, title: true },
      });
      if (clash) return { clash };

      if (data.replaceTemplateId) {
        const owned = await tx.goalTemplate.findFirst({
          where: { id: data.replaceTemplateId, trainerId: data.trainerId },
          select: { id: true },
        });
        if (!owned) throw new NotFoundException('Goal template not found');
        const updated = await tx.goalTemplate.update({
          where: { id: data.replaceTemplateId },
          data: {
            title: data.title,
            content: data.content as Prisma.InputJsonValue,
          },
          include: templateInclude,
        });
        return { template: toRecord(updated) };
      }

      const created = await tx.goalTemplate.create({
        data: {
          trainerId: data.trainerId,
          disciplineId: data.disciplineId,
          title: data.title,
          content: data.content as Prisma.InputJsonValue,
        },
        include: templateInclude,
      });
      return { template: toRecord(created) };
    });
  }

  private async findOrCreateDiscipline(
    tx: Prisma.TransactionClient,
    name: string,
  ): Promise<{ id: string; name: string }> {
    const trimmed = name.trim();
    const exact = await tx.discipline.findUnique({
      where: { name: trimmed },
    });
    if (exact) return exact;
    const match = await tx.discipline.findFirst({
      where: { name: { equals: trimmed, mode: 'insensitive' } },
    });
    if (match) return match;
    try {
      return await tx.discipline.create({ data: { name: trimmed } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const created = await tx.discipline.findFirst({
          where: { name: { equals: trimmed, mode: 'insensitive' } },
        });
        if (created) return created;
      }
      throw error;
    }
  }

  async replaceOwned(data: {
    trainerId: string;
    templateId: string;
    disciplineName: string;
    title: string;
    content: GoalTemplateContent;
  }): Promise<{ template: GoalTemplateRecord } | { clash: TemplateClash }> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`goal-template:${data.trainerId}`}))`;
      const owned = await tx.goalTemplate.findFirst({
        where: { id: data.templateId, trainerId: data.trainerId },
        select: { id: true },
      });
      if (!owned) {
        throw new NotFoundException('Goal template not found');
      }
      const clash = await tx.goalTemplate.findFirst({
        where: {
          trainerId: data.trainerId,
          id: { not: data.templateId },
          title: { equals: data.title, mode: 'insensitive' },
          discipline: {
            name: { equals: data.disciplineName.trim(), mode: 'insensitive' },
          },
        },
        select: { id: true, title: true },
      });
      if (clash) return { clash };
      const discipline = await this.findOrCreateDiscipline(
        tx,
        data.disciplineName,
      );
      const updated = await tx.goalTemplate.update({
        where: { id: data.templateId },
        data: {
          title: data.title,
          disciplineId: discipline.id,
          content: data.content as Prisma.InputJsonValue,
        },
        include: templateInclude,
      });
      return { template: toRecord(updated) };
    });
  }

  async deleteOwned(trainerId: string, templateId: string): Promise<boolean> {
    const removed = await this.prisma.goalTemplate.deleteMany({
      where: { id: templateId, trainerId },
    });
    return removed.count === 1;
  }

  // A new goal with active trainings and steps. No deadline, logs or schedule.
  async copyOntoDog(
    data: {
      dogId: string;
      createdById: string;
      title: string;
      disciplineName: string;
      content: GoalTemplateContent;
    },
    activity?: ClientActivity,
  ): Promise<Goal> {
    return this.prisma.$transaction(async (tx) => {
      const goal = await tx.trainingGoal.create({
        data: {
          dogId: data.dogId,
          createdById: data.createdById,
          title: data.title,
          discipline: data.disciplineName,
          principle: data.content.principle,
          criterion: data.content.criterion,
        },
        include: withAuthor,
      });

      const activeTrainings = data.content.trainings.filter(
        (training) => !training.isArchived,
      );
      for (const [trainingIndex, training] of activeTrainings.entries()) {
        const createdTraining = await tx.goalTraining.create({
          data: {
            goalId: goal.id,
            title: training.title,
            position: trainingIndex,
          },
        });
        for (const [stepIndex, step] of training.steps.entries()) {
          const createdStep = await tx.planBlock.create({
            data: {
              goalId: goal.id,
              trainingId: createdTraining.id,
              position: stepIndex,
              title: step.title,
              durationMinutes: step.durationMinutes,
              instruction: step.instruction,
              criterion: step.criterion,
            },
          });
          for (const [subIndex, subStep] of step.subSteps.entries()) {
            await tx.planBlock.create({
              data: {
                goalId: goal.id,
                trainingId: createdTraining.id,
                parentId: createdStep.id,
                position: subIndex,
                title: subStep.title,
                durationMinutes: subStep.durationMinutes,
                instruction: subStep.instruction,
                criterion: subStep.criterion,
              },
            });
          }
        }
      }

      await recordClientActivity(tx, activity);
      return goal;
    });
  }
}

function toSummary(row: TemplateRow): GoalTemplateSummary {
  const content = parseGoalTemplateContent(row.content);
  return summaryFrom(row, content);
}

function toRecord(row: TemplateRow): GoalTemplateRecord {
  const content = parseGoalTemplateContent(row.content);
  return { ...summaryFrom(row, content), content };
}

function summaryFrom(
  row: TemplateRow,
  content: GoalTemplateContent,
): GoalTemplateSummary {
  const counts = countTemplateContent(content);
  return {
    id: row.id,
    title: row.title,
    disciplineId: row.disciplineId,
    discipline: row.discipline.name,
    trainingCount: counts.trainingCount,
    stepCount: counts.stepCount,
    updatedAt: row.updatedAt,
  };
}
