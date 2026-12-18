import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { trainerProfileKeys } from "@/lib/trainerProfile"

import { updateTrainerProfile } from "@/features/client/api/trainerProfileApi"

export function useUpdateTrainerProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateTrainerProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(trainerProfileKeys.own(), profile)
      toast.success("Profil trenéra je uložený")
    },
    onError: (error) => toastApiError(error, "Profil se nepodařilo uložit. Zkus to prosím znovu."),
  })
}
