import { useQuery } from "@tanstack/react-query"

import { QueryState } from "@/components/QueryState"
import { Skeleton } from "@/components/ui/skeleton"

import { statementQueryOptions } from "@/features/billing/api/statementQueryOptions"
import { PaymentDialog } from "@/features/billing/components/PaymentDialog"
import { activeClientsLabel, dateLabel, monthLabel } from "@/features/billing/lib/billingLabels"
import { formatCzk } from "@/features/billing/lib/formatCzk"

/**
 * The month that has just ended (#393): a trainer pays in arrears, once the
 * amount can no longer grow.
 */
export function PreviousMonthStatement() {
  const statement = useQuery(statementQueryOptions())
  return (
    <section
      className="space-y-3 border-t border-border pt-3"
      aria-labelledby="account-statement"
    >
      <QueryState
        isLoading={statement.isPending}
        error={statement.error}
        onRetry={() => {
          void statement.refetch()
        }}
        loadingLabel="Načítám minulý měsíc"
        errorTitle="Minulý měsíc se nepodařilo načíst"
        empty={null}
        skeleton={<Skeleton className="h-12 w-full" />}
      >
        {statement.data && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <p>
                <span
                  id="account-statement"
                  className="block text-sm font-bold text-muted-foreground first-letter:uppercase"
                >
                  {monthLabel(statement.data.month)}
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {formatCzk(statement.data.amountCzk)}
                </span>
              </p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {activeClientsLabel(statement.data.activeClients)}
              </p>
            </div>
            {statement.data.status === "PAID" && statement.data.paidAt && (
              <p className="inline-flex rounded-full bg-success px-3 py-1 text-sm font-semibold text-success-foreground">
                Zaplaceno {dateLabel(statement.data.paidAt)}
              </p>
            )}
            {statement.data.status === "NOTHING_DUE" && (
              <p className="text-sm text-muted-foreground">Za tento měsíc nic neplatíš.</p>
            )}
            {statement.data.status === "DUE" && (
              <>
                {statement.data.lastDeclinedAt ? (
                  <p
                    role="status"
                    className="rounded-item bg-warning px-4 py-3 text-sm font-semibold text-warning-foreground"
                  >
                    Platba {dateLabel(statement.data.lastDeclinedAt)} se nezdařila. Měsíc je dál k
                    zaplacení.
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Měsíc skončil, částka je konečná a je k zaplacení.
                  </p>
                )}
                <PaymentDialog statement={statement.data} />
              </>
            )}
          </>
        )}
      </QueryState>
    </section>
  )
}
