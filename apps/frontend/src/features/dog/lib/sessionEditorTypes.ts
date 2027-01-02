import { type Dog, type DogGoal, type PlanBlock } from "@/features/dog/api/dogSchemas"
import { type TrainingSession } from "@/features/dog/api/trainingEditor"
import type { SessionCommands } from "@/features/dog/components/sessionCommands"

export type StepRowProps = {
  step: PlanBlock
  index: number
  isReadOnly: boolean
  isBusy: boolean
  canDrag: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEdit: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onAddSubStep?: () => void
  onDelete: () => void
}

export type SessionEditorProps = {
  session: TrainingSession
  sessions: TrainingSession[]
  dog: Dog
  goal: DogGoal
  isReadOnly: boolean
  canSchedule?: boolean
  viewerRole?: "owner" | "trainer"
  onBack: () => void
  isScheduleRequested?: boolean
  onScheduleRequestHandled?: () => void
  hasSavedPlanChanges?: boolean
  onPlanSaved?: () => void
  onReturnToRecord?: () => void
  onDirtyChange?: (isDirty: boolean) => void
  commands?: SessionCommands
}
