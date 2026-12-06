import { useMutation, useQueryClient } from "@tanstack/react-query"
import { HTTPError } from "ky"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"

import {
  createGoalFromTemplate,
  goalTemplateKeys,
  saveGoalTemplate,
} from "@/features/dog/api/goalTemplates"

function conflictClash(error: unknown): { id: string; title: string } | null {
  if (!(error instanceof HTTPError) || error.response.status !== 409) return null
  const data: unknown = error.data
  if (!data || typeof data !== "object") return null
  const id: unknown = Reflect.get(data, "templateId")
  const title: unknown = Reflect.get(data, "title")
  if (typeof id !== "string" || typeof title !== "string") return null
  return { id, title }
}

export function useCreateGoalFromTemplate(dogId: string, onCreated: (goalId: string) => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (templateId: string) => createGoalFromTemplate(dogId, templateId),
    onSuccess: async (goal) => {
      client.setQueryData(dogKeys.goal(goal.id), goal)
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
        client.invalidateQueries({ queryKey: goalTemplateKeys.forDog(dogId) }),
      ])
      toast.success("Cíl je vytvořený ze vzoru")
      onCreated(goal.id)
    },
    onError: (error) => {
      toastApiError(error, "Cíl se ze vzoru nepodařilo vytvořit. Zkuste to prosím znovu.", {
        queryClient: client,
      })
    },
  })
}

export function useSaveGoalTemplate({
  goalId,
  discipline,
  onSaved,
  onConflict,
}: {
  goalId: string
  discipline: string
  onSaved: () => void
  onConflict: (clash: { id: string; title: string }) => void
}) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ title, replaceTemplateId }: { title: string; replaceTemplateId?: string }) =>
      saveGoalTemplate(goalId, {
        title,
        replaceTemplateId,
      }),
    onSuccess: async (_data, variables) => {
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success(variables.replaceTemplateId ? "Vzor je nahrazený" : "Vzor je uložený")
      onSaved()
    },
    onError: (mutationError) => {
      const clash = conflictClash(mutationError)
      if (clash) {
        onConflict(clash)
        void client.invalidateQueries({ queryKey: goalTemplateKeys.forDiscipline(discipline) })
        return
      }
      toastApiError(mutationError, "Vzor se nepodařilo uložit. Zkuste to prosím znovu.", {
        queryClient: client,
      })
    },
  })
}
