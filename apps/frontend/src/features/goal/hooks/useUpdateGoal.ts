import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { dogKeys } from "@/lib/dogKeys"
import type { GoalFormValues } from "@/lib/goalSchemas"
import { weekKeys } from "@/lib/weekKeys"

import { updateGoal } from "@/features/goal/api/saveGoal"

export function useUpdateGoal(dogId: string, goalId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: GoalFormValues) => updateGoal(goalId, values),
    onSuccess: (goal) => {
      queryClient.setQueryData(dogKeys.goal(goal.id), goal)
      void queryClient.invalidateQueries({ queryKey: dogKeys.detail(dogId) })
      // The week shows goals and their exercises too (#72).
      void queryClient.invalidateQueries({ queryKey: weekKeys.all })
      toast.success("Změny jsou uložené")
    },
    onError: (error) => {
      toastApiError(error, "Změny se nepodařilo uložit. Zkuste to prosím znovu.", { queryClient })
    },
  })
}
