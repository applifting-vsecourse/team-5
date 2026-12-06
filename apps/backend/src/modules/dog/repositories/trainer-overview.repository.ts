import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TrainerOverviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Every connected client with only the dogs they share with this trainer.
  async inputs(trainerId: string, now = new Date()) {
    const connections = await this.prisma.clientConnection.findMany({
      where: { trainerId },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: {
        client: {
          select: {
            id: true,
            name: true,
            dogs: {
              where: { isArchived: false, shares: { some: { trainerId } } },
              orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
              select: {
                id: true,
                name: true,
                color: true,
                createdAt: true,
                goals: {
                  where: { status: 'ACTIVE' },
                  select: { id: true },
                  orderBy: [{ order: 'asc' }, { id: 'asc' }],
                },
                workoutLogs: {
                  where: {
                    completedAt: {
                      gte: new Date(now.getTime() - 56 * 86400000),
                      lte: now,
                    },
                  },
                  orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
                  select: {
                    id: true,
                    completedAt: true,
                    status: true,
                    successRate: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    const dogIds = connections.flatMap(({ client }) =>
      client.dogs.map(({ id }) => id),
    );
    const [completedDogs, activeDogs, awaiting] = dogIds.length
      ? await Promise.all([
          this.prisma.dog.findMany({
            where: { id: { in: dogIds } },
            select: {
              id: true,
              workoutLogs: {
                where: { status: 'COMPLETED', completedAt: { lte: now } },
                orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
                take: 1,
                select: { id: true, title: true, completedAt: true },
              },
            },
          }),
          this.prisma.dog.findMany({
            where: { id: { in: dogIds } },
            select: {
              id: true,
              workoutLogs: {
                where: { completedAt: { lte: now } },
                orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
                take: 1,
                select: { id: true },
              },
            },
          }),
          this.awaiting(trainerId, dogIds, now),
        ])
      : [[], [], []];
    const completedByDog = new Map(
      completedDogs.map((dog) => [dog.id, dog.workoutLogs[0] ?? null]),
    );
    const activityByDog = new Map(
      activeDogs.map((dog) => [dog.id, dog.workoutLogs[0] ?? null]),
    );
    const awaitingByDog = new Map<string, AwaitingRecord[]>();
    for (const record of awaiting) {
      const records = awaitingByDog.get(record.dogId) ?? [];
      records.push(record);
      awaitingByDog.set(record.dogId, records);
    }
    return connections.map((connection) => ({
      ...connection,
      client: {
        ...connection.client,
        dogs: connection.client.dogs.map((dog) => ({
          ...dog,
          lastTraining: completedByDog.get(dog.id) ?? null,
          lastActivity: activityByDog.get(dog.id) ?? null,
          awaiting: awaitingByDog.get(dog.id) ?? [],
        })),
      },
    }));
  }

  // Preserve the all-time queue without transferring note/message text.
  // Equivalent to awaitingReactionSince: client activity after sharing and
  // after the trainer's latest reply/handled receipt still waits.
  private awaiting(
    trainerId: string,
    dogIds: string[],
    now: Date,
  ): Prisma.PrismaPromise<AwaitingRecord[]> {
    // Match JavaScript trim() for legacy notes, including Unicode whitespace.
    const whitespace =
      '\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff';
    return this.prisma.$queryRaw<AwaitingRecord[]>(Prisma.sql`
      SELECT l.id, l."dogId", l.title, l.status, l."completedAt",
        waiting.since, EXISTS (
          SELECT 1 FROM training_message m WHERE m."workoutLogId" = l.id
        ) AS "hasMessages"
      FROM workout_log l
      JOIN dog d ON d.id = l."dogId"
      JOIN dog_share s ON s."dogId" = d.id AND s."trainerId" = ${trainerId}
      CROSS JOIN LATERAL (
        SELECT MAX(reaction.at) AS at FROM (
          SELECT m."createdAt" AS at FROM training_message m
          WHERE m."workoutLogId" = l.id AND m."authorId" = ${trainerId}
          UNION ALL
          SELECT h."handledAt" FROM handled_record h
          WHERE h."workoutLogId" = l.id AND h."trainerId" = ${trainerId}
        ) reaction
      ) reacted
      CROSS JOIN LATERAL (
        SELECT MIN(activity.at) AS since FROM (
          SELECT m."createdAt" AS at FROM training_message m
          WHERE m."workoutLogId" = l.id AND m."authorId" = d."ownerId"
          UNION ALL
          SELECT l."completedAt" WHERE l."authorId" = d."ownerId"
            AND btrim(l.note, ${whitespace}) <> ''
        ) activity
        WHERE activity.at >= s."createdAt"
          AND (reacted.at IS NULL OR activity.at > reacted.at)
      ) waiting
      WHERE l."dogId" IN (${Prisma.join(dogIds)})
        AND l."completedAt" <= ${now} AND waiting.since IS NOT NULL
      ORDER BY l."completedAt" DESC, l.id DESC
    `);
  }
}

interface AwaitingRecord {
  id: string;
  dogId: string;
  title: string;
  status: 'COMPLETED' | 'SKIPPED';
  completedAt: Date;
  since: Date;
  hasMessages: boolean;
}
