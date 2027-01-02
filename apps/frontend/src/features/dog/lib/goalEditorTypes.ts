import type { ReactNode } from "react"

import type { DogGoal } from "@/lib/goalSchemas"

export type EditGoalPageProps = {
  dogId: string
  goalId: string
  returnToActivityId?: string
  currentUserId?: string | null
  renderSaveTemplate?: (goal: DogGoal) => ReactNode
  isNewTrainingRequested?: boolean
  onNewTrainingRequestHandled?: () => void
  selectedSessionId?: string
  onSessionChange?: (id: string | undefined) => void
  isScheduleRequested?: boolean
  onScheduleRequestHandled?: () => void
}
