import { PrismaService } from '@/core/prisma/prisma.service';
import {
  HandlerOnboardingStepId,
  TrainerOnboardingStepId,
} from '@/modules/onboarding/domain/onboarding-step';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OnboardingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getHandlerProgress(
    userId: string,
  ): Promise<Record<HandlerOnboardingStepId, boolean>> {
    const ownDog = { ownerId: userId, isArchived: false };
    const [dog, trainer, goal, plannedTraining, completedTraining] =
      await Promise.all([
        this.prisma.dog.findFirst({ where: ownDog, select: { id: true } }),
        this.prisma.dogShare.findFirst({
          where: { dog: ownDog },
          select: { id: true },
        }),
        this.prisma.trainingGoal.findFirst({
          where: { dog: ownDog },
          select: { id: true },
        }),
        this.prisma.scheduledTraining.findFirst({
          where: { dog: ownDog },
          select: { id: true },
        }),
        this.prisma.workoutLog.findFirst({
          where: { dog: ownDog, status: 'COMPLETED' },
          select: { id: true },
        }),
      ]);
    return {
      dog: Boolean(dog),
      trainer: Boolean(trainer),
      goal: Boolean(goal),
      plannedTraining: Boolean(plannedTraining),
      completedTraining: Boolean(completedTraining),
    };
  }

  async getTrainerProgress(
    trainerId: string,
  ): Promise<Record<TrainerOnboardingStepId, boolean>> {
    const sharedDog = { shares: { some: { trainerId } } };
    const [invitation, client, clientGoal, clientTraining] = await Promise.all([
      this.prisma.invitation.findFirst({
        where: { trainerId },
        select: { id: true },
      }),
      this.prisma.dogShare.findFirst({
        where: { trainerId },
        select: { id: true },
      }),
      this.prisma.trainingGoal.findFirst({
        where: { createdById: trainerId, dog: sharedDog },
        select: { id: true },
      }),
      this.prisma.scheduledTraining.findFirst({
        where: { createdById: trainerId, dog: sharedDog },
        select: { id: true },
      }),
    ]);
    return {
      invitation: Boolean(invitation),
      client: Boolean(client),
      clientGoal: Boolean(clientGoal),
      clientTraining: Boolean(clientTraining),
    };
  }
}
