import { Check, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  addCalendarDays,
  daysOfWeek,
  formatDayLong,
  formatWeekRange,
  startOfWeekOf,
  todayCalendarDate,
  type CalendarDate,
} from "@/lib/calendarDate"
import { cn } from "@/lib/utils"

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

export type WeekDayListPickerProps = {
  weekStart: CalendarDate
  onWeekChange: (weekStart: CalendarDate) => void
  selected: CalendarDate | undefined
  onSelect: (day: CalendarDate) => void
  alreadyPlannedDays: CalendarDate[]
  isPending?: boolean
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
}

export function WeekDayListPicker({
  weekStart,
  onWeekChange,
  selected,
  onSelect,
  alreadyPlannedDays,
  isPending = false,
  isLoading = false,
  isError = false,
  onRetry,
}: WeekDayListPickerProps) {
  const today = todayCalendarDate()
  const currentWeek = startOfWeekOf(today)
  const plannedSet = new Set(alreadyPlannedDays)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-touch"
          aria-label="Předchozí týden"
          disabled={isPending || weekStart <= currentWeek}
          onClick={() => onWeekChange(addCalendarDays(weekStart, -7))}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <p
          className="text-sm font-bold text-foreground"
          aria-live="polite"
        >
          {formatWeekRange(weekStart)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-touch"
          aria-label="Další týden"
          disabled={isPending}
          onClick={() => onWeekChange(addCalendarDays(weekStart, 7))}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>

      {isLoading ? (
        <p
          role="status"
          className="rounded-control border border-border bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground"
        >
          Načítám naplánované dny…
        </p>
      ) : isError ? (
        <div
          role="alert"
          className="space-y-2 rounded-control border border-border bg-danger-surface p-3 text-sm text-danger-foreground"
        >
          <p>Naplánované dny se nepodařilo načíst.</p>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-card text-foreground"
              onClick={onRetry}
            >
              Zkusit znovu
            </Button>
          )}
        </div>
      ) : (
        <ToggleGroup
          type="single"
          value={selected ?? ""}
          onValueChange={(value) => {
            if (value) onSelect(value)
          }}
          aria-label="Den tréninku"
          className="flex w-full flex-col items-stretch gap-1.5"
        >
          {daysOfWeek(weekStart).map((day) => {
            const isPast = day < today
            const isAlreadyPlanned = plannedSet.has(day)
            const isDisabled = isPending || isPast || isAlreadyPlanned
            const isSelected = selected === day && !isDisabled
            const dayLabel = formatDayLong(day)

            return (
              <ToggleGroupItem
                key={day}
                value={day}
                disabled={isDisabled}
                aria-label={
                  isAlreadyPlanned
                    ? `${dayLabel}, už naplánováno`
                    : isPast
                      ? `${dayLabel}, minulý den`
                      : day === today
                        ? `${dayLabel}, dnes`
                        : dayLabel
                }
                className={cn(
                  "flex h-auto min-h-touch w-full items-center justify-between gap-2 rounded-control border px-3 py-2 text-left text-sm font-semibold data-[spacing=0]:rounded-control data-[spacing=0]:first:rounded-control data-[spacing=0]:last:rounded-control",
                  isDisabled
                    ? "border-border bg-muted/40 text-muted-foreground disabled:opacity-75"
                    : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{capitalize(dayLabel)}</span>
                  {day === today && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                        isSelected
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-accent text-accent-foreground",
                      )}
                    >
                      Dnes
                    </span>
                  )}
                </span>
                {isAlreadyPlanned ? (
                  <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                    Už naplánováno
                  </span>
                ) : isSelected ? (
                  <Check
                    aria-hidden
                    className="size-4 shrink-0"
                  />
                ) : null}
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
      )}
    </div>
  )
}
