import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import {
  exerciseFormSchema,
  type ExerciseFormValues,
  type PlanBlock,
} from "@/features/dog/api/dogSchemas"

export function StepForm({
  initial,
  isPending,
  onSave,
  onDirtyChange,
  isReadOnly,
}: {
  initial?: PlanBlock
  isPending: boolean
  onSave: (values: ExerciseFormValues) => void
  onDirtyChange?: (isDirty: boolean) => void
  isReadOnly: boolean
}) {
  const form = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: {
      title: initial?.title ?? "",
      instruction: initial?.instruction ?? "",
      criterion: initial?.criterion ?? "",
      durationMinutes: initial?.durationMinutes ?? 5,
    },
  })
  const { isDirty } = form.formState
  useEffect(() => {
    onDirtyChange?.(isDirty)
    return () => {
      onDirtyChange?.(false)
    }
  }, [isDirty, onDirtyChange])
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSave)}
        className="space-y-4"
        noValidate
      >
        <fieldset
          disabled={isReadOnly || isPending}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Název kroku</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="min-h-field rounded-field"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="instruction"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Instrukce</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    className="min-h-24 rounded-field"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="criterion"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hotovo, když…</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    className="min-h-20 rounded-field"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="durationMinutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Délka (minuty)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    onChange={(e) =>
                      field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))
                    }
                    type="number"
                    min={0}
                    max={480}
                    className="min-h-field rounded-field"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </fieldset>
        {!isReadOnly && (
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "Ukládám…" : initial ? "Uložit změny" : "Přidat krok"}
          </Button>
        )}
      </form>
    </Form>
  )
}
