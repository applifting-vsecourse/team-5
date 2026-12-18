import { type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import { isStepDone, type OnboardingProgress } from "@/features/auth/api/onboardingQueryOptions"
import { OnboardingChain } from "@/features/auth/components/OnboardingChain"
import type {
  OnboardingDog,
  OnboardingFlowActions,
} from "@/features/auth/components/OnboardingFlow"
import { saveTrainerAnswer, type TrainerAnswer } from "@/features/auth/lib/onboarding-answers"

import { OnboardingChoiceGroup } from "./OnboardingChoiceGroup"
import { OnboardingDisciplinesStep } from "./OnboardingDisciplinesStep"
import { OnboardingDonePanel } from "./OnboardingDonePanel"
import { buildFinishStepContent, OnboardingFinishBody } from "./OnboardingFinishStep"
import { OnboardingInfoPanel } from "./OnboardingInfoPanel"

export type ClientsAnswer = "now" | "later"

export type OnboardingFlowStepId =
  | "welcome"
  | "trainerQuestion"
  | "disciplines"
  | "addDog"
  | "enterCode"
  | "trainerLater"
  | "clientsQuestion"
  | "inviteClient"
  | "clientsLater"
  | "finish"

type StepViewContext = OnboardingFlowActions & {
  step: OnboardingFlowStepId
  isTrainer: boolean
  userId: string
  firstName: string
  isConnected: boolean
  trainerNames: string[]
  sharedDogNames: string[]
  ownDogs: OnboardingDog[]
  addedDog: OnboardingDog | undefined
  trainerAnswer: TrainerAnswer | null
  setTrainerAnswer: (value: TrainerAnswer) => void
  disciplines: string[]
  setDisciplines: (value: string[]) => void
  clientsAnswer: ClientsAnswer | null
  setClientsAnswer: (value: ClientsAnswer) => void
  progressData: OnboardingProgress | undefined
  refetchProgress: () => void
  onNext: () => void
  onClose: () => void
  onNavigate?: (to: string) => void
}

type StepViewResult = {
  title: string
  description: string
  body: ReactNode
  primary: ReactNode
}

function primaryBtn(label: string, onClick: () => void, isDisabled = false): ReactNode {
  return (
    <Button
      size="lg"
      className="w-full"
      disabled={isDisabled}
      onClick={onClick}
    >
      {label}
    </Button>
  )
}

function secondaryBtn(label: string, onClick: () => void): ReactNode {
  return (
    <Button
      size="lg"
      variant="outline"
      className="w-full"
      onClick={onClick}
    >
      {label}
    </Button>
  )
}

function buildHandlerStepView(ctx: StepViewContext): StepViewResult | null {
  switch (ctx.step) {
    case "trainerQuestion":
      return {
        title: "Spolupracuješ s trenérem?",
        description: "Podle odpovědi ti nabídneme další kroky.",
        body: (
          <OnboardingChoiceGroup
            label="Spolupracuješ s trenérem?"
            value={ctx.trainerAnswer}
            onChange={(value) => {
              ctx.setTrainerAnswer(value)
              saveTrainerAnswer(ctx.userId, value)
            }}
            options={[
              {
                value: "code",
                title: "Ano, mám od něj kód",
                text: "Rovnou ho zadáš a nasdílíš trenérovi psa.",
              },
              {
                value: "later",
                title: "Ano, ale kód zatím nemám",
                text: "Kód zadáš později v Účtu.",
              },
              {
                value: "self",
                title: "Trénuju bez trenéra",
                text: "Trenéra můžeš přidat kdykoli později.",
              },
            ]}
          />
        ),
        primary: primaryBtn("Další", ctx.onNext, !ctx.trainerAnswer),
      }
    case "disciplines":
      return {
        title: "Co s psem trénuješ?",
        description:
          "Vyber jednu nebo víc disciplín, předvyplníme je do profilu psa. Vlastní přidáš v dalším kroku.",
        body: (
          <OnboardingDisciplinesStep
            disciplines={ctx.disciplines}
            onChange={ctx.setDisciplines}
          />
        ),
        primary: primaryBtn(ctx.disciplines.length ? "Další" : "Zatím nevím", ctx.onNext),
      }
    case "addDog":
      return {
        title: ctx.addedDog ? `${ctx.addedDog.name} je v aplikaci` : "Přidej svého psa",
        description: ctx.addedDog
          ? "Profil psa je hotový. Fotku, váhu nebo další disciplíny doplníš kdykoli v sekci Psi."
          : "Stačí jméno, ostatní doplníš kdykoli.",
        body: ctx.addedDog ? (
          <OnboardingDonePanel>Pes je přidaný</OnboardingDonePanel>
        ) : (
          <div className="space-y-3">
            {ctx.disciplines.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Předvyplníme:{" "}
                <span className="font-semibold text-foreground">{ctx.disciplines.join(", ")}</span>
              </p>
            )}
            {ctx.renderAddDog({ disciplines: ctx.disciplines })}
          </div>
        ),
        primary: ctx.addedDog
          ? primaryBtn("Pokračovat", ctx.onNext)
          : secondaryBtn("Přidám později", ctx.onNext),
      }
    case "enterCode":
      return {
        title: "Zadej kód od trenéra",
        description:
          "Po zadání kódu vybereš, které psy bude trenér vidět. Poznámky z deníku zůstanou jen tvoje.",
        body: ctx.renderEnterCode({ onLeave: ctx.onClose }),
        primary: secondaryBtn("Zadám později", ctx.onNext),
      }
    case "trainerLater":
      return {
        title: "Kód zadáš, až ho dostaneš",
        description: "Kód ti trenér předá na lekci nebo pošle e-mailem.",
        body: (
          <OnboardingInfoPanel>
            Pak otevři <strong>Účet → Mám kód od trenéra</strong>. Připomeneme ti to i v checklistu
            Začínáme.
          </OnboardingInfoPanel>
        ),
        primary: primaryBtn("Další", ctx.onNext),
      }
    default:
      return null
  }
}

function buildTrainerStepView(ctx: StepViewContext): StepViewResult | null {
  switch (ctx.step) {
    case "clientsQuestion":
      return {
        title: "Máš už klienty, které chceš pozvat?",
        description: "Klient se připojí kódem z pozvánky a sám vybere psy, které ti nasdílí.",
        body: (
          <OnboardingChoiceGroup
            label="Máš už klienty, které chceš pozvat?"
            value={ctx.clientsAnswer}
            onChange={ctx.setClientsAnswer}
            options={[
              {
                value: "now",
                title: "Ano, pozvu je teď",
                text: "Vytvoříš pozvánku a pošleš klientovi kód nebo e-mail.",
              },
              {
                value: "later",
                title: "Později",
                text: "Pozvánky najdeš kdykoli v sekci Klienti.",
              },
            ]}
          />
        ),
        primary: primaryBtn("Další", ctx.onNext, !ctx.clientsAnswer),
      }
    case "inviteClient": {
      const isInvited = isStepDone(ctx.progressData, "invitation")
      return {
        title: isInvited ? "Pozvánka je připravená" : "Pozvi prvního klienta",
        description: isInvited
          ? "Jakmile se klient připojí a nasdílí ti psa, uvidíš ho v sekci Klienti. Další pozvánky vytvoříš tamtéž."
          : "Pošli pozvánku e-mailem, nebo jen vytvoř kód a předej ho klientovi na lekci.",
        body: isInvited ? (
          <OnboardingDonePanel>Pozvánka je vytvořená</OnboardingDonePanel>
        ) : (
          ctx.renderInviteClient({ onClosed: ctx.refetchProgress })
        ),
        primary: isInvited
          ? primaryBtn("Pokračovat", ctx.onNext)
          : secondaryBtn("Pozvu později", ctx.onNext),
      }
    }
    case "clientsLater":
      return {
        title: "Klienty pozveš, až budeš chtít",
        description: "Tlačítko Pozvat klienta najdeš v Přehledu i v sekci Klienti.",
        body: (
          <OnboardingInfoPanel>
            Připomeneme ti to v checklistu Začínáme na Přehledu.
          </OnboardingInfoPanel>
        ),
        primary: primaryBtn("Další", ctx.onNext),
      }
    default:
      return null
  }
}

export function buildOnboardingStepView(ctx: StepViewContext): StepViewResult {
  if (ctx.step === "welcome") {
    return {
      title: `Vítej, ${ctx.firstName}!`,
      description: ctx.isTrainer
        ? "Pomáháš klientům trénovat jejich psy. Takhle se v TrainLoopu skládá každý trénink:"
        : ctx.isConnected
          ? `Spolupráce s trenérem ${ctx.trainerNames.join(", ")} už běží a vidí psa ${ctx.sharedDogNames.join(", ")}. Takhle spolu budete trénovat:`
          : "Za minutu ti ukážeme, jak TrainLoop funguje, a rovnou připravíme první kroky.",
      body: <OnboardingChain />,
      primary: primaryBtn("Začít", ctx.onNext),
    }
  }
  const roleStep = buildHandlerStepView(ctx) ?? buildTrainerStepView(ctx)
  if (roleStep) return roleStep
  const finish = buildFinishStepContent({
    isTrainer: ctx.isTrainer,
    isConnected: ctx.isConnected,
    trainerAnswer: ctx.trainerAnswer,
    progressData: ctx.progressData,
    ownDogs: ctx.ownDogs,
    addedDog: ctx.addedDog,
    onClose: ctx.onClose,
    onNavigate: ctx.onNavigate,
  })
  return {
    title: finish.title,
    description: finish.description,
    body: (
      <OnboardingFinishBody
        isAllDone={finish.isAllDone}
        items={finish.items}
      />
    ),
    primary: primaryBtn(finish.primaryLabel, finish.handleFinish),
  }
}
