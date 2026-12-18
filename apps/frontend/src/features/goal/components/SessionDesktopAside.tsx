import { BookOpen, Eye } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { useSessionEditor } from "@/features/goal/hooks/useSessionEditor"

import { SessionOwnerPreview } from "./SessionOwnerPreview"
import { StepLibraryScreen } from "./StepLibraryScreen"

export function SessionDesktopAside({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    dog,
    goal,
    session,
    sessions,
    sessionIndex,
    walkSteps,
    viewerRole,
    isReadOnly,
    isLibraryOpen,
    selected,
    setSelected,
    isLibraryBusy,
    pendingTemplateId,
    libraryError,
    insertSingleTemplate,
    insertTemplates,
    openNew,
    setPreview,
    activeDesktopPanel,
    setDesktopPanel,
  } = editor

  return (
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
  )
}
