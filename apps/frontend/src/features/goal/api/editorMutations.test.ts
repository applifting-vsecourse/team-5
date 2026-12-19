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
})
