import { useMutation, useQueryClient } from "@tanstack/react-query"
import { HTTPError } from "ky"
import { toast } from "sonner"

import { formatDayAccusative, type CalendarDate } from "@/lib/calendarDate"
import { dogKeys } from "@/lib/dogKeys"
import { scheduleGoalTraining } from "@/lib/scheduleGoalTraining"
import { weekKeys } from "@/lib/weekKeys"

export function useScheduleGoalTraining(goalTrainingId: string, goalId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (date: CalendarDate) => scheduleGoalTraining(goalTrainingId, date),
    onSuccess: (scheduled) => {
      void queryClient.invalidateQueries({ queryKey: weekKeys.all })
      void queryClient.invalidateQueries({ queryKey: dogKeys.all })
      toast.success(`Trénink je naplánovaný na ${formatDayAccusative(scheduled.date)}`)
    },
    onError: (error) => {
      const isConflict = error instanceof HTTPError && error.response.status === 409
      if (isConflict) {
        void queryClient.invalidateQueries({ queryKey: weekKeys.all })
        void queryClient.invalidateQueries({ queryKey: dogKeys.goalTrainings(goalId) })
      }
      toast.error(
        isConflict
          ? "Na tento den už je trénink naplánovaný, nebo ho už nejde naplánovat."
          : "Trénink se nepodařilo naplánovat. Zkuste to prosím znovu.",
      )
    },
  })
}
