import { useEffect, useState } from "react"
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable"

import { type PlanBlock } from "@/features/dog/api/dogSchemas"
import { useInsertStepTemplates } from "@/features/dog/hooks/useInsertStepTemplates"
import { useSessionEditorMutations } from "@/features/dog/hooks/useSessionEditorMutations"
import type { SessionEditorProps } from "@/features/dog/lib/sessionEditorTypes"
import { walkOrder } from "@/features/dog/lib/stepOrder"

function buildSessionMeta(
  dogName: string,
  goalDiscipline: string | null,
  goalTitle: string,
  sessionTitle: string,
  sessionIndex: number,
  sessionsLength: number,
) {
  return [
    `Trénink ${sessionIndex} z ${sessionsLength}`,
    dogName,
    goalDiscipline,
    goalTitle !== sessionTitle ? goalTitle : null,
  ]
    .filter(Boolean)
    .join(" · ")
}

export function useSessionEditor(props: SessionEditorProps) {
  const { session, sessions, dog, goal, isReadOnly, onPlanSaved, onDirtyChange, commands } = props
  const canSchedule = props.canSchedule ?? !isReadOnly
  const viewerRole = props.viewerRole ?? "trainer"
  const hasSavedPlanChanges = props.hasSavedPlanChanges ?? false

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
  const [desktopPanel, setDesktopPanel] = useState<"library" | "preview">(() =>
    !isReadOnly && session.steps.length === 0 ? "library" : "preview",
  )

  const mutations = useSessionEditorMutations({
    dogId: dog.id,
    session,
    step,
    parentForNew,
    title,
    setStepDirty,
    setStep,
    setParentForNew,
    setDeleting,
    setRenaming,
    onPlanSaved,
    commands,
  })
  const templates = useInsertStepTemplates({
    sessionId: session.id,
    selected,
    setSelected,
    setLibrary,
    refresh: mutations.refresh,
    onPlanSaved,
    commands,
  })
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const blocks = session.steps
  const roots = blocks.filter((block) => !block.parentId)
  const isBusy =
    mutations.save.isPending ||
    mutations.remove.isPending ||
    mutations.reorder.isPending ||
    mutations.pause.isPending ||
    templates.isLibraryBusy
  const isRenameDirty = isRenaming && title !== session.title
  const hasUnsavedChanges =
    (step !== null && isStepDirty && !mutations.save.isPending) ||
    (isRenameDirty && !mutations.rename.isPending)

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
    mutations.reorder.mutate(arrayMove(siblings, from, to).map((item) => item.id))
  }
  const drag = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = roots.findIndex((s) => s.id === active.id)
    const to = roots.findIndex((s) => s.id === over.id)
    if (from < 0 || to < 0) return
    mutations.reorder.mutate(arrayMove(roots, from, to).map((s) => s.id))
  }
  const openNew = (parentId: string | null = null) => {
    setParentForNew(parentId)
    setStep("new")
  }
  const rootIndex = (block: PlanBlock) =>
    roots.findIndex((root) => root.id === (block.parentId ?? block.id))
  const totalMinutes = blocks.reduce((n, b) => n + (b.durationMinutes ?? 0), 0)
  // One order for the live preview and the walkthrough preview, as on Dnes (#162).
  const walkSteps = walkOrder(
    blocks.map((block) => ({ ...block, parentId: block.parentId ?? null })),
  )
  const sessionIndex = Math.max(1, sessions.findIndex((s) => s.id === session.id) + 1)

  return {
    ...props,
    canSchedule,
    viewerRole,
    hasSavedPlanChanges,
    ...mutations,
    ...templates,
    step,
    setStep,
    isStepDirty,
    setStepDirty,
    parentForNew,
    setParentForNew,
    deleting,
    setDeleting,
    isLibraryOpen,
    setLibrary,
    isPreviewOpen,
    setPreview,
    isScheduleOpen,
    setSchedule,
    isRenaming,
    setRenaming,
    title,
    setTitle,
    selected,
    setSelected,
    setDesktopPanel,
    activeDesktopPanel: isReadOnly ? "preview" : desktopPanel,
    sensors,
    blocks,
    roots,
    isBusy,
    isRenameDirty,
    siblingsOf,
    moveSibling,
    drag,
    openNew,
    rootIndex,
    totalMinutes,
    walkSteps,
    sessionIndex,
    principle: goal.principle?.trim(),
    sessionMeta: buildSessionMeta(
      dog.name,
      goal.discipline,
      goal.title,
      session.title,
      sessionIndex,
      sessions.length,
    ),
  }
}
