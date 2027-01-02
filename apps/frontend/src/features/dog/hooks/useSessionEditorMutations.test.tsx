import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { reorderSessionSteps } from "@/features/dog/api/editorMutations"
import type { DogPlan } from "@/features/dog/api/trainingEditor"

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

vi.mock("@/lib/api-errors", () => ({
  toastApiError: vi.fn(),
}))

const makePlan = (): DogPlan => [
  {
    id: "disc-1",
    isArchived: false,
    discipline: { id: "d-1", name: "Poslušnost" },
    goals: [
      {
        id: "goal-1",
        title: "Sedni",
        criterion: null,
        principle: null,
        status: "ACTIVE",
        sessions: [
          {
            id: "session-1",
            goalId: "goal-1",
            title: "Trénink 1",
            position: 0,
            isArchived: false,
            steps: [
              {
                id: "step-1",
                goalId: "goal-1",
                parentId: null,
                title: "Krok 1",
                instruction: "",
                criterion: "",
                durationMinutes: 2,
                position: 0,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              {
                id: "step-2",
                goalId: "goal-1",
                parentId: null,
                title: "Krok 2",
                instruction: "",
                criterion: "",
                durationMinutes: 3,
                position: 1,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ],
          },
        ],
      },
    ],
  },
]

function createHarness(scheduledTrainings?: { status: "PLANNED" | "COMPLETED" | "SKIPPED" }[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity }, mutations: { retry: false } },
  })
  // Seed unrelated caches to verify narrowed invalidation never touches them.
  client.setQueryData(dogKeys.lists(), [])
  client.setQueryData(dogKeys.detail("dog-1"), { id: "dog-1" })
  client.setQueryData(dogKeys.notes("dog-1"), [])
  client.setQueryData(dogKeys.goals("dog-1"), [])
  client.setQueryData(dogKeys.plan("dog-1"), makePlan())
  client.setQueryData(dogKeys.plan("dog-2"), [])
  client.setQueryData(weekKeys.week("2026-11-02"), [])
  client.setQueryData(weekKeys.weekMetrics("2026-11-02"), {})
  client.setQueryData(weekKeys.range("2026-11-02", "2026-12-13"), [])
  client.setQueryData(weekKeys.ownerMetrics(), {})

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )

  const invalidateSpy = vi.spyOn(client, "invalidateQueries")
  const onPlanSaved = vi.fn()
  const hook = renderHook(
    () =>
      useSessionEditorMutations({
        dogId: "dog-1",
        session: { id: "session-1", scheduledTrainings },
        step: null,
        parentForNew: null,
        title: "Nový název",
        setStepDirty: vi.fn(),
        setStep: vi.fn(),
        setParentForNew: vi.fn(),
        setDeleting: vi.fn(),
        setRenaming: vi.fn(),
        onPlanSaved,
      }),
    { wrapper },
  )

  return { client, invalidateSpy, onPlanSaved, ...hook }
}

describe("useSessionEditorMutations", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(reorderSessionSteps).mockResolvedValue([])
  })

  it("invalidates only dog plan on step mutations when unscheduled", async () => {
    const { client, invalidateSpy, result } = createHarness([])

    await act(async () => {
      await result.current.pause.mutateAsync()
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
    expect(client.getQueryState(dogKeys.plan("dog-1"))?.isInvalidated).toBe(true)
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
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
    expect(client.getQueryState(dogKeys.plan("dog-1"))?.isInvalidated).toBe(true)
    expect(client.getQueryState(weekKeys.week("2026-11-02"))?.isInvalidated).toBe(false)
  })

  it("invalidates week and upcoming lists (not metrics or dogKeys.all) when session has planned trainings", async () => {
    const { client, invalidateSpy, result } = createHarness([{ status: "PLANNED" }])

    await act(async () => {
      await result.current.reorder.mutateAsync(["step-2", "step-1"])
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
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

  it("updates the dog plan cache optimistically and invalidates dog plan on settle", async () => {
    const { client, invalidateSpy, onPlanSaved, result } = createHarness([])
    const cancelSpy = vi.spyOn(client, "cancelQueries")

    let resolveReorder!: () => void
    vi.mocked(reorderSessionSteps).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveReorder = () => resolve([])
        }),
    )

    let pending!: Promise<void>
    await act(async () => {
      pending = result.current.reorder.mutateAsync(["step-2", "step-1"])
      await Promise.resolve()
    })

    expect(cancelSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    const optimistic = client.getQueryData<DogPlan>(dogKeys.plan("dog-1"))
    expect(optimistic?.[0]?.goals[0]?.sessions[0]?.steps.map((s) => s.id)).toEqual([
      "step-2",
      "step-1",
    ])

    await act(async () => {
      resolveReorder()
      await pending
    })

    expect(onPlanSaved).toHaveBeenCalledOnce()
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: weekKeys.all })
  })

  it("rolls back the cache when reordering fails", async () => {
    const { client, invalidateSpy, result } = createHarness([])
    vi.mocked(reorderSessionSteps).mockRejectedValue(new Error("network"))

    await act(async () => {
      await expect(result.current.reorder.mutateAsync(["step-2", "step-1"])).rejects.toThrow(
        "network",
      )
    })

    const rolledBack = client.getQueryData<DogPlan>(dogKeys.plan("dog-1"))
    expect(rolledBack?.[0]?.goals[0]?.sessions[0]?.steps.map((s) => s.id)).toEqual([
      "step-1",
      "step-2",
    ])
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: dogKeys.all })
  })
})
