import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { PricingCards } from "./PricingCards"

vi.mock("@/lib/api-client", () => ({
  api: { get: () => ({ json: () => Promise.reject(new Error("offline")) }) },
}))

function renderCards(onError: "hide" | "retry") {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PricingCards onError={onError} />
    </QueryClientProvider>,
  )
}

describe("PricingCards when the prices cannot be loaded (#394)", () => {
  it("offers a retry where the trainer opened the ceník on purpose", async () => {
    renderCards("retry")
    expect(await screen.findByText("Ceník se nepodařilo načíst")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /znovu/i })).toBeInTheDocument()
  })

  it("shows nothing on the landing page", async () => {
    const { container } = renderCards("hide")
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
