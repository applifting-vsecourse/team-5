import type { useTrainerOverview } from "@/features/client/hooks/useTrainerOverview"

import { OverviewKpi as Kpi } from "./OverviewKpi"
import { OverviewTrend as Trend } from "./OverviewTrend"

export function OverviewMetrics({ editor }: { editor: ReturnType<typeof useTrainerOverview> }) {
  const { metrics, unreadNotes } = editor
  if (!metrics) return null
  return (
    <>
      <section
        aria-label="Metriky"
        className="flex gap-2.5 overflow-x-auto"
      >
        <Kpi
          isOnHero
          value={String(metrics.activeClients)}
          label="aktivních klientů"
          trend={
            <Trend
              isOnHero
              change={metrics.newClientsThisMonth}
              unit=" za měsíc"
            />
          }
        />
        <Kpi
          value={String(metrics.completedThisWeek)}
          label="tréninků tento týden"
          trend={
            <Trend
              change={metrics.weeklySessionChange}
              unit=""
            />
          }
        />
        <Kpi
          value={metrics.successRate === null ? "—" : `${Math.round(metrics.successRate)} %`}
          label="průměrná úspěšnost"
          trend={
            metrics.weeklyRateChange === null ? (
              <p className="text-xs font-medium text-muted-foreground">bez srovnání</p>
            ) : (
              <Trend
                change={metrics.weeklyRateChange}
                unit=" b."
              />
            )
          }
        />
        <div className="hidden min-w-0 flex-1 md:flex">
          <Kpi
            value={String(unreadNotes)}
            label="čeká na odpověď"
            trend={
              <p className="text-xs font-medium text-muted-foreground">nové zprávy u záznamů</p>
            }
          />
        </div>
      </section>
    </>
  )
}
