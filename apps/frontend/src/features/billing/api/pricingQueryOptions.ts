import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { billingKeys } from "@/features/billing/api/billingKeys"

const pricingSchema = z.object({
  freeActiveClients: z.number().int().nonnegative(),
  pricePerActiveClientCzk: z.number().int().nonnegative(),
  monthlyCapCzk: z.number().int().nonnegative(),
  example: z.object({
    activeClients: z.number().int().nonnegative(),
    amountCzk: z.number().int().nonnegative(),
  }),
})

/**
 * Public trainer price list (#394). Served by the same backend code as the
 * tariff in Účet (#392), so the ceník cannot show different numbers.
 */
export const pricingQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.pricing(),
    queryFn: async () => pricingSchema.parse(await api.get("billing/pricing").json()),
    staleTime: 60 * 60 * 1000,
  })
