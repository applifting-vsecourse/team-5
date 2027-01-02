import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PreviousMonthStatement } from "./PreviousMonthStatement"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

type Statement = {
  month: string
  activeClients: number
  amountCzk: number
  status: "PAID" | "DUE" | "NOTHING_DUE"
  paidAt: string | null
  lastDeclinedAt: string | null
}

const due: Statement = {
  month: "2026-12",
  activeClients: 9,
  amountCzk: 294,
  status: "DUE",
  paidAt: null,
  lastDeclinedAt: null,
}

let mockStatement: Statement
const post = vi.fn()
vi.mock("@/lib/api-client", () => ({
  api: {
    get: (path: string) => ({
      json: () =>
        path === "billing/statement"
          ? Promise.resolve(mockStatement)
          : Promise.reject(new Error(`unexpected ${path}`)),
    }),
    post: (path: string, options: unknown) => ({
      json: () => post(path, options) as Promise<unknown>,
    }),
  },
}))

beforeEach(() => {
  // Radix RadioGroup measures its items.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

// The dialog's submit button, not the trigger behind it.
const submitButton = () => screen.getAllByRole("button", { name: "Zaplatit 294 Kč" }).at(-1)!

function renderStatement() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PreviousMonthStatement />
    </QueryClientProvider>,
  )
}

describe("PreviousMonthStatement (#393)", () => {
  beforeEach(() => {
    mockStatement = due
    post.mockReset()
    toast.success.mockReset()
    toast.error.mockReset()
  })

  it("shows the finished month and what it costs", async () => {
    renderStatement()
    expect(await screen.findByText("prosinec 2026")).toBeInTheDocument()
    expect(screen.getByText("294 Kč")).toBeInTheDocument()
    expect(screen.getByText("9 aktivních klientů")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zaplatit 294 Kč" })).toBeInTheDocument()
  })

  it("pays the month when the trainer lets the payment go through", async () => {
    const paid = { ...due, status: "PAID", paidAt: "2027-01-02T09:00:00.000Z" }
    post.mockResolvedValue({ status: "SUCCEEDED", statement: paid })
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))

    const dialog = await screen.findByRole("dialog", { name: "Zaplatit prosinec 2026" })
    expect(dialog).toHaveTextContent("žádné peníze se nestrhnou")
    await userEvent.click(submitButton())

    expect(post).toHaveBeenCalledWith("billing/payments", { json: { outcome: "success" } })
    expect(await screen.findByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith("Tarif za prosinec 2026 je zaplacený")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("keeps the month due after a declined payment and offers to retry", async () => {
    const declined = { ...due, lastDeclinedAt: "2027-01-02T09:00:00.000Z" }
    post.mockResolvedValue({ status: "DECLINED", statement: declined })
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(await screen.findByRole("radio", { name: /Banka platbu zamítne/ }))
    await userEvent.click(submitButton())

    expect(post).toHaveBeenCalledWith("billing/payments", { json: { outcome: "decline" } })
    expect(await screen.findByRole("alert")).toHaveTextContent("Platba byla zamítnuta")
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    await userEvent.keyboard("{Escape}")
    expect(await screen.findByText(/Platba 2\. 1\. 2027 se nezdařila/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zkusit znovu zaplatit 294 Kč" })).toBeInTheDocument()
  })

  it("tells the trainer when the month was paid meanwhile", async () => {
    post.mockRejectedValue(
      new HTTPError(
        new Response(null, { status: 409 }),
        new Request("http://test/billing/payments"),
        {} as never,
      ),
    )
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(submitButton())
    await vi.waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Měsíc je už zaplacený nebo není co platit. Data jsme obnovili.",
      )
    })
  })

  it("shows a paid month with its date and no payment", async () => {
    mockStatement = { ...due, status: "PAID", paidAt: "2027-01-02T09:00:00.000Z" }
    renderStatement()
    expect(await screen.findByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Zaplatit/ })).not.toBeInTheDocument()
  })

  it("has nothing to pay for a free month", async () => {
    mockStatement = { ...due, activeClients: 2, amountCzk: 0, status: "NOTHING_DUE" }
    renderStatement()
    expect(await screen.findByText("Za tento měsíc nic neplatíš.")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Zaplatit/ })).not.toBeInTheDocument()
  })
})
