import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { QueryState } from "@/components/QueryState"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"
import { useUnsavedChangesBlocker } from "@/hooks/useUnsavedChangesBlocker"
import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"

import { dogDetailQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import {
  createGoalFromTemplate,
  dogGoalTemplatesQueryOptions,
  goalTemplateKeys,
} from "@/features/dog/api/goalTemplates"
import { EditorSheet } from "@/features/dog/components/EditorSheet"
import { GoalForm } from "@/features/dog/components/GoalForm"
import { useAddDogDiscipline } from "@/features/dog/hooks/useAddDogDiscipline"
import { useCreateGoal } from "@/features/dog/hooks/useCreateGoal"

import { GoalShell } from "./GoalShell"

export function NewGoalPage({
  dogId,
  currentUserId,
  isTrainer = false,
}: {
  dogId: string
  currentUserId?: string | null
  isTrainer?: boolean
}) {
  const client = useQueryClient()
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const templatesQuery = useQuery({
    ...dogGoalTemplatesQueryOptions(dogId),
    enabled: isTrainer,
  })
  const create = useCreateGoal(dogId)
  const navigate = useNavigate()
  const [isFormDirty, setFormDirty] = useState(false)
  const openGoal = (goalId: string) => {
    blocker.allowNextNavigation()
    setFormDirty(false)
    void navigate({
      to: "/dogs/$dogId/goals/$goalId",
      params: { dogId, goalId },
      replace: true,
    })
  }
  const applyTemplate = useMutation({
    mutationFn: (templateId: string) => createGoalFromTemplate(dogId, templateId),
    onSuccess: async (goal) => {
      client.setQueryData(dogKeys.goal(goal.id), goal)
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
        client.invalidateQueries({ queryKey: goalTemplateKeys.forDog(dogId) }),
      ])
      toast.success("Cíl je vytvořený ze vzoru")
      openGoal(goal.id)
    },
    onError: (error) => {
      toastApiError(error, "Cíl se ze vzoru nepodařilo vytvořit. Zkuste to prosím znovu.", {
        queryClient: client,
      })
    },
  })
  const hasUnsavedChanges = isFormDirty && !create.isPending && !applyTemplate.isPending
  const blocker = useUnsavedChangesBlocker(hasUnsavedChanges)
  const isOwner = Boolean(currentUserId && dogQuery.data?.ownerId === currentUserId)
  const { mutateAsync: addDiscipline } = useAddDogDiscipline(dogId)
  return (
    <GoalShell
      dogId={dogId}
      title="Cíle psa"
      subtitle={dogQuery.data?.name}
    >
      <QueryState
        isLoading={dogQuery.isLoading}
        error={dogQuery.error}
        onRetry={() => void dogQuery.refetch()}
        empty={null}
      >
        <EditorSheet
          isOpen={Boolean(dogQuery.data)}
          isDirty={hasUnsavedChanges}
          onOpenChange={(isOpen) => {
            if (!isOpen && !create.isPending && !applyTemplate.isPending) {
              blocker.allowNextNavigation()
              setFormDirty(false)
              void navigate({ to: "/dogs/$dogId/goals", params: { dogId } })
            }
          }}
          title="Nový cíl"
          description={dogQuery.data?.name ?? ""}
        >
          <GoalForm
            disciplines={dogQuery.data?.disciplines ?? []}
            isPending={create.isPending}
            isDisciplineFirst
            templates={isTrainer ? templatesQuery.data : undefined}
            onApplyTemplate={
              isTrainer ? (templateId) => applyTemplate.mutate(templateId) : undefined
            }
            isApplyingTemplate={applyTemplate.isPending}
            onDirtyChange={setFormDirty}
            submitLabel="Vytvořit cíl"
            onAddDiscipline={isOwner ? addDiscipline : undefined}
            onSubmit={async (values) => {
              const goal = await new Promise<{ id: string }>((resolve, reject) => {
                create.mutate(values, { onSuccess: resolve, onError: reject })
              })
              openGoal(goal.id)
            }}
          />
        </EditorSheet>
      </QueryState>
      <UnsavedChangesDialog
        isOpen={blocker.isBlocked}
        onCancel={blocker.reset}
        onDiscard={blocker.proceed}
      />
    </GoalShell>
  )
}
