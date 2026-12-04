// Steps of the "Začínáme" checklist (#239), in the order they are shown.
// Each one is done when the matching data really exists; nothing is stored.
export const HANDLER_ONBOARDING_STEPS = [
  'dog',
  'trainer',
  'goal',
  'plannedTraining',
  'completedTraining',
] as const;

export const TRAINER_ONBOARDING_STEPS = [
  'invitation',
  'client',
  'clientGoal',
  'clientTraining',
] as const;

export type HandlerOnboardingStepId = (typeof HANDLER_ONBOARDING_STEPS)[number];
export type TrainerOnboardingStepId = (typeof TRAINER_ONBOARDING_STEPS)[number];
export type OnboardingStepId =
  HandlerOnboardingStepId | TrainerOnboardingStepId;

export type OnboardingStep = { id: OnboardingStepId; isDone: boolean };
