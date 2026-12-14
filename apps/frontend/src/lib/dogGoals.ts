import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"

export const dogGoalSchema = z.object({
  id: z.string(),
  dogId: z.string(),
  createdBy: z.object({ id: z.string().nullable(), name: z.string() }),
  title: z.string().min(1),
  discipline: z.string().nullable(),
  principle: z.string().nullable(),
  criterion: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "PAUSED", "ARCHIVED"]),
  order: z.number(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const dogGoalsSchema = z.array(dogGoalSchema)

export type DogGoal = z.infer<typeof dogGoalSchema>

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
