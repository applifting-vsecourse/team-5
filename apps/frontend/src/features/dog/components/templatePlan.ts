import type { ExerciseFormValues, PlanBlock } from "@/features/dog/api/dogSchemas"
import type { GoalTemplateContent } from "@/features/dog/api/goalTemplates"
import type { TrainingSession } from "@/features/dog/api/trainingEditor"

type Content = GoalTemplateContent
type Training = Content["trainings"][number]
type Step = Training["steps"][number]

const epoch = new Date(0)

function newId(): string {
  return crypto.randomUUID()
}

function emptyToNull(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ""
  return trimmed.length > 0 ? trimmed : null
}

function fields(values: ExerciseFormValues) {
  return {
    title: values.title.trim(),
    durationMinutes: values.durationMinutes ?? 0,
    instruction: emptyToNull(values.instruction),
    criterion: emptyToNull(values.criterion),
  }
}

function reorderById<T extends { id: string }>(items: T[], ids: string[]): T[] {
  if (ids.length !== items.length || ids.some((id) => !items.some((item) => item.id === id))) {
    return items
  }
  return ids.flatMap((id) => {
    const item = items.find((candidate) => candidate.id === id)
    return item ? [item] : []
  })
}

function mapTraining(
  content: Content,
  sessionId: string,
  update: (training: Training) => Training,
): Content {
  return {
    ...content,
    trainings: content.trainings.map((training) =>
      training.id === sessionId ? update(training) : training,
    ),
  }
}

export function contentToSessions(templateId: string, content: Content): TrainingSession[] {
  return content.trainings.map((training, position) => ({
    id: training.id,
    goalId: templateId,
    title: training.title,
    position,
    isArchived: training.isArchived,
    workoutLogs: [],
    scheduledTrainings: [],
    steps: training.steps.flatMap((step, index) => {
      const root: PlanBlock = {
        id: step.id,
        goalId: templateId,
        parentId: null,
        position: index,
        durationMinutes: step.durationMinutes,
        title: step.title,
        instruction: step.instruction,
        criterion: step.criterion,
        createdAt: epoch,
        updatedAt: epoch,
      }
      const children: PlanBlock[] = step.subSteps.map((child, childIndex) => ({
        id: child.id,
        goalId: templateId,
        parentId: step.id,
        position: childIndex,
        durationMinutes: child.durationMinutes,
        title: child.title,
        instruction: child.instruction,
        criterion: child.criterion,
        createdAt: epoch,
        updatedAt: epoch,
      }))
      return [root, ...children]
    }),
  }))
}

export function saveTemplateStep(
  content: Content,
  sessionId: string,
  stepId: string | null,
  parentId: string | null,
  values: ExerciseFormValues,
): Content {
  return mapTraining(content, sessionId, (training) => {
    if (stepId) {
      return {
        ...training,
        steps: training.steps.map((step) =>
          step.id === stepId
            ? { ...step, ...fields(values) }
            : {
                ...step,
                subSteps: step.subSteps.map((subStep) =>
                  subStep.id === stepId ? { ...subStep, ...fields(values) } : subStep,
                ),
              },
        ),
      }
    }
    const created = { id: newId(), ...fields(values) }
    if (!parentId) return { ...training, steps: [...training.steps, { ...created, subSteps: [] }] }
    return {
      ...training,
      steps: training.steps.map((step) =>
        step.id === parentId ? { ...step, subSteps: [...step.subSteps, created] } : step,
      ),
    }
  })
}

export function addTemplateStep(
  content: Content,
  sessionId: string,
  values: ExerciseFormValues,
): Content {
  return saveTemplateStep(content, sessionId, null, null, values)
}

export function reorderTemplateSteps(content: Content, sessionId: string, ids: string[]): Content {
  return mapTraining(content, sessionId, (training) => ({
    ...training,
    steps: reorderSteps(training.steps, ids),
  }))
}

function reorderSteps(steps: Step[], ids: string[]): Step[] {
  const roots = reorderById(steps, ids)
  if (roots !== steps) return roots
  return steps.map((step) => {
    const subSteps = reorderById(step.subSteps, ids)
    return subSteps === step.subSteps ? step : { ...step, subSteps }
  })
}

export function deleteTemplateStep(content: Content, stepId: string): Content {
  return {
    ...content,
    trainings: content.trainings.map((training) => ({
      ...training,
      steps: training.steps
        .filter((step) => step.id !== stepId)
        .map((step) => ({
          ...step,
          subSteps: step.subSteps.filter((subStep) => subStep.id !== stepId),
        })),
    })),
  }
}

export function renameTemplateSession(content: Content, sessionId: string, title: string): Content {
  return mapTraining(content, sessionId, (training) => ({ ...training, title: title.trim() }))
}

export function addTemplateTraining(
  content: Content,
  title: string,
): { content: Content; id: string } {
  const id = newId()
  return {
    id,
    content: {
      ...content,
      trainings: [...content.trainings, { id, title: title.trim(), isArchived: false, steps: [] }],
    },
  }
}

export function reorderTemplateTrainings(content: Content, ids: string[]): Content {
  return { ...content, trainings: reorderById(content.trainings, ids) }
}

export function archiveTemplateTraining(content: Content, sessionId: string): Content {
  return mapTraining(content, sessionId, (training) => ({ ...training, isArchived: true }))
}
