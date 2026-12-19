import { Pencil } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"

import type { useSessionEditor } from "@/features/goal/hooks/useSessionEditor"

export function SessionEditorHeader({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    session,
    isReadOnly,
    canSchedule,
    onBack,
    setPreview,
    setSchedule,
    setTitle,
    setRenaming,
    blocks,
    isBusy,
    sessionMeta,
  } = editor

  return (
    <header className="flex flex-wrap items-center gap-3">
      <Button
        variant="outline"
        size="icon"
        className="shrink-0 rounded-field"
        aria-label="Zpět na cíl"
        onClick={onBack}
      >
        <EditorIcon name="ChevL" />
      </Button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h1 className="min-w-0 text-xl font-extrabold tracking-tight break-words lg:text-title">
            {session.title}
          </h1>
          {!isReadOnly && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-field text-muted-foreground"
              aria-label="Upravit název tréninku"
              onClick={() => {
                setTitle(session.title)
                setRenaming(true)
              }}
            >
              <Pencil className="size-4" />
            </Button>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">{sessionMeta}</p>
          {isReadOnly && <StatusChip tone="muted">Pouze ke čtení</StatusChip>}
        </div>
      </div>
      <div className="hidden items-center gap-2 lg:flex">
        <Button
          size="lg"
          variant="outline"
          onClick={() => setPreview(true)}
        >
          <EditorIcon name="Eye1" />
          Náhled
        </Button>
        {(canSchedule || isReadOnly) && (
          <Button
            size="lg"
            disabled={!canSchedule || !blocks.length || isBusy}
            onClick={() => setSchedule(true)}
          >
            <EditorIcon name="Cal" />
            Naplánovat
          </Button>
        )}
      </div>
    </header>
  )
}
