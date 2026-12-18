import { useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Check, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { isTrainer } from "@/lib/roles"
import { cn } from "@/lib/utils"

import { isStepDone, onboardingQueryOptions } from "@/features/auth/api/onboardingQueryOptions"
import { useHideOnboardingChecklist } from "@/features/auth/hooks/useHideOnboardingChecklist"
import { useSession } from "@/features/auth/hooks/useSession"
import { authClient } from "@/features/auth/lib/auth-client"
import { readTrainerAnswer } from "@/features/auth/lib/onboarding-answers"
import { checklistSteps } from "@/features/auth/lib/onboarding-steps"

/**
 * "Začínáme" on Dnes / Přehled after the onboarding guide (#239). Each step ticks
 * itself off from real data; the card goes away once hidden or completed.
 */
export function GettingStartedChecklist() {
  const { user } = useSession()
  const isVisible = Boolean(user?.onboardingCompleted && !user.onboardingChecklistHidden)
  const isTrainerUser = isTrainer(user)
  const progress = useQuery({ ...onboardingQueryOptions(), enabled: isVisible })
  const hide = useHideOnboardingChecklist()

  const trainerAnswer = user ? readTrainerAnswer(user.id) : null
  const steps = checklistSteps(isTrainerUser).filter(
    (step) =>
      step.id !== "trainer" ||
      isStepDone(progress.data, "trainer") ||
      trainerAnswer === "code" ||
      trainerAnswer === "later",
  )
  const doneCount = steps.filter((step) => isStepDone(progress.data, step.id)).length
  const isAllDone = progress.isSuccess && doneCount === steps.length
  const nextStep = steps.find((step) => !isStepDone(progress.data, step.id))

  // Once everything is done the praise is shown this time and never again.
  const hasStoredDone = useRef(false)
  useEffect(() => {
    if (!isAllDone || hasStoredDone.current) return
    hasStoredDone.current = true
    // Stored without touching the session cache, so the praise stays until dismissed.
    void authClient.updateUser({ onboardingChecklistHidden: true })
  }, [isAllDone])

  if (!isVisible || progress.isError) return null

  if (progress.isPending) {
    return (
      <section
        aria-label="Začínáme"
        aria-busy="true"
        className="space-y-3 rounded-card border border-border bg-card p-4"
      >
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-12 w-full" />
      </section>
    )
  }

  if (isAllDone) {
    return (
      <section
        aria-labelledby="getting-started-title"
        className="flex items-start gap-3 rounded-card border border-border bg-success p-4 text-success-foreground"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card">
          <Check
            aria-hidden="true"
            className="size-5"
          />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h2
            id="getting-started-title"
            className="text-section font-extrabold"
          >
            Základ máš hotový
          </h2>
          <p className="text-sm leading-relaxed">
            {isTrainerUser
              ? "Klient trénuje podle tvého plánu. Jeho záznamy najdeš v Přehledu a v Historii."
              : "Pes, cíl i první trénink jsou za tebou. Teď už jen trénovat podle plánu."}
          </p>
        </div>
        <Button
          variant="ghost"
          onClick={() => hide.mutate()}
        >
          Zavřít
        </Button>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="getting-started-title"
      className="space-y-4 rounded-card border border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-baseline gap-2">
            <h2
              id="getting-started-title"
              className="text-section font-extrabold"
            >
              Začínáme
            </h2>
            <span className="text-label text-muted-foreground">
              {doneCount} z {steps.length} hotovo
            </span>
          </div>
          <Progress
            value={(doneCount / steps.length) * 100}
            aria-label={`Hotovo ${doneCount} z ${steps.length} kroků`}
          />
        </div>
        <Button
          variant="ghost"
          aria-label="Skrýt checklist Začínáme"
          onClick={() => hide.mutate()}
        >
          Skrýt
        </Button>
      </div>
      <ol className="divide-y divide-border">
        {steps.map((step, index) => {
          const isDone = isStepDone(progress.data, step.id)
          const isNext = step.id === nextStep?.id
          return (
            <li
              key={step.id}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              aria-current={isNext ? "step" : undefined}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isDone
                    ? "bg-primary text-primary-foreground"
                    : isNext
                      ? "border-2 border-primary text-primary"
                      : "border border-border text-muted-foreground",
                )}
              >
                {isDone ? (
                  <Check
                    aria-hidden="true"
                    className="size-4"
                  />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "font-bold",
                    isDone && "text-muted-foreground line-through decoration-1",
                  )}
                >
                  {step.title}
                  <span className="sr-only">{isDone ? " – hotovo" : " – zatím nehotovo"}</span>
                </p>
                {!isDone && <p className="text-sm text-muted-foreground">{step.description}</p>}
                {isNext && step.action && (
                  <Button
                    asChild
                    variant="outline"
                    className="mt-2"
                  >
                    <Link to={step.action.to}>
                      {step.action.label}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
