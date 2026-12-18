import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

import { isStepDone, type OnboardingProgress } from "@/features/auth/api/onboardingQueryOptions"
import type { OnboardingDog } from "@/features/auth/components/OnboardingFlow"
import type { TrainerAnswer } from "@/features/auth/lib/onboarding-answers"
import { checklistSteps } from "@/features/auth/lib/onboarding-steps"

import { OnboardingDonePanel } from "./OnboardingDonePanel"

export function buildFinishStepContent({
  isTrainer,
  isConnected,
  trainerAnswer,
  progressData,
  ownDogs,
  addedDog,
  onClose,
  onNavigate,
}: {
  isTrainer: boolean
  isConnected: boolean
  trainerAnswer: TrainerAnswer | null
  progressData: OnboardingProgress | undefined
  ownDogs: OnboardingDog[]
  addedDog: OnboardingDog | undefined
  onClose: () => void
  onNavigate?: (to: string) => void
}) {
  const preview = checklistSteps(isTrainer).filter(
    (item) =>
      item.id !== "trainer" ||
      isConnected ||
      trainerAnswer === "code" ||
      trainerAnswer === "later",
  )
  const isItemDone = (itemId: (typeof preview)[number]["id"]) =>
    isStepDone(progressData, itemId) ||
    (itemId === "dog" && ownDogs.length > 0) ||
    (itemId === "trainer" && isConnected)
  const nextPending = preview.find((item) => !isItemDone(item.id))
  const isAllDone = preview.length > 0 && !nextPending
  const targetDog = addedDog ?? ownDogs[0]

  let nextRoute: string | null = null
  if (isAllDone) {
    nextRoute = "/dashboard"
  } else if (nextPending?.id === "goal") {
    nextRoute = targetDog?.id ? `/dogs/${targetDog.id}/goals/new` : "/dogs"
  } else if (nextPending?.id === "plannedTraining") {
    nextRoute = targetDog?.id ? `/dogs/${targetDog.id}/goals` : "/week"
  } else if (nextPending?.action?.to) {
    nextRoute = nextPending.action.to
  }

  const handleFinish = () => {
    onClose()
    if (nextRoute) {
      onNavigate?.(nextRoute)
    }
  }

  const title = isAllDone ? "Všechno už máš hotové!" : "Připraveno!"
  const description = isAllDone
    ? isTrainer
      ? "Všechny úvodní kroky už máš za sebou — klienti, cíle i plán už běží. Můžeš pokračovat rovnou do Přehledu."
      : "Všechny úvodní kroky už máš za sebou — psa, cíl i první trénink už máš hotové. Můžeš pokračovat v tréninku."
    : nextPending?.id === "goal" && targetDog
      ? `Další krok je nastavit psovi ${targetDog.name} první cíl. Kliknutím níže tě rovnou přeneseme do formuláře.`
      : `${isTrainer ? "Na Přehledu" : "Na Dnes"} tě čeká checklist Začínáme. Kroky se odškrtnou samy, jak budeš postupovat.`

  const primaryLabel = isAllDone
    ? "Přejít do aplikace"
    : nextPending?.id === "goal" && targetDog
      ? "Nastavit první cíl"
      : "Jdeme na to"

  const items = preview.map((item) => ({
    id: item.id,
    title: item.title,
    isDone: isItemDone(item.id),
  }))

  return { title, description, primaryLabel, isAllDone, items, handleFinish }
}

export function OnboardingFinishBody({
  isAllDone,
  items,
}: {
  isAllDone: boolean
  items: { id: string; title: string; isDone: boolean }[]
}) {
  return (
    <div className="space-y-4">
      {isAllDone && <OnboardingDonePanel>Všechny úvodní kroky jsou splněné</OnboardingDonePanel>}
      <ol className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3"
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full",
                item.isDone ? "bg-primary text-primary-foreground" : "border border-border",
              )}
            >
              {item.isDone && (
                <Check
                  aria-hidden="true"
                  className="size-4"
                />
              )}
            </span>
            <span
              className={cn("font-semibold", item.isDone && "text-muted-foreground line-through")}
            >
              {item.title}
              <span className="sr-only">{item.isDone ? " – hotovo" : ""}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
