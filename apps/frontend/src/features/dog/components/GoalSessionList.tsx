import { useState } from "react"
import { Archive, ChevronDown, ChevronRight, ChevronUp, MoreHorizontal, Target } from "lucide-react"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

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
  const [archivingSession, setArchivingSession] = useState<TrainingSession | null>(null)
  const activeIndices = sessions
    .map((item, index) => (item.isArchived ? -1 : index))
    .filter((index) => index >= 0)

  return (
    <section className="space-y-3">
      <h2 className="text-section font-extrabold">Tréninky · {activeIndices.length}</h2>
      {!sessions.length ? (
        <EmptyState
          icon={Target}
          titleAs="p"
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
            const activePosition = activeIndices.indexOf(index)
            const moveSession = (direction: -1 | 1) => {
              const targetIndex = activeIndices[activePosition + direction]
              if (targetIndex === undefined) return
              const ids = sessions.map((item) => item.id)
              const target = ids[targetIndex]
              const source = ids[index]
              if (!target || !source) return
              ids[index] = target
              ids[targetIndex] = source
              onReorder(ids)
            }
            return (
              <li
                key={session.id}
                className="flex items-center gap-1 rounded-card border border-border bg-card p-3"
              >
                <button
                  type="button"
                  className="flex min-h-touch min-w-0 flex-1 items-center gap-3 text-left"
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
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                </button>
                {!isReadOnly && !session.isArchived && (
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 rounded-field"
                        disabled={isReordering || isArchiving}
                        aria-label={`Další akce pro trénink ${session.title}`}
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {activeIndices.length > 1 && (
                        <>
                          <DropdownMenuItem
                            className="min-h-touch"
                            disabled={
                              isReordering || activeIndices[activePosition - 1] === undefined
                            }
                            onSelect={() => moveSession(-1)}
                          >
                            <ChevronUp className="size-4" />
                            Posunout nahoru
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="min-h-touch"
                            disabled={
                              isReordering || activeIndices[activePosition + 1] === undefined
                            }
                            onSelect={() => moveSession(1)}
                          >
                            <ChevronDown className="size-4" />
                            Posunout dolů
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                        </>
                      )}
                      <DropdownMenuItem
                        className="min-h-touch"
                        disabled={isArchiving}
                        onSelect={() => setArchivingSession(session)}
                      >
                        <Archive className="size-4" />
                        Odstranit trénink…
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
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
      <ConfirmDestructiveDialog
        title={`Odstranit trénink „${archivingSession?.title ?? ""}“?`}
        description={archiveDescription}
        confirmLabel="Odstranit trénink"
        tone="reversible"
        isOpen={archivingSession !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isArchiving) setArchivingSession(null)
        }}
        onConfirm={() => {
          if (archivingSession && !isArchiving) {
            onArchive(archivingSession.id)
            setArchivingSession(null)
          }
        }}
      />
    </section>
  )
}
