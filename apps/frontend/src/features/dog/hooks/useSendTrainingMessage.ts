import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toastApiError } from "@/lib/api-errors"
import { clientKeys } from "@/lib/clientKeys"
import { conversationKeys } from "@/lib/conversationKeys"
import { dogKeys } from "@/lib/dogKeys"

import { sendTrainingMessage } from "@/features/dog/api/trainingMessages"

export function useSendTrainingMessage(
  activityId: string,
  onSent: () => void,
  shouldInvalidateUnread = true,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (text: string) => sendTrainingMessage(activityId, text),
    onSuccess: async () => {
      onSent()
      await Promise.all([
        client.invalidateQueries({ queryKey: conversationKeys.detail(activityId) }),
        client.invalidateQueries({ queryKey: conversationKeys.updates() }),
        ...(shouldInvalidateUnread
          ? [client.invalidateQueries({ queryKey: conversationKeys.unreadReplies() })]
          : []),
        client.invalidateQueries({ queryKey: dogKeys.all }),
        client.invalidateQueries({ queryKey: clientKeys.all }),
      ])
    },
    onError: (error) =>
      toastApiError(error, "Zprávu se nepodařilo odeslat. Text zůstal rozepsaný.", {
        queryClient: client,
      }),
  })
}
