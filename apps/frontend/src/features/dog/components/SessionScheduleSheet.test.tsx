import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, it, vi } from "vitest"

import { dogKeys } from "@/lib/dogKeys"
import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { localDay, SessionScheduleSheet } from "./SessionScheduleSheet"

vi.mock("@/components/EditorSheet", () => ({
  EditorSheet: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
vi.mock("@/components/ui/calendar", () => ({
  Calendar: ({ onSelect }: { onSelect: (dates: Date[]) => void }) => (
    <button onClick={() => onSelect([new Date(2099, 10, 3, 12), new Date(2099, 10, 5, 12)])}>
      Vybrat dva dny
    </button>
  ),
}))

beforeEach(() => {
  vi.clearAllMocks()
  server.use(http.get(apiUrl("goals/goal-1/trainings"), () => HttpResponse.json([])))
})

it("schedules a concrete training and retries only the remaining day after a partial failure", async () => {
  const onSchedule = vi.fn()
  let attempt = 0
  server.use(
    http.post(apiUrl("goal-trainings/session-2/schedule"), async ({ request }) => {
      attempt += 1
      const body = (await request.json()) as { date: string }
      onSchedule(body)
      if (attempt === 2) return HttpResponse.error()
      return HttpResponse.json({
        id: "scheduled",
        trainingId: "session-2",
        goalId: "goal-1",
        dogId: "dog-1",
        date: body.date,
        status: "PLANNED",
        createdAt: "2026-11-01T10:00:00Z",
      })
    }),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(dogKeys.goalTrainings("goal-1"), [])
  const onOpenChange = vi.fn()
  render(
    <QueryClientProvider client={client}>
      <SessionScheduleSheet
        sessionId="session-2"
        goalId="goal-1"
        dogId="dog-1"
        description="Rex"
        isOpen
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole("button", { name: "Vybrat dva dny" }))
  await user.click(screen.getByRole("button", { name: "Naplánovat 2 tréninky" }))
  await screen.findByRole("alert")
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Naplánovat 1 trénink" })).toBeEnabled(),
  )
  await user.click(screen.getByRole("button", { name: "Naplánovat 1 trénink" }))
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  expect(onSchedule).toHaveBeenCalledTimes(3)
  expect(onSchedule).toHaveBeenNthCalledWith(1, { date: "2099-11-03" })
  expect(onSchedule).toHaveBeenLastCalledWith({ date: "2099-11-05" })
})

it("uses the local calendar date instead of converting a selected day to UTC", () => {
  expect(localDay(new Date(2099, 10, 3, 0, 1))).toBe("2099-11-03")
})

it("clears selected days and validation error when closed and reopened", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(dogKeys.goalTrainings("goal-1"), [])
  const onOpenChange = vi.fn()
  const { rerender } = render(
    <QueryClientProvider client={client}>
      <SessionScheduleSheet
        sessionId="session-2"
        goalId="goal-1"
        dogId="dog-1"
        description="Rex"
        isOpen
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole("button", { name: "Vybrat dva dny" }))
  expect(screen.getByRole("button", { name: "Naplánovat 2 tréninky" })).toBeInTheDocument()

  rerender(
    <QueryClientProvider client={client}>
      <SessionScheduleSheet
        sessionId="session-2"
        goalId="goal-1"
        dogId="dog-1"
        description="Rex"
        isOpen={false}
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  )
  rerender(
    <QueryClientProvider client={client}>
      <SessionScheduleSheet
        sessionId="session-2"
        goalId="goal-1"
        dogId="dog-1"
        description="Rex"
        isOpen
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  )

  expect(screen.getByRole("button", { name: "Naplánovat" })).toBeInTheDocument()
  expect(screen.queryByText(/Náhled:/)).not.toBeInTheDocument()
})
