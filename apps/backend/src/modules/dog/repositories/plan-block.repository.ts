import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { recordClientActivity } from '@/modules/billing/repositories/trainer-activity.repository';
import { PlanBlock } from '@/modules/dog/domain/plan-block';
import { displayOrder } from '@/modules/dog/domain/step-order';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import {
  assertTrainingContentEditable,
  resolveSubStepParent,
  resolveTraining,
} from './hierarchy.repository';
import { recordPlanReply } from './training-reply.repository';

const inPlanOrder = [
  { position: 'asc' },
  { createdAt: 'asc' },
] satisfies Prisma.PlanBlockOrderByWithRelationInput[];

// Positions are kept as 0..n-1 in plan order. Every write that changes the
// order rewrites them in one transaction, so a plan never ends up with gaps
// or two blocks on the same position.
const writePositions = async (
  tx: Prisma.TransactionClient,
  blockIds: string[],
): Promise<void> => {
  await Promise.all(
    blockIds.map((id, position) =>
      tx.planBlock.update({ where: { id }, data: { position } }),
    ),
  );
};

@Injectable()
export class PlanBlockRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getBlocksByGoalId(goalId: string): Promise<PlanBlock[]> {
    return this.prisma.$transaction(async (tx) => {
      // Serialize against structural writes without applying edit restrictions:
      // archived plans remain readable, and GET never creates a training.
      await tx.$queryRaw`SELECT "id" FROM "training_goal" WHERE "id" = ${goalId} FOR UPDATE`;
      const trainings = await tx.goalTraining.findMany({ where: { goalId } });
      if (trainings.length > 1)
        throw new ConflictException('Select a concrete training');
      if (!trainings[0]) return [];
      return displayOrder(
        await tx.planBlock.findMany({
          where: { trainingId: trainings[0].id },
          orderBy: inPlanOrder,
        }),
      );
    });
  }

  async getBlockById(id: string): Promise<PlanBlock | null> {
    return this.prisma.planBlock.findUnique({ where: { id } });
  }

  // Without insertAt the block goes to the end of its sibling group; with it,
  // the block becomes a step between existing ones (#65). parentId nests a
  // sub-step under a root (#67).
  async createBlock(
    data: {
      goalId: string;
      title: string;
      instruction: string | null;
      durationMinutes?: number;
      criterion: string | null;
      insertAt?: number;
      parentId?: string;
    },
    actorId?: string,
    activity?: ClientActivity,
  ): Promise<PlanBlock> {
    return this.prisma.$transaction(async (tx) => {
      const training = await resolveTraining(tx, data.goalId);
      await assertTrainingContentEditable(tx, training.id);
      const parentId = await resolveSubStepParent(
        tx,
        training.id,
        data.parentId,
      );
      const existing = await tx.planBlock.findMany({
        where: { trainingId: training.id, parentId },
        orderBy: inPlanOrder,
        select: { id: true },
      });
      const index = Math.min(data.insertAt ?? existing.length, existing.length);

      const created = await tx.planBlock.create({
        data: {
          goal: { connect: { id: data.goalId } },
          training: { connect: { id: training.id } },
          ...(parentId ? { parent: { connect: { id: parentId } } } : {}),
          position: index,
          title: data.title,
          instruction: data.instruction,
          durationMinutes: data.durationMinutes,
          criterion: data.criterion,
        },
      });

      const ids = existing.map((block) => block.id);
      ids.splice(index, 0, created.id);
      await writePositions(tx, ids);

      await recordPlanReply(tx, training.id, actorId);
      await recordClientActivity(tx, activity);
      return { ...created, position: index };
    });
  }

  async updateBlock(
    id: string,
    data: {
      title?: string;
      instruction?: string | null;
      durationMinutes?: number;
      criterion?: string | null;
    },
    actorId?: string,
    activity?: ClientActivity,
  ): Promise<PlanBlock> {
    return this.prisma.$transaction(async (tx) => {
      const block = await tx.planBlock.findUniqueOrThrow({ where: { id } });
      await resolveTraining(tx, block.goalId, block.trainingId);
      await assertTrainingContentEditable(tx, block.trainingId);
      await recordPlanReply(tx, block.trainingId, actorId);
      const updated = await tx.planBlock.update({
        where: { id },
        data: {
          ...(data.title !== undefined && { title: data.title }),
          ...(data.instruction !== undefined && {
            instruction: data.instruction,
          }),
          ...(data.durationMinutes !== undefined && {
            durationMinutes: data.durationMinutes,
          }),
          ...(data.criterion !== undefined && { criterion: data.criterion }),
        },
      });
      await recordClientActivity(tx, activity);
      return updated;
    });
  }

  async deleteBlock(
    id: string,
    goalId: string,
    actorId?: string,
    activity?: ClientActivity,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const block = await tx.planBlock.findUniqueOrThrow({ where: { id } });
      await resolveTraining(tx, goalId, block.trainingId);
      await assertTrainingContentEditable(tx, block.trainingId);
      await tx.planBlock.delete({ where: { id } });
      await recordPlanReply(tx, block.trainingId, actorId);
      const remaining = await tx.planBlock.findMany({
        where: { trainingId: block.trainingId, parentId: block.parentId },
        orderBy: inPlanOrder,
        select: { id: true },
      });
      await writePositions(
        tx,
        remaining.map((sibling) => sibling.id),
      );
      await recordClientActivity(tx, activity);
    });
  }

  // Reorders one sibling group (roots or children of one parent).
  async reorderBlocks(
    goalId: string,
    blockIds: string[],
    actorId?: string,
    activity?: ClientActivity,
  ): Promise<PlanBlock[]> {
    return this.prisma.$transaction(async (tx) => {
      const training = await resolveTraining(tx, goalId);
      await assertTrainingContentEditable(tx, training.id);
      const current = await tx.planBlock.findMany({
        where: { trainingId: training.id },
      });
      const byId = new Map(current.map((block) => [block.id, block]));
      const first = byId.get(blockIds[0] ?? '');
      if (!first) {
        throw new BadRequestException(
          'List every step of this training exactly once',
        );
      }
      const siblings = current.filter(
        (block) => block.parentId === first.parentId,
      );
      const allowed = new Set(siblings.map((block) => block.id));
      if (
        blockIds.length !== allowed.size ||
        new Set(blockIds).size !== blockIds.length ||
        blockIds.some((id) => !allowed.has(id))
      ) {
        throw new BadRequestException(
          'List every step of this training exactly once',
        );
      }
      await writePositions(tx, blockIds);
      await recordPlanReply(tx, training.id, actorId);
      await recordClientActivity(tx, activity);
      return displayOrder(
        await tx.planBlock.findMany({
          where: { trainingId: training.id },
          orderBy: inPlanOrder,
        }),
      );
    });
  }
}
