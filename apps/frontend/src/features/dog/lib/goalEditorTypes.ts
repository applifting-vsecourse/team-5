export type EditGoalPageProps = {
  dogId: string
  goalId: string
  returnToActivityId?: string
  currentUserId?: string | null
  isTrainer?: boolean
  isNewTrainingRequested?: boolean
  onNewTrainingRequestHandled?: () => void
  selectedSessionId?: string
  onSessionChange?: (id: string | undefined) => void
  isScheduleRequested?: boolean
  onScheduleRequestHandled?: () => void
}
