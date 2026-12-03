import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { type CalendarDate } from "@/lib/calendarDate"
import { dogKeys } from "@/lib/dogKeys"

const scheduledTrainingResponseSchema = z.object({
  id: z.string(),
  trainingId: z.string().optional(),
  goalId: z.string(),
  dogId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["PLANNED", "COMPLETED", "SKIPPED"]),
})

export type ScheduledGoalTrainingResponse = z.infer<typeof scheduledTrainingResponseSchema>

export async function scheduleGoalTraining(
  goalTrainingId: string,
  date: CalendarDate,
): Promise<ScheduledGoalTrainingResponse> {
  const json = await api
    .post(`goal-trainings/${goalTrainingId}/schedule`, { json: { date } })
    .json()
  return scheduledTrainingResponseSchema.parse(json)
}

export function goalScheduledTrainingsQueryOptions(goalId: string) {
  return queryOptions({
    queryKey: dogKeys.goalTrainings(goalId),
    queryFn: async () => {
      const json = await api.get(`goals/${goalId}/trainings`).json()
      return z.array(scheduledTrainingResponseSchema).parse(json)
    },
    enabled: Boolean(goalId),
  })
}
