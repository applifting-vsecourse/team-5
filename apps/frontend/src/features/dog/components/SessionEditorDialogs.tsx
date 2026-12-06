import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"

import { SessionScheduleSheet } from "@/features/dog/components/SessionScheduleSheet"
import { TrainingPreview } from "@/features/dog/components/TrainingPreview"
import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

import { SessionRenameSheet } from "./SessionRenameSheet"

export function SessionEditorDialogs({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    session,
    dog,
    goal,
    canSchedule,
    isScheduleRequested,
    onScheduleRequestHandled,
    onPlanSaved,
    deleting,
    setDeleting,
    isPreviewOpen,
    setPreview,
    isScheduleOpen,
    setSchedule,
    remove,
    blocks,
    walkSteps,
  } = editor

  return (
    <>
      <ConfirmDestructiveDialog
        title="Odebrat krok?"
        description={
          deleting && blocks.some((block) => block.parentId === deleting.id)
            ? `Krok „${deleting.title}“ i jeho dílčí kroky zmizí z tohoto tréninku. Tuto akci nelze vrátit.`
            : `Krok „${deleting?.title ?? ""}“ zmizí z tohoto tréninku. Tuto akci nelze vrátit.`
        }
        confirmLabel="Odebrat krok"
        trigger={<span />}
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
      <SessionRenameSheet editor={editor} />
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
    </>
  )
}
