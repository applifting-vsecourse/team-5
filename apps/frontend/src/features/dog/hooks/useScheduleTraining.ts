import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { formatDayAccusative, type CalendarDate } from "@/lib/calendarDate"
import { weekKeys } from "@/lib/weekKeys"

import { dogKeys } from "@/features/dog/api/dogKeys"
import { scheduleTraining } from "@/features/dog/api/scheduleTraining"

export function useScheduleTraining(goalId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (date: CalendarDate) => scheduleTraining(goalId, date),
    onSuccess: (training) => {
      void queryClient.invalidateQueries({ queryKey: dogKeys.goalTrainings(goalId) })
      // The week shows goals and their exercises too (#72).
      void queryClient.invalidateQueries({ queryKey: weekKeys.all })
      // Activities list the dog's planned days (#74).
      void queryClient.invalidateQueries({ queryKey: dogKeys.plannedTrainings(training.dogId) })
      toast.success(`Trénink je naplánovaný na ${formatDayAccusative(training.date)}`)
    },
    onError: (error) => {
      // 409: someone planned it meanwhile (e.g. in another tab).
      toastApiError(error, "Trénink se nepodařilo naplánovat. Zkuste to prosím znovu.", {
        messages: { 409: "Na tento den už má cíl trénink. Pro další trénink vyberte jiný den." },
        refresh: [dogKeys.goalTrainings(goalId)],
        queryClient,
      })
    },
  })
}
