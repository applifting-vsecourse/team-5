import { describe, expect, it } from "vitest"

import type { GoalTemplateContent } from "@/features/goal-templates/api/goalTemplates"

import {
  addTemplateStep,
  archiveTemplateTraining,
  contentToSessions,
  deleteTemplateStep,
  reorderTemplateSteps,
  saveTemplateStep,
} from "./templatePlan"

const content: GoalTemplateContent = {
  version: 1,
  principle: null,
  criterion: null,
  trainings: [
    {
      id: "training",
      title: "Základ",
      isArchived: false,
      steps: [
        {
          id: "root",
          title: "Přivolání",
          durationMinutes: 5,
          instruction: null,
          criterion: null,
          subSteps: [
            {
              id: "part",
              title: "Zblízka",
              durationMinutes: 2,
              instruction: null,
              criterion: null,
            },
          ],
        },
      ],
    },
  ],
}

const values = {
  title: "Nový",
  instruction: "  ",
  criterion: "Přijde",
  durationMinutes: 3,
}

describe("template plan", () => {
  it("maps steps onto the session shape the training editor already uses", () => {
    const [session] = contentToSessions("template", content)
    expect(session?.steps.map((step) => [step.id, step.parentId ?? null])).toEqual([
      ["root", null],
      ["part", "root"],
    ])
  })

  it("saves a step into the snapshot and keeps the ids it already has", () => {
    const next = saveTemplateStep(content, "training", "root", null, {
      ...values,
      title: "Upravené",
    })
    expect(next.trainings[0]?.steps[0]).toMatchObject({
      id: "root",
      title: "Upravené",
      instruction: null,
      criterion: "Přijde",
    })
    expect(next.trainings[0]?.steps[0]?.subSteps).toHaveLength(1)
  })

  it("adds, reorders and archives without dropping the other training", () => {
    const added = addTemplateStep(content, "training", values)
    const created = added.trainings[0]?.steps[1]
    expect(created?.id).toEqual(expect.any(String))
    expect(created?.id).not.toBe("root")
    const reordered = reorderTemplateSteps(added, "training", [created!.id, "root"])
    expect(reordered.trainings[0]?.steps.map((step) => step.id)).toEqual([created!.id, "root"])
    const archived = archiveTemplateTraining(reordered, "training")
    expect(archived.trainings[0]?.isArchived).toBe(true)
    expect(deleteTemplateStep(archived, "part").trainings[0]?.steps[1]?.subSteps).toEqual([])
  })
})
