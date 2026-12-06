import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"

import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"

export function TrainingSuccessRate({
  editor,
}: {
  editor: ReturnType<typeof useFinishTrainingForm>
}) {
  const { successRate, setRate } = editor

  return (
    <>
      <section className="space-y-4 rounded-card border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <Label
            htmlFor="success-rate-slider"
            className="font-bold"
          >
            Úspěšnost
          </Label>
          <span
            className="text-2xl font-extrabold text-primary"
            data-testid="success-rate-value"
          >
            {successRate == null ? "— %" : `${successRate} %`}
          </span>
        </div>
        <Slider
          id="success-rate-slider"
          min={0}
          max={100}
          step={10}
          value={[successRate ?? 50]}
          onValueChange={(values) => setRate(values[0] ?? null)}
          aria-label="Úspěšnost"
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>0 %</span>
          {successRate != null && (
            <Button
              type="button"
              variant="link"
              className="min-h-touch px-2 text-xs"
              onClick={() => setRate(null)}
              aria-label="Zrušit nastavení úspěšnosti"
            >
              Zrušit
            </Button>
          )}
          <span>100 %</span>
        </div>
      </section>
    </>
  )
}
