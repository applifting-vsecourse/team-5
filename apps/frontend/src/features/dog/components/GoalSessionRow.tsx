import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { Button } from "@/components/ui/button"

import type { TrainingSession } from "@/features/dog/api/trainingEditor"
import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"
import { sessionSummary } from "@/features/dog/lib/sessionSummary"

export function GoalSessionRow({
  session: s,
  index,
  editor,
}: {
  session: TrainingSession
  index: number
  editor: ReturnType<typeof useGoalEditor>
}) {
  const { setSessionId, sessions, isReadOnly, reorder, archiveSession, moveSession } = editor
  const { completedCount, plannedDates, extraPlanned } = sessionSummary(s)
  return (
    <li
      key={s.id}
      className="rounded-card border border-border bg-card p-3"
    >
      <button
        type="button"
        className="flex min-h-touch w-full items-center gap-3 text-left"
        onClick={() => setSessionId(s.id)}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary font-extrabold">
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block font-bold break-words">{s.title}</span>
          <span className="block text-label text-muted-foreground">
            {s.steps.length} kroků ·{" "}
            {s.steps.reduce((n, step) => n + (step.durationMinutes ?? 0), 0)} min
            {completedCount > 0 ? ` · Odcvičeno ${completedCount}×` : ""}
            {s.isArchived ? " · Archiv" : ""}
          </span>
          <span className="block text-xs text-muted-foreground">
            {plannedDates.length > 0
              ? `Naplánováno: ${plannedDates.join(", ")}${extraPlanned > 0 ? ` + ${extraPlanned} další` : ""}`
              : "Nenaplánováno"}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0" />
      </button>
      {!isReadOnly && !s.isArchived && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-1">
          {sessions.filter((item) => !item.isArchived).length > 1 &&
            ([-1, 1] as const).map((direction) => (
              <Button
                key={direction}
                variant="ghost"
                size="icon"
                aria-label={`Posunout trénink ${s.title} ${direction === -1 ? "nahoru" : "dolů"}`}
                disabled={
                  reorder.isPending || index + direction < 0 || index + direction >= sessions.length
                }
                onClick={() => moveSession(index, direction)}
              >
                {direction === -1 ? <ChevronUp /> : <ChevronDown />}
              </Button>
            ))}
          <ConfirmDestructiveDialog
            title={`Odstranit trénink „${s.title}“?`}
            description="Trénink se přesune do archivu u tohoto cíle. Naplánované dny a historie zůstanou, ale už ho nepůjde upravovat."
            confirmLabel="Odstranit trénink"
            tone="reversible"
            onConfirm={() => archiveSession.mutate(s.id)}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={archiveSession.isPending}
                className="font-semibold"
                aria-label={`Odstranit trénink ${s.title}`}
              >
                Odstranit
              </Button>
            }
          />
        </div>
      )}
    </li>
  )
}
