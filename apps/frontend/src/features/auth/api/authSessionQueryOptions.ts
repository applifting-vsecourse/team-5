import { queryOptions } from "@tanstack/react-query"

import { authKeys } from "@/lib/auth-keys"

import { authClient } from "@/features/auth/lib/auth-client"
import { clearPrivateQueries } from "@/features/auth/lib/clear-private-queries"

export type SessionUser = {
  id: string
  email: string
  name: string
  username: string
  role?: string
  trainingRemindersEnabled?: boolean
  emailNotificationsEnabled?: boolean
  onboardingCompleted?: boolean
  onboardingChecklistHidden?: boolean
}

export type Session = {
  user: SessionUser
} | null

export const authSessionQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.session(),
    queryFn: async ({ client, signal }): Promise<Session> => {
      const previous = client.getQueryData<Session>(authKeys.session())
      const { data, error } = await authClient.getSession({ fetchOptions: { signal } })
      signal.throwIfAborted()
      if (error) throw new Error(error.message ?? "Failed to load session")
      if (!data?.user || previous?.user.id !== data.user.id) {
        await clearPrivateQueries(client)
      }
      if (!data?.user) return null

      const user = data.user as typeof data.user & {
        username?: string | null
        role?: string | null
        trainingRemindersEnabled?: boolean | null
        emailNotificationsEnabled?: boolean | null
        onboardingCompleted?: boolean | null
        onboardingChecklistHidden?: boolean | null
      }

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          username: user.username ?? "",
          role: user.role ?? undefined,
          trainingRemindersEnabled: user.trainingRemindersEnabled ?? true,
          emailNotificationsEnabled: user.emailNotificationsEnabled ?? true,
          // Only an explicit false opens the guide or shows its checklist; a missing field never does.
          onboardingCompleted: user.onboardingCompleted !== false,
          onboardingChecklistHidden: user.onboardingChecklistHidden !== false,
        },
      }
    },
    staleTime: 30_000,
  })
