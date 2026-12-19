import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

import { useMarkRepliesRead } from "@/features/history/hooks/useMarkRepliesRead"

// The IDs come from the loaded content snapshot, never a later global query.
export function ReadReplyReceipt({ ids }: { ids: string[] }) {
  const attempted = useRef("")
  const key = [...ids].sort().join(",")
  const { mutate, isError, isPending } = useMarkRepliesRead()
  useEffect(() => {
    if (key && attempted.current !== key) {
      attempted.current = key
      mutate(key.split(","))
    }
  }, [key, mutate])
  return isError ? (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
    >
      Odpověď se nepodařilo označit jako přečtenou.
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() => mutate(ids)}
      >
        Zkusit znovu
      </Button>
    </div>
  ) : null
}
