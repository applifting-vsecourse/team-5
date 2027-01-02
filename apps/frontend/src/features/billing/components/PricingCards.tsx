import { useQuery } from "@tanstack/react-query"

import { QueryState } from "@/components/QueryState"
import { Skeleton } from "@/components/ui/skeleton"

import { pricingQueryOptions } from "@/features/billing/api/pricingQueryOptions"
import { formatCzk } from "@/features/billing/lib/formatCzk"

type PricingCardsProps = {
  /**
   * Landing page: without the real numbers the ceník is left out rather than
   * guessed. In Účet the trainer asked for it, so they get an error and a retry.
   */
  onError: "hide" | "retry"
}

/** The ceník's handler and trainer cards (#394), shared by landing and Účet. */
export function PricingCards({ onError }: PricingCardsProps) {
  const pricing = useQuery(pricingQueryOptions())
  if (pricing.isError && onError === "hide") return null
  return (
    <QueryState
      isLoading={pricing.isPending}
      error={pricing.error}
      onRetry={() => {
        void pricing.refetch()
      }}
      loadingLabel="Načítám ceník"
      errorTitle="Ceník se nepodařilo načíst"
      empty={null}
      skeleton={
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      }
    >
      {pricing.data && (
        <div className="grid gap-4 md:grid-cols-2">
          <article className="space-y-3 rounded-card border border-border bg-card p-5 text-card-foreground">
            <h3 className="text-lg font-bold">Psovod</h3>
            <p className="text-3xl font-extrabold tracking-tight">Zdarma</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Deník psa, zadání od trenéra, tréninky venku i záznamy s odpovědí trenéra bez
              poplatku.
            </p>
          </article>
          <article className="space-y-3 rounded-card border border-border bg-card p-5 text-card-foreground">
            <h3 className="text-lg font-bold">Trenér</h3>
            <p>
              <span className="text-3xl font-extrabold tracking-tight tabular-nums">
                {formatCzk(pricing.data.pricePerActiveClientCzk)}
              </span>{" "}
              <span className="text-sm text-muted-foreground">za aktivního klienta měsíčně</span>
            </p>
            <ul className="space-y-1.5 text-sm leading-relaxed">
              <li>První {pricing.data.freeActiveClients} aktivní klienti zdarma.</li>
              <li>
                Nejvýš {formatCzk(pricing.data.monthlyCapCzk)} za měsíc, ať máš klientů kolik chceš.
              </li>
              <li className="text-muted-foreground">
                Aktivní klient je psovod, se kterým trenér v daném měsíci v aplikaci aspoň jednou
                pracoval.
              </li>
            </ul>
            <p className="rounded-item bg-muted p-3 text-sm font-semibold">
              Příklad: trenér s {pricing.data.example.activeClients} aktivními klienty zaplatí{" "}
              {formatCzk(pricing.data.example.amountCzk)} za měsíc.
            </p>
          </article>
        </div>
      )}
    </QueryState>
  )
}
