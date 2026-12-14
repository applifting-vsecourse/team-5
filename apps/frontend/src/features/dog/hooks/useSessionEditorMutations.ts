import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import type { ExerciseFormValues, PlanBlock } from "@/features/dog/api/dogSchemas"
import {
  createSessionStep,
  reorderSessionSteps,
  updateSession,
} from "@/features/dog/api/editorMutations"
import { deletePlanBlock, updatePlanBlock } from "@/features/dog/api/savePlanBlock"
import type { SessionCommands } from "@/features/dog/components/sessionCommands"

export function useSessionEditorMutations({
  dogId,
  goalId,
  session,
  step,
  parentForNew,
  title,
  setStepDirty,
  setStep,
  setParentForNew,
  setDeleting,
  setRenaming,
  onPlanSaved,
  commands,
}: {
  dogId: string
  goalId: string
  session: {
    id: string
    scheduledTrainings?: { status: "PLANNED" | "COMPLETED" | "SKIPPED" }[]
  }
  step: PlanBlock | "new" | null
  parentForNew: string | null
  title: string
  setStepDirty: (isDirty: boolean) => void
  setStep: (step: PlanBlock | "new" | null) => void
  setParentForNew: (id: string | null) => void
  setDeleting: (step: PlanBlock | null) => void
  setRenaming: (isOpen: boolean) => void
  onPlanSaved?: () => void
  commands?: SessionCommands
}) {
  const client = useQueryClient()
  const hasPlannedTrainings = Boolean(
    session.scheduledTrainings?.some((training) => training.status === "PLANNED"),
  )
  const refresh = async (shouldIncludeGoalBlocks = true) => {
    if (commands) return
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.plan(dogId) }),
      ...(shouldIncludeGoalBlocks
        ? [client.invalidateQueries({ queryKey: dogKeys.goalBlocks(goalId) })]
        : []),
      ...(hasPlannedTrainings
        ? [
            client.invalidateQueries({ queryKey: weekKeys.weeks() }),
            client.invalidateQueries({ queryKey: weekKeys.ranges() }),
          ]
        : []),
    ])
  }
  const save = useMutation({
    mutationFn: async (values: ExerciseFormValues) => {
      if (commands) {
        await commands.saveStep({
          sessionId: session.id,
          stepId: step && step !== "new" ? step.id : null,
          parentId: parentForNew,
          values,
        })
        return
      }
      if (step && step !== "new") await updatePlanBlock(step.id, values)
      else {
        await createSessionStep(session.id, {
          ...values,
          ...(parentForNew ? { parentId: parentForNew } : {}),
        })
      }
    },
    onSuccess: async () => {
      await refresh()
      setStepDirty(false)
      setStep(null)
      setParentForNew(null)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Krok se nepodařilo uložit. Změny zůstaly ve formuláři.", {
        queryClient: client,
      }),
  })
  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      if (commands) {
        await commands.reorderSteps(session.id, ids)
        return
      }
      await reorderSessionSteps(session.id, ids)
    },
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => (commands ? commands.deleteStep(id) : deletePlanBlock(id)),
    onSuccess: async (_data, deletedId) => {
      await refresh()
      setDeleting(null)
      if (step && step !== "new" && step.id === deletedId) {
        setStepDirty(false)
        setStep(null)
      }
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Krok se nepodařilo odebrat.", { queryClient: client }),
  })
  const rename = useMutation({
    mutationFn: async () => {
      if (commands) {
        await commands.renameSession(session.id, title.trim())
        return
      }
      await updateSession(session.id, { title: title.trim() })
    },
    onSuccess: async () => {
      await refresh(false)
      setRenaming(false)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Název se nepodařilo uložit.", { queryClient: client }),
  })
  const pause = useMutation({
    mutationFn: async () => {
      const values = {
        title: "Pauza",
        instruction: "Nech psa odpočinout a nabídni mu vodu.",
        criterion: "Pes je připravený pokračovat.",
        durationMinutes: 2,
      }
      if (commands) {
        await commands.addStep(session.id, values)
        return
      }
      await createSessionStep(session.id, values)
    },
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pauzu se nepodařilo přidat.", { queryClient: client }),
  })

  return { save, reorder, remove, rename, pause, refresh }
}
