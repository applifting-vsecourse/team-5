import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import type { FocusLevel } from "@/features/training/api/trainingSchemas"
import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"
import { selectedClass } from "@/features/training/lib/finishTraining"

export function TrainingFocus({ editor }: { editor: ReturnType<typeof useFinishTrainingForm> }) {
  const { focus, setFocus } = editor

  return (
    <>
      <section className="space-y-3 rounded-card border border-border bg-card p-4">
        <Label className="font-bold">Soustředění</Label>
        <ToggleGroup
          type="single"
          spacing={1}
          value={focus ?? ""}
          onValueChange={(value) => setFocus(value ? (value as FocusLevel) : null)}
          aria-label="Soustředění"
          className="flex w-full rounded-control bg-secondary p-1"
        >
          {(
            [
              ["YES", "Ano"],
              ["PARTIALLY", "Částečně"],
              ["NO", "Ne"],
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
      </section>
    </>
  )
}
