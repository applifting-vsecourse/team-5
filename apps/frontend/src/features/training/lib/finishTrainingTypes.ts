import type { CompleteTrainingInput } from "@/features/training/api/trainingSchemas"
import { type TrainingReturnTo } from "@/features/training/lib/trainingReturn"

export type FinishTrainingDog = { id: string; name: string; color?: number; hasTrainer?: boolean }
export type FinishTrainingGoal = { id: string; title: string }
export type FinishTrainingFormProps = {
  trainingId: string
  dog: FinishTrainingDog
  goal: FinishTrainingGoal
  plannedDurationMinutes?: number
  stepCount?: number
  zpet?: TrainingReturnTo
  onSubmit?: (data: CompleteTrainingInput) => void | Promise<void>
  isPending?: boolean
}
