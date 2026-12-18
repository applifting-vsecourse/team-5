import { closestCenter, DndContext } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { BookOpen, Plus } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { Button } from "@/components/ui/button"

import type { useSessionEditor } from "@/features/goal/hooks/useSessionEditor"

import { SessionStepsEmpty } from "./SessionStepsEmpty"
import { StepRow } from "./StepRow"

export function SessionSteps({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    isReadOnly,
    setStep,
    setDeleting,
    setLibrary,
    setDesktopPanel,
    activeDesktopPanel,
    pause,
    sensors,
    blocks,
    roots,
    isBusy,
    siblingsOf,
    moveSibling,
    drag,
    openNew,
    rootIndex,
    totalMinutes,
  } = editor

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-extrabold">
          Kroky tréninku · {blocks.length} · {totalMinutes} min
        </h2>
        {!isReadOnly && roots.length >= 2 && (
          <p className="text-xs text-muted-foreground">Pořadí změníš přetažením</p>
        )}
      </div>
      {blocks.length ? (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={drag}
          >
            <SortableContext
              items={roots.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <ol className="space-y-2.5">
                {blocks.map((b) => {
                  const siblings = siblingsOf(b)
                  const siblingIndex = siblings.findIndex((item) => item.id === b.id)
                  return (
                    <StepRow
                      key={b.id}
                      step={b}
                      index={Math.max(0, rootIndex(b))}
                      isReadOnly={isReadOnly}
                      isBusy={isBusy}
                      canDrag={roots.length >= 2}
                      canMoveUp={siblingIndex > 0}
                      canMoveDown={siblingIndex >= 0 && siblingIndex < siblings.length - 1}
                      onEdit={() => setStep(b)}
                      onMoveUp={() => moveSibling(b, -1)}
                      onMoveDown={() => moveSibling(b, 1)}
                      onAddSubStep={b.parentId ? undefined : () => openNew(b.id)}
                      onDelete={() => setDeleting(b)}
                    />
                  )
                })}
              </ol>
            </SortableContext>
          </DndContext>
          {!isReadOnly && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={() => openNew()}
              >
                <Plus className="size-4" />
                Nový krok
              </Button>
              <Button
                type="button"
                variant="outline"
                className="bg-card lg:hidden"
                disabled={isBusy}
                onClick={() => setLibrary(true)}
              >
                <EditorIcon name="Book" />Z knihovny
              </Button>
              {activeDesktopPanel !== "library" && (
                <Button
                  type="button"
                  variant="outline"
                  className="hidden bg-card lg:inline-flex"
                  disabled={isBusy}
                  onClick={() => setDesktopPanel("library")}
                >
                  <BookOpen className="size-4" />Z knihovny
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                className="bg-card"
                disabled={isBusy}
                onClick={() => pause.mutate()}
              >
                <EditorIcon name="Pause" />
                Pauza
              </Button>
            </div>
          )}
        </>
      ) : (
        <SessionStepsEmpty
          isReadOnly={isReadOnly}
          isBusy={isBusy}
          onNewStep={() => openNew()}
          onOpenLibrary={() => setLibrary(true)}
          onAddPause={() => pause.mutate()}
        />
      )}
    </section>
  )
}
