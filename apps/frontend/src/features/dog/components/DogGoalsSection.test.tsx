import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { PlanGoal } from "@/features/dog/api/trainingEditor"

import { DogGoalsSection, GoalProgressCard } from "./DogGoalsSection"

const { planHolder } = vi.hoisted(() => ({ planHolder: { data: null as unknown[] | null } }))
vi.mock("@tanstack/react-query", async () => {
  const actual = await vi.importActual("@tanstack/react-query")
  return {
    ...(actual as Record<string, unknown>),
    useQuery: () => ({
      data: planHolder.data,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }),
  }
})
vi.mock("@/features/dog/hooks/useSetDogDiscipline", () => ({
  useSetDogDiscipline: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, search }: { children: ReactNode; search?: { session: string } }) => (
    <a href={search?.session ?? "goal"}>{children}</a>
  ),
}))
vi.mock("@/lib/calendarDate", async () => {
  const actual = await vi.importActual("@/lib/calendarDate")
  return { ...(actual as Record<string, unknown>), todayCalendarDate: () => "2026-11-23" }
})
const goal: PlanGoal = {
  id: "goal",
  title: "Přivolání",
  criterion: "Přiběhne na první povel",
  principle: null,
  status: "ACTIVE",
  createdBy: { name: "Marek" },
  deadline: "2026-11-30",
  sessions: [
    {
      id: "a",
      goalId: "goal",
      title: "V parku",
      isArchived: false,
      position: 0,
      steps: [],
      scheduledTrainings: [
        { id: "a1", date: new Date("2026-11-01"), status: "COMPLETED" },
        { id: "a2", date: new Date("2026-11-02"), status: "COMPLETED" },
        { id: "a3", date: new Date("2026-12-01T00:00:00.000Z"), status: "PLANNED" },
        { id: "a4", date: new Date("2026-11-03"), status: "SKIPPED" },
      ],
    },
    {
      id: "b",
      goalId: "goal",
      title: "Doma",
      isArchived: false,
      position: 1,
      steps: [],
      scheduledTrainings: [],
    },
  ],
}
describe("GoalProgressCard", () => {
  it("shows real occurrence progress, author, criterion and next planned repetition", () => {
    render(
      <GoalProgressCard
        goal={goal}
        dogId="rex"
      />,
    )
    expect(screen.getByText("2 z 3 tréninků")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "67 % tréninků dokončeno" })).toBeInTheDocument()
    expect(screen.getByText(/Cíl nastavil Marek/)).toBeInTheDocument()
    expect(screen.getByText(/Hotovo, když: Přiběhne na první povel/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /V parku/ })).toHaveAttribute("href", "a")
    expect(screen.getByText(/DALŠÍ · TRÉNINK 3/)).toBeInTheDocument()
    expect(screen.queryByText(/ZMEŠKANÝ/)).not.toBeInTheDocument()
  })
  it("calls a planned day that already passed zmeškaný", () => {
    render(
      <GoalProgressCard
        goal={{
          ...goal,
          sessions: [
            {
              ...goal.sessions[0]!,
              scheduledTrainings: [
                { id: "late", date: new Date("2026-11-10T00:00:00.000Z"), status: "PLANNED" },
              ],
            },
          ],
        }}
        dogId="rex"
      />,
    )
    expect(screen.getByText(/ZMEŠKANÝ/)).toBeInTheDocument()
    expect(screen.queryByText(/DALŠÍ/)).not.toBeInTheDocument()
  })
  it("does not invent a next training when nothing is scheduled", () => {
    render(
      <GoalProgressCard
        goal={{
          ...goal,
          sessions: goal.sessions.map((session) => ({ ...session, scheduledTrainings: [] })),
        }}
        dogId="rex"
      />,
    )
    expect(screen.getByText("0 z 0 tréninků")).toBeInTheDocument()
    expect(screen.queryByText(/DALŠÍ/)).not.toBeInTheDocument()
  })
})

describe("DogGoalsSection archive", () => {
  it("keeps archived goals and disciplines behind Archiv", () => {
    const goalRow = (id: string, title: string, status: PlanGoal["status"]): PlanGoal => ({
      id,
      title,
      criterion: null,
      principle: null,
      status,
      sessions: [],
    })
    planHolder.data = [
      {
        id: "poslusnost",
        isArchived: false,
        discipline: { id: "d1", name: "Poslušnost" },
        goals: [
          goalRow("active", "Aktivní cíl", "ACTIVE"),
          goalRow("old", "Starý cíl", "ARCHIVED"),
        ],
      },
      {
        id: "agility",
        isArchived: true,
        discipline: { id: "d2", name: "Agility" },
        goals: [goalRow("gone", "Ukončená disciplína", "ACTIVE")],
      },
      {
        id: "nosework",
        isArchived: false,
        discipline: { id: "d3", name: "Nosework" },
        goals: [goalRow("archived-only", "Archivovaný nosework", "ARCHIVED")],
      },
    ]
    render(
      <DogGoalsSection
        dogId="rex"
        dogName="Rex"
      />,
    )
    const group = screen.getByRole("heading", { name: "Poslušnost" }).closest("section")!
    expect(within(group).getByText("Aktivní cíl")).toBeInTheDocument()
    expect(within(group).queryByText("Starý cíl")).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Nosework" })).not.toBeInTheDocument()
    const archive = screen.getByText("Archiv (3)").closest("details")!
    expect(within(archive).getByText("Starý cíl")).toBeInTheDocument()
    expect(within(archive).getByText("Ukončená disciplína")).toBeInTheDocument()
    expect(within(archive).getByText("Archivovaný nosework")).toBeInTheDocument()
  })
})
