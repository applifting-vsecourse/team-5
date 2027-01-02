import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { PricingSection } from "./PricingSection"

let mockPricing: Record<string, unknown> | Error
vi.mock("@/lib/api-client", () => ({
  api: {
    get: (path: string) => ({
      json: () =>
        path === "billing/pricing"
          ? mockPricing instanceof Error
            ? Promise.reject(mockPricing)
            : Promise.resolve(mockPricing)
          : Promise.reject(new Error(`unexpected ${path}`)),
    }),
  },
}))

function renderSection() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PricingSection />
    </QueryClientProvider>,
  )
}

describe("PricingSection (#394)", () => {
  beforeEach(() => {
    mockPricing = {
      freeActiveClients: 3,
      pricePerActiveClientCzk: 49,
      monthlyCapCzk: 1490,
      example: { activeClients: 10, amountCzk: 343 },
    }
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
    expect(screen.getByText(/Aktivní klient je psovod, se kterým trenér/)).toBeInTheDocument()
    expect(
      screen.getByText("Příklad: trenér s 10 aktivními klienty zaplatí 343 Kč za měsíc."),
    ).toBeInTheDocument()
  })

  it("renders whatever the API serves, so it cannot drift from the tariff in Účet", async () => {
    mockPricing = {
      freeActiveClients: 5,
      pricePerActiveClientCzk: 59,
      monthlyCapCzk: 990,
      example: { activeClients: 10, amountCzk: 295 },
    }
    renderSection()
    expect(await screen.findByText("59 Kč")).toBeInTheDocument()
    expect(screen.getByText(/zaplatí 295 Kč za měsíc/)).toBeInTheDocument()
  })

  it("leaves the ceník out instead of guessing when the prices cannot be loaded", async () => {
    mockPricing = new Error("offline")
    const { container } = renderSection()
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
