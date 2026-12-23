import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { DogActivitiesSection } from "./DogActivitiesSection"

// The compact list links to the history page; no router is needed for that.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children?: React.ReactNode }) => <a href="#history">{children}</a>,
}))

const record = (index: number) => ({
  id: `a${index}`,
  title: `Trénink ${index}`,
  status: "COMPLETED",
  completedAt: `2026-10-${String(30 - index).padStart(2, "0")}T10:00:00Z`,
  messages: [],
})

const onGetActivities = vi.fn()

function serveActivities(indices: number[]) {
  server.use(
    http.get(apiUrl("dogs/d1/activities"), ({ request }) => {
      const params = new URL(request.url).searchParams
      const page = Number(params.get("page"))
      const pageSize = Number(params.get("pageSize"))
      onGetActivities({ page, pageSize })
      const all = indices.map(record)
      const items = all.slice((page - 1) * pageSize, page * pageSize)
      return HttpResponse.json({ items, total: all.length, page, pageSize })
    }),
  )
}

const renderSection = (isCompact = false) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DogActivitiesSection
        dogId="d1"
        dogName="Rex"
        isCompact={isCompact}
      />
    </QueryClientProvider>,
  )

describe("DogActivitiesSection loads records page by page (#79)", () => {
  beforeEach(() => {
    onGetActivities.mockReset()
    serveActivities([1, 2, 3, 4, 5])
  })

  it("asks the API for one page and pages through the total it reports", async () => {
    const user = userEvent.setup()
    renderSection()

    expect(await screen.findByText("Trénink 1")).toBeInTheDocument()
    expect(screen.queryByText("Trénink 4")).not.toBeInTheDocument()
    expect(screen.getByText("1 / 2")).toBeInTheDocument()
    expect(onGetActivities).toHaveBeenLastCalledWith({ page: 1, pageSize: 3 })

    await user.click(screen.getByRole("button", { name: /další stránka aktivit/i }))

    expect(await screen.findByText("Trénink 4")).toBeInTheDocument()
    expect(screen.getByText("2 / 2")).toBeInTheDocument()
    expect(onGetActivities).toHaveBeenLastCalledWith({ page: 2, pageSize: 3 })
  })

  it("goes back to the last page when records disappear", async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <DogActivitiesSection
          dogId="d1"
          dogName="Rex"
        />
      </QueryClientProvider>,
    )
    await screen.findByText("Trénink 1")
    await user.click(screen.getByRole("button", { name: /další stránka aktivit/i }))
    expect(await screen.findByText("Trénink 4")).toBeInTheDocument()

    // Two records are gone (e.g. skips taken back): only one page is left.
    serveActivities([1, 2, 3])
    await act(() => client.invalidateQueries())

    // Back on page 1, and with one page left there is no paging any more.
    // (Page 1 may show from the cache first, with the old total, until refetched.)
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /předchozí stránka aktivit/i })).toBeNull(),
    )
    expect(screen.getByText("Trénink 1")).toBeInTheDocument()
    expect(screen.queryByText("Trénink 4")).not.toBeInTheDocument()
  })

  it("on the dog's page loads only the latest records, without paging", async () => {
    renderSection(true)

    expect(await screen.findByText("Trénink 3")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /další stránka aktivit/i })).toBeNull()
  })
})
