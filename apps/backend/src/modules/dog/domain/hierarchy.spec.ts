import { GoalStatus } from '@/modules/dog/domain/goal';
import {
  canScheduleTrainingAgain,
  isGoalEditable,
} from '@/modules/dog/domain/hierarchy';

describe('goal editability and rescheduling rule (#351)', () => {
  const activeContext = {
    goalId: 'g1',
    trainingId: 't1',
    dog: { isArchived: false },
    goal: {
      status: GoalStatus.ACTIVE,
      disciplineEntity: { isArchived: false },
    },
    training: { isArchived: false },
  };

  describe('isGoalEditable', () => {
    it('allows an active goal with active dog and discipline', () => {
      expect(
        isGoalEditable({
          status: GoalStatus.ACTIVE,
          dog: { isArchived: false },
          disciplineEntity: { isArchived: false },
        }),
      ).toBe(true);
    });

    it.each([GoalStatus.PAUSED, GoalStatus.COMPLETED, GoalStatus.ARCHIVED])(
      'rejects a goal with status %s',
      (status) => {
        expect(
          isGoalEditable({
            status,
            dog: { isArchived: false },
            disciplineEntity: { isArchived: false },
          }),
        ).toBe(false);
      },
    );

    it('rejects when dog or discipline is archived or missing', () => {
      expect(
        isGoalEditable({
          status: GoalStatus.ACTIVE,
          dog: { isArchived: true },
          disciplineEntity: { isArchived: false },
        }),
      ).toBe(false);
      expect(
        isGoalEditable({
          status: GoalStatus.ACTIVE,
          dog: { isArchived: false },
          disciplineEntity: { isArchived: true },
        }),
      ).toBe(false);
      expect(
        isGoalEditable({
          status: GoalStatus.ACTIVE,
          dog: { isArchived: false },
          disciplineEntity: null,
        }),
      ).toBe(false);
      expect(
        isGoalEditable({
          status: GoalStatus.ACTIVE,
          dog: { isArchived: false },
          disciplineEntity: undefined,
        }),
      ).toBe(false);
    });
  });

  describe('canScheduleTrainingAgain', () => {
    it('returns true when dog, discipline, goal, and training are all active', () => {
      expect(canScheduleTrainingAgain(activeContext)).toBe(true);
    });

    it.each([GoalStatus.PAUSED, GoalStatus.COMPLETED, GoalStatus.ARCHIVED])(
      'returns false when goal status is %s',
      (status) => {
        expect(
          canScheduleTrainingAgain({
            ...activeContext,
            goal: { ...activeContext.goal, status },
          }),
        ).toBe(false);
      },
    );

    it('returns false when training is archived or links are missing', () => {
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          training: { isArchived: true },
        }),
      ).toBe(false);
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          training: null,
        }),
      ).toBe(false);
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          goalId: null,
        }),
      ).toBe(false);
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          goalId: '',
        }),
      ).toBe(false);
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          trainingId: null,
        }),
      ).toBe(false);
      expect(
        canScheduleTrainingAgain({
          ...activeContext,
          goal: null,
        }),
      ).toBe(false);
    });
  });
});
