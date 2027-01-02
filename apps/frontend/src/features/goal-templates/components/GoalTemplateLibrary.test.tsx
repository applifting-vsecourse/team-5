import { describe, expect, it } from "vitest"

import { groupTemplates } from "./GoalTemplateLibrary"

describe("groupTemplates", () => {
  it("groups a trainer’s templates by discipline", () => {
    const updatedAt = new Date("2026-12-01")
    const groups = groupTemplates([
      {
        id: "b",
        title: "Beta",
        discipline: "přivolání",
        trainingCount: 1,
        stepCount: 2,
        updatedAt,
      },
      {
        id: "a",
        title: "Alfa",
        discipline: "Poslušnost",
        trainingCount: 2,
        stepCount: 4,
        updatedAt,
      },
      {
        id: "c",
        title: "Gama",
        discipline: "Poslušnost",
        trainingCount: 1,
        stepCount: 1,
        updatedAt,
      },
      {
        id: "d",
        title: "Delta",
        discipline: "Přivolání",
        trainingCount: 1,
        stepCount: 1,
        updatedAt,
      },
    ])

    expect(
      groups.map(([discipline, items]) => [discipline, items.map((item) => item.title)]),
    ).toEqual([
      ["Poslušnost", ["Alfa", "Gama"]],
      ["přivolání", ["Beta", "Delta"]],
    ])
  })
})
