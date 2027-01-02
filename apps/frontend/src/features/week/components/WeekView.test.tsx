import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as Router from "@tanstack/react-router"
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { dogsListSummaryKey, type DogListItem } from "@/lib/dogsListQueryOptions"
import type * as ScheduleModule from "@/lib/scheduleGoalTraining"
import { scheduleGoalTraining } from "@/lib/scheduleGoalTraining"
import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { moveTraining } from "@/features/week/api/moveTraining"
import { skipTraining, undoSkip } from "@/features/week/api/skipTraining"
import { weekKeys, type WeekTraining } from "@/features/week/api/weekQueryOptions"

import { WeekView } from "./WeekView"

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/lib/scheduleGoalTraining", async () => {
  const actual = await vi.importActual<typeof ScheduleModule>("@/lib/scheduleGoalTraining")
  return {
    ...actual,
    scheduleGoalTraining: vi.fn(),
  }
})

vi.mock("@/features/week/api/moveTraining", () => ({ moveTraining: vi.fn() }))
vi.mock("@/features/week/api/skipTraining", () => ({ skipTraining: vi.fn(), undoSkip: vi.fn() }))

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
      let href = to ?? "#"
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

const aTraining = (overrides: Partial<WeekTraining> = {}): WeekTraining => ({
  id: "t1",
  date: "2026-10-21",
  status: "COMPLETED",
  dog: { id: "d1", name: "Rex", color: 1 },
  goal: { id: "g1", title: "Chůze u nohy" },
  exercises: [
    { id: "b1", title: "Sedni u nohy" },
    { id: "b2", title: "Krok vpřed" },
  ],
  ...overrides,
})

// Seed the cache so the week renders without hitting the API.
const renderWeek = (
  trainings: WeekTraining[],
  weekStart = "2026-10-19",
  goalTrainingsByGoalId: Record<
    string,
    {
      id: string
      trainingId?: string
      goalId: string
      dogId: string
      date: string
      status: "PLANNED" | "COMPLETED" | "SKIPPED"
    }[]
  > = {},
  dogs: DogListItem[] = [],
  today = "2026-10-21",
) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  queryClient.setQueryData(weekKeys.week(weekStart), trainings)
  queryClient.setQueryData(dogsListSummaryKey, dogs)
  queryClient.setQueryData([...weekKeys.week(weekStart), "metrics"], {
    weeklyTarget: 6,
    weeklyPlannedSessions: 6,
    weeklyCompletedSessions: 3,
    weeklySkippedSessions: 0,
    weeklyTrainedDays: 3,
  })
  Object.entries(goalTrainingsByGoalId).forEach(([goalId, items]) => {
    queryClient.setQueryData(dogKeys.goalTrainings(goalId), items)
  })
  const onWeekChange = vi.fn()
  render(
    <QueryClientProvider client={queryClient}>
      <WeekView
        weekStart={weekStart}
        today={today}
        onWeekChange={onWeekChange}
      />
    </QueryClientProvider>,
  )
  return { onWeekChange, queryClient }
}

describe("WeekView", () => {
  const scrollIntoView = vi.fn()
  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView
    scrollIntoView.mockClear()
    server.use(
      http.get(apiUrl("training-replies"), () => HttpResponse.json([])),
      http.get(apiUrl("trainings"), () => HttpResponse.json([])),
      http.get(apiUrl("overview/week-metrics"), () =>
        HttpResponse.json({ weeklyTarget: 6, weeklyTrainedDays: 3 }),
      ),
      http.get(apiUrl("goals/:goalId/trainings"), () => HttpResponse.json([])),
    )
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    )
  })
  afterEach(() => vi.unstubAllGlobals())
  it("shows today's trainings with dog, goal, status and exercises", () => {
    renderWeek([
      aTraining(),
      aTraining({
        id: "t2",
        status: "PLANNED",
        dog: { id: "d2", name: "Bella", color: 3 },
        goal: { id: "g2", title: "Hledání pamlsků" },
        exercises: [{ id: "b3", title: "Čuchej" }],
      }),
    ])

    expect(screen.getByRole("button", { name: /^Vybrat týden/ })).toHaveTextContent("19.–25. října")
    expect(screen.getByRole("radio", { name: /^středa 21\. 10\., dnes/ })).toBeChecked()
    expect(screen.getByRole("heading", { name: /středa 21\. 10\./i })).toBeInTheDocument()

    const [rex, bella] = screen.getAllByRole("listitem")
    if (!rex || !bella) throw new Error("expected two training cards")
    expect(within(rex).getByRole("heading", { name: "Chůze u nohy" })).toBeInTheDocument()
    expect(within(rex).getByText("Hotovo")).toBeInTheDocument()
    expect(within(rex).getByText("Rex")).toBeInTheDocument()
    expect(within(rex).queryByRole("link")).not.toBeInTheDocument()
    expect(within(bella).getByText("Začít")).toBeInTheDocument()
    expect(within(bella).getByText("Bella")).toBeInTheDocument()
    expect(
      within(bella).getByRole("link", { name: "Začít trénink Bella · Hledání pamlsků" }),
    ).toHaveAttribute("href", "/trainings/t2")
  })

  it("marks the days that have a training", () => {
    renderWeek([aTraining(), aTraining({ id: "t2", date: "2026-10-24" })])

    expect(screen.getByRole("radio", { name: /sobota 24\. 10\., tréninků: 1/ })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "čtvrtek 22. 10." })).toBeInTheDocument()
  })

  it("marks overdue planned trainings so past days do not look like volno", () => {
    renderWeek([
      aTraining({
        id: "overdue",
        date: "2026-10-20",
        status: "PLANNED",
        goal: { id: "g0", title: "Zmeškané áčko" },
      }),
    ])

    expect(
      screen.getByRole("radio", { name: /úterý 20\. 10\., tréninků: 1, zmeškané: 1/ }),
    ).toBeInTheDocument()
    const day = screen.getByRole("heading", { name: /úterý 20\. 10\./i })
    expect(within(day).getByText("Zmeškané")).toBeInTheDocument()
    const card = screen.getByRole("listitem")
    expect(within(card).getByText("Zmeškaný")).toBeInTheDocument()
    expect(
      within(card).getByRole("link", { name: "Začít zmeškaný trénink Rex · Zmeškané áčko" }),
    ).toHaveAttribute("href", "/trainings/overdue")
  })

  it("switches to another day", async () => {
    const user = userEvent.setup()
    renderWeek([aTraining()])

    await user.click(screen.getByRole("radio", { name: "čtvrtek 22. 10." }))

    expect(screen.getByRole("heading", { name: /čtvrtek 22\. 10\./ })).toBeInTheDocument()
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" })
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: /čtvrtek 22\. 10\./i }))
    expect(screen.getByText(/Chůze u nohy/)).toBeInTheDocument()
  })

  it("moves a week back and forth with the arrows (#73)", async () => {
    const user = userEvent.setup()
    const { onWeekChange } = renderWeek([])

    await user.click(screen.getByRole("button", { name: "Předchozí týden" }))
    await user.click(screen.getByRole("button", { name: "Další týden" }))

    expect(onWeekChange).toHaveBeenNthCalledWith(1, "2026-10-12")
    expect(onWeekChange).toHaveBeenNthCalledWith(2, "2026-10-26")
  })

  it("says what to do when the whole week is empty", () => {
    renderWeek([])

    expect(screen.getByText(/Na tento týden nemáte nic naplánováno/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Přejít na psy" })).toHaveAttribute("href", "/dogs")
  })

  it("picks the whole week of any day in the month calendar behind the week range", async () => {
    const user = userEvent.setup()
    const { onWeekChange } = renderWeek([])

    await user.click(screen.getByRole("button", { name: /^Vybrat týden/ }))
    const dialog = screen.getByRole("dialog", { name: "Vybrat týden" })

    // Wednesday 7 October lies in the week of Monday 5 October.
    await user.click(within(dialog).getByRole("button", { name: "středa, 7. října 2026" }))

    expect(onWeekChange).toHaveBeenCalledWith("2026-10-05")
  })

  describe("moving a training (#74)", () => {
    beforeEach(() => {
      // Wednesday 21 Oct 2026, the same day as the week's "today".
      vi.useFakeTimers({ toFake: ["Date"] })
      vi.setSystemTime(new Date(2026, 9, 21, 10, 0))
      vi.mocked(moveTraining).mockReset()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it("offers actions only on a planned training", async () => {
      const user = userEvent.setup()
      renderWeek([
        aTraining({ id: "t1", status: "PLANNED" }),
        aTraining({ id: "t2", status: "COMPLETED", goal: { id: "g2", title: "Pac" } }),
      ])

      expect(
        screen.getByRole("button", { name: "Možnosti tréninku Rex · Chůze u nohy" }),
      ).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Možnosti tréninku Rex · Pac" })).toBeNull()
      expect(
        screen.getByRole("link", { name: "Začít trénink Rex · Chůze u nohy" }),
      ).toHaveAttribute("href", "/trainings/t1")
      await user.click(screen.getByRole("button", { name: "Možnosti tréninku Rex · Chůze u nohy" }))
      expect(screen.getByRole("dialog", { name: "Co s tréninkem?" })).toBeInTheDocument()
      expect(screen.getByRole("radio", { name: /Přeskočit tento trénink/ })).toBeInTheDocument()
    })

    it("moves the training to a day in the next week", async () => {
      const user = userEvent.setup()
      vi.mocked(moveTraining).mockResolvedValue({
        id: "t1",
        goalId: "g1",
        dogId: "d1",
        date: "2026-10-27",
      })
      renderWeek([aTraining({ status: "PLANNED" })])

      await user.click(screen.getByRole("button", { name: /^Možnosti tréninku/ }))
      const dialog = screen.getByRole("dialog", { name: "Co s tréninkem?" })
      // The day it is on now cannot be picked, so tomorrow is offered first.
      expect(within(dialog).getByRole("radio", { name: "středa 21. 10." })).toBeDisabled()
      expect(within(dialog).getByRole("radio", { name: "čtvrtek 22. 10." })).toBeChecked()

      await user.click(within(dialog).getByRole("button", { name: "Jiný týden" }))
      await user.click(within(dialog).getByRole("button", { name: "Další týden" }))
      await user.click(within(dialog).getByRole("radio", { name: "úterý 27. 10." }))
      await user.click(within(dialog).getByRole("button", { name: "Přesunout na úterý 27. 10." }))

      expect(moveTraining).toHaveBeenCalledWith("t1", "2026-10-27")
      expect(screen.queryByRole("dialog")).toBeNull()
    })

    it("keeps the dialog open when the move fails", async () => {
      const user = userEvent.setup()
      vi.mocked(moveTraining).mockRejectedValue(new Error("offline"))
      renderWeek([aTraining({ status: "PLANNED" })])

      await user.click(screen.getByRole("button", { name: /^Možnosti tréninku/ }))
      await user.click(screen.getByRole("button", { name: "Přesunout na čtvrtek 22. 10." }))

      expect(screen.getByRole("dialog", { name: "Co s tréninkem?" })).toBeInTheDocument()
    })
  })

  describe("skipping a training (#75)", () => {
    const skipped = {
      id: "t1",
      goalId: "g1",
      dogId: "d1",
      date: "2026-10-21",
      status: "SKIPPED" as const,
    }

    beforeEach(() => {
      vi.mocked(skipTraining).mockReset()
      vi.mocked(undoSkip).mockReset()
    })

    it("skips a planned training after confirmation", async () => {
      const user = userEvent.setup()
      vi.mocked(skipTraining).mockResolvedValue(skipped)
      renderWeek([aTraining({ status: "PLANNED" })])

      await user.click(screen.getByRole("button", { name: /^Možnosti tréninku/ }))
      await user.click(screen.getByRole("radio", { name: /Přeskočit tento trénink/ }))
      const dialog = screen.getByRole("dialog", { name: "Co s tréninkem?" })
      expect(within(dialog).getByRole("radio", { name: /Přeskočit tento trénink/ })).toBeChecked()
      expect(dialog).toHaveTextContent("další tréninky cíle se neposunou")

      await user.click(within(dialog).getByRole("button", { name: "Přeskočit trénink" }))

      expect(skipTraining).toHaveBeenCalledWith("t1")
    })

    it("does not skip when the user keeps the training", async () => {
      const user = userEvent.setup()
      renderWeek([aTraining({ status: "PLANNED" })])

      await user.click(screen.getByRole("button", { name: /^Možnosti tréninku/ }))
      await user.click(screen.getByRole("radio", { name: /Přeskočit tento trénink/ }))
      await user.click(screen.getByRole("button", { name: "Zrušit" }))

      expect(skipTraining).not.toHaveBeenCalled()
      expect(screen.queryByRole("dialog")).toBeNull()
    })

    it("keeps a skipped training in the week and lets the user take the skip back", async () => {
      const user = userEvent.setup()
      vi.mocked(undoSkip).mockResolvedValue({ ...skipped, status: "PLANNED" })
      renderWeek([aTraining({ status: "SKIPPED" })])

      expect(screen.getByText("Přeskočeno")).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: /^Přeskočit trénink/ })).toBeNull()

      await user.click(screen.getByRole("button", { name: "Vrátit přeskočení" }))

      expect(undoSkip).toHaveBeenCalledWith("t1")
    })

    it("does not offer to take back a skip from a past week", () => {
      renderWeek([aTraining({ date: "2026-10-14", status: "SKIPPED" })], "2026-10-12")

      expect(screen.queryByRole("button", { name: /^Vrátit přeskočení/ })).toBeNull()
    })

    it("links a completed training with activityId to its record and thread", () => {
      renderWeek([
        aTraining({
          id: "t1",
          status: "COMPLETED",
          activityId: "act-1",
          dog: { id: "dog-1", name: "Baryk", color: 1 },
        }),
      ])

      const link = screen.getByRole("link", { name: /^Záznam tréninku/ })
      expect(link).toHaveAttribute("href", "/dogs/dog-1/activities/act-1")
      expect(screen.queryByRole("button", { name: /^Přeskočit trénink/ })).toBeNull()
      expect(screen.queryByRole("button", { name: /^Vrátit přeskočení/ })).toBeNull()
    })
  })

  describe("scheduling a training again (#103)", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] })
      vi.setSystemTime(new Date(2026, 9, 21, 10, 0))
      vi.mocked(scheduleGoalTraining).mockReset()
      vi.mocked(toast.success).mockReset()
      vi.mocked(toast.error).mockReset()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it("adds Naplánovat znovu as a 3rd option on planned trainings and marks already planned days", async () => {
      const user = userEvent.setup()
      vi.mocked(scheduleGoalTraining).mockResolvedValue({
        id: "t-new",
        trainingId: "gt-1",
        goalId: "g1",
        dogId: "d1",
        date: "2026-10-27",
        status: "PLANNED",
      })
      renderWeek(
        [
          aTraining({
            id: "t1",
            status: "PLANNED",
            canScheduleAgain: true,
            training: { id: "gt-1", title: "Chůze u nohy" },
          }),
        ],
        "2026-10-19",
        {
          g1: [
            {
              id: "t1",
              trainingId: "gt-1",
              goalId: "g1",
              dogId: "d1",
              date: "2026-10-21",
              status: "PLANNED",
            },
            {
              id: "t-next",
              trainingId: "gt-1",
              goalId: "g1",
              dogId: "d1",
              date: "2026-10-26",
              status: "PLANNED",
            },
          ],
        },
      )

      await user.click(screen.getByRole("button", { name: "Možnosti tréninku Rex · Chůze u nohy" }))
      const dialog = screen.getByRole("dialog", { name: "Co s tréninkem?" })
      await user.click(within(dialog).getByRole("radio", { name: /Naplánovat znovu/ }))

      // Past day and already-planned day in current week are disabled
      expect(
        within(dialog).getByRole("radio", { name: /úterý 20\. 10\., minulý den/ }),
      ).toBeDisabled()
      const wednesday = within(dialog).getByRole("radio", {
        name: /středa 21\. 10\., už naplánováno/,
      })
      expect(wednesday).toBeDisabled()
      expect(wednesday).toHaveTextContent("Už naplánováno")

      // Switch to next week: Monday 26. 10. is already planned, Tuesday 27. 10. is selectable
      await user.click(within(dialog).getByRole("button", { name: "Další týden" }))
      const mondayNext = within(dialog).getByRole("radio", {
        name: /pondělí 26\. 10\., už naplánováno/,
      })
      expect(mondayNext).toBeDisabled()
      expect(mondayNext).toHaveTextContent("Už naplánováno")

      await user.click(within(dialog).getByRole("radio", { name: "úterý 27. 10." }))
      await user.click(within(dialog).getByRole("button", { name: "Naplánovat na úterý 27. 10." }))

      expect(scheduleGoalTraining).toHaveBeenCalledWith("gt-1", "2026-10-27")
      expect(toast.success).toHaveBeenCalledWith("Trénink je naplánovaný na úterý 27. 10.")
      expect(screen.queryByRole("dialog")).toBeNull()
    })

    it("opens Naplánovat znovu directly from completed and skipped trainings", async () => {
      const user = userEvent.setup()
      vi.mocked(scheduleGoalTraining).mockResolvedValue({
        id: "t-new",
        trainingId: "gt-2",
        goalId: "g2",
        dogId: "d1",
        date: "2026-10-23",
        status: "PLANNED",
      })
      renderWeek(
        [
          aTraining({
            id: "t-completed",
            status: "COMPLETED",
            canScheduleAgain: true,
            goal: { id: "g2", title: "Přivolání" },
            training: { id: "gt-2", title: "Přivolání v parku" },
          }),
          aTraining({
            id: "t-skipped",
            status: "SKIPPED",
            canScheduleAgain: true,
            goal: { id: "g3", title: "Odložení" },
            training: { id: "gt-3", title: "Odložení za pochodu" },
          }),
        ],
        "2026-10-19",
        {
          g2: [
            {
              id: "t-planned",
              trainingId: "gt-2",
              goalId: "g2",
              dogId: "d1",
              date: "2026-10-22",
              status: "PLANNED",
            },
          ],
          g3: [],
        },
      )

      // Both completed and skipped have the ⋯ action button
      expect(
        screen.getByRole("button", { name: "Možnosti tréninku Rex · Odložení za pochodu" }),
      ).toBeInTheDocument()

      await user.click(
        screen.getByRole("button", { name: "Možnosti tréninku Rex · Přivolání v parku" }),
      )
      const dialog = screen.getByRole("dialog", { name: "Naplánovat znovu" })
      const thursday = within(dialog).getByRole("radio", {
        name: /čtvrtek 22\. 10\., už naplánováno/,
      })
      expect(thursday).toBeDisabled()
      expect(thursday).toHaveTextContent("Už naplánováno")

      await user.click(within(dialog).getByRole("radio", { name: "pátek 23. 10." }))
      await user.click(within(dialog).getByRole("button", { name: "Naplánovat na pátek 23. 10." }))

      expect(scheduleGoalTraining).toHaveBeenCalledWith("gt-2", "2026-10-23")
      expect(toast.success).toHaveBeenCalledWith("Trénink je naplánovaný na pátek 23. 10.")
    })

    it("hides Naplánovat znovu when archived or without goalTrainingId", async () => {
      const user = userEvent.setup()
      renderWeek([
        aTraining({
          id: "t-archived-planned",
          status: "PLANNED",
          canScheduleAgain: false,
          training: { id: "gt-arch", title: "Archivovaný plán" },
        }),
        aTraining({
          id: "t-archived-completed",
          status: "COMPLETED",
          canScheduleAgain: false,
          training: { id: "gt-arch-2", title: "Archivovaný hotový" },
        }),
        aTraining({
          id: "t-adhoc-skipped",
          status: "SKIPPED",
          goal: { id: "g4", title: "Volný trénink" },
        }),
      ])

      expect(
        screen.queryByRole("button", { name: "Možnosti tréninku Rex · Archivovaný hotový" }),
      ).toBeNull()
      expect(
        screen.queryByRole("button", { name: "Možnosti tréninku Rex · Volný trénink" }),
      ).toBeNull()

      await user.click(
        screen.getByRole("button", { name: "Možnosti tréninku Rex · Archivovaný plán" }),
      )
      const dialog = screen.getByRole("dialog", { name: "Co s tréninkem?" })
      expect(within(dialog).queryByRole("radio", { name: /Naplánovat znovu/ })).toBeNull()
    })
  })

  describe("neglected disciplines (#95)", () => {
    const rex: DogListItem = {
      id: "d1",
      name: "Rex",
      color: 1,
      disciplines: ["Poslušnost", "Agility", "Stopa"],
    }
    const notices = () => screen.queryByRole("region", { name: "Disciplíny bez tréninku" })
    beforeEach(() => window.localStorage.clear())

    it("lists the dog's disciplines without a planned or completed training this week", () => {
      renderWeek(
        [
          aTraining({ goal: { id: "g1", title: "Chůze u nohy", discipline: "poslušnost" } }),
          aTraining({
            id: "t2",
            status: "SKIPPED",
            goal: { id: "g2", title: "Slalom", discipline: "Agility" },
          }),
        ],
        "2026-10-19",
        {},
        [rex],
      )
      const region = notices()
      if (!region) throw new Error("expected the notice")
      expect(region).toHaveTextContent("Rex · Tento týden bez tréninku: Agility, Stopa")
    })

    it("hides the notice for the shown week and remembers it after reload", async () => {
      const user = userEvent.setup()
      const { queryClient } = renderWeek([], "2026-10-19", {}, [rex])
      await user.click(
        screen.getByRole("button", { name: "Skrýt upozornění pro Rex na tento týden" }),
      )
      expect(notices()).not.toBeInTheDocument()
      expect(window.localStorage.getItem("trainloop.week.2026-10-19.neglected.d1")).toBe("hidden")
      queryClient.clear()

      renderWeek([], "2026-10-19", {}, [rex])
      expect(notices()).not.toBeInTheDocument()
    })

    it("shows the notice again in the next week", () => {
      window.localStorage.setItem("trainloop.week.2026-10-19.neglected.d1", "hidden")
      renderWeek([], "2026-10-26", {}, [rex], "2026-10-27")
      expect(notices()).toBeInTheDocument()
    })

    it("warns only in the current week, not when browsing past or future weeks", () => {
      renderWeek([], "2026-10-12", {}, [rex])
      expect(notices()).not.toBeInTheDocument()
      cleanup()
      renderWeek([], "2026-10-26", {}, [rex])
      expect(notices()).not.toBeInTheDocument()
    })

    it("keeps the keyboard focus on the next notice, then on the week heading", async () => {
      const user = userEvent.setup()
      const bo: DogListItem = { ...rex, id: "d2", name: "Bo" }
      renderWeek([], "2026-10-19", {}, [rex, bo])
      await user.click(
        screen.getByRole("button", { name: "Skrýt upozornění pro Rex na tento týden" }),
      )
      const boButton = screen.getByRole("button", {
        name: "Skrýt upozornění pro Bo na tento týden",
      })
      expect(boButton).toHaveFocus()
      await user.click(boButton)
      expect(notices()).not.toBeInTheDocument()
      expect(screen.getByRole("heading", { level: 1, name: "Tento týden" })).toHaveFocus()
    })

    it("still hides the notice when the browser refuses to store it", async () => {
      const user = userEvent.setup()
      const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError")
      })
      renderWeek([], "2026-10-19", {}, [rex])
      await user.click(
        screen.getByRole("button", { name: "Skrýt upozornění pro Rex na tento týden" }),
      )
      expect(notices()).not.toBeInTheDocument()
      setItem.mockRestore()
    })

    it("stays silent when every discipline has a training", () => {
      renderWeek(
        [
          aTraining({
            status: "PLANNED",
            goal: { id: "g1", title: "Chůze", discipline: "Poslušnost" },
          }),
        ],
        "2026-10-19",
        {},
        [{ ...rex, disciplines: ["Poslušnost"] }],
      )
      expect(notices()).not.toBeInTheDocument()
    })
  })
})
