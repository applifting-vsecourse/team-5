import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import type { StepRowProps } from "@/features/goal/lib/sessionEditorTypes"

import { StepRowView } from "./StepRowView"

export function SortableStepRow(props: StepRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.step.id,
    disabled: props.isReadOnly || props.isBusy || !props.canDrag,
  })
  return (
    <StepRowView
      {...props}
      setNodeRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      isDragging={isDragging}
      dragHandle={{ attributes, listeners }}
    />
  )
}
