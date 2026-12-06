import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  installGlobalErrorHandlers,
  reportClientError,
  resetErrorReporterState,
  sanitizeClientPath,
  sanitizeClientText,
} from "./error-reporter"

describe("error-reporter", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    resetErrorReporterState()
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }))
    vi.stubGlobal("fetch", fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("strips query strings, hashes, and emails from paths", () => {
    expect(sanitizeClientPath("/dogs/123?email=jan@example.cz#top")).toBe("/dogs/123")
    expect(sanitizeClientPath("https://trainloop.test/users/a@b.cz?token=123")).toBe(
      "/users/[REDACTED_EMAIL]",
    )
  })

  it("redacts PII from error messages", () => {
    const out = sanitizeClientText(
      "User petra@example.cz failed with Bearer tok123 and uuid 550e8400-e29b-41d4-a716-446655440000",
      500,
    )
    expect(out).not.toContain("petra@example.cz")
    expect(out).not.toContain("tok123")
    expect(out).not.toContain("550e8400-e29b-41d4-a716-446655440000")
  })

  it("deduplicates identical errors within 30 seconds", async () => {
    const t0 = 1_000_000
    expect(await reportClientError(new Error("Render loop"), { path: "/dogs", now: t0 })).toBe(true)
    expect(
      await reportClientError(new Error("Render loop"), { path: "/dogs", now: t0 + 5_000 }),
    ).toBe(false)
    expect(
      await reportClientError(new Error("Render loop"), { path: "/dogs", now: t0 + 31_000 }),
    ).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("captures global window error events", async () => {
    const uninstall = installGlobalErrorHandlers()
    try {
      window.dispatchEvent(
        new ErrorEvent("error", {
          message: "Uncaught failure",
          error: new Error("Uncaught failure"),
        }),
      )
      await Promise.resolve()
      expect(fetchMock).toHaveBeenCalledTimes(1)
    } finally {
      uninstall()
    }
  })
})
