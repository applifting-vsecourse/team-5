import { describe, expect, it, vi } from "vitest"
import { ZodError } from "zod"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import {
  createSessionStep,
  reorderSessions,
  reorderSessionSteps,
  scheduleSession,
  updateGoalStatus,
  updateSession,
} from "./editorMutations"
import { markRepliesRead, sendTrainingMessage } from "./trainingMessages"

describe("mutation response validation", () => {
  it.each([
    [
      "create step",
      () => createSessionStep("session", { title: "Step", instruction: "", criterion: "" }),
    ],
    ["reorder steps", () => reorderSessionSteps("session", ["step"])],
    ["rename session", () => updateSession("session", { title: "New title" })],
    ["reorder sessions", () => reorderSessions("goal", ["session"])],
    ["change status", () => updateGoalStatus("goal", "PAUSED")],
    ["schedule session", () => scheduleSession("session", "2026-12-10")],
    ["send message", () => sendTrainingMessage("record", "Reply")],
    ["acknowledge replies", () => markRepliesRead(["receipt"])],
  ])("rejects malformed %s responses", async (_, mutate) => {
    server.use(
      http.post(apiUrl("goal-trainings/session/steps"), () => HttpResponse.json({})),
      http.put(apiUrl("goal-trainings/session/steps/order"), () => HttpResponse.json({})),
      http.patch(apiUrl("goal-trainings/session"), () => HttpResponse.json({})),
      http.put(apiUrl("goals/goal/sessions/order"), () => HttpResponse.json({})),
      http.patch(apiUrl("goals/goal"), () => HttpResponse.json({})),
      http.post(apiUrl("goal-trainings/session/schedule"), () => HttpResponse.json({})),
      http.post(apiUrl("activities/record/messages"), () => HttpResponse.json({})),
      http.post(apiUrl("training-replies/read"), () => HttpResponse.json({})),
    )
    await expect(mutate()).rejects.toBeInstanceOf(ZodError)
  })

  it("parses a session update without requiring detail-only steps", async () => {
    const session = {
      id: "session",
      goalId: "goal",
      title: "New title",
      position: 0,
      isArchived: false,
    }
    server.use(http.patch(apiUrl("goal-trainings/session"), () => HttpResponse.json(session)))
    await expect(updateSession("session", { title: "New title" })).resolves.toEqual(session)
  })

  it("trims a reply and parses its date and nullable author", async () => {
    const onSend = vi.fn()
    server.use(
      http.post(apiUrl("activities/record/messages"), async ({ request }) => {
        onSend(await request.json())
        return HttpResponse.json({
          id: "message",
          workoutLogId: "record",
          text: "Reply",
          createdAt: "2026-12-05T10:00:00Z",
          author: { id: null, name: "Deleted user" },
        })
      }),
    )
    const message = await sendTrainingMessage("record", "  Reply  ")
    expect(onSend).toHaveBeenCalledWith({ text: "Reply" })
    expect(message.createdAt).toEqual(new Date("2026-12-05T10:00:00Z"))
  })

  it("acknowledges only the supplied snapshot in batches of at most 500", async () => {
    const onAcknowledge = vi.fn()
    server.use(
      http.post(apiUrl("training-replies/read"), async ({ request }) => {
        onAcknowledge(await request.json())
        return HttpResponse.json({ ok: true })
      }),
    )
    const ids = Array.from({ length: 501 }, (_, i) => `receipt-${i}`)
    await markRepliesRead(ids)
    expect(onAcknowledge).toHaveBeenCalledTimes(2)
    expect(onAcknowledge).toHaveBeenNthCalledWith(1, { ids: ids.slice(0, 500) })
    expect(onAcknowledge).toHaveBeenNthCalledWith(2, { ids: ["receipt-500"] })
  })
})
