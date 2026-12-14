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
import type { DogPlan } from "@/features/dog/api/trainingEditor"
import type { SessionCommands } from "@/features/dog/components/sessionCommands"
import { reorderStepsByIds } from "@/features/dog/lib/stepOrder"

const PAUSE_STEP_VALUES = {
  title: "Pauza",
  instruction: "Nech psa odpočinout a nabídni mu vodu.",
  criterion: "Pes je připravený pokračovat.",
  durationMinutes: 2,
} as const

function reorderSessionInPlan(plan: DogPlan, sessionId: string, ids: string[]): DogPlan {
  return plan.map((discipline) => ({
    ...discipline,
    goals: discipline.goals.map((goal) => ({
      ...goal,
      sessions: goal.sessions.map((session) =>
        session.id === sessionId
          ? { ...session, steps: reorderStepsByIds(session.steps, ids) }
          : session,
      ),
    })),
  }))
}

export function useSessionEditorMutations({
  dogId,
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
  const refresh = async () => {
    if (commands) return
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.plan(dogId) }),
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
  const planKey = dogKeys.plan(dogId)
  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      if (commands) {
        await commands.reorderSteps(session.id, ids)
        return
      }
      await reorderSessionSteps(session.id, ids)
    },
    onMutate: async (ids: string[]) => {
      if (commands) return undefined
      await client.cancelQueries({ queryKey: planKey })
      const previous = client.getQueryData<DogPlan>(planKey)
      client.setQueryData<DogPlan>(planKey, (old) =>
        old ? reorderSessionInPlan(old, session.id, ids) : old,
      )
      return { previous }
    },
    onSuccess: () => {
      onPlanSaved?.()
    },
    onError: (error, _ids, context) => {
      if (!commands && context?.previous !== undefined) {
        client.setQueryData(planKey, context.previous)
      }
      toastApiError(error, "Pořadí se nepodařilo uložit.", {
        queryClient: client,
        refresh: commands ? undefined : [planKey],
      })
    },
    onSettled: () => {
      if (!commands) void refresh()
    },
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
      await refresh()
      setRenaming(false)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Název se nepodařilo uložit.", { queryClient: client }),
  })
  const pause = useMutation({
    mutationFn: async () => {
      if (commands) {
        await commands.addStep(session.id, PAUSE_STEP_VALUES)
        return
      }
      await createSessionStep(session.id, PAUSE_STEP_VALUES)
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
