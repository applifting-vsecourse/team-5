import { PrismaService } from '@/core/prisma/prisma.service';
import {
  GoalStatus,
  Prisma,
  ScheduledTraining,
} from '@/generated/prisma/client';
import { ConflictException } from '@nestjs/common';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { ScheduledTrainingRepository } from './scheduled-training.repository';

function setup(): {
  repository: ScheduledTrainingRepository;
  tx: DeepMockProxy<Prisma.TransactionClient>;
} {
  const prisma = mockDeep<PrismaService>();
  const tx = mockDeep<Prisma.TransactionClient>();
  prisma.$transaction.mockImplementation(async (callback) => callback(tx));
  tx.scheduledTraining.updateMany.mockResolvedValue({ count: 1 });
  tx.scheduledTraining.findUniqueOrThrow.mockResolvedValue({
    id: 't1',
    goalId: 'g1',
    dogId: 'd1',
    trainingId: 'training-1',
    date: new Date('2026-11-06'),
    training: { title: 'Pozice' },
    goal: { id: 'g1', title: 'Goal', discipline: null },
  } as unknown as ScheduledTraining);
  tx.trainingGoal.findUniqueOrThrow.mockResolvedValue({
    title: 'Goal',
    discipline: null,
  } as never);
  tx.workoutLog.create.mockResolvedValue({ id: 'record-1' } as never);
  tx.workoutLog.findUniqueOrThrow.mockResolvedValue({
    dog: { ownerId: 'u1', shares: [{ trainerId: 'trainer-1' }] },
  } as never);
  return { repository: new ScheduledTrainingRepository(prisma), tx };
}

// The current step of a goal (#66) moves only through its own endpoints.
describe('closing a planned training', () => {
  it('creates the opening chat message together with the record', async () => {
    const { repository, tx } = setup();
    await repository.completeTraining('t1', 'u1', {
      note: '  First message  ',
    });
    expect(tx.workoutLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        note: 'First message',
        messages: { create: { authorId: 'u1', text: 'First message' } },
      }),
    });
  });

  it('does not create an empty opening message', async () => {
    const { repository, tx } = setup();
    await repository.completeTraining('t1', 'u1', { note: '   ' });
    expect(tx.workoutLog.create.mock.calls[0][0].data).not.toHaveProperty(
      'messages',
    );
  });

  it('does not move the current step when completing', async () => {
    const { repository, tx } = setup();
    await repository.completeTraining('t1', 'u1', {});
    expect(tx.trainingGoal.update).not.toHaveBeenCalled();
    expect(tx.planBlock.update).not.toHaveBeenCalled();
    expect(tx.planBlock.updateMany).not.toHaveBeenCalled();
  });

  it('does not move the current step when skipping', async () => {
    const { repository, tx } = setup();
    await repository.skipPlannedTraining('t1', 'u1');
    expect(tx.trainingGoal.update).not.toHaveBeenCalled();
    expect(tx.planBlock.update).not.toHaveBeenCalled();
    expect(tx.planBlock.updateMany).not.toHaveBeenCalled();
  });
});

describe('getOwnerTrainingsBetween canScheduleAgain (#351)', () => {
  it('computes canScheduleAgain consistently for ACTIVE vs PAUSED goals', async () => {
    const prisma = mockDeep<PrismaService>();
    prisma.scheduledTraining.findMany.mockResolvedValue([
      {
        id: 'st-active',
        goalId: 'g1',
        trainingId: 'tr1',
        dogId: 'd1',
        createdById: 'u1',
        date: new Date('2026-11-06'),
        status: 'PLANNED',
        reminderSentForDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        workoutLog: null,
        dog: { id: 'd1', name: 'Rex', color: 1, isArchived: false },
        goal: {
          id: 'g1',
          title: 'Active goal',
          discipline: 'Poslušnost',
          status: GoalStatus.ACTIVE,
          disciplineEntity: { isArchived: false },
          sessions: [{ id: 'tr1' }],
        },
        training: {
          id: 'tr1',
          title: 'Session 1',
          isArchived: false,
          steps: [],
        },
      },
      {
        id: 'st-paused',
        goalId: 'g2',
        trainingId: 'tr2',
        dogId: 'd1',
        createdById: 'u1',
        date: new Date('2026-11-07'),
        status: 'PLANNED',
        reminderSentForDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        workoutLog: null,
        dog: { id: 'd1', name: 'Rex', color: 1, isArchived: false },
        goal: {
          id: 'g2',
          title: 'Paused goal',
          discipline: 'Poslušnost',
          status: GoalStatus.PAUSED,
          disciplineEntity: { isArchived: false },
          sessions: [{ id: 'tr2' }],
        },
        training: {
          id: 'tr2',
          title: 'Session 2',
          isArchived: false,
          steps: [],
        },
      },
      {
        id: 'st-archived-discipline',
        goalId: 'g3',
        trainingId: 'tr3',
        dogId: 'd1',
        createdById: 'u1',
        date: new Date('2026-11-08'),
        status: 'PLANNED',
        reminderSentForDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        workoutLog: null,
        dog: { id: 'd1', name: 'Rex', color: 1, isArchived: false },
        goal: {
          id: 'g3',
          title: 'Archived discipline goal',
          discipline: 'Nosework',
          status: GoalStatus.ACTIVE,
          disciplineEntity: { isArchived: true },
          sessions: [{ id: 'tr3' }],
        },
        training: {
          id: 'tr3',
          title: 'Session 3',
          isArchived: false,
          steps: [],
        },
      },
      {
        id: 'st-archived-training',
        goalId: 'g4',
        trainingId: 'tr4',
        dogId: 'd1',
        createdById: 'u1',
        date: new Date('2026-11-09'),
        status: 'PLANNED',
        reminderSentForDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        workoutLog: null,
        dog: { id: 'd1', name: 'Rex', color: 1, isArchived: false },
        goal: {
          id: 'g4',
          title: 'Active goal with archived training',
          discipline: 'Poslušnost',
          status: GoalStatus.ACTIVE,
          disciplineEntity: { isArchived: false },
          sessions: [],
        },
        training: {
          id: 'tr4',
          title: 'Session 4',
          isArchived: true,
          steps: [],
        },
      },
    ] as never);

    const repository = new ScheduledTrainingRepository(prisma);
    const items = await repository.getOwnerTrainingsBetween(
      'u1',
      new Date('2026-11-01'),
      new Date('2026-11-10'),
    );

    expect(items[0].canScheduleAgain).toBe(true);
    expect(items[1].canScheduleAgain).toBe(false);
    expect(items[2].canScheduleAgain).toBe(false);
    expect(items[3].canScheduleAgain).toBe(false);
  });
});

describe('planning a training again follows the editable-goal rule (#351)', () => {
  function goalWithStatus(status: GoalStatus) {
    return {
      id: 'g1',
      status,
      dog: { isArchived: false },
      disciplineEntity: { isArchived: false },
    } as never;
  }

  it.each([GoalStatus.PAUSED, GoalStatus.COMPLETED, GoalStatus.ARCHIVED])(
    'refuses to move or restore a training of a %s goal',
    async (status) => {
      const { repository, tx } = setup();
      tx.trainingGoal.findUnique.mockResolvedValue(goalWithStatus(status));

      await expect(
        repository.movePlannedTraining('t1', 'g1', new Date('2026-11-08')),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        repository.restoreSkippedTraining('t1', 'g1', new Date('2026-11-08')),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.scheduledTraining.updateMany).not.toHaveBeenCalled();
      expect(tx.scheduledTraining.update).not.toHaveBeenCalled();
    },
  );

  it('moves a training of an ACTIVE goal', async () => {
    const { repository, tx } = setup();
    tx.trainingGoal.findUnique.mockResolvedValue(
      goalWithStatus(GoalStatus.ACTIVE),
    );
    tx.scheduledTraining.findFirst.mockResolvedValue(null);

    await repository.movePlannedTraining('t1', 'g1', new Date('2026-11-08'));

    expect(tx.scheduledTraining.updateMany).toHaveBeenCalledWith({
      where: { id: 't1', status: 'PLANNED' },
      data: { date: new Date('2026-11-08') },
    });
  });
});
