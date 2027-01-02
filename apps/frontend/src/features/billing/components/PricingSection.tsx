import { useQuery } from "@tanstack/react-query"

import { pricingQueryOptions } from "@/features/billing/api/pricingQueryOptions"
import { PricingCards } from "@/features/billing/components/PricingCards"

/** Ceník on the landing page (#394): handler free, trainer pays for active clients. */
export function PricingSection() {
  const pricing = useQuery(pricingQueryOptions())
  // Without the real numbers the section is left out rather than guessed.
  if (pricing.isError) return null
  return (
    <section
      className="mx-auto w-full max-w-6xl space-y-6 px-5 pb-12 md:px-8"
      aria-labelledby="pricing-heading"
    >
      <div className="space-y-2">
        <h2
          id="pricing-heading"
          className="text-section font-extrabold"
        >
          Ceník
        </h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          Psovod platí 0 Kč. Trenér platí jen za klienty, se kterými v daném měsíci opravdu pracuje.
        </p>
      </div>
      <PricingCards onError="hide" />
    </section>
  )
}
