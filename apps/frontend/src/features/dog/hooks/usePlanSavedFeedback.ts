import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { conversationKeys } from "@/lib/conversationKeys"

import { leavePlanForRecord } from "@/features/dog/lib/goalEditorNavigation"

export function usePlanSavedFeedback(dogId: string, returnToActivityId?: string) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [hasSavedChanges, setHasSavedChanges] = useState(false)
  const returnToRecord = () => {
    if (returnToActivityId) leavePlanForRecord(navigate, dogId, returnToActivityId)
  }
  const markPlanSaved = (shouldShowToast = false) => {
    setHasSavedChanges(true)
    if (!returnToActivityId) return
    void client.invalidateQueries({ queryKey: conversationKeys.detail(returnToActivityId) })
    if (shouldShowToast) {
      toast.success("Změny v plánu jsou uložené", {
        action: { label: "Zpět na záznam", onClick: returnToRecord },
      })
    }
  }
  return { hasSavedChanges, returnToRecord, markPlanSaved }
}
