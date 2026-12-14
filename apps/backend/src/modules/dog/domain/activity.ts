import {
  FocusLevel,
  MistakeLevel,
  SleepQuality,
  TrainingEnvironment,
  WorkoutStatus,
} from '@/modules/dog/domain/enums';
import { TrainingMessage } from '@/modules/dog/domain/training-message';
import { Author } from '@/shared/auth/domain/present-author';

export {
  FocusLevel,
  MistakeLevel,
  SleepQuality,
  TrainingEnvironment,
  WorkoutStatus,
};

export type WorkoutLog = {
  id: string;
  dogId: string;
  goalId: string | null;
  trainingId: string | null;
  authorId: string | null;
  title: string;
  discipline: string | null;
  status: WorkoutStatus;
  completedAt: Date;
  successRate: number | null;
  rating: number | null;
  focus: FocusLevel | null;
  repeatedMistakes: MistakeLevel | null;
  sleepQuality: SleepQuality | null;
  environment: TrainingEnvironment | null;
  note: string | null;
  videoUrl: string | null;
  mistakeDetails: string[];
  scheduledTrainingId: string | null;
  skipReason: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ActivityWithMessages = WorkoutLog & {
  messages: (TrainingMessage & { author: Author | null })[];
};

// One page of a dog's records (#79) and how many there are in total.
export type ActivityPage = {
  items: ActivityWithMessages[];
  total: number;
};

export type CreateActivityData = {
  title: string;
  discipline?: string;
  status?: WorkoutStatus;
  completedAt?: string | Date;
  successRate?: number;
  rating?: number;
  focus?: FocusLevel;
  repeatedMistakes?: MistakeLevel;
  sleepQuality?: SleepQuality;
  environment?: TrainingEnvironment;
  note?: string;
  videoUrl?: string;
  skipReason?: string;
};
