import { useCallback, useMemo, useState, type ReactNode } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

import type { Dog } from "@/features/dog/api/dogSchemas"
import { useCreateDog } from "@/features/dog/hooks/useCreateDog"

import {
  AVAILABLE_DISCIPLINES,
  DEFAULT_DISCIPLINES,
  DOG_COLORS,
  DogForm,
  getFirstUnusedColor,
  type DogFormSubmitValues,
} from "./DogForm"

export { AVAILABLE_DISCIPLINES, DEFAULT_DISCIPLINES, DOG_COLORS, getFirstUnusedColor }

type CreateDogDialogProps = {
  existingDogs?: Dog[]
  isOpen?: boolean
  onOpenChange?: (isOpen: boolean) => void
  onSuccess?: (dog: Dog) => void
  trigger?: ReactNode
  /** Disciplines selected when the form opens, e.g. answered in the onboarding guide. */
  defaultDisciplines?: string[]
}

export function CreateDogDialog({
  existingDogs,
  isOpen: isControlledOpen,
  onOpenChange: onControlledOpenChange,
  onSuccess,
  trigger,
  defaultDisciplines,
}: CreateDogDialogProps) {
  const [isInternalOpen, setIsInternalOpen] = useState(false)
  const isControlled = isControlledOpen !== undefined
  const isOpen = isControlled ? isControlledOpen : isInternalOpen

  const defaultColor = useMemo(() => getFirstUnusedColor(existingDogs), [existingDogs])
  const createDogMutation = useCreateDog()

  const handleOpenChange = useCallback(
    (isNextOpen: boolean) => {
      if (isControlled) {
        onControlledOpenChange?.(isNextOpen)
      } else {
        setIsInternalOpen(isNextOpen)
      }
    },
    [isControlled, onControlledOpenChange],
  )

  const handleSubmit = async (values: DogFormSubmitValues) => {
    const newDog = await createDogMutation.mutateAsync({
      name: values.name,
      breed: values.breed,
      birthDate: values.birthDate,
      weightKg: values.weightKg,
      color: values.color,
      disciplines: values.disciplines,
      photo: values.photo,
    })
    handleOpenChange(false)
    onSuccess?.(newDog)
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      {trigger !== undefined ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button aria-label="Přidat psa">
            <Plus className="size-4" />
            <span>Nový pes</span>
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nový pes</DialogTitle>
          <DialogDescription>
            Vyplňte profil svého psa pro plánování tréninků a kalendář.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <DogForm
            defaultValues={{
              color: defaultColor,
              disciplines: defaultDisciplines ?? [],
            }}
            submitLabel="Vytvořit psa"
            isPending={createDogMutation.isPending}
            onCancel={() => handleOpenChange(false)}
            onSubmit={handleSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
