import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render as renderOriginal, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { AccountPage } from "./account"

function render(element: React.ReactNode) {
  return renderOriginal(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {element}
    </QueryClientProvider>,
  )
}

const mockMutate = vi.fn()
const mockNavigate = vi.fn()
const mockUpdateUser = vi.fn()
let mockUser: {
  name: string
  email: string
  role?: string
  trainingRemindersEnabled?: boolean
  emailNotificationsEnabled?: boolean
} | null = {
  name: "Jan Novák",
  email: "jan.novak@example.com",
  trainingRemindersEnabled: true,
  emailNotificationsEnabled: true,
}

vi.mock("@/features/auth/lib/auth-client", () => ({
  authClient: {
    updateUser: (...args: unknown[]) => mockUpdateUser(...args) as unknown,
  },
}))

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => () => ({}),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => mockNavigate,
}))

vi.mock("@/components/Seo", () => ({
  Seo: () => null,
}))

vi.mock("@/features/auth/components/DeleteAccountDialog", () => ({
  DeleteAccountDialog: () => <button>Smazat účet</button>,
}))

vi.mock("@/features/auth/hooks/useSession", () => ({
  useSession: () => ({ user: mockUser }),
}))

vi.mock("@/features/auth/hooks/useSignOut", () => ({
  useSignOut: () => ({
    mutate: mockMutate,
    isPending: false,
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

// The trainer's Tarif card: this month so far and the finished month (#392, #393).
const billingHandlers = () => [
  http.get(apiUrl("billing/tariff"), () =>
    HttpResponse.json({
      month: "2027-01",
      activeClients: 10,
      amountCzk: 343,
      freeActiveClients: 3,
      pricePerActiveClientCzk: 49,
      monthlyCapCzk: 1490,
    }),
  ),
  http.get(apiUrl("billing/statement"), () =>
    HttpResponse.json({
      month: "2026-12",
      activeClients: 9,
      amountCzk: 294,
      status: "DUE",
      paidAt: null,
      lastDeclinedAt: null,
    }),
  ),
]

describe("AccountPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    server.use(
      http.get(apiUrl("dogs"), () => HttpResponse.json([])),
      http.get(apiUrl("invitations/:code"), ({ params }) =>
        HttpResponse.json({
          valid: true,
          code: String(params.code),
          trainerName: "Marek Trenér",
        }),
      ),
      ...billingHandlers(),
    )
    mockUpdateUser.mockResolvedValue({ data: { status: true }, error: null })
    mockUser = {
      name: "Jan Novák",
      email: "jan.novak@example.com",
      emailNotificationsEnabled: true,
    }
  })

  it.each(["user", "trainer"])("omits the training card for %s", (role) => {
    mockUser = { name: "Jan", email: "jan@example.test", role }
    render(<AccountPage />)
    expect(screen.queryByRole("heading", { name: "Tréninky" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /Týdenní plán/ })).not.toBeInTheDocument()
  })

  it("shows the trainer their tariff for the month (#392)", async () => {
    mockUser = { name: "Jana", email: "jana@example.test", role: "trainer" }
    render(<AccountPage />)
    expect(await screen.findByText("343 Kč")).toBeInTheDocument()
    expect(screen.getByText("10 aktivních klientů")).toBeInTheDocument()
    // The finished month below it (#393).
    expect(await screen.findByRole("heading", { name: "prosinec 2026" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zaplatit 294 Kč" })).toBeInTheDocument()
  })

  it("does not show a tariff to a handler (#392)", () => {
    mockUser = { name: "Jan", email: "jan@example.test", role: "user" }
    render(<AccountPage />)
    expect(screen.queryByRole("heading", { name: /^Tarif/ })).not.toBeInTheDocument()
  })

  it("renders page title and actual user details", () => {
    render(<AccountPage />)

    expect(screen.getByRole("heading", { name: "Účet", level: 1 })).toBeInTheDocument()
    expect(screen.getByText("Jan Novák")).toBeInTheDocument()
    expect(screen.getByText("jan.novak@example.com")).toBeInTheDocument()
  })

  it("does not offer appearance settings while dark mode is deferred", () => {
    render(<AccountPage />)
    expect(screen.queryByRole("button", { name: /vzhled/i })).not.toBeInTheDocument()
  })

  it("calls signOut on clicking logout button", async () => {
    const user = userEvent.setup()
    render(<AccountPage />)

    const logoutButton = screen.getByRole("button", { name: /odhlásit se/i })
    await user.click(logoutButton)

    expect(mockMutate).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        onError: expect.any(Function),
      }),
    )
  })

  it("triggers error toast if signOut fails", async () => {
    const { toast } = await import("sonner")
    const user = userEvent.setup()
    render(<AccountPage />)

    const logoutButton = screen.getByRole("button", { name: /odhlásit se/i })
    await user.click(logoutButton)

    const callArgs = mockMutate.mock.calls[0] as [
      unknown,
      { onError?: (err: unknown) => void } | undefined,
    ]
    const onError = callArgs[1]?.onError
    expect(onError).toBeDefined()

    onError?.(new Error("Network failed"))
    expect(toast.error).toHaveBeenCalledWith(
      "Odhlášení se nezdařilo. Zkontrolujte připojení k síti.",
    )
  })

  it("does not render user section if user is null", () => {
    mockUser = null
    render(<AccountPage />)

    expect(screen.queryByText("Jan Novák")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /odhlásit se/i })).not.toBeInTheDocument()
  })

  it("shows the trainer after verifying a code from Account", async () => {
    const user = userEvent.setup()
    mockUser = {
      name: "Jan Psovod",
      email: "psovod@example.com",
      role: "user",
    }
    render(<AccountPage />)

    const codeButton = screen.getByRole("button", { name: /mám kód od trenéra/i })
    expect(codeButton).toBeInTheDocument()

    await user.click(codeButton)
    expect(screen.getByRole("heading", { name: /mám kód od trenéra/i })).toBeInTheDocument()

    const input = screen.getByLabelText(/kód pozvánky/i)
    await user.type(input, "K7M2PQ")

    const submitBtn = screen.getByRole("button", { name: /ověřit kód/i })
    await user.click(submitBtn)

    expect(await screen.findByText("Marek Trenér")).toBeInTheDocument()
  })

  it("does not show 'Mám kód od trenéra' for trainers", () => {
    mockUser = {
      name: "Eva Trenérka",
      email: "trenerka@example.com",
      role: "trainer",
    }
    render(<AccountPage />)

    expect(screen.queryByRole("button", { name: /mám kód od trenéra/i })).not.toBeInTheDocument()
    expect(
      screen.queryByRole("switch", { name: /ranní připomínky tréninků/i }),
    ).not.toBeInTheDocument()
  })

  it("toggles morning training reminders preference for handlers", async () => {
    const user = userEvent.setup()
    mockUpdateUser.mockResolvedValue({ data: { status: true }, error: null })
    mockUser = {
      name: "Jan Psovod",
      email: "psovod@example.com",
      role: "user",
      trainingRemindersEnabled: true,
    }
    render(<AccountPage />)

    const toggle = screen.getByRole("switch", { name: /ranní připomínky tréninků/i })
    expect(toggle).toHaveAttribute("aria-checked", "true")

    await user.click(toggle)

    expect(mockUpdateUser).toHaveBeenCalledWith({ trainingRemindersEnabled: false })
  })

  it("allows disabling e-mail notifications from Account", async () => {
    const user = userEvent.setup()
    render(<AccountPage />)

    const toggle = screen.getByRole("checkbox", { name: /e-mailová upozornění/i })
    expect(toggle).toBeChecked()

    await user.click(toggle)

    expect(mockUpdateUser).toHaveBeenCalledWith({ emailNotificationsEnabled: false })
  })
})
