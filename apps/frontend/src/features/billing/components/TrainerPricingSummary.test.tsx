import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TrainerPricingSummary } from "./TrainerPricingSummary"

let mockPricing: Record<string, unknown> | Error = {
  freeActiveClients: 3,
  pricePerActiveClientCzk: 49,
  monthlyCapCzk: 1490,
  example: { activeClients: 10, amountCzk: 343 },
}
vi.mock("@/lib/api-client", () => ({
  api: {
    get: () => ({
      json: () =>
        mockPricing instanceof Error ? Promise.reject(mockPricing) : Promise.resolve(mockPricing),
    }),
  },
}))

function renderSummary() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TrainerPricingSummary />
    </QueryClientProvider>,
  )
}

describe("TrainerPricingSummary (#394)", () => {
  it("summarises the trainer price list with the 10-client example", async () => {
    renderSummary()
    const pricing = await screen.findByRole("region", { name: "Ceník pro trenéry" })
    expect(pricing).toHaveTextContent("3 aktivní klienti zdarma, každý další 49 Kč měsíčně")
    expect(pricing).toHaveTextContent("nejvýš 1 490 Kč")
    expect(pricing).toHaveTextContent("Např. s 10 aktivními klienty zaplatíš 343 Kč za měsíc.")
  })

  it("is left out when the prices cannot be loaded", async () => {
    mockPricing = new Error("offline")
    const { container } = renderSummary()
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
