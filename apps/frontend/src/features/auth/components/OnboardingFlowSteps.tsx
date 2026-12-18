import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"

import { onboardingQueryOptions } from "@/features/auth/api/onboardingQueryOptions"
import type { OnboardingFlowProps } from "@/features/auth/components/OnboardingFlow"
import type { TrainerAnswer } from "@/features/auth/lib/onboarding-answers"

import {
  buildOnboardingStepView,
  type ClientsAnswer,
  type OnboardingFlowStepId,
} from "./onboardingStepView"

export function OnboardingFlowSteps({
  isTrainer,
  userId,
  userName,
  ownDogs,
  onClose,
  onNavigate,
  renderAddDog,
  renderEnterCode,
  renderInviteClient,
}: OnboardingFlowProps) {
  // Taken when the guide opens, so adding a dog does not reshuffle the steps.
  const [initialDogs] = useState(ownDogs)
  const [index, setIndex] = useState(0)
  const [trainerAnswer, setTrainerAnswer] = useState<TrainerAnswer | null>(null)
  const [disciplines, setDisciplines] = useState<string[]>([])
  const [clientsAnswer, setClientsAnswer] = useState<ClientsAnswer | null>(null)
  const progress = useQuery(onboardingQueryOptions())

  const trainerNames = [...new Set(initialDogs.flatMap((dog) => dog.trainerNames))]
  const sharedDogNames = initialDogs
    .filter((dog) => dog.trainerNames.length > 0)
    .map((dog) => dog.name)
  const isConnected = trainerNames.length > 0
  const hasDogAtStart = initialDogs.length > 0
  const addedDog = ownDogs.length > initialDogs.length ? ownDogs[ownDogs.length - 1] : undefined

  const steps: OnboardingFlowStepId[] = isTrainer
    ? [
        "welcome",
        "clientsQuestion",
        clientsAnswer === "later" ? "clientsLater" : "inviteClient",
        "finish",
      ]
    : [
        "welcome",
        ...(isConnected ? [] : (["trainerQuestion"] as const)),
        ...(hasDogAtStart ? [] : (["disciplines", "addDog"] as const)),
        ...(trainerAnswer === "code"
          ? (["enterCode"] as const)
          : trainerAnswer === "later"
            ? (["trainerLater"] as const)
            : []),
        "finish",
      ]
  const stepIndex = Math.min(index, steps.length - 1)
  const step = steps[stepIndex] ?? "finish"
  const firstName = userName.trim().split(/\s+/)[0] ?? userName

  const view = buildOnboardingStepView({
    step,
    isTrainer,
    userId,
    firstName,
    isConnected,
    trainerNames,
    sharedDogNames,
    ownDogs,
    addedDog,
    trainerAnswer,
    setTrainerAnswer,
    disciplines,
    setDisciplines,
    clientsAnswer,
    setClientsAnswer,
    progressData: progress.data,
    refetchProgress: () => void progress.refetch(),
    onNext: () => setIndex(stepIndex + 1),
    onClose,
    onNavigate,
    renderAddDog,
    renderEnterCode,
    renderInviteClient,
  })

  return (
    <div className="flex h-full min-h-0 flex-col pb-safe-bottom">
      <header className="flex items-center gap-2 px-gutter pt-3 md:px-6 md:pt-5">
        {stepIndex > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zpět"
            onClick={() => setIndex(stepIndex - 1)}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
        ) : (
          <span className="size-touch" />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-center text-label text-muted-foreground">
            Krok {stepIndex + 1} ze {steps.length}
          </p>
          <Progress
            value={((stepIndex + 1) / steps.length) * 100}
            aria-label={`Krok ${stepIndex + 1} ze ${steps.length}`}
          />
        </div>
        {step === "finish" ? (
          <span className="size-touch" />
        ) : (
          <Button
            variant="ghost"
            onClick={onClose}
          >
            Přeskočit
          </Button>
        )}
      </header>
      <div
        key={step}
        className="min-h-0 flex-1 space-y-6 overflow-y-auto px-gutter pt-8 pb-6 motion-safe:duration-300 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-4 md:px-6"
      >
        <div className="space-y-2">
          <DialogTitle className="text-page leading-tight font-extrabold tracking-tight">
            {view.title}
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed text-muted-foreground">
            {view.description}
          </DialogDescription>
        </div>
        {view.body}
      </div>
      <footer className="border-t border-border px-gutter py-4 md:px-6">{view.primary}</footer>
    </div>
  )
}
