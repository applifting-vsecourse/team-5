import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"
import { TemplateGoalForm } from "@/routes/-templates/TemplateGoalForm"
import { TemplateSessionEditor } from "@/routes/-templates/TemplateSessionEditor"
import { TemplateSessionList } from "@/routes/-templates/TemplateSessionList"

import { GoalTemplatePage } from "@/features/goal-templates/components/GoalTemplatePage"

export const Route = createFileRoute("/_ProtectedPages/templates/$templateId")({
  component: TemplateRoute,
})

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
