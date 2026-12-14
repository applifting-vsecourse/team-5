import { useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { goalTrainingsQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import { scheduleSession } from "@/features/dog/api/editorMutations"
import { localDay } from "@/features/dog/lib/localDay"

export function useScheduleSession({
  sessionId,
  goalId,
  dogId,
  onOpenChange,
  onBusyChange,
  onScheduled,
}: {
  sessionId: string
  goalId: string
  dogId: string
  onOpenChange: (isOpen: boolean) => void
  onBusyChange: (isBusy: boolean) => void
  onScheduled?: () => void
}) {
  const client = useQueryClient()
  const planned = useQuery(goalTrainingsQueryOptions(goalId))
  const [days, setDays] = useState<Date[]>([])
  const [isPending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isBusy = useRef(false)
  const unavailable = (planned.data ?? [])
    .filter((t) => t.status === "PLANNED" && (!t.trainingId || t.trainingId === sessionId))
    .map((t) => t.date)
  const submit = async () => {
    if (isBusy.current) return
    if (!days.length) {
      setError("Vyber alespoň jeden den.")
      return
    }
    isBusy.current = true
    onBusyChange(true)
    setPending(true)
    setError(null)
    const saved = new Set<string>()
    try {
      // Remember successes individually: retry after a partial failure never duplicates them.
      for (const day of [...days].sort((a, b) => a.getTime() - b.getTime())) {
        await scheduleSession(sessionId, localDay(day))
        saved.add(localDay(day))
      }
      setDays([])
      onOpenChange(false)
      onScheduled?.()
    } catch {
      setDays((current) => current.filter((day) => !saved.has(localDay(day))))
      setError(
        "Některé tréninky se nepodařilo naplánovat. Úspěšně uložené dny zůstávají v kalendáři; zkus zbývající znovu.",
      )
    } finally {
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.goalTrainings(goalId) }),
        client.invalidateQueries({ queryKey: dogKeys.plan(dogId) }),
        client.invalidateQueries({ queryKey: dogKeys.plannedTrainings(dogId) }),
        client.invalidateQueries({ queryKey: weekKeys.all }),
      ])
      isBusy.current = false
      onBusyChange(false)
      setPending(false)
    }
  }

  return { planned, days, setDays, isPending, error, unavailable, submit }
}
