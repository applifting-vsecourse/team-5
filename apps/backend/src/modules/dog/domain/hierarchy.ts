import { Dog } from '@/modules/dog/domain/dog';
import { GoalStatus, TrainingGoal } from '@/modules/dog/domain/goal';
import { PlanBlock } from '@/modules/dog/domain/plan-block';

type GoalEditabilityContext = {
  status: GoalStatus;
  dog: { isArchived: boolean };
  disciplineEntity?: { isArchived: boolean } | null;
};

type ScheduleAgainContext = {
  goalId: string | null;
  trainingId: string | null;
  dog: { isArchived: boolean };
  goal?: {
    status: GoalStatus;
    disciplineEntity?: { isArchived: boolean } | null;
  } | null;
  training?: { isArchived: boolean } | null;
};

export function isGoalEditable(goal: GoalEditabilityContext): boolean {
  return (
    goal.status === GoalStatus.ACTIVE &&
    !goal.dog.isArchived &&
    goal.disciplineEntity?.isArchived === false
  );
}

export function canScheduleTrainingAgain(
  context: ScheduleAgainContext,
): boolean {
  if (!context.goalId || !context.trainingId) return false;
  if (!context.goal || !context.training) return false;
  return (
    isGoalEditable({
      status: context.goal.status,
      dog: context.dog,
      disciplineEntity: context.goal.disciplineEntity,
    }) && !context.training.isArchived
  );
}

export type Discipline = {
  id: string;
  name: string;
};

export type DogDiscipline = {
  id: string;
  dogId: string;
  disciplineId: string;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type GoalTraining = {
  id: string;
  goalId: string;
  title: string;
  position: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateGoalTrainingData = { title: string; insertAt?: number };
export type UpdateGoalTrainingData = { title?: string; isArchived?: boolean };
export type TrainingWithSteps = GoalTraining & { steps: PlanBlock[] };
export type TrainingDetail = TrainingWithSteps;
export type DisciplineMembership = DogDiscipline & { discipline: Discipline };
export type DogPlan = (DisciplineMembership & {
  goals: (TrainingGoal & {
    sessions: TrainingWithSteps[];
  })[];
})[];
export type EditableGoal = TrainingGoal & {
  dog: Dog;
  disciplineEntity: DogDiscipline;
};
