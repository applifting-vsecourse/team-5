import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"

import { createDog } from "@/features/dog/api/createDog"
import { dogKeys } from "@/features/dog/api/dogKeys"
import type { CreateDogInput } from "@/features/dog/api/dogSchemas"

export function useCreateDog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateDogInput) => createDog(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: dogKeys.lists() })
      toast.success("Pes byl úspěšně vytvořen")
    },
    onError: (error) => {
      toastApiError(error, "Při vytváření psa došlo k chybě", { queryClient })
    },
  })
}
