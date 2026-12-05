import { useState, useSyncExternalStore, type ReactNode } from "react"

import { EditorIcon } from "@/components/EditorIcon"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog"

const mediaQuery = "(min-width: 48rem)"
const subscribe = (change: () => void) => {
  const media = window.matchMedia(mediaQuery)
  media.addEventListener("change", change)
  return () => media.removeEventListener("change", change)
}

export function EditorSheet({
  isOpen,
  onOpenChange,
  isDirty = false,
  title,
  description,
  children,
}: {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  isDirty?: boolean
  title: string
  description: string
  children: ReactNode
}) {
  const [isConfirmingDiscard, setConfirmingDiscard] = useState(false)
  const [isPrevOpen, setPrevOpen] = useState(isOpen)
  if (isOpen !== isPrevOpen) {
    setPrevOpen(isOpen)
    if (!isOpen && isConfirmingDiscard) {
      setConfirmingDiscard(false)
    }
  }

  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mediaQuery).matches,
    () => true,
  )

  const handleOpenChange = (isNextOpen: boolean) => {
    if (!isNextOpen && isDirty) {
      setConfirmingDiscard(true)
      return
    }
    if (!isNextOpen) {
      setConfirmingDiscard(false)
    }
    onOpenChange(isNextOpen)
  }

  const handleDiscard = () => {
    setConfirmingDiscard(false)
    onOpenChange(false)
  }

  const discardDialog = (
    <UnsavedChangesDialog
      isOpen={isOpen && isConfirmingDiscard}
      onCancel={() => setConfirmingDiscard(false)}
      onDiscard={handleDiscard}
    />
  )

  const close = (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label="Zavřít"
      onClick={() => handleOpenChange(false)}
      className="rounded-field"
    >
      <EditorIcon name="X" />
    </Button>
  )
  if (isDesktop) {
    return (
      <>
        <Dialog
          open={isOpen}
          onOpenChange={handleOpenChange}
        >
          <DialogContent className="max-h-[90dvh] rounded-sheet bg-background sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold">{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            {children}
          </DialogContent>
        </Dialog>
        {discardDialog}
      </>
    )
  }
  return (
    <>
      <Drawer
        open={isOpen}
        onOpenChange={handleOpenChange}
        dismissible
      >
        <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[92dvh]">
          <DrawerHeader>
            <div className="flex items-center justify-between gap-3">
              <DrawerTitle className="text-2xl">{title}</DrawerTitle>
              {close}
            </div>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-gutter pb-8">{children}</div>
        </DrawerContent>
      </Drawer>
      {discardDialog}
    </>
  )
}
