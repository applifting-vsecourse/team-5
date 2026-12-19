import { type CSSProperties } from "react"
import { type useSortable } from "@dnd-kit/sortable"

import { EditorIcon } from "@/components/EditorIcon"
import { dogColorClass } from "@/lib/dogColors"
import { cn } from "@/lib/utils"

import type { StepRowProps } from "@/features/goal/lib/sessionEditorTypes"

import { StepRowMenu } from "./StepRowMenu"

export function StepRowView({
  step,
  index,
  isReadOnly,
  isBusy,
  canDrag,
  canMoveUp,
  canMoveDown,
  onEdit,
  onMoveUp,
  onMoveDown,
  onAddSubStep,
  onDelete,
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
        "flex flex-col gap-2 rounded-card border border-border bg-card px-2.5 py-2.5 sm:px-3",
        isSubStep && "ml-6 border-dashed",
        isDragging && "z-10 opacity-60",
      )}
    >
      <div className="flex items-start gap-1.5 sm:gap-2">
        {!isReadOnly && canDrag && dragHandle && (
          <button
            type="button"
            {...dragHandle.attributes}
            {...dragHandle.listeners}
            aria-label={`Přetáhnout krok ${step.title}`}
            className="-ml-1 flex min-h-touch min-w-touch touch-none items-center justify-center rounded-field sm:ml-0"
            disabled={isBusy}
          >
            <EditorIcon name="Grip" />
          </button>
        )}
        {isSubStep ? (
          <span
            className="mt-1.5 flex size-7 shrink-0 items-center justify-center text-muted-foreground"
            aria-hidden
          >
            →
          </span>
        ) : (
          <span
            className={cn(
              "mt-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-extrabold text-dog-foreground",
              dogColorClass((index % 6) + 1),
            )}
          >
            {index + 1}
          </span>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="min-h-touch min-w-0 flex-1 space-y-1 rounded-field py-1 text-left"
          aria-label={`${isReadOnly ? "Zobrazit" : "Upravit"} krok ${step.title}`}
        >
          <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-sm font-bold break-words">{step.title}</span>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
              <EditorIcon name="Clock" />
              {step.durationMinutes ?? 0} min
            </span>
          </span>
          {step.criterion ? (
            <span className="flex items-start gap-1 text-label text-muted-foreground">
              <EditorIcon name="Target" />
              <span className="line-clamp-1">Kritérium: {step.criterion}</span>
            </span>
          ) : step.instruction ? (
            <span className="line-clamp-1 block text-label text-muted-foreground">
              {step.instruction}
            </span>
          ) : null}
        </button>
        {!isReadOnly && (
          <StepRowMenu
            stepTitle={step.title}
            isSubStep={isSubStep}
            isBusy={isBusy}
            canMoveUp={canMoveUp}
            canMoveDown={canMoveDown}
            onEdit={onEdit}
            onAddSubStep={onAddSubStep}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onDelete={onDelete}
          />
        )}
      </div>
    </li>
  )
}
