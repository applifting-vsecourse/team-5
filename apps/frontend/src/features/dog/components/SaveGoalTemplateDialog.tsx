import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

import {
  disciplineGoalTemplatesQueryOptions,
  isTemplatableDiscipline,
  sameDiscipline,
  saveGoalTemplate,
} from "@/features/dog/api/goalTemplates"

const NEW_TEMPLATE = "new"

export function SaveGoalTemplateButton({
  goalId,
  goalTitle,
  discipline,
}: {
  goalId: string
  goalTitle: string
  discipline: string | null | undefined
}) {
  const [isOpen, setOpen] = useState(false)
  const canSave = isTemplatableDiscipline(discipline)

  if (!canSave) {
    return (
      <div className="space-y-1">
        <Button
          type="button"
          variant="outline"
          disabled
          aria-describedby="save-template-hint"
        >
          Uložit jako vzor
        </Button>
        <p
          id="save-template-hint"
          className="text-sm text-muted-foreground"
        >
          Nastav cíli disciplínu
        </p>
      </div>
    )
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
      >
        Uložit jako vzor
      </Button>
      <SaveGoalTemplateDialog
        goalId={goalId}
        goalTitle={goalTitle}
        discipline={discipline?.trim() ?? ""}
        isOpen={isOpen}
        onOpenChange={setOpen}
      />
    </>
  )
}

function SaveGoalTemplateDialog({
  goalId,
  goalTitle,
  discipline,
  isOpen,
  onOpenChange,
}: {
  goalId: string
  goalTitle: string
  discipline: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogContent>
        {isOpen && (
          <SaveGoalTemplateForm
            goalId={goalId}
            goalTitle={goalTitle}
            discipline={discipline}
            onSaved={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function SaveGoalTemplateForm({
  goalId,
  goalTitle,
  discipline,
  onSaved,
}: {
  goalId: string
  goalTitle: string
  discipline: string
  onSaved: () => void
}) {
  const client = useQueryClient()
  const templates = useQuery(disciplineGoalTemplatesQueryOptions(discipline))
  const [title, setTitle] = useState(goalTitle)
  const [choice, setChoice] = useState(NEW_TEMPLATE)
  const [error, setError] = useState<string | null>(null)
  const existing = (templates.data ?? []).filter((item) =>
    sameDiscipline(item.discipline, discipline),
  )
  const replaceId = choice === NEW_TEMPLATE ? undefined : choice

  const save = useMutation({
    mutationFn: () =>
      saveGoalTemplate(goalId, {
        title: title.trim(),
        replaceTemplateId: replaceId,
      }),
    onSuccess: async () => {
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success(replaceId ? "Vzor je nahrazený" : "Vzor je uložený")
      onSaved()
    },
    onError: () => {
      toast.error("Vzor se nepodařilo uložit. Zkuste to prosím znovu.")
    },
  })

  const submit = () => {
    const trimmed = title.trim()
    if (!trimmed || trimmed.length > 100) {
      setError("Zadej název o 1 až 100 znacích.")
      return
    }
    const clash = existing.find(
      (item) => sameDiscipline(item.title, trimmed) && item.id !== replaceId,
    )
    if (clash) {
      setChoice(clash.id)
      setError(`Vzor „${clash.title}“ už v téhle disciplíně je. Potvrď jeho nahrazení.`)
      return
    }
    setError(null)
    save.mutate()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Uložit jako vzor</DialogTitle>
        <DialogDescription>
          Vzor zůstane tobě i po ukončení spolupráce. Jméno psa se do něj neukládá.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="template-title">Název vzoru</Label>
          <Input
            id="template-title"
            value={title}
            maxLength={100}
            className="min-h-field rounded-field"
            onChange={(event) => {
              setTitle(event.target.value)
              setError(null)
            }}
          />
        </div>
        <RadioGroup
          value={choice}
          onValueChange={(value) => {
            setChoice(value)
            setError(null)
          }}
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem
              id="template-choice-new"
              value={NEW_TEMPLATE}
            />
            <Label
              htmlFor="template-choice-new"
              className="font-normal"
            >
              Nový vzor
            </Label>
          </div>
          {existing.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2"
            >
              <RadioGroupItem
                id={`template-choice-${item.id}`}
                value={item.id}
              />
              <Label
                htmlFor={`template-choice-${item.id}`}
                className="font-normal"
              >
                Nahradit: {item.title}
              </Label>
            </div>
          ))}
        </RadioGroup>
        {error && (
          <p
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button
          type="button"
          size="lg"
          disabled={save.isPending || templates.isLoading}
          onClick={submit}
        >
          {save.isPending ? "Ukládám…" : "Uložit vzor"}
        </Button>
      </DialogFooter>
    </>
  )
}
