import type { MutableRefObject } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { isTemplatableDiscipline, type GoalFormValues } from "@/lib/goalSchemas"

import {
  deleteGoalTemplate,
  type GoalTemplateContent,
  type GoalTemplateDetail,
} from "@/features/goal-templates/api/goalTemplates"
import {
  addTemplateTraining,
  archiveTemplateTraining,
  reorderTemplateTrainings,
} from "@/features/goal-templates/lib/templatePlan"

export function useGoalTemplateMutations({
  templateId,
  contentRef,
  persist,
  onMetaSaved,
  onTrainingCreated,
  onDeleted,
}: {
  templateId: string
  contentRef: MutableRefObject<GoalTemplateContent>
  persist: (
    content: GoalTemplateContent,
    meta?: { title: string; discipline: string },
  ) => Promise<GoalTemplateDetail>
  onMetaSaved: () => void
  onTrainingCreated: (id: string) => void
  onDeleted: () => void
}) {
  const client = useQueryClient()

  const saveMeta = useMutation({
    mutationFn: (values: GoalFormValues) => {
      if (!isTemplatableDiscipline(values.discipline)) {
        throw new Error("Nastav disciplínu jinou než Obecné.")
      }
      const principle = values.principle.trim()
      const criterion = values.criterion?.trim() ?? ""
      return persist(
        {
          ...contentRef.current,
          principle: principle.length > 0 ? principle : null,
          criterion: criterion.length > 0 ? criterion : null,
        },
        { title: values.title.trim(), discipline: values.discipline.trim() },
      )
    },
    onSuccess: () => {
      onMetaSaved()
      toast.success("Změny jsou uložené")
    },
    onError: (error) => {
      if (error instanceof Error && error.message.startsWith("Nastav")) {
        toast.error(error.message)
        return
      }
      toastApiError(error, "Vzor se nepodařilo uložit. Zkontroluj název a disciplínu.", {
        queryClient: client,
        messages: {
          409: "Vzor s tímhle názvem už v téhle disciplíně existuje.",
        },
      })
    },
  })

  const createTraining = useMutation({
    mutationFn: (title: string) => {
      const next = addTemplateTraining(contentRef.current, title.trim())
      return persist(next.content).then(() => next.id)
    },
    onSuccess: (id) => {
      onTrainingCreated(id)
    },
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo vytvořit. Zkus to znovu.", {
        queryClient: client,
      }),
  })

  const archiveTraining = useMutation({
    mutationFn: (id: string) => persist(archiveTemplateTraining(contentRef.current, id)),
    onSuccess: () => toast.success("Trénink byl odstraněn ze vzoru"),
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo odstranit.", { queryClient: client }),
  })

  const reorderTrainings = useMutation({
    mutationFn: (ids: string[]) => persist(reorderTemplateTrainings(contentRef.current, ids)),
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })

  const remove = useMutation({
    mutationFn: () => deleteGoalTemplate(templateId),
    onSuccess: async () => {
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success("Vzor je smazaný")
      onDeleted()
    },
    onError: (error) => toastApiError(error, "Vzor se nepodařilo smazat.", { queryClient: client }),
  })

  return { saveMeta, createTraining, archiveTraining, reorderTrainings, remove }
}
