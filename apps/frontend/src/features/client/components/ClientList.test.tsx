import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as Router from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import type { Client, Invitation } from "@/features/client/api/clientSchemas"

import { ClientCard } from "./ClientCard"
import { ClientList } from "./ClientList"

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
      params?: { clientId?: string; dogId?: string }
      children?: React.ReactNode
      [key: string]: unknown
    }) => {
      const resolvedTo =
        typeof to === "string" ? to.replace("$clientId", params?.clientId ?? "") : "#"
      return (
        <a
          href={resolvedTo}
          {...props}
        >
          {children}
        </a>
      )
    },
  }
})

const mockClients: Client[] = [
  {
    id: "c-1",
    name: "Jan Novák",
    email: "jan.novak@seznam.cz",
    dogs: [
      { id: "d-1", name: "Rex", color: 1, breed: "Border kolie" },
      { id: "d-2", name: "Baryk", color: 3, breed: "Německý ovčák" },
    ],
    createdAt: new Date("2026-10-21T10:00:00Z"),
  },
  {
    id: "c-2",
    name: "Petra Svobodová",
    email: "petra.svobodova@email.cz",
    dogs: [{ id: "d-3", name: "Alík", color: 2, breed: "Kříženec" }],
    createdAt: new Date("2026-10-21T10:00:00Z"),
  },
  {
    id: "c-3",
    name: "Tomáš Dvořák",
    email: "tomas.dvorak@gmail.com",
    dogs: [{ id: "d-4", name: "Lucky", color: 4, breed: "Ohař" }],
    createdAt: new Date("2026-10-21T10:00:00Z"),
  },
]

const mockInvitations: Invitation[] = [
  {
    id: "inv-1",
    code: "K7M2PQ",
    expiresAt: new Date("2026-10-28T10:00:00Z"),
    createdAt: new Date("2026-10-21T10:00:00Z"),
  },
]

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe("ClientCard", () => {
  it.each([0, 49, 50, 64, 65, 80, 100, null])(
    "shows success rate %s without activity-status labels",
    (rate) => {
      render(
        <ClientCard
          client={mockClients[0]!}
          extras={{ successRate: rate, lastActivity: "Před 7 dny" }}
        />,
        { wrapper: createWrapper() },
      )
      expect(
        screen.getByLabelText(rate === null ? "Bez hodnocení" : `Úspěšnost ${rate} %`),
      ).toHaveTextContent(rate === null ? "Bez hodnocení" : `${rate} %`)
    },
  )

  it("shows how many records wait for the trainer's reaction (#83)", () => {
    const { rerender } = render(
      <ClientCard
        client={mockClients[0]!}
        extras={{ successRate: 80, lastActivity: "Dnes", awaitingCount: 2 }}
      />,
      { wrapper: createWrapper() },
    )
    expect(screen.getByText("Čeká na reakci: 2")).toBeInTheDocument()

    rerender(
      <ClientCard
        client={mockClients[0]!}
        extras={{ successRate: 80, lastActivity: "Dnes", awaitingCount: 0 }}
      />,
    )
    expect(screen.queryByText(/Čeká na reakci/)).not.toBeInTheDocument()
  })

  it("renders client name, dog chips and link", () => {
    render(<ClientCard client={mockClients[0]!} />, { wrapper: createWrapper() })

    expect(screen.getByText("Jan Novák")).toBeInTheDocument()
    expect(screen.getByText("Rex")).toBeInTheDocument()
    expect(screen.getByText("Baryk")).toBeInTheDocument()

    const link = screen.getByRole("link", { name: /jan novák/i })
    expect(link).toHaveAttribute("href", "/clients/c-1")
  })
})

const makeOverview = (clients: Client[], options?: { includeClientSummaries?: boolean }) => ({
  metrics: {
    activeClients: clients.length,
    newClientsThisMonth: 0,
    completedThisWeek: 0,
    weeklySessionChange: 0,
    successRate: null,
    weeklyRateChange: null,
    unreadNotes: 0,
  },
  clients: options?.includeClientSummaries
    ? clients.map((client) => ({
        id: client.id,
        name: client.name,
        dogs: client.dogs.map((dog) => ({
          id: dog.id,
          name: dog.name,
          color: dog.color,
        })),
        successRate: 80,
        weeks: [],
        lastTraining: null,
        awaiting: [],
      }))
    : [],
  attention: [],
  activityMatrix: { days: [], rows: [] },
})

function serveClientList(
  clients: Client[],
  invitations: Invitation[] = [],
  options?: { includeClientSummaries?: boolean },
) {
  server.use(
    http.get(apiUrl("clients"), () => HttpResponse.json(clients)),
    http.get(apiUrl("clients/invitations"), () => HttpResponse.json(invitations)),
    http.get(apiUrl("training-replies"), () => HttpResponse.json([])),
    http.get(apiUrl("overview/trainer"), () => HttpResponse.json(makeOverview(clients, options))),
  )
}

describe("ClientList", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders clients list with search and invites without filter tabs", async () => {
    serveClientList(mockClients, mockInvitations, { includeClientSummaries: true })

    render(<ClientList />, { wrapper: createWrapper() })

    expect(screen.getByRole("heading", { level: 1, name: "Klienti" })).toBeInTheDocument()
    expect(screen.getByLabelText("Hledat klienta nebo psa")).toBeInTheDocument()
    expect(screen.queryByRole("tablist", { name: "Filtr klientů" })).not.toBeInTheDocument()

    await waitFor(
      () => {
        expect(screen.getByText("Jan Novák")).toBeInTheDocument()
        expect(screen.getByText("Petra Svobodová")).toBeInTheDocument()
        expect(screen.getByText("Tomáš Dvořák")).toBeInTheDocument()
        expect(screen.getByText(/kód k7m2pq/i)).toBeInTheDocument()
      },
      { timeout: 3000 },
    )
    expect(screen.getByRole("button", { name: /pozvat klienta/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /zrušit pozvánku k7m2pq/i })).toBeInTheDocument()
  })

  it("renders empty state when there are no clients", async () => {
    serveClientList([])

    render(<ClientList />, { wrapper: createWrapper() })

    await waitFor(() => {
      expect(screen.getByText("Zatím nemáte žádné klienty")).toBeInTheDocument()
    })
    expect(screen.getByRole("button", { name: /pozvěte prvního klienta/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pozvat klienta" })).toBeInTheDocument()
  })

  it("opens invite dialog when Pozvat klienta in header is clicked", async () => {
    const user = userEvent.setup()
    serveClientList(mockClients)

    render(<ClientList />, { wrapper: createWrapper() })

    const inviteBtn = await screen.findByRole("button", { name: "Pozvat klienta" })
    await user.click(inviteBtn)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Pozvat klienta e-mailem")).toBeInTheDocument()
  })

  it("sends email invitation when email is submitted in dialog", async () => {
    const user = userEvent.setup()
    const onInvite = vi.fn()
    serveClientList(mockClients)
    server.use(
      http.post(apiUrl("clients/invitations"), async ({ request }) => {
        onInvite(await request.json())
        return HttpResponse.json({
          id: "inv-created",
          code: "NEW123",
          email: "novy@example.com",
          expiresAt: new Date(Date.now() + 100000).toISOString(),
          createdAt: new Date().toISOString(),
        })
      }),
    )

    render(<ClientList />, { wrapper: createWrapper() })

    const inviteBtn = await screen.findByRole("button", { name: "Pozvat klienta" })
    await user.click(inviteBtn)

    const emailInput = screen.getByLabelText("E-mail klienta")
    await user.type(emailInput, "novy@example.com")

    const submitBtn = screen.getByRole("button", { name: /odeslat pozvánku/i })
    await user.click(submitBtn)

    expect(await screen.findByText("Pozvánka odeslána")).toBeInTheDocument()
    expect(screen.getByText("NEW123")).toBeInTheDocument()
    expect(onInvite).toHaveBeenCalledWith({ email: "novy@example.com" })
  })

  it("generates invitation code without email when 'vygenerovat pouze kód' is clicked", async () => {
    const user = userEvent.setup()
    const onInvite = vi.fn()
    serveClientList(mockClients)
    server.use(
      http.post(apiUrl("clients/invitations"), async ({ request }) => {
        onInvite(await request.json())
        return HttpResponse.json({
          id: "inv-code-only",
          code: "CODE99",
          email: null,
          expiresAt: new Date(Date.now() + 100000).toISOString(),
          createdAt: new Date().toISOString(),
        })
      }),
    )

    render(<ClientList />, { wrapper: createWrapper() })

    const inviteBtn = await screen.findByRole("button", { name: "Pozvat klienta" })
    await user.click(inviteBtn)

    const generateOnlyBtn = screen.getByRole("button", {
      name: /vygenerovat pouze kód/i,
    })
    await user.click(generateOnlyBtn)

    expect(await screen.findByText("Kód pozvánky vygenerován")).toBeInTheDocument()
    expect(screen.getByText("CODE99")).toBeInTheDocument()
    expect(onInvite).toHaveBeenCalledWith({})
  })

  it("opens invite dialog when Pozvěte prvního klienta in empty state is clicked", async () => {
    const user = userEvent.setup()
    serveClientList([])

    render(<ClientList />, { wrapper: createWrapper() })

    const emptyCta = await screen.findByRole("button", { name: /pozvěte prvního klienta/i })
    await user.click(emptyCta)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("cancels invitation when Zrušit button is clicked", async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    serveClientList(mockClients, mockInvitations)
    server.use(
      http.delete(apiUrl("clients/invitations/inv-1"), () => {
        onCancel()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    render(<ClientList />, { wrapper: createWrapper() })

    const cancelBtn = await screen.findByRole("button", {
      name: /zrušit pozvánku k7m2pq/i,
    })
    await user.click(cancelBtn)

    await waitFor(() => {
      expect(onCancel).toHaveBeenCalledOnce()
    })
  })

  it("renders error state when request fails", async () => {
    server.use(
      http.get(apiUrl("clients"), () => HttpResponse.error()),
      http.get(apiUrl("clients/invitations"), () => HttpResponse.error()),
      http.get(apiUrl("overview/trainer"), () => HttpResponse.error()),
    )

    render(<ClientList />, { wrapper: createWrapper() })

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument()
      expect(screen.getByText("Chyba při načítání klientů")).toBeInTheDocument()
    })
    expect(screen.getByRole("button", { name: /zkusit znovu/i })).toBeInTheDocument()
  })
})
