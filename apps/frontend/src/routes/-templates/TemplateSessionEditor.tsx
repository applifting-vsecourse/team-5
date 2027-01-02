import type { DogGoal } from "@/lib/goalSchemas"

import type { Dog } from "@/features/dog/api/dogSchemas"
import { SessionEditor } from "@/features/dog/components/SessionEditor"
import type { GoalTemplateRenderers } from "@/features/goal-templates/components/GoalTemplatePage"

// The dog editor runs on a template with a stand-in dog and goal: the
// template has neither, and scheduling makes no sense there.
export const TemplateSessionEditor: GoalTemplateRenderers["SessionEditorSlot"] = ({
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
