import { useState } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { EditorSheet } from "./EditorSheet"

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

function StatefulSheet({ onClosed }: { onClosed?: () => void }) {
  const [isOpen, setOpen] = useState(true)
  const [text, setText] = useState("")
  const isDirty = text.length > 0

  return (
    <EditorSheet
      isOpen={isOpen}
      isDirty={isDirty}
      onOpenChange={(isNextOpen) => {
        setOpen(isNextOpen)
        if (!isNextOpen) onClosed?.()
      }}
      title="Nový krok"
      description="Přivolání v parku"
    >
      <label htmlFor="step-title">Název kroku</label>
      <input
        id="step-title"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </EditorSheet>
  )
}

describe("EditorSheet unsaved changes guard", () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    Object.defineProperty(Element.prototype, "releasePointerCapture", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    Object.defineProperty(Element.prototype, "hasPointerCapture", {
      configurable: true,
      writable: true,
      value: vi.fn(() => false),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("closes immediately on desktop when the form is clean", async () => {
    mockViewport(true)
    const user = userEvent.setup()
    const onClosed = vi.fn()

    render(<StatefulSheet onClosed={onClosed} />)
    expect(screen.getByRole("dialog", { name: "Nový krok" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Zavřít" }))

    expect(onClosed).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog", { name: "Nový krok" })).not.toBeInTheDocument()
    expect(screen.queryByText("Zahodit neuložené změny?")).not.toBeInTheDocument()
  })

  it("asks for confirmation on desktop when dirty, keeps typed text on cancel, and closes on discard", async () => {
    mockViewport(true)
    const user = userEvent.setup()
    const onClosed = vi.fn()

    render(<StatefulSheet onClosed={onClosed} />)
    const input = screen.getByLabelText("Název kroku")
    await user.type(input, "Návrat k noze")

    await user.keyboard("{Escape}")

    expect(
      screen.getByRole("alertdialog", { name: "Zahodit neuložené změny?" }),
    ).toBeInTheDocument()
    expect(onClosed).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Pokračovat v úpravách" }))

    expect(
      screen.queryByRole("alertdialog", { name: "Zahodit neuložené změny?" }),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText("Název kroku")).toHaveValue("Návrat k noze")
    expect(onClosed).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Zavřít" }))
    expect(
      screen.getByRole("alertdialog", { name: "Zahodit neuložené změny?" }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Zahodit změny" }))

    expect(onClosed).toHaveBeenCalledOnce()
    expect(screen.queryByRole("dialog", { name: "Nový krok" })).not.toBeInTheDocument()
  })

  it("closes immediately on mobile when the form is clean", async () => {
    mockViewport(false)
    const user = userEvent.setup()
    const onClosed = vi.fn()

    render(<StatefulSheet onClosed={onClosed} />)
    expect(screen.getByRole("dialog", { name: "Nový krok" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Zavřít" }))

    expect(onClosed).toHaveBeenCalledOnce()
    expect(screen.queryByText("Zahodit neuložené změny?")).not.toBeInTheDocument()
  })

  it("asks for confirmation on mobile when dirty, keeps text on cancel, and closes on discard", async () => {
    mockViewport(false)
    const user = userEvent.setup()
    const onClosed = vi.fn()

    render(<StatefulSheet onClosed={onClosed} />)
    await user.type(screen.getByLabelText("Název kroku"), "Klid na místě")

    await user.click(screen.getByRole("button", { name: "Zavřít" }))

    expect(screen.getByText("Zahodit neuložené změny?")).toBeInTheDocument()
    expect(onClosed).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Pokračovat v úpravách" }))
    expect(screen.getByLabelText("Název kroku")).toHaveValue("Klid na místě")
    expect(onClosed).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Zavřít" }))
    await user.click(screen.getByRole("button", { name: "Zahodit změny" }))

    expect(onClosed).toHaveBeenCalledOnce()
  })
})
