import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { accessibleDogWhere } from '@/modules/dog/repositories/dog-access.where';
import { mockDeep } from 'jest-mock-extended';
import { ConversationRepository } from './conversation.repository';

describe('ConversationRepository (#295)', () => {
  it('scopes updates to active accessible dogs via accessibleDogWhere', async () => {
    const prisma = mockDeep<PrismaService>();
    prisma.trainingMessage.findMany.mockResolvedValue([]);

    await new ConversationRepository(prisma).updates('user-1');

    expect(prisma.trainingMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          workoutLog: {
            dog: accessibleDogWhere('user-1'),
          },
        },
      }),
    );
  });

  it('allows the owner of an archived dog to reply without failing on findFirstOrThrow', async () => {
    const prisma = mockDeep<PrismaService>();
    const tx = mockDeep<Prisma.TransactionClient>();
    prisma.$transaction.mockImplementation(((
      fn: (client: Prisma.TransactionClient) => Promise<unknown>,
    ) => fn(tx)) as never);
    tx.workoutLog.findFirst.mockResolvedValue({ id: 'log-1' } as never);
    tx.trainingMessage.create.mockResolvedValue({
      id: 'msg-1',
      workoutLogId: 'log-1',
      authorId: 'owner-1',
      text: 'Poznámka k archivovanému psovi',
      createdAt: new Date('2026-11-01T10:00:00Z'),
      author: { id: 'owner-1', name: 'Owner' },
    } as never);
    tx.workoutLog.findUniqueOrThrow.mockResolvedValue({
      dog: { ownerId: 'owner-1', shares: [] },
    } as never);

    const result = await new ConversationRepository(prisma).reply(
      'log-1',
      'owner-1',
      'Poznámka k archivovanému psovi',
    );

    expect(tx.workoutLog.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'log-1',
        dog: accessibleDogWhere('owner-1', { includeArchivedForOwner: true }),
      },
      select: { id: true },
    });
    expect(result).toMatchObject({ id: 'msg-1', authorId: 'owner-1' });
  });

  it('returns null instead of throwing when the log is no longer accessible', async () => {
    const prisma = mockDeep<PrismaService>();
    const tx = mockDeep<Prisma.TransactionClient>();
    prisma.$transaction.mockImplementation(((
      fn: (client: Prisma.TransactionClient) => Promise<unknown>,
    ) => fn(tx)) as never);
    tx.workoutLog.findFirst.mockResolvedValue(null);

    const result = await new ConversationRepository(prisma).reply(
      'log-1',
      'trainer-1',
      'Reply',
    );

    expect(result).toBeNull();
    expect(tx.trainingMessage.create).not.toHaveBeenCalled();
  });
});
