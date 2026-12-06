import { z } from "zod"

import { api } from "@/lib/api-client"
import { trainingMessageSchema } from "@/lib/conversations"

export async function sendTrainingMessage(activityId: string, text: string) {
  return trainingMessageSchema.parse(
    await api.post(`activities/${activityId}/messages`, { json: { text: text.trim() } }).json(),
  )
}
export async function markRepliesRead(snapshot: string[]) {
  for (let i = 0; i < snapshot.length; i += 500) {
    z.object({ ok: z.literal(true) }).parse(
      await api.post("training-replies/read", { json: { ids: snapshot.slice(i, i + 500) } }).json(),
    )
  }
}
