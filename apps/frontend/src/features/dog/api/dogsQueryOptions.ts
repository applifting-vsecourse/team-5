import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { dogMetricsQueryOptions as sharedDogMetricsQueryOptions } from "@/lib/dogMetrics"
import { dogDetailQueryOptions, dogPlannedTrainingsQueryOptions } from "@/lib/dogPlan"
import { dogsSchema } from "@/lib/dogSchemas"
import { dogGoalsSchema } from "@/lib/goalSchemas"

import { dogKeys } from "./dogKeys"
import { dogActivityPageSchema, dogNotesSchema } from "./dogSchemas"

export { dogDetailQueryOptions, dogPlannedTrainingsQueryOptions }

export function dogsQueryOptions() {
  return queryOptions({
    queryKey: dogKeys.lists(),
    queryFn: async () => {
      const json = await api.get("dogs").json()
      return dogsSchema.parse(json)
    },
  })
}

export function archivedDogsQueryOptions() {
  return queryOptions({
    queryKey: dogKeys.archivedList(),
    queryFn: async () => {
      const json = await api.get("dogs", { searchParams: { archived: "true" } }).json()
      return dogsSchema.parse(json)
    },
  })
}

export function dogGoalsQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.goals(dogId),
    queryFn: async () => {
      const json = await api.get(`dogs/${dogId}/goals`).json()
      return dogGoalsSchema.parse(json)
    },
    enabled: Boolean(dogId),
  })
}

// Owner-only diary notes for a dog (#70), newest lesson day first.
export function dogNotesQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.notes(dogId),
    queryFn: async () => {
      const json = await api.get(`dogs/${dogId}/notes`).json()
      return dogNotesSchema.parse(json)
    },
    enabled: Boolean(dogId),
  })
}

// One page of the dog's records, newest first (#79). The key sits under
// dogKeys.activities(dogId), so invalidating that refreshes every page.
export function dogActivitiesQueryOptions(dogId: string, page = 1, pageSize = 3) {
  return queryOptions({
    queryKey: [...dogKeys.activities(dogId), { page, pageSize }],
    queryFn: async () => {
      const json = await api
        .get(`dogs/${dogId}/activities`, { searchParams: { page, pageSize } })
        .json()
      return dogActivityPageSchema.parse(json)
    },
    enabled: Boolean(dogId),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export function dogMetricsQueryOptions(dogId: string) {
  return sharedDogMetricsQueryOptions(dogId)
}
