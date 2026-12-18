import { EditorIcon } from "@/components/EditorIcon"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"

import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"

import { SaveGoalTemplateButton } from "./SaveGoalTemplateDialog"

export function GoalSummary({ editor }: { editor: ReturnType<typeof useGoalEditor> }) {
  const { setEditing, goal, isReadOnly, isTrainer } = editor
  if (!goal) return null
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusChip tone={isReadOnly ? "muted" : "accent"}>
          {goal.status === "COMPLETED"
            ? "Splněný cíl"
            : goal.status === "ARCHIVED"
              ? "Archiv"
              : goal.status === "PAUSED"
                ? "Pozastavený cíl"
                : "Aktivní cíl"}
        </StatusChip>
        <div className="flex flex-wrap gap-2">
          {isTrainer && (
            <SaveGoalTemplateButton
              goalId={goal.id}
              goalTitle={goal.title}
              discipline={goal.discipline}
            />
          )}
          {!isReadOnly && (
            <Button
              variant="outline"
              onClick={() => setEditing(true)}
            >
              <EditorIcon name="Edit" />
              Upravit cíl
            </Button>
          )}
        </div>
      </div>
      {goal.principle?.trim() && (
        <section className="space-y-1.5 rounded-card bg-accent p-4">
          <h2 className="text-label font-bold text-muted-foreground">Princip cíle</h2>
          <p className="leading-relaxed whitespace-pre-wrap">{goal.principle}</p>
        </section>
      )}
      {goal.criterion && (
        <div className="flex items-start gap-2.5 rounded-field bg-secondary p-4">
          <span className="mt-0.5 shrink-0">
            <EditorIcon name="Target" />
          </span>
          <p className="text-sm whitespace-pre-wrap">Hotovo, když: {goal.criterion}</p>
        </div>
      )}
      {goal.deadline && (
        <p className="text-sm text-muted-foreground">
          Termín: {new Date(`${goal.deadline}T12:00:00`).toLocaleDateString("cs-CZ")}
        </p>
      )}
    </>
  )
}
