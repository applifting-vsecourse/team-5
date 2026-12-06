import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { resetErrorReporterState } from "@/lib/error-reporter"

import { AppErrorBoundary } from "./AppErrorBoundary"

function CrashingChild({ message }: { message: string }): never {
  throw new Error(message)
}

describe("AppErrorBoundary", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    resetErrorReporterState()
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }))
    vi.stubGlobal("fetch", fetchMock)
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    window.history.replaceState({}, "", "/dogs/today?email=jan@example.cz&token=secret")
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("renders children when no error occurs", () => {
    render(
      <AppErrorBoundary>
        <div>Vše v pořádku</div>
      </AppErrorBoundary>,
    )

    expect(screen.getByText("Vše v pořádku")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("renders Czech fallback UI and reports sanitized error without PII", async () => {
    const onReload = vi.fn()

    render(
      <AppErrorBoundary onReload={onReload}>
        <CrashingChild message="Crash for jan@example.cz with Bearer my-secret-token" />
      </AppErrorBoundary>,
    )

    expect(screen.getByText("Něco se pokazilo")).toBeInTheDocument()
    const reloadButton = screen.getByRole("button", { name: /Obnovit stránku/i })
    expect(reloadButton).toBeInTheDocument()

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    const firstCall = fetchMock.mock.calls[0]
    expect(firstCall).toBeDefined()
    const [url, init] = firstCall as [string, RequestInit]
    expect(String(url)).toMatch(/\/monitoring\/client-error$/)
    expect(init.method).toBe("POST")
    expect(init.credentials).toBe("include")

    expect(typeof init.body).toBe("string")
    const body = JSON.parse(init.body as string) as {
      path: string
      message: string
      stack?: string
    }
    expect(body.path).toBe("/dogs/today")
    expect(body.message).not.toContain("jan@example.cz")
    expect(body.message).not.toContain("my-secret-token")
    expect(body.message).toContain("[REDACTED_EMAIL]")
    expect(body.message).toContain("Bearer [REDACTED]")

    fireEvent.click(reloadButton)
    expect(onReload).toHaveBeenCalledTimes(1)
  })
})
