import { closestCenter, DndContext } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { Target } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

import { StepRow } from "./StepRow"

export function SessionSteps({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    isReadOnly,
    setStep,
    setLibrary,
    pause,
    sensors,
    blocks,
    roots,
    isBusy,
    drag,
    openNew,
    rootIndex,
    totalMinutes,
  } = editor

  return (
    <>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-section font-extrabold">
            Kroky tréninku · {blocks.length} · {totalMinutes} min
          </h2>
          {!isReadOnly && (
            <p className="text-xs text-muted-foreground">
              Podrž a přetáhni, nebo na úchytu mezerník a šipky
            </p>
          )}
        </div>
        {blocks.length ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={drag}
          >
            <SortableContext
              items={roots.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <ol className="space-y-3">
                {blocks.map((b) => (
                  <StepRow
                    key={b.id}
                    step={b}
                    index={Math.max(0, rootIndex(b))}
                    isReadOnly={isReadOnly}
                    isBusy={isBusy}
                    onEdit={() => setStep(b)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        ) : (
          <EmptyState
            icon={Target}
            title="Trénink zatím nemá kroky"
            description="Přidej vlastní krok nebo použij vzor z knihovny."
          />
        )}
        {!isReadOnly && (
          <div className="space-y-3 rounded-card border border-dashed border-border p-4">
            <h3 className="flex items-center gap-3 font-bold">
              <Button
                type="button"
                size="icon"
                className="rounded-field"
                aria-label="Přidat vlastní krok"
                disabled={isBusy}
                onClick={() => openNew()}
              >
                <EditorIcon name="Plus" />
              </Button>
              Přidat krok
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="gap-1.5 rounded-full bg-card px-2.5 text-xs lg:hidden"
                disabled={isBusy}
                onClick={() => setLibrary(true)}
              >
                <EditorIcon name="Book" />Z knihovny
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 rounded-full bg-card px-2.5 text-xs"
                disabled={isBusy}
                onClick={() => openNew()}
              >
                <EditorIcon name="Edit" />
                Nový krok
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 rounded-full bg-card px-2.5 text-xs"
                disabled={isBusy}
                onClick={() => pause.mutate()}
              >
                <EditorIcon name="Pause" />
                Pauza
              </Button>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
