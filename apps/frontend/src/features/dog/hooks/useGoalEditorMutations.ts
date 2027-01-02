import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import type { DogGoal } from "@/features/dog/api/dogSchemas"
import {
  reorderSessions,
  updateGoalStatus,
  updateSession,
} from "@/features/dog/api/editorMutations"
import { createSession } from "@/features/dog/api/trainingEditor"

export function useGoalEditorMutations({
  dogId,
  goalId,
  title,
  markPlanSaved,
  onCreated,
}: {
  dogId: string
  goalId: string
  title: string
  markPlanSaved: (shouldShowToast: boolean) => void
  onCreated: (id: string) => void
}) {
  const client = useQueryClient()
  const refreshPlan = () => client.invalidateQueries({ queryKey: dogKeys.plan(dogId) })
  const create = useMutation({
    mutationFn: () => createSession(goalId, title.trim()),
    onSuccess: async (session) => {
      await refreshPlan()
      markPlanSaved(true)
      onCreated(session.id)
    },
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo vytvořit. Zkus to znovu.", {
        queryClient: client,
      }),
  })
  const reorder = useMutation({
    mutationFn: (ids: string[]) => reorderSessions(goalId, ids),
    onSuccess: async () => {
      await Promise.all([
        refreshPlan(),
        client.invalidateQueries({ queryKey: weekKeys.weeks() }),
        client.invalidateQueries({ queryKey: weekKeys.ranges() }),
      ])
      markPlanSaved(true)
    },
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })
  const archiveSession = useMutation({
    mutationFn: (sessionId: string) => updateSession(sessionId, { isArchived: true }),
    onSuccess: async () => {
      await Promise.all([
        refreshPlan(),
        client.invalidateQueries({ queryKey: dogKeys.goalTrainings(goalId) }),
        client.invalidateQueries({ queryKey: dogKeys.plannedTrainings(dogId) }),
        client.invalidateQueries({ queryKey: weekKeys.weeks() }),
        client.invalidateQueries({ queryKey: weekKeys.ranges() }),
      ])
      markPlanSaved(false)
      toast.success("Trénink byl odstraněn z cíle")
    },
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo odstranit.", { queryClient: client }),
  })
  const status = useMutation({
    mutationFn: (value: DogGoal["status"]) => updateGoalStatus(goalId, value),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.goal(goalId) }),
        client.invalidateQueries({ queryKey: dogKeys.goals(dogId) }),
        refreshPlan(),
        client.invalidateQueries({ queryKey: dogKeys.plannedTrainings(dogId) }),
        client.invalidateQueries({ queryKey: weekKeys.all }),
      ])
      markPlanSaved(true)
    },
    onError: (error) =>
      toastApiError(error, "Stav cíle se nepodařilo změnit.", { queryClient: client }),
  })

  return { create, reorder, archiveSession, status }
}
