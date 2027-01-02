import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toastApiError } from "@/lib/api-errors"

import { billingKeys } from "@/features/billing/api/billingKeys"
import { payPreviousMonth } from "@/features/billing/api/statementQueryOptions"

/** Pays the last finished month (#393); a declined attempt resolves, it is not an error. */
export function usePayPreviousMonth() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: payPreviousMonth,
    onSuccess: (result) => {
      queryClient.setQueryData(billingKeys.statement(), result.statement)
    },
    onError: (error) => {
      toastApiError(error, "Platbu se nepodařilo odeslat. Zkus to prosím znovu.", {
        queryClient,
        messages: { 409: "Měsíc je už zaplacený nebo není co platit. Data jsme obnovili." },
        refresh: [billingKeys.statement()],
      })
    },
  })
}
