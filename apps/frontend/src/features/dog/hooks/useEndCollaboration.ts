import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { toastApiError } from "@/lib/api-errors"
import { authKeys } from "@/lib/auth-keys"

import { endCollaboration, type Collaboration } from "@/features/dog/api/endCollaboration"

export function useEndCollaboration(props: Collaboration) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: () => endCollaboration(props),
    onSuccess: async () => {
      if (props.clientId) {
        // Discard cached dog/plan/history data before leaving the client detail.
        const privateQueries = {
          predicate: (query: { queryKey: readonly unknown[] }) =>
            query.queryKey[0] !== authKeys.all()[0],
        }
        await queryClient.cancelQueries(privateQueries)
        queryClient.removeQueries(privateQueries)
        await navigate({ to: "/clients" })
      }
      await queryClient.invalidateQueries()
      toast.success("Spolupráce byla ukončena.")
    },
    onError: (error) =>
      toastApiError(error, "Spolupráci se nepodařilo ukončit. Zkuste to znovu.", { queryClient }),
  })

  return mutation
}
