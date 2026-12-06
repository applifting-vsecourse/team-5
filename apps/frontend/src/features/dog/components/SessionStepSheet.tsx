import { ChevronDown, ChevronUp } from "lucide-react"

import { Button } from "@/components/ui/button"

import { EditorSheet } from "@/features/dog/components/EditorSheet"
import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

import { StepForm } from "./StepForm"

export function SessionStepSheet({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const {
    session,
    isReadOnly,
    step,
    setStep,
    isStepDirty,
    setStepDirty,
    parentForNew,
    setParentForNew,
    setDeleting,
    save,
    blocks,
    isBusy,
    siblingsOf,
    moveSibling,
    openNew,
  } = editor

  return (
    <>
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
              onClick={() => {
                setDeleting(step)
                setStep(null)
              }}
            >
              Odebrat krok…
            </Button>
          </div>
        )}
      </EditorSheet>
    </>
  )
}
