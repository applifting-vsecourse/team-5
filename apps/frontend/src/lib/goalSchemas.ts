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
export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>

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
const plannedTrainingSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  goal: z.object({ id: z.string(), title: z.string() }),
})

export const plannedTrainingsSchema = z.array(plannedTrainingSchema)
export type PlannedTraining = z.infer<typeof plannedTrainingSchema>

export const sessionSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  title: z.string(),
  position: z.number(),
  isArchived: z.boolean(),
  steps: z.array(planBlockSchema),
  workoutLogs: z.array(z.object({ id: z.string(), completedAt: z.coerce.date() })).optional(),
  scheduledTrainings: z
    .array(
      z.object({
        id: z.string(),
        date: z.coerce.date(),
        status: z.enum(["PLANNED", "COMPLETED", "SKIPPED"]),
      }),
    )
    .optional(),
})

export type TrainingSession = z.infer<typeof sessionSchema>

const planGoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdBy: z.object({ name: z.string() }).nullable().optional(),
  criterion: z.string().nullable(),
  principle: z.string().nullable(),
  deadline: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]),
  sessions: z.array(sessionSchema),
})

export const planSchema = z.array(
  z.object({
    id: z.string(),
    isArchived: z.boolean(),
    discipline: z.object({ id: z.string(), name: z.string() }),
    goals: z.array(planGoalSchema),
  }),
)

export type DogPlan = z.infer<typeof planSchema>
export type PlanGoal = z.infer<typeof planGoalSchema>

// Live goals use the goal API. A template passes commands that rewrite its snapshot.
export type SessionCommands = {
  saveStep: (input: {
    sessionId: string
    stepId: string | null
    parentId: string | null
    values: ExerciseFormValues
  }) => Promise<void>
  reorderSteps: (sessionId: string, ids: string[]) => Promise<void>
  deleteStep: (stepId: string) => Promise<void>
  renameSession: (sessionId: string, title: string) => Promise<void>
  addStep: (sessionId: string, values: ExerciseFormValues) => Promise<void>
}

export type GoalTemplateSummary = {
  id: string
  title: string
  discipline: string
  trainingCount: number
  stepCount: number
  updatedAt: Date
}

export function isTemplatableDiscipline(discipline: string | null | undefined): boolean {
  const name = discipline?.trim() ?? ""
  return name.length > 0 && name.toLocaleLowerCase("cs") !== "obecné"
}

export function sameLabel(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase("cs") === right.trim().toLocaleLowerCase("cs")
}

export function sameDiscipline(left: string, right: string): boolean {
  return sameLabel(left, right)
}

export function countPhrase(count: number, one: string, few: string, many: string): string {
  if (count === 1) return `1 ${one}`
  if (count >= 2 && count <= 4) return `${count} ${few}`
  return `${count} ${many}`
}
