import { PrismaService } from '@/core/prisma/prisma.service';
import { OnboardingRepository } from '@/modules/onboarding/repositories/onboarding.repository';
import { OnboardingService } from '@/modules/onboarding/services/onboarding.service';
import { Identity } from '@/shared/auth/domain/identity';
import { mock } from 'jest-mock-extended';

const DELEGATES = [
  'dog',
  'dogShare',
  'trainingGoal',
  'scheduledTraining',
  'workoutLog',
  'invitation',
] as const;

function setup(found: Partial<Record<(typeof DELEGATES)[number], boolean>>): {
  prisma: PrismaService;
  service: OnboardingService;
} {
  const prisma = mock<PrismaService>();
  Object.assign(
    prisma,
    Object.fromEntries(
      DELEGATES.map((name) => [
        name,
        {
          findFirst: jest
            .fn()
            .mockResolvedValue(found[name] ? { id: name } : null),
        },
      ]),
    ),
  );
  return {
    prisma,
    service: new OnboardingService(new OnboardingRepository(prisma)),
  };
}

describe('OnboardingService', () => {
  it('reports a handler’s steps in order from their own active dogs', async () => {
    const { prisma, service } = setup({ dog: true, trainingGoal: true });

    const steps = await service.getSteps(
      new Identity('owner-1', 'o@example.com', 'Owner', 'user'),
    );

    expect(steps).toEqual([
      { id: 'dog', isDone: true },
      { id: 'trainer', isDone: false },
      { id: 'goal', isDone: true },
      { id: 'plannedTraining', isDone: false },
      { id: 'completedTraining', isDone: false },
    ]);
    expect(prisma.dog.findFirst).toHaveBeenCalledWith({
      where: { ownerId: 'owner-1', isArchived: false },
      select: { id: true },
    });
    expect(prisma.workoutLog.findFirst).toHaveBeenCalledWith({
      where: {
        dog: { ownerId: 'owner-1', isArchived: false },
        status: 'COMPLETED',
      },
      select: { id: true },
    });
  });

  it('reports a trainer’s steps from their invitations and shared dogs only', async () => {
    const { prisma, service } = setup({ invitation: true, dogShare: true });

    const steps = await service.getSteps(
      new Identity('trainer-1', 't@example.com', 'Trainer', 'trainer'),
    );

    expect(steps).toEqual([
      { id: 'invitation', isDone: true },
      { id: 'client', isDone: true },
      { id: 'clientGoal', isDone: false },
      { id: 'clientTraining', isDone: false },
    ]);
    expect(prisma.trainingGoal.findFirst).toHaveBeenCalledWith({
      where: {
        createdById: 'trainer-1',
        dog: { shares: { some: { trainerId: 'trainer-1' } } },
      },
      select: { id: true },
    });
  });

  it('gives an admin the trainer checklist', async () => {
    const { service } = setup({});

    const steps = await service.getSteps(
      new Identity('admin-1', 'a@example.com', 'Admin', 'admin'),
    );

    expect(steps.map((step) => step.id)).toEqual([
      'invitation',
      'client',
      'clientGoal',
      'clientTraining',
    ]);
  });
});
