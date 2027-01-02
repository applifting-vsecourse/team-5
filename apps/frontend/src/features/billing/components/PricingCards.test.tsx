import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { PricingCards } from "./PricingCards"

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

function renderWithQuery(element: React.ReactNode) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {element}
    </QueryClientProvider>,
  )
}

describe("PricingCards when the prices cannot be loaded (#394)", () => {
  it("shows an error with a retry, and the ceník once the retry succeeds", async () => {
    failOnceThenServe(pricing)
    renderWithQuery(<PricingCards />)

    expect(await screen.findByText("Ceník se nepodařilo načíst")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Zkusit znovu" }))

    expect(await screen.findByText("49 Kč")).toBeInTheDocument()
    expect(screen.queryByText("Ceník se nepodařilo načíst")).not.toBeInTheDocument()
  })
})
