import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { useSessionEditorMutations } from "./useSessionEditorMutations"

vi.mock("@/features/dog/api/editorMutations", () => ({
  createSessionStep: vi.fn().mockResolvedValue({}),
  reorderSessionSteps: vi.fn().mockResolvedValue({}),
  updateSession: vi.fn().mockResolvedValue({}),
}))

vi.mock("@/features/dog/api/savePlanBlock", () => ({
  deletePlanBlock: vi.fn().mockResolvedValue({}),
  updatePlanBlock: vi.fn().mockResolvedValue({}),
}))

function createHarness(scheduledTrainings?: { status: "PLANNED" | "COMPLETED" | "SKIPPED" }[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity }, mutations: { retry: false } },
  })
  // Seed unrelated caches to verify narrowed invalidation never touches them.
  client.setQueryData(dogKeys.lists(), [])
  client.setQueryData(dogKeys.detail("dog-1"), { id: "dog-1" })
  client.setQueryData(dogKeys.notes("dog-1"), [])
  client.setQueryData(dogKeys.goals("dog-1"), [])
  client.setQueryData(dogKeys.plan("dog-1"), [])
  client.setQueryData(dogKeys.plan("dog-2"), [])
  client.setQueryData(dogKeys.goalBlocks("goal-1"), [])
  client.setQueryData(weekKeys.week("2026-11-02"), [])
  client.setQueryData(weekKeys.weekMetrics("2026-11-02"), {})
  client.setQueryData(weekKeys.range("2026-11-02", "2026-12-13"), [])
  client.setQueryData(weekKeys.ownerMetrics(), {})

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )

  const invalidateSpy = vi.spyOn(client, "invalidateQueries")
  const hook = renderHook(
    () =>
      useSessionEditorMutations({
        dogId: "dog-1",
        goalId: "goal-1",
        session: { id: "session-1", scheduledTrainings },
        step: null,
        parentForNew: null,
        title: "Nový název",
        setStepDirty: vi.fn(),
        setStep: vi.fn(),
        setParentForNew: vi.fn(),
        setDeleting: vi.fn(),
        setRenaming: vi.fn(),
      }),
    { wrapper },
  )

  return { client, invalidateSpy, ...hook }
}

describe("useSessionEditorMutations", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("invalidates only dog plan and goal blocks on step mutations when unscheduled", async () => {
    const { client, invalidateSpy, result } = createHarness([])

    await act(async () => {
      await result.current.pause.mutateAsync()
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.goalBlocks("goal-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
    expect(client.getQueryState(dogKeys.plan("dog-1"))?.isInvalidated).toBe(true)
    expect(client.getQueryState(dogKeys.goalBlocks("goal-1"))?.isInvalidated).toBe(true)
    expect(client.getQueryState(dogKeys.lists())?.isInvalidated).toBe(false)
    expect(client.getQueryState(dogKeys.notes("dog-1"))?.isInvalidated).toBe(false)
    expect(client.getQueryState(dogKeys.plan("dog-2"))?.isInvalidated).toBe(false)
    expect(client.getQueryState(weekKeys.week("2026-11-02"))?.isInvalidated).toBe(false)
  })

  it("invalidates only dog plan on rename when unscheduled", async () => {
    const { client, invalidateSpy, result } = createHarness([{ status: "COMPLETED" }])

    await act(async () => {
      await result.current.rename.mutateAsync()
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.goalBlocks("goal-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
    expect(client.getQueryState(dogKeys.plan("dog-1"))?.isInvalidated).toBe(true)
    expect(client.getQueryState(dogKeys.goalBlocks("goal-1"))?.isInvalidated).toBe(false)
    expect(client.getQueryState(weekKeys.week("2026-11-02"))?.isInvalidated).toBe(false)
  })

  it("invalidates week and upcoming lists (not metrics or dogKeys.all) when session has planned trainings", async () => {
    const { client, invalidateSpy, result } = createHarness([{ status: "PLANNED" }])

    await act(async () => {
      await result.current.reorder.mutateAsync(["s1", "s2"])
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.goalBlocks("goal-1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: weekKeys.weeks() })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: weekKeys.ranges() })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
    expect(client.getQueryState(weekKeys.week("2026-11-02"))?.isInvalidated).toBe(true)
    expect(client.getQueryState(weekKeys.range("2026-11-02", "2026-12-13"))?.isInvalidated).toBe(
      true,
    )
    expect(client.getQueryState(weekKeys.weekMetrics("2026-11-02"))?.isInvalidated).toBe(false)
    expect(client.getQueryState(weekKeys.ownerMetrics())?.isInvalidated).toBe(false)
  })
})
