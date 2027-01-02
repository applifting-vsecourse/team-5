import { PrismaService } from '@/core/prisma/prisma.service';
import {
  FocusLevel,
  GoalStatus,
  MistakeLevel,
  SleepQuality,
  TrainingEnvironment,
  TrainingStatus,
  WorkoutLog,
  WorkoutStatus,
} from '@/generated/prisma/client';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { recordClientActivity } from '@/modules/billing/repositories/trainer-activity.repository';
import { canScheduleTrainingAgain } from '@/modules/dog/domain/hierarchy';
import {
  ScheduledTraining,
  ScheduledTrainingDetail,
  WeekTraining,
} from '@/modules/dog/domain/scheduled-training';
import { walkOrder } from '@/modules/dog/domain/step-order';
import { Injectable } from '@nestjs/common';
import {
  lockEditableGoal,
  planOrder,
  resolveTraining,
} from './hierarchy.repository';
import { recordMessageReply } from './training-reply.repository';

@Injectable()
export class ScheduledTrainingRepository {
  constructor(private readonly prisma: PrismaService) {}

  // The week is the owner's own view (#72): trainings of their active dogs
  // and active goals (#69). A trainer sees clients elsewhere, not here.
  async getOwnerTrainingsBetween(
    ownerId: string,
    from: Date,
    to: Date,
  ): Promise<WeekTraining[]> {
    const rows = await this.prisma.scheduledTraining.findMany({
      where: {
        date: { gte: from, lte: to },
        dog: { ownerId, isArchived: false },
        goal: { status: GoalStatus.ACTIVE },
      },
      include: {
        workoutLog: { select: { id: true, successRate: true } },
        dog: {
          select: { id: true, name: true, color: true, isArchived: true },
        },
        goal: {
          select: {
            id: true,
            title: true,
            discipline: true,
            status: true,
            disciplineEntity: { select: { isArchived: true } },
            sessions: {
              where: { isArchived: false },
              select: { id: true },
              orderBy: [...planOrder],
            },
          },
        },
        training: {
          select: {
            id: true,
            title: true,
            isArchived: true,
            steps: {
              select: {
                id: true,
                parentId: true,
                position: true,
                title: true,
                durationMinutes: true,
              },
              orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
            },
          },
        },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((row) => ({
      ...row,
      canScheduleAgain: canScheduleTrainingAgain({
        goalId: row.goalId,
        trainingId: row.trainingId,
        dog: row.dog,
        goal: row.goal,
        training: row.training,
      }),
      dog: {
        id: row.dog.id,
        name: row.dog.name,
        color: row.dog.color,
      },
      training: {
        ...row.training,
        position: Math.max(
          0,
          row.goal.sessions.findIndex(
            (session) => session.id === row.training.id,
          ),
        ),
        total: row.goal.sessions.length,
      },
      goal: {
        ...row.goal,
        blocks: walkOrder(row.training.steps).map((step) => ({
          id: step.id,
          title: step.title,
          durationMinutes: step.durationMinutes,
        })),
      },
    }));
  }

  async getTrainingsByGoalId(goalId: string): Promise<ScheduledTraining[]> {
    return this.prisma.scheduledTraining.findMany({
      where: { goalId },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getTrainingById(id: string): Promise<ScheduledTrainingDetail | null> {
    const row = await this.prisma.scheduledTraining.findUnique({
      where: { id },
      include: {
        dog: {
          select: {
            id: true,
            name: true,
            color: true,
            ownerId: true,
            shares: {
              select: { id: true, trainerId: true },
            },
          },
        },
        goal: { select: { id: true, title: true } },
        training: {
          select: {
            id: true,
            title: true,
            steps: {
              select: {
                id: true,
                parentId: true,
                position: true,
                title: true,
                instruction: true,
                criterion: true,
                durationMinutes: true,
              },
              orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
            },
          },
        },
      },
    });
    if (!row) return null;
    return {
      ...row,
      goal: {
        ...row.goal,
        // Practice order is parts-then-whole (#67).
        blocks: walkOrder(row.training.steps),
      },
    };
  }

  // A goal can be practised on many days. Only a duplicate planned session
  // for the same day is refused (including concurrent double submissions).
  // A transaction alone does not stop two quick clicks: under READ COMMITTED
  // both would see "nothing planned" and insert. Locking the goal row first
  // makes concurrent requests for the same goal wait for each other, so the
  // second one sees the first one's training.
  async createPlannedTraining(
    data: {
      trainingId?: string;
      goalId: string;
      dogId: string;
      createdById: string;
      date: Date;
    },
    activity?: ClientActivity,
  ): Promise<ScheduledTraining | null> {
    return this.prisma.$transaction(async (tx) => {
      const training = await resolveTraining(tx, data.goalId, data.trainingId);

      const planned = await tx.scheduledTraining.findFirst({
        where: {
          trainingId: training.id,
          date: data.date,
          status: TrainingStatus.PLANNED,
        },
        select: { id: true },
      });
      if (planned) return null;

      const created = await tx.scheduledTraining.create({
        data: {
          training: { connect: { id: training.id } },
          goal: { connect: { id: data.goalId } },
          dog: { connect: { id: data.dogId } },
          createdBy: { connect: { id: data.createdById } },
          date: data.date,
        },
      });
      await recordClientActivity(tx, activity);
      return created;
    });
  }

  // Returns null when the training is no longer planned. The status check is
  // part of the update itself, so a training completed in the meantime
  // (e.g. on another device) is never moved. A goal is practised on many
  // days but at most once a day: 'day-taken' when it already has a planned
  // training on the new day. The goal row is locked like when planning (#71),
  // so a move and a new plan for the same day cannot both get through, and a
  // goal that is no longer editable (#351) refuses the move with 409.
  async movePlannedTraining(
    id: string,
    goalId: string,
    date: Date,
  ): Promise<ScheduledTraining | 'day-taken' | null> {
    return this.prisma.$transaction(async (tx) => {
      await lockEditableGoal(tx, goalId);

      const current = await tx.scheduledTraining.findUniqueOrThrow({
        where: { id },
      });

      const sameDay = await tx.scheduledTraining.findFirst({
        where: {
          trainingId: current.trainingId,
          date,
          status: TrainingStatus.PLANNED,
          id: { not: id },
        },
        select: { id: true },
      });
      if (sameDay) return 'day-taken';

      const { count } = await tx.scheduledTraining.updateMany({
        where: { id, status: TrainingStatus.PLANNED },
        data: { date },
      });
      if (count === 0) return null;
      return tx.scheduledTraining.findUnique({ where: { id } });
    });
  }

  // Marks a planned training as skipped and writes a "skipped" record for the
  // dog's Activities (#75), both or neither. Returns null when the training
  // is no longer planned (completed or skipped meanwhile).
  async skipPlannedTraining(
    id: string,
    authorId: string,
  ): Promise<ScheduledTraining | null> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.scheduledTraining.updateMany({
        where: { id, status: TrainingStatus.PLANNED },
        data: { status: TrainingStatus.SKIPPED },
      });
      if (count === 0) return null;

      const training = await tx.scheduledTraining.findUniqueOrThrow({
        where: { id },
        include: { training: { select: { title: true } } },
      });
      const goal = await tx.trainingGoal.findUniqueOrThrow({
        where: { id: training.goalId },
        select: { title: true, discipline: true },
      });
      await tx.workoutLog.create({
        data: {
          dog: { connect: { id: training.dogId } },
          goal: { connect: { id: training.goalId } },
          author: { connect: { id: authorId } },
          scheduledTraining: { connect: { id } },
          training: { connect: { id: training.trainingId } },
          title: training.training.title,
          discipline: goal.discipline,
          status: WorkoutStatus.SKIPPED,
          // The record belongs to the day the training was planned for.
          completedAt: training.date,
        },
      });
      return training;
    });
  }

  // Takes a skip back (#75): the training is planned again and its "skipped"
  // record disappears. Like planning (#71), it locks the goal row, so a goal
  // never ends up with two planned trainings on the same day ('day-taken'),
  // and only an editable goal (#351) can have a training planned again.
  async restoreSkippedTraining(
    id: string,
    goalId: string,
    date: Date,
  ): Promise<ScheduledTraining | 'not-skipped' | 'day-taken'> {
    return this.prisma.$transaction(async (tx) => {
      await lockEditableGoal(tx, goalId);

      const current = await tx.scheduledTraining.findUniqueOrThrow({
        where: { id },
      });

      const sameDay = await tx.scheduledTraining.findFirst({
        where: {
          trainingId: current.trainingId,
          date,
          status: TrainingStatus.PLANNED,
        },
        select: { id: true },
      });
      if (sameDay) return 'day-taken';

      const { count } = await tx.scheduledTraining.updateMany({
        where: { id, status: TrainingStatus.SKIPPED },
        data: { status: TrainingStatus.PLANNED },
      });
      if (count === 0) return 'not-skipped';

      await tx.workoutLog.deleteMany({ where: { scheduledTrainingId: id } });
      return tx.scheduledTraining.findUniqueOrThrow({ where: { id } });
    });
  }

  // A dog's trainings still to be done, for its Activities (#74): the owner
  // and a trainer with a share see the day each one is planned for.
  async getPlannedTrainingsByDogId(dogId: string): Promise<WeekTraining[]> {
    const rows = await this.prisma.scheduledTraining.findMany({
      where: {
        dogId,
        status: TrainingStatus.PLANNED,
        goal: { status: GoalStatus.ACTIVE },
      },
      include: {
        dog: { select: { id: true, name: true, color: true } },
        goal: { select: { id: true, title: true } },
        training: {
          select: {
            id: true,
            title: true,
            steps: {
              select: {
                id: true,
                parentId: true,
                position: true,
                title: true,
              },
              orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
            },
          },
        },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((row) => ({
      ...row,
      goal: {
        ...row.goal,
        blocks: walkOrder(row.training.steps).map((step) => ({
          id: step.id,
          title: step.title,
        })),
      },
    }));
  }

  async completeTraining(
    trainingId: string,
    authorId: string,
    data: {
      successRate?: number | null;
      focus?: FocusLevel | null;
      repeatedMistakes?: MistakeLevel | null;
      sleepQuality?: SleepQuality | null;
      environment?: TrainingEnvironment | null;
      mistakeDetails?: string[];
      note?: string | null;
      videoUrl?: string | null;
    },
  ): Promise<WorkoutLog | null> {
    return this.prisma.$transaction(async (tx) => {
      // Serialize completion with definition edits before freezing its content.
      await tx.$queryRaw`SELECT g."id" FROM "training_goal" g
        JOIN "scheduled_training" s ON s."goalId" = g."id"
        WHERE s."id" = ${trainingId} FOR UPDATE OF g`;
      // The status check is part of the UPDATE, so of two quick submits
      // (double click, a retry on a weak signal) only one completes the
      // training and writes a record. Null: it is no longer planned.
      const { count } = await tx.scheduledTraining.updateMany({
        where: { id: trainingId, status: TrainingStatus.PLANNED },
        data: { status: TrainingStatus.COMPLETED },
      });
      if (count === 0) return null;

      const training = await tx.scheduledTraining.findUniqueOrThrow({
        where: { id: trainingId },
        include: {
          training: { select: { title: true } },
          goal: {
            select: {
              id: true,
              title: true,
              discipline: true,
            },
          },
        },
      });

      const record = await tx.workoutLog.create({
        data: {
          dog: { connect: { id: training.dogId } },
          goal: { connect: { id: training.goalId } },
          author: { connect: { id: authorId } },
          scheduledTraining: { connect: { id: trainingId } },
          training: { connect: { id: training.trainingId } },
          title: training.training.title,
          discipline: training.goal.discipline ?? null,
          status: WorkoutStatus.COMPLETED,
          completedAt: new Date(),
          successRate: data.successRate ?? null,
          focus: data.focus ?? null,
          repeatedMistakes: data.repeatedMistakes ?? null,
          sleepQuality: data.sleepQuality ?? null,
          environment: data.environment ?? null,
          ...(data.mistakeDetails !== undefined && {
            mistakeDetails: [
              ...new Set(data.mistakeDetails.map((detail) => detail.trim())),
            ],
          }),
          note: data.note?.trim() || null,
          ...(data.note?.trim() && {
            messages: {
              create: { authorId: authorId, text: data.note.trim() },
            },
          }),
          videoUrl: data.videoUrl?.trim() || null,
        },
      });
      if (data.note?.trim()) await recordMessageReply(tx, record.id, authorId);
      return record;
    });
  }
}
