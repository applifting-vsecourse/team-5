import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { dogKeys } from "@/lib/dogKeys"

import { setDogDiscipline } from "@/features/dog/api/setDogDiscipline"

export function useAddDogDiscipline(dogId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      await setDogDiscipline(dogId, { name, isArchived: false })
    },
    onSuccess: async (_, name) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: dogKeys.detail(dogId) }),
        client.invalidateQueries({ queryKey: dogKeys.all }),
      ])
      toast.success(`Disciplína „${name}“ byla přidána`)
    },
  })
}
