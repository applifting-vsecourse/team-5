import { Plus, Target } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

export function SessionStepsEmpty({
  isReadOnly,
  isBusy,
  onNewStep,
  onOpenLibrary,
  onAddPause,
}: {
  isReadOnly: boolean
  isBusy: boolean
  onNewStep: () => void
  onOpenLibrary: () => void
  onAddPause: () => void
}) {
  return (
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
            onClick={onNewStep}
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
              onClick={onOpenLibrary}
            >
              <EditorIcon name="Book" />Z knihovny
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full bg-card"
              disabled={isBusy}
              onClick={onAddPause}
            >
              <EditorIcon name="Pause" />
              Pauza
            </Button>
          </div>
        ) : undefined
      }
    />
  )
}
