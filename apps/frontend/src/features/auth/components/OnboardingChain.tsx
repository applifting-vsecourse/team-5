import { CalendarDays, Footprints, ListChecks, PawPrint, Target } from "lucide-react"

const LINKS = [
  { title: "Pes", text: "Profil psa a to, co spolu trénujete", icon: PawPrint },
  { title: "Disciplína", text: "Třeba poslušnost nebo canicross", icon: Footprints },
  { title: "Cíl", text: "Čeho v disciplíně chcete dosáhnout", icon: Target },
  { title: "Kroky", text: "Trénink rozepsaný do jednotlivých cviků", icon: ListChecks },
  { title: "Týdenní plán", text: "Kdy budete trénovat", icon: CalendarDays },
] as const

/** Pes → disciplína → cíl → kroky → týdenní plán, revealed link by link unless motion is reduced. */
export function OnboardingChain() {
  return (
    <ol
      aria-label="Jak na sebe části navazují"
      className="space-y-0"
    >
      {LINKS.map(({ title, text, icon: Icon }, index) => (
        <li
          key={title}
          className="relative flex gap-3 pb-4 fill-mode-both last:pb-0 motion-safe:duration-500 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
          style={{ animationDelay: `${index * 150}ms` }}
        >
          {index < LINKS.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute top-10 bottom-0 left-5 w-px bg-border"
            />
          )}
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
            <Icon
              aria-hidden="true"
              className="size-5"
            />
          </span>
          <span className="min-w-0 pt-1">
            <span className="block font-bold">{title}</span>
            <span className="block text-sm text-muted-foreground">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
