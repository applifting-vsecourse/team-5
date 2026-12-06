import { env } from "@/config/env"

const MAX_PATH_LENGTH = 512
const MAX_MESSAGE_LENGTH = 1000
const MAX_STACK_LENGTH = 4000

const DEDUP_WINDOW_MS = 30_000
const RATE_WINDOW_MS = 60_000
const MAX_REPORTS_PER_MINUTE = 10

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
const BEARER_REGEX = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi
const JWT_REGEX = /\beyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\b/g
const UUID_REGEX = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
const QUERY_PARAM_VALUE_REGEX = /([?&][a-zA-Z0-9_%-]+)=([^&#\s]+)/g
const SENSITIVE_KV_REGEX =
  /\b(password|passwd|secret|token|session_token|cookie|authorization|api_?key)\s*([=:])\s*([^\s,;'"&]+)/gi
const HEX_TOKEN_REGEX = /\b[0-9a-f]{32,}\b/gi

const recentFingerprints = new Map<string, number>()
let recentReportTimestamps: number[] = []

export function sanitizeClientPath(rawPath: string | null | undefined): string {
  if (!rawPath) return "/"

  let pathname = rawPath.trim()
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname
    } catch {
      // Fall back to manual stripping below
    }
  }

  const queryIndex = pathname.indexOf("?")
  if (queryIndex !== -1) {
    pathname = pathname.slice(0, queryIndex)
  }
  const hashIndex = pathname.indexOf("#")
  if (hashIndex !== -1) {
    pathname = pathname.slice(0, hashIndex)
  }

  pathname = pathname
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(JWT_REGEX, "[REDACTED_TOKEN]")

  if (!pathname.startsWith("/")) {
    pathname = `/${pathname}`
  }

  return pathname.slice(0, MAX_PATH_LENGTH)
}

export function sanitizeClientText(raw: string | null | undefined, maxLength: number): string {
  if (!raw) return ""

  const redacted = raw
    .replace(BEARER_REGEX, "Bearer [REDACTED]")
    .replace(JWT_REGEX, "[REDACTED_TOKEN]")
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(QUERY_PARAM_VALUE_REGEX, "$1=[REDACTED]")
    .replace(SENSITIVE_KV_REGEX, "$1$2[REDACTED]")
    .replace(UUID_REGEX, "[REDACTED_UUID]")
    .replace(HEX_TOKEN_REGEX, "[REDACTED_TOKEN]")
    .trim()

  if (redacted.length <= maxLength) {
    return redacted
  }
  return `${redacted.slice(0, Math.max(0, maxLength - 3))}...`
}

function extractMessageAndStack(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      message: error.message || error.name || "Unhandled frontend error",
      stack: error.stack,
    }
  }
  if (typeof error === "string") {
    return { message: error }
  }
  if (error && typeof error === "object" && "message" in error) {
    const maybeMessage = (error as { message?: unknown }).message
    const maybeStack = (error as { stack?: unknown }).stack
    return {
      message: typeof maybeMessage === "string" ? maybeMessage : "Unhandled frontend error",
      stack: typeof maybeStack === "string" ? maybeStack : undefined,
    }
  }
  return { message: "Unhandled frontend error" }
}

function shouldSendReport(key: string, now: number): boolean {
  const lastSent = recentFingerprints.get(key)
  if (lastSent !== undefined && now - lastSent < DEDUP_WINDOW_MS) {
    return false
  }

  recentReportTimestamps = recentReportTimestamps.filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recentReportTimestamps.length >= MAX_REPORTS_PER_MINUTE) {
    return false
  }

  recentFingerprints.set(key, now)
  recentReportTimestamps.push(now)
  return true
}

export function resetErrorReporterState(): void {
  recentFingerprints.clear()
  recentReportTimestamps = []
}

export async function reportClientError(
  error: unknown,
  options?: { path?: string; now?: number },
): Promise<boolean> {
  const now = options?.now ?? Date.now()
  const rawPath = options?.path ?? (typeof window !== "undefined" ? window.location.pathname : "/")
  const path = sanitizeClientPath(rawPath)
  const extracted = extractMessageAndStack(error)
  const message = sanitizeClientText(extracted.message, MAX_MESSAGE_LENGTH)
  if (!message) return false

  const stack = extracted.stack
    ? sanitizeClientText(extracted.stack, MAX_STACK_LENGTH) || undefined
    : undefined

  const dedupKey = `${path}|${message}`
  if (!shouldSendReport(dedupKey, now)) {
    return false
  }

  const endpoint = `${env.VITE_API_URL.replace(/\/$/, "")}/monitoring/client-error`
  try {
    await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stack ? { path, message, stack } : { path, message }),
    })
    return true
  } catch {
    // Reporting must never throw or trigger another error loop.
    return false
  }
}

export function installGlobalErrorHandlers(): () => void {
  if (typeof window === "undefined") {
    return () => undefined
  }

  const handleWindowError = (event: ErrorEvent) => {
    const err: unknown = event.error ?? new Error(event.message || "Unhandled window error")
    void reportClientError(err)
  }

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    void reportClientError(event.reason)
  }

  window.addEventListener("error", handleWindowError)
  window.addEventListener("unhandledrejection", handleUnhandledRejection)

  return () => {
    window.removeEventListener("error", handleWindowError)
    window.removeEventListener("unhandledrejection", handleUnhandledRejection)
  }
}
