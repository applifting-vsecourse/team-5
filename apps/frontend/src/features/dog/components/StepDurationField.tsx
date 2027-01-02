import { type Control, type UseFormSetValue } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { ExerciseFormValues } from "@/features/dog/api/dogSchemas"

const DURATION_PRESETS = [2, 5, 10, 15] as const

export function StepDurationField({
  control,
  setValue,
  isReadOnly,
}: {
  control: Control<ExerciseFormValues>
  setValue: UseFormSetValue<ExerciseFormValues>
  isReadOnly: boolean
}) {
  return (
    <FormField
      control={control}
      name="durationMinutes"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Délka (minuty)</FormLabel>
          <div className="flex flex-wrap items-center gap-2">
            {!isReadOnly &&
              DURATION_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={field.value === preset}
                  className={cn(
                    "min-h-touch rounded-full px-3 text-xs font-bold",
                    field.value === preset &&
                      "bg-hero text-hero-foreground hover:bg-hero-accent hover:text-hero-foreground",
                  )}
                  onClick={() =>
                    setValue("durationMinutes", preset, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  {preset} min
                </Button>
              ))}
            <FormControl>
              <Input
                {...field}
                onChange={(e) =>
                  field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))
                }
                type="number"
                min={0}
                max={480}
                className="min-h-field w-24 rounded-field"
              />
            </FormControl>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
