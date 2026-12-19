import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import type { UnreadReply } from "@/lib/trainingReplies"

import { ReadReplyReceipt } from "./ReadReplyReceipt"

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
  }: {
    to: string
    params?: Record<string, string>
    children: React.ReactNode
  }) => {
    let href = to
    if (params) {
      for (const [key, value] of Object.entries(params)) href = href.replace(`$${key}`, value)
    }
    return <a href={href}>{children}</a>
  },
}))

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))
const reply: UnreadReply = {
  id: "receipt-1",
  kind: "MESSAGE",
  createdAt: new Date(),
  workoutLog: { id: "record-1", title: "Přivolání", dog: { id: "dog-1", name: "Rex", color: 1 } },
  scheduledTraining: null,
}
function wrap(ui: React.ReactNode, replies = [reply]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  })
  client.setQueryData(["unread-training-replies"], replies)
  return { client, ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>) }
}
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.get).mockReturnValue({ json: () => Promise.resolve([]) } as never)
  vi.mocked(api.post).mockReturnValue({ json: () => Promise.resolve({ ok: true }) } as never)
})
describe("read reply receipt", () => {
  it("acknowledges the displayed snapshot without consuming a late reply", async () => {
    const { client } = wrap(<ReadReplyReceipt ids={["snapshot"]} />)
    client.setQueryData(["unread-training-replies"], [reply, { ...reply, id: "late" }])
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("training-replies/read", {
        json: { ids: ["snapshot"] },
      }),
    )
    expect(api.post).toHaveBeenCalledTimes(1)
  })
  it("preserves unread data after failure and offers an explicit retry", async () => {
    vi.mocked(api.post).mockReturnValueOnce({
      json: () => Promise.reject(new Error("offline")),
    } as never)
    const { client } = wrap(<ReadReplyReceipt ids={[reply.id]} />)
    await screen.findByRole("alert")
    expect(client.getQueryData(["unread-training-replies"])).toEqual([reply])
    await userEvent.click(screen.getByRole("button", { name: "Zkusit znovu" }))
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2))
  })
})
