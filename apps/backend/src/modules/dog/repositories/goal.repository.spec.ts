import { PrismaService } from '@/core/prisma/prisma.service';
import { GoalStatus, Prisma } from '@/generated/prisma/client';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { GoalRepository } from './goal.repository';

function setup(): {
  prisma: DeepMockProxy<PrismaService>;
  tx: DeepMockProxy<Prisma.TransactionClient>;
  repository: GoalRepository;
} {
  const prisma = mockDeep<PrismaService>();
  const tx = mockDeep<Prisma.TransactionClient>();
  prisma.$transaction.mockImplementation(async (callback) => callback(tx));
  return { prisma, tx, repository: new GoalRepository(prisma) };
}

describe('GoalRepository atomic updates', () => {
  it.each([GoalStatus.COMPLETED, GoalStatus.ARCHIVED])(
    'updates the goal and deletes only its planned trainings in one transaction for %s',
    async (status) => {
      const { prisma, tx, repository } = setup();
      const updated = {
        id: 'goal',
        status,
        createdBy: { id: 'owner', name: 'Owner' },
      };
      tx.trainingGoal.update.mockResolvedValue(updated as never);
      tx.scheduledTraining.deleteMany.mockResolvedValue({ count: 2 });
      await expect(
        repository.updateGoal('goal', { status, title: 'Updated' }),
      ).resolves.toEqual(updated);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(tx.trainingGoal.update).toHaveBeenCalledWith({
        where: { id: 'goal' },
        data: {
          deadline: undefined,
          criterion: undefined,
          title: 'Updated',
          status,
        },
        include: { createdBy: { select: { id: true, name: true } } },
      });
      expect(tx.scheduledTraining.deleteMany).toHaveBeenCalledWith({
        where: { goalId: 'goal', status: 'PLANNED' },
      });
      expect(tx.trainingGoal.update.mock.invocationCallOrder[0]).toBeLessThan(
        tx.scheduledTraining.deleteMany.mock.invocationCallOrder[0],
      );
      expect(prisma.trainingGoal.update).not.toHaveBeenCalled();
      expect(prisma.scheduledTraining.deleteMany).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, GoalStatus.ACTIVE, GoalStatus.PAUSED])(
    'keeps scheduled trainings for an update with status %s',
    async (status) => {
      const { tx, repository } = setup();
      await repository.updateGoal('goal', { status, title: 'Updated' });
      expect(tx.scheduledTraining.deleteMany).not.toHaveBeenCalled();
    },
  );

  it('propagates cleanup failure out of the transaction so Prisma rolls back the status', async () => {
    const { prisma, tx, repository } = setup();
    const failure = new Error('cleanup failed');
    tx.trainingGoal.update.mockResolvedValue({
      id: 'goal',
      status: 'COMPLETED',
    } as never);
    tx.scheduledTraining.deleteMany.mockRejectedValue(failure);
    await expect(
      repository.updateGoal('goal', { status: GoalStatus.COMPLETED }),
    ).rejects.toBe(failure);
    await expect(prisma.$transaction.mock.results[0].value).rejects.toBe(
      failure,
    );
    expect(prisma.trainingGoal.update).not.toHaveBeenCalled();
  });

  it('does not delete trainings when the goal update fails', async () => {
    const { tx, repository } = setup();
    tx.trainingGoal.update.mockRejectedValue(new Error('update failed'));
    await expect(
      repository.updateGoal('goal', { status: GoalStatus.ARCHIVED }),
    ).rejects.toThrow('update failed');
    expect(tx.scheduledTraining.deleteMany).not.toHaveBeenCalled();
  });
});
