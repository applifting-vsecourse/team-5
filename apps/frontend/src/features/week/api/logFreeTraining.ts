import { z } from "zod"

import { api } from "@/lib/api-client"

export type FreeTrainingInput = {
  dogId: string
  title: string
  date: string
  rate: string
  note: string
}
const recordedTrainingSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(["COMPLETED", "SKIPPED"]),
  completedAt: z.coerce.date(),
})

export async function logFreeTraining({ dogId, title, date, rate, note }: FreeTrainingInput) {
  return recordedTrainingSchema.parse(
    await api
      .post(`dogs/${dogId}/activities`, {
        json: {
          title: title.trim(),
          completedAt: new Date(`${date}T12:00:00`).toISOString(),
          ...(rate !== "" ? { successRate: Number(rate) } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      })
      .json(),
  )
}
