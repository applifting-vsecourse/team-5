import { useEffect, useId, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Camera, Check, Plus, Trash2, X } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"

import { StatusChip } from "@/components/StatusChip"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { setApiFieldErrors } from "@/lib/api-errors"
import { todayCalendarDate } from "@/lib/calendarDate"
import { validateDogPhoto } from "@/lib/dogPhoto"
import { cn } from "@/lib/utils"

import { dogFormSchema, type DogFormValues } from "@/features/dog/api/dogSchemas"

import { PesAvatar } from "./PesAvatar"

export const DOG_COLORS = [
  { value: 1, label: "Barva 1", className: "bg-dog-1" },
  { value: 2, label: "Barva 2", className: "bg-dog-2" },
  { value: 3, label: "Barva 3", className: "bg-dog-3" },
  { value: 4, label: "Barva 4", className: "bg-dog-4" },
  { value: 5, label: "Barva 5", className: "bg-dog-5" },
  { value: 6, label: "Barva 6", className: "bg-dog-6" },
] as const

export const DEFAULT_DISCIPLINES = ["Canicross", "Nosework", "Poslušnost"] as const
export const AVAILABLE_DISCIPLINES = DEFAULT_DISCIPLINES

const DOG_FIELDS = ["name", "breed", "birthDate", "weightKg"] as const

export function getFirstUnusedColor(existingDogs?: { color: number }[]): number {
  if (!existingDogs || existingDogs.length === 0) return 1
  const used = new Set(existingDogs.map((d) => d.color))
  for (let c = 1; c <= 6; c++) {
    if (!used.has(c)) return c
  }
  return 1
}

export type DogFormSubmitValues = {
  name: string
  breed: string
  birthDate: string
  weightKg: number | null
  color: number
  disciplines: string[]
  photo: File | null
  removePhoto: boolean
}

export type DisciplineArchiveConfig = {
  savedDisciplines: string[]
  archivedDisciplines: string[]
  isUpdatingDiscipline: boolean
  onArchiveDiscipline: (name: string) => Promise<void>
  onRestoreDiscipline: (name: string) => Promise<void>
}

export type DogFormProps = {
  defaultValues?: Partial<DogFormValues>
  initialPhotoUrl?: string | null
  submitLabel: string
  pendingLabel?: string
  isPending?: boolean
  onCancel?: () => void
  onSubmit: (values: DogFormSubmitValues) => void | Promise<void>
  disciplineArchive?: DisciplineArchiveConfig
  photoInputTestId?: string
}

export function DogForm({
  defaultValues,
  initialPhotoUrl = null,
  submitLabel,
  pendingLabel = "Ukládám...",
  isPending = false,
  onCancel,
  onSubmit,
  disciplineArchive,
  photoInputTestId = "dog-photo-input",
}: DogFormProps) {
  const colorLabelId = useId()

  const form = useForm<DogFormValues>({
    resolver: zodResolver(dogFormSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      breed: defaultValues?.breed ?? "",
      birthDate: defaultValues?.birthDate ?? "",
      weightKg: defaultValues?.weightKg ?? "",
      color: defaultValues?.color ?? 1,
      disciplines: defaultValues?.disciplines ?? [],
    },
  })

  const watchedName = useWatch({ control: form.control, name: "name" })
  const watchedColor = useWatch({ control: form.control, name: "color" })
  const disciplines = useWatch({ control: form.control, name: "disciplines" })

  const [customDiscipline, setCustomDiscipline] = useState("")
  const [customDisciplineError, setCustomDisciplineError] = useState<string | null>(null)
  const [disciplineToArchive, setDisciplineToArchive] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [isPhotoRemoved, setIsPhotoRemoved] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPhotoUrl)
  const [photoError, setPhotoError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const isBusy = isPending || Boolean(disciplineArchive?.isUpdatingDiscipline)

  const visibleArchivedDisciplines = (disciplineArchive?.archivedDisciplines ?? []).filter(
    (disc) => !disciplines.some((d) => d.toLowerCase() === disc.toLowerCase()),
  )

  const customDisciplines = disciplines.filter(
    (d) => !DEFAULT_DISCIPLINES.some((def) => def.toLowerCase() === d.toLowerCase()),
  )

  const setDisciplines = (updater: (prev: string[]) => string[]) => {
    const current = form.getValues("disciplines")
    form.setValue("disciplines", updater(current), { shouldDirty: true })
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validationError = validateDogPhoto(file)
    if (validationError) {
      setPhotoError(validationError)
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }

    setPhotoError(null)
    setPhotoFile(file)
    setIsPhotoRemoved(false)
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleRemovePhoto = () => {
    setPhotoFile(null)
    setIsPhotoRemoved(true)
    setPhotoError(null)
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleRestoreDiscipline = async (disc: string) => {
    if (!disciplineArchive) return
    try {
      await disciplineArchive.onRestoreDiscipline(disc)
      setDisciplines((prev) =>
        prev.some((d) => d.toLowerCase() === disc.toLowerCase()) ? prev : [...prev, disc],
      )
    } catch {
      // Error handled by mutation hook
    }
  }

  const handleConfirmArchive = async (disc: string) => {
    if (!disciplineArchive) return
    try {
      await disciplineArchive.onArchiveDiscipline(disc)
      setDisciplines((prev) => prev.filter((d) => d.toLowerCase() !== disc.toLowerCase()))
    } catch {
      // Error handled by mutation hook
    } finally {
      setDisciplineToArchive(null)
    }
  }

  const isSavedOnDog = (disc: string) =>
    disciplineArchive?.savedDisciplines.some((d) => d.toLowerCase() === disc.toLowerCase()) ?? false

  const handleAddCustomDiscipline = () => {
    const trimmed = customDiscipline.trim()
    if (!trimmed) return

    if (trimmed.length > 40) {
      setCustomDisciplineError("Název disciplíny může mít maximálně 40 znaků")
      return
    }

    const isDuplicate = disciplines.some((d) => d.toLowerCase() === trimmed.toLowerCase())
    if (isDuplicate) {
      setCustomDisciplineError("Tato disciplína je již vybrána")
      return
    }

    const matchingArchived = visibleArchivedDisciplines.find(
      (d) => d.toLowerCase() === trimmed.toLowerCase(),
    )
    if (matchingArchived) {
      void handleRestoreDiscipline(matchingArchived)
    } else {
      setDisciplines((prev) => [...prev, trimmed])
    }
    setCustomDiscipline("")
    setCustomDisciplineError(null)
  }

  const handleToggleDefaultDiscipline = (disc: string) => {
    const isSelected = disciplines.some((d) => d.toLowerCase() === disc.toLowerCase())
    if (isSelected) {
      if (isSavedOnDog(disc)) {
        setDisciplineToArchive(disc)
        return
      }
      setDisciplines((prev) => prev.filter((d) => d.toLowerCase() !== disc.toLowerCase()))
    } else {
      const matchingArchived = visibleArchivedDisciplines.find(
        (d) => d.toLowerCase() === disc.toLowerCase(),
      )
      if (matchingArchived) {
        void handleRestoreDiscipline(matchingArchived)
      } else {
        setDisciplines((prev) => [...prev, disc])
      }
    }
  }

  const handleRemoveDiscipline = (disc: string) => {
    if (isSavedOnDog(disc)) {
      setDisciplineToArchive(disc)
    } else {
      setDisciplines((prev) => prev.filter((d) => d.toLowerCase() !== disc.toLowerCase()))
    }
  }

  const handleFormSubmit = async (values: DogFormValues) => {
    try {
      await onSubmit({
        name: values.name,
        breed: values.breed,
        birthDate: values.birthDate,
        weightKg: values.weightKg.trim() ? Number(values.weightKg) : null,
        color: values.color,
        disciplines: values.disciplines,
        photo: photoFile,
        removePhoto: isPhotoRemoved,
      })
    } catch (error) {
      setApiFieldErrors(error, form.setError, DOG_FIELDS)
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          if (isBusy) {
            event.preventDefault()
            return
          }
          void form.handleSubmit(handleFormSubmit)(event)
        }}
      >
        <div className="space-y-4 py-4">
          {/* Fotka psa */}
          <div className="space-y-2">
            <Label>Fotka psa (volitelné)</Label>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className="group relative cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden"
                aria-label="Vybrat fotku psa"
              >
                <PesAvatar
                  name={watchedName || "Pes"}
                  color={watchedColor}
                  size="lg"
                  photoUrl={previewUrl}
                />
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Camera className="size-5 text-white" />
                </div>
              </button>

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isBusy}
                    className="min-h-11"
                  >
                    <Camera className="size-4" />
                    <span>{previewUrl ? "Změnit fotku" : "Nahrát fotku"}</span>
                  </Button>
                  {previewUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemovePhoto}
                      disabled={isBusy}
                      className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                      <span>Odstranit fotku</span>
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">JPG, PNG nebo HEIC do 10 MB</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif"
              className="sr-only"
              onChange={handlePhotoChange}
              disabled={isBusy}
              data-testid={photoInputTestId}
            />

            {photoError && <p className="text-xs text-destructive">{photoError}</p>}
          </div>

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Jméno psa *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="např. Rex"
                    maxLength={40}
                    disabled={isBusy}
                  />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="breed"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Plemeno</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="např. Border kolie (volitelné)"
                    maxLength={100}
                    disabled={isBusy}
                  />
                </FormControl>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
            <FormField
              control={form.control}
              name="birthDate"
              render={({ field }) => (
                <FormItem className="min-w-0">
                  <FormLabel>Datum narození</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="date"
                      max={todayCalendarDate()}
                      disabled={isBusy}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="weightKg"
              render={({ field }) => (
                <FormItem className="min-w-0">
                  <FormLabel>Váha (kg)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      min="0.1"
                      max="200"
                      step="0.01"
                      disabled={isBusy}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="color"
            render={({ field }) => (
              <div className="space-y-2">
                <Label id={colorLabelId}>Barva pro kalendář</Label>
                <div
                  role="radiogroup"
                  aria-labelledby={colorLabelId}
                  className="flex flex-wrap items-center gap-3"
                >
                  {DOG_COLORS.map((c) => {
                    const isSelected = field.value === c.value
                    return (
                      <button
                        key={c.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={c.label}
                        onClick={() => field.onChange(c.value)}
                        disabled={isBusy}
                        className={cn(
                          "flex size-11 items-center justify-center rounded-full transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-95",
                          c.className,
                          isSelected
                            ? "scale-105 ring-2 ring-foreground ring-offset-2"
                            : "opacity-90 hover:scale-105 hover:opacity-100",
                        )}
                      >
                        {isSelected && <Check className="size-5 stroke-[3] text-dog-foreground" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          />

          <div className="space-y-2">
            <Label>Sporty a disciplíny (volitelné)</Label>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_DISCIPLINES.map((disc) => {
                const isSelected = disciplines.some((d) => d.toLowerCase() === disc.toLowerCase())
                return (
                  <button
                    key={disc}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => handleToggleDefaultDiscipline(disc)}
                    disabled={isBusy}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                    )}
                  >
                    {isSelected && <Check className="size-3.5" />}
                    <span>{disc}</span>
                  </button>
                )
              })}
            </div>

            {customDisciplines.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {customDisciplines.map((disc) => (
                  <span
                    key={disc}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    <span>{disc}</span>
                    <button
                      type="button"
                      aria-label={`Odebrat disciplínu ${disc}`}
                      title={disciplineArchive ? "Ukončit disciplínu" : undefined}
                      onClick={() => handleRemoveDiscipline(disc)}
                      disabled={isBusy}
                      className="relative ml-1 inline-flex size-6 items-center justify-center rounded-full text-primary-foreground after:absolute after:-inset-2 hover:bg-black/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {disciplineToArchive && disciplineArchive && (
              <div
                role="alert"
                className="space-y-2 rounded-card bg-secondary p-3 text-xs"
              >
                <p className="font-semibold text-secondary-foreground">
                  Ukončit disciplínu <strong>{disciplineToArchive}</strong>?
                </p>
                <p className="text-muted-foreground">
                  Disciplína se přesune do archivu. Všechny její cíle, tréninky a historie zůstanou
                  zachovány a můžete ji kdykoliv znovu obnovit.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={disciplineArchive.isUpdatingDiscipline}
                    onClick={() => void handleConfirmArchive(disciplineToArchive)}
                    className="min-h-9"
                  >
                    {disciplineArchive.isUpdatingDiscipline ? "Ukončuji..." : "Ukončit disciplínu"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disciplineArchive.isUpdatingDiscipline}
                    onClick={() => setDisciplineToArchive(null)}
                    className="min-h-9"
                  >
                    Zrušit
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <Input
                aria-label="Název vlastní disciplíny"
                placeholder="Vlastní disciplína..."
                maxLength={40}
                value={customDiscipline}
                onChange={(e) => {
                  setCustomDiscipline(e.target.value)
                  if (customDisciplineError) setCustomDisciplineError(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddCustomDiscipline()
                  }
                }}
                disabled={isBusy}
                className="min-h-11 flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddCustomDiscipline}
                disabled={isBusy || !customDiscipline.trim()}
                className="min-h-11"
              >
                <Plus className="size-4" />
                <span>Přidat</span>
              </Button>
            </div>
            {customDisciplineError && (
              <p className="text-xs text-destructive">{customDisciplineError}</p>
            )}

            {visibleArchivedDisciplines.length > 0 && (
              <div className="space-y-2 border-t border-border/50 pt-2">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    Ukončené disciplíny
                  </Label>
                  <StatusChip tone="muted">Archiv</StatusChip>
                </div>
                <p className="text-xs text-muted-foreground">
                  Disciplíny ukončené pro tohoto psa. Jejich historie a cíle zůstávají zachovány.
                </p>
                <div className="flex flex-wrap gap-2">
                  {visibleArchivedDisciplines.map((disc) => (
                    <span
                      key={disc}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-dashed border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground"
                    >
                      <span>{disc}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRestoreDiscipline(disc)}
                        disabled={isBusy}
                        className="h-7 px-2 text-xs font-semibold text-primary hover:bg-primary/10"
                        aria-label={`Obnovit disciplínu ${disc}`}
                      >
                        Obnovit
                      </Button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isBusy}
              className="min-h-11"
            >
              Zrušit
            </Button>
          )}
          <Button
            type="submit"
            disabled={isBusy}
            className="min-h-11"
          >
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}
