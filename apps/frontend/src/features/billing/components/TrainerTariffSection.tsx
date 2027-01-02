import { useQuery } from "@tanstack/react-query"

import { QueryState } from "@/components/QueryState"
import { Skeleton } from "@/components/ui/skeleton"

import { tariffQueryOptions, type TrainerTariff } from "@/features/billing/api/tariffQueryOptions"
import { PricingDialog } from "@/features/billing/components/PricingDialog"
import { formatCzk as czk } from "@/features/billing/lib/formatCzk"

// "2027-01" → "leden 2027"
const monthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString("cs-CZ", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })

const activeClientsLabel = (count: number) =>
  count === 1
    ? "1 aktivní klient"
    : count >= 2 && count <= 4
      ? `${count} aktivní klienti`
      : `${count} aktivních klientů`

// The explanation below already says the first clients are free, so only the
// cap, which it cannot show from the numbers alone, gets a note.
function tariffNote(tariff: TrainerTariff) {
  if (tariff.amountCzk >= tariff.monthlyCapCzk) {
    return `Platíš strop ${czk(tariff.monthlyCapCzk)}, další klienti už nic nestojí.`
  }
  return null
}

// How the amount adds up, e.g. "7 × 49 Kč (3 zdarma)". Only while the amount
// is exactly paid clients × price: a free month has nothing to add up and at
// the cap the product would be higher than what the trainer pays.
function amountBreakdown(tariff: TrainerTariff) {
  if (tariff.amountCzk <= 0 || tariff.amountCzk >= tariff.monthlyCapCzk) return null
  const paidClients = tariff.activeClients - tariff.freeActiveClients
  return `${paidClients} × ${czk(tariff.pricePerActiveClientCzk)} (${tariff.freeActiveClients} zdarma)`
}

/** Trainer's tariff in Účet (#392): active clients this month and the amount. */
export function TrainerTariffSection() {
  const tariff = useQuery(tariffQueryOptions())
  const note = tariff.data ? tariffNote(tariff.data) : null
  const breakdown = tariff.data ? amountBreakdown(tariff.data) : null
  return (
    <section
      className="space-y-3 rounded-card border border-border bg-card p-4 text-card-foreground"
      aria-labelledby="account-tariff"
    >
      <h2
        id="account-tariff"
        className="text-sm font-bold text-muted-foreground"
      >
        Tarif{tariff.data ? ` · ${monthLabel(tariff.data.month)}` : ""}
      </h2>
      <QueryState
        isLoading={tariff.isPending}
        error={tariff.error}
        onRetry={() => {
          void tariff.refetch()
        }}
        loadingLabel="Načítám tarif"
        errorTitle="Tarif se nepodařilo načíst"
        empty={null}
        skeleton={<Skeleton className="h-16 w-full" />}
      >
        {tariff.data && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <p>
                <span className="block text-3xl font-extrabold tracking-tight tabular-nums">
                  {czk(tariff.data.amountCzk)}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  za tento měsíc{breakdown ? ` · ${breakdown}` : ""}
                </span>
              </p>
              <p className="text-base font-bold tabular-nums">
                {activeClientsLabel(tariff.data.activeClients)}
              </p>
            </div>
            {note && <p className="text-sm font-semibold">{note}</p>}
            <p className="text-sm leading-relaxed text-muted-foreground">
              První {tariff.data.freeActiveClients} aktivní klienti jsou zdarma, každý další stojí{" "}
              {czk(tariff.data.pricePerActiveClientCzk)}, nejvýš zaplatíš{" "}
              {czk(tariff.data.monthlyCapCzk)} za měsíc. Aktivní klient je psovod, se kterým tento
              měsíc v aplikaci pracuješ: úprava plánu, naplánování tréninku nebo odpověď u záznamu.
            </p>
          </div>
        )}
      </QueryState>
      <PricingDialog />
    </section>
  )
}
