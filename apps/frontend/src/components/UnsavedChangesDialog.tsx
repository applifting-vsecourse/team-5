import { ConfirmDestructiveDialog } from "./ConfirmDestructiveDialog"

type UnsavedChangesDialogProps = {
  isOpen: boolean
  onCancel: () => void
  onDiscard: () => void
}

export function UnsavedChangesDialog({ isOpen, onCancel, onDiscard }: UnsavedChangesDialogProps) {
  return (
    <ConfirmDestructiveDialog
      title="Zahodit neuložené změny?"
      description="Rozpracované změny se bez uložení ztratí."
      confirmLabel="Zahodit změny"
      cancelLabel="Pokračovat v úpravách"
      trigger={<span className="hidden" />}
      isOpen={isOpen}
      onOpenChange={(isDialogOpen) => {
        if (!isDialogOpen) onCancel()
      }}
      onConfirm={onDiscard}
    />
  )
}
