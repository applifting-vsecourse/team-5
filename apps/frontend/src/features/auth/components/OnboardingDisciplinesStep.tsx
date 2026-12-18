import { Check } from "lucide-react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

import { ONBOARDING_DISCIPLINES } from "@/features/auth/lib/onboarding-steps"

export function OnboardingDisciplinesStep({
  disciplines,
  onChange,
}: {
  disciplines: string[]
  onChange: (disciplines: string[]) => void
}) {
  return (
    <ToggleGroup
      type="multiple"
      spacing={2}
      value={disciplines}
      onValueChange={onChange}
      aria-label="Disciplíny"
      className="grid w-full grid-cols-1 gap-2.5"
    >
      {ONBOARDING_DISCIPLINES.map((discipline) => (
        <ToggleGroupItem
          key={discipline}
          value={discipline}
          variant="outline"
          className="min-h-touch w-full justify-between rounded-card border-border bg-card px-4 py-3 text-base font-bold data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-primary"
        >
          {discipline}
          <Check
            aria-hidden="true"
            className={cn("size-5", disciplines.includes(discipline) ? "opacity-100" : "opacity-0")}
          />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
