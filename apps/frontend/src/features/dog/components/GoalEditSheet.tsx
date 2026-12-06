import { EditorSheet } from "@/features/dog/components/EditorSheet"
import { GoalForm } from "@/features/dog/components/GoalForm"
import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"

export function GoalEditSheet({ editor }: { editor: ReturnType<typeof useGoalEditor> }) {
  const {
    dogQuery,
    isOwner,
    addDiscipline,
    isEditing,
    setEditing,
    isGoalFormDirty,
    setGoalFormDirty,
    updateGoal,
    goal,
    schedulableSession,
    save,
  } = editor
  if (!goal) return null
  return (
    <>
      <EditorSheet
        isOpen={isEditing}
        isDirty={isGoalFormDirty && !updateGoal.isPending}
        onOpenChange={(isOpen) => {
          if (!updateGoal.isPending) {
            if (!isOpen) setGoalFormDirty(false)
            setEditing(isOpen)
          }
        }}
        title="Upravit cíl"
        description={`${dogQuery.data?.name} · ${goal.discipline ?? "Obecné"}`}
      >
        <GoalForm
          key={goal.updatedAt.toISOString()}
          disciplines={dogQuery.data?.disciplines ?? []}
          onAddDiscipline={isOwner ? addDiscipline : undefined}
          onDirtyChange={setGoalFormDirty}
          defaultValues={{
            title: goal.title,
            discipline: goal.discipline ?? "",
            principle: goal.principle ?? "",
            criterion: goal.criterion ?? "",
            deadline: goal.deadline ?? "",
          }}
          isPending={updateGoal.isPending}
          onSubmit={(values) => save(values)}
          onSubmitAndSchedule={schedulableSession ? (values) => save(values, true) : undefined}
          submitLabel="Uložit změny"
        />
      </EditorSheet>
    </>
  )
}
