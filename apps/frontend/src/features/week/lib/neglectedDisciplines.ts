import type { DogListItem } from "@/lib/dogsListQueryOptions"

import type { WeekTraining } from "@/features/week/api/weekQueryOptions"

export type NeglectedDisciplines = {
  dog: DogListItem
  disciplines: string[]
}

// Disciplines are matched by name regardless of case (ADR 0002).
const disciplineKey = (name: string) => name.trim().toLocaleLowerCase("cs")

/**
 * Active disciplines of each dog without a planned or completed training in the
 * given week (#95). A skipped training does not count as training.
 */
export function findNeglectedDisciplines(
  dogs: DogListItem[],
  trainings: WeekTraining[],
): NeglectedDisciplines[] {
  return dogs.flatMap((dog) => {
    const trained = new Set(
      trainings
        .filter((training) => training.dog.id === dog.id && training.status !== "SKIPPED")
        .map((training) => training.goal.discipline)
        .filter((discipline): discipline is string => Boolean(discipline?.trim()))
        .map(disciplineKey),
    )
    const seen = new Set<string>()
    const disciplines = dog.disciplines.filter((discipline) => {
      const key = disciplineKey(discipline)
      if (!key || trained.has(key) || seen.has(key)) return false
      seen.add(key)
      return true
    })
    return disciplines.length ? [{ dog, disciplines }] : []
  })
}
