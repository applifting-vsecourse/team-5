export const GoalStatus = {
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  PAUSED: 'PAUSED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type GoalStatus = (typeof GoalStatus)[keyof typeof GoalStatus];

export const WorkoutStatus = {
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
} as const;
export type WorkoutStatus = (typeof WorkoutStatus)[keyof typeof WorkoutStatus];

export const FocusLevel = {
  YES: 'YES',
  PARTIALLY: 'PARTIALLY',
  NO: 'NO',
} as const;
export type FocusLevel = (typeof FocusLevel)[keyof typeof FocusLevel];

export const MistakeLevel = {
  YES: 'YES',
  PARTIALLY: 'PARTIALLY',
  NO: 'NO',
} as const;
export type MistakeLevel = (typeof MistakeLevel)[keyof typeof MistakeLevel];

export const SleepQuality = {
  GOOD: 'GOOD',
  POOR: 'POOR',
} as const;
export type SleepQuality = (typeof SleepQuality)[keyof typeof SleepQuality];

export const TrainingEnvironment = {
  HOME: 'HOME',
  OUTDOORS: 'OUTDOORS',
  TRAINING_GROUND: 'TRAINING_GROUND',
} as const;
export type TrainingEnvironment =
  (typeof TrainingEnvironment)[keyof typeof TrainingEnvironment];

export const TrainingStatus = {
  PLANNED: 'PLANNED',
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
} as const;
export type TrainingStatus =
  (typeof TrainingStatus)[keyof typeof TrainingStatus];

export const TrainingNotificationKind = {
  NEW_RECORD: 'NEW_RECORD',
  CLIENT_MESSAGE: 'CLIENT_MESSAGE',
  TRAINER_REPLY: 'TRAINER_REPLY',
} as const;
export type TrainingNotificationKind =
  (typeof TrainingNotificationKind)[keyof typeof TrainingNotificationKind];
