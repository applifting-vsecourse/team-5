import { useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Check, Info } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

import { isStepDone, onboardingQueryOptions } from "@/features/auth/api/onboardingQueryOptions"
import { OnboardingChain } from "@/features/auth/components/OnboardingChain"
import { saveTrainerAnswer, type TrainerAnswer } from "@/features/auth/lib/onboarding-answers"
import { checklistSteps, ONBOARDING_DISCIPLINES } from "@/features/auth/lib/onboarding-steps"

type ClientsAnswer = "now" | "later"

type StepId =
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

export type OnboardingFlowActions = {
  /** A button that adds a dog, with the disciplines chosen in the guide prefilled. */
  renderAddDog: (props: { disciplines: string[] }) => ReactNode
  /** A button for the trainer's invitation code; `onLeave` runs before the app moves to /invite. */
  renderEnterCode: (props: { onLeave: () => void }) => ReactNode
  /** A button that invites a client; `onClosed` runs once its dialog closes. */
  renderInviteClient: (props: { onClosed: () => void }) => ReactNode
}

export type OnboardingDog = { id?: string; name: string; trainerNames: string[] }

type OnboardingFlowProps = OnboardingFlowActions & {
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
        {props.isOpen && <FlowSteps {...props} />}
      </DialogContent>
    </Dialog>
  )
}

function FlowSteps({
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

  const steps: StepId[] = isTrainer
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
  const next = () => setIndex(stepIndex + 1)
  const firstName = userName.trim().split(/\s+/)[0] ?? userName

  let title: string
  let description: string
  let body: ReactNode = null
  let primary: ReactNode

  switch (step) {
    case "welcome":
      title = `Vítej, ${firstName}!`
      description = isTrainer
        ? "Pomáháš klientům trénovat jejich psy. Takhle se v TrainLoopu skládá každý trénink:"
        : isConnected
          ? `Spolupráce s trenérem ${trainerNames.join(", ")} už běží a vidí psa ${sharedDogNames.join(", ")}. Takhle spolu budete trénovat:`
          : "Za minutu ti ukážeme, jak TrainLoop funguje, a rovnou připravíme první kroky."
      body = <OnboardingChain />
      primary = <PrimaryButton onClick={next}>Začít</PrimaryButton>
      break

    case "trainerQuestion":
      title = "Spolupracuješ s trenérem?"
      description = "Podle odpovědi ti nabídneme další kroky."
      body = (
        <ChoiceGroup
          label="Spolupracuješ s trenérem?"
          value={trainerAnswer}
          onChange={(value) => {
            setTrainerAnswer(value)
            saveTrainerAnswer(userId, value)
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
      )
      primary = (
        <PrimaryButton
          onClick={next}
          disabled={!trainerAnswer}
        >
          Další
        </PrimaryButton>
      )
      break

    case "disciplines":
      title = "Co s psem trénuješ?"
      description =
        "Vyber jednu nebo víc disciplín, předvyplníme je do profilu psa. Vlastní přidáš v dalším kroku."
      body = (
        <ToggleGroup
          type="multiple"
          spacing={2}
          value={disciplines}
          onValueChange={setDisciplines}
          aria-label="Disciplíny"
          className="grid w-full grid-cols-1 gap-2.5"
        >
          {ONBOARDING_DISCIPLINES.map((discipline) => (
            <ToggleGroupItem
              key={discipline}
              value={discipline}
              variant="outline"
              className="min-h-touch w-full justify-between rounded-card border-border bg-card px-4 py-3 text-base font-bold data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-primary"
            >
              {discipline}
              <Check
                aria-hidden="true"
                className={cn(
                  "size-5",
                  disciplines.includes(discipline) ? "opacity-100" : "opacity-0",
                )}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )
      primary = (
        <PrimaryButton onClick={next}>{disciplines.length ? "Další" : "Zatím nevím"}</PrimaryButton>
      )
      break

    case "addDog":
      title = addedDog ? `${addedDog.name} je v aplikaci` : "Přidej svého psa"
      description = addedDog
        ? "Profil psa je hotový. Fotku, váhu nebo další disciplíny doplníš kdykoli v sekci Psi."
        : "Stačí jméno, ostatní doplníš kdykoli."
      body = addedDog ? (
        <DonePanel>Pes je přidaný</DonePanel>
      ) : (
        <div className="space-y-3">
          {disciplines.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Předvyplníme:{" "}
              <span className="font-semibold text-foreground">{disciplines.join(", ")}</span>
            </p>
          )}
          {renderAddDog({ disciplines })}
        </div>
      )
      primary = addedDog ? (
        <PrimaryButton onClick={next}>Pokračovat</PrimaryButton>
      ) : (
        <SecondaryButton onClick={next}>Přidám později</SecondaryButton>
      )
      break

    case "enterCode":
      title = "Zadej kód od trenéra"
      description =
        "Po zadání kódu vybereš, které psy bude trenér vidět. Poznámky z deníku zůstanou jen tvoje."
      body = renderEnterCode({ onLeave: onClose })
      primary = <SecondaryButton onClick={next}>Zadám později</SecondaryButton>
      break

    case "trainerLater":
      title = "Kód zadáš, až ho dostaneš"
      description = "Kód ti trenér předá na lekci nebo pošle e-mailem."
      body = (
        <InfoPanel>
          Pak otevři <strong>Účet → Mám kód od trenéra</strong>. Připomeneme ti to i v checklistu
          Začínáme.
        </InfoPanel>
      )
      primary = <PrimaryButton onClick={next}>Další</PrimaryButton>
      break

    case "clientsQuestion":
      title = "Máš už klienty, které chceš pozvat?"
      description = "Klient se připojí kódem z pozvánky a sám vybere psy, které ti nasdílí."
      body = (
        <ChoiceGroup
          label="Máš už klienty, které chceš pozvat?"
          value={clientsAnswer}
          onChange={setClientsAnswer}
          options={[
            {
              value: "now",
              title: "Ano, pozvu je teď",
              text: "Vytvoříš pozvánku a pošleš klientovi kód nebo e-mail.",
            },
            { value: "later", title: "Později", text: "Pozvánky najdeš kdykoli v sekci Klienti." },
          ]}
        />
      )
      primary = (
        <PrimaryButton
          onClick={next}
          disabled={!clientsAnswer}
        >
          Další
        </PrimaryButton>
      )
      break

    case "inviteClient": {
      const isInvited = isStepDone(progress.data, "invitation")
      title = isInvited ? "Pozvánka je připravená" : "Pozvi prvního klienta"
      description = isInvited
        ? "Jakmile se klient připojí a nasdílí ti psa, uvidíš ho v sekci Klienti. Další pozvánky vytvoříš tamtéž."
        : "Pošli pozvánku e-mailem, nebo jen vytvoř kód a předej ho klientovi na lekci."
      body = isInvited ? (
        <DonePanel>Pozvánka je vytvořená</DonePanel>
      ) : (
        renderInviteClient({ onClosed: () => void progress.refetch() })
      )
      primary = isInvited ? (
        <PrimaryButton onClick={next}>Pokračovat</PrimaryButton>
      ) : (
        <SecondaryButton onClick={next}>Pozvu později</SecondaryButton>
      )
      break
    }

    case "clientsLater":
      title = "Klienty pozveš, až budeš chtít"
      description = "Tlačítko Pozvat klienta najdeš v Přehledu i v sekci Klienti."
      body = <InfoPanel>Připomeneme ti to v checklistu Začínáme na Přehledu.</InfoPanel>
      primary = <PrimaryButton onClick={next}>Další</PrimaryButton>
      break

    case "finish": {
      const preview = checklistSteps(isTrainer).filter(
        (item) =>
          item.id !== "trainer" ||
          isConnected ||
          trainerAnswer === "code" ||
          trainerAnswer === "later",
      )
      const isItemDone = (itemId: (typeof preview)[number]["id"]) =>
        isStepDone(progress.data, itemId) ||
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

      title = isAllDone ? "Všechno už máš hotové!" : "Připraveno!"
      description = isAllDone
        ? isTrainer
          ? "Všechny úvodní kroky už máš za sebou — klienti, cíle i plán už běží. Můžeš pokračovat rovnou do Přehledu."
          : "Všechny úvodní kroky už máš za sebou — psa, cíl i první trénink už máš hotové. Můžeš pokračovat v tréninku."
        : nextPending?.id === "goal" && targetDog
          ? `Další krok je nastavit psovi ${targetDog.name} první cíl. Kliknutím níže tě rovnou přeneseme do formuláře.`
          : `${isTrainer ? "Na Přehledu" : "Na Dnes"} tě čeká checklist Začínáme. Kroky se odškrtnou samy, jak budeš postupovat.`
      body = (
        <div className="space-y-4">
          {isAllDone && <DonePanel>Všechny úvodní kroky jsou splněné</DonePanel>}
          <ol className="space-y-2.5">
            {preview.map((item) => {
              const isDone = isItemDone(item.id)
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full",
                      isDone ? "bg-primary text-primary-foreground" : "border border-border",
                    )}
                  >
                    {isDone && (
                      <Check
                        aria-hidden="true"
                        className="size-4"
                      />
                    )}
                  </span>
                  <span
                    className={cn("font-semibold", isDone && "text-muted-foreground line-through")}
                  >
                    {item.title}
                    <span className="sr-only">{isDone ? " – hotovo" : ""}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      )
      primary = (
        <PrimaryButton onClick={handleFinish}>
          {isAllDone
            ? "Přejít do aplikace"
            : nextPending?.id === "goal" && targetDog
              ? "Nastavit první cíl"
              : "Jdeme na to"}
        </PrimaryButton>
      )
      break
    }
  }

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
            {title}
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed text-muted-foreground">
            {description}
          </DialogDescription>
        </div>
        {body}
      </div>
      <footer className="border-t border-border px-gutter py-4 md:px-6">{primary}</footer>
    </div>
  )
}

function PrimaryButton(props: React.ComponentProps<typeof Button>) {
  return (
    <Button
      size="lg"
      className="w-full"
      {...props}
    />
  )
}

function SecondaryButton(props: React.ComponentProps<typeof Button>) {
  return (
    <Button
      size="lg"
      variant="outline"
      className="w-full"
      {...props}
    />
  )
}

function DonePanel({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-card bg-success p-4 font-bold text-success-foreground"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-card">
        <Check
          aria-hidden="true"
          className="size-5"
        />
      </span>
      {children}
    </p>
  )
}

function InfoPanel({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-card bg-muted p-4 text-sm leading-relaxed">
      <Info
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
      />
      <span>{children}</span>
    </p>
  )
}

type ChoiceGroupProps<Value extends string> = {
  label: string
  value: Value | null
  onChange: (value: Value) => void
  options: { value: Value; title: string; text: string }[]
}

function ChoiceGroup<Value extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceGroupProps<Value>) {
  return (
    <RadioGroup
      value={value ?? ""}
      onValueChange={(next) => onChange(next as Value)}
      aria-label={label}
      className="gap-2.5"
    >
      {options.map((option) => (
        <label
          key={option.value}
          htmlFor={`onboarding-choice-${option.value}`}
          className={cn(
            "flex min-h-touch cursor-pointer items-start gap-3 rounded-card border bg-card p-4",
            value === option.value
              ? "border-primary bg-accent ring-1 ring-primary"
              : "border-border",
          )}
        >
          <RadioGroupItem
            id={`onboarding-choice-${option.value}`}
            value={option.value}
            aria-label={option.title}
            className="mt-1"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{option.title}</span>
            <span className="block text-sm text-muted-foreground">{option.text}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  )
}
