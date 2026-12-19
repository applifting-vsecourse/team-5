import { useId, useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { useSessionEditor } from "@/features/goal/hooks/useSessionEditor"

import { SessionSteps } from "./SessionSteps"

export function SessionEditorPanel({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const principleId = useId()
  const [isPrincipleOpen, setPrincipleOpen] = useState(false)
  const { isReadOnly, canSchedule, setPreview, setSchedule, blocks, isBusy, principle } = editor

  return (
    <div className="min-w-0 flex-1 space-y-5">
      {principle && (
        <section className="rounded-card bg-accent px-4 py-3">
          <button
            type="button"
            aria-expanded={isPrincipleOpen}
            aria-controls={principleId}
            onClick={() => setPrincipleOpen((isOpen) => !isOpen)}
            className="-my-1.5 flex min-h-touch w-full items-center justify-between gap-3 rounded-field text-left"
          >
            <span className="text-label font-bold text-muted-foreground">Princip cíle</span>
            {isPrincipleOpen ? (
              <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            )}
          </button>
          <p
            id={principleId}
            className={cn(
              "mt-0.5 text-sm leading-relaxed text-foreground",
              isPrincipleOpen ? "whitespace-pre-wrap" : "line-clamp-1",
            )}
          >
            {principle}
          </p>
        </section>
      )}
      <SessionSteps editor={editor} />
      <div
        className={cn(
          "grid gap-3 lg:hidden",
          canSchedule || isReadOnly ? "grid-cols-2" : "grid-cols-1",
        )}
      >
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
    </div>
  )
}
