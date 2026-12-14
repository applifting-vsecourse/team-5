export type DogHistoryFilters = {
  dogId?: string
  month?: string
  commentsOnly: boolean
}

export const dogKeys = {
  all: ["dogs"] as const,
  lists: () => [...dogKeys.all, "list"] as const,
  listSummary: () => [...dogKeys.all, "list", "summary"] as const,
  archivedList: () => [...dogKeys.all, "list", "archived"] as const,
  accessible: () => [...dogKeys.all, "accessible"] as const,
  details: () => [...dogKeys.all, "detail"] as const,
  detail: (id: string) => [...dogKeys.details(), id] as const,
  plan: (dogId: string) => [...dogKeys.detail(dogId), "plan"] as const,
  goals: (dogId: string) => [...dogKeys.detail(dogId), "goals"] as const,
  goal: (goalId: string) => [...dogKeys.all, "goal", goalId] as const,
  goalBlocks: (goalId: string) => [...dogKeys.goal(goalId), "blocks"] as const,
  goalTrainings: (goalId: string) => [...dogKeys.goal(goalId), "trainings"] as const,
  activities: (dogId: string) => [...dogKeys.detail(dogId), "activities"] as const,
  activitiesPage: (dogId: string, page: number, pageSize: number) =>
    [...dogKeys.activities(dogId), { page, pageSize }] as const,
  plannedTrainings: (dogId: string) => [...dogKeys.detail(dogId), "planned-trainings"] as const,
  notes: (dogId: string) => [...dogKeys.detail(dogId), "notes"] as const,
  metrics: (dogId: string) => [...dogKeys.detail(dogId), "metrics"] as const,
  history: (filters: DogHistoryFilters) => [...dogKeys.all, "history", filters] as const,
  historyFirst: (dogId: string) => [...dogKeys.all, "history-first", dogId] as const,
}
