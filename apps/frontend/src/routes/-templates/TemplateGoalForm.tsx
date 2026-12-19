import { GoalForm } from "@/features/goal/components/GoalForm"
import type { GoalTemplateRenderers } from "@/features/goal-templates/components/GoalTemplatePage"

export const TemplateGoalForm: GoalTemplateRenderers["GoalFormSlot"] = ({
  disciplines,
  onAddDiscipline,
  onDirtyChange,
  defaultValues,
  isPending,
  onSubmit,
}) => (
  <GoalForm
    disciplines={disciplines}
    onAddDiscipline={onAddDiscipline}
    onDirtyChange={onDirtyChange}
    isDeadlineVisible={false}
    isDisciplineRequired
    defaultValues={defaultValues}
    isPending={isPending}
    onSubmit={onSubmit}
    submitLabel="Uložit změny"
  />
)
