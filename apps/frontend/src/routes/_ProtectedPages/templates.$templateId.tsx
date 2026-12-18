import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"
import type { DogGoal } from "@/lib/goalSchemas"

import type { Dog } from "@/features/dog/api/dogSchemas"
import { GoalForm } from "@/features/dog/components/GoalForm"
import { GoalSessionList } from "@/features/dog/components/GoalSessionList"
import { SessionEditor } from "@/features/dog/components/SessionEditor"
import {
  GoalTemplatePage,
  type GoalTemplateRenderers,
} from "@/features/goal-templates/components/GoalTemplatePage"

export const Route = createFileRoute("/_ProtectedPages/templates/$templateId")({
  component: TemplateRoute,
})

const TemplateSessionEditor: GoalTemplateRenderers["SessionEditorSlot"] = ({
  template,
  session,
  sessions,
  commands,
  onBack,
  onDirtyChange,
}) => {
  const dog: Dog = {
    id: `template-${template.id}`,
    name: "Vzor",
    color: 1,
    ownerId: "template",
    isArchived: false,
    disciplines: [template.discipline],
    createdAt: template.updatedAt,
    updatedAt: template.updatedAt,
  }
  const goal: DogGoal = {
    id: template.id,
    dogId: dog.id,
    createdBy: { id: null, name: "Vzor" },
    title: template.title,
    discipline: template.discipline,
    principle: template.content.principle,
    criterion: template.content.criterion,
    deadline: null,
    status: "ACTIVE",
    order: 0,
    createdAt: template.updatedAt,
    updatedAt: template.updatedAt,
  }
  return (
    <SessionEditor
      session={session}
      sessions={sessions}
      dog={dog}
      goal={goal}
      isReadOnly={session.isArchived}
      canSchedule={false}
      commands={commands}
      onBack={onBack}
      onDirtyChange={onDirtyChange}
    />
  )
}

const TemplateSessionList: GoalTemplateRenderers["SessionListSlot"] = ({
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

const TemplateGoalForm: GoalTemplateRenderers["GoalFormSlot"] = ({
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

function TemplateRoute() {
  const { templateId } = Route.useParams()
  return (
    <>
      <Seo title="Vzor" />
      <GoalTemplatePage
        templateId={templateId}
        SessionEditorSlot={TemplateSessionEditor}
        SessionListSlot={TemplateSessionList}
        GoalFormSlot={TemplateGoalForm}
      />
    </>
  )
}
