import { PrismaService } from '@/core/prisma/prisma.service';
import { GoalStatus } from '@/generated/prisma/client';
import { ClientActivity } from '@/modules/billing/domain/client-activity';
import { recordClientActivity } from '@/modules/billing/repositories/trainer-activity.repository';
import { Goal } from '@/modules/dog/domain/goal';
import { Injectable } from '@nestjs/common';

const withAuthor = {
  createdBy: { select: { id: true, name: true } },
} as const;

@Injectable()
export class GoalRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getGoalsByDogId(dogId: string, status?: GoalStatus): Promise<Goal[]> {
    return this.prisma.trainingGoal.findMany({
      where: {
        dogId,
        ...(status ? { status } : {}),
      },
      include: withAuthor,
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getGoalById(id: string): Promise<Goal | null> {
    return this.prisma.trainingGoal.findUnique({
      where: { id },
      include: withAuthor,
    });
  }

  async createGoal(
    data: {
      deadline?: string | null;
      criterion?: string | null;
      dogId: string;
      createdById: string;
      title: string;
      discipline?: string | null;
      principle?: string | null;
      status?: GoalStatus;
      order?: number;
    },
    activity?: ClientActivity,
  ): Promise<Goal> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.trainingGoal.create({
        data: {
          deadline: data.deadline,
          criterion: data.criterion ?? null,
          dogId: data.dogId,
          createdById: data.createdById,
          title: data.title,
          discipline: data.discipline ?? null,
          principle: data.principle ?? null,
          status: data.status ?? GoalStatus.ACTIVE,
          order: data.order ?? 0,
        },
        include: withAuthor,
      });
      await recordClientActivity(tx, activity);
      return created;
    });
  }

  async updateGoal(
    id: string,
    data: {
      deadline?: string | null;
      criterion?: string | null;
      title?: string;
      discipline?: string | null;
      principle?: string | null;
      status?: GoalStatus;
      order?: number;
    },
    activity?: ClientActivity,
  ): Promise<Goal> {
    return this.prisma.$transaction(async (tx) => {
      // The update locks the goal row, serializing with training creation.
      // Status and calendar cleanup must commit together, including paused goals.
      const updated = await tx.trainingGoal.update({
        where: { id },
        data: {
          deadline: data.deadline,
          criterion: data.criterion,
          ...(data.title !== undefined && { title: data.title }),
          ...(data.discipline !== undefined && { discipline: data.discipline }),
          ...(data.principle !== undefined && { principle: data.principle }),
          ...(data.status !== undefined && { status: data.status }),
          ...(data.order !== undefined && { order: data.order }),
        },
        include: withAuthor,
      });
      if (
        data.status === GoalStatus.COMPLETED ||
        data.status === GoalStatus.ARCHIVED
      ) {
        await tx.scheduledTraining.deleteMany({
          where: { goalId: id, status: 'PLANNED' },
        });
      }
      await recordClientActivity(tx, activity);
      return updated;
    });
  }

  async deleteGoal(id: string, activity?: ClientActivity): Promise<Goal> {
    return this.prisma.$transaction(async (tx) => {
      const deleted = await tx.trainingGoal.delete({
        where: { id },
        include: withAuthor,
      });
      await recordClientActivity(tx, activity);
      return deleted;
    });
  }
}
