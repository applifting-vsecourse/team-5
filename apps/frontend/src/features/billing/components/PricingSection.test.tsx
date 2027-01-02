import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { PricingSection } from "./PricingSection"

const pricing = {
  freeActiveClients: 3,
  pricePerActiveClientCzk: 49,
  monthlyCapCzk: 1490,
  example: { activeClients: 10, amountCzk: 343 },
}

// The first request fails with 503; later ones succeed, like a short outage.
const failOnceThenServe = (body: Record<string, unknown>) => {
  let calls = 0
  server.use(
    http.get(apiUrl("billing/pricing"), () =>
      calls++ === 0 ? HttpResponse.json({}, { status: 503 }) : HttpResponse.json(body),
    ),
  )
}

const servePricing = (body: Record<string, unknown>) =>
  server.use(http.get(apiUrl("billing/pricing"), () => HttpResponse.json(body)))

function renderWithQuery(element: React.ReactNode) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {element}
    </QueryClientProvider>,
  )
}

const renderSection = () => renderWithQuery(<PricingSection />)

describe("PricingSection (#394)", () => {
  beforeEach(() => {
    servePricing(pricing)
  })

  it("shows the handler free and the trainer's price, cap and the 10-client example", async () => {
    renderSection()
    expect(await screen.findByRole("heading", { name: "Trenér" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Ceník", level: 2 })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Psovod" })).toBeInTheDocument()
    expect(screen.getByText("Zdarma")).toBeInTheDocument()
    expect(screen.getByText("49 Kč")).toBeInTheDocument()
    expect(screen.getByText("První 3 aktivní klienti zdarma.")).toBeInTheDocument()
    expect(screen.getByText(/Nejvýš 1 490 Kč za měsíc/)).toBeInTheDocument()
    expect(
      screen.getByText(/Aktivní klient je psovod, se kterým v daném měsíci/),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Příklad: s 10 aktivními klienty zaplatíš 343 Kč za měsíc."),
    ).toBeInTheDocument()
  })

  it("renders whatever the API serves, so it cannot drift from the tariff in Účet", async () => {
    servePricing({
      freeActiveClients: 5,
      pricePerActiveClientCzk: 59,
      monthlyCapCzk: 990,
      example: { activeClients: 10, amountCzk: 295 },
    })
    renderSection()
    expect(await screen.findByText("59 Kč")).toBeInTheDocument()
    expect(screen.getByText(/zaplatíš 295 Kč za měsíc/)).toBeInTheDocument()
  })

  it("keeps the ceník on the page during an outage, with a retry that loads it", async () => {
    failOnceThenServe(pricing)
    renderSection()

    expect(screen.getByRole("heading", { name: "Ceník", level: 2 })).toBeInTheDocument()
    expect(await screen.findByText("Ceník se nepodařilo načíst")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Zkusit znovu" }))

    expect(
      await screen.findByText("Příklad: s 10 aktivními klienty zaplatíš 343 Kč za měsíc."),
    ).toBeInTheDocument()
  })
})
