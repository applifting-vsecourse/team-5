import { cn } from "@/lib/utils"

import { ReturnToRecordBanner } from "@/features/dog/components/ReturnToRecordBanner"
import { SessionOwnerPreview } from "@/features/dog/components/SessionOwnerPreview"
import { StepLibraryScreen } from "@/features/dog/components/StepLibraryScreen"
import { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"
import type { SessionEditorProps } from "@/features/dog/lib/sessionEditorTypes"

import { SessionEditorDialogs } from "./SessionEditorDialogs"
import { SessionEditorHeader } from "./SessionEditorHeader"
import { SessionEditorPanel } from "./SessionEditorPanel"
import { SessionStepSheet } from "./SessionStepSheet"

export function SessionEditor(props: SessionEditorProps) {
  const editor = useSessionEditor(props)
  const {
    session,
    sessions,
    dog,
    goal,
    isReadOnly,
    hasSavedPlanChanges,
    onReturnToRecord,
    isLibraryOpen,
    setLibrary,
    setPreview,
    selected,
    setSelected,
    isLibraryBusy,
    libraryError,
    insertTemplates,
    openNew,
    walkSteps,
    sessionIndex,
  } = editor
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
          "mx-auto w-full max-w-2xl space-y-6 px-gutter py-6 lg:max-w-7xl lg:px-gutter-desktop",
          isLibraryOpen && "hidden lg:block",
        )}
      >
        <SessionEditorHeader editor={editor} />
        {onReturnToRecord && (
          <ReturnToRecordBanner
            hasSavedChanges={hasSavedPlanChanges}
            onReturn={onReturnToRecord}
          />
        )}

        <div
          className={cn(
            "grid gap-5 lg:items-start",
            isReadOnly
              ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,18.75rem)]"
              : "lg:grid-cols-[minmax(0,18.75rem)_minmax(0,1fr)_minmax(0,18.75rem)]",
          )}
        >
          {!isReadOnly && (
            <aside className="hidden min-h-[32rem] lg:block">
              <StepLibraryScreen
                variant="panel"
                selected={selected}
                onSelectedChange={setSelected}
                isPending={isLibraryBusy}
                error={libraryError}
                onInsert={() => void insertTemplates()}
                onBack={() => undefined}
                onCreate={() => openNew()}
              />
            </aside>
          )}

          <SessionEditorPanel editor={editor} />

          <div className="hidden lg:block">
            <SessionOwnerPreview
              dog={dog}
              goal={goal}
              session={session}
              sessionIndex={sessionIndex}
              sessionsTotal={sessions.length}
              steps={walkSteps}
              onStart={() => setPreview(true)}
            />
          </div>
        </div>

        <SessionStepSheet editor={editor} />
        <SessionEditorDialogs editor={editor} />
      </div>
    </>
  )
}
