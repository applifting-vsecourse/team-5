import { z } from "zod"

export const dogColorSchema = z.number().int().min(1).max(6)

export const dogSchema = z.object({
  birthDate: z.string().nullable().optional(),
  weightKg: z.number().nullable().optional(),
  trainers: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  id: z.string(),
  name: z.string().min(1, "Jméno je povinné").max(40, "Jméno může mít maximálně 40 znaků"),
  breed: z.string().max(100).nullable().optional(),
  color: dogColorSchema,
  photoUrl: z.string().nullable().optional(),
  ownerId: z.string(),
  isArchived: z.boolean().default(false),
  disciplines: z.array(z.string()).default([]),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const dogsSchema = z.array(dogSchema)
export type Dog = z.infer<typeof dogSchema>

// A dog's training still to be done, shown in its Activities (#74).
const plannedTrainingSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  goal: z.object({ id: z.string(), title: z.string() }),
})

export const plannedTrainingsSchema = z.array(plannedTrainingSchema)
export type PlannedTraining = z.infer<typeof plannedTrainingSchema>
