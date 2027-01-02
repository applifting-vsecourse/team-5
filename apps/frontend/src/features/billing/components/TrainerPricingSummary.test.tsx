import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { TrainerPricingSummary } from "./TrainerPricingSummary"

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

describe("TrainerPricingSummary (#394)", () => {
  beforeEach(() => {
    servePricing(pricing)
  })

  it("summarises the trainer price list with the 10-client example", async () => {
    renderWithQuery(<TrainerPricingSummary />)
    const summary = await screen.findByRole("region", { name: "Ceník pro trenéry" })
    expect(summary).toHaveTextContent("3 aktivní klienti zdarma, každý další 49 Kč měsíčně")
    expect(summary).toHaveTextContent("nejvýš 1 490 Kč")
    expect(summary).toHaveTextContent("se kterým v daném měsíci v aplikaci aspoň jednou pracuješ")
    expect(summary).toHaveTextContent("Např. s 10 aktivními klienty zaplatíš 343 Kč za měsíc.")
  })

  it("says the ceník is unavailable and shows it after a successful retry", async () => {
    failOnceThenServe(pricing)
    renderWithQuery(<TrainerPricingSummary />)

    expect(
      await screen.findByText("Ceník pro trenéry se teď nepodařilo načíst."),
    ).toBeInTheDocument()
    const retry = screen.getByRole("button", { name: "Zkusit znovu" })
    // Inside the registration form: retrying must not submit it.
    expect(retry).toHaveAttribute("type", "button")
    await userEvent.click(retry)

    expect(
      await screen.findByText("Např. s 10 aktivními klienty zaplatíš 343 Kč za měsíc."),
    ).toBeInTheDocument()
  })
})
