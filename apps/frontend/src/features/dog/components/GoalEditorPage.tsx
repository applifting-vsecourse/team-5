import { useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { EditorIcon } from "@/components/EditorIcon"
import { QueryState } from "@/components/QueryState"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"
import { useUnsavedChangesBlocker } from "@/hooks/useUnsavedChangesBlocker"
import { api } from "@/lib/api-client"
import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import type { GoalFormValues } from "@/features/dog/api/dogSchemas"
import { dogDetailQueryOptions, goalQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import {
  createGoalFromTemplate,
  dogGoalTemplatesQueryOptions,
  goalTemplateKeys,
} from "@/features/dog/api/goalTemplates"
import { setDogDiscipline } from "@/features/dog/api/setDogDiscipline"
import { createSession, dogPlanQueryOptions } from "@/features/dog/api/trainingEditor"
import { useCreateGoal } from "@/features/dog/hooks/useCreateGoal"
import { useUpdateGoal } from "@/features/dog/hooks/useUpdateGoal"

import { EditorSheet } from "./EditorSheet"
import { GoalForm } from "./GoalForm"
import { GoalSessionList } from "./GoalSessionList"
import { ReturnToRecordBanner } from "./ReturnToRecordBanner"
import { SaveGoalTemplateButton } from "./SaveGoalTemplateDialog"
import { SessionEditor } from "./SessionEditor"

/** Replace the editor with the record. history.back() lands on whatever was previous, not this record. */
function leavePlanForRecord(
  navigate: ReturnType<typeof useNavigate>,
  dogId: string,
  activityId: string,
) {
  void navigate({
    to: "/dogs/$dogId/activities/$activityId",
    params: { dogId, activityId },
    replace: true,
  })
}

function GoalShell({
  dogId,
  title,
  subtitle,
  children,
}: {
  dogId: string
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-6">
      <header className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0 rounded-field"
          aria-label="Zpět na cíle psa"
          onClick={() => {
            void navigate({ to: "/dogs/$dogId/goals", params: { dogId } })
          }}
        >
          <EditorIcon name="ChevL" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-page font-extrabold tracking-tight break-words">{title}</h1>
          <p className="text-label text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      {children}
    </div>
  )
}

export function NewGoalPage({
  dogId,
  currentUserId,
  isTrainer = false,
}: {
  dogId: string
  currentUserId?: string | null
  isTrainer?: boolean
}) {
  const client = useQueryClient()
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const templatesQuery = useQuery({
    ...dogGoalTemplatesQueryOptions(dogId),
    enabled: isTrainer,
  })
  const create = useCreateGoal(dogId)
  const navigate = useNavigate()
  const [isFormDirty, setFormDirty] = useState(false)
  const openGoal = (goalId: string) => {
    blocker.allowNextNavigation()
    setFormDirty(false)
    void navigate({
      to: "/dogs/$dogId/goals/$goalId",
      params: { dogId, goalId },
      replace: true,
    })
  }
  const applyTemplate = useMutation({
    mutationFn: (templateId: string) => createGoalFromTemplate(dogId, templateId),
    onSuccess: async (goal) => {
      client.setQueryData(dogKeys.goal(goal.id), goal)
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
        client.invalidateQueries({ queryKey: goalTemplateKeys.forDog(dogId) }),
      ])
      toast.success("Cíl je vytvořený ze vzoru")
      openGoal(goal.id)
    },
    onError: (error) => {
      toastApiError(error, "Cíl se ze vzoru nepodařilo vytvořit. Zkuste to prosím znovu.", {
        queryClient: client,
      })
    },
  })
  const hasUnsavedChanges = isFormDirty && !create.isPending && !applyTemplate.isPending
  const blocker = useUnsavedChangesBlocker(hasUnsavedChanges)
  const isOwner = Boolean(currentUserId && dogQuery.data?.ownerId === currentUserId)
  const addDiscipline = async (name: string) => {
    await setDogDiscipline(dogId, { name, isArchived: false })
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
      client.invalidateQueries({ queryKey: dogKeys.all }),
    ])
    toast.success(`Disciplína „${name}“ byla přidána`)
  }
  return (
    <GoalShell
      dogId={dogId}
      title="Cíle psa"
      subtitle={dogQuery.data?.name}
    >
      <QueryState
        isLoading={dogQuery.isLoading}
        error={dogQuery.error}
        onRetry={() => void dogQuery.refetch()}
        empty={null}
      >
        <EditorSheet
          isOpen={Boolean(dogQuery.data)}
          isDirty={hasUnsavedChanges}
          onOpenChange={(isOpen) => {
            if (!isOpen && !create.isPending && !applyTemplate.isPending) {
              blocker.allowNextNavigation()
              setFormDirty(false)
              void navigate({ to: "/dogs/$dogId/goals", params: { dogId } })
            }
          }}
          title="Nový cíl"
          description={dogQuery.data?.name ?? ""}
        >
          <GoalForm
            disciplines={dogQuery.data?.disciplines ?? []}
            isPending={create.isPending}
            isDisciplineFirst
            templates={isTrainer ? templatesQuery.data : undefined}
            onApplyTemplate={
              isTrainer ? (templateId) => applyTemplate.mutate(templateId) : undefined
            }
            isApplyingTemplate={applyTemplate.isPending}
            onDirtyChange={setFormDirty}
            submitLabel="Vytvořit cíl"
            onAddDiscipline={isOwner ? addDiscipline : undefined}
            onSubmit={async (values) => {
              const goal = await new Promise<{ id: string }>((resolve, reject) => {
                create.mutate(values, { onSuccess: resolve, onError: reject })
              })
              openGoal(goal.id)
            }}
          />
        </EditorSheet>
      </QueryState>
      <UnsavedChangesDialog
        isOpen={blocker.isBlocked}
        onCancel={blocker.reset}
        onDiscard={blocker.proceed}
      />
    </GoalShell>
  )
}

export function EditGoalPage({
  dogId,
  goalId,
  returnToActivityId,
  currentUserId,
  isTrainer = false,
  isNewTrainingRequested,
  onNewTrainingRequestHandled,
  selectedSessionId,
  onSessionChange,
  isScheduleRequested,
  onScheduleRequestHandled,
}: {
  dogId: string
  goalId: string
  returnToActivityId?: string
  currentUserId?: string | null
  isTrainer?: boolean
  isNewTrainingRequested?: boolean
  onNewTrainingRequestHandled?: () => void
  selectedSessionId?: string
  onSessionChange?: (id: string | undefined) => void
  isScheduleRequested?: boolean
  onScheduleRequestHandled?: () => void
}) {
  const dogQuery = useQuery(dogDetailQueryOptions(dogId))
  const goalQuery = useQuery(goalQueryOptions(goalId))
  const planQuery = useQuery(dogPlanQueryOptions(dogId))
  const client = useQueryClient()
  const navigate = useNavigate()
  const isOwner = Boolean(currentUserId && dogQuery.data?.ownerId === currentUserId)
  const addDiscipline = async (name: string) => {
    await setDogDiscipline(dogId, { name, isArchived: false })
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
      client.invalidateQueries({ queryKey: dogKeys.all }),
    ])
    toast.success(`Disciplína „${name}“ byla přidána`)
  }
  const [isEditing, setEditing] = useState(false)
  const [isGoalFormDirty, setGoalFormDirty] = useState(false)
  const [isSessionDirty, setSessionDirty] = useState(false)
  const [isNewTrainingOpen, setNewTraining] = useState(false)
  const [hasSavedChanges, setHasSavedChanges] = useState(false)
  const [title, setTitle] = useState("")
  const [titleError, setTitleError] = useState("")
  const [localSessionId, setLocalSessionId] = useState<string | null>(null)
  // URL-driven mode must not fall back to local state — otherwise "Zpět na cíl"
  // clears `?session=` while the editor stays open on a stale local id.
  const sessionId = onSessionChange ? selectedSessionId : (selectedSessionId ?? localSessionId)
  const setSessionId = (id: string | null) => {
    if (onSessionChange) onSessionChange(id ?? undefined)
    else setLocalSessionId(id)
  }
  const updateGoal = useUpdateGoal(dogId, goalId)
  const goal = goalQuery.data?.dogId === dogId ? goalQuery.data : undefined
  const membership = planQuery.data?.find((d) => d.goals.some((g) => g.id === goalId))
  const sessions = membership?.goals.find((g) => g.id === goalId)?.sessions ?? []
  const selected = sessions.find((s) => s.id === sessionId)
  const isReadOnly =
    goal?.status === "ARCHIVED" || goal?.status === "COMPLETED" || membership?.isArchived === true
  const refresh = () => client.invalidateQueries({ queryKey: dogKeys.all })
  const returnToRecord = () => {
    if (!returnToActivityId) return
    leavePlanForRecord(navigate, dogId, returnToActivityId)
  }
  const markPlanSaved = (shouldShowToast = false) => {
    setHasSavedChanges(true)
    if (!returnToActivityId) return
    void client.invalidateQueries({ queryKey: ["training-conversation", returnToActivityId] })
    if (shouldShowToast) {
      toast.success("Změny v plánu jsou uložené", {
        action: { label: "Zpět na záznam", onClick: returnToRecord },
      })
    }
  }
  const create = useMutation({
    mutationFn: () => createSession(goalId, title.trim()),
    onSuccess: async (session) => {
      await refresh()
      markPlanSaved(true)
      blocker.allowNextNavigation()
      setNewTraining(false)
      onNewTrainingRequestHandled?.()
      setTitle("")
      setSessionId(session.id)
    },
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo vytvořit. Zkus to znovu.", {
        queryClient: client,
      }),
  })
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put(`goals/${goalId}/sessions/order`, { json: { ids } }),
    onSuccess: async () => {
      await refresh()
      markPlanSaved(true)
    },
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })
  const archiveSession = useMutation({
    mutationFn: (sessionId: string) =>
      api.patch(`goal-trainings/${sessionId}`, { json: { isArchived: true } }),
    onSuccess: async () => {
      await refresh()
      markPlanSaved(false)
      toast.success("Trénink byl odstraněn z cíle")
    },
    onError: (error) =>
      toastApiError(error, "Trénink se nepodařilo odstranit.", { queryClient: client }),
  })
  const status = useMutation({
    mutationFn: (value: string) => api.patch(`goals/${goalId}`, { json: { status: value } }),
    onSuccess: async () => {
      await refresh()
      await client.invalidateQueries({ queryKey: weekKeys.all })
      markPlanSaved(true)
    },
    onError: (error) =>
      toastApiError(error, "Stav cíle se nepodařilo změnit.", { queryClient: client }),
  })
  const isNewTrainingSheetOpen = isNewTrainingOpen || isNewTrainingRequested === true
  const isNewTrainingDirty = isNewTrainingSheetOpen && title.trim().length > 0 && !create.isPending
  const hasUnsavedChanges =
    (isEditing && isGoalFormDirty && !updateGoal.isPending) ||
    isNewTrainingDirty ||
    (Boolean(selected) && isSessionDirty)
  const blocker = useUnsavedChangesBlocker(hasUnsavedChanges)
  const unsavedChangesDialog = (
    <UnsavedChangesDialog
      isOpen={blocker.isBlocked}
      onCancel={blocker.reset}
      onDiscard={blocker.proceed}
    />
  )
  const isGoalClosed = goal?.status === "ARCHIVED" || goal?.status === "COMPLETED"
  const schedulableSession = sessions.find((session) => !session.isArchived)
  // A failed update rejects into GoalForm, which keeps the values and marks
  // the fields the server refused.
  const save = async (values: GoalFormValues, shouldSchedule = false) => {
    await updateGoal.mutateAsync(values)
    try {
      await refresh()
      markPlanSaved(false)
      blocker.allowNextNavigation()
      setGoalFormDirty(false)
      setEditing(false)
      if (shouldSchedule && schedulableSession) {
        await navigate({
          to: "/dogs/$dogId/goals/$goalId",
          params: { dogId, goalId },
          search: {
            session: schedulableSession.id,
            naplanovat: true,
            ...(returnToActivityId ? { zaznam: returnToActivityId } : {}),
          },
          replace: true,
        })
      }
    } catch {
      /* The goal is saved; a failed refresh or navigation is not worth a toast. */
    }
  }
  const failure =
    dogQuery.error ??
    goalQuery.error ??
    planQuery.error ??
    (selectedSessionId && planQuery.isSuccess && !selected
      ? new Error("Tento trénink neexistuje nebo nepatří k tomuto cíli.")
      : !goalQuery.isLoading && !goal
        ? new Error("Tento cíl neexistuje nebo k němu nemáš přístup.")
        : null)
  if (selected && goal && dogQuery.data) {
    return (
      <>
        <SessionEditor
          key={selected.id}
          session={selected}
          sessions={sessions}
          dog={dogQuery.data}
          goal={goal}
          isReadOnly={isReadOnly || selected.isArchived}
          canSchedule={!isReadOnly && !selected.isArchived}
          viewerRole={isOwner ? "owner" : "trainer"}
          onBack={() => setSessionId(null)}
          isScheduleRequested={isScheduleRequested}
          onScheduleRequestHandled={onScheduleRequestHandled}
          hasSavedPlanChanges={hasSavedChanges}
          onPlanSaved={() => markPlanSaved(true)}
          onReturnToRecord={returnToActivityId ? returnToRecord : undefined}
          onDirtyChange={setSessionDirty}
        />
        {unsavedChangesDialog}
      </>
    )
  }
  return (
    <GoalShell
      dogId={dogId}
      title={goal?.title ?? "Cíl"}
      subtitle={goal ? `${dogQuery.data?.name ?? ""} · ${goal.discipline ?? "Obecné"}` : undefined}
    >
      <QueryState
        className="space-y-6"
        isLoading={dogQuery.isLoading || goalQuery.isLoading || planQuery.isLoading}
        error={failure}
        onRetry={() => {
          void dogQuery.refetch()
          void goalQuery.refetch()
          void planQuery.refetch()
        }}
        empty={null}
      >
        {goal && (
          <>
            {returnToActivityId && (
              <ReturnToRecordBanner
                hasSavedChanges={hasSavedChanges}
                onReturn={returnToRecord}
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusChip tone={isReadOnly ? "muted" : "accent"}>
                {goal.status === "COMPLETED"
                  ? "Splněný cíl"
                  : goal.status === "ARCHIVED"
                    ? "Archiv"
                    : "Aktivní cíl"}
              </StatusChip>
              <div className="flex flex-wrap gap-2">
                {isTrainer && (
                  <SaveGoalTemplateButton
                    goalId={goal.id}
                    goalTitle={goal.title}
                    discipline={goal.discipline}
                  />
                )}
                {!isReadOnly && (
                  <Button
                    variant="outline"
                    onClick={() => setEditing(true)}
                  >
                    <EditorIcon name="Edit" />
                    Upravit cíl
                  </Button>
                )}
              </div>
            </div>
            {goal.principle?.trim() && (
              <section className="space-y-1.5 rounded-card bg-accent p-4">
                <h2 className="text-label font-bold text-muted-foreground">Princip cíle</h2>
                <p className="leading-relaxed whitespace-pre-wrap">{goal.principle}</p>
              </section>
            )}
            {goal.criterion && (
              <div className="flex items-start gap-2.5 rounded-field bg-secondary p-4">
                <span className="mt-0.5 shrink-0">
                  <EditorIcon name="Target" />
                </span>
                <p className="text-sm whitespace-pre-wrap">Hotovo, když: {goal.criterion}</p>
              </div>
            )}
            {goal.deadline && (
              <p className="text-sm text-muted-foreground">
                Termín: {new Date(`${goal.deadline}T12:00:00`).toLocaleDateString("cs-CZ")}
              </p>
            )}
            <GoalSessionList
              sessions={sessions}
              isReadOnly={isReadOnly}
              isReordering={reorder.isPending}
              isArchiving={archiveSession.isPending}
              onOpen={setSessionId}
              onReorder={(ids) => reorder.mutate(ids)}
              onArchive={(id) => archiveSession.mutate(id)}
              onAdd={() => setNewTraining(true)}
            />
            {!isReadOnly && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Button
                  variant="outline"
                  disabled={status.isPending}
                  onClick={() => status.mutate("COMPLETED")}
                >
                  Označit cíl jako splněný
                </Button>
                <Button
                  variant="ghost"
                  disabled={status.isPending}
                  onClick={() => status.mutate("ARCHIVED")}
                >
                  Archivovat cíl
                </Button>
              </div>
            )}
            {isReadOnly && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Tento cíl je uzavřený. Tréninky a záznamy zůstávají dostupné ke čtení.
                </p>
                {isGoalClosed && (
                  <Button
                    variant="outline"
                    disabled={status.isPending}
                    onClick={() => status.mutate("ACTIVE")}
                  >
                    Vrátit mezi aktivní
                  </Button>
                )}
              </div>
            )}
            <EditorSheet
              isOpen={isEditing}
              isDirty={isGoalFormDirty && !updateGoal.isPending}
              onOpenChange={(isOpen) => {
                if (!updateGoal.isPending) {
                  if (!isOpen) setGoalFormDirty(false)
                  setEditing(isOpen)
                }
              }}
              title="Upravit cíl"
              description={`${dogQuery.data?.name} · ${goal.discipline ?? "Obecné"}`}
            >
              <GoalForm
                key={goal.updatedAt.toISOString()}
                disciplines={dogQuery.data?.disciplines ?? []}
                onAddDiscipline={isOwner ? addDiscipline : undefined}
                onDirtyChange={setGoalFormDirty}
                defaultValues={{
                  title: goal.title,
                  discipline: goal.discipline ?? "",
                  principle: goal.principle ?? "",
                  criterion: goal.criterion ?? "",
                  deadline: goal.deadline ?? "",
                }}
                isPending={updateGoal.isPending}
                onSubmit={(values) => save(values)}
                onSubmitAndSchedule={
                  schedulableSession ? (values) => save(values, true) : undefined
                }
                submitLabel="Uložit změny"
              />
            </EditorSheet>
            <EditorSheet
              isOpen={isNewTrainingSheetOpen}
              isDirty={isNewTrainingDirty}
              onOpenChange={(isOpen) => {
                if (!create.isPending) {
                  setNewTraining(isOpen)
                  if (!isOpen) {
                    setTitle("")
                    setTitleError("")
                    blocker.allowNextNavigation()
                    onNewTrainingRequestHandled?.()
                  }
                }
              }}
              title="Nový trénink"
              description={goal.title}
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
                  create.mutate()
                }}
              >
                <Label htmlFor="session-title">Název tréninku</Label>
                <Input
                  id="session-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="min-h-field rounded-field"
                  aria-describedby={titleError ? "session-title-error" : undefined}
                />
                {titleError && (
                  <p
                    id="session-title-error"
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
                  disabled={create.isPending}
                >
                  {create.isPending ? "Vytvářím…" : "Vytvořit trénink"}
                </Button>
              </form>
            </EditorSheet>
          </>
        )}
      </QueryState>
      {unsavedChangesDialog}
    </GoalShell>
  )
}
