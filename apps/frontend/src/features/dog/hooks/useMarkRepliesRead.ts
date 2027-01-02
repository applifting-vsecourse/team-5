import { useMutation, useQueryClient } from "@tanstack/react-query"

import { conversationKeys } from "@/lib/conversationKeys"

import { markRepliesRead } from "@/features/dog/api/trainingMessages"

export function useMarkRepliesRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: markRepliesRead,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: conversationKeys.unreadReplies() })
      void client.invalidateQueries({ queryKey: conversationKeys.updates() })
    },
  })
}
