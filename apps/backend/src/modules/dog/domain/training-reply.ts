export type TrainingReplyDogSummary = {
  id: string;
  name: string;
  color: number;
};

export type TrainingReplyWorkoutLogSummary = {
  id: string;
  title: string;
  dog: TrainingReplyDogSummary;
};

export type TrainingReplyScheduledTrainingSummary = {
  id: string;
  date: Date;
  training: { id: string; title: string };
  dog: TrainingReplyDogSummary;
  workoutLog: { id: string } | null;
};

export type TrainingReplyItem = {
  id: string;
  recipientId: string;
  workoutLogId: string | null;
  scheduledTrainingId: string | null;
  kind: string;
  createdAt: Date;
  workoutLog: TrainingReplyWorkoutLogSummary | null;
  scheduledTraining: TrainingReplyScheduledTrainingSummary | null;
};

export type AcknowledgeRepliesResult = {
  ok: boolean;
};
