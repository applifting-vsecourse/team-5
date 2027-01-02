import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { EditGoalPage, NewGoalPage } from "./GoalEditorPage"

type BlockerOptions = {
  shouldBlockFn: () => boolean
  enableBeforeUnload?: boolean | (() => boolean)
}

type BlockerState = {
  status: "idle" | "blocked"
  lastOptions: BlockerOptions | null
}

const { navigate, save, createGoalMock, blockerState, blockerProceed, blockerReset } = vi.hoisted(
  () => {
    const state: BlockerState = {
      status: "idle",
      lastOptions: null,
    }
    return {
      navigate: vi.fn(),
      save: vi.fn(),
      createGoalMock: vi.fn(),
      blockerState: state,
      blockerProceed: vi.fn(),
      blockerReset: vi.fn(),
    }
  },
)
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  useBlocker: (options: BlockerOptions) => {
    blockerState.lastOptions = options
    return blockerState.status === "blocked"
      ? { status: "blocked", proceed: blockerProceed, reset: blockerReset }
      : { status: "idle", proceed: undefined, reset: undefined }
  },
  Link: ({
    to,
    params,
    children,
    ...props
  }: {
    to?: string
    params?: { dogId?: string; activityId?: string }
    children: ReactNode
    [key: string]: unknown
  }) => {
    let href = typeof to === "string" ? to : "#"
    if (params?.dogId) href = href.replace("$dogId", params.dogId)
    if (params?.activityId) href = href.replace("$activityId", params.activityId)
    return (
      <a
        href={href}
        {...props}
      >
        {children}
      </a>
    )
  },
}))
vi.mock("@/features/dog/hooks/useUpdateGoal", () => ({
  useUpdateGoal: () => ({ mutateAsync: save, isPending: false }),
}))
vi.mock("@/features/dog/hooks/useCreateGoal", () => ({
  useCreateGoal: () => ({ mutate: createGoalMock, isPending: false }),
}))
vi.mock("./EditorSheet", () => ({
  EditorSheet: ({
    isOpen,
    isDirty,
    children,
  }: {
    isOpen: boolean
    isDirty?: boolean
    children: ReactNode
  }) => (isOpen ? <section data-dirty={String(Boolean(isDirty))}>{children}</section> : null),
}))

function mount(returnToActivityId?: string, status = "ACTIVE") {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(dogKeys.detail("dog"), { id: "dog", name: "Rex", disciplines: [] })
  client.setQueryData(dogKeys.goal("goal"), {
    id: "goal",
    dogId: "dog",
    title: "Přivolání",
    status,
    updatedAt: new Date(),
  })
  client.setQueryData(
    [...dogKeys.detail("dog"), "plan"],
    [
      {
        isArchived: false,
        goals: [
          {
            id: "goal",
            sessions: [
              { id: "archived", title: "Archiv", isArchived: true, steps: [] },
              { id: "session", title: "V parku", isArchived: false, steps: [] },
            ],
          },
        ],
      },
    ],
  )
  // Keep this test focused on saving and navigation rather than network refresh.
  vi.spyOn(client, "invalidateQueries").mockResolvedValue()
  return render(
    <QueryClientProvider client={client}>
      <EditGoalPage
        dogId="dog"
        goalId="goal"
        returnToActivityId={returnToActivityId}
      />
    </QueryClientProvider>,
  )
}

describe("save and schedule goal", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    save.mockResolvedValue({})
    blockerState.status = "idle"
    blockerState.lastOptions = null
  })
  it("saves before opening a non-archived training with the schedule flag", async () => {
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole("button", { name: "Upravit cíl" }))
    await user.click(screen.getByRole("button", { name: "Uložit a naplánovat" }))
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: "/dogs/$dogId/goals/$goalId",
        params: { dogId: "dog", goalId: "goal" },
        search: { session: "session", naplanovat: true },
        replace: true,
      }),
    )
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: "Přivolání" }))
  })
  it("keeps the form open and does not navigate after a failed save", async () => {
    save.mockRejectedValueOnce(new Error("Offline"))
    const user = userEvent.setup()
    mount()
    await user.click(screen.getByRole("button", { name: "Upravit cíl" }))
    await user.click(screen.getByRole("button", { name: "Uložit a naplánovat" }))
    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    expect(navigate).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Název cíle")).toHaveValue("Přivolání")
  })
  it("returns to the originating training record after saving changes", async () => {
    const user = userEvent.setup()
    mount("act-1")
    await user.click(screen.getByRole("button", { name: "Zpět na záznam" }))
    expect(navigate).toHaveBeenCalledWith({
      to: "/dogs/$dogId/activities/$activityId",
      params: { dogId: "dog", activityId: "act-1" },
      replace: true,
    })
    navigate.mockClear()
    await user.click(screen.getByRole("button", { name: "Upravit cíl" }))
    await user.click(screen.getByRole("button", { name: "Uložit" }))
    const returnButton = await screen.findByRole("button", { name: "Hotovo, zpět na záznam" })
    await user.click(returnButton)
    expect(navigate).toHaveBeenCalledWith({
      to: "/dogs/$dogId/activities/$activityId",
      params: { dogId: "dog", activityId: "act-1" },
      replace: true,
    })
  })

  it("can archive a newly added training from the goal list", async () => {
    const user = userEvent.setup()
    const onArchive = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    vi.spyOn(client, "invalidateQueries").mockResolvedValue()
    server.use(
      http.patch(apiUrl("goal-trainings/s2"), async ({ request }) => {
        onArchive(await request.json())
        return HttpResponse.json({
          id: "s2",
          goalId: "goal",
          title: "Nový trénink",
          position: 1,
          isArchived: true,
        })
      }),
    )
    client.setQueryData(dogKeys.detail("dog"), { id: "dog", name: "Rex", disciplines: [] })
    client.setQueryData(dogKeys.goal("goal"), {
      id: "goal",
      dogId: "dog",
      title: "Přivolání",
      status: "ACTIVE",
      updatedAt: new Date(),
    })
    client.setQueryData(
      [...dogKeys.detail("dog"), "plan"],
      [
        {
          isArchived: false,
          goals: [
            {
              id: "goal",
              sessions: [
                { id: "s1", title: "V parku", isArchived: false, steps: [] },
                { id: "s2", title: "Nový trénink", isArchived: false, steps: [] },
              ],
            },
          ],
        },
      ],
    )
    render(
      <QueryClientProvider client={client}>
        <EditGoalPage
          dogId="dog"
          goalId="goal"
        />
      </QueryClientProvider>,
    )
    await user.click(screen.getByRole("button", { name: "Další akce pro trénink Nový trénink" }))
    await user.click(await screen.findByRole("menuitem", { name: "Odstranit trénink…" }))
    await user.click(screen.getByRole("button", { name: "Odstranit trénink" }))
    await waitFor(() => expect(onArchive).toHaveBeenCalledWith({ isArchived: true }))
  })
  it("shows a paused goal read-only, like the backend that refuses its edits (#351)", async () => {
    mount(undefined, "PAUSED")
    expect(await screen.findByText("Pozastavený cíl")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Upravit cíl" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Archivovat cíl" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Vrátit mezi aktivní" })).toBeInTheDocument()
  })
  it("hides the goal principle box when no principle is filled", () => {
    mount()
    expect(screen.queryByText("Princip cíle")).not.toBeInTheDocument()
    expect(screen.queryByText("Princip zatím není doplněný.")).not.toBeInTheDocument()
  })
  it("preserves zaznam param when saving and scheduling", async () => {
    const user = userEvent.setup()
    mount("act-1")
    await user.click(screen.getByRole("button", { name: "Upravit cíl" }))
    await user.click(screen.getByRole("button", { name: "Uložit a naplánovat" }))
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: "/dogs/$dogId/goals/$goalId",
        params: { dogId: "dog", goalId: "goal" },
        search: { session: "session", naplanovat: true, zaznam: "act-1" },
        replace: true,
      }),
    )
  })
  it("clears the URL session on Zpět na cíl instead of keeping the editor open", async () => {
    const onSessionChange = vi.fn()
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    client.setQueryData(dogKeys.detail("dog"), { id: "dog", name: "Rex", disciplines: [] })
    client.setQueryData(dogKeys.goal("goal"), {
      id: "goal",
      dogId: "dog",
      title: "Přivolání",
      status: "ACTIVE",
      updatedAt: new Date(),
    })
    client.setQueryData(
      [...dogKeys.detail("dog"), "plan"],
      [
        {
          isArchived: false,
          goals: [
            {
              id: "goal",
              sessions: [{ id: "session", title: "V parku", isArchived: false, steps: [] }],
            },
          ],
        },
      ],
    )
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <EditGoalPage
          dogId="dog"
          goalId="goal"
          selectedSessionId="session"
          onSessionChange={onSessionChange}
        />
      </QueryClientProvider>,
    )
    expect(screen.getByRole("heading", { name: "V parku" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Zpět na cíl" }))
    expect(onSessionChange).toHaveBeenCalledWith(undefined)
    rerender(
      <QueryClientProvider client={client}>
        <EditGoalPage
          dogId="dog"
          goalId="goal"
          selectedSessionId={undefined}
          onSessionChange={onSessionChange}
        />
      </QueryClientProvider>,
    )
    expect(screen.getByRole("heading", { name: "Přivolání" })).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "V parku" })).not.toBeInTheDocument()
  })

  it("blocks navigation when editing a goal with unsaved changes and allows it after save", async () => {
    const user = userEvent.setup()
    mount()

    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)

    await user.click(screen.getByRole("button", { name: "Upravit cíl" }))
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)

    await user.type(screen.getByLabelText("Název cíle"), " v lese")
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(true)
    const beforeUnload = blockerState.lastOptions?.enableBeforeUnload
    expect(typeof beforeUnload === "function" ? beforeUnload() : beforeUnload).toBe(true)

    await user.click(screen.getByRole("button", { name: "Uložit a naplánovat" }))
    await waitFor(() => expect(navigate).toHaveBeenCalled())
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)
  })

  it("blocks navigation on NewGoalPage when dirty and allows navigation after creating", async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    client.setQueryData(dogKeys.detail("dog"), { id: "dog", name: "Rex", disciplines: [] })
    createGoalMock.mockImplementation(
      (_values: unknown, options?: { onSuccess?: (g: { id: string }) => void }) => {
        options?.onSuccess?.({ id: "goal-new" })
      },
    )

    render(
      <QueryClientProvider client={client}>
        <NewGoalPage dogId="dog" />
      </QueryClientProvider>,
    )

    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)

    await user.type(screen.getByLabelText("Název cíle"), "Nový cíl")
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(true)

    await user.click(screen.getByRole("button", { name: "Vytvořit cíl" }))
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: "/dogs/$dogId/goals/$goalId",
        params: { dogId: "dog", goalId: "goal-new" },
        replace: true,
      }),
    )
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)
  })
})
