import { GoalStatus, WorkoutStatus } from '@/modules/dog/domain/enums';
import { HistoryRepository } from '@/modules/dog/repositories/history.repository';
import { DogAccessService } from '@/modules/dog/services/dog-access.service';
import { Identity } from '@/shared/auth/domain/identity';
import { mock } from 'jest-mock-extended';
import { HistoryService } from './history.service';

const user = { id: 'u1' } as Identity;

const makeRecord = (
  id: string,
  completedAt: string,
  successRate: number | null,
) => ({
  id,
  title: `Trénink ${id}`,
  status: WorkoutStatus.COMPLETED,
  completedAt: new Date(completedAt),
  successRate,
  note: null,
  videoUrl: null,
  mistakeDetails: null,
  goalId: null as string | null,
  trainingId: null as string | null,
  dog: { id: 'dog-1', name: 'Rex', color: 1, isArchived: false },
  goal: {
    status: GoalStatus.ACTIVE as GoalStatus,
    disciplineEntity: { isArchived: false },
  },
  training: { isArchived: false, steps: [] },
  _count: { messages: 0 },
  messages: [],
});

describe('HistoryService', () => {
  const setup = (monthRecords: ReturnType<typeof makeRecord>[]) => {
    const repository = mock<HistoryRepository>();
    const access = mock<DogAccessService>();
    repository.page.mockResolvedValue({
      items: monthRecords,
      monthRecords,
      total: monthRecords.length,
      page: 1,
      pageSize: 20,
      firstRecordedAt: monthRecords[0]?.completedAt ?? null,
    } as never);
    return new HistoryService(repository, access);
  };

  it('rounds monthly summary successRate to 1 decimal place like training metrics', async () => {
    const service = setup([
      makeRecord('r1', '2026-11-02T10:00:00Z', 80),
      makeRecord('r2', '2026-11-03T10:00:00Z', 60),
      makeRecord('r3', '2026-11-04T10:00:00Z', 50),
      makeRecord('r4', '2026-11-05T10:00:00Z', null),
    ]);

    const result = await service.history(
      user,
      { month: '2026-11' },
      new Date('2026-11-10T12:00:00Z'),
    );

    expect(result.summary.successRate).toBe(63.3);
    expect(result.summary.completedSessions).toBe(4);
    expect(result.summary.trainedDays).toBe(4);
  });

  it('keeps 0% ratings and returns null when no records are rated', async () => {
    const zeroService = setup([
      makeRecord('r1', '2026-11-02T10:00:00Z', 0),
      makeRecord('r2', '2026-11-03T10:00:00Z', 1),
    ]);
    const zeroResult = await zeroService.history(
      user,
      { month: '2026-11' },
      new Date('2026-11-10T12:00:00Z'),
    );
    expect(zeroResult.summary.successRate).toBe(0.5);

    const emptyService = setup([
      makeRecord('r1', '2026-11-02T10:00:00Z', null),
    ]);
    const emptyResult = await emptyService.history(
      user,
      { month: '2026-11' },
      new Date('2026-11-10T12:00:00Z'),
    );
    expect(emptyResult.summary.successRate).toBeNull();
  });

  it('sets canScheduleAgain consistently for ACTIVE vs PAUSED goals', async () => {
    const activeRecord = {
      ...makeRecord('r1', '2026-11-02T10:00:00Z', 80),
      goalId: 'g1',
      trainingId: 't1',
      goal: {
        status: GoalStatus.ACTIVE,
        disciplineEntity: { isArchived: false },
      },
    };
    const pausedRecord = {
      ...makeRecord('r2', '2026-11-03T10:00:00Z', 70),
      goalId: 'g2',
      trainingId: 't2',
      goal: {
        status: GoalStatus.PAUSED,
        disciplineEntity: { isArchived: false },
      },
    };
    const service = setup([activeRecord, pausedRecord]);

    const result = await service.history(
      user,
      { month: '2026-11' },
      new Date('2026-11-10T12:00:00Z'),
    );

    expect(result.items[0].canScheduleAgain).toBe(true);
    expect(result.items[1].canScheduleAgain).toBe(false);
  });
});
