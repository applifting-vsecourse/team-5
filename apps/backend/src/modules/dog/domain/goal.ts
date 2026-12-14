import { GoalStatus } from '@/modules/dog/domain/enums';

export { GoalStatus };

export type TrainingGoal = {
  id: string;
  dogId: string;
  createdById: string | null;
  title: string;
  discipline: string | null;
  disciplineId: string;
  deadline: string | null;
  criterion: string | null;
  principle: string | null;
  status: GoalStatus;
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export type GoalAuthor = {
  id: string;
  name: string;
};

// A goal as the rest of the app sees it: the row plus who created it, because
// the screen shows the author next to the goal (#62).
export type Goal = TrainingGoal & {
  createdBy: GoalAuthor | null;
};

export type CreateGoalData = {
  deadline?: string;
  criterion?: string;
  title: string;
  discipline?: string;
  principle?: string;
  status?: GoalStatus;
  order?: number;
};

export type UpdateGoalData = {
  deadline?: string;
  criterion?: string;
  title?: string;
  discipline?: string;
  principle?: string;
  status?: GoalStatus;
  order?: number;
};
