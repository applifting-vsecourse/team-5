import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { logFreeTraining } from "@/features/week/api/logFreeTraining"

export function useLogFreeTraining(onSaved: () => void, onSettled: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: logFreeTraining,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.all }),
        client.invalidateQueries({ queryKey: weekKeys.all }),
      ])
      toast.success("Trénink je zapsaný.")
      onSaved()
    },
    onSettled,
  })
}
