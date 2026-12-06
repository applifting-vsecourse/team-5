import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"

import { GoalTemplatePage } from "@/features/dog/components/GoalTemplatePage"

export const Route = createFileRoute("/_ProtectedPages/templates/$templateId")({
  component: TemplateRoute,
})

function TemplateRoute() {
  const { templateId } = Route.useParams()
  return (
    <>
      <Seo title="Vzor" />
      <GoalTemplatePage templateId={templateId} />
    </>
  )
}
