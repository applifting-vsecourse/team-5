import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { billingKeys } from "@/features/billing/api/billingKeys"

const monthStatementSchema = z.object({
  /** The last finished month in Europe/Prague, YYYY-MM. */
  month: z.string().regex(/^\d{4}-\d{2}$/),
  activeClients: z.number().int().nonnegative(),
  amountCzk: z.number().int().nonnegative(),
  status: z.enum(["PAID", "DUE", "NOTHING_DUE"]),
  paidAt: z.coerce.date().nullable(),
  lastDeclinedAt: z.coerce.date().nullable(),
})

export type MonthStatement = z.infer<typeof monthStatementSchema>

const paymentResultSchema = z.object({
  status: z.enum(["SUCCEEDED", "DECLINED"]),
  statement: monthStatementSchema,
})

export type PaymentResult = z.infer<typeof paymentResultSchema>

export type PaymentOutcome = "success" | "decline"

/** The last finished month: what it cost and whether it is paid (#393). */
export const statementQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.statement(),
    queryFn: async () => monthStatementSchema.parse(await api.get("billing/statement").json()),
  })

/** Simulated payment of that month: the trainer picks the outcome, no money moves. */
export const payPreviousMonth = async (outcome: PaymentOutcome): Promise<PaymentResult> =>
  paymentResultSchema.parse(await api.post("billing/payments", { json: { outcome } }).json())
