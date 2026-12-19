import { useMutation, useQueryClient } from "@tanstack/react-query"

import { markRepliesRead } from "@/features/history/api/trainingMessages"

export function useMarkRepliesRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: markRepliesRead,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["unread-training-replies"] })
      void client.invalidateQueries({ queryKey: ["training-updates"] })
    },
  })
}
