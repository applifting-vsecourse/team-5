import { useState } from "react"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
  useNavigate,
} from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"

import { useUnsavedChangesBlocker } from "./useUnsavedChangesBlocker"

function EditView() {
  const [text, setText] = useState("")
  const navigate = useNavigate()
  const blocker = useUnsavedChangesBlocker(text.length > 0)

  return (
    <div>
      <h1>Editor</h1>
      <label htmlFor="draft">Rozpracovaný text</label>
      <input
        id="draft"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Link to="/account">Přejít jinam</Link>
      <button
        type="button"
        onClick={() => {
          blocker.allowNextNavigation()
          setText("")
          void navigate({ to: "/account" })
        }}
      >
        Uložit a odejít
      </button>
      <UnsavedChangesDialog
        isOpen={blocker.isBlocked}
        onCancel={blocker.reset}
        onDiscard={blocker.proceed}
      />
    </div>
  )
}

function OtherView() {
  return <h1>Jiná stránka</h1>
}

function mountRouter() {
  const rootRoute = createRootRoute({ component: Outlet })
  const editRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/dogs",
    component: EditView,
  })
  const otherRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/account",
    component: OtherView,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([editRoute, otherRoute]),
    history: createMemoryHistory({ initialEntries: ["/dogs"] }),
  })
  return render(<RouterProvider router={router} />)
}

describe("useUnsavedChangesBlocker", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("48rem"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("navigates immediately when the page is clean", async () => {
    const user = userEvent.setup()
    mountRouter()

    await screen.findByRole("heading", { name: "Editor" })
    await user.click(screen.getByRole("link", { name: "Přejít jinam" }))

    expect(await screen.findByRole("heading", { name: "Jiná stránka" })).toBeInTheDocument()
    expect(screen.queryByText("Zahodit neuložené změny?")).not.toBeInTheDocument()
  })

  it("blocks navigation when dirty, stays on cancel, and proceeds on discard", async () => {
    const user = userEvent.setup()
    mountRouter()

    const input = await screen.findByLabelText("Rozpracovaný text")
    await user.type(input, "Rozpracovaný krok")

    await user.click(screen.getByRole("link", { name: "Přejít jinam" }))

    expect(
      await screen.findByRole("alertdialog", { name: "Zahodit neuložené změny?" }),
    ).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Jiná stránka" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Pokračovat v úpravách" }))

    await waitFor(() =>
      expect(
        screen.queryByRole("alertdialog", { name: "Zahodit neuložené změny?" }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.getByLabelText("Rozpracovaný text")).toHaveValue("Rozpracovaný krok")

    await user.click(screen.getByRole("link", { name: "Přejít jinam" }))
    await screen.findByRole("alertdialog", { name: "Zahodit neuložené změny?" })
    await user.click(screen.getByRole("button", { name: "Zahodit změny" }))

    expect(await screen.findByRole("heading", { name: "Jiná stránka" })).toBeInTheDocument()
  })

  it("allows navigation immediately after saving", async () => {
    const user = userEvent.setup()
    mountRouter()

    const input = await screen.findByLabelText("Rozpracovaný text")
    await user.type(input, "Hotový krok")

    await user.click(screen.getByRole("button", { name: "Uložit a odejít" }))

    expect(await screen.findByRole("heading", { name: "Jiná stránka" })).toBeInTheDocument()
    expect(screen.queryByText("Zahodit neuložené změny?")).not.toBeInTheDocument()
  })
})
