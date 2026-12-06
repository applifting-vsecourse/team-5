import { DesignIcon } from "@/components/DesignIcon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

import type { MistakeLevel } from "@/features/training/api/trainingSchemas"
import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"
import { mistakeSuggestions, selectedClass } from "@/features/training/lib/finishTraining"

export function TrainingMistakes({ editor }: { editor: ReturnType<typeof useFinishTrainingForm> }) {
  const {
    repeatedMistakes,
    setMistakes,
    mistakeDetails,
    setDetails,
    customMistakes,
    shouldAddCustom,
    setAddCustom,
    customMistake,
    setCustomMistake,
    addCustom,
  } = editor

  return (
    <>
      <div className="space-y-3">
        <Label className="font-bold">Opakoval chyby?</Label>
        <ToggleGroup
          type="single"
          spacing={1}
          value={repeatedMistakes ?? ""}
          onValueChange={(value) => setMistakes(value ? (value as MistakeLevel) : null)}
          aria-label="Opakované chyby"
          className="flex w-full rounded-control bg-secondary p-1"
        >
          {(
            [
              ["YES", "Ano"],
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
        {repeatedMistakes === "YES" && (
          <>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Podrobnosti opakovaných chyb"
            >
              {[...mistakeSuggestions, ...customMistakes].map((detail) => {
                const isSelected = mistakeDetails.includes(detail)
                return (
                  <Button
                    key={detail}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={isSelected}
                    disabled={!isSelected && mistakeDetails.length >= 10}
                    onClick={() =>
                      setDetails((items) =>
                        items.includes(detail)
                          ? items.filter((item) => item !== detail)
                          : [...items, detail],
                      )
                    }
                    className={cn(
                      "rounded-full text-xs",
                      isSelected && "border-primary bg-accent text-primary",
                    )}
                  >
                    {isSelected && <DesignIcon name="finish-Check1" />}
                    {detail}
                  </Button>
                )
              })}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full text-xs"
                onClick={() => setAddCustom(!shouldAddCustom)}
                disabled={mistakeDetails.length >= 10}
              >
                + vlastní
              </Button>
            </div>
            {shouldAddCustom && (
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor="custom-mistake">Vlastní chyba</Label>
                  <Input
                    id="custom-mistake"
                    value={customMistake}
                    onChange={(event) => setCustomMistake(event.target.value)}
                    maxLength={60}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        addCustom()
                      }
                    }}
                  />
                </div>
                <Button
                  type="button"
                  onClick={addCustom}
                  disabled={!customMistake.trim()}
                >
                  Přidat
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
