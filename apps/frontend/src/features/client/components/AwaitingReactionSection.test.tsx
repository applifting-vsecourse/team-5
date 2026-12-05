import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as Router from "@tanstack/react-router"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"

import { AwaitingReactionSection } from "./AwaitingReactionSection"

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof Router>("@tanstack/react-router")
  return {
    ...actual,
    Link: ({
      to,
      params,
      hash,
      children,
      ...props
    }: {
      to?: string
      params?: { dogId?: string; activityId?: string }
      hash?: string
      children?: React.ReactNode
      [key: string]: unknown
    }) => (
      <a
        href={`${String(to)
          .replace("$dogId", params?.dogId ?? "")
          .replace("$activityId", params?.activityId ?? "")}#${hash ?? ""}`}
        {...props}
      >
        {children}
      </a>
    ),
  }
})

vi.mock("@/lib/api-client", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}))

const rex = { id: "dog-rex", name: "Rex", color: 1 }
const awaitingRecord = (activityId: string, title: string, since: string) => ({
  activityId,
  title,
  status: "COMPLETED",
  completedAt: since,
  since,
  dog: rex,
})

const overview = (awaiting: unknown[]) => ({
  metrics: {
    activeClients: 1,
    newClientsThisMonth: 0,
    completedThisWeek: 0,
    weeklySessionChange: 0,
    successRate: null,
    weeklyRateChange: null,
    unreadNotes: 0,
  },
  clients: [
    {
      id: "c-1",
      name: "Jana",
      dogs: [rex],
      successRate: null,
      weeks: [],
      lastTraining: null,
      awaiting,
    },
  ],
  attention: [],
  activityMatrix: { days: [], rows: [] },
})

function serve(awaiting: unknown[]) {
  vi.mocked(api.get).mockReturnValue({
    json: () => Promise.resolve(overview(awaiting)),
  } as unknown as ReturnType<typeof api.get>)
}

const renderSection = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <AwaitingReactionSection clientId="c-1" />
    </QueryClientProvider>,
  )
}

describe("AwaitingReactionSection", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists waiting records oldest first, each opening the record's thread", async () => {
    serve([
      awaitingRecord("a-old", "Přivolání", "2026-11-01T10:00:00Z"),
      awaitingRecord("a-new", "Odložení", "2026-11-03T10:00:00Z"),
    ])
    renderSection()

    const list = await screen.findByRole("list")
    const links = within(list).getAllByRole("link")
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining("Přivolání"),
      expect.stringContaining("Odložení"),
    ])
    expect(links[0]).toHaveAttribute("href", "/dogs/dog-rex/activities/a-old#training-reply")
    expect(screen.getByText("2")).toBeInTheDocument()
  })

  it("marks a record handled without replying", async () => {
    serve([awaitingRecord("a-old", "Přivolání", "2026-11-01T10:00:00Z")])
    vi.mocked(api.post).mockResolvedValue(new Response(null, { status: 204 }) as never)
    renderSection()

    await userEvent.click(await screen.findByRole("button", { name: "Vyřízeno: Rex · Přivolání" }))

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("activities/a-old/handled"))
  })

  it("explains the empty queue", async () => {
    serve([])
    renderSection()

    expect(await screen.findByText(/Na nic nečekáte/)).toBeInTheDocument()
  })
})
