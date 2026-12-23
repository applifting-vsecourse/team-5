import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { reorderSessionSteps } from "@/features/dog/api/editorMutations"
import type { DogPlan } from "@/features/dog/api/trainingEditor"

import { useSessionEditorMutations } from "./useSessionEditorMutations"

vi.mock("@/features/dog/api/editorMutations", () => ({
  createSessionStep: vi.fn(),
  reorderSessionSteps: vi.fn(),
  updateSession: vi.fn(),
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

function mount(queryClient: QueryClient, onPlanSaved = vi.fn()) {
  return renderHook(
    () =>
      useSessionEditorMutations({
        dogId: "dog-1",
        session: { id: "session-1" },
        step: null,
        parentForNew: null,
        title: "Trénink 1",
        setStepDirty: vi.fn(),
        setStep: vi.fn(),
        setParentForNew: vi.fn(),
        setDeleting: vi.fn(),
        setRenaming: vi.fn(),
        onPlanSaved,
      }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    },
  )
}

describe("useSessionEditorMutations reorder", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates the dog plan cache optimistically and invalidates on settle", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    queryClient.setQueryData(dogKeys.plan("dog-1"), makePlan())
    const cancelSpy = vi.spyOn(queryClient, "cancelQueries")
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue()

    let resolveReorder!: () => void
    vi.mocked(reorderSessionSteps).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveReorder = () => resolve([])
        }),
    )

    const onPlanSaved = vi.fn()
    const { result } = mount(queryClient, onPlanSaved)

    let pending!: Promise<void>
    await act(async () => {
      pending = result.current.reorder.mutateAsync(["step-2", "step-1"])
      await Promise.resolve()
    })

    expect(cancelSpy).toHaveBeenCalledWith({ queryKey: dogKeys.plan("dog-1") })
    const optimistic = queryClient.getQueryData<DogPlan>(dogKeys.plan("dog-1"))
    expect(optimistic?.[0]?.goals[0]?.sessions[0]?.steps.map((s) => s.id)).toEqual([
      "step-2",
      "step-1",
    ])

    await act(async () => {
      resolveReorder()
      await pending
    })

    expect(onPlanSaved).toHaveBeenCalledOnce()
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: weekKeys.all })
  })

  it("rolls back the cache when reordering fails", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    queryClient.setQueryData(dogKeys.plan("dog-1"), makePlan())
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue()
    vi.mocked(reorderSessionSteps).mockRejectedValue(new Error("network"))

    const { result } = mount(queryClient)

    await act(async () => {
      await expect(result.current.reorder.mutateAsync(["step-2", "step-1"])).rejects.toThrow(
        "network",
      )
    })

    const rolledBack = queryClient.getQueryData<DogPlan>(dogKeys.plan("dog-1"))
    expect(rolledBack?.[0]?.goals[0]?.sessions[0]?.steps.map((s) => s.id)).toEqual([
      "step-1",
      "step-2",
    ])
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dogKeys.all })
  })
})
