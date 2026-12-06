import { type CSSProperties } from "react"
import { type useSortable } from "@dnd-kit/sortable"

import { EditorIcon } from "@/components/EditorIcon"
import { dogColorClass } from "@/lib/dogColors"
import { cn } from "@/lib/utils"

import type { StepRowProps } from "@/features/dog/lib/sessionEditorTypes"

export function StepRowView({
  step,
  index,
  isReadOnly,
  isBusy,
  onEdit,
  setNodeRef,
  style,
  isDragging,
  dragHandle,
}: StepRowProps & {
  setNodeRef?: (node: HTMLElement | null) => void
  style?: CSSProperties
  isDragging?: boolean
  dragHandle?: {
    attributes: ReturnType<typeof useSortable>["attributes"]
    listeners: ReturnType<typeof useSortable>["listeners"]
  }
}) {
  const isSubStep = Boolean(step.parentId)
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col gap-3 rounded-card border border-border bg-card px-3 py-3",
        isSubStep && "ml-6 border-dashed",
        isDragging && "z-10 opacity-60",
      )}
    >
      <div className="flex items-start gap-2">
        {!isReadOnly && dragHandle && (
          <button
            type="button"
            {...dragHandle.attributes}
            {...dragHandle.listeners}
            aria-label={`Přetáhnout krok ${step.title}`}
            className="flex min-h-touch min-w-touch touch-none items-center justify-center rounded-field"
            disabled={isBusy}
          >
            <EditorIcon name="Grip" />
          </button>
        )}
        {isSubStep ? (
          <span
            className="mt-1 flex size-7 shrink-0 items-center justify-center text-muted-foreground"
            aria-hidden
          >
            →
          </span>
        ) : (
          <span
            className={cn(
              "mt-1 flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-extrabold text-dog-foreground",
              dogColorClass((index % 6) + 1),
            )}
          >
            {index + 1}
          </span>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="min-h-touch min-w-0 flex-1 space-y-2 rounded-field text-left"
          aria-label={`${isReadOnly ? "Zobrazit" : "Upravit"} krok ${step.title}`}
        >
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold break-words">{step.title}</span>
            <span className="ml-auto flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs">
              <EditorIcon name="Clock" />
              {step.durationMinutes ?? 0} min
            </span>
          </span>
          {step.criterion && (
            <span className="flex items-start gap-1 text-label text-muted-foreground">
              <EditorIcon name="Target" />
              Kritérium: {step.criterion}
            </span>
          )}
        </button>
      </div>
    </li>
  )
}
