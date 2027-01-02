import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { TrainerTariffSection } from "./TrainerTariffSection"

const serveTariff = (body: Record<string, unknown> | null) =>
  server.use(
    http.get(apiUrl("billing/tariff"), () =>
      body ? HttpResponse.json(body) : HttpResponse.json({}, { status: 503 }),
    ),
  )

const tariff = (activeClients: number, amountCzk: number) => ({
  month: "2027-01",
  activeClients,
  amountCzk,
  freeActiveClients: 3,
  pricePerActiveClientCzk: 49,
  monthlyCapCzk: 1490,
})

function renderSection() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TrainerTariffSection />
    </QueryClientProvider>,
  )
}

describe("TrainerTariffSection (#392)", () => {
  beforeEach(() => {
    serveTariff(tariff(10, 343))
    server.use(
      http.get(apiUrl("billing/statement"), () =>
        HttpResponse.json({
          month: "2026-12",
          activeClients: 9,
          amountCzk: 294,
          status: "PAID",
          paidAt: "2027-01-02T09:00:00.000Z",
          lastDeclinedAt: null,
        }),
      ),
      http.get(apiUrl("billing/pricing"), () =>
        HttpResponse.json({
          freeActiveClients: 3,
          pricePerActiveClientCzk: 49,
          monthlyCapCzk: 1490,
          example: { activeClients: 10, amountCzk: 343 },
        }),
      ),
    )
  })

  it("shows the month, the active clients and the amount", async () => {
    renderSection()
    expect(await screen.findByText("343 Kč")).toBeInTheDocument()
    expect(screen.getByText("10 aktivních klientů")).toBeInTheDocument()
    expect(screen.getByText("zatím tento měsíc · 7 × 49 Kč (3 zdarma)")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Tarif · leden 2027" })).toBeInTheDocument()
    expect(
      screen.getByText(/každý další stojí 49 Kč, nejvýš zaplatíš 1 490 Kč/),
    ).toBeInTheDocument()
  })

  it("shows a free month without repeating that the first clients are free", async () => {
    serveTariff(tariff(2, 0))
    renderSection()
    expect(await screen.findByText("0 Kč")).toBeInTheDocument()
    expect(screen.getByText("2 aktivní klienti")).toBeInTheDocument()
    expect(screen.getByText("zatím tento měsíc")).toBeInTheDocument()
    expect(screen.getAllByText(/aktivní klienti jsou zdarma|je TrainLoop zdarma/)).toHaveLength(1)
  })

  it("explains the cap once it is reached", async () => {
    serveTariff(tariff(40, 1490))
    renderSection()
    expect(await screen.findByText("zatím tento měsíc")).toBeInTheDocument()
    expect(
      await screen.findByText("Platíš strop 1 490 Kč, další klienti už nic nestojí."),
    ).toBeInTheDocument()
  })

  it("shows the month that has ended below the running total (#393)", async () => {
    renderSection()
    expect(await screen.findByText("prosinec 2026")).toBeInTheDocument()
    expect(screen.getByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
  })

  it("offers a retry when the tariff cannot be loaded", async () => {
    serveTariff(null)
    renderSection()
    expect(await screen.findByText("Tarif se nepodařilo načíst")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /znovu/i })).toBeInTheDocument()
  })

  it("opens the full ceník from the card (#394)", async () => {
    renderSection()
    await userEvent.click(screen.getByRole("button", { name: "Zobrazit ceník" }))
    const dialog = await screen.findByRole("dialog", { name: "Ceník" })
    expect(dialog).toHaveTextContent("Psovod")
    expect(
      await screen.findByText("Příklad: trenér s 10 aktivními klienty zaplatí 343 Kč za měsíc."),
    ).toBeInTheDocument()
  })

  it("still offers the ceník when the trainer's own tariff cannot be loaded", async () => {
    serveTariff(null)
    renderSection()
    expect(await screen.findByText("Tarif se nepodařilo načíst")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zobrazit ceník" })).toBeInTheDocument()
  })
})
