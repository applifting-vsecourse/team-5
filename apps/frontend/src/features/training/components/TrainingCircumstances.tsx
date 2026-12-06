import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import type { SleepQuality, TrainingEnvironment } from "@/features/training/api/trainingSchemas"
import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"
import { selectedClass } from "@/features/training/lib/finishTraining"

import { TrainingMistakes } from "./TrainingMistakes"

export function TrainingCircumstances({
  editor,
}: {
  editor: ReturnType<typeof useFinishTrainingForm>
}) {
  const { sleepQuality, setSleepQuality, environment, setEnvironment } = editor

  return (
    <>
      <section
        aria-labelledby="circumstances-heading"
        className="space-y-4 rounded-card border border-border bg-card p-4"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="circumstances-heading"
            className="text-section font-extrabold"
          >
            Okolnosti
          </h2>
          <span className="text-xs font-medium text-muted-foreground">Volitelné</span>
        </div>
        <div className="space-y-2">
          <Label className="font-bold">Jak pes spal</Label>
          <ToggleGroup
            type="single"
            spacing={1}
            value={sleepQuality ?? ""}
            onValueChange={(value) => setSleepQuality(value ? (value as SleepQuality) : null)}
            aria-label="Jak pes spal"
            className="flex w-full rounded-control bg-secondary p-1"
          >
            {(
              [
                ["GOOD", "Dobře"],
                ["POOR", "Špatně"],
              ] as const
            ).map(([value, label]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className={selectedClass}
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="space-y-2">
          <Label className="font-bold">Prostředí</Label>
          <ToggleGroup
            type="single"
            spacing={1}
            value={environment ?? ""}
            onValueChange={(value) => setEnvironment(value ? (value as TrainingEnvironment) : null)}
            aria-label="Prostředí"
            className="flex w-full rounded-control bg-secondary p-1"
          >
            {(
              [
                ["HOME", "Doma"],
                ["OUTDOORS", "Venku"],
                ["TRAINING_GROUND", "Cvičák"],
              ] as const
            ).map(([value, label]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className={selectedClass}
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <TrainingMistakes editor={editor} />
      </section>
    </>
  )
}
