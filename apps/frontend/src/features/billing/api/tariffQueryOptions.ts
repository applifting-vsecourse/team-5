import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

const trainerTariffSchema = z.object({
  /** Calendar month in Europe/Prague, YYYY-MM. */
  month: z.string().regex(/^\d{4}-\d{2}$/),
  activeClients: z.number().int().nonnegative(),
  amountCzk: z.number().int().nonnegative(),
  freeActiveClients: z.number().int().nonnegative(),
  pricePerActiveClientCzk: z.number().int().nonnegative(),
  monthlyCapCzk: z.number().int().nonnegative(),
})

export type TrainerTariff = z.infer<typeof trainerTariffSchema>

const billingKeys = {
  all: () => ["billing"] as const,
  tariff: () => [...billingKeys.all(), "tariff"] as const,
}

/** The trainer's active clients and amount for the current month (#392). */
export const tariffQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.tariff(),
    queryFn: async () => trainerTariffSchema.parse(await api.get("billing/tariff").json()),
    // Any work with a client can change the count: refetch on every visit.
    staleTime: 0,
  })
