import { inferAdditionalFields, usernameClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

import { env } from "@/config/env"

export const authClient = createAuthClient({
  baseURL: env.VITE_BETTER_AUTH_URL,
  plugins: [
    usernameClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string", required: true, input: false },
        trainingRemindersEnabled: { type: "boolean", required: false, input: true },
        emailNotificationsEnabled: { type: "boolean", required: false, input: true },
        onboardingCompleted: { type: "boolean", required: false, input: true },
        onboardingChecklistHidden: { type: "boolean", required: false, input: true },
      },
    }),
  ],
})
