import { type ReactNode } from "react"
import { useNavigate } from "@tanstack/react-router"

import { EditorIcon } from "@/components/EditorIcon"
import { Button } from "@/components/ui/button"

export function GoalShell({
  dogId,
  title,
  subtitle,
  children,
}: {
  dogId: string
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-6">
      <header className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0 rounded-field"
          aria-label="Zpět na cíle psa"
          onClick={() => {
            void navigate({ to: "/dogs/$dogId/goals", params: { dogId } })
          }}
        >
          <EditorIcon name="ChevL" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-page font-extrabold tracking-tight break-words">{title}</h1>
          <p className="text-label text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      {children}
    </div>
  )
}
