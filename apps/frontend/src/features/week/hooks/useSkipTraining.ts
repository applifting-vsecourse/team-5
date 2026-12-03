import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

import { skipTraining, undoSkip, type SkippedTraining } from "@/features/week/api/skipTraining"

// A skip shows in the week, in the goal's trainings and in the dog's
// Activities (the planned list and the "skipped" record).
const refreshAfterSkip = (queryClient: QueryClient, training: SkippedTraining) => {
  void queryClient.invalidateQueries({ queryKey: weekKeys.all })
  void queryClient.invalidateQueries({ queryKey: dogKeys.goalTrainings(training.goalId) })
  void queryClient.invalidateQueries({ queryKey: dogKeys.plannedTrainings(training.dogId) })
  void queryClient.invalidateQueries({ queryKey: dogKeys.activities(training.dogId) })
}

export function useSkipTraining(trainingId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => skipTraining(trainingId),
    onSuccess: (training) => {
      refreshAfterSkip(queryClient, training)
      toast.success("Trénink je přeskočený. Do konce týdne to můžete vrátit.")
    },
    onError: (error) => {
      // 409: completed or skipped meanwhile (e.g. on another device).
      toastApiError(error, "Trénink se nepodařilo přeskočit. Zkuste to prosím znovu.", {
        messages: { 409: "Trénink už není naplánovaný, přeskočit ho nejde." },
        refresh: [weekKeys.all],
        queryClient,
      })
    },
  })
}

export function useUndoSkip(trainingId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => undoSkip(trainingId),
    onSuccess: (training) => {
      refreshAfterSkip(queryClient, training)
      toast.success("Trénink je zase naplánovaný")
    },
    onError: (error) => {
      // 409: the week is over, or the goal has been planned again meanwhile.
      toastApiError(error, "Přeskočení se nepodařilo vrátit. Zkuste to prosím znovu.", {
        messages: {
          409: "Přeskočení už vrátit nejde. Cíl má na ten den jiný trénink, nebo týden skončil.",
        },
        refresh: [weekKeys.all],
        queryClient,
      })
    },
  })
}
