import { Link } from "@tanstack/react-router"
import { ChevronLeft } from "lucide-react"

import { DesignIcon } from "@/components/DesignIcon"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"
import type { FinishTrainingFormProps } from "@/features/training/lib/finishTrainingTypes"
import { toTrainingReturnSearch } from "@/features/training/lib/trainingReturn"

import { FinishTrainingHeader } from "./FinishTrainingHeader"
import { TrainingCircumstances } from "./TrainingCircumstances"
import { TrainingFocus } from "./TrainingFocus"
import { TrainingSuccessRate } from "./TrainingSuccessRate"
import { TrainingVideoField } from "./TrainingVideoField"

export type {
  FinishTrainingDog,
  FinishTrainingGoal,
  FinishTrainingFormProps,
} from "@/features/training/lib/finishTrainingTypes"
export function FinishTrainingForm(props: FinishTrainingFormProps) {
  const editor = useFinishTrainingForm(props)
  const { trainingId, dog, zpet, complete, isPending, note, setNote, submit } = editor
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-5">
      <Link
        to="/trainings/$trainingId"
        params={{ trainingId }}
        search={toTrainingReturnSearch(zpet)}
        className="inline-flex min-h-touch items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Zpět k průchodu
      </Link>
      <FinishTrainingHeader editor={editor} />
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <fieldset
          disabled={isPending}
          className="space-y-6"
        >
          <TrainingSuccessRate editor={editor} />
          <TrainingFocus editor={editor} />
          <TrainingCircumstances editor={editor} />
          <TrainingVideoField editor={editor} />
          <div className="space-y-2">
            <Label
              htmlFor="training-note"
              className="font-bold"
            >
              {dog.hasTrainer ? "Poznámka pro trenéra" : "Poznámka"}
            </Label>
            <Textarea
              id="training-note"
              aria-label="Poznámka"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={2000}
              placeholder="Jak trénink probíhal, co šlo a co zlepšit…"
              className="min-h-24 resize-y"
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {dog.hasTrainer
              ? `Všechna pole jsou volitelná. Záznam uvidí váš trenér u ${dog.name}.`
              : `Všechna pole jsou volitelná. Záznam se uloží do deníku ${dog.name}.`}
          </p>
          {complete.isError && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              Záznam se nepodařilo uložit. Vyplněné údaje zůstaly zachované.
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full text-action font-bold"
            disabled={isPending}
          >
            <DesignIcon name="finish-Check2" />
            {isPending ? "Ukládám…" : "Uložit záznam"}
          </Button>
        </fieldset>
      </form>
    </div>
  )
}
