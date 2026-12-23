import { z } from "zod"

import { todayCalendarDate } from "@/lib/calendarDate"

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

const profileFields = {
  birthDate: z.iso
    .date("Zadej platné datum.")
    .refine((value) => value <= todayCalendarDate(), "Datum narození nesmí být v budoucnosti.")
    .optional()
    .or(z.literal("")),
  weightKg: z
    .number()
    .min(0.1, "Váha musí být alespoň 0,1 kg.")
    .max(200, "Maximální váha je 200 kg.")
    .multipleOf(0.01, "Váha může mít nejvýš dvě desetinná místa.")
    .nullable()
    .optional(),
}
export const createDogInputSchema = z.object({
  ...profileFields,
  name: z
    .string()
    .trim()
    .min(1, "Jméno psa je povinné")
    .max(40, "Maximální délka jména je 40 znaků"),
  breed: z
    .string()
    .trim()
    .max(100, "Maximální délka plemene je 100 znaků")
    .optional()
    .or(z.literal("")),
  color: dogColorSchema,
  disciplines: z.array(z.string().trim().max(40)).default([]),
  photo: z.instanceof(File).optional().nullable(),
})

export const updateDogInputSchema = z.object({
  ...profileFields,
  name: z
    .string()
    .trim()
    .min(1, "Jméno psa je povinné")
    .max(40, "Maximální délka jména je 40 znaků")
    .optional(),
  breed: z
    .string()
    .trim()
    .max(100, "Maximální délka plemene je 100 znaků")
    .optional()
    .nullable()
    .or(z.literal("")),
  color: dogColorSchema.optional(),
  disciplines: z.array(z.string().trim().max(40)).optional(),
  photo: z.instanceof(File).optional().nullable(),
  removePhoto: z.boolean().optional(),
})

export type Dog = z.infer<typeof dogSchema>
export type CreateDogInput = z.infer<typeof createDogInputSchema>
export type UpdateDogInput = z.infer<typeof updateDogInputSchema>

export const dogFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Jméno psa je povinné")
    .max(40, "Maximální délka jména je 40 znaků"),
  breed: z.string().trim().max(100, "Maximální délka plemene je 100 znaků"),
  birthDate: z.iso
    .date("Zadej platné datum.")
    .refine((value) => value <= todayCalendarDate(), "Datum narození nesmí být v budoucnosti.")
    .or(z.literal("")),
  weightKg: z.string().superRefine((value, ctx) => {
    const trimmed = value.trim()
    if (!trimmed) return
    const num = Number(trimmed)
    if (!Number.isFinite(num)) {
      ctx.addIssue({ code: "custom", message: "Zadej platnou váhu." })
      return
    }
    const parsed = profileFields.weightKg.safeParse(num)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({ code: "custom", message: issue.message })
      }
    }
  }),
  color: dogColorSchema,
  disciplines: z.array(z.string().trim().max(40)),
})

export type DogFormValues = z.infer<typeof dogFormSchema>

export const dogGoalSchema = z.object({
  id: z.string(),
  dogId: z.string(),
  createdBy: z.object({ id: z.string().nullable(), name: z.string() }),
  title: z.string().min(1),
  discipline: z.string().nullable(),
  principle: z.string().nullable(),
  criterion: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "PAUSED", "ARCHIVED"]),
  order: z.number(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const dogGoalsSchema = z.array(dogGoalSchema)

// Limits match the API (goal.dto.ts). An empty discipline means "none".
export const goalFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Název cíle je povinný")
    .max(100, "Název cíle může mít nejvýš 100 znaků"),
  discipline: z.string().max(60),
  criterion: z.string().trim().max(1000, "Kritérium může mít nejvýš 1000 znaků").optional(),
  deadline: z.union([z.iso.date("Zadejte platné datum"), z.literal("")]).optional(),
  principle: z.string().trim().max(2000, "Princip může mít nejvýš 2000 znaků"),
})

export type DogGoal = z.infer<typeof dogGoalSchema>
export type GoalFormValues = z.infer<typeof goalFormSchema>

export const planBlockSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  parentId: z.string().nullable().optional(),
  position: z.number(),
  durationMinutes: z.number().int().min(0).max(480).optional(),
  title: z.string(),
  instruction: z.string().nullable(),
  criterion: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const planBlocksSchema = z.array(planBlockSchema)

// Limits match the API (plan-block.dto.ts).
export const exerciseFormSchema = z.object({
  durationMinutes: z.number().int().min(0).max(480).optional(),
  title: z
    .string()
    .trim()
    .min(1, "Název cviku je povinný")
    .max(100, "Název cviku může mít nejvýš 100 znaků"),
  instruction: z.string().trim().max(2000, "Instrukce může mít nejvýš 2000 znaků"),
  criterion: z.string().trim().max(1000, "Kritérium může mít nejvýš 1000 znaků"),
})

export type PlanBlock = z.infer<typeof planBlockSchema>

// A goal's training planned for one calendar day (#71).
export const trainingSchema = z.object({
  id: z.string(),
  trainingId: z.string().optional(),
  goalId: z.string(),
  dogId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["PLANNED", "COMPLETED", "SKIPPED"]),
  createdAt: z.coerce.date(),
})

export const trainingsSchema = z.array(trainingSchema)

export type Training = z.infer<typeof trainingSchema>

// A dog's training still to be done, shown in its Activities (#74).
export const plannedTrainingSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  goal: z.object({ id: z.string(), title: z.string() }),
})

export const plannedTrainingsSchema = z.array(plannedTrainingSchema)

export type PlannedTraining = z.infer<typeof plannedTrainingSchema>
export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>

export const dogActivitySchema = z.object({
  mistakeDetails: z.array(z.string()).optional(),
  id: z.string(),
  dogId: z.string().optional(),
  title: z.string(),
  discipline: z.string().nullable().optional(),
  status: z
    .enum(["completed", "skipped", "COMPLETED", "SKIPPED"])
    .transform((s) => s.toLowerCase() as "completed" | "skipped"),
  completedAt: z.coerce.date().optional(),
  date: z.string().optional(),
  successRate: z.number().min(0).max(100).nullable().optional(),
  rating: z.number().min(1).max(5).nullable().optional(),
  focus: z.enum(["YES", "PARTIALLY", "NO"]).nullable().optional(),
  repeatedMistakes: z.enum(["YES", "PARTIALLY", "NO"]).nullable().optional(),
  sleepQuality: z.enum(["GOOD", "POOR"]).nullable().optional(),
  environment: z.enum(["HOME", "OUTDOORS", "TRAINING_GROUND"]).nullable().optional(),
  note: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
  skipReason: z.string().nullable().optional(),
  messages: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        createdAt: z.coerce.date(),
        author: z.object({ id: z.string().nullable(), name: z.string() }),
      }),
    )
    .optional(),
})

export const dogActivitiesSchema = z.array(dogActivitySchema)

// One page of a dog's records from the API (#79).
export const dogActivityPageSchema = z.object({
  items: dogActivitiesSchema,
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
})

export type DogActivity = z.infer<typeof dogActivitySchema>

// Private lesson / seminar notes (#70). Only the dog owner sees them.
export const dogNoteSchema = z.object({
  id: z.string(),
  dogId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(1),
  text: z.string().min(1),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const dogNotesSchema = z.array(dogNoteSchema)

export const dogNoteFormSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Zadejte datum ve formátu RRRR-MM-DD"),
  title: z.string().trim().min(1, "Název je povinný").max(100, "Název může mít nejvýš 100 znaků"),
  text: z.string().trim().min(1, "Text je povinný").max(2000, "Text může mít nejvýš 2000 znaků"),
})

export type DogNote = z.infer<typeof dogNoteSchema>
export type DogNoteFormValues = z.infer<typeof dogNoteFormSchema>
export { dogMetricsSchema, type DogMetrics } from "@/lib/dogMetrics"
