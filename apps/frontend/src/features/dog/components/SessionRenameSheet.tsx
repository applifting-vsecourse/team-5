import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { EditorSheet } from "@/features/dog/components/EditorSheet"
import type { useSessionEditor } from "@/features/dog/hooks/useSessionEditor"

export function SessionRenameSheet({ editor }: { editor: ReturnType<typeof useSessionEditor> }) {
  const { goal, isRenaming, setRenaming, title, setTitle, rename, isRenameDirty } = editor

  return (
    <>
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
    </>
  )
}
