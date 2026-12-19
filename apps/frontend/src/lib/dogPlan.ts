import { queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"
import { dogSchema, plannedTrainingsSchema } from "@/lib/dogSchemas"
import { dogGoalSchema, planSchema, trainingsSchema } from "@/lib/goalSchemas"

export function dogDetailQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.detail(dogId),
    queryFn: async () => {
      const json = await api.get(`dogs/${dogId}`).json()
      return dogSchema.parse(json)
    },
    enabled: Boolean(dogId),
  })
}

export function dogPlanQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.plan(dogId),
    enabled: Boolean(dogId),
    queryFn: async () => planSchema.parse(await api.get(`dogs/${dogId}/plan`).json()),
  })
}

export function goalQueryOptions(goalId: string) {
  return queryOptions({
    queryKey: dogKeys.goal(goalId),
    queryFn: async () => {
      const json = await api.get(`goals/${goalId}`).json()
      return dogGoalSchema.parse(json)
    },
    enabled: Boolean(goalId),
  })
}

export function goalTrainingsQueryOptions(goalId: string) {
  return queryOptions({
    queryKey: dogKeys.goalTrainings(goalId),
    queryFn: async () => {
      const json = await api.get(`goals/${goalId}/trainings`).json()
      return trainingsSchema.parse(json)
    },
    enabled: Boolean(goalId),
  })
}

export function dogPlannedTrainingsQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.plannedTrainings(dogId),
    queryFn: async () => {
      const json = await api.get(`dogs/${dogId}/trainings`).json()
      return plannedTrainingsSchema.parse(json)
    },
    enabled: Boolean(dogId),
  })
}
