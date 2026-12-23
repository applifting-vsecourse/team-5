import { Dog } from '@/modules/dog/domain/dog';
import { TrainingGoal } from '@/modules/dog/domain/goal';
import { PlanBlock } from '@/modules/dog/domain/plan-block';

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
