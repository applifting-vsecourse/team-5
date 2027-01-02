import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

/** Optional trainer introduction (#92); every field may be empty. */
export const trainerProfileSchema = z.object({
  disciplines: z.array(z.string()).default([]),
  bio: z.string().nullable().default(null),
  contact: z.string().nullable().default(null),
})

export type TrainerProfile = z.infer<typeof trainerProfileSchema>

export const emptyTrainerProfile: TrainerProfile = { disciplines: [], bio: null, contact: null }

export const isTrainerProfileEmpty = (profile: TrainerProfile) =>
  !profile.disciplines.length && !profile.bio && !profile.contact

export const trainerProfileKeys = {
  all: ["trainer-profile"] as const,
  own: () => [...trainerProfileKeys.all, "own"] as const,
  ofTrainer: (trainerId: string) => [...trainerProfileKeys.all, "trainer", trainerId] as const,
}

/** Profile of a trainer the handler is connected to or shares a dog with. */
export function trainerProfileQueryOptions(trainerId: string) {
  return queryOptions({
    queryKey: trainerProfileKeys.ofTrainer(trainerId),
    queryFn: async () =>
      trainerProfileSchema.parse(
        await api.get(`trainers/${encodeURIComponent(trainerId)}/profile`).json(),
      ),
  })
}
