import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { X } from "lucide-react"

import { StripCard } from "@/components/StripCard"
import { Button } from "@/components/ui/button"
import type { CalendarDate } from "@/lib/calendarDate"
import { dogsListQueryOptions } from "@/lib/dogsListQueryOptions"

import type { WeekTraining } from "@/features/week/api/weekQueryOptions"
import {
  dismissNeglectNotice,
  isNeglectNoticeDismissed,
} from "@/features/week/lib/dismissedNeglectNotices"
import { findNeglectedDisciplines } from "@/features/week/lib/neglectedDisciplines"

/** "Tento týden bez tréninku: …" per dog, hideable for the shown week (#95). */
export function NeglectedDisciplinesNotice({
  weekStart,
  trainings,
}: {
  weekStart: CalendarDate
  trainings: WeekTraining[]
}) {
  const dogsQuery = useQuery(dogsListQueryOptions())
  const [hiddenDogIds, setHiddenDogIds] = useState<string[]>([])
  const notices = findNeglectedDisciplines(dogsQuery.data ?? [], trainings).filter(
    ({ dog }) => !hiddenDogIds.includes(dog.id) && !isNeglectNoticeDismissed(weekStart, dog.id),
  )
  if (!notices.length) return null

  const handleDismiss = (dogId: string) => {
    dismissNeglectNotice(weekStart, dogId)
    setHiddenDogIds((ids) => [...ids, dogId])
  }

  return (
    <section aria-label="Disciplíny bez tréninku">
      <ul className="flex flex-col gap-2">
        {notices.map(({ dog, disciplines }) => (
          <StripCard
            key={dog.id}
            as="li"
            dogColor={dog.color}
            className="rounded-card"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2 pl-3">
              <p className="min-w-0 flex-1 text-sm leading-relaxed">
                <span className="font-bold">{dog.name}</span>
                <span className="text-muted-foreground"> · Tento týden bez tréninku: </span>
                <span className="font-semibold break-words">{disciplines.join(", ")}</span>
              </p>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label={`Skrýt upozornění pro ${dog.name} na tento týden`}
                onClick={() => handleDismiss(dog.id)}
              >
                <X />
              </Button>
            </div>
          </StripCard>
        ))}
      </ul>
    </section>
  )
}
