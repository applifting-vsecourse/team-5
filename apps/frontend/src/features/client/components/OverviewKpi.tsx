import { type ReactNode } from "react"

import { cn } from "@/lib/utils"

export function OverviewKpi({
  value,
  label,
  trend,
  isOnHero,
}: {
  value: string
  label: string
  trend: ReactNode
  isOnHero?: boolean
}) {
  return (
    <article
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-1.5 rounded-hero p-3.5",
        isOnHero ? "bg-hero text-hero-foreground" : "border border-border bg-card",
      )}
    >
      <p className="text-2xl leading-tight font-extrabold tabular-nums">{value}</p>
      <p
        className={cn(
          "text-xs font-semibold break-words",
          isOnHero ? "text-hero-muted" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      {trend}
    </article>
  )
}
