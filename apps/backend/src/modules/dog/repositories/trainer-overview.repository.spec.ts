import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { PGlite } from '@electric-sql/pglite';
import { mockDeep } from 'jest-mock-extended';
import { TrainerOverviewRepository } from './trainer-overview.repository';

const now = new Date('2026-12-05T12:00:00Z');
const connections = [
  {
    client: { id: 'owner', dogs: [{ id: 'dog', workoutLogs: [] }] },
  },
];

describe('TrainerOverviewRepository', () => {
  it('bounds metric reads and separately limits all-time lookups to one row per dog', async () => {
    const prisma = mockDeep<PrismaService>();
    prisma.clientConnection.findMany.mockResolvedValue(connections as never);
    prisma.dog.findMany.mockResolvedValue([]);
    prisma.$queryRaw.mockResolvedValue([]);
    await new TrainerOverviewRepository(prisma).inputs('trainer', now);
    const query = prisma.clientConnection.findMany.mock.calls[0][0];
    expect(query?.include?.client).toMatchObject({
      select: {
        dogs: {
          where: {
            isArchived: false,
            shares: { some: { trainerId: 'trainer' } },
          },
          select: {
            workoutLogs: {
              where: {
                completedAt: {
                  gte: new Date('2026-10-10T12:00:00Z'),
                  lte: now,
                },
              },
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
    });
    for (const [args] of prisma.dog.findMany.mock.calls) {
      expect(args).toMatchObject({
        where: { id: { in: ['dog'] } },
        select: { workoutLogs: { take: 1 } },
      });
    }
    expect(
      prisma.dog.findMany.mock.calls[0][0]?.select?.workoutLogs,
    ).toMatchObject({
      where: { status: 'COMPLETED', completedAt: { lte: now } },
    });
  });

  it('skips extra queries when there are no shared dogs', async () => {
    const prisma = mockDeep<PrismaService>();
    prisma.clientConnection.findMany.mockResolvedValue([]);
    await expect(
      new TrainerOverviewRepository(prisma).inputs('trainer', now),
    ).resolves.toEqual([]);
    expect(prisma.dog.findMany).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});

describe('trainer overview database regression', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    const migrations = join(process.cwd(), 'prisma/migrations');
    for (const name of (await readdir(migrations))
      .filter((name) => /^\d/.test(name))
      .sort()) {
      await db.exec(
        await readFile(join(migrations, name, 'migration.sql'), 'utf8'),
      );
    }
    await db.exec(`
      INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
      VALUES ('owner', 'Owner', 'owner@test.cz', true, now(), now()),
        ('trainer', 'Trainer', 'trainer@test.cz', true, now(), now()),
        ('other', 'Other', 'other@test.cz', true, now(), now());
      INSERT INTO dog (id, name, color, "ownerId") VALUES
        ('dog', 'Rex', 1, 'owner'), ('private', 'Private', 1, 'owner');
      INSERT INTO dog_share (id, "dogId", "trainerId", "createdAt")
        VALUES ('share', 'dog', 'trainer', '2026-01-01');
      INSERT INTO workout_log (id, "dogId", title, "authorId", "completedAt", note) VALUES
        ('old', 'dog', 'Old unanswered', 'owner', '2026-02-01', 'question'),
        ('reopened', 'dog', 'Reopened', 'owner', '2026-02-01', 'question'),
        ('answered', 'dog', 'Answered', 'owner', '2026-02-01', 'question'),
        ('handled', 'dog', 'Handled', 'owner', '2026-02-01', 'question'),
        ('blank', 'dog', 'Blank', 'owner', '2026-02-01', E' \t\n'),
        ('before-share', 'dog', 'Before share', 'owner', '2025-12-31', 'question'),
        ('future', 'dog', 'Future', 'owner', '2027-01-01', 'question'),
        ('foreign', 'private', 'Private', 'owner', '2026-02-01', 'question'),
        ('other-author', 'dog', 'Other author', 'other', '2026-02-01', 'question');
      INSERT INTO handled_record ("trainerId", "workoutLogId", "handledAt") VALUES
        ('trainer', 'handled', '2026-03-01'), ('trainer', 'reopened', '2026-03-01');
      INSERT INTO training_message (id, "workoutLogId", "authorId", text, "createdAt") VALUES
        ('answer', 'answered', 'trainer', 'Answer', '2026-03-01'),
        ('again', 'reopened', 'owner', 'New question', '2026-12-01');
    `);
  }, 30000);
  afterAll(async () => {
    await db?.close();
  });

  it('preserves the historical queue and excludes handled, answered, blank, future and inaccessible records', async () => {
    const prisma = mockDeep<PrismaService>();
    prisma.clientConnection.findMany.mockResolvedValue(connections as never);
    prisma.dog.findMany.mockResolvedValue([]);
    prisma.$queryRaw.mockImplementation((query) => {
      const sql = query as Prisma.Sql;
      return db
        .query(sql.text, sql.values)
        .then((result) => result.rows) as Prisma.PrismaPromise<unknown>;
    });
    const result = await new TrainerOverviewRepository(prisma).inputs(
      'trainer',
      now,
    );
    const queue = result[0].client.dogs[0].awaiting;
    expect(queue.map((record) => record.id).sort()).toEqual([
      'old',
      'reopened',
    ]);
    expect(queue.find((record) => record.id === 'old')).toMatchObject({
      since: new Date(2026, 1, 1),
      hasMessages: false,
    });
    expect(queue.find((record) => record.id === 'reopened')).toMatchObject({
      since: new Date(2026, 11, 1),
      hasMessages: true,
    });
  });

  it('replays the migration chain and creates all missing foreign-key indexes', async () => {
    const { rows } = await db.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'",
    );
    expect(rows.map((row) => row.indexname)).toEqual(
      expect.arrayContaining([
        'training_goal_createdById_idx',
        'scheduled_training_createdById_idx',
        'workout_log_goalId_idx',
        'workout_log_trainingId_idx',
        'workout_log_authorId_idx',
        'dog_discipline_disciplineId_idx',
        'training_email_notification_recipientId_idx',
        'training_email_notification_event_actorId_idx',
        'goal_template_disciplineId_idx',
      ]),
    );
  });

  it('covers every foreign key with an index whose leading columns match it', async () => {
    // An index serves a foreign key only when the FK columns are its leading
    // columns: `(trainerId, disciplineId)` does not cover `disciplineId` alone.
    const { rows } = await db.query<{ foreignKey: string }>(`
      SELECT c.conrelid::regclass::text || '.' || c.conname AS "foreignKey"
      FROM pg_constraint c
      WHERE c.contype = 'f'
        AND c.connamespace = 'public'::regnamespace
        AND NOT EXISTS (
          SELECT 1
          FROM pg_index i
          WHERE i.indrelid = c.conrelid
            AND (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)]
              = c.conkey
        )
      ORDER BY 1
    `);
    expect(rows.map((row) => row.foreignKey)).toEqual([]);
  });
});
