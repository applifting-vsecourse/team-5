import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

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
const paid: Statement = { ...due, status: "PAID", paidAt: "2027-01-02T09:00:00.000Z" }

const serveStatement = (statement: Statement) =>
  server.use(http.get(apiUrl("billing/statement"), () => HttpResponse.json(statement)))

// Records what the dialog posts and answers with `respond`.
const servePayment = (respond: (body: unknown) => Response | Promise<Response>) => {
  const bodies: unknown[] = []
  server.use(
    http.post(apiUrl("billing/payments"), async ({ request }) => {
      const body: unknown = await request.json()
      bodies.push(body)
      return respond(body)
    }),
  )
  return bodies
}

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
const submitButton = (name = "Zaplatit 294 Kč") => screen.getAllByRole("button", { name }).at(-1)!

function renderStatement() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <PreviousMonthStatement />
    </QueryClientProvider>,
  )
  return queryClient
}

beforeEach(() => {
  serveStatement(due)
  toast.success.mockReset()
  toast.error.mockReset()
})

describe("PreviousMonthStatement (#393)", () => {
  it("shows the finished month and what it costs", async () => {
    renderStatement()
    expect(await screen.findByText("prosinec 2026")).toBeInTheDocument()
    expect(screen.getByText("294 Kč")).toBeInTheDocument()
    expect(screen.getByText("9 aktivních klientů")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zaplatit 294 Kč" })).toBeInTheDocument()
  })
})

describe("PreviousMonthStatement payment (#393)", () => {
  it("pays the month when the trainer lets the payment go through", async () => {
    const bodies = servePayment(() =>
      HttpResponse.json({ status: "SUCCEEDED", statement: paid, emailSent: true }),
    )
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))

    const dialog = await screen.findByRole("dialog", { name: "Zaplatit prosinec 2026" })
    expect(dialog).toHaveTextContent("žádné peníze se nestrhnou")
    await userEvent.click(submitButton())

    // The statement the trainer confirmed goes along with the outcome.
    expect(bodies).toEqual([
      { outcome: "success", month: "2026-12", amountCzk: 294, activeClients: 9 },
    ])
    expect(await screen.findByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith("Tarif za prosinec 2026 je zaplacený")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("keeps the month due after a declined payment and offers to retry", async () => {
    const declined = { ...due, lastDeclinedAt: "2027-01-02T09:00:00.000Z" }
    const bodies = servePayment(() =>
      HttpResponse.json({ status: "DECLINED", statement: declined, emailSent: true }),
    )
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(await screen.findByRole("radio", { name: /Banka platbu zamítne/ }))
    await userEvent.click(submitButton())

    expect(bodies).toEqual([expect.objectContaining({ outcome: "decline" })])
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Platba byla zamítnuta. Měsíc prosinec 2026 zůstává nezaplacený, poslali jsme ti e-mail.",
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    await userEvent.keyboard("{Escape}")
    expect(await screen.findByText(/Platba 2\. 1\. 2027 se nezdařila/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Zkusit znovu zaplatit 294 Kč" })).toBeInTheDocument()
  })

  it("does not promise an email about a decline when it could not be sent", async () => {
    servePayment(() =>
      HttpResponse.json({
        status: "DECLINED",
        statement: { ...due, lastDeclinedAt: "2027-01-02T09:00:00.000Z" },
        emailSent: false,
      }),
    )
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(await screen.findByRole("radio", { name: /Banka platbu zamítne/ }))
    await userEvent.click(submitButton())

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent("Platba byla zamítnuta")
    expect(alert).toHaveTextContent("Můžeš to zkusit znovu.")
    expect(alert).not.toHaveTextContent("e-mail")
  })
})

// Review of #398: the confirmed statement, late responses and a pending payment.
describe("PreviousMonthStatement payment edge cases (#393)", () => {
  it("asks to confirm again when the statement changed after it was shown", async () => {
    // Shown before midnight on 31 January, confirmed after it: the server
    // refuses December and now bills January.
    const january: Statement = { ...due, month: "2027-01", activeClients: 5, amountCzk: 98 }
    const bodies = servePayment((body) => {
      if ((body as { month: string }).month === "2026-12") {
        serveStatement(january)
        return HttpResponse.json({ message: "stale" }, { status: 409 })
      }
      return HttpResponse.json({
        status: "SUCCEEDED",
        statement: { ...january, status: "PAID", paidAt: "2027-02-01T00:00:05.000Z" },
        emailSent: true,
      })
    })
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(submitButton())

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Výpis se mezitím změnil. Teď platíš leden 2027: 98 Kč, 5 aktivních klientů.",
    )
    expect(toast.error).toHaveBeenCalledWith(
      "Výpis se mezitím změnil. Načetli jsme aktuální stav, zkontroluj ho.",
    )
    expect(screen.getByRole("dialog", { name: "Zaplatit leden 2027" })).toBeInTheDocument()

    await userEvent.click(submitButton("Zaplatit 98 Kč"))

    expect(bodies.at(-1)).toEqual({
      outcome: "success",
      month: "2027-01",
      amountCzk: 98,
      activeClients: 5,
    })
    expect(await screen.findByText("Zaplaceno 1. 2. 2027")).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith("Tarif za leden 2027 je zaplacený")
  })

  it("keeps the paid state when an older statement request answers after the payment", async () => {
    let releaseOldStatement: (() => void) | undefined
    let calls = 0
    server.use(
      http.get(apiUrl("billing/statement"), async () => {
        calls++
        if (calls === 2) {
          // A refetch that was sent before the payment and answers after it.
          await new Promise<void>((resolve) => {
            releaseOldStatement = resolve
          })
        }
        return HttpResponse.json(due)
      }),
    )
    servePayment(() => HttpResponse.json({ status: "SUCCEEDED", statement: paid, emailSent: true }))
    const queryClient = renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    void queryClient.invalidateQueries()
    await vi.waitFor(() => {
      expect(calls).toBe(2)
    })

    await userEvent.click(submitButton())
    expect(await screen.findByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()

    releaseOldStatement?.()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Zaplatit/ })).not.toBeInTheDocument()
  })

  it("keeps the dialog open while the payment is in progress", async () => {
    let answer: (() => void) | undefined
    servePayment(
      () =>
        new Promise<Response>((resolve) => {
          answer = () => {
            resolve(
              HttpResponse.json({
                status: "DECLINED",
                statement: { ...due, lastDeclinedAt: "2027-01-02T09:00:00.000Z" },
                emailSent: true,
              }),
            )
          }
        }),
    )
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(await screen.findByRole("radio", { name: /Banka platbu zamítne/ }))
    await userEvent.click(submitButton())
    expect(await screen.findByRole("button", { name: "Platím…" })).toBeDisabled()

    await userEvent.keyboard("{Escape}")
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    answer?.()
    expect(await screen.findByRole("alert")).toHaveTextContent("Platba byla zamítnuta")
  })

  it("clears the previous decline when the trainer tries again", async () => {
    let calls = 0
    let answerSecond: (() => void) | undefined
    const declined = { ...due, lastDeclinedAt: "2027-01-02T09:00:00.000Z" }
    servePayment(() => {
      calls++
      const response = HttpResponse.json({
        status: "DECLINED",
        statement: declined,
        emailSent: true,
      })
      if (calls === 1) return response
      return new Promise<Response>((resolve) => {
        answerSecond = () => {
          resolve(response)
        }
      })
    })
    renderStatement()
    await userEvent.click(await screen.findByRole("button", { name: "Zaplatit 294 Kč" }))
    await userEvent.click(await screen.findByRole("radio", { name: /Banka platbu zamítne/ }))
    await userEvent.click(submitButton())
    expect(await screen.findByRole("alert")).toHaveTextContent("Platba byla zamítnuta")

    await userEvent.click(submitButton("Zaplatit 294 Kč"))
    await screen.findByRole("button", { name: "Platím…" })
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()

    answerSecond?.()
    expect(await screen.findByRole("alert")).toHaveTextContent("Platba byla zamítnuta")
  })

  it("names the section even while the month is loading", () => {
    renderStatement()
    expect(screen.getByRole("region", { name: "Minulý měsíc" })).toBeInTheDocument()
  })

  it("shows a paid month with its date and no payment", async () => {
    serveStatement(paid)
    renderStatement()
    expect(await screen.findByText("Zaplaceno 2. 1. 2027")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Zaplatit/ })).not.toBeInTheDocument()
  })

  it("has nothing to pay for a free month", async () => {
    serveStatement({ ...due, activeClients: 2, amountCzk: 0, status: "NOTHING_DUE" })
    renderStatement()
    expect(await screen.findByText("Za tento měsíc nic neplatíš.")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Zaplatit/ })).not.toBeInTheDocument()
  })
})
