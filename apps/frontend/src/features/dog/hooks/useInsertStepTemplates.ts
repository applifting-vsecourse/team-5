import { useRef, useState, type Dispatch, type SetStateAction } from "react"

import { createSessionStep } from "@/features/dog/api/editorMutations"
import { stepTemplates } from "@/features/dog/api/trainingEditor"
import type { SessionCommands } from "@/features/dog/components/sessionCommands"

export function useInsertStepTemplates({
  sessionId,
  selected,
  setSelected,
  setLibrary,
  refresh,
  onPlanSaved,
  commands,
}: {
  sessionId: string
  selected: string[]
  setSelected: Dispatch<SetStateAction<string[]>>
  setLibrary: (isOpen: boolean) => void
  refresh: () => Promise<void>
  onPlanSaved?: () => void
  commands?: SessionCommands
}) {
  const [isLibraryBusy, setLibraryBusy] = useState(false)
  const libraryLock = useRef(false)
  const [libraryError, setLibraryError] = useState<string | null>(null)
  const insertTemplates = async () => {
    if (libraryLock.current || !selected.length) return
    libraryLock.current = true
    setLibraryBusy(true)
    setLibraryError(null)
    const inserted = new Set<string>()
    try {
      for (const id of selected) {
        const template = stepTemplates.find((t) => t.id === id)
        if (!template) continue
        const values = {
          title: template.title,
          instruction: template.instruction,
          criterion: template.criterion,
          durationMinutes: template.durationMinutes,
        }
        if (commands) await commands.addStep(sessionId, values)
        else await createSessionStep(sessionId, values)
        inserted.add(id)
      }
      setLibrary(false)
    } catch {
      setLibraryError(
        "Některé kroky se nepodařilo vložit. Úspěšně vložené jsou v tréninku; zkus zbývající znovu.",
      )
    } finally {
      setSelected((current) => current.filter((id) => !inserted.has(id)))
      await refresh()
      if (inserted.size > 0) onPlanSaved?.()
      setLibraryBusy(false)
      libraryLock.current = false
    }
  }

  return { isLibraryBusy, libraryError, insertTemplates }
}
