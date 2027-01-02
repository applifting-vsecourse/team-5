import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as Router from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { TrainerDogPanel } from "./TrainerDogPanel"

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof Router>("@tanstack/react-router")
  return {
    ...actual,
    Link: ({
      to,
      params,
      children,
      ...props
    }: {
      to?: string
      params?: Record<string, string>
      children?: React.ReactNode
      [key: string]: unknown
    }) => {
      let href = typeof to === "string" ? to : "#"
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          href = href.replace(`$${key}`, value)
        })
      }
      return (
        <a
          href={href}
          {...props}
        >
          {children}
        </a>
      )
    },
  }
})

function respond(routes: Record<string, () => Response>) {
  server.use(...Object.entries(routes).map(([path, resolver]) => http.get(apiUrl(path), resolver)))
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <TrainerDogPanel
          dog={{ id: "d-1", name: "Rex", color: 1 }}
          clientName="Jan Novák"
          onClose={vi.fn()}
        />
      </QueryClientProvider>,
    ),
  }
}

describe("TrainerDogPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("surfaces goal load failures with retry instead of an empty list", async () => {
    const user = userEvent.setup()
    const onGetGoals = vi.fn()
    respond({
      "dogs/d-1/metrics": () =>
        HttpResponse.json({
          timeZone: "Europe/Prague",
          asOf: "2026-10-28",
          weeklyTarget: 4,
          weeklyTrainedDays: 1,
          weeklyTargetReached: false,
          streak: 0,
          successRate: 70,
          ratedSessions: 1,
          weeklyChange: null,
          weeks: [],
        }),
      history: () =>
        HttpResponse.json({
          items: [],
          total: 0,
          page: 1,
          pageSize: 5,
          firstRecordedAt: null,
          summary: {
            month: "2026-10",
            completedSessions: 0,
            trainedDays: 0,
            successRate: null,
          },
        }),
      "dogs/d-1/plan": () => HttpResponse.json([]),
      "dogs/d-1/goals": () => {
        onGetGoals()
        return HttpResponse.error()
      },
    })

    mount()
    expect(await screen.findByText("Cíle se nepodařilo načíst.")).toBeInTheDocument()
    expect(screen.queryByText("Žádný aktivní cíl.")).not.toBeInTheDocument()
    expect(onGetGoals).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Zkusit znovu" }))
    await waitFor(() => expect(onGetGoals).toHaveBeenCalledTimes(2))
  })

  it("shows goal progress from the plan like the dog profile", async () => {
    respond({
      "dogs/d-1/metrics": () => HttpResponse.error(),
      history: () => HttpResponse.error(),
      "dogs/d-1/goals": () =>
        HttpResponse.json([
          {
            id: "g-1",
            dogId: "d-1",
            createdBy: { id: "u-1", name: "Trenér" },
            title: "Přivolání",
            status: "ACTIVE",
            discipline: "Poslušnost",
            principle: null,
            order: 0,
            createdAt: "2026-10-01T10:00:00Z",
            updatedAt: "2026-10-01T10:00:00Z",
          },
        ]),
      "dogs/d-1/plan": () =>
        HttpResponse.json([
          {
            id: "disc-1",
            isArchived: false,
            discipline: { id: "disc-1", name: "Poslušnost" },
            goals: [
              {
                id: "g-1",
                title: "Přivolání",
                criterion: null,
                principle: null,
                status: "ACTIVE",
                sessions: [
                  {
                    id: "s-1",
                    goalId: "g-1",
                    title: "Trénink 1",
                    position: 0,
                    isArchived: false,
                    steps: [],
                    scheduledTrainings: [
                      { id: "t-1", date: "2026-11-02", status: "COMPLETED" },
                      { id: "t-2", date: "2026-11-04", status: "COMPLETED" },
                      { id: "t-3", date: "2026-11-06", status: "COMPLETED" },
                      { id: "t-4", date: "2026-11-30", status: "PLANNED" },
                    ],
                  },
                ],
              },
            ],
          },
        ]),
    })

    const { client } = mount()
    expect(
      await screen.findByRole("progressbar", {
        name: "Přivolání: 3 z 4 tréninků odcvičeno",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText("75 %")).toBeInTheDocument()
    expect(client.getQueryData(dogKeys.goals("d-1"))).toBeDefined()
    expect(client.getQueryData(dogKeys.plan("d-1"))).toBeDefined()
    expect(client.getQueryData(["client-dog-goals", "d-1"])).toBeUndefined()
    expect(client.getQueryData(["client-dog-plan-progress", "d-1"])).toBeUndefined()
  })

  it("offers Naplánovat znovu on the last record when active and linked to a goal training", async () => {
    const user = userEvent.setup()
    respond({
      "dogs/d-1/metrics": () => HttpResponse.error(),
      "dogs/d-1/goals": () => HttpResponse.json([]),
      "dogs/d-1/plan": () => HttpResponse.json([]),
      "goals/g-1/trainings": () => HttpResponse.json([]),
      history: () =>
        HttpResponse.json({
          items: [
            {
              id: "act-1",
              dog: { id: "d-1", name: "Rex", color: 1 },
              goalId: "g-1",
              trainingId: "gt-1",
              canScheduleAgain: true,
              title: "Chůze u nohy",
              status: "COMPLETED",
              completedAt: "2026-11-06T10:00:00Z",
              successRate: 85,
              note: "Skvělé soustředění",
              plannedDurationMinutes: 15,
              messageCount: 0,
              lastMessage: null,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 5,
          firstRecordedAt: "2026-11-06T10:00:00Z",
          summary: {
            month: "2026-11",
            completedSessions: 1,
            trainedDays: 1,
            successRate: 85,
          },
        }),
    })

    mount()
    const button = await screen.findByRole("button", { name: "Naplánovat znovu" })
    await user.click(button)
    expect(screen.getByRole("dialog", { name: "Naplánovat znovu" })).toBeInTheDocument()
  })
})
