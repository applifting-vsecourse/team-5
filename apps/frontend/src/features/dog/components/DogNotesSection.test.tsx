import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { todayCalendarDate } from "@/lib/calendarDate"
import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { DogNotesSection } from "./DogNotesSection"

const notes = [
  {
    id: "n1",
    dogId: "d-123",
    date: "2026-10-18",
    title: "Seminář poslušnosti",
    text: "Více odměňovat u levé nohy.",
    createdAt: "2026-10-18T12:00:00.000Z",
    updatedAt: "2026-10-18T12:00:00.000Z",
  },
  {
    id: "n2",
    dogId: "d-123",
    date: "2026-10-05",
    title: "Lekce canicross",
    text: "Start na povel bez otáčení.",
    createdAt: "2026-10-05T12:00:00.000Z",
    updatedAt: "2026-10-05T12:00:00.000Z",
  },
]

function mockViewport(isMdUp: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("48rem") ? isMdUp : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

const renderSection = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
      }
    >
      <DogNotesSection
        dogId="d-123"
        dogName="Rex"
      />
    </QueryClientProvider>,
  )

beforeEach(() => {
  mockViewport(true)
  server.use(http.get(apiUrl("dogs/d-123/notes"), () => HttpResponse.json(notes)))
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("DogNotesSection", () => {
  it("lists notes with edit and delete actions under Deník", async () => {
    const onGetNotes = vi.fn()
    server.use(
      http.get(apiUrl("dogs/d-123/notes"), () => {
        onGetNotes()
        return HttpResponse.json(notes)
      }),
    )

    renderSection()

    expect(screen.getByRole("heading", { name: "Deník" })).toBeInTheDocument()
    expect(await screen.findByText("Seminář poslušnosti")).toBeInTheDocument()
    expect(screen.getByText("Lekce canicross")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /upravit poznámku seminář/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /smazat poznámku seminář/i })).toBeInTheDocument()
    expect(onGetNotes).toHaveBeenCalledOnce()
  })

  it("opens create dialog with today prefilled and saves a note", async () => {
    const user = userEvent.setup()
    const onCreateNote = vi.fn()
    server.use(
      http.post(apiUrl("dogs/d-123/notes"), async ({ request }) => {
        onCreateNote(await request.json())
        return HttpResponse.json({
          id: "n3",
          dogId: "d-123",
          date: todayCalendarDate(),
          title: "Lekce agility",
          text: "Nejdřív kontakt, pak překážka.",
          createdAt: "2026-11-03T12:00:00.000Z",
          updatedAt: "2026-11-03T12:00:00.000Z",
        })
      }),
    )

    renderSection()
    await screen.findByText("Seminář poslušnosti")
    await user.click(screen.getByRole("button", { name: /nová poznámka/i }))

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByLabelText("Datum")).toHaveValue(todayCalendarDate())

    await user.type(screen.getByLabelText("Název"), "Lekce agility")
    await user.type(screen.getByLabelText("Text"), "Nejdřív kontakt, pak překážka.")
    await user.click(screen.getByRole("button", { name: /přidat poznámku/i }))

    await waitFor(() => {
      expect(onCreateNote).toHaveBeenCalledWith({
        date: todayCalendarDate(),
        title: "Lekce agility",
        text: "Nejdřív kontakt, pak překážka.",
      })
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  })

  it("keeps the dialog open and marks the field the server refused", async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl("dogs/d-123/notes"), () =>
        HttpResponse.json(
          { message: ["title must be shorter than or equal to 120 characters"] },
          { status: 400 },
        ),
      ),
    )

    renderSection()
    await screen.findByText("Seminář poslušnosti")
    await user.click(screen.getByRole("button", { name: /nová poznámka/i }))
    await user.type(screen.getByLabelText("Název"), "Lekce agility")
    await user.type(screen.getByLabelText("Text"), "Nejdřív kontakt, pak překážka.")
    await user.click(screen.getByRole("button", { name: /přidat poznámku/i }))

    expect(await screen.findByText("Může mít nejvýše 120 znaků.")).toBeInTheDocument()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByLabelText("Název")).toHaveAttribute("aria-invalid", "true")
  })

  it("opens edit dialog with the note prefilled and saves changes", async () => {
    const user = userEvent.setup()
    const onPatchNote = vi.fn()
    server.use(
      http.patch(apiUrl("notes/n1"), async ({ request }) => {
        onPatchNote(await request.json())
        return HttpResponse.json({
          ...notes[0],
          title: "Seminář poslušnosti (upraveno)",
          text: "Kratší úseky a víc odměn.",
        })
      }),
    )

    renderSection()
    await screen.findByText("Seminář poslušnosti")
    await user.click(screen.getByRole("button", { name: /upravit poznámku seminář/i }))

    expect(screen.getByRole("heading", { name: "Upravit poznámku" })).toBeInTheDocument()
    expect(screen.getByLabelText("Datum")).toHaveValue("2026-10-18")
    expect(screen.getByLabelText("Název")).toHaveValue("Seminář poslušnosti")

    await user.clear(screen.getByLabelText("Název"))
    await user.type(screen.getByLabelText("Název"), "Seminář poslušnosti (upraveno)")
    await user.clear(screen.getByLabelText("Text"))
    await user.type(screen.getByLabelText("Text"), "Kratší úseky a víc odměn.")
    await user.click(screen.getByRole("button", { name: /^uložit$/i }))

    await waitFor(() => {
      expect(onPatchNote).toHaveBeenCalledWith({
        date: "2026-10-18",
        title: "Seminář poslušnosti (upraveno)",
        text: "Kratší úseky a víc odměn.",
      })
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  })

  it("asks for confirmation before deleting a note", async () => {
    const user = userEvent.setup()
    const onDeleteNote = vi.fn()
    server.use(
      http.delete(apiUrl("notes/n1"), () => {
        onDeleteNote()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderSection()
    await screen.findByText("Seminář poslušnosti")
    await user.click(screen.getByRole("button", { name: /smazat poznámku seminář/i }))

    expect(screen.getByRole("heading", { name: "Smazat poznámku?" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /^smazat$/i }))

    await waitFor(() => {
      expect(onDeleteNote).toHaveBeenCalledOnce()
    })
  })

  it("shows an empty state with create action when the dog has no notes", async () => {
    server.use(http.get(apiUrl("dogs/d-123/notes"), () => HttpResponse.json([])))
    const user = userEvent.setup()

    renderSection()

    expect(await screen.findByText(/Rex zatím nemá žádnou poznámku/i)).toBeInTheDocument()
    expect(screen.getByText("BEZ POZNÁMEK")).toBeInTheDocument()

    const emptyTitle = await screen.findByText(/Rex zatím nemá žádnou poznámku/i)
    expect(screen.getAllByRole("button", { name: /nová poznámka/i })).toHaveLength(1)
    const emptyRegion = emptyTitle.closest("[class*='rounded-card']")
    expect(emptyRegion).toBeTruthy()
    await user.click(
      within(emptyRegion as HTMLElement).getByRole("button", { name: /nová poznámka/i }),
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})
