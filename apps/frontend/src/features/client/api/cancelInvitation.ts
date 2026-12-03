import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { api } from "@/lib/api-client"
import { toastApiError } from "@/lib/api-errors"

import { clientKeys } from "@/features/client/api/clientKeys"

export function useCancelInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (invitationId: string) => {
      await api.delete(`clients/invitations/${invitationId}`)
    },
    onSuccess: () => {
      toast.success("Pozvánka byla zrušena")
      void queryClient.invalidateQueries({ queryKey: clientKeys.invitations() })
    },
    onError: (error) => {
      toastApiError(error, "Zrušení pozvánky se nezdařilo", { queryClient })
    },
  })
}
