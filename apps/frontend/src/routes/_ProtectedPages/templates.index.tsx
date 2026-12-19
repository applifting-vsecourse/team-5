import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"

import { GoalTemplateLibrary } from "@/features/goal-templates/components/GoalTemplateLibrary"

export const Route = createFileRoute("/_ProtectedPages/templates/")({
  component: TemplatesIndex,
})

function TemplatesIndex() {
  return (
    <>
      <Seo title="Vzory" />
      <GoalTemplateLibrary />
    </>
  )
}
