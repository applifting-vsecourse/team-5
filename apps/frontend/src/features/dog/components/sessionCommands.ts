import type { ExerciseFormValues } from "@/features/dog/api/dogSchemas"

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
