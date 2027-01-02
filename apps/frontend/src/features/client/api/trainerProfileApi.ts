import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { trainerProfileKeys, trainerProfileSchema, type TrainerProfile } from "@/lib/trainerProfile"

// Limits match the API (trainer-profile.dto.ts).
export const TRAINER_PROFILE_LIMITS = {
  disciplines: 10,
  disciplineLength: 60,
  bio: 300,
  contact: 200,
} as const

/** Form values: disciplines are typed as one comma-separated line. */
export const trainerProfileFormSchema = z.object({
  disciplines: z
    .string()
    .refine(
      (value) => splitDisciplines(value).length <= TRAINER_PROFILE_LIMITS.disciplines,
      `Zadej nejvýš ${TRAINER_PROFILE_LIMITS.disciplines} disciplín.`,
    )
    .refine(
      (value) =>
        splitDisciplines(value).every(
          (name) => name.length <= TRAINER_PROFILE_LIMITS.disciplineLength,
        ),
      `Název disciplíny může mít nejvýš ${TRAINER_PROFILE_LIMITS.disciplineLength} znaků.`,
    ),
  bio: z
    .string()
    .trim()
    .max(
      TRAINER_PROFILE_LIMITS.bio,
      `Představení může mít nejvýš ${TRAINER_PROFILE_LIMITS.bio} znaků.`,
    ),
  contact: z
    .string()
    .trim()
    .max(
      TRAINER_PROFILE_LIMITS.contact,
      `Kontakt může mít nejvýš ${TRAINER_PROFILE_LIMITS.contact} znaků.`,
    ),
})

export type TrainerProfileFormValues = z.infer<typeof trainerProfileFormSchema>

export function splitDisciplines(value: string): string[] {
  return value
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
}

export const toTrainerProfileFormValues = (profile: TrainerProfile): TrainerProfileFormValues => ({
  disciplines: profile.disciplines.join(", "),
  bio: profile.bio ?? "",
  contact: profile.contact ?? "",
})

export function ownTrainerProfileQueryOptions() {
  return queryOptions({
    queryKey: trainerProfileKeys.own(),
    queryFn: async () => trainerProfileSchema.parse(await api.get("trainer-profile").json()),
  })
}

export async function updateTrainerProfile(
  values: TrainerProfileFormValues,
): Promise<TrainerProfile> {
  const json = await api
    .put("trainer-profile", {
      json: {
        disciplines: splitDisciplines(values.disciplines),
        bio: values.bio.trim() || null,
        contact: values.contact.trim() || null,
      },
    })
    .json()
  return trainerProfileSchema.parse(json)
}
