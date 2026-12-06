import { api } from "@/lib/api-client"

export type Collaboration =
  | { clientId: string; dogId?: never; trainerId?: never }
  | { dogId: string; trainerId: string; clientId?: never }

export async function endCollaboration(target: Collaboration): Promise<void> {
  const path = target.clientId
    ? `clients/${target.clientId}`
    : `dogs/${target.dogId}/trainers/${target.trainerId}`
  // Both DELETE endpoints return 204 without a JSON body.
  await api.delete(path)
}
