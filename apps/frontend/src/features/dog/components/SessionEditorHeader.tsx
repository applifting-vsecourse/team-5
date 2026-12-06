import { EditorIcon } from "@/components/EditorIcon"
import { Button } from "@/components/ui/button"

import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

export function SessionEditorHeader({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const { dog, goal, canSchedule, onBack, setPreview, setSchedule, blocks, isBusy, sessionIndex } =
    editor

  return (
    <>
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
          <h1 className="text-xl font-extrabold tracking-tight break-words lg:text-title">
            Tvorba tréninku
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {[dog.name, goal.discipline, goal.title, `Trénink ${sessionIndex}`]
              .filter(Boolean)
              .join(" › ")}
          </p>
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
          <Button
            size="lg"
            disabled={!canSchedule || !blocks.length || isBusy}
            onClick={() => setSchedule(true)}
          >
            <EditorIcon name="Cal" />
            Naplánovat
          </Button>
        </div>
      </header>
    </>
  )
}
