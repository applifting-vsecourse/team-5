import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { z } from "zod"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"
import { emptyTrainerProfile, trainerProfileSchema } from "@/lib/trainerProfile"

import { clientKeys } from "@/features/client/api/clientKeys"

export const verifyInvitationSchema = z.object({
  valid: z.boolean(),
  code: z.string(),
  trainerName: z.string(),
  // The public invitation carries the introduction without the contact.
  trainerProfile: trainerProfileSchema.default(emptyTrainerProfile),
  expiresAt: z.string().optional(),
  email: z.string().nullable().optional(),
  isExistingUser: z.boolean().default(false),
})

export type VerifyInvitationResponse = z.infer<typeof verifyInvitationSchema>

async function verifyInvitation(code: string): Promise<VerifyInvitationResponse> {
  const response = await api.get(`invitations/${encodeURIComponent(code)}`).json()
  return verifyInvitationSchema.parse(response)
}

export function invitationQueryOptions(code: string) {
  return queryOptions({
    queryKey: clientKeys.invitation(code),
    queryFn: () => verifyInvitation(code),
    enabled: Boolean(code),
    retry: false,
  })
}

export type AcceptInvitationParams = {
  code: string
  dogIds: string[]
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ code, dogIds }: AcceptInvitationParams) => {
      await api.post("invitations/accept", {
        json: { code, dogIds },
      })
    },
    onSuccess: () => {
      toast.success("Pozvánka byla úspěšně přijata")
      void queryClient.invalidateQueries({ queryKey: clientKeys.all })
      void queryClient.invalidateQueries({ queryKey: dogKeys.all })
    },
  })
}
