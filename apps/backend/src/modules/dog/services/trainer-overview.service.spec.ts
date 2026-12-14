import { awaitingReactionSince } from '@/modules/dog/domain/awaiting-reaction';
import { TrainerOverviewRepository } from '@/modules/dog/repositories/trainer-overview.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { mock } from 'jest-mock-extended';
import { TrainerOverviewService } from './trainer-overview.service';

const trainer = { id: 't1' } as Identity;
// Wednesday noon in Prague.
const now = new Date('2026-10-28T11:00:00.000Z');
const daysAgo = (days: number): Date =>
  new Date(now.getTime() - days * 86400000);

type Log = {
  id: string;
  title: string;
  completedAt: Date;
  status: 'COMPLETED' | 'SKIPPED';
  successRate: number | null;
  note: string | null;
  authorId: string | null;
  messages: { authorId: string | null; createdAt: Date }[];
  handledBy: { handledAt: Date }[];
};
const log = (
  id: string,
  days: number,
  rate: number,
  extra: Partial<Log> = {},
): Log => ({
  id,
  title: `Trénink ${id}`,
  completedAt: daysAgo(days),
  status: 'COMPLETED',
  successRate: rate,
  note: null,
  authorId: 'c1',
  messages: [],
  handledBy: [],
  ...extra,
});
const dog = (id: string, logs: Log[]) => ({
  id,
  name: id,
  color: 1,
  createdAt: daysAgo(60),
  shares: [{ createdAt: daysAgo(60) }],
  goals: [{ id: `goal-${id}` }],
  workoutLogs: logs.filter(
    (log) => log.completedAt >= daysAgo(56) && log.completedAt <= now,
  ),
  lastTraining:
    logs.find((log) => log.status === 'COMPLETED' && log.completedAt <= now) ??
    null,
  lastActivity: logs.find((log) => log.completedAt <= now) ?? null,
  awaiting: logs
    .filter((log) => log.completedAt <= now)
    .flatMap((log) => {
      const since = awaitingReactionSince(log, {
        ownerId: 'c1',
        trainerId: 't1',
        sharedSince: daysAgo(60),
      });
      return since
        ? [{ ...log, dogId: id, since, hasMessages: log.messages.length > 0 }]
        : [];
    }),
});

const setup = (connections: unknown[]) => {
  const repository = mock<TrainerOverviewRepository>();
  repository.inputs.mockResolvedValue(connections as never);
  return new TrainerOverviewService(repository);
};

describe('TrainerOverviewService', () => {
  it('preserves old last training, inactivity links and unanswered records outside the metrics window', async () => {
    const service = setup([
      {
        createdAt: daysAgo(100),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('future', -1, 100),
              log('skip', 57, 0, { status: 'SKIPPED' }),
              log('old', 59, 80, { note: 'otázka' }),
            ]),
          ],
        },
      },
    ]);
    const result = await service.overview(trainer, now);
    expect(result.clients[0].lastTraining?.id).toBe('old');
    expect(result.clients[0].awaiting.map((item) => item.activityId)).toEqual([
      'old',
    ]);
    expect(
      result.clients[0].weeks.every((week) => week.successRate === null),
    ).toBe(true);
    expect(result.attention[0]).toMatchObject({
      kind: 'inactive',
      activityId: 'skip',
      label: 'Bez tréninku 59 dní',
    });
  });
  it('flags a reply, a quiet dog and falling success with real reasons', async () => {
    const service = setup([
      {
        createdAt: daysAgo(3),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('r1', 1, 80, {
                messages: [{ authorId: 'c1', createdAt: daysAgo(1) }],
              }),
            ]),
            dog('Luna', [log('l1', 6, 90)]),
            dog('Max', [log('m1', 1, 40), log('m2', 8, 70)]),
            dog('Bára', [log('b1', 1, 90)]),
          ],
        },
      },
    ]);

    const result = await service.overview(trainer, now);

    expect(
      result.attention.map((item) => [item.kind, item.dog.name, item.label]),
    ).toEqual([
      ['reply', 'Rex', 'Nová zpráva u tréninku'],
      ['inactive', 'Luna', 'Bez tréninku 6 dní'],
      ['low-success', 'Max', 'Úspěšnost 55 % (−30 b.)'],
    ]);
    expect(result.attention[0].activityId).toBe('r1');
    expect(result.attention[2].goalId).toBe('goal-Max');
  });

  it('does not treat an answered message or an old note as news', async () => {
    const service = setup([
      {
        createdAt: daysAgo(40),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('r1', 1, 80, {
                messages: [{ authorId: 't1', createdAt: daysAgo(1) }],
              }),
              log('r2', 20, 80, { note: 'stará poznámka' }),
            ]),
          ],
        },
      },
    ]);

    const result = await service.overview(trainer, now);

    expect(result.attention).toEqual([]);
  });

  it('queues every unanswered client record, oldest first, without handled ones', async () => {
    const service = setup([
      {
        createdAt: daysAgo(40),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('r1', 1, 80, {
                messages: [{ authorId: 'c1', createdAt: daysAgo(1) }],
              }),
              log('r2', 20, 80, { note: 'stará poznámka' }),
              log('r3', 3, 80, {
                note: 'vyřízeno',
                handledBy: [{ handledAt: daysAgo(2) }],
              }),
              log('r4', 4, 80),
            ]),
            dog('Luna', [log('l1', 2, 90, { note: 'otázka' })]),
          ],
        },
      },
    ]);

    const result = await service.overview(trainer, now);

    expect(
      result.clients[0].awaiting.map((item) => [
        item.activityId,
        item.dog.name,
      ]),
    ).toEqual([
      ['r2', 'Rex'],
      ['l1', 'Luna'],
      ['r1', 'Rex'],
    ]);
    expect(
      result.attention
        .filter((item) => item.kind === 'reply')
        .map((item) => item.activityId),
    ).toEqual(['r1', 'l1']);
  });

  it('counts active clients, this week trainings and new clients this month', async () => {
    const service = setup([
      {
        createdAt: daysAgo(3),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [log('r1', 0, 80), log('r2', 1, 60), log('r3', 8, 50)]),
          ],
        },
      },
      { createdAt: daysAgo(40), client: { id: 'c2', name: 'Petr', dogs: [] } },
    ]);

    const result = await service.overview(trainer, now);

    expect(result.metrics).toMatchObject({
      activeClients: 1,
      newClientsThisMonth: 1,
      completedThisWeek: 2,
      weeklySessionChange: 1,
      successRate: 63.3,
      weeklyRateChange: 20,
    });
    expect(result.clients[0].lastTraining?.id).toBe('r1');
    expect(result.clients[1]).toMatchObject({
      name: 'Petr',
      successRate: null,
      lastTraining: null,
    });
  });

  it('builds a client × day activity matrix for the current and previous week', async () => {
    const service = setup([
      {
        createdAt: daysAgo(3),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('r-today', 0, 80),
              log('r-yesterday', 1, 60),
              log('r-old', 10, 40),
            ]),
          ],
        },
      },
    ]);

    const result = await service.overview(trainer, now);

    expect(result.activityMatrix.days).toHaveLength(14);
    expect(result.activityMatrix.days.at(-1)).toBe('2026-11-01');
    expect(result.activityMatrix.rows).toHaveLength(1);
    const row = result.activityMatrix.rows[0];
    expect(row.clientName).toBe('Jana');
    const todayCell = row.cells.find((cell) => cell.date === '2026-10-28');
    expect(todayCell).toMatchObject({
      successRate: 80,
      activityId: 'r-today',
      dogId: 'Rex',
    });
    expect(row.averageSuccessRate).toBe(70);
    expect(result.metrics.unreadNotes).toBe(0);
  });

  it('rounds activity matrix cell and row success rates to 1 decimal place', async () => {
    const service = setup([
      {
        createdAt: daysAgo(3),
        client: {
          id: 'c1',
          name: 'Jana',
          dogs: [
            dog('Rex', [
              log('r1', 0, 80),
              log('r2', 0, 60),
              log('r3', 0, 50),
              log('r4', 1, 100),
              log('r5', 2, 100),
            ]),
          ],
        },
      },
    ]);

    const result = await service.overview(trainer, now);
    const row = result.activityMatrix.rows[0];
    const todayCell = row.cells.find((cell) => cell.date === '2026-10-28');

    expect(todayCell?.successRate).toBe(63.3);
    expect(row.averageSuccessRate).toBe(87.8);
  });
});
