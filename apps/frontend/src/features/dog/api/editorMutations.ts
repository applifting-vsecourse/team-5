import { z } from "zod"

import { api } from "@/lib/api-client"
import {
  dogGoalSchema,
  planBlockSchema,
  planBlocksSchema,
  sessionSchema,
  type ExerciseFormValues,
} from "@/lib/goalSchemas"

import { trainingSchema } from "./dogSchemas"

const sessionResponseSchema = sessionSchema.omit({ steps: true })

export async function createSessionStep(
  sessionId: string,
  values: ExerciseFormValues & { parentId?: string },
) {
  return planBlockSchema.parse(
    await api.post(`goal-trainings/${sessionId}/steps`, { json: values }).json(),
  )
}
export async function reorderSessionSteps(sessionId: string, ids: string[]) {
  return planBlocksSchema.parse(
    await api.put(`goal-trainings/${sessionId}/steps/order`, { json: { ids } }).json(),
  )
}
export async function updateSession(
  sessionId: string,
  values: { title?: string; isArchived?: boolean },
) {
  return sessionResponseSchema.parse(
    await api.patch(`goal-trainings/${sessionId}`, { json: values }).json(),
  )
}
export async function reorderSessions(goalId: string, ids: string[]) {
  return z
    .array(sessionResponseSchema)
    .parse(await api.put(`goals/${goalId}/sessions/order`, { json: { ids } }).json())
}
export async function updateGoalStatus(
  goalId: string,
  status: z.infer<typeof dogGoalSchema>["status"],
) {
  return dogGoalSchema.parse(await api.patch(`goals/${goalId}`, { json: { status } }).json())
}
export async function scheduleSession(sessionId: string, date: string) {
  return trainingSchema.parse(
    await api.post(`goal-trainings/${sessionId}/schedule`, { json: { date } }).json(),
  )
}
