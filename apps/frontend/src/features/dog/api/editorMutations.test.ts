import { beforeEach, describe, expect, it, vi } from "vitest"
import { ZodError } from "zod"

import { api } from "@/lib/api-client"

import {
  createSessionStep,
  reorderSessions,
  reorderSessionSteps,
  scheduleSession,
  updateGoalStatus,
  updateSession,
} from "./editorMutations"
import { markRepliesRead, sendTrainingMessage } from "./trainingMessages"

vi.mock("@/lib/api-client", () => ({ api: { post: vi.fn(), put: vi.fn(), patch: vi.fn() } }))

beforeEach(() => vi.resetAllMocks())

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
    const response = { json: () => Promise.resolve({}) } as never
    vi.mocked(api.post).mockReturnValue(response)
    vi.mocked(api.put).mockReturnValue(response)
    vi.mocked(api.patch).mockReturnValue(response)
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
    vi.mocked(api.patch).mockReturnValue({ json: () => Promise.resolve(session) } as never)
    await expect(updateSession("session", { title: "New title" })).resolves.toEqual(session)
  })

  it("trims a reply and parses its date and nullable author", async () => {
    vi.mocked(api.post).mockReturnValue({
      json: () =>
        Promise.resolve({
          id: "message",
          workoutLogId: "record",
          text: "Reply",
          createdAt: "2026-12-05T10:00:00Z",
          author: { id: null, name: "Deleted user" },
        }),
    } as never)
    const message = await sendTrainingMessage("record", "  Reply  ")
    expect(api.post).toHaveBeenCalledWith("activities/record/messages", { json: { text: "Reply" } })
    expect(message.createdAt).toEqual(new Date("2026-12-05T10:00:00Z"))
  })

  it("acknowledges only the supplied snapshot in batches of at most 500", async () => {
    vi.mocked(api.post).mockReturnValue({ json: () => Promise.resolve({ ok: true }) } as never)
    const ids = Array.from({ length: 501 }, (_, i) => `receipt-${i}`)
    await markRepliesRead(ids)
    expect(api.post).toHaveBeenCalledTimes(2)
    expect(api.post).toHaveBeenNthCalledWith(1, "training-replies/read", {
      json: { ids: ids.slice(0, 500) },
    })
    expect(api.post).toHaveBeenNthCalledWith(2, "training-replies/read", {
      json: { ids: ["receipt-500"] },
    })
  })
})
