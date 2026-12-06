import { useMutation, useQueryClient } from "@tanstack/react-query"

import { authKeys } from "@/lib/auth-keys"

import { authClient } from "@/features/auth/lib/auth-client"

/** Stores on the user that the guide was finished or skipped, so it never opens on its own again. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const { error } = await authClient.updateUser({ onboardingCompleted: true })
      if (error) throw new Error(error.message ?? "Failed to complete onboarding")
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.session() }),
  })
}
