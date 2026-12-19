import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"
import { canUseGoalTemplates } from "@/lib/roles"

import { useSession } from "@/features/auth/hooks/useSession"
import { dogGoalTemplatesQueryOptions } from "@/features/goal-templates/api/goalTemplates"
import { useCreateGoalFromTemplate } from "@/features/goal-templates/hooks/useGoalTemplates"
import { NewGoalPage } from "@/features/goal/components/GoalEditorPage"

export const Route = createFileRoute("/_ProtectedPages/dogs/$dogId/goals/new")({
  component: NewGoalRoute,
})

function NewGoalRoute() {
  const { dogId } = Route.useParams()
  const { user } = useSession()
  const canUseTemplates = canUseGoalTemplates(user)
  const templatesQuery = useQuery({
    ...dogGoalTemplatesQueryOptions(dogId),
    enabled: canUseTemplates,
  })
  const applyTemplate = useCreateGoalFromTemplate(dogId)

  return (
    <>
      <Seo title="Nový cíl" />
      <NewGoalPage
        dogId={dogId}
        currentUserId={user?.id}
        templates={canUseTemplates ? templatesQuery.data : undefined}
        onApplyTemplate={
          canUseTemplates
            ? (templateId, onSuccess) =>
                applyTemplate.mutate(templateId, { onSuccess: (goal) => onSuccess(goal.id) })
            : undefined
        }
        isApplyingTemplate={applyTemplate.isPending}
      />
    </>
  )
}
