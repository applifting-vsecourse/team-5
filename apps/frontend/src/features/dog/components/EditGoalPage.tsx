import { QueryState } from "@/components/QueryState"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"

import { ReturnToRecordBanner } from "@/features/dog/components/ReturnToRecordBanner"
import { SessionEditor } from "@/features/dog/components/SessionEditor"
import { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"
import type { EditGoalPageProps } from "@/features/dog/lib/goalEditorTypes"

import { GoalEditSheet } from "./GoalEditSheet"
import { GoalNewSessionSheet } from "./GoalNewSessionSheet"
import { GoalSessionList } from "./GoalSessionList"
import { GoalShell } from "./GoalShell"
import { GoalStatusActions } from "./GoalStatusActions"
import { GoalSummary } from "./GoalSummary"

export function EditGoalPage(props: EditGoalPageProps) {
  const editor = useGoalEditor(props)
  const {
    dogId,
    returnToActivityId,
    isScheduleRequested,
    onScheduleRequestHandled,
    dogQuery,
    goalQuery,
    planQuery,
    setSessionDirty,
    hasSavedChanges,
    setSessionId,
    goal,
    sessions,
    selected,
    isReadOnly,
    returnToRecord,
    markPlanSaved,
    blocker,
    failure,
  } = editor
  const unsavedChangesDialog = (
    <UnsavedChangesDialog
      isOpen={blocker.isBlocked}
      onCancel={blocker.reset}
      onDiscard={blocker.proceed}
    />
  )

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
          viewerRole={editor.isOwner ? "owner" : "trainer"}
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
            <GoalSummary
              editor={editor}
              saveTemplateAction={props.renderSaveTemplate?.(goal)}
            />
            <GoalSessionList
              sessions={sessions}
              isReadOnly={isReadOnly}
              isReordering={editor.reorder.isPending}
              isArchiving={editor.archiveSession.isPending}
              onOpen={(id) => setSessionId(id)}
              onReorder={(ids) => editor.reorder.mutate(ids)}
              onArchive={(id) => editor.archiveSession.mutate(id)}
              onAdd={() => editor.setNewTraining(true)}
            />
            <GoalStatusActions editor={editor} />
            <GoalEditSheet editor={editor} />
            <GoalNewSessionSheet editor={editor} />
          </>
        )}
      </QueryState>
      {unsavedChangesDialog}
    </GoalShell>
  )
}
