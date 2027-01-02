import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toastApiError } from "@/lib/api-errors"

import { billingKeys } from "@/features/billing/api/billingKeys"
import { payPreviousMonth } from "@/features/billing/api/statementQueryOptions"

const STALE_STATEMENT_MESSAGE =
  "Výpis se mezitím změnil. Načetli jsme aktuální stav, zkontroluj ho."

/** Pays the last finished month (#393); a declined attempt resolves, it is not an error. */
export function usePayPreviousMonth() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: payPreviousMonth,
    onSuccess: async (result) => {
      // A statement request still in flight was sent before the payment: its
      // answer must not replace the result (e.g. show the month unpaid again).
      await queryClient.cancelQueries({ queryKey: billingKeys.statement() })
      queryClient.setQueryData(billingKeys.statement(), result.statement)
    },
    onError: (error) => {
      // 409: already paid, nothing to pay, or the statement on screen is out
      // of date. Either way the fresh statement tells the trainer what is next.
      toastApiError(error, "Platbu se nepodařilo odeslat. Zkus to prosím znovu.", {
        queryClient,
        messages: { 409: STALE_STATEMENT_MESSAGE },
        refresh: [billingKeys.statement()],
      })
    },
  })
}
