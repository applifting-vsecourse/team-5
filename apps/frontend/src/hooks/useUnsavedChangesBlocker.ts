import { useCallback, useEffect, useRef } from "react"
import { useBlocker } from "@tanstack/react-router"

/**
 * Blocks in-app navigation (via TanStack Router `useBlocker`) and tab close /
 * reload (`beforeunload`) whenever `isDirty` is true.
 *
 * Call `allowNextNavigation()` immediately before programmatic navigation
 * triggered by a successful save or an already-confirmed discard so the
 * blocker does not fire before React flushes the cleared dirty state.
 */
export function useUnsavedChangesBlocker(isDirty: boolean) {
  const shouldBypassRef = useRef(false)

  useEffect(() => {
    if (!isDirty) {
      shouldBypassRef.current = false
    }
  }, [isDirty])

  const allowNextNavigation = useCallback(() => {
    shouldBypassRef.current = true
  }, [])

  const blocker = useBlocker({
    shouldBlockFn: () => {
      if (shouldBypassRef.current) {
        shouldBypassRef.current = false
        return false
      }
      return isDirty
    },
    withResolver: true,
    enableBeforeUnload: () => !shouldBypassRef.current && isDirty,
  })

  return {
    isBlocked: blocker.status === "blocked",
    proceed: () => blocker.proceed?.(),
    reset: () => blocker.reset?.(),
    allowNextNavigation,
  }
}
