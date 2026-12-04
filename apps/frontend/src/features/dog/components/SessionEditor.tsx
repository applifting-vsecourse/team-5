import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  GitBranch,
  MoreHorizontal,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api-client"
import { toastApiError } from "@/lib/api-errors"
import { dogColorClass } from "@/lib/dogColors"
import { dogKeys } from "@/lib/dogKeys"
import { cn } from "@/lib/utils"
import { weekKeys } from "@/lib/weekKeys"

import {
  exerciseFormSchema,
  type Dog,
  type DogGoal,
  type ExerciseFormValues,
  type PlanBlock,
} from "@/features/dog/api/dogSchemas"
import { deletePlanBlock, updatePlanBlock } from "@/features/dog/api/savePlanBlock"
import { stepTemplates, type TrainingSession } from "@/features/dog/api/trainingEditor"
import { walkOrder } from "@/features/dog/lib/stepOrder"

import { EditorSheet } from "./EditorSheet"
import { ReturnToRecordBanner } from "./ReturnToRecordBanner"
import type { SessionCommands } from "./sessionCommands"
import { SessionOwnerPreview } from "./SessionOwnerPreview"
import { SessionScheduleSheet } from "./SessionScheduleSheet"
import { StepLibraryScreen } from "./StepLibraryScreen"
import { TrainingPreview } from "./TrainingPreview"

const DURATION_PRESETS = [2, 5, 10, 15] as const

type StepRowProps = {
  step: PlanBlock
  index: number
  isReadOnly: boolean
  isBusy: boolean
  canDrag: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEdit: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onAddSubStep?: () => void
  onDelete: () => void
}

// Sub-steps stay outside SortableContext; only roots register with dnd-kit (#67).
function StepRow(props: StepRowProps) {
  if (props.step.parentId) return <StaticStepRow {...props} />
  return <SortableStepRow {...props} />
}

function SortableStepRow(props: StepRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.step.id,
    disabled: props.isReadOnly || props.isBusy || !props.canDrag,
  })
  return (
    <StepRowView
      {...props}
      setNodeRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      isDragging={isDragging}
      dragHandle={{ attributes, listeners }}
    />
  )
}

function StaticStepRow(props: StepRowProps) {
  return <StepRowView {...props} />
}

function StepRowView({
  step,
  index,
  isReadOnly,
  isBusy,
  canDrag,
  canMoveUp,
  canMoveDown,
  onEdit,
  onMoveUp,
  onMoveDown,
  onAddSubStep,
  onDelete,
  setNodeRef,
  style,
  isDragging,
  dragHandle,
}: StepRowProps & {
  setNodeRef?: (node: HTMLElement | null) => void
  style?: CSSProperties
  isDragging?: boolean
  dragHandle?: {
    attributes: ReturnType<typeof useSortable>["attributes"]
    listeners: ReturnType<typeof useSortable>["listeners"]
  }
}) {
  const isSubStep = Boolean(step.parentId)
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col gap-2 rounded-card border border-border bg-card px-2.5 py-2.5 sm:px-3",
        isSubStep && "ml-6 border-dashed",
        isDragging && "z-10 opacity-60",
      )}
    >
      <div className="flex items-start gap-1.5 sm:gap-2">
        {!isReadOnly && canDrag && dragHandle && (
          <button
            type="button"
            {...dragHandle.attributes}
            {...dragHandle.listeners}
            aria-label={`Přetáhnout krok ${step.title}`}
            className="-ml-1 flex min-h-touch min-w-touch touch-none items-center justify-center rounded-field sm:ml-0"
            disabled={isBusy}
          >
            <EditorIcon name="Grip" />
          </button>
        )}
        {isSubStep ? (
          <span
            className="mt-1.5 flex size-7 shrink-0 items-center justify-center text-muted-foreground"
            aria-hidden
          >
            →
          </span>
        ) : (
          <span
            className={cn(
              "mt-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-extrabold text-dog-foreground",
              dogColorClass((index % 6) + 1),
            )}
          >
            {index + 1}
          </span>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="min-h-touch min-w-0 flex-1 space-y-1 rounded-field py-1 text-left"
          aria-label={`${isReadOnly ? "Zobrazit" : "Upravit"} krok ${step.title}`}
        >
          <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-sm font-bold break-words">{step.title}</span>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
              <EditorIcon name="Clock" />
              {step.durationMinutes ?? 0} min
            </span>
          </span>
          {step.criterion ? (
            <span className="flex items-start gap-1 text-label text-muted-foreground">
              <EditorIcon name="Target" />
              <span className="line-clamp-1">Kritérium: {step.criterion}</span>
            </span>
          ) : step.instruction ? (
            <span className="line-clamp-1 block text-label text-muted-foreground">
              {step.instruction}
            </span>
          ) : null}
        </button>
        {!isReadOnly && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-field"
                disabled={isBusy}
                aria-label={`Akce pro krok ${step.title}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="min-h-touch"
                onSelect={onEdit}
              >
                <Pencil className="size-4" />
                Upravit krok
              </DropdownMenuItem>
              {!isSubStep && onAddSubStep && (
                <DropdownMenuItem
                  className="min-h-touch"
                  disabled={isBusy}
                  onSelect={onAddSubStep}
                >
                  <GitBranch className="size-4" />
                  Přidat dílčí krok
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="min-h-touch"
                disabled={isBusy || !canMoveUp}
                onSelect={onMoveUp}
              >
                <ChevronUp className="size-4" />
                Posunout nahoru
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-touch"
                disabled={isBusy || !canMoveDown}
                onSelect={onMoveDown}
              >
                <ChevronDown className="size-4" />
                Posunout dolů
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="min-h-touch"
                variant="destructive"
                disabled={isBusy}
                onSelect={onDelete}
              >
                <Trash2 className="size-4" />
                Odebrat krok…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  )
}

function StepForm({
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
          <FormField
            control={form.control}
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
                          form.setValue("durationMinutes", preset, {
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
          {shouldShowInstruction && (
            <FormField
              control={form.control}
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
              control={form.control}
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
                  onClick={() => {
                    pendingFocusRef.current = "instruction"
                    setInstructionOpen(true)
                  }}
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
                  onClick={() => {
                    pendingFocusRef.current = "criterion"
                    setCriterionOpen(true)
                  }}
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

export function SessionEditor({
  session,
  sessions,
  dog,
  goal,
  isReadOnly,
  canSchedule = !isReadOnly,
  viewerRole = "trainer",
  onBack,
  isScheduleRequested,
  onScheduleRequestHandled,
  hasSavedPlanChanges = false,
  onPlanSaved,
  onReturnToRecord,
  onDirtyChange,
  commands,
}: {
  session: TrainingSession
  sessions: TrainingSession[]
  dog: Dog
  goal: DogGoal
  isReadOnly: boolean
  canSchedule?: boolean
  viewerRole?: "owner" | "trainer"
  onBack: () => void
  isScheduleRequested?: boolean
  onScheduleRequestHandled?: () => void
  hasSavedPlanChanges?: boolean
  onPlanSaved?: () => void
  onReturnToRecord?: () => void
  onDirtyChange?: (isDirty: boolean) => void
  commands?: SessionCommands
}) {
  const client = useQueryClient()
  const principleId = useId()
  const [step, setStep] = useState<PlanBlock | "new" | null>(null)
  const [isStepDirty, setStepDirty] = useState(false)
  const [parentForNew, setParentForNew] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<PlanBlock | null>(null)
  const [isLibraryOpen, setLibrary] = useState(false)
  const [isPreviewOpen, setPreview] = useState(false)
  const [isScheduleOpen, setSchedule] = useState(false)
  const [isRenaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(session.title)
  const [selected, setSelected] = useState<string[]>([])
  const [isLibraryBusy, setLibraryBusy] = useState(false)
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null)
  const libraryLock = useRef(false)
  const [libraryError, setLibraryError] = useState<string | null>(null)
  const [isPrincipleOpen, setPrincipleOpen] = useState(false)
  const [desktopPanel, setDesktopPanel] = useState<"library" | "preview">(() =>
    !isReadOnly && session.steps.length === 0 ? "library" : "preview",
  )
  const refresh = async () => {
    if (commands) return
    await Promise.all([
      client.invalidateQueries({ queryKey: dogKeys.all }),
      client.invalidateQueries({ queryKey: weekKeys.all }),
    ])
  }
  const save = useMutation({
    mutationFn: async (values: ExerciseFormValues) => {
      if (commands) {
        await commands.saveStep({
          sessionId: session.id,
          stepId: step && step !== "new" ? step.id : null,
          parentId: parentForNew,
          values,
        })
        return
      }
      if (step && step !== "new") await updatePlanBlock(step.id, values)
      else {
        await api.post(`goal-trainings/${session.id}/steps`, {
          json: { ...values, ...(parentForNew ? { parentId: parentForNew } : {}) },
        })
      }
    },
    onSuccess: async () => {
      await refresh()
      setStepDirty(false)
      setStep(null)
      setParentForNew(null)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Krok se nepodařilo uložit. Změny zůstaly ve formuláři.", {
        queryClient: client,
      }),
  })
  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      if (commands) {
        await commands.reorderSteps(session.id, ids)
        return
      }
      await api.put(`goal-trainings/${session.id}/steps/order`, { json: { ids } })
    },
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pořadí se nepodařilo uložit.", { queryClient: client }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => (commands ? commands.deleteStep(id) : deletePlanBlock(id)),
    onSuccess: async (_data, deletedId) => {
      await refresh()
      setDeleting(null)
      if (step && step !== "new" && step.id === deletedId) {
        setStepDirty(false)
        setStep(null)
      }
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Krok se nepodařilo odebrat.", { queryClient: client }),
  })
  const rename = useMutation({
    mutationFn: async () => {
      if (commands) {
        await commands.renameSession(session.id, title.trim())
        return
      }
      await api.patch(`goal-trainings/${session.id}`, { json: { title: title.trim() } })
    },
    onSuccess: async () => {
      await refresh()
      setRenaming(false)
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Název se nepodařilo uložit.", { queryClient: client }),
  })
  const pause = useMutation({
    mutationFn: async () => {
      const values = {
        title: "Pauza",
        instruction: "Nech psa odpočinout a nabídni mu vodu.",
        criterion: "Pes je připravený pokračovat.",
        durationMinutes: 2,
      }
      if (commands) {
        await commands.addStep(session.id, values)
        return
      }
      await api.post(`goal-trainings/${session.id}/steps`, { json: values })
    },
    onSuccess: async () => {
      await refresh()
      onPlanSaved?.()
    },
    onError: (error) =>
      toastApiError(error, "Pauzu se nepodařilo přidat.", { queryClient: client }),
  })
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const blocks = session.steps
  const roots = blocks.filter((block) => !block.parentId)
  const isBusy =
    save.isPending || remove.isPending || reorder.isPending || pause.isPending || isLibraryBusy
  const isRenameDirty = isRenaming && title !== session.title
  const hasUnsavedChanges =
    (step !== null && isStepDirty && !save.isPending) || (isRenameDirty && !rename.isPending)
  useEffect(() => {
    onDirtyChange?.(hasUnsavedChanges)
    return () => {
      onDirtyChange?.(false)
    }
  }, [hasUnsavedChanges, onDirtyChange])
  const siblingsOf = (block: PlanBlock) =>
    blocks.filter((item) => (item.parentId ?? null) === (block.parentId ?? null))
  const moveSibling = (block: PlanBlock, delta: number) => {
    if (isReadOnly || isBusy) return
    const siblings = siblingsOf(block)
    const from = siblings.findIndex((item) => item.id === block.id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= siblings.length) return
    reorder.mutate(arrayMove(siblings, from, to).map((item) => item.id))
  }
  const drag = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = roots.findIndex((s) => s.id === active.id)
    const to = roots.findIndex((s) => s.id === over.id)
    if (from < 0 || to < 0) return
    reorder.mutate(arrayMove(roots, from, to).map((s) => s.id))
  }
  const openNew = (parentId: string | null = null) => {
    setParentForNew(parentId)
    setStep("new")
  }
  const rootIndex = (block: PlanBlock) =>
    roots.findIndex((root) => root.id === (block.parentId ?? block.id))
  const insertSingleTemplate = async (templateId: string) => {
    if (libraryLock.current) return
    const template = stepTemplates.find((t) => t.id === templateId)
    if (!template) return
    libraryLock.current = true
    setLibrary(false)
    setLibraryBusy(true)
    setPendingTemplateId(templateId)
    setLibraryError(null)
    try {
      const values = {
        title: template.title,
        instruction: template.instruction,
        criterion: template.criterion,
        durationMinutes: template.durationMinutes,
      }
      if (commands) await commands.addStep(session.id, values)
      else await api.post(`goal-trainings/${session.id}/steps`, { json: values })
      await refresh()
      onPlanSaved?.()
      toast.success(`Krok „${template.title}“ byl přidán`)
    } catch {
      setLibraryError("Krok z knihovny se nepodařilo vložit. Zkus to znovu.")
    } finally {
      setPendingTemplateId(null)
      setLibraryBusy(false)
      libraryLock.current = false
    }
  }
  const insertTemplates = async () => {
    if (libraryLock.current || !selected.length) return
    libraryLock.current = true
    setLibraryBusy(true)
    setLibraryError(null)
    const inserted = new Set<string>()
    try {
      for (const id of selected) {
        const template = stepTemplates.find((t) => t.id === id)
        if (!template) continue
        const values = {
          title: template.title,
          instruction: template.instruction,
          criterion: template.criterion,
          durationMinutes: template.durationMinutes,
        }
        if (commands) await commands.addStep(session.id, values)
        else await api.post(`goal-trainings/${session.id}/steps`, { json: values })
        inserted.add(id)
      }
      setLibrary(false)
    } catch {
      setLibraryError(
        "Některé kroky se nepodařilo vložit. Úspěšně vložené jsou v tréninku; zkus zbývající znovu.",
      )
    } finally {
      setSelected((current) => current.filter((id) => !inserted.has(id)))
      await refresh()
      if (inserted.size > 0) onPlanSaved?.()
      setLibraryBusy(false)
      libraryLock.current = false
    }
  }
  const totalMinutes = blocks.reduce((n, b) => n + (b.durationMinutes ?? 0), 0)
  // One order for the live preview and the walkthrough preview, as on Dnes (#162).
  const walkSteps = walkOrder(
    blocks.map((block) => ({ ...block, parentId: block.parentId ?? null })),
  )
  const sessionIndex = Math.max(1, sessions.findIndex((s) => s.id === session.id) + 1)
  const principle = goal.principle?.trim()
  const sessionMeta = [
    `Trénink ${sessionIndex} z ${sessions.length}`,
    dog.name,
    goal.discipline,
    goal.title !== session.title ? goal.title : null,
  ]
    .filter(Boolean)
    .join(" · ")
  const activeDesktopPanel = isReadOnly ? "preview" : desktopPanel
  return (
    <>
      {isLibraryOpen ? (
        <div className="lg:hidden">
          <StepLibraryScreen
            selected={selected}
            onSelectedChange={setSelected}
            isPending={isLibraryBusy}
            error={libraryError}
            onInsert={() => void insertTemplates()}
            onBack={() => setLibrary(false)}
            onCreate={() => {
              setLibrary(false)
              openNew()
            }}
          />
        </div>
      ) : null}
      <div
        className={cn(
          "mx-auto w-full max-w-2xl space-y-6 px-gutter py-6 lg:max-w-5xl lg:px-gutter-desktop",
          isLibraryOpen && "hidden lg:block",
        )}
      >
        <header className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 rounded-field"
            aria-label="Zpět na cíl"
            onClick={onBack}
          >
            <EditorIcon name="ChevL" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="min-w-0 text-xl font-extrabold tracking-tight break-words lg:text-title">
                {session.title}
              </h1>
              {!isReadOnly && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 rounded-field text-muted-foreground"
                  aria-label="Upravit název tréninku"
                  onClick={() => {
                    setTitle(session.title)
                    setRenaming(true)
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted-foreground">{sessionMeta}</p>
              {isReadOnly && <StatusChip tone="muted">Pouze ke čtení</StatusChip>}
            </div>
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <Button
              size="lg"
              variant="outline"
              onClick={() => setPreview(true)}
            >
              <EditorIcon name="Eye1" />
              Náhled
            </Button>
            {(canSchedule || isReadOnly) && (
              <Button
                size="lg"
                disabled={!canSchedule || !blocks.length || isBusy}
                onClick={() => setSchedule(true)}
              >
                <EditorIcon name="Cal" />
                Naplánovat
              </Button>
            )}
          </div>
        </header>
        {onReturnToRecord && (
          <ReturnToRecordBanner
            hasSavedChanges={hasSavedPlanChanges}
            onReturn={onReturnToRecord}
          />
        )}

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-5">
            {principle && (
              <section className="rounded-card bg-accent px-4 py-3">
                <button
                  type="button"
                  aria-expanded={isPrincipleOpen}
                  aria-controls={principleId}
                  onClick={() => setPrincipleOpen((isOpen) => !isOpen)}
                  className="-my-1.5 flex min-h-touch w-full items-center justify-between gap-3 rounded-field text-left"
                >
                  <span className="text-label font-bold text-muted-foreground">Princip cíle</span>
                  {isPrincipleOpen ? (
                    <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </button>
                <p
                  id={principleId}
                  className={cn(
                    "mt-0.5 text-sm leading-relaxed text-foreground",
                    isPrincipleOpen ? "whitespace-pre-wrap" : "line-clamp-1",
                  )}
                >
                  {principle}
                </p>
              </section>
            )}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-section font-extrabold">
                  Kroky tréninku · {blocks.length} · {totalMinutes} min
                </h2>
                {!isReadOnly && roots.length >= 2 && (
                  <p className="text-xs text-muted-foreground">Pořadí změníš přetažením</p>
                )}
              </div>
              {blocks.length ? (
                <>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={drag}
                  >
                    <SortableContext
                      items={roots.map((s) => s.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <ol className="space-y-2.5">
                        {blocks.map((b) => {
                          const siblings = siblingsOf(b)
                          const siblingIndex = siblings.findIndex((item) => item.id === b.id)
                          return (
                            <StepRow
                              key={b.id}
                              step={b}
                              index={Math.max(0, rootIndex(b))}
                              isReadOnly={isReadOnly}
                              isBusy={isBusy}
                              canDrag={roots.length >= 2}
                              canMoveUp={siblingIndex > 0}
                              canMoveDown={siblingIndex >= 0 && siblingIndex < siblings.length - 1}
                              onEdit={() => setStep(b)}
                              onMoveUp={() => moveSibling(b, -1)}
                              onMoveDown={() => moveSibling(b, 1)}
                              onAddSubStep={b.parentId ? undefined : () => openNew(b.id)}
                              onDelete={() => setDeleting(b)}
                            />
                          )
                        })}
                      </ol>
                    </SortableContext>
                  </DndContext>
                  {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => openNew()}
                      >
                        <Plus className="size-4" />
                        Nový krok
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="bg-card lg:hidden"
                        disabled={isBusy}
                        onClick={() => setLibrary(true)}
                      >
                        <EditorIcon name="Book" />Z knihovny
                      </Button>
                      {activeDesktopPanel !== "library" && (
                        <Button
                          type="button"
                          variant="outline"
                          className="hidden bg-card lg:inline-flex"
                          disabled={isBusy}
                          onClick={() => setDesktopPanel("library")}
                        >
                          <BookOpen className="size-4" />Z knihovny
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        className="bg-card"
                        disabled={isBusy}
                        onClick={() => pause.mutate()}
                      >
                        <EditorIcon name="Pause" />
                        Pauza
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={Target}
                  titleAs="p"
                  title="Trénink zatím nemá kroky"
                  description={
                    isReadOnly
                      ? "Tento trénink neobsahuje žádné kroky."
                      : "Přidej první vlastní krok nebo vlož hotový vzor z knihovny."
                  }
                  action={
                    !isReadOnly ? (
                      <Button
                        type="button"
                        size="lg"
                        className="w-full"
                        disabled={isBusy}
                        onClick={() => openNew()}
                      >
                        <Plus className="size-4" />
                        Nový krok
                      </Button>
                    ) : undefined
                  }
                  secondaryAction={
                    !isReadOnly ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full bg-card lg:hidden"
                          disabled={isBusy}
                          onClick={() => setLibrary(true)}
                        >
                          <EditorIcon name="Book" />Z knihovny
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full bg-card"
                          disabled={isBusy}
                          onClick={() => pause.mutate()}
                        >
                          <EditorIcon name="Pause" />
                          Pauza
                        </Button>
                      </div>
                    ) : undefined
                  }
                />
              )}
            </section>
            <div
              className={cn(
                "grid gap-3 lg:hidden",
                canSchedule || isReadOnly ? "grid-cols-2" : "grid-cols-1",
              )}
            >
              <Button
                size="lg"
                variant="outline"
                onClick={() => setPreview(true)}
              >
                <EditorIcon name="Eye1" />
                Náhled
              </Button>
              {(canSchedule || isReadOnly) && (
                <Button
                  size="lg"
                  disabled={!canSchedule || !blocks.length || isBusy}
                  onClick={() => setSchedule(true)}
                >
                  <EditorIcon name="Cal" />
                  Naplánovat
                </Button>
              )}
            </div>
          </div>

          <div className="hidden w-context shrink-0 flex-col gap-3 lg:flex">
            {!isReadOnly && (
              <div
                className="grid grid-cols-2 gap-1 rounded-card bg-secondary p-1"
                role="group"
                aria-label="Boční panel editoru"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={activeDesktopPanel === "library"}
                  className={cn(
                    "min-h-touch rounded-field text-xs font-bold",
                    activeDesktopPanel === "library" &&
                      "bg-hero text-hero-foreground hover:bg-hero-accent hover:text-hero-foreground",
                  )}
                  onClick={() => setDesktopPanel("library")}
                >
                  <BookOpen className="size-4" />
                  Knihovna
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={activeDesktopPanel === "preview"}
                  className={cn(
                    "min-h-touch rounded-field text-xs font-bold",
                    activeDesktopPanel === "preview" &&
                      "bg-hero text-hero-foreground hover:bg-hero-accent hover:text-hero-foreground",
                  )}
                  onClick={() => setDesktopPanel("preview")}
                >
                  <Eye className="size-4" />
                  Živý náhled
                </Button>
              </div>
            )}
            {activeDesktopPanel === "library" ? (
              <aside aria-label="Knihovna kroků">
                <StepLibraryScreen
                  variant="panel"
                  shouldHideHeader
                  selected={selected}
                  onSelectedChange={setSelected}
                  isPending={isLibraryBusy}
                  pendingTemplateId={pendingTemplateId}
                  error={isLibraryOpen ? null : libraryError}
                  onQuickAdd={(id) => void insertSingleTemplate(id)}
                  onInsert={() => void insertTemplates()}
                  onBack={() => undefined}
                  onCreate={() => openNew()}
                />
              </aside>
            ) : (
              <SessionOwnerPreview
                dog={dog}
                goal={goal}
                session={session}
                sessionIndex={sessionIndex}
                sessionsTotal={sessions.length}
                steps={walkSteps}
                viewerRole={viewerRole}
                onStart={() => setPreview(true)}
              />
            )}
          </div>
        </div>

        <EditorSheet
          isOpen={step !== null}
          isDirty={isStepDirty && !save.isPending}
          onOpenChange={(isOpen) => {
            if (!isOpen && !save.isPending) {
              setStepDirty(false)
              setStep(null)
              setParentForNew(null)
            }
          }}
          title={
            step === "new"
              ? parentForNew
                ? "Dílčí krok"
                : "Nový krok"
              : isReadOnly
                ? "Krok tréninku"
                : "Upravit krok"
          }
          description={
            step === "new" && parentForNew
              ? `Pod „${blocks.find((b) => b.id === parentForNew)?.title ?? "krokem"}“`
              : session.title
          }
        >
          {step !== null && (
            <StepForm
              key={step === "new" ? `new-${parentForNew ?? "root"}` : step.id}
              initial={step === "new" ? undefined : step}
              isPending={save.isPending}
              onSave={(values) => save.mutate(values)}
              onDirtyChange={setStepDirty}
              isReadOnly={isReadOnly}
            />
          )}
          {step && step !== "new" && !isReadOnly && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={
                  isBusy ||
                  (() => {
                    const siblings = siblingsOf(step)
                    return siblings.findIndex((b) => b.id === step.id) <= 0
                  })()
                }
                onClick={() => moveSibling(step, -1)}
              >
                <ChevronUp />
                Posunout nahoru
              </Button>
              <Button
                variant="outline"
                disabled={
                  isBusy ||
                  (() => {
                    const siblings = siblingsOf(step)
                    return siblings.findIndex((b) => b.id === step.id) >= siblings.length - 1
                  })()
                }
                onClick={() => moveSibling(step, 1)}
              >
                <ChevronDown />
                Posunout dolů
              </Button>
              {!step.parentId && (
                <Button
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => {
                    const parentId = step.id
                    setStep(null)
                    openNew(parentId)
                  }}
                >
                  Přidat dílčí krok
                </Button>
              )}
              <Button
                variant="ghost"
                className="text-destructive"
                disabled={isBusy}
                onClick={() => setDeleting(step)}
              >
                Odebrat krok…
              </Button>
            </div>
          )}
        </EditorSheet>
        <ConfirmDestructiveDialog
          title="Odebrat krok?"
          description={
            deleting && blocks.some((block) => block.parentId === deleting.id)
              ? `Krok „${deleting.title}“ i jeho dílčí kroky zmizí z tohoto tréninku. Tuto akci nelze vrátit.`
              : `Krok „${deleting?.title ?? ""}“ zmizí z tohoto tréninku. Tuto akci nelze vrátit.`
          }
          confirmLabel="Odebrat krok"
          isOpen={deleting !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setDeleting(null)
          }}
          onConfirm={() => {
            if (deleting && !remove.isPending) remove.mutate(deleting.id)
          }}
        />
        {isPreviewOpen && (
          <TrainingPreview
            dog={dog}
            title={session.title}
            steps={walkSteps}
            isOpen
            onOpenChange={setPreview}
          />
        )}
        <EditorSheet
          isOpen={isRenaming}
          isDirty={isRenameDirty && !rename.isPending}
          onOpenChange={(isOpen) => {
            if (!rename.isPending) setRenaming(isOpen)
          }}
          title="Název tréninku"
          description={goal.title}
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              rename.mutate()
            }}
          >
            <Label htmlFor="rename-training">Název</Label>
            <Input
              id="rename-training"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
              className="min-h-field rounded-field"
            />
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={rename.isPending}
            >
              {rename.isPending ? "Ukládám…" : "Uložit změny"}
            </Button>
          </form>
        </EditorSheet>
        <SessionScheduleSheet
          sessionId={session.id}
          goalId={goal.id}
          dogId={dog.id}
          description={`${dog.name} · ${goal.title} · trénink ${session.position + 1}`}
          isOpen={canSchedule && (isScheduleOpen || Boolean(isScheduleRequested))}
          onOpenChange={(isOpen) => {
            setSchedule(isOpen)
            if (!isOpen) onScheduleRequestHandled?.()
          }}
          onScheduled={() => onPlanSaved?.()}
        />
      </div>
    </>
  )
}
