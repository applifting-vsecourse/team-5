import { useEffect, useRef, useState } from "react"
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

import {
  exerciseFormSchema,
  type ExerciseFormValues,
  type PlanBlock,
} from "@/features/dog/api/dogSchemas"

import { StepDurationField } from "./StepDurationField"
import { StepOptionalFields } from "./StepOptionalFields"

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
  const [isInstructionOpen, setInstructionOpen] = useState(Boolean(initial?.instruction?.trim()))
  const [isCriterionOpen, setCriterionOpen] = useState(Boolean(initial?.criterion?.trim()))
  const pendingFocusRef = useRef<"instruction" | "criterion" | null>(null)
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
  const shouldShowInstruction = isInstructionOpen || Boolean(form.formState.errors.instruction)
  const shouldShowCriterion = isCriterionOpen || Boolean(form.formState.errors.criterion)
  const { setFocus } = form
  useEffect(() => {
    const fieldName = pendingFocusRef.current
    if (!fieldName) return
    pendingFocusRef.current = null
    setFocus(fieldName)
  }, [shouldShowInstruction, shouldShowCriterion, setFocus])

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
                    placeholder="např. Přivolání na píšťalku"
                    className="min-h-field rounded-field"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <StepDurationField
            control={form.control}
            setValue={form.setValue}
            isReadOnly={isReadOnly}
          />
          <StepOptionalFields
            control={form.control}
            isReadOnly={isReadOnly}
            shouldShowInstruction={shouldShowInstruction}
            shouldShowCriterion={shouldShowCriterion}
            onShowInstruction={() => {
              pendingFocusRef.current = "instruction"
              setInstructionOpen(true)
            }}
            onShowCriterion={() => {
              pendingFocusRef.current = "criterion"
              setCriterionOpen(true)
            }}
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
