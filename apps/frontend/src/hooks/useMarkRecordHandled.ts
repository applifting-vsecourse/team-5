import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { clientKeys } from "@/lib/clientKeys"
import { conversationKeys } from "@/lib/conversationKeys"
import { markRecordHandled } from "@/lib/conversations"

export function useMarkRecordHandled() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (activityId: string) => markRecordHandled(activityId),
    onSuccess: async (_, activityId) => {
      toast.success("Záznam je vyřízený")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: clientKeys.all }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.detail(activityId) }),
      ])
    },
    onError: (error) => {
      toastApiError(error, "Záznam se nepodařilo označit jako vyřízený. Zkuste to prosím znovu.", {
        queryClient,
      })
    },
  })
}
