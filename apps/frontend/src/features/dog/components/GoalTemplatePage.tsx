import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { QueryState } from "@/components/QueryState"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import type { Dog, DogGoal, GoalFormValues } from "@/features/dog/api/dogSchemas"
import {
  deleteGoalTemplate,
  goalTemplateKeys,
  goalTemplateQueryOptions,
  isTemplatableDiscipline,
  updateGoalTemplate,
  type GoalTemplateContent,
  type GoalTemplateDetail,
} from "@/features/dog/api/goalTemplates"

import { EditorSheet } from "./EditorSheet"
import { GoalForm } from "./GoalForm"
import { GoalSessionList } from "./GoalSessionList"
import type { SessionCommands } from "./sessionCommands"
import { SessionEditor } from "./SessionEditor"
import {
  addTemplateStep,
  addTemplateTraining,
  archiveTemplateTraining,
  contentToSessions,
  deleteTemplateStep,
  renameTemplateSession,
  reorderTemplateSteps,
  reorderTemplateTrainings,
  saveTemplateStep,
} from "./templatePlan"

export function GoalTemplatePage({ templateId }: { templateId: string }) {
  const template = useQuery(goalTemplateQueryOptions(templateId))
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-6">
      <QueryState
        isLoading={template.isLoading}
        error={template.error}
        onRetry={() => void template.refetch()}
        empty={null}
      >
        {template.data && <TemplateBody template={template.data} />}
      </QueryState>
    </div>
  )
}

function TemplateBody({ template }: { template: GoalTemplateDetail }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const contentRef = useRef(template.content)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isEditing, setEditing] = useState(false)
  const [isNewTrainingOpen, setNewTraining] = useState(false)
  const [title, setTitle] = useState("")
  const [titleError, setTitleError] = useState("")
  const [disciplines, setDisciplines] = useState([template.discipline])
  useEffect(() => {
    contentRef.current = template.content
  }, [template.content])

  const persist = async (
    content: GoalTemplateContent,
    meta?: { title: string; discipline: string },
  ) => {
    const updated = await updateGoalTemplate(template.id, {
      title: meta?.title ?? template.title,
      discipline: meta?.discipline ?? template.discipline,
      principle: content.principle ?? "",
      criterion: content.criterion ?? "",
      trainings: content.trainings,
    })
    contentRef.current = updated.content
    client.setQueryData(goalTemplateKeys.one(template.id), updated)
    await client.invalidateQueries({
      predicate: (query) =>
        query.queryKey.includes("goal-templates") && query.queryKey[1] !== "one",
    })
    return updated
  }

  const commands: SessionCommands = {
    saveStep: ({ sessionId: id, stepId, parentId, values }) =>
      persist(saveTemplateStep(contentRef.current, id, stepId, parentId, values)).then(
        () => undefined,
      ),
    reorderSteps: (id, ids) =>
      persist(reorderTemplateSteps(contentRef.current, id, ids)).then(() => undefined),
    deleteStep: (stepId) =>
      persist(deleteTemplateStep(contentRef.current, stepId)).then(() => undefined),
    renameSession: (id, nextTitle) =>
      persist(renameTemplateSession(contentRef.current, id, nextTitle)).then(() => undefined),
    addStep: (id, values) =>
      persist(addTemplateStep(contentRef.current, id, values)).then(() => undefined),
  }

  const saveMeta = useMutation({
    mutationFn: (values: GoalFormValues) => {
      if (!isTemplatableDiscipline(values.discipline)) {
        throw new Error("Nastav disciplínu jinou než Obecné.")
      }
      const principle = values.principle.trim()
      const criterion = values.criterion?.trim() ?? ""
      return persist(
        {
          ...contentRef.current,
          principle: principle.length > 0 ? principle : null,
          criterion: criterion.length > 0 ? criterion : null,
        },
        { title: values.title.trim(), discipline: values.discipline.trim() },
      )
    },
    onSuccess: () => {
      setEditing(false)
      toast.success("Změny jsou uložené")
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : ""
      toast.error(
        message.startsWith("Nastav")
          ? message
          : "Vzor se nepodařilo uložit. Zkontroluj název a disciplínu.",
      )
    },
  })
  const createTraining = useMutation({
    mutationFn: () => {
      const next = addTemplateTraining(contentRef.current, title.trim())
      return persist(next.content).then(() => next.id)
    },
    onSuccess: (id) => {
      setNewTraining(false)
      setTitle("")
      setSessionId(id)
    },
    onError: () => toast.error("Trénink se nepodařilo vytvořit. Zkus to znovu."),
  })
  const archiveTraining = useMutation({
    mutationFn: (id: string) => persist(archiveTemplateTraining(contentRef.current, id)),
    onSuccess: () => toast.success("Trénink byl odstraněn ze vzoru"),
    onError: () => toast.error("Trénink se nepodařilo odstranit."),
  })
  const reorderTrainings = useMutation({
    mutationFn: (ids: string[]) => persist(reorderTemplateTrainings(contentRef.current, ids)),
    onError: () => toast.error("Pořadí se nepodařilo uložit."),
  })
  const remove = useMutation({
    mutationFn: () => deleteGoalTemplate(template.id),
    onSuccess: async () => {
      await client.invalidateQueries({
        predicate: (query) => query.queryKey.includes("goal-templates"),
      })
      toast.success("Vzor je smazaný")
      void navigate({ to: "/templates" })
    },
    onError: () => toast.error("Vzor se nepodařilo smazat."),
  })

  const sessions = contentToSessions(template.id, template.content)
  const selected = sessions.find((session) => session.id === sessionId)
  const dog: Dog = {
    id: `template-${template.id}`,
    name: "Vzor",
    color: 1,
    ownerId: "template",
    isArchived: false,
    disciplines: [template.discipline],
    createdAt: template.updatedAt,
    updatedAt: template.updatedAt,
  }
  const goal: DogGoal = {
    id: template.id,
    dogId: dog.id,
    createdBy: { id: null, name: "Vzor" },
    title: template.title,
    discipline: template.discipline,
    principle: template.content.principle,
    criterion: template.content.criterion,
    deadline: null,
    status: "ACTIVE",
    order: 0,
    createdAt: template.updatedAt,
    updatedAt: template.updatedAt,
  }

  if (selected) {
    return (
      <SessionEditor
        key={selected.id}
        session={selected}
        sessions={sessions}
        dog={dog}
        goal={goal}
        isReadOnly={selected.isArchived}
        canSchedule={false}
        commands={commands}
        onBack={() => setSessionId(null)}
      />
    )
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusChip tone="accent">Vzor</StatusChip>
        <Button
          variant="outline"
          onClick={() => setEditing(true)}
        >
          <EditorIcon name="Edit" />
          Upravit vzor
        </Button>
      </div>
      <section className="space-y-1.5 rounded-card bg-accent p-4">
        <h2 className="text-label font-bold text-muted-foreground">Princip cíle</h2>
        <p className="leading-relaxed whitespace-pre-wrap">
          {template.content.principle?.trim()
            ? template.content.principle
            : "Princip zatím není doplněný."}
        </p>
      </section>
      {template.content.criterion && (
        <div className="flex items-start gap-2.5 rounded-field bg-secondary p-4">
          <span className="mt-0.5 shrink-0">
            <EditorIcon name="Target" />
          </span>
          <p className="text-sm whitespace-pre-wrap">Hotovo, když: {template.content.criterion}</p>
        </div>
      )}
      <GoalSessionList
        sessions={sessions}
        isReadOnly={false}
        isReordering={reorderTrainings.isPending}
        isArchiving={archiveTraining.isPending}
        isScheduleVisible={false}
        archiveDescription="Trénink zůstane ve vzoru jako archiv a při převzetí se nezkopíruje."
        emptyDescription="Každý trénink má vlastní kroky."
        onOpen={setSessionId}
        onReorder={(ids) => reorderTrainings.mutate(ids)}
        onArchive={(id) => archiveTraining.mutate(id)}
        onAdd={() => setNewTraining(true)}
      />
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
      <EditorSheet
        isOpen={isEditing}
        onOpenChange={(isOpen) => {
          if (!saveMeta.isPending) setEditing(isOpen)
        }}
        title="Upravit vzor"
        description={template.discipline}
      >
        <GoalForm
          key={template.updatedAt.toISOString()}
          disciplines={disciplines}
          onAddDiscipline={(name) =>
            setDisciplines((current) =>
              current.some((item) => item.toLowerCase() === name.toLowerCase())
                ? current
                : [...current, name],
            )
          }
          isDeadlineVisible={false}
          defaultValues={{
            title: template.title,
            discipline: template.discipline,
            principle: template.content.principle ?? "",
            criterion: template.content.criterion ?? "",
          }}
          isPending={saveMeta.isPending}
          onSubmit={(values) => saveMeta.mutate(values)}
          submitLabel="Uložit změny"
        />
      </EditorSheet>
      <EditorSheet
        isOpen={isNewTrainingOpen}
        onOpenChange={(isOpen) => {
          if (!createTraining.isPending) setNewTraining(isOpen)
        }}
        title="Nový trénink"
        description={template.title}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!title.trim() || title.trim().length > 100) {
              setTitleError("Zadej název o 1 až 100 znacích.")
              return
            }
            setTitleError("")
            createTraining.mutate()
          }}
        >
          <Label htmlFor="template-session-title">Název tréninku</Label>
          <Input
            id="template-session-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="min-h-field rounded-field"
            aria-describedby={titleError ? "template-session-title-error" : undefined}
          />
          {titleError && (
            <p
              id="template-session-title-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {titleError}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={createTraining.isPending}
          >
            {createTraining.isPending ? "Vytvářím…" : "Vytvořit trénink"}
          </Button>
        </form>
      </EditorSheet>
    </>
  )
}
