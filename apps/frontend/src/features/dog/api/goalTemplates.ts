import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"

import { dogGoalSchema, type DogGoal } from "./dogSchemas"

export const goalTemplateSchema = z.object({
  id: z.string(),
  title: z.string(),
  discipline: z.string(),
  trainingCount: z.number().int().nonnegative(),
  stepCount: z.number().int().nonnegative(),
  updatedAt: z.coerce.date(),
})

export type GoalTemplateSummary = z.infer<typeof goalTemplateSchema>

const goalTemplateListSchema = z.array(goalTemplateSchema)

export const goalTemplateKeys = {
  forDog: (dogId: string) => [...dogKeys.detail(dogId), "goal-templates"] as const,
  forDiscipline: (discipline: string) =>
    ["goal-templates", discipline.trim().toLocaleLowerCase("cs")] as const,
}

export function isTemplatableDiscipline(discipline: string | null | undefined): boolean {
  const name = discipline?.trim() ?? ""
  return name.length > 0 && name.toLocaleLowerCase("cs") !== "obecné"
}

export function sameLabel(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase("cs") === right.trim().toLocaleLowerCase("cs")
}

export function sameDiscipline(left: string, right: string): boolean {
  return sameLabel(left, right)
}

export async function listDogGoalTemplates(dogId: string): Promise<GoalTemplateSummary[]> {
  const json = await api.get(`dogs/${dogId}/goal-templates`).json()
  return goalTemplateListSchema.parse(json)
}

export async function listDisciplineGoalTemplates(
  discipline: string,
): Promise<GoalTemplateSummary[]> {
  const json = await api.get("goal-templates", { searchParams: { discipline } }).json()
  return goalTemplateListSchema.parse(json)
}

export async function saveGoalTemplate(
  goalId: string,
  body: { title: string; replaceTemplateId?: string },
): Promise<GoalTemplateSummary> {
  const json = await api.post(`goals/${goalId}/template`, { json: body }).json()
  return goalTemplateSchema.parse(json)
}

export async function createGoalFromTemplate(dogId: string, templateId: string): Promise<DogGoal> {
  const json = await api.post(`dogs/${dogId}/goals/from-template`, { json: { templateId } }).json()
  return dogGoalSchema.parse(json)
}

export function dogGoalTemplatesQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: goalTemplateKeys.forDog(dogId),
    queryFn: () => listDogGoalTemplates(dogId),
  })
}

export function disciplineGoalTemplatesQueryOptions(discipline: string) {
  return queryOptions({
    queryKey: goalTemplateKeys.forDiscipline(discipline),
    queryFn: () => listDisciplineGoalTemplates(discipline),
  })
}

export function countPhrase(count: number, one: string, few: string, many: string): string {
  if (count === 1) return `1 ${one}`
  if (count >= 2 && count <= 4) return `${count} ${few}`
  return `${count} ${many}`
}
