export type PlanBlock = {
  id: string;
  goalId: string;
  trainingId: string;
  parentId: string | null;
  position: number;
  title: string;
  durationMinutes: number;
  instruction: string | null;
  criterion: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type CreatePlanBlockData = {
  title: string;
  instruction?: string;
  durationMinutes?: number;
  criterion?: string;
  // Index among siblings to insert at; missing means "at the end" (#65).
  insertAt?: number;
  // Root step to nest under; sub-steps cannot themselves be split (#67).
  parentId?: string;
};

export type UpdatePlanBlockData = {
  title?: string;
  instruction?: string;
  durationMinutes?: number;
  criterion?: string;
};
