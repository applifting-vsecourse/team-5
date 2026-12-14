import { z } from "zod"

import { api } from "@/lib/api-client"

export {
  dogPlanQueryOptions,
  planGoalSchema,
  planSchema,
  sessionSchema,
  type DogPlan,
  type PlanGoal,
  type TrainingSession,
} from "@/lib/dogPlan"

export async function createSession(goalId: string, title: string) {
  return z
    .object({ id: z.string() })
    .parse(await api.post(`goals/${goalId}/sessions`, { json: { title } }).json())
}

// Built-in templates become independent, persisted copies when inserted.
export const stepTemplates = [
  {
    id: "whistle",
    category: "Přivolání",
    icon: "Whistle",
    title: "Přivolání na píšťalku",
    instruction: "Zapískej jednou. Jakmile pes přiběhne, odměň ho u nohy.",
    criterion: "Přiběhne do 3 s na 10 m",
    durationMinutes: 8,
  },
  {
    id: "dogs",
    category: "Přivolání",
    icon: "LibraryUsers",
    title: "Přivolání od jiného psa",
    instruction: "Začni s klidným psem v dostatečné vzdálenosti. Odměň návrat.",
    criterion: "Vrátí se na první povel i od druhého psa",
    durationMinutes: 10,
  },
  {
    id: "run",
    category: "Přivolání",
    icon: "Zap",
    title: "Přivolání z běhu",
    instruction: "Přivolej psa při volném běhu a odměň návrat.",
    criterion: "Zastaví a vrátí se na první povel",
    durationMinutes: 6,
  },
  {
    id: "stay",
    category: "Poslušnost",
    icon: "Paw",
    title: "Sedni – zůstaň 30 s",
    instruction: "Nech psa sednout. Vzdal se o pět kroků a vrať se k odměně.",
    criterion: "Vydrží 30 s, odejdeš 5 kroků",
    durationMinutes: 7,
  },
  {
    id: "heel",
    category: "Poslušnost",
    icon: "LibraryTarget",
    title: "Chůze u nohy",
    instruction: "Krátké úseky; odměna u levé nohy.",
    criterion: "20 m bez zatažení",
    durationMinutes: 10,
  },
  {
    id: "start",
    category: "Canicross",
    icon: "Zap",
    title: "Start na povel",
    instruction: "Připrav postroj a vyraz na povel do krátkého rovného úseku.",
    criterion: "Na povel vyrazí do tahu a 200 m drží přímý směr",
    durationMinutes: 5,
  },
  {
    id: "calm",
    category: "Socializace",
    icon: "LibraryUsers",
    title: "Klidné míjení psů",
    instruction: "Míjej klidného psa v bezpečné vzdálenosti, postupně ji zkracuj.",
    criterion: "Na vodítku mine psa na 3 m bez štěkání a tahání",
    durationMinutes: 8,
  },
] as const
