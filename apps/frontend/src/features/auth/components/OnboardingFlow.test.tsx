import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { OnboardingFlow, type OnboardingDog } from "./OnboardingFlow"

let mockSteps: { id: string; isDone: boolean }[] = []

function renderFlow({
  isTrainer = false,
  ownDogs = [],
}: { isTrainer?: boolean; ownDogs?: OnboardingDog[] } = {}) {
  const onClose = vi.fn()
  const onNavigate = vi.fn()
  const renderAddDog = vi.fn(({ disciplines }: { disciplines: string[] }) => (
    <button type="button">Přidat psa ({disciplines.join(", ")})</button>
  ))
  const onLeave = vi.fn()
  const props = {
    isOpen: true,
    isTrainer,
    userId: "user-1",
    userName: "Jana Nová",
    onClose,
    onNavigate,
    renderAddDog,
    renderEnterCode: ({ onLeave: leave }: { onLeave: () => void }) => (
      <button
        type="button"
        onClick={() => {
          onLeave()
          leave()
        }}
      >
        Zadat kód
      </button>
    ),
    renderInviteClient: () => <button type="button">Pozvat klienta</button>,
  }
  const view = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <OnboardingFlow
        {...props}
        ownDogs={ownDogs}
      />
    </QueryClientProvider>,
  )
  return { ...props, onLeave, user: userEvent.setup(), view }
}

describe("OnboardingFlow", () => {
  beforeEach(() => {
    mockSteps = []
    window.localStorage.clear()
    server.use(http.get(apiUrl("onboarding"), () => HttpResponse.json({ steps: mockSteps })))
  })

  it("asks a handler about a trainer and disciplines, then offers the matching actions", async () => {
    const { user, renderAddDog, onClose, onLeave } = renderFlow()

    expect(screen.getByRole("dialog", { name: "Vítej, Jana!" })).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Jak na sebe části navazují" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Začít" }))

    expect(screen.getByRole("button", { name: "Další" })).toBeDisabled()
    await user.click(screen.getByRole("radio", { name: "Ano, mám od něj kód" }))
    expect(window.localStorage.getItem("trainloop.onboarding.user-1.trainer")).toBe("code")
    await user.click(screen.getByRole("button", { name: "Další" }))

    expect(screen.getByRole("dialog", { name: "Co s psem trénuješ?" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Nosework" }))
    await user.click(screen.getByRole("button", { name: "Další" }))

    expect(screen.getByRole("dialog", { name: "Přidej svého psa" })).toBeInTheDocument()
    expect(renderAddDog).toHaveBeenLastCalledWith({ disciplines: ["Nosework"] })
    await user.click(screen.getByRole("button", { name: "Přidám později" }))

    expect(screen.getByRole("dialog", { name: "Zadej kód od trenéra" })).toBeInTheDocument()
    expect(screen.getByText("Krok 5 ze 6")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Zadat kód" }))
    expect(onLeave).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("leaves out the trainer step for a handler who trains alone", async () => {
    const { user, onClose } = renderFlow()

    await user.click(screen.getByRole("button", { name: "Začít" }))
    await user.click(screen.getByRole("radio", { name: "Trénuju bez trenéra" }))
    await user.click(screen.getByRole("button", { name: "Další" }))
    await user.click(screen.getByRole("button", { name: "Zatím nevím" }))
    await user.click(screen.getByRole("button", { name: "Přidám později" }))

    expect(screen.getByRole("dialog", { name: "Připraveno!" })).toBeInTheDocument()
    expect(screen.queryByText("Propoj se s trenérem")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Jdeme na to" }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("greets a handler who came through an invitation and skips what is done", async () => {
    const { user } = renderFlow({ ownDogs: [{ name: "Rex", trainerNames: ["Marek"] }] })

    expect(
      screen.getByText(/Spolupráce s trenérem Marek už běží a vidí psa Rex/),
    ).toBeInTheDocument()
    expect(screen.getByText("Krok 1 ze 2")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Začít" }))
    expect(screen.getByRole("dialog", { name: "Připraveno!" })).toBeInTheDocument()
  })

  it("lets a trainer invite a client now or later", async () => {
    const { user } = renderFlow({ isTrainer: true })

    await user.click(screen.getByRole("button", { name: "Začít" }))
    await user.click(screen.getByRole("radio", { name: "Ano, pozvu je teď" }))
    await user.click(screen.getByRole("button", { name: "Další" }))
    expect(screen.getByRole("dialog", { name: "Pozvi prvního klienta" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pozvat klienta" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Zpět" }))
    await user.click(screen.getByRole("radio", { name: "Později" }))
    await user.click(screen.getByRole("button", { name: "Další" }))
    expect(
      screen.getByRole("dialog", { name: "Klienty pozveš, až budeš chtít" }),
    ).toBeInTheDocument()
  })

  it("shows a trainer's invitation as done once it exists", async () => {
    mockSteps = [{ id: "invitation", isDone: true }]
    const { user } = renderFlow({ isTrainer: true })

    await user.click(screen.getByRole("button", { name: "Začít" }))
    await user.click(screen.getByRole("radio", { name: "Ano, pozvu je teď" }))
    await user.click(screen.getByRole("button", { name: "Další" }))
    expect(await screen.findByRole("status")).toHaveTextContent("Pozvánka je vytvořená")
  })

  it("closes when skipped", async () => {
    const { user, onClose } = renderFlow()

    await user.click(screen.getByRole("button", { name: "Přeskočit" }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("navigates directly to creating the first goal when the handler already has a dog", async () => {
    mockSteps = [{ id: "dog", isDone: true }]
    const { user, onClose, onNavigate } = renderFlow({
      ownDogs: [{ id: "dog-1", name: "Rex", trainerNames: ["Marek"] }],
    })

    await user.click(screen.getByRole("button", { name: "Začít" }))
    await user.click(screen.getByRole("button", { name: "Nastavit první cíl" }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(onNavigate).toHaveBeenCalledWith("/dogs/dog-1/goals/new")
  })

  it("shows a clear completion state when all onboarding steps are already done", async () => {
    mockSteps = [
      { id: "dog", isDone: true },
      { id: "trainer", isDone: true },
      { id: "goal", isDone: true },
      { id: "plannedTraining", isDone: true },
      { id: "completedTraining", isDone: true },
    ]
    const { user, onClose, onNavigate } = renderFlow({
      ownDogs: [{ id: "dog-1", name: "Rex", trainerNames: ["Marek"] }],
    })

    await user.click(screen.getByRole("button", { name: "Začít" }))
    expect(
      await screen.findByRole("dialog", { name: "Všechno už máš hotové!" }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Přejít do aplikace" }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(onNavigate).toHaveBeenCalledWith("/dashboard")
  })
})
