import { ReturnToRecordBanner } from "@/components/ReturnToRecordBanner"
import { cn } from "@/lib/utils"

import { useSessionEditor } from "@/features/goal/hooks/useSessionEditor"
import type { SessionEditorProps } from "@/features/goal/lib/sessionEditorTypes"

import { SessionDesktopAside } from "./SessionDesktopAside"
import { SessionEditorDialogs } from "./SessionEditorDialogs"
import { SessionEditorHeader } from "./SessionEditorHeader"
import { SessionEditorPanel } from "./SessionEditorPanel"
import { SessionStepSheet } from "./SessionStepSheet"
import { StepLibraryScreen } from "./StepLibraryScreen"

export function SessionEditor(props: SessionEditorProps) {
  const editor = useSessionEditor(props)
  const {
    hasSavedPlanChanges,
    onReturnToRecord,
    isLibraryOpen,
    setLibrary,
    selected,
    setSelected,
    isLibraryBusy,
    libraryError,
    insertTemplates,
    openNew,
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
          "mx-auto w-full max-w-2xl space-y-6 px-gutter py-6 lg:max-w-5xl lg:px-gutter-desktop",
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
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <SessionEditorPanel editor={editor} />
          <SessionDesktopAside editor={editor} />
        </div>
        <SessionStepSheet editor={editor} />
        <SessionEditorDialogs editor={editor} />
      </div>
    </>
  )
}
