import type { GoalTemplateRenderers } from "@/features/goal-templates/components/GoalTemplatePage"
import { GoalSessionList } from "@/features/goal/components/GoalSessionList"

export const TemplateSessionList: GoalTemplateRenderers["SessionListSlot"] = ({
  sessions,
  isReordering,
  isArchiving,
  onOpen,
  onReorder,
  onArchive,
  onAdd,
}) => (
  <GoalSessionList
    sessions={sessions}
    isReadOnly={false}
    isReordering={isReordering}
    isArchiving={isArchiving}
    isScheduleVisible={false}
    archiveDescription="Trénink zůstane ve vzoru jako archiv a při převzetí se nezkopíruje."
    emptyDescription="Každý trénink má vlastní kroky."
    onOpen={onOpen}
    onReorder={onReorder}
    onArchive={onArchive}
    onAdd={onAdd}
  />
)
