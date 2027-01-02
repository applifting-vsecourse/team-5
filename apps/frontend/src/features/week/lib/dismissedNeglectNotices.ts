import type { CalendarDate } from "@/lib/calendarDate"

// Hiding the "Tento týden bez tréninku" notice is a per-browser hint, not account
// data, so it lives in localStorage keyed by week and dog (#95). The next week
// has a different key, so the notice comes back.
const key = (weekStart: CalendarDate, dogId: string) =>
  `trainloop.week.${weekStart}.neglected.${dogId}`

export function isNeglectNoticeDismissed(weekStart: CalendarDate, dogId: string): boolean {
  try {
    return window.localStorage.getItem(key(weekStart, dogId)) === "hidden"
  } catch {
    return false
  }
}

export function dismissNeglectNotice(weekStart: CalendarDate, dogId: string) {
  try {
    window.localStorage.setItem(key(weekStart, dogId), "hidden")
  } catch {
    // Private mode or full storage: the notice stays hidden only while the
    // week stays open.
  }
}
