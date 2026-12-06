import { useMutation, useQueryClient } from "@tanstack/react-query"

import { authKeys } from "@/lib/auth-keys"

import type { Session } from "@/features/auth/api/authSessionQueryOptions"
import { authClient } from "@/features/auth/lib/auth-client"

/** Hides the "Začínáme" checklist for good: at once on screen, then in the database. */
export function useHideOnboardingChecklist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const { error } = await authClient.updateUser({ onboardingChecklistHidden: true })
      if (error) throw new Error(error.message ?? "Failed to hide the onboarding checklist")
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: authKeys.session() })
      const previous = queryClient.getQueryData<Session>(authKeys.session())
      queryClient.setQueryData<Session>(authKeys.session(), (current) =>
        current ? { user: { ...current.user, onboardingChecklistHidden: true } } : current,
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(authKeys.session(), context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: authKeys.session() }),
  })
}
