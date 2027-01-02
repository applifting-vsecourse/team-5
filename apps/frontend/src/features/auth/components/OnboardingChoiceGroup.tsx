import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

type OnboardingChoiceGroupProps<Value extends string> = {
  label: string
  value: Value | null
  onChange: (value: Value) => void
  options: { value: Value; title: string; text: string }[]
}

export function OnboardingChoiceGroup<Value extends string>({
  label,
  value,
  onChange,
  options,
}: OnboardingChoiceGroupProps<Value>) {
  return (
    <RadioGroup
      value={value ?? ""}
      onValueChange={(next) => onChange(next as Value)}
      aria-label={label}
      className="gap-2.5"
    >
      {options.map((option) => (
        <label
          key={option.value}
          htmlFor={`onboarding-choice-${option.value}`}
          className={cn(
            "flex min-h-touch cursor-pointer items-start gap-3 rounded-card border bg-card p-4",
            value === option.value
              ? "border-primary bg-accent ring-1 ring-primary"
              : "border-border",
          )}
        >
          <RadioGroupItem
            id={`onboarding-choice-${option.value}`}
            value={option.value}
            aria-label={option.title}
            className="mt-1"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{option.title}</span>
            <span className="block text-sm text-muted-foreground">{option.text}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  )
}
