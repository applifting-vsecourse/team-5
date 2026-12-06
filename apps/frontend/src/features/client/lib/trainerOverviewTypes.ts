import { type ReactNode } from "react"

import { type TrainerDashboard } from "@/features/client/api/trainerOverview"

export type MatrixRow = NonNullable<TrainerDashboard["activityMatrix"]>["rows"][number]
export type Attention = TrainerDashboard["attention"][number]
export type OverviewClient = TrainerDashboard["clients"][number]
export type TrainerOverviewProps = {
  userName?: string
  /** Shown right under the greeting, e.g. the "Začínáme" checklist. */
  checklist?: ReactNode
}
