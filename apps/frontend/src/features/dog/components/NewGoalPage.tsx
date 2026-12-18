import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { EditorSheet } from "@/components/EditorSheet"
import { QueryState } from "@/components/QueryState"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"
import { useUnsavedChangesBlocker } from "@/hooks/useUnsavedChangesBlocker"
import type { GoalTemplateSummary } from "@/lib/goalSchemas"

import { dogDetailQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import { GoalForm } from "@/features/dog/components/GoalForm"
import { useAddDogDiscipline } from "@/features/dog/hooks/useAddDogDiscipline"
import { useCreateGoal } from "@/features/dog/hooks/useCreateGoal"

import { GoalShell } from "./GoalShell"

export function NewGoalPage({
  dogId,
  currentUserId,
  templates,
  onApplyTemplate,
  isApplyingTemplate = false,
}: {
  dogId: string
  currentUserId?: string | null
  templates?: GoalTemplateSummary[]
  onApplyTemplate?: (templateId: string, onSuccess: (goalId: string) => void) => void
  isApplyingTemplate?: boolean
}) {
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const create = useCreateGoal(dogId)
  const navigate = useNavigate()
  const [isFormDirty, setFormDirty] = useState(false)
  const hasUnsavedChanges = isFormDirty && !create.isPending && !isApplyingTemplate
  const blocker = useUnsavedChangesBlocker(hasUnsavedChanges)
  const openGoal = (goalId: string) => {
    blocker.allowNextNavigation()
    setFormDirty(false)
    void navigate({
      to: "/dogs/$dogId/goals/$goalId",
      params: { dogId, goalId },
      replace: true,
    })
  }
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
            if (!isOpen && !create.isPending && !isApplyingTemplate) {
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
            templates={templates}
            onApplyTemplate={
              onApplyTemplate
                ? (templateId) => onApplyTemplate(templateId, (goalId) => openGoal(goalId))
                : undefined
            }
            isApplyingTemplate={isApplyingTemplate}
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
