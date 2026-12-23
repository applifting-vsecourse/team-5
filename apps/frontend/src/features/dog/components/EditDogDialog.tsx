import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import type { Dog } from "@/features/dog/api/dogSchemas"
import { dogPlanQueryOptions } from "@/features/dog/api/trainingEditor"
import { useSetDogDiscipline } from "@/features/dog/hooks/useSetDogDiscipline"
import { useUpdateDog } from "@/features/dog/hooks/useUpdateDog"

import { DogForm, type DogFormSubmitValues } from "./DogForm"

type EditDogDialogBodyProps = {
  dog: Dog
  onClose: () => void
  onSuccess?: (dog: Dog) => void
}

function EditDogDialogBody({ dog, onClose, onSuccess }: EditDogDialogBodyProps) {
  const [localArchived, setLocalArchived] = useState<string[]>([])
  const planQuery = useQuery(dogPlanQueryOptions(dog.id))
  const setDisciplineMutation = useSetDogDiscipline(dog.id)
  const updateDogMutation = useUpdateDog(dog.id)

  const planArchivedNames = (planQuery.data ?? [])
    .filter((item) => item.isArchived)
    .map((item) => item.discipline.name)

  const archivedDisciplines = Array.from(new Set([...planArchivedNames, ...localArchived]))

  const handleArchiveDiscipline = async (name: string) => {
    await setDisciplineMutation.mutateAsync({ name, isArchived: true })
    setLocalArchived((prev) =>
      prev.some((d) => d.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name],
    )
  }

  const handleRestoreDiscipline = async (name: string) => {
    await setDisciplineMutation.mutateAsync({ name, isArchived: false })
    setLocalArchived((prev) => prev.filter((d) => d.toLowerCase() !== name.toLowerCase()))
  }

  const handleSubmit = async (values: DogFormSubmitValues) => {
    const updatedDog = await updateDogMutation.mutateAsync({
      name: values.name,
      breed: values.breed,
      birthDate: values.birthDate,
      weightKg: values.weightKg,
      color: values.color,
      disciplines: values.disciplines,
      photo: values.photo,
      removePhoto: values.removePhoto,
    })
    onClose()
    onSuccess?.(updatedDog)
  }

  return (
    <DogForm
      defaultValues={{
        name: dog.name,
        breed: dog.breed ?? "",
        birthDate: dog.birthDate ?? "",
        weightKg: dog.weightKg == null ? "" : String(dog.weightKg),
        color: dog.color,
        disciplines: dog.disciplines ?? [],
      }}
      initialPhotoUrl={dog.photoUrl ?? null}
      submitLabel="Uložit změny"
      isPending={updateDogMutation.isPending}
      onCancel={onClose}
      onSubmit={handleSubmit}
      photoInputTestId="edit-dog-photo-input"
      disciplineArchive={{
        savedDisciplines: dog.disciplines ?? [],
        archivedDisciplines,
        isUpdatingDiscipline: setDisciplineMutation.isPending,
        onArchiveDiscipline: handleArchiveDiscipline,
        onRestoreDiscipline: handleRestoreDiscipline,
      }}
    />
  )
}

type EditDogDialogProps = {
  dog: Dog
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onSuccess?: (dog: Dog) => void
}

export function EditDogDialog({ dog, isOpen, onOpenChange, onSuccess }: EditDogDialogProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upravit psa</DialogTitle>
          <DialogDescription>
            Upravte profil svého psa pro plánování tréninků a kalendář.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <EditDogDialogBody
            dog={dog}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
