import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { useUnsavedChangesBlocker } from "@/hooks/useUnsavedChangesBlocker"
import { dogKeys } from "@/lib/dogKeys"

import type { GoalFormValues } from "@/features/dog/api/dogSchemas"
import { dogDetailQueryOptions, goalQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import { dogPlanQueryOptions } from "@/features/dog/api/trainingEditor"
import { useAddDogDiscipline } from "@/features/dog/hooks/useAddDogDiscipline"
import { useGoalEditorMutations } from "@/features/dog/hooks/useGoalEditorMutations"
import { usePlanSavedFeedback } from "@/features/dog/hooks/usePlanSavedFeedback"
import { useUpdateGoal } from "@/features/dog/hooks/useUpdateGoal"
import type { EditGoalPageProps } from "@/features/dog/lib/goalEditorTypes"

export function useGoalEditor({
  dogId,
  goalId,
  returnToActivityId,
  currentUserId,
  isTrainer = false,
  isNewTrainingRequested,
  onNewTrainingRequestHandled,
  selectedSessionId,
  onSessionChange,
  isScheduleRequested,
  onScheduleRequestHandled,
}: EditGoalPageProps) {
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const goalQuery = useQuery(goalQueryOptions(goalId))
  const planQuery = useQuery(dogPlanQueryOptions(dogId))
  const client = useQueryClient()
  const navigate = useNavigate()
  const isOwner = Boolean(currentUserId && dogQuery.data?.ownerId === currentUserId)
  const { mutateAsync: addDiscipline } = useAddDogDiscipline(dogId)
  const [isEditing, setEditing] = useState(false)
  const [isGoalFormDirty, setGoalFormDirty] = useState(false)
  const [isSessionDirty, setSessionDirty] = useState(false)
  const [isNewTrainingOpen, setNewTraining] = useState(false)
  const { hasSavedChanges, returnToRecord, markPlanSaved } = usePlanSavedFeedback(
    dogId,
    returnToActivityId,
  )
  const [title, setTitle] = useState("")
  const [titleError, setTitleError] = useState("")
  const [localSessionId, setLocalSessionId] = useState<string | null>(null)
  // URL-driven mode must not fall back to local state — otherwise "Zpět na cíl"
  // clears `?session=` while the editor stays open on a stale local id.
  const sessionId = onSessionChange ? selectedSessionId : (selectedSessionId ?? localSessionId)
  const setSessionId = (id: string | null) => {
    if (onSessionChange) onSessionChange(id ?? undefined)
    else setLocalSessionId(id)
  }
  const updateGoal = useUpdateGoal(dogId, goalId)
  const goal = goalQuery.data?.dogId === dogId ? goalQuery.data : undefined
  const membership = planQuery.data?.find((d) => d.goals.some((g) => g.id === goalId))
  const sessions = membership?.goals.find((g) => g.id === goalId)?.sessions ?? []
  const selected = sessions.find((s) => s.id === sessionId)
  // Mirrors the backend rule (#351): only an ACTIVE goal can be edited or scheduled.
  const isGoalClosed = goal !== undefined && goal.status !== "ACTIVE"
  const isReadOnly = isGoalClosed || membership?.isArchived === true
  const refresh = () => client.invalidateQueries({ queryKey: dogKeys.plan(dogId) })
  const { create, reorder, archiveSession, status } = useGoalEditorMutations({
    dogId,
    goalId,
    title,
    markPlanSaved,
    onCreated: (id) => {
      blocker.allowNextNavigation()
      setNewTraining(false)
      onNewTrainingRequestHandled?.()
      setTitle("")
      setSessionId(id)
    },
  })
  const isNewTrainingSheetOpen = isNewTrainingOpen || isNewTrainingRequested === true
  const isNewTrainingDirty = isNewTrainingSheetOpen && title.trim().length > 0 && !create.isPending
  const hasUnsavedChanges =
    (isEditing && isGoalFormDirty && !updateGoal.isPending) ||
    isNewTrainingDirty ||
    (Boolean(selected) && isSessionDirty)
  const blocker = useUnsavedChangesBlocker(hasUnsavedChanges)
  const schedulableSession = sessions.find((session) => !session.isArchived)
  // A failed update rejects into GoalForm, which keeps the values and marks
  // the fields the server refused.
  const save = async (values: GoalFormValues, shouldSchedule = false) => {
    await updateGoal.mutateAsync(values)
    try {
      await refresh()
      markPlanSaved(false)
      blocker.allowNextNavigation()
      setGoalFormDirty(false)
      setEditing(false)
      if (shouldSchedule && schedulableSession) {
        await navigate({
          to: "/dogs/$dogId/goals/$goalId",
          params: { dogId, goalId },
          search: {
            session: schedulableSession.id,
            naplanovat: true,
            ...(returnToActivityId ? { zaznam: returnToActivityId } : {}),
          },
          replace: true,
        })
      }
    } catch {
      /* The goal is saved; a failed refresh or navigation is not worth a toast. */
    }
  }
  const failure =
    dogQuery.error ??
    goalQuery.error ??
    planQuery.error ??
    (selectedSessionId && planQuery.isSuccess && !selected
      ? new Error("Tento trénink neexistuje nebo nepatří k tomuto cíli.")
      : !goalQuery.isLoading && !goal
        ? new Error("Tento cíl neexistuje nebo k němu nemáš přístup.")
        : null)

  const moveSession = (index: number, direction: number) => {
    const ids = sessions.map((session) => session.id)
    const target = ids[index + direction]
    const source = ids[index]
    if (!target || !source) return
    ids[index] = target
    ids[index + direction] = source
    reorder.mutate(ids)
  }
  return {
    moveSession,
    dogId,
    returnToActivityId,
    onNewTrainingRequestHandled,
    isScheduleRequested,
    onScheduleRequestHandled,
    dogQuery,
    goalQuery,
    planQuery,
    isOwner,
    isTrainer,
    addDiscipline,
    isEditing,
    setEditing,
    isGoalFormDirty,
    setGoalFormDirty,
    setSessionDirty,
    setNewTraining,
    hasSavedChanges,
    title,
    setTitle,
    titleError,
    setTitleError,
    setSessionId,
    updateGoal,
    goal,
    sessions,
    selected,
    isReadOnly,
    returnToRecord,
    markPlanSaved,
    create,
    reorder,
    archiveSession,
    status,
    isNewTrainingSheetOpen,
    isNewTrainingDirty,
    blocker,
    isGoalClosed,
    schedulableSession,
    save,
    failure,
  }
}
