import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { GettingStartedChecklist } from "./GettingStartedChecklist"

let mockSteps: { id: string; isDone: boolean }[] = []
let mockUser: Record<string, unknown> | null = null
const mockUpdateUser = vi.fn()

vi.mock("@/features/auth/hooks/useSession", () => ({
  useSession: () => ({ user: mockUser }),
}))

vi.mock("@/features/auth/lib/auth-client", () => ({
  authClient: {
    updateUser: (...args: unknown[]) => mockUpdateUser(...args) as unknown,
  },
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

function renderChecklist() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GettingStartedChecklist />
    </QueryClientProvider>,
  )
}

const handlerSteps = (done: string[]) =>
  ["dog", "trainer", "goal", "plannedTraining", "completedTraining"].map((id) => ({
    id,
    isDone: done.includes(id),
  }))

describe("GettingStartedChecklist", () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockUpdateUser.mockReset().mockResolvedValue({ error: null })
    server.use(http.get(apiUrl("onboarding"), () => HttpResponse.json({ steps: mockSteps })))
    mockUser = {
      id: "user-1",
      role: "user",
      onboardingCompleted: true,
      onboardingChecklistHidden: false,
    }
  })

  it("ticks off real progress and links only the next step", async () => {
    mockSteps = handlerSteps(["dog"])
    renderChecklist()

    expect(await screen.findByText("1 z 4 hotovo")).toBeInTheDocument()
    expect(screen.getByText("Přidej psa")).toHaveTextContent("hotovo")
    expect(screen.queryByText("Propoj se s trenérem")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Otevřít psy" })).toHaveAttribute("href", "/dogs")
    expect(screen.getAllByRole("link")).toHaveLength(1)
  })

  it("includes the trainer step when the handler said they have a trainer", async () => {
    window.localStorage.setItem("trainloop.onboarding.user-1.trainer", "later")
    mockSteps = handlerSteps(["dog"])
    renderChecklist()

    expect(await screen.findByText("1 z 5 hotovo")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Zadat kód" })).toHaveAttribute("href", "/account")
  })

  it("is hidden for good with Skrýt", async () => {
    mockSteps = handlerSteps([])
    renderChecklist()
    const user = userEvent.setup()

    await user.click(await screen.findByRole("button", { name: "Skrýt checklist Začínáme" }))
    expect(mockUpdateUser).toHaveBeenCalledWith({ onboardingChecklistHidden: true })
  })

  it("praises a finished checklist and stores that it is done", async () => {
    mockSteps = handlerSteps(["dog", "trainer", "goal", "plannedTraining", "completedTraining"])
    renderChecklist()

    expect(await screen.findByRole("heading", { name: "Základ máš hotový" })).toBeInTheDocument()
    expect(mockUpdateUser).toHaveBeenCalledWith({ onboardingChecklistHidden: true })
  })

  it("stays away until the guide is done and after it is hidden", () => {
    mockUser = { ...mockUser, onboardingCompleted: false }
    const { unmount } = renderChecklist()
    expect(screen.queryByText("Začínáme")).not.toBeInTheDocument()
    unmount()

    mockUser = { ...mockUser, onboardingCompleted: true, onboardingChecklistHidden: true }
    renderChecklist()
    expect(screen.queryByText("Začínáme")).not.toBeInTheDocument()
  })
})
