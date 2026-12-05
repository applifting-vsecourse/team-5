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

export function useSessionEditorMutations({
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
}: {
  session: { id: string }
  step: PlanBlock | "new" | null
  parentForNew: string | null
  title: string
  setStepDirty: (isDirty: boolean) => void
  setStep: (step: PlanBlock | "new" | null) => void
  setParentForNew: (id: string | null) => void
  setDeleting: (step: PlanBlock | null) => void
  setRenaming: (isOpen: boolean) => void
  onPlanSaved?: () => void
}) {
  const client = useQueryClient()
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.all }),
      client.invalidateQueries({ queryKey: weekKeys.all }),
    ])
  }
  const save = useMutation({
    mutationFn: async (values: ExerciseFormValues) => {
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
    mutationFn: (ids: string[]) => reorderSessionSteps(session.id, ids),
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => deletePlanBlock(id),
    onSuccess: async () => {
      await refresh()
      setDeleting(null)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Krok se nepodařilo odebrat.", { queryClient: client }),
  })
  const rename = useMutation({
    mutationFn: () => updateSession(session.id, { title: title.trim() }),
    onSuccess: async () => {
      await refresh()
      setRenaming(false)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Název se nepodařilo uložit.", { queryClient: client }),
  })
  const pause = useMutation({
    mutationFn: () =>
      createSessionStep(session.id, {
        title: "Pauza",
        instruction: "Nech psa odpočinout a nabídni mu vodu.",
        criterion: "Pes je připravený pokračovat.",
        durationMinutes: 2,
      }),
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pauzu se nepodařilo přidat.", { queryClient: client }),
  })

  return { save, reorder, remove, rename, pause, refresh }
}
