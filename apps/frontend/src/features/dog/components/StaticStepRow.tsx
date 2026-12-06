import type { StepRowProps } from "@/features/dog/lib/sessionEditorTypes"

import { StepRowView } from "./StepRowView"

export function StaticStepRow(props: StepRowProps) {
  return <StepRowView {...props} />
}
