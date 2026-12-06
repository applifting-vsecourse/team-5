import type { TrainingSession } from "@/features/dog/api/trainingEditor"

export function sessionSummary(s: TrainingSession) {
  const planned = (s.scheduledTrainings ?? []).filter((item) => item.status === "PLANNED")
  const completedCount =
    (s.scheduledTrainings ?? []).filter((item) => item.status === "COMPLETED").length +
    (s.workoutLogs?.length ?? 0)
  const plannedDates = planned.slice(0, 2).map((item) =>
    item.date.toLocaleDateString("cs-CZ", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
    }),
  )
  const extraPlanned = planned.length - plannedDates.length

  return { completedCount, plannedDates, extraPlanned }
}
