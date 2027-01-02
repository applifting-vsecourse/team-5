import { type ReactNode } from "react"
import { Check } from "lucide-react"

export function OnboardingDonePanel({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-card bg-success p-4 font-bold text-success-foreground"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-card">
        <Check
          aria-hidden="true"
          className="size-5"
        />
      </span>
      {children}
    </p>
  )
}
