import { Plus } from "lucide-react"
import { type Control } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"

import type { ExerciseFormValues } from "@/features/dog/api/dogSchemas"

export function StepOptionalFields({
  control,
  isReadOnly,
  shouldShowInstruction,
  shouldShowCriterion,
  onShowInstruction,
  onShowCriterion,
}: {
  control: Control<ExerciseFormValues>
  isReadOnly: boolean
  shouldShowInstruction: boolean
  shouldShowCriterion: boolean
  onShowInstruction: () => void
  onShowCriterion: () => void
}) {
  return (
    <>
      {shouldShowInstruction && (
        <FormField
          control={control}
          name="instruction"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instrukce</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Jak krok provést a kdy psa odměnit…"
                  className="min-h-24 rounded-field"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      {shouldShowCriterion && (
        <FormField
          control={control}
          name="criterion"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Hotovo, když…</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="např. Přiběhne na první povel do 3 s."
                  className="min-h-20 rounded-field"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      {!isReadOnly && (!shouldShowInstruction || !shouldShowCriterion) && (
        <div className="flex flex-wrap gap-2">
          {!shouldShowInstruction && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-touch rounded-full"
              onClick={onShowInstruction}
            >
              <Plus className="size-4" />
              Instrukce
            </Button>
          )}
          {!shouldShowCriterion && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-touch rounded-full"
              onClick={onShowCriterion}
            >
              <Plus className="size-4" />
              Hotovo, když…
            </Button>
          )}
        </div>
      )}
      {isReadOnly && !shouldShowInstruction && !shouldShowCriterion && (
        <p className="text-sm text-muted-foreground">
          Tento krok nemá doplněné instrukce ani kritérium.
        </p>
      )}
    </>
  )
}
