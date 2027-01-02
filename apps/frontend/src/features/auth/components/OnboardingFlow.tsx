import { type ReactNode } from "react"

import { Dialog, DialogContent } from "@/components/ui/dialog"

import { OnboardingFlowSteps } from "./OnboardingFlowSteps"

export type OnboardingFlowActions = {
  /** A button that adds a dog, with the disciplines chosen in the guide prefilled. */
  renderAddDog: (props: { disciplines: string[] }) => ReactNode
  /** A button for the trainer's invitation code; `onLeave` runs before the app moves to /invite. */
  renderEnterCode: (props: { onLeave: () => void }) => ReactNode
  /** A button that invites a client; `onClosed` runs once its dialog closes. */
  renderInviteClient: (props: { onClosed: () => void }) => ReactNode
}

export type OnboardingDog = { id?: string; name: string; trainerNames: string[] }

export type OnboardingFlowProps = OnboardingFlowActions & {
  isOpen: boolean
  isTrainer: boolean
  userId: string
  userName: string
  /** The handler's own dogs, kept up to date while the guide is open. */
  ownDogs: OnboardingDog[]
  /** Finished, skipped, or dismissed with Escape. */
  onClose: () => void
  /** Optional navigation callback used when the user continues to the next step from finish. */
  onNavigate?: (to: string) => void
}

/**
 * The interactive guide after the first sign-in (#239): asks a question or two,
 * lets the user take the first real actions, and hands over to "Začínáme".
 */
export function OnboardingFlow(props: OnboardingFlowProps) {
  return (
    <Dialog
      open={props.isOpen}
      onOpenChange={(isNextOpen) => {
        if (!isNextOpen) props.onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 left-0 h-dvh max-h-dvh max-w-none translate-x-0 translate-y-0 gap-0 rounded-none border-0 p-0 sm:max-w-none md:top-[50%] md:left-[50%] md:h-auto md:max-h-[90dvh] md:max-w-xl md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-sheet md:border"
      >
        {/* Mounted only while open, so every opening starts from the first step. */}
        {props.isOpen && <OnboardingFlowSteps {...props} />}
      </DialogContent>
    </Dialog>
  )
}
