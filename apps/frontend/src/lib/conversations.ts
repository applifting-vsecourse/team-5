import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { conversationKeys } from "@/lib/conversationKeys"

export const ANSWER_LABELS = { YES: "Ano", PARTIALLY: "Částečně", NO: "Ne" } as const
export const SLEEP_QUALITY_LABELS = { GOOD: "Dobře", POOR: "Špatně" } as const
export const TRAINING_ENVIRONMENT_LABELS = {
  HOME: "Doma",
  OUTDOORS: "Venku",
  TRAINING_GROUND: "Cvičák",
} as const

const dog = z.object({
  id: z.string(),
  name: z.string(),
  color: z.number(),
  ownerId: z.string().optional(),
})
export const trainingMessageSchema = z.object({
  id: z.string(),
  workoutLogId: z.string(),
  text: z.string(),
  createdAt: z.coerce.date(),
  author: z.object({ id: z.string().nullable(), name: z.string() }),
})
const block = z.object({
  id: z.string(),
  title: z.string(),
  position: z.number(),
})
const conversationDetail = z.object({
  id: z.string(),
  title: z.string(),
  dog,
  goalId: z.string().nullable().optional(),
  completedAt: z.coerce.date(),
  successRate: z.number().nullable(),
  note: z.string().nullable(),
  videoUrl: z.string().nullable(),
  mistakeDetails: z.array(z.string()).optional(),
  focus: z.enum(["YES", "PARTIALLY", "NO"]).nullable().optional(),
  repeatedMistakes: z.enum(["YES", "PARTIALLY", "NO"]).nullable().optional(),
  sleepQuality: z.enum(["GOOD", "POOR"]).nullable().optional(),
  environment: z.enum(["HOME", "OUTDOORS", "TRAINING_GROUND"]).nullable().optional(),
  status: z.enum(["COMPLETED", "SKIPPED"]).optional(),
  goal: z
    .object({
      title: z.string(),
      blocks: z.array(block),
    })
    .nullable()
    .optional(),
  // True only for a sharing trainer the client is waiting on (#83).
  awaitingReaction: z.boolean().default(false),
  unreadReplyIds: z.array(z.string()).default([]),
  messages: z.array(trainingMessageSchema),
})
export type ConversationDetail = z.infer<typeof conversationDetail>
const update = trainingMessageSchema.extend({
  activity: z.object({ id: z.string(), title: z.string(), dog }),
})
export type TrainingUpdate = z.infer<typeof update>
export const updatesQueryOptions = () =>
  queryOptions({
    queryKey: conversationKeys.updates(),
    queryFn: async () => z.array(update).parse(await api.get("updates").json()),
  })
export const conversationQueryOptions = (id: string) =>
  queryOptions({
    queryKey: conversationKeys.detail(id),
    enabled: Boolean(id),
    queryFn: async () => conversationDetail.parse(await api.get(`activities/${id}`).json()),
  })

// Vyřízeno (#83): takes a client's record out of the trainer's queue without a reply.
export async function markRecordHandled(activityId: string): Promise<void> {
  await api.post(`activities/${activityId}/handled`)
}
