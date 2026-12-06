import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { QueryState } from "@/components/QueryState"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"
import { useUnsavedChangesBlocker } from "@/hooks/useUnsavedChangesBlocker"

import { dogDetailQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import { EditorSheet } from "@/features/dog/components/EditorSheet"
import { GoalForm } from "@/features/dog/components/GoalForm"
import { useAddDogDiscipline } from "@/features/dog/hooks/useAddDogDiscipline"
import { useCreateGoal } from "@/features/dog/hooks/useCreateGoal"

import { GoalShell } from "./GoalShell"

export function NewGoalPage({
  dogId,
  currentUserId,
}: {
  dogId: string
  currentUserId?: string | null
}) {
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const create = useCreateGoal(dogId)
  const navigate = useNavigate()
  const [isFormDirty, setFormDirty] = useState(false)
  const hasUnsavedChanges = isFormDirty && !create.isPending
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
            if (!isOpen && !create.isPending) {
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
            onDirtyChange={setFormDirty}
            submitLabel="Vytvořit cíl"
            onAddDiscipline={isOwner ? addDiscipline : undefined}
            onSubmit={async (values) => {
              const goal = await new Promise<{ id: string }>((resolve, reject) => {
                create.mutate(values, { onSuccess: resolve, onError: reject })
              })
              blocker.allowNextNavigation()
              setFormDirty(false)
              void navigate({
                to: "/dogs/$dogId/goals/$goalId",
                params: { dogId, goalId: goal.id },
                replace: true,
              })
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
