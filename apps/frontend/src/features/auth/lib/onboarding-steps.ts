import { ROUTES } from "@/app/routes"

import type { OnboardingStepId } from "@/features/auth/api/onboardingQueryOptions"

export const ONBOARDING_CHAIN = ["Pes", "Disciplína", "Cíl", "Kroky", "Týdenní plán"] as const

/** Matches the presets offered when adding a dog, so the answer can prefill that form. */
export const ONBOARDING_DISCIPLINES = ["Poslušnost", "Canicross", "Nosework"] as const

export type ChecklistStep = {
  id: OnboardingStepId
  title: string
  description: string
  action?: { label: string; to: string }
}

const handlerChecklist: ChecklistStep[] = [
  {
    id: "dog",
    title: "Přidej psa",
    description: "Profil psa s disciplínami, které spolu trénujete.",
    action: { label: "Přidat psa", to: ROUTES.dogs },
  },
  {
    id: "trainer",
    title: "Propoj se s trenérem",
    description: "Zadej kód od trenéra a nasdílej mu psa.",
    action: { label: "Zadat kód", to: ROUTES.account },
  },
  {
    id: "goal",
    title: "Nastav první cíl",
    description: "U psa vyber disciplínu a stanov, čeho chcete dosáhnout.",
    action: { label: "Otevřít psy", to: ROUTES.dogs },
  },
  {
    id: "plannedTraining",
    title: "Naplánuj trénink",
    description: "Rozepiš trénink do kroků a dej ho do týdne.",
    action: { label: "Otevřít Týden", to: ROUTES.week },
  },
  {
    id: "completedTraining",
    title: "Odtrénuj první trénink",
    description: "Projdi ho krok za krokem a zapiš, jak se dařilo.",
  },
]

const trainerChecklist: ChecklistStep[] = [
  {
    id: "invitation",
    title: "Pozvi klienta",
    description: "Vytvoř pozvánku a pošli psovodovi kód.",
    action: { label: "Pozvat klienta", to: ROUTES.clients },
  },
  {
    id: "client",
    title: "Klient nasdílí psa",
    description: "Psovod se připojí kódem a vybere psy, které uvidíš.",
  },
  {
    id: "clientGoal",
    title: "Nastav psovi klienta cíl",
    description: "U sdíleného psa vyber disciplínu a stanov cíl.",
    action: { label: "Otevřít klienty", to: ROUTES.clients },
  },
  {
    id: "clientTraining",
    title: "Naplánuj klientovi trénink",
    description: "Připrav trénink rozepsaný do kroků a dej ho psovodovi do týdne.",
    action: { label: "Otevřít klienty", to: ROUTES.clients },
  },
]

export function checklistSteps(isTrainer: boolean): ChecklistStep[] {
  return isTrainer ? trainerChecklist : handlerChecklist
}
