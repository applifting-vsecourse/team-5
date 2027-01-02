import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError, type NormalizedOptions } from "ky"
import { beforeEach, describe, expect, it, vi } from "vitest"

import * as goalTemplatesApi from "@/features/goal-templates/api/goalTemplates"

import { SaveGoalTemplateButton } from "./SaveGoalTemplateDialog"

vi.mock("@/features/goal-templates/api/goalTemplates", async () => {
  const actual = await vi.importActual<typeof goalTemplatesApi>(
    "@/features/goal-templates/api/goalTemplates",
  )
  const listMock = vi.fn<(discipline: string) => Promise<goalTemplatesApi.GoalTemplateSummary[]>>()
  return {
    ...actual,
    listDisciplineGoalTemplates: listMock,
    disciplineGoalTemplatesQueryOptions: (discipline: string) => ({
      queryKey: actual.goalTemplateKeys.forDiscipline(discipline),
      queryFn: () => listMock(discipline),
    }),
    saveGoalTemplate: vi.fn(),
  }
})

function renderButton(discipline: string | null = "Přivolání") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SaveGoalTemplateButton
        goalId="g1"
        goalTitle="Přivolání – základ"
        discipline={discipline}
      />
    </QueryClientProvider>,
  )
}

describe("SaveGoalTemplateButton", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(goalTemplatesApi.listDisciplineGoalTemplates).mockResolvedValue([])
    vi.mocked(goalTemplatesApi.saveGoalTemplate).mockResolvedValue({
      id: "tpl-new",
      title: "Přivolání – základ",
      discipline: "Přivolání",
      trainingCount: 1,
      stepCount: 2,
      updatedAt: new Date("2026-12-03"),
    })
  })

  it("disables saving with a hint when the goal has no discipline", () => {
    renderButton("Obecné")
    expect(screen.getByRole("button", { name: "Uložit jako vzor" })).toBeDisabled()
    expect(screen.getByText("Nastav cíli disciplínu")).toBeInTheDocument()
  })

  it("prompts to replace when a title clashes case-insensitively and saves after confirmation", async () => {
    const user = userEvent.setup()
    vi.mocked(goalTemplatesApi.listDisciplineGoalTemplates).mockResolvedValue([
      {
        id: "tpl-1",
        title: "přivolání – základ",
        discipline: "Přivolání",
        trainingCount: 1,
        stepCount: 2,
        updatedAt: new Date("2026-12-01"),
      },
    ])
    renderButton("Přivolání")

    await user.click(screen.getByRole("button", { name: "Uložit jako vzor" }))
    await screen.findByText("Nahradit: přivolání – základ")
    await user.click(screen.getByRole("button", { name: "Uložit vzor" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vzor „přivolání – základ“ už v téhle disciplíně je. Potvrď jeho nahrazení.",
    )
    expect(goalTemplatesApi.saveGoalTemplate).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Uložit vzor" }))
    await waitFor(() =>
      expect(goalTemplatesApi.saveGoalTemplate).toHaveBeenCalledWith("g1", {
        title: "Přivolání – základ",
        replaceTemplateId: "tpl-1",
      }),
    )
  })

  it("selects the clashing template when the server responds with 409", async () => {
    const user = userEvent.setup()
    const conflict = new HTTPError(
      new Response(null, { status: 409 }),
      new Request("http://localhost/goals/g1/template"),
      {} as NormalizedOptions,
    )
    Object.defineProperty(conflict, "data", {
      value: { templateId: "tpl-race", title: "Přivolání – základ" },
    })
    vi.mocked(goalTemplatesApi.saveGoalTemplate).mockRejectedValueOnce(conflict)
    renderButton("Přivolání")

    await user.click(screen.getByRole("button", { name: "Uložit jako vzor" }))
    await waitFor(() => expect(goalTemplatesApi.listDisciplineGoalTemplates).toHaveBeenCalled())
    await user.click(screen.getByRole("button", { name: "Uložit vzor" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vzor „Přivolání – základ“ už v téhle disciplíně je. Potvrď jeho nahrazení.",
    )
    expect(screen.getByText("Nahradit: Přivolání – základ")).toBeInTheDocument()
  })

  it("shows an error and blocks saving when existing templates fail to load", async () => {
    const user = userEvent.setup()
    vi.mocked(goalTemplatesApi.listDisciplineGoalTemplates).mockRejectedValueOnce(
      new Error("Offline"),
    )
    renderButton("Přivolání")

    await user.click(screen.getByRole("button", { name: "Uložit jako vzor" }))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nepodařilo se načíst existující vzory v téhle disciplíně.",
    )
    expect(screen.getByRole("button", { name: "Uložit vzor" })).toBeDisabled()
  })
})
