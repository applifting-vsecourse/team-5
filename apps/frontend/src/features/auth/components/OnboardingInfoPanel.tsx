import { type ReactNode } from "react"
import { Info } from "lucide-react"

export function OnboardingInfoPanel({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-card bg-muted p-4 text-sm leading-relaxed">
      <Info
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
      />
      <span>{children}</span>
    </p>
  )
}
