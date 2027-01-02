import { z } from "zod"

const focusLevelSchema = z.enum(["YES", "PARTIALLY", "NO"])
export type FocusLevel = z.infer<typeof focusLevelSchema>

const mistakeLevelSchema = z.enum(["YES", "PARTIALLY", "NO"])
export type MistakeLevel = z.infer<typeof mistakeLevelSchema>

const sleepQualitySchema = z.enum(["GOOD", "POOR"])
export type SleepQuality = z.infer<typeof sleepQualitySchema>

const trainingEnvironmentSchema = z.enum(["HOME", "OUTDOORS", "TRAINING_GROUND"])
export type TrainingEnvironment = z.infer<typeof trainingEnvironmentSchema>

export type CompleteTrainingInput = {
  mistakeDetails?: string[]
  successRate?: number
  focus?: FocusLevel
  repeatedMistakes?: MistakeLevel
  sleepQuality?: SleepQuality
  environment?: TrainingEnvironment
  note?: string
  videoUrl?: string
}

export const completedActivitySchema = z.object({
  mistakeDetails: z.array(z.string()).optional(),
  id: z.string(),
  dogId: z.string().optional(),
  title: z.string(),
  discipline: z.string().nullable().optional(),
  status: z.string(),
  completedAt: z.coerce.date().optional(),
  successRate: z.number().nullable().optional(),
  rating: z.number().nullable().optional(),
  focus: focusLevelSchema.nullable().optional(),
  repeatedMistakes: mistakeLevelSchema.nullable().optional(),
  sleepQuality: sleepQualitySchema.nullable().optional(),
  environment: trainingEnvironmentSchema.nullable().optional(),
  note: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
})

export type CompletedActivity = z.infer<typeof completedActivitySchema>

const trainingDetailExerciseSchema = z.object({
  id: z.string(),
  position: z.number(),
  title: z.string(),
  durationMinutes: z.number().int().min(0).max(480).optional(),
  instruction: z.string().nullable(),
  criterion: z.string().nullable(),
})

export type TrainingDetailExercise = z.infer<typeof trainingDetailExerciseSchema>

export const trainingDetailSchema = z.object({
  unreadReplyIds: z.array(z.string()).default([]),
  canTrain: z.boolean().optional(),
  training: z.object({ id: z.string(), title: z.string() }).optional(),
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["PLANNED", "COMPLETED", "SKIPPED"]),
  dog: z.object({
    id: z.string(),
    name: z.string(),
    color: z.number(),
    hasTrainer: z.boolean().optional(),
  }),
  goal: z.object({
    id: z.string(),
    title: z.string(),
  }),
  exercises: z.array(trainingDetailExerciseSchema),
})

export type TrainingDetail = z.infer<typeof trainingDetailSchema>
