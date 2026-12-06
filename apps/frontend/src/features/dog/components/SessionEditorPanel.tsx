import { EditorIcon } from "@/components/EditorIcon"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"

import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

import { SessionSteps } from "./SessionSteps"

export function SessionEditorPanel({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    session,
    dog,
    goal,
    isReadOnly,
    canSchedule,
    setPreview,
    setSchedule,
    setRenaming,
    setTitle,
    blocks,
    isBusy,
  } = editor

  return (
    <>
      <div className="min-w-0 space-y-6">
        <div className="space-y-1">
          <p className="text-label font-bold text-muted-foreground">Název tréninku</p>
          <h2 className="text-section font-extrabold tracking-tight break-words">
            {session.title}
          </h2>
          <div className="flex flex-wrap gap-2 pt-1">
            <StatusChip tone="success">{dog.name}</StatusChip>
            {goal.discipline && <StatusChip tone="muted">{goal.discipline}</StatusChip>}
          </div>
        </div>
        <section className="space-y-2 rounded-card bg-accent p-4">
          <h2 className="text-label font-bold text-muted-foreground">Princip tréninku</h2>
          <p className="leading-relaxed whitespace-pre-wrap">
            {goal.principle?.trim() ? goal.principle : "Princip zatím není doplněný."}
          </p>
        </section>
        {isReadOnly && <StatusChip tone="muted">Pouze ke čtení</StatusChip>}
        <SessionSteps editor={editor} />
        <div className="grid grid-cols-2 gap-3 lg:hidden">
          <Button
            size="lg"
            variant="outline"
            onClick={() => setPreview(true)}
          >
            <EditorIcon name="Eye1" />
            Náhled
          </Button>
          <Button
            size="lg"
            disabled={!canSchedule || !blocks.length || isBusy}
            onClick={() => setSchedule(true)}
          >
            <EditorIcon name="Cal" />
            Naplánovat
          </Button>
        </div>
        {!isReadOnly && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setTitle(session.title)
              setRenaming(true)
            }}
          >
            Upravit název tréninku
          </Button>
        )}
      </div>
    </>
  )
}
