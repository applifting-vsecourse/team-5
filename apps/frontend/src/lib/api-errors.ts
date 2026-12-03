import type { QueryClient, QueryKey } from "@tanstack/react-query"
import { HTTPError } from "ky"
import { toast } from "sonner"

import { queryClient as appQueryClient } from "@/config/react-query"

// One place that turns a failed API call into what the user reads (#306).
// The status decides whether trying again can help:
// - 404: someone deleted it meanwhile, retrying never works → say so, reload
// - 409: someone changed it meanwhile → say so, reload
// - network error / 5xx → the caller's own text, which asks to try again
// The backend writes most of its messages in English, so they are never shown
// as they are — only the Czech ones a DTO spells out for users.

export const API_ERROR_MESSAGES = {
  unauthorized: "Přihlášení vypršelo. Přihlaste se prosím znovu.",
  forbidden: "K tomu nemáte oprávnění.",
  notFound: "Mezitím to někdo smazal. Data jsme obnovili.",
  conflict:
    "Mezitím se to změnilo. Data jsme obnovili, zkontrolujte je a případně to zkuste znovu.",
} as const

export type ApiErrorOptions = {
  // Wording for a status that says more than the generic text, e.g. 409 on a
  // training that is already completed. Wins over the defaults above.
  messages?: Partial<Record<number, string>>
  // What to reload after a 404 or 409. Default: every query on screen.
  refresh?: readonly QueryKey[]
  queryClient?: QueryClient
}

export function apiErrorStatus(error: unknown): number | undefined {
  return error instanceof HTTPError ? error.response.status : undefined
}

// NestJS sends `{ message: string | string[] }`; ky has already parsed the body.
export function apiErrorMessages(error: unknown): string[] {
  if (!(error instanceof HTTPError)) return []
  const data: unknown = error.data
  if (!data || typeof data !== "object") return []
  const message: unknown = Reflect.get(data, "message")
  const parts = Array.isArray(message) ? message : [message]
  return parts.filter((part): part is string => typeof part === "string" && part.length > 0)
}

// A DTO message written for users is Czech; class-validator defaults are not.
const isCzech = (text: string) => /[áčďéěíňóřšťúůýž]/i.test(text)

export function apiErrorText(
  error: unknown,
  fallback: string,
  messages: ApiErrorOptions["messages"] = {},
): string {
  const status = apiErrorStatus(error)
  if (status === undefined) return fallback
  const custom = messages[status]
  if (custom) return custom
  switch (status) {
    case 401:
      return API_ERROR_MESSAGES.unauthorized
    case 403:
      return API_ERROR_MESSAGES.forbidden
    case 404:
      return API_ERROR_MESSAGES.notFound
    case 409:
      return API_ERROR_MESSAGES.conflict
    case 400:
    case 422: {
      const czech = apiErrorMessages(error).filter(isCzech)
      return czech.length > 0 ? czech.join(" ") : fallback
    }
    default:
      return fallback
  }
}

export function toastApiError(error: unknown, fallback: string, options: ApiErrorOptions = {}) {
  toast.error(apiErrorText(error, fallback, options.messages))

  const status = apiErrorStatus(error)
  if (status !== 404 && status !== 409) return
  const client = options.queryClient ?? appQueryClient
  if (!options.refresh) {
    void client.invalidateQueries()
    return
  }
  for (const queryKey of options.refresh) {
    void client.invalidateQueries({ queryKey })
  }
}

// --- 400 on a form field ---------------------------------------------------
// class-validator's default messages start with the property name
// ("title must be shorter than or equal to 100 characters"). Form fields use
// the same names as the DTO, so the property tells which field to mark.

const fieldMessage = (rest: string): string => {
  const maxLength = /must be shorter than or equal to (\d+) characters/.exec(rest)
  if (maxLength) return `Může mít nejvýše ${maxLength[1]} znaků.`
  const minLength = /must be longer than or equal to (\d+) characters/.exec(rest)
  if (minLength) return `Musí mít alespoň ${minLength[1]} znaků.`
  if (rest.includes("should not be empty")) return "Vyplňte prosím."
  return "Tuto hodnotu server nepřijal. Zkontrolujte ji prosím."
}

export function apiFieldErrors<Field extends string>(
  error: unknown,
  fields: readonly Field[],
): Partial<Record<Field, string>> {
  if (apiErrorStatus(error) !== 400) return {}
  const result: Partial<Record<Field, string>> = {}
  for (const message of apiErrorMessages(error)) {
    const field = fields.find((name) => message.startsWith(`${name} `))
    if (!field || result[field]) continue
    result[field] = isCzech(message) ? message : fieldMessage(message.slice(field.length + 1))
  }
  return result
}

// Same as react-hook-form's setError, narrowed to what this helper needs.
type SetFieldError<Field extends string> = (
  name: Field,
  error: { type: string; message: string },
  options?: { shouldFocus: boolean },
) => void

// Marks every field the server refused. Returns whether it marked any.
export function setApiFieldErrors<Field extends string>(
  error: unknown,
  setError: SetFieldError<Field>,
  fields: readonly Field[],
): boolean {
  const errors = apiFieldErrors(error, fields)
  const entries = fields.flatMap((field) => {
    const message = errors[field]
    return message ? [[field, message] as const] : []
  })
  entries.forEach(([field, message], index) => {
    setError(field, { type: "server", message }, { shouldFocus: index === 0 })
  })
  return entries.length > 0
}
