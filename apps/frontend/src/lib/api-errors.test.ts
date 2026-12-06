import { QueryClient } from "@tanstack/react-query"
import { HTTPError, type NormalizedOptions } from "ky"
import { toast } from "sonner"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { API_ERROR_MESSAGES, apiFieldErrors, setApiFieldErrors, toastApiError } from "./api-errors"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const FALLBACK = "Cíl se nepodařilo uložit. Zkuste to prosím znovu."

const httpError = (status: number, data?: unknown) => {
  const request = new Request("http://localhost/api/goals/g1")
  const error = new HTTPError(new Response(null, { status }), request, {} as NormalizedOptions)
  Object.defineProperty(error, "data", { value: data })
  return error
}

const setup = () => {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue()
  return { queryClient, invalidate }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("toastApiError", () => {
  it("on 404 says it was deleted meanwhile and reloads what is on screen", () => {
    const { queryClient, invalidate } = setup()

    toastApiError(httpError(404), FALLBACK, { queryClient })

    expect(toast.error).toHaveBeenCalledWith(API_ERROR_MESSAGES.notFound)
    expect(invalidate).toHaveBeenCalledWith()
  })

  it("on 409 says it changed meanwhile and reloads only the given queries", () => {
    const { queryClient, invalidate } = setup()

    toastApiError(httpError(409), FALLBACK, { queryClient, refresh: [["week"], ["goal", "g1"]] })

    expect(toast.error).toHaveBeenCalledWith(API_ERROR_MESSAGES.conflict)
    expect(invalidate).toHaveBeenCalledTimes(2)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["week"] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["goal", "g1"] })
  })

  it("prefers the caller's wording for a status", () => {
    const { queryClient, invalidate } = setup()

    toastApiError(httpError(409), FALLBACK, {
      queryClient,
      messages: { 409: "Trénink už je odcvičený" },
    })

    expect(toast.error).toHaveBeenCalledWith("Trénink už je odcvičený")
    expect(invalidate).toHaveBeenCalled()
  })

  it("on 5xx shows the fallback and reloads nothing", () => {
    const { queryClient, invalidate } = setup()

    toastApiError(httpError(500, { message: "Internal server error" }), FALLBACK, { queryClient })

    expect(toast.error).toHaveBeenCalledWith(FALLBACK)
    expect(invalidate).not.toHaveBeenCalled()
  })

  it("on a network error shows the fallback and reloads nothing", () => {
    const { queryClient, invalidate } = setup()

    toastApiError(new TypeError("Failed to fetch"), FALLBACK, { queryClient })

    expect(toast.error).toHaveBeenCalledWith(FALLBACK)
    expect(invalidate).not.toHaveBeenCalled()
  })

  it("on 403 says the user may not do it", () => {
    toastApiError(httpError(403), FALLBACK, setup())

    expect(toast.error).toHaveBeenCalledWith(API_ERROR_MESSAGES.forbidden)
  })

  it("on 400 never shows the backend's English message", () => {
    toastApiError(
      httpError(400, { message: ["title must be shorter than or equal to 100 characters"] }),
      FALLBACK,
      setup(),
    )

    expect(toast.error).toHaveBeenCalledWith(FALLBACK)
  })

  it("on 400 shows a Czech message the backend wrote for users", () => {
    toastApiError(
      httpError(400, { message: ["Disciplína může mít maximálně 40 znaků"] }),
      FALLBACK,
      setup(),
    )

    expect(toast.error).toHaveBeenCalledWith("Disciplína může mít maximálně 40 znaků")
  })
})

describe("apiFieldErrors", () => {
  const fields = ["title", "text", "date"] as const

  it("maps class-validator messages to the form's fields in Czech", () => {
    const error = httpError(400, {
      message: [
        "title must be shorter than or equal to 100 characters",
        "text should not be empty",
        "date must be YYYY-MM-DD",
      ],
    })

    expect(apiFieldErrors(error, fields)).toEqual({
      title: "Může mít nejvýše 100 znaků.",
      text: "Vyplňte prosím.",
      date: "Tuto hodnotu server nepřijal. Zkontrolujte ji prosím.",
    })
  })

  it("ignores properties the form does not have and other statuses", () => {
    expect(apiFieldErrors(httpError(400, { message: "dogId must be a UUID" }), fields)).toEqual({})
    expect(apiFieldErrors(httpError(409, { message: "title is taken" }), fields)).toEqual({})
    expect(apiFieldErrors(new Error("title"), fields)).toEqual({})
  })
})

describe("setApiFieldErrors", () => {
  it("marks each refused field and focuses the first one", () => {
    const setError = vi.fn()
    const error = httpError(400, {
      message: ["text should not be empty", "title should not be empty"],
    })

    expect(setApiFieldErrors(error, setError, ["title", "text"])).toBe(true)

    expect(setError).toHaveBeenNthCalledWith(
      1,
      "title",
      { type: "server", message: "Vyplňte prosím." },
      { shouldFocus: true },
    )
    expect(setError).toHaveBeenNthCalledWith(
      2,
      "text",
      { type: "server", message: "Vyplňte prosím." },
      { shouldFocus: false },
    )
  })

  it("returns false when no field matches", () => {
    const setError = vi.fn()

    expect(setApiFieldErrors(httpError(500), setError, ["title"])).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })
})
