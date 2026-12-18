import { sameDisciplineName } from '@/modules/dog/domain/goal-template-content';

// Optional trainer introduction shown to handlers (#92). Every field may be
// empty; a trainer without a saved profile has the empty one.
export type TrainerProfile = {
  disciplines: string[];
  bio: string | null;
  contact: string | null;
};

export const TRAINER_PROFILE_LIMITS = {
  disciplines: 10,
  disciplineLength: 60,
  bio: 300,
  contact: 200,
} as const;

// What an unauthenticated invitation link may show: the introduction without
// the contact, which only handlers the trainer works with see (a public trainer
// profile is out of scope of #92).
export type TrainerIntro = Pick<TrainerProfile, 'disciplines' | 'bio'>;

export const emptyTrainerProfile = (): TrainerProfile => ({
  disciplines: [],
  bio: null,
  contact: null,
});

/**
 * Trims every field, turns blank text into null and drops blank or repeated
 * disciplines (compared regardless of case, ADR 0002), keeping the first spelling.
 */
export function normalizeTrainerProfile(input: {
  disciplines?: string[] | null;
  bio?: string | null;
  contact?: string | null;
}): TrainerProfile {
  const disciplines: string[] = [];
  for (const name of (input.disciplines ?? []).map((item) => item.trim())) {
    if (name && !disciplines.some((kept) => sameDisciplineName(kept, name))) {
      disciplines.push(name);
    }
  }
  const text = (value?: string | null) => value?.trim() || null;
  return { disciplines, bio: text(input.bio), contact: text(input.contact) };
}
