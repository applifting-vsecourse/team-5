import { useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useBlocker, useNavigate } from "@tanstack/react-router"
import { ChevronDown, ChevronUp } from "lucide-react"
import { toast } from "sonner"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { QueryState } from "@/components/QueryState"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useDesktop } from "@/hooks/useDesktop"

import {
  deleteGoalTemplate,
  goalTemplateQueryOptions,
  isTemplatableDiscipline,
  updateGoalTemplate,
  type GoalTemplateContent,
  type GoalTemplateDetail,
} from "@/features/dog/api/goalTemplates"

type Draft = {
  title: string
  discipline: string
  principle: string
  criterion: string
  trainings: GoalTemplateContent["trainings"]
}

function blank(value: string | null | undefined): string {
  return value ?? ""
}

function toDraft(template: GoalTemplateDetail): Draft {
  return {
    title: template.title,
    discipline: template.discipline,
    principle: blank(template.content.principle),
    criterion: blank(template.content.criterion),
    trainings: template.content.trainings.map((training) => ({
      ...training,
      steps: training.steps.map((step) => ({
        ...step,
        instruction: blank(step.instruction),
        criterion: blank(step.criterion),
        subSteps: step.subSteps.map((subStep) => ({
          ...subStep,
          instruction: blank(subStep.instruction),
          criterion: blank(subStep.criterion),
        })),
      })),
    })),
  }
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= items.length) return items
  const next = items.slice()
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item!)
  return next
}

export function GoalTemplatePage({ templateId }: { templateId: string }) {
  const template = useQuery(goalTemplateQueryOptions(templateId))
  const isDesktop = useDesktop()

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-6">
      <QueryState
        isLoading={template.isLoading}
        error={template.error}
        onRetry={() => void template.refetch()}
        empty={null}
      >
        {template.data && (
          <TemplateBody
            key={template.data.updatedAt.toISOString()}
            template={template.data}
            isDesktop={isDesktop}
          />
        )}
      </QueryState>
    </div>
  )
}

function TemplateBody({
  template,
  isDesktop,
}: {
  template: GoalTemplateDetail
  isDesktop: boolean
}) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const [draft, setDraft] = useState(() => toDraft(template))
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(template)))
  const isLeaving = useRef(false)
  const isDirty = isDesktop && JSON.stringify(draft) !== saved
  const blocker = useBlocker({
    shouldBlockFn: () => isDirty && !isLeaving.current,
    withResolver: true,
    enableBeforeUnload: () => isDirty && !isLeaving.current,
  })
  const save = useMutation({
    mutationFn: () =>
      updateGoalTemplate(template.id, {
        title: draft.title.trim(),
        discipline: draft.discipline.trim(),
        principle: draft.principle,
        criterion: draft.criterion,
        trainings: draft.trainings,
      }),
    onSuccess: async (updated) => {
      const next = toDraft(updated)
      setDraft(next)
      setSaved(JSON.stringify(next))
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success("Vzor je uložený")
    },
    onError: () => {
      toast.error("Vzor se nepodařilo uložit. Zkontroluj název a disciplínu.")
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteGoalTemplate(template.id),
    onSuccess: async () => {
      isLeaving.current = true
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success("Vzor je smazaný")
      void navigate({ to: "/templates" })
    },
    onError: () => toast.error("Vzor se nepodařilo smazat."),
  })

  const submit = () => {
    if (!draft.title.trim() || draft.title.trim().length > 100) {
      toast.error("Zadej název o 1 až 100 znacích.")
      return
    }
    if (!isTemplatableDiscipline(draft.discipline) || draft.discipline.trim().length > 60) {
      toast.error("Nastav disciplínu jinou než Obecné.")
      return
    }
    if (draft.trainings.some((training) => !training.title.trim())) {
      toast.error("Každý trénink potřebuje název.")
      return
    }
    const steps = draft.trainings.flatMap((training) => training.steps)
    if (
      steps.some((step) => !step.title.trim() || step.subSteps.some((sub) => !sub.title.trim()))
    ) {
      toast.error("Každý krok potřebuje název.")
      return
    }
    save.mutate()
  }

  return (
    <>
      <header className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0 rounded-field"
          aria-label="Zpět na vzory"
          onClick={() => void navigate({ to: "/templates" })}
        >
          <EditorIcon name="ChevL" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-page font-extrabold tracking-tight break-words">{template.title}</h1>
          <p className="text-label text-muted-foreground">{template.discipline}</p>
        </div>
      </header>

      {isDesktop ? (
        <TemplateEditor
          draft={draft}
          onChange={setDraft}
          isSaving={save.isPending}
          onSave={submit}
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Úpravy obsahu jsou na počítači.</p>
          <TemplateReadOnly content={template.content} />
        </>
      )}

      <ConfirmDestructiveDialog
        title={`Smazat vzor „${template.title}“?`}
        description="Cíle, které z něj už vznikly, zůstanou beze změny."
        confirmLabel="Smazat vzor"
        onConfirm={() => remove.mutate()}
        trigger={
          <Button
            type="button"
            variant="outline"
            disabled={remove.isPending}
          >
            Smazat vzor
          </Button>
        }
      />

      <AlertDialog open={blocker.status === "blocked"}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Neuložené změny</AlertDialogTitle>
            <AlertDialogDescription>
              Odejít bez uložení? Rozpracovaný vzor se zahodí.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => blocker.status === "blocked" && blocker.reset()}>
              Zůstat
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => blocker.status === "blocked" && blocker.proceed()}>
              Odejít
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function TemplateReadOnly({ content }: { content: GoalTemplateContent }) {
  return (
    <div className="space-y-4">
      {content.principle && (
        <section>
          <h2 className="text-label font-bold">Princip</h2>
          <p className="whitespace-pre-wrap">{content.principle}</p>
        </section>
      )}
      {content.criterion && (
        <section>
          <h2 className="text-label font-bold">Hotovo, když…</h2>
          <p className="whitespace-pre-wrap">{content.criterion}</p>
        </section>
      )}
      {content.trainings.map((training, trainingIndex) => (
        <section
          key={`${training.title}-${trainingIndex}`}
          className="space-y-2 rounded-card border border-border bg-card p-4"
        >
          <h2 className="font-bold">{training.title}</h2>
          <ol className="space-y-3">
            {training.steps.map((step, stepIndex) => (
              <li key={`${step.title}-${stepIndex}`}>
                <p className="font-semibold">
                  {stepIndex + 1}. {step.title}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · {step.durationMinutes} min
                  </span>
                </p>
                {step.instruction && (
                  <p className="text-sm whitespace-pre-wrap">{step.instruction}</p>
                )}
                {step.criterion && (
                  <p className="text-sm text-muted-foreground">Hotovo, když: {step.criterion}</p>
                )}
                {step.subSteps.length > 0 && (
                  <ul className="mt-2 space-y-2 border-l border-border pl-3">
                    {step.subSteps.map((subStep, subIndex) => (
                      <li key={`${subStep.title}-${subIndex}`}>
                        <p className="text-sm font-semibold">{subStep.title}</p>
                        {subStep.instruction && (
                          <p className="text-sm whitespace-pre-wrap">{subStep.instruction}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

function TemplateEditor({
  draft,
  onChange,
  isSaving,
  onSave,
}: {
  draft: Draft
  onChange: (draft: Draft) => void
  isSaving: boolean
  onSave: () => void
}) {
  const setTraining = (index: number, training: Draft["trainings"][number]) => {
    onChange({
      ...draft,
      trainings: draft.trainings.map((item, itemIndex) => (itemIndex === index ? training : item)),
    })
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSave()
      }}
    >
      <Field
        id="template-title"
        label="Název"
        value={draft.title}
        maxLength={100}
        onChange={(title) => onChange({ ...draft, title })}
      />
      <Field
        id="template-discipline"
        label="Disciplína"
        value={draft.discipline}
        maxLength={60}
        onChange={(discipline) => onChange({ ...draft, discipline })}
      />
      <div className="space-y-2">
        <Label htmlFor="template-principle">Princip</Label>
        <Textarea
          id="template-principle"
          value={draft.principle}
          maxLength={2000}
          className="min-h-field rounded-field"
          onChange={(event) => onChange({ ...draft, principle: event.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="template-criterion">Hotovo, když…</Label>
        <Textarea
          id="template-criterion"
          value={draft.criterion}
          maxLength={1000}
          className="min-h-20 rounded-field"
          onChange={(event) => onChange({ ...draft, criterion: event.target.value })}
        />
      </div>
      <section className="space-y-3">
        <h2 className="text-label font-bold">Tréninky</h2>
        {draft.trainings.map((training, trainingIndex) => (
          <div
            key={trainingIndex}
            className="space-y-3 rounded-card border border-border bg-card p-4"
          >
            <div className="flex gap-2">
              <Input
                aria-label={`Název tréninku ${trainingIndex + 1}`}
                value={training.title}
                maxLength={100}
                className="min-h-field rounded-field"
                onChange={(event) =>
                  setTraining(trainingIndex, { ...training, title: event.target.value })
                }
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Posunout trénink výš"
                disabled={trainingIndex === 0}
                onClick={() =>
                  onChange({ ...draft, trainings: moveItem(draft.trainings, trainingIndex, -1) })
                }
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Posunout trénink níž"
                disabled={trainingIndex === draft.trainings.length - 1}
                onClick={() =>
                  onChange({ ...draft, trainings: moveItem(draft.trainings, trainingIndex, 1) })
                }
              >
                <ChevronDown />
              </Button>
            </div>
            <ol className="space-y-3">
              {training.steps.map((step, stepIndex) => (
                <li
                  key={stepIndex}
                  className="space-y-2"
                >
                  <div className="flex gap-2">
                    <Input
                      aria-label={`Název kroku ${stepIndex + 1}`}
                      value={step.title}
                      maxLength={100}
                      className="min-h-field rounded-field"
                      onChange={(event) =>
                        setTraining(trainingIndex, {
                          ...training,
                          steps: training.steps.map((item, itemIndex) =>
                            itemIndex === stepIndex ? { ...item, title: event.target.value } : item,
                          ),
                        })
                      }
                    />
                    <Input
                      aria-label={`Délka kroku ${stepIndex + 1} v minutách`}
                      type="number"
                      min={0}
                      max={480}
                      value={step.durationMinutes}
                      className="min-h-field w-24 rounded-field"
                      onChange={(event) =>
                        setTraining(trainingIndex, {
                          ...training,
                          steps: training.steps.map((item, itemIndex) =>
                            itemIndex === stepIndex
                              ? { ...item, durationMinutes: Number(event.target.value) }
                              : item,
                          ),
                        })
                      }
                    />
                  </div>
                  <Textarea
                    aria-label={`Instrukce kroku ${stepIndex + 1}`}
                    value={step.instruction ?? ""}
                    maxLength={2000}
                    className="min-h-field rounded-field"
                    onChange={(event) =>
                      setTraining(trainingIndex, {
                        ...training,
                        steps: training.steps.map((item, itemIndex) =>
                          itemIndex === stepIndex
                            ? { ...item, instruction: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Posunout krok ${stepIndex + 1} výš`}
                      disabled={stepIndex === 0}
                      onClick={() =>
                        setTraining(trainingIndex, {
                          ...training,
                          steps: moveItem(training.steps, stepIndex, -1),
                        })
                      }
                    >
                      Výš
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Posunout krok ${stepIndex + 1} níž`}
                      disabled={stepIndex === training.steps.length - 1}
                      onClick={() =>
                        setTraining(trainingIndex, {
                          ...training,
                          steps: moveItem(training.steps, stepIndex, 1),
                        })
                      }
                    >
                      Níž
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setTraining(trainingIndex, {
                          ...training,
                          steps: training.steps.filter((_, itemIndex) => itemIndex !== stepIndex),
                        })
                      }
                    >
                      Odebrat krok
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setTraining(trainingIndex, {
                    ...training,
                    steps: [
                      ...training.steps,
                      {
                        title: "",
                        durationMinutes: 0,
                        instruction: "",
                        criterion: "",
                        subSteps: [],
                      },
                    ],
                  })
                }
              >
                Přidat krok
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange({
                    ...draft,
                    trainings: draft.trainings.filter(
                      (_, itemIndex) => itemIndex !== trainingIndex,
                    ),
                  })
                }
              >
                Odebrat trénink
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange({ ...draft, trainings: [...draft.trainings, { title: "", steps: [] }] })
          }
        >
          Přidat trénink
        </Button>
      </section>
      <Button
        type="submit"
        size="lg"
        className="min-h-11 w-full"
        disabled={isSaving}
      >
        {isSaving ? "Ukládám…" : "Uložit"}
      </Button>
    </form>
  )
}

function Field({
  id,
  label,
  value,
  maxLength,
  onChange,
}: {
  id: string
  label: string
  value: string
  maxLength: number
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        maxLength={maxLength}
        className="min-h-field rounded-field"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
