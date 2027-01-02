import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"
import { sessionSchema } from "@/lib/goalSchemas"

const planGoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdBy: z.object({ name: z.string() }).nullable().optional(),
  criterion: z.string().nullable(),
  principle: z.string().nullable(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]),
  sessions: z.array(sessionSchema),
})

const planSchema = z.array(
  z.object({
    id: z.string(),
    isArchived: z.boolean(),
    discipline: z.object({ id: z.string(), name: z.string() }),
    goals: z.array(planGoalSchema),
  }),
)

export type PlanGoal = z.infer<typeof planGoalSchema>
export type DogPlan = z.infer<typeof planSchema>

export function dogPlanQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.plan(dogId),
    enabled: Boolean(dogId),
    queryFn: async () => planSchema.parse(await api.get(`dogs/${dogId}/plan`).json()),
  })
}
