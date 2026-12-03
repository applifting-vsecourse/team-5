import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  deleteGoalTemplate,
  goalTemplateKeys,
  updateGoalTemplate,
  type GoalTemplateDetail,
} from "@/features/dog/api/goalTemplates"
import type * as GoalTemplatesModule from "@/features/dog/api/goalTemplates"

import { GoalTemplatePage } from "./GoalTemplatePage"

type BlockerOptions = {
  shouldBlockFn: () => boolean
  enableBeforeUnload?: boolean | (() => boolean)
}

const { navigate, blockerState, blockerProceed, blockerReset } = vi.hoisted(() => ({
  navigate: vi.fn(),
  blockerState: {
    status: "idle",
    lastOptions: null as BlockerOptions | null,
  },
  blockerProceed: vi.fn(),
  blockerReset: vi.fn(),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  useBlocker: (options: BlockerOptions) => {
    blockerState.lastOptions = options
    return blockerState.status === "blocked"
      ? { status: "blocked", proceed: blockerProceed, reset: blockerReset }
      : { status: "idle", proceed: undefined, reset: undefined }
  },
}))

vi.mock("@/features/dog/api/goalTemplates", async () => {
  const actual = await vi.importActual<typeof GoalTemplatesModule>(
    "@/features/dog/api/goalTemplates",
  )
  return {
    ...actual,
    updateGoalTemplate: vi.fn(),
    deleteGoalTemplate: vi.fn(),
  }
})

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

const detail: GoalTemplateDetail = {
  id: "tpl-1",
  title: "Přivolání – základ",
  discipline: "Přivolání",
  trainingCount: 1,
  stepCount: 1,
  updatedAt: new Date("2026-12-01T12:00:00Z"),
  content: {
    version: 1,
    principle: "Klidný návrat.",
    criterion: "Přijde napoprvé.",
    trainings: [
      {
        id: "t1",
        title: "Krátké přivolání",
        isArchived: false,
        steps: [
          {
            id: "s1",
            title: "Zblízka",
            durationMinutes: 5,
            instruction: null,
            criterion: null,
            subSteps: [],
          },
        ],
      },
    ],
  },
}

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  client.setQueryData(goalTemplateKeys.one("tpl-1"), detail)
  client.setQueryData(goalTemplateKeys.own, [
    {
      id: "tpl-1",
      title: detail.title,
      discipline: "Přivolání",
      trainingCount: 1,
      stepCount: 1,
      updatedAt: detail.updatedAt,
    },
    {
      id: "tpl-2",
      title: "Chůze",
      discipline: "Poslušnost",
      trainingCount: 1,
      stepCount: 1,
      updatedAt: detail.updatedAt,
    },
  ])
  vi.spyOn(client, "invalidateQueries").mockResolvedValue()
  return render(
    <QueryClientProvider client={client}>
      <GoalTemplatePage templateId="tpl-1" />
    </QueryClientProvider>,
  )
}

describe("GoalTemplatePage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    blockerState.status = "idle"
    blockerState.lastOptions = null
    vi.mocked(updateGoalTemplate).mockResolvedValue({
      ...detail,
      title: "Přivolání – pokročilé",
      updatedAt: new Date("2026-12-03T12:00:00Z"),
    })
    vi.mocked(deleteGoalTemplate).mockResolvedValue(undefined)
  })

  it("blocks navigation when editing template metadata and allows it after save", async () => {
    const user = userEvent.setup()
    mount()

    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)

    await user.click(screen.getByRole("button", { name: "Upravit vzor" }))
    await user.clear(screen.getByLabelText("Název cíle"))
    await user.type(screen.getByLabelText("Název cíle"), "Přivolání – pokročilé")
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(true)

    await user.click(screen.getByRole("button", { name: "Uložit změny" }))
    await waitFor(() =>
      expect(updateGoalTemplate).toHaveBeenCalledWith(
        "tpl-1",
        expect.objectContaining({ title: "Přivolání – pokročilé", discipline: "Přivolání" }),
      ),
    )
    expect(blockerState.lastOptions?.shouldBlockFn()).toBe(false)
  })

  it("deletes the template after confirmation and navigates back to /templates", async () => {
    const user = userEvent.setup()
    mount()

    await user.click(screen.getByRole("button", { name: "Smazat vzor" }))
    const confirmButtons = screen.getAllByRole("button", { name: "Smazat vzor" })
    await user.click(confirmButtons[confirmButtons.length - 1]!)

    await waitFor(() => expect(deleteGoalTemplate).toHaveBeenCalledWith("tpl-1"))
    expect(navigate).toHaveBeenCalledWith({ to: "/templates" })
  })
})
