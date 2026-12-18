import { describe, expect, it } from "vitest"

import type { DogListItem } from "@/lib/dogsListQueryOptions"

import type { WeekTraining } from "@/features/week/api/weekQueryOptions"

import { findNeglectedDisciplines } from "./neglectedDisciplines"

const dog = (overrides: Partial<DogListItem> = {}): DogListItem => ({
  id: "d1",
  name: "Rex",
  color: 1,
  disciplines: [],
  ...overrides,
})

const training = (
  dogId: string,
  discipline: string | null,
  status: WeekTraining["status"] = "PLANNED",
): WeekTraining => ({
  id: `${dogId}-${discipline}-${status}`,
  date: "2026-10-21",
  status,
  dog: { id: dogId, name: dogId, color: 1 },
  goal: { id: "g", title: "Cíl", discipline },
  exercises: [],
})

describe("findNeglectedDisciplines", () => {
  it("matches disciplines by name regardless of case and surrounding spaces", () => {
    const result = findNeglectedDisciplines(
      [dog({ disciplines: ["Poslušnost", "Agility"] })],
      [training("d1", " poslušnost ", "COMPLETED")],
    )
    expect(result.map(({ dog, disciplines }) => [dog.id, disciplines])).toEqual([
      ["d1", ["Agility"]],
    ])
  })

  it("does not count skipped trainings or trainings of another dog", () => {
    const result = findNeglectedDisciplines(
      [dog({ disciplines: ["Agility"] })],
      [training("d1", "Agility", "SKIPPED"), training("d2", "Agility")],
    )
    expect(result[0]?.disciplines).toEqual(["Agility"])
  })

  it("omits dogs without disciplines or with all of them trained", () => {
    const result = findNeglectedDisciplines(
      [dog(), dog({ id: "d2", disciplines: ["Stopa"] })],
      [training("d2", "Stopa")],
    )
    expect(result).toEqual([])
  })

  it("lists a duplicated discipline name once", () => {
    const result = findNeglectedDisciplines([dog({ disciplines: ["Stopa", "stopa"] })], [])
    expect(result[0]?.disciplines).toEqual(["Stopa"])
  })
})
