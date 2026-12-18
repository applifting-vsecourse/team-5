import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { CalendarPlus } from "lucide-react"

import { DesignIcon } from "@/components/DesignIcon"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { WeekDayListPicker } from "@/components/WeekDayListPicker"
import { useScheduleGoalTraining } from "@/hooks/useScheduleGoalTraining"
import {
  daysOfWeek,
  formatDayAccusative,
  startOfWeekOf,
  todayCalendarDate,
  type CalendarDate,
} from "@/lib/calendarDate"
import { dogColorClass } from "@/lib/dogColors"
import { goalScheduledTrainingsQueryOptions } from "@/lib/scheduleGoalTraining"
import { cn } from "@/lib/utils"

export type ScheduleAgainTarget = {
  goalTrainingId: string
  goalId: string
  dog: { id: string; name: string; color: number }
  title: string
}

type ScheduleAgainDialogProps = {
  target: ScheduleAgainTarget | null
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

function ScheduleAgainContent({
  target,
  onOpenChange,
}: {
  target: ScheduleAgainTarget
  onOpenChange: (open: boolean) => void
}) {
  const today = todayCalendarDate()
  const [weekStart, setWeekStart] = useState<CalendarDate>(() => startOfWeekOf(today))
  const [selected, setSelected] = useState<CalendarDate | undefined>(undefined)

  const plannedQuery = useQuery(goalScheduledTrainingsQueryOptions(target.goalId))
  const schedule = useScheduleGoalTraining(target.goalTrainingId, target.goalId)

  const alreadyPlannedDays = useMemo(
    () =>
      (plannedQuery.data ?? [])
        .filter(
          (item) =>
            item.status === "PLANNED" &&
            (!item.trainingId || item.trainingId === target.goalTrainingId),
        )
        .map((item) => item.date),
    [plannedQuery.data, target.goalTrainingId],
  )

  const plannedSet = useMemo(() => new Set(alreadyPlannedDays), [alreadyPlannedDays])

  const effectiveSelected = useMemo(() => {
    if (selected && selected >= today && !plannedSet.has(selected)) return selected
    if (plannedQuery.isLoading || plannedQuery.isError) return undefined
    return daysOfWeek(weekStart).find((day) => day >= today && !plannedSet.has(day))
  }, [selected, today, plannedSet, plannedQuery.isLoading, plannedQuery.isError, weekStart])

  const submit = async () => {
    if (!effectiveSelected) return
    try {
      await schedule.mutateAsync(effectiveSelected)
      onOpenChange(false)
    } catch {
      // Mutation hook displays error toast; keep dialog open for retry.
    }
  }

  return (
    <>
      <div
        aria-hidden
        className="mx-auto h-1 w-10 rounded-full bg-border"
      />
      <DialogClose asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Zavřít"
          disabled={schedule.isPending}
          className="absolute top-8 right-5 bg-card"
        >
          <DesignIcon name="move-X" />
        </Button>
      </DialogClose>
      <DialogHeader className="pr-12 text-left">
        <DialogTitle className="text-xl font-extrabold">Naplánovat znovu</DialogTitle>
        <DialogDescription className="flex items-start gap-1.5 text-xs font-semibold">
          <span
            aria-hidden
            className={cn("mt-1 size-2 shrink-0 rounded-full", dogColorClass(target.dog.color))}
          />
          <span>
            {target.dog.name} · {target.title}
          </span>
        </DialogDescription>
      </DialogHeader>

      <WeekDayListPicker
        weekStart={weekStart}
        onWeekChange={(nextWeek) => {
          setWeekStart(nextWeek)
          setSelected(undefined)
        }}
        selected={effectiveSelected}
        onSelect={setSelected}
        alreadyPlannedDays={alreadyPlannedDays}
        isPending={schedule.isPending}
        isLoading={plannedQuery.isLoading}
        isError={plannedQuery.isError}
        onRetry={() => void plannedQuery.refetch()}
      />

      <div className="flex flex-col gap-2.5">
        <Button
          type="button"
          size="lg"
          disabled={
            schedule.isPending ||
            !effectiveSelected ||
            plannedQuery.isLoading ||
            plannedQuery.isError
          }
          className="w-full gap-2"
          onClick={() => void submit()}
        >
          <CalendarPlus
            aria-hidden
            className="size-4"
          />
          {schedule.isPending
            ? "Plánuji…"
            : effectiveSelected
              ? `Naplánovat na ${formatDayAccusative(effectiveSelected)}`
              : "Vyberte den"}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={schedule.isPending}
          className="w-full bg-card"
          onClick={() => onOpenChange(false)}
        >
          Zrušit
        </Button>
      </div>
    </>
  )
}

export function ScheduleAgainDialog({ target, isOpen, onOpenChange }: ScheduleAgainDialogProps) {
  return (
    <Dialog
      open={isOpen && Boolean(target)}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        showCloseButton={false}
        className="top-auto bottom-0 max-h-[95svh] max-w-full translate-y-0 gap-4 overflow-y-auto rounded-t-sheet rounded-b-none px-gutter pt-3 pb-8 md:top-1/2 md:bottom-auto md:max-w-md md:-translate-y-1/2 md:rounded-sheet"
      >
        {isOpen && target && (
          <ScheduleAgainContent
            target={target}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
