import { queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { dogKeys } from "@/lib/dogKeys"
import { dogGoalsSchema } from "@/lib/goalSchemas"

export function dogGoalsQueryOptions(dogId: string) {
  return queryOptions({
    queryKey: dogKeys.goals(dogId),
    queryFn: async () => {
      const json = await api.get(`dogs/${dogId}/goals`).json()
      return dogGoalsSchema.parse(json)
    },
    enabled: Boolean(dogId),
  })
}
