import { randomUUID } from 'node:crypto';
import { z } from 'zod';

const TITLE_MAX = 100;
const TEXT_MAX = 2000;
const CRITERION_MAX = 1000;
const DURATION_MAX = 480;

const stepFields = {
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(TITLE_MAX),
  durationMinutes: z.number().int().min(0).max(DURATION_MAX),
  instruction: z.string().max(TEXT_MAX).nullable(),
  criterion: z.string().max(CRITERION_MAX).nullable(),
};

const subStepSchema = z.object(stepFields);

const stepSchema = z.object({
  ...stepFields,
  subSteps: z.array(subStepSchema).default([]),
});

const trainingSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(TITLE_MAX),
  isArchived: z.boolean().default(false),
  steps: z.array(stepSchema),
});

// Version 1 is the only shape. A later version is converted here before use.
export const goalTemplateContentSchema = z.object({
  version: z.literal(1),
  principle: z.string().max(TEXT_MAX).nullable(),
  criterion: z.string().max(CRITERION_MAX).nullable(),
  trainings: z.array(trainingSchema),
});

export type GoalTemplateContent = z.infer<typeof goalTemplateContentSchema>;
export type GoalTemplateStep =
  GoalTemplateContent['trainings'][number]['steps'][number];

export type SnapshotStep = {
  id: string;
  parentId: string | null;
  position: number;
  title: string;
  durationMinutes: number;
  instruction: string | null;
  criterion: string | null;
};

export type SnapshotTraining = {
  title: string;
  position: number;
  isArchived: boolean;
  steps: SnapshotStep[];
};

const byPosition = <T extends { position: number; id: string }>(
  a: T,
  b: T,
): number => a.position - b.position || a.id.localeCompare(b.id);

export function isGeneralDiscipline(name: string | null | undefined): boolean {
  const trimmed = name?.trim() ?? '';
  return trimmed.length === 0 || trimmed.toLocaleLowerCase('cs') === 'obecné';
}

// One place that pairs disciplines across dogs (ADR 0002).
export function sameDisciplineName(left: string, right: string): boolean {
  return (
    left.trim().toLocaleLowerCase('cs') === right.trim().toLocaleLowerCase('cs')
  );
}

// Prefer the dog's own spelling when both casings are active.
export function matchingDisciplineName(
  templateDiscipline: string,
  activeNames: string[],
): string | null {
  const exact = activeNames.find(
    (name) => name.trim() === templateDiscipline.trim(),
  );
  if (exact) return exact;
  return (
    activeNames.find((name) => sameDisciplineName(name, templateDiscipline)) ??
    null
  );
}

const incomingSubStepSchema = z.object({
  ...stepFields,
  id: z.string().min(1).max(80).optional(),
});

const incomingStepSchema = incomingSubStepSchema.extend({
  subSteps: z.array(incomingSubStepSchema).default([]),
});

// Older snapshots have no ids. Reading assigns template-local ones; a later
// save persists them. Ids already stored are kept.
const incomingContentSchema = z.object({
  version: z.literal(1),
  principle: z.string().max(TEXT_MAX).nullable(),
  criterion: z.string().max(CRITERION_MAX).nullable(),
  trainings: z.array(
    z.object({
      id: z.string().min(1).max(80).optional(),
      title: z.string().trim().min(1).max(TITLE_MAX),
      isArchived: z.boolean().default(false),
      steps: z.array(incomingStepSchema),
    }),
  ),
});

export function parseGoalTemplateContent(value: unknown): GoalTemplateContent {
  const raw = incomingContentSchema.parse(value);
  return goalTemplateContentSchema.parse({
    version: 1,
    principle: raw.principle,
    criterion: raw.criterion,
    trainings: raw.trainings.map((training, trainingIndex) => ({
      id: training.id ?? `legacy-training-${trainingIndex}`,
      title: training.title,
      isArchived: training.isArchived,
      steps: training.steps.map((step, stepIndex) => ({
        id: step.id ?? `legacy-step-${trainingIndex}-${stepIndex}`,
        title: step.title,
        durationMinutes: step.durationMinutes,
        instruction: step.instruction,
        criterion: step.criterion,
        subSteps: step.subSteps.map((subStep, subIndex) => ({
          id:
            subStep.id ??
            `legacy-substep-${trainingIndex}-${stepIndex}-${subIndex}`,
          title: subStep.title,
          durationMinutes: subStep.durationMinutes,
          instruction: subStep.instruction,
          criterion: subStep.criterion,
        })),
      })),
    })),
  });
}

function freshStep(step: SnapshotStep): Omit<GoalTemplateStep, 'subSteps'> {
  return {
    id: randomUUID(),
    title: step.title,
    durationMinutes: step.durationMinutes,
    instruction: step.instruction,
    criterion: step.criterion,
  };
}

// Active trainings and their steps only. Archived trainings, dates, results
// and any id from the source goal stay out.
export function snapshotTrainings(
  principle: string | null,
  criterion: string | null,
  trainings: SnapshotTraining[],
): GoalTemplateContent {
  const active = [...trainings]
    .filter((training) => !training.isArchived)
    .sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));

  return goalTemplateContentSchema.parse({
    version: 1,
    principle,
    criterion,
    trainings: active.map((training) => {
      const roots = training.steps
        .filter((step) => step.parentId == null)
        .sort(byPosition);
      const childrenOf = (parentId: string): SnapshotStep[] =>
        training.steps
          .filter((step) => step.parentId === parentId)
          .sort(byPosition);
      return {
        id: randomUUID(),
        title: training.title,
        isArchived: false,
        steps: roots.map((root) => ({
          ...freshStep(root),
          subSteps: childrenOf(root.id).map((child) => freshStep(child)),
        })),
      };
    }),
  });
}

export function countTemplateContent(content: GoalTemplateContent): {
  trainingCount: number;
  stepCount: number;
} {
  const trainings = content.trainings.filter(
    (training) => !training.isArchived,
  );
  const stepCount = trainings.reduce(
    (sum, training) =>
      sum +
      training.steps.reduce(
        (steps, step) => steps + 1 + step.subSteps.length,
        0,
      ),
    0,
  );
  return { trainingCount: trainings.length, stepCount };
}
