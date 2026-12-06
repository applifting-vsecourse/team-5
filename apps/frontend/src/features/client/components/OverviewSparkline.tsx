import { dogColorClass } from "@/lib/dogColors"
import { cn } from "@/lib/utils"

import type { OverviewClient } from "@/features/client/lib/trainerOverviewTypes"

export function OverviewSparkline({ client }: { client: OverviewClient }) {
  const weeks = client.weeks.slice(-5)
  const color = dogColorClass(client.dogs[0]?.color ?? 1)
  return (
    <div
      role="img"
      aria-label={`Úspěšnost za posledních ${weeks.length} týdnů: ${weeks
        .map((week) =>
          week.successRate === null ? "bez hodnocení" : `${Math.round(week.successRate)} %`,
        )
        .join(", ")}`}
      className="flex h-6 shrink-0 items-end gap-0.5"
    >
      {weeks.map((week) => (
        <span
          key={week.from}
          className={cn("w-1.5 rounded-full", color)}
          style={{ height: `${Math.max(12, week.successRate ?? 12)}%` }}
        />
      ))}
    </div>
  )
}
