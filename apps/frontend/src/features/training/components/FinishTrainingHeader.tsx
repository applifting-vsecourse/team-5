import { DesignIcon } from "@/components/DesignIcon"

import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"

export function FinishTrainingHeader({
  editor,
}: {
  editor: ReturnType<typeof useFinishTrainingForm>
}) {
  const { dog, goal, plannedDurationMinutes, stepCount } = editor

  return (
    <>
      <header className="space-y-3 rounded-hero bg-success-foreground p-5 text-primary-foreground">
        <span className="flex size-12 items-center justify-center rounded-full bg-card">
          <DesignIcon name="finish-Check" />
        </span>
        <h1 className="text-page font-extrabold tracking-tight">Odcvičeno!</h1>
        <p className="text-sm">
          {dog.name} · {goal.title}
          {plannedDurationMinutes != null && plannedDurationMinutes > 0
            ? ` · plán ${plannedDurationMinutes} min`
            : ""}
          {stepCount != null
            ? ` · ${stepCount} ${stepCount === 1 ? "krok plánu" : stepCount < 5 ? "kroky plánu" : "kroků plánu"}`
            : ""}
        </p>
      </header>
    </>
  )
}
