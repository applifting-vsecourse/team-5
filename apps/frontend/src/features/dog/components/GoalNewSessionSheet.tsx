import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { EditorSheet } from "@/features/dog/components/EditorSheet"
import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"

export function GoalNewSessionSheet({ editor }: { editor: ReturnType<typeof useGoalEditor> }) {
  const {
    onNewTrainingRequestHandled,
    setNewTraining,
    title,
    setTitle,
    titleError,
    setTitleError,
    goal,
    create,
    isNewTrainingSheetOpen,
    isNewTrainingDirty,
    blocker,
  } = editor
  if (!goal) return null
  return (
    <>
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
  )
}
