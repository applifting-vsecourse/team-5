import { Button } from "@/components/ui/button"

import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"

export function GoalStatusActions({ editor }: { editor: ReturnType<typeof useGoalEditor> }) {
  const { isReadOnly, status, isGoalClosed, goal } = editor

  return (
    <>
      {!isReadOnly && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Button
            variant="outline"
            disabled={status.isPending}
            onClick={() => status.mutate("COMPLETED")}
          >
            Označit cíl jako splněný
          </Button>
          <Button
            variant="ghost"
            disabled={status.isPending}
            onClick={() => status.mutate("ARCHIVED")}
          >
            Archivovat cíl
          </Button>
        </div>
      )}
      {isReadOnly && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {goal?.status === "PAUSED"
              ? "Tento cíl je pozastavený. Tréninky půjde upravovat a plánovat, až ho vrátíš mezi aktivní."
              : "Tento cíl je uzavřený. Tréninky a záznamy zůstávají dostupné ke čtení."}
          </p>
          {isGoalClosed && (
            <Button
              variant="outline"
              disabled={status.isPending}
              onClick={() => status.mutate("ACTIVE")}
            >
              Vrátit mezi aktivní
            </Button>
          )}
        </div>
      )}
    </>
  )
}
