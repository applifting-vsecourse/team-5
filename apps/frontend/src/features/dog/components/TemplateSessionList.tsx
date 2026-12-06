import { ChevronDown, ChevronRight, ChevronUp, Target } from "lucide-react"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

import type { TrainingSession } from "@/features/dog/api/trainingEditor"

export function GoalSessionList({
  sessions,
  isReadOnly,
  isReordering,
  isArchiving,
  isScheduleVisible = true,
  archiveDescription = "Trénink se přesune do archivu u tohoto cíle. Naplánované dny a historie zůstanou, ale už ho nepůjde upravovat.",
  emptyDescription = "Každý trénink má vlastní kroky a dá se naplánovat na konkrétní dny.",
  onOpen,
  onReorder,
  onArchive,
  onAdd,
}: {
  sessions: TrainingSession[]
  isReadOnly: boolean
  isReordering: boolean
  isArchiving: boolean
  isScheduleVisible?: boolean
  archiveDescription?: string
  emptyDescription?: string
  onOpen: (sessionId: string) => void
  onReorder: (ids: string[]) => void
  onArchive: (sessionId: string) => void
  onAdd: () => void
}) {
  const activeIndices = sessions
    .map((item, index) => (item.isArchived ? -1 : index))
    .filter((index) => index >= 0)

  return (
    <section className="space-y-3">
      <h2 className="text-section font-extrabold">Tréninky · {activeIndices.length}</h2>
      {!sessions.length ? (
        <EmptyState
          icon={Target}
          title="Přidej první trénink"
          description={emptyDescription}
        />
      ) : (
        <ol className="space-y-3">
          {sessions.map((session, index) => {
            const planned = (session.scheduledTrainings ?? []).filter(
              (item) => item.status === "PLANNED",
            )
            const completedCount =
              (session.scheduledTrainings ?? []).filter((item) => item.status === "COMPLETED")
                .length + (session.workoutLogs?.length ?? 0)
            const plannedDates = planned.slice(0, 2).map((item) =>
              item.date.toLocaleDateString("cs-CZ", {
                weekday: "short",
                day: "numeric",
                month: "numeric",
              }),
            )
            const extraPlanned = planned.length - plannedDates.length
            return (
              <li
                key={session.id}
                className="rounded-card border border-border bg-card p-3"
              >
                <button
                  type="button"
                  className="flex min-h-touch w-full items-center gap-3 text-left"
                  onClick={() => onOpen(session.id)}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary font-extrabold">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="block font-bold break-words">{session.title}</span>
                    <span className="block text-label text-muted-foreground">
                      {session.steps.length} kroků ·{" "}
                      {session.steps.reduce((sum, step) => sum + (step.durationMinutes ?? 0), 0)}{" "}
                      min
                      {completedCount > 0 ? ` · Odcvičeno ${completedCount}×` : ""}
                      {session.isArchived ? " · Archiv" : ""}
                    </span>
                    {isScheduleVisible && (
                      <span className="block text-xs text-muted-foreground">
                        {plannedDates.length > 0
                          ? `Naplánováno: ${plannedDates.join(", ")}${extraPlanned > 0 ? ` + ${extraPlanned} další` : ""}`
                          : "Nenaplánováno"}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="size-5 shrink-0" />
                </button>
                {!isReadOnly && !session.isArchived && (
                  <div className="mt-2 flex flex-wrap items-center justify-end gap-1">
                    {activeIndices.length > 1 &&
                      ([-1, 1] as const).map((direction) => {
                        const activePosition = activeIndices.indexOf(index)
                        const targetIndex = activeIndices[activePosition + direction]
                        return (
                          <Button
                            key={direction}
                            variant="ghost"
                            size="icon"
                            aria-label={`Posunout trénink ${session.title} ${direction === -1 ? "nahoru" : "dolů"}`}
                            disabled={isReordering || targetIndex === undefined}
                            onClick={() => {
                              if (targetIndex === undefined) return
                              const ids = sessions.map((item) => item.id)
                              const target = ids[targetIndex]
                              const source = ids[index]
                              if (!target || !source) return
                              ids[index] = target
                              ids[targetIndex] = source
                              onReorder(ids)
                            }}
                          >
                            {direction === -1 ? <ChevronUp /> : <ChevronDown />}
                          </Button>
                        )
                      })}
                    <ConfirmDestructiveDialog
                      title={`Odstranit trénink „${session.title}“?`}
                      description={archiveDescription}
                      confirmLabel="Odstranit trénink"
                      tone="reversible"
                      onConfirm={() => onArchive(session.id)}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isArchiving}
                          className="font-semibold"
                          aria-label={`Odstranit trénink ${session.title}`}
                        >
                          Odstranit
                        </Button>
                      }
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {!isReadOnly && (
        <Button
          size="lg"
          className="w-full"
          onClick={onAdd}
        >
          <EditorIcon name="Plus" />
          Přidat trénink
        </Button>
      )}
    </section>
  )
}
