import type { Dog } from "@/lib/dogSchemas"
import type { DogGoal, PlanBlock, SessionCommands, TrainingSession } from "@/lib/goalSchemas"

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
