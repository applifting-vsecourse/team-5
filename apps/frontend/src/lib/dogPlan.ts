import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"

export const planBlockSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  parentId: z.string().nullable().optional(),
  position: z.number(),
  durationMinutes: z.number().int().min(0).max(480).optional(),
  title: z.string(),
  instruction: z.string().nullable(),
  criterion: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const planBlocksSchema = z.array(planBlockSchema)

export type PlanBlock = z.infer<typeof planBlockSchema>

export const sessionSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  title: z.string(),
  position: z.number(),
  isArchived: z.boolean(),
  steps: z.array(planBlockSchema),
  workoutLogs: z.array(z.object({ id: z.string(), completedAt: z.coerce.date() })).optional(),
  scheduledTrainings: z
    .array(
      z.object({
        id: z.string(),
        date: z.coerce.date(),
        status: z.enum(["PLANNED", "COMPLETED", "SKIPPED"]),
      }),
    )
    .optional(),
})

export const planGoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdBy: z.object({ name: z.string() }).nullable().optional(),
  criterion: z.string().nullable(),
  principle: z.string().nullable(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]),
  sessions: z.array(sessionSchema),
})

export const planSchema = z.array(
  z.object({
    id: z.string(),
    isArchived: z.boolean(),
    discipline: z.object({ id: z.string(), name: z.string() }),
    goals: z.array(planGoalSchema),
  }),
)

export type PlanGoal = z.infer<typeof planGoalSchema>
export type TrainingSession = z.infer<typeof sessionSchema>
export type DogPlan = z.infer<typeof planSchema>

export function dogPlanQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.plan(dogId),
    enabled: Boolean(dogId),
    queryFn: async () => planSchema.parse(await api.get(`dogs/${dogId}/plan`).json()),
  })
}
