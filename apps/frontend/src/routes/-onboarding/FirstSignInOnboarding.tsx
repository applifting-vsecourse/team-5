import { useState } from "react"

import { toastApiError } from "@/lib/api-errors"

import { useCompleteOnboarding } from "@/features/auth/hooks/useCompleteOnboarding"

import { OnboardingGuide } from "./OnboardingGuide"

type FirstSignInOnboardingProps = {
  isTrainer: boolean
  user: { id: string; name: string }
}

/** Opens the guide on its own for a user who has neither finished nor skipped it yet (#239). */
export function FirstSignInOnboarding({ isTrainer, user }: FirstSignInOnboardingProps) {
  const [isOpen, setIsOpen] = useState(true)
  const completion = useCompleteOnboarding()

  return (
    <OnboardingGuide
      isOpen={isOpen}
      isTrainer={isTrainer}
      user={user}
      onClose={() => {
        // Close at once and keep the user where they are; saving runs in the background.
        setIsOpen(false)
        completion.mutate(undefined, {
          onError: (error) =>
            toastApiError(
              error,
              "Průvodce se nepodařilo označit jako dokončený, při příštím přihlášení se otevře znovu.",
            ),
        })
      }}
    />
  )
}
