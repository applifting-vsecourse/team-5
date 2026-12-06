import { differenceInCalendarDays } from "date-fns"

import type { OverviewClient } from "@/features/client/lib/trainerOverviewTypes"

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}
export function greeting(now: Date): string {
  const hour = now.getHours()
  if (hour < 10) return "Dobré ráno"
  if (hour < 18) return "Dobrý den"
  return "Dobrý večer"
}
export function signed(value: number, unit = ""): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±"
  return `${sign}${Math.abs(Math.round(value))}${unit}`
}
export function lastActivityLabel(client: OverviewClient, now: Date): string {
  const last = client.lastTraining
  if (!last) return client.dogs.length ? "Zatím bez tréninku" : "Zatím bez sdíleného psa"
  const days = differenceInCalendarDays(now, last.completedAt)
  const when = days <= 0 ? "Dnes" : days === 1 ? "Včera" : `Před ${days} dny`
  return `${when} · ${last.title}`
}
