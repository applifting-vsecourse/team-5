import type { StepRowProps } from "@/features/goal/lib/sessionEditorTypes"

import { SortableStepRow } from "./SortableStepRow"
import { StaticStepRow } from "./StaticStepRow"

export function StepRow(props: StepRowProps) {
  if (props.step.parentId) return <StaticStepRow {...props} />
  return <SortableStepRow {...props} />
}
