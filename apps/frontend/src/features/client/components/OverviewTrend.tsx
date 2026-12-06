import { DesignIcon } from "@/components/DesignIcon"
import { cn } from "@/lib/utils"

import { signed } from "@/features/client/lib/trainerOverviewPresentation"

export function OverviewTrend({
  change,
  unit,
  isOnHero,
}: {
  change: number
  unit: string
  isOnHero?: boolean
}) {
  const isDown = change < 0
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-xs font-bold",
        isDown ? "text-destructive" : isOnHero ? "text-hero-positive" : "text-success-foreground",
      )}
    >
      <DesignIcon name={isDown ? "trainer-Down" : isOnHero ? "trainer-Trend" : "trainer-Trend1"} />
      {signed(change, unit)}
    </p>
  )
}
