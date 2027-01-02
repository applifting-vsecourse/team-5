import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useMarkRecordHandled } from "@/hooks/useMarkRecordHandled"
import { dogColorClass } from "@/lib/dogColors"
import { formatHistoryDay, formatHistoryTime } from "@/lib/historyDate"
import { cn } from "@/lib/utils"

import { trainerOverviewQueryOptions } from "@/features/client/api/trainerOverview"

// The client's records the trainer has not reacted to yet (#83), oldest first.
export function AwaitingReactionSection({ clientId }: { clientId: string }) {
  const overview = useQuery(trainerOverviewQueryOptions())
  const markHandled = useMarkRecordHandled()
  const records = overview.data?.clients.find((client) => client.id === clientId)?.awaiting ?? []

  return (
    <section
      aria-labelledby="client-awaiting"
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="client-awaiting"
          className="text-section font-extrabold"
        >
          Čeká na reakci
        </h2>
        {records.length > 0 && (
          <span className="rounded-full bg-warning px-2.5 py-0.5 text-xs font-extrabold text-warning-foreground">
            {records.length}
          </span>
        )}
      </div>
      {overview.isLoading ? (
        <div
          role="status"
          aria-label="Načítám záznamy čekající na reakci"
          className="space-y-2"
        >
          <Skeleton className="h-16 w-full rounded-card" />
        </div>
      ) : overview.error ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">
            Záznamy čekající na reakci se nepodařilo načíst.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void overview.refetch()}
          >
            Zkusit znovu
          </Button>
        </div>
      ) : records.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Na nic nečekáte. Až psovod napíše k tréninku poznámku nebo zprávu, objeví se tady.
        </p>
      ) : (
        <ul className="space-y-2">
          {records.map((record) => {
            const isPending = markHandled.isPending && markHandled.variables === record.activityId
            return (
              <li
                key={record.activityId}
                className="flex items-center gap-1 rounded-card border border-border bg-card"
              >
                <Link
                  to="/dogs/$dogId/activities/$activityId"
                  params={{ dogId: record.dog.id, activityId: record.activityId }}
                  hash="training-reply"
                  className="flex min-h-touch min-w-0 flex-1 items-start gap-3 rounded-card p-3 outline-hidden hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "mt-1.5 w-1 shrink-0 self-stretch rounded-full",
                      dogColorClass(record.dog.color),
                    )}
                  />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-extrabold break-words">{record.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {record.dog.name} · čeká od {formatHistoryDay(record.since)}{" "}
                      {formatHistoryTime(record.since)}
                    </span>
                  </span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mr-1 shrink-0 font-bold"
                  aria-label={`Vyřízeno: ${record.dog.name} · ${record.title}`}
                  disabled={isPending}
                  onClick={() => markHandled.mutate(record.activityId)}
                >
                  {isPending ? "Ukládám…" : "Vyřízeno"}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
