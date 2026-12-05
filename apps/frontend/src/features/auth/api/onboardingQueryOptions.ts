import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

export const onboardingStepIdSchema = z.enum([
  "dog",
  "trainer",
  "goal",
  "plannedTraining",
  "completedTraining",
  "invitation",
  "client",
  "clientGoal",
  "clientTraining",
])

export const onboardingSchema = z.object({
  steps: z.array(z.object({ id: onboardingStepIdSchema, isDone: z.boolean() })),
})

export type OnboardingStepId = z.infer<typeof onboardingStepIdSchema>
export type OnboardingProgress = z.infer<typeof onboardingSchema>

export const onboardingKeys = {
  all: () => ["onboarding"] as const,
}

/** What the user has really done so far, for the guide and the "Začínáme" checklist (#239). */
export const onboardingQueryOptions = () =>
  queryOptions({
    queryKey: onboardingKeys.all(),
    queryFn: async () => onboardingSchema.parse(await api.get("onboarding").json()),
    staleTime: 0,
  })

export function isStepDone(progress: OnboardingProgress | undefined, id: OnboardingStepId) {
  return Boolean(progress?.steps.find((step) => step.id === id)?.isDone)
}
