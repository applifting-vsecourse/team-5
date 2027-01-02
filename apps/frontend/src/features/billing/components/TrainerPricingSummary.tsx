import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { pricingQueryOptions } from "@/features/billing/api/pricingQueryOptions"
import { formatCzk } from "@/features/billing/lib/formatCzk"

/** Short ceník under the Trenér choice in registration (#394). */
export function TrainerPricingSummary() {
  const pricing = useQuery(pricingQueryOptions())
  if (pricing.isError) {
    // Inside the registration form: a short note with a retry, not a full
    // error panel. Registration itself does not depend on the ceník.
    return (
      <section
        role="alert"
        aria-label="Ceník pro trenéry"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-muted p-4 text-sm leading-relaxed"
      >
        <p>Ceník pro trenéry se teď nepodařilo načíst.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pricing.isFetching}
          onClick={() => {
            void pricing.refetch()
          }}
        >
          Zkusit znovu
        </Button>
      </section>
    )
  }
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
        měsíci v aplikaci aspoň jednou pracuješ.
      </p>
      <p className="font-semibold">
        Např. s {example.activeClients} aktivními klienty zaplatíš {formatCzk(example.amountCzk)} za
        měsíc.
      </p>
    </section>
  )
}
