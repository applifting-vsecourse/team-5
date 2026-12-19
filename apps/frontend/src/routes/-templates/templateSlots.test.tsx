import { render } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { TrainingSession } from "@/lib/goalSchemas"

import type { GoalTemplateDetail } from "@/features/goal-templates/api/goalTemplates"

import { TemplateGoalForm } from "./TemplateGoalForm"
import { TemplateSessionEditor } from "./TemplateSessionEditor"
import { TemplateSessionList } from "./TemplateSessionList"

const { received } = vi.hoisted(() => {
  const props: Record<string, Record<string, unknown>> = {}
  return { received: props }
})

vi.mock("@/features/goal/components/SessionEditor", () => ({
  SessionEditor: (props: Record<string, unknown>) => {
    received.editor = props
    return null
  },
}))
vi.mock("@/features/goal/components/GoalSessionList", () => ({
  GoalSessionList: (props: Record<string, unknown>) => {
    received.list = props
    return null
  },
}))
vi.mock("@/features/goal/components/GoalForm", () => ({
  GoalForm: (props: Record<string, unknown>) => {
    received.form = props
    return null
  },
}))

const updatedAt = new Date("2026-12-01T10:00:00Z")
const template = {
  id: "tpl-1",
  title: "Přivolání vzor",
  discipline: "Poslušnost",
  updatedAt,
  content: { version: 1, principle: "Odměňuj u nohy", criterion: "Do 3 s", trainings: [] },
} as unknown as GoalTemplateDetail
const session = {
  id: "s1",
  title: "Lekce 1",
  isArchived: true,
  steps: [],
} as unknown as TrainingSession
const noop = vi.fn()

// The template route composes dog-feature components into the goal-templates
// page; these adapters decide what the dog components may do on a template.
describe("template route slots", () => {
  beforeEach(() => {
    for (const key of Object.keys(received)) delete received[key]
  })

  it("opens the session editor on a stand-in dog and goal, without scheduling", () => {
    render(
      <TemplateSessionEditor
        template={template}
        session={session}
        sessions={[session]}
        commands={{} as never}
        onBack={noop}
        onDirtyChange={noop}
      />,
    )
    expect(received.editor).toMatchObject({
      session,
      isReadOnly: true,
      canSchedule: false,
      dog: { id: "template-tpl-1", disciplines: ["Poslušnost"], isArchived: false },
      goal: {
        id: "tpl-1",
        title: "Přivolání vzor",
        principle: "Odměňuj u nohy",
        criterion: "Do 3 s",
        status: "ACTIVE",
      },
    })
  })

  it("lists template trainings as editable and hides scheduling", () => {
    render(
      <TemplateSessionList
        sessions={[session]}
        isReordering={false}
        isArchiving={false}
        onOpen={noop}
        onReorder={noop}
        onArchive={noop}
        onAdd={noop}
      />,
    )
    expect(received.list).toMatchObject({ isReadOnly: false, isScheduleVisible: false })
  })

  it("edits the template goal with a required discipline and no deadline", () => {
    render(
      <TemplateGoalForm
        disciplines={["Poslušnost"]}
        onAddDiscipline={noop}
        onDirtyChange={noop}
        defaultValues={{ title: "Přivolání vzor" } as never}
        isPending={false}
        onSubmit={vi.fn().mockResolvedValue(undefined)}
      />,
    )
    expect(received.form).toMatchObject({
      isDeadlineVisible: false,
      isDisciplineRequired: true,
      submitLabel: "Uložit změny",
    })
  })
})
