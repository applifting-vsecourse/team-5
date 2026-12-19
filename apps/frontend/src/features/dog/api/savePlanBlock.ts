import { api } from "@/lib/api-client"
import { planBlockSchema, type ExerciseFormValues, type PlanBlock } from "@/lib/goalSchemas"

// Where a new exercise goes: an index in the plan, or the end when missing.
export type NewExercise = ExerciseFormValues & { insertAt?: number }

export async function updatePlanBlock(
  blockId: string,
  values: ExerciseFormValues,
): Promise<PlanBlock> {
  const json = await api.patch(`blocks/${blockId}`, { json: values }).json()
  return planBlockSchema.parse(json)
}

export async function deletePlanBlock(blockId: string): Promise<void> {
  await api.delete(`blocks/${blockId}`)
}
