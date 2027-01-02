import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SignUpForm } from "./SignUpForm"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

// The kit's radio group measures itself, which jsdom cannot do.
beforeEach(() => {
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

function renderForm(isInvitation = false) {
  return render(
    <SignUpForm
      isLoading={false}
      isInvitation={isInvitation}
      onSubmit={vi.fn()}
      trainerPricing={<p>Ceník pro trenéry</p>}
    />,
  )
}

describe("SignUpForm ceník (#394)", () => {
  it("shows the trainer price list only while Trenér is chosen", async () => {
    renderForm()
    expect(screen.queryByText("Ceník pro trenéry")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("radio", { name: "Trenér" }))
    expect(screen.getByText("Ceník pro trenéry")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("radio", { name: "Psovod" }))
    expect(screen.queryByText("Ceník pro trenéry")).not.toBeInTheDocument()
  })

  it("does not show a price list to someone registering from a trainer's invitation", () => {
    renderForm(true)
    expect(screen.queryByRole("radio", { name: "Trenér" })).not.toBeInTheDocument()
    expect(screen.queryByText("Ceník pro trenéry")).not.toBeInTheDocument()
  })
})
