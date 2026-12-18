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
  const seen = new Set<string>();
  const disciplines = (input.disciplines ?? [])
    .map((name) => name.trim())
    .filter((name) => {
      const key = name.toLocaleLowerCase('cs');
      if (!name || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const text = (value?: string | null) => value?.trim() || null;
  return { disciplines, bio: text(input.bio), contact: text(input.contact) };
}
