import { useQuery } from "@tanstack/react-query"

import { TrainerIntro } from "@/components/TrainerIntro"
import { trainerProfileQueryOptions } from "@/lib/trainerProfile"

/** Loads and shows the introduction of a trainer the handler shares a dog with. */
export function SharedTrainerIntro({
  trainerId,
  className,
}: {
  trainerId: string
  className?: string
}) {
  const { data } = useQuery(trainerProfileQueryOptions(trainerId))
  return data ? (
    <TrainerIntro
      profile={data}
      className={className}
    />
  ) : null
}
