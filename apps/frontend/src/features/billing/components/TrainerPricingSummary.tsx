import { useQuery } from "@tanstack/react-query"

import { Skeleton } from "@/components/ui/skeleton"

import { pricingQueryOptions } from "@/features/billing/api/pricingQueryOptions"
import { formatCzk } from "@/features/billing/lib/formatCzk"

/** Short ceník under the Trenér choice in registration (#394). */
export function TrainerPricingSummary() {
  const pricing = useQuery(pricingQueryOptions())
  if (pricing.isError) return null
  if (pricing.isPending) {
    return (
      <Skeleton
        role="status"
        aria-label="Načítám ceník"
        className="h-20 rounded-card"
      />
    )
  }
  const { freeActiveClients, pricePerActiveClientCzk, monthlyCapCzk, example } = pricing.data
  return (
    <section
      aria-label="Ceník pro trenéry"
      className="space-y-1.5 rounded-card bg-muted p-4 text-sm leading-relaxed"
    >
      <p className="font-bold">Ceník pro trenéry</p>
      <p>
        {freeActiveClients} aktivní klienti zdarma, každý další {formatCzk(pricePerActiveClientCzk)}{" "}
        měsíčně, nejvýš {formatCzk(monthlyCapCzk)}. Aktivní klient je psovod, se kterým v daném
        měsíci v aplikaci pracuješ.
      </p>
      <p className="font-semibold">
        Např. s {example.activeClients} aktivními klienty zaplatíš {formatCzk(example.amountCzk)} za
        měsíc.
      </p>
    </section>
  )
}
