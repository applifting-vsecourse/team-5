import { isTrainerProfileEmpty, type TrainerProfile } from "@/lib/trainerProfile"
import { cn } from "@/lib/utils"

type TrainerIntroProps = {
  profile: TrainerProfile
  /** "hero" sits on the dark invitation header, "neutral" on the page. */
  tone?: "hero" | "neutral"
  className?: string
}

/** Trainer's optional introduction (#92); renders nothing for an empty profile. */
export function TrainerIntro({ profile, tone = "neutral", className }: TrainerIntroProps) {
  if (isTrainerProfileEmpty(profile)) return null
  const isHero = tone === "hero"
  return (
    <div className={cn("space-y-2 text-sm leading-relaxed", className)}>
      {profile.bio && <p className="break-words whitespace-pre-line">{profile.bio}</p>}
      {profile.disciplines.length > 0 && (
        <ul
          aria-label="Disciplíny trenéra"
          className="flex flex-wrap gap-1.5"
        >
          {profile.disciplines.map((discipline) => (
            <li
              key={discipline}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold",
                isHero
                  ? "bg-hero-accent text-hero-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {discipline}
            </li>
          ))}
        </ul>
      )}
      {profile.contact && (
        <p className={cn("break-words", isHero ? "text-hero-muted" : "text-muted-foreground")}>
          Kontakt:{" "}
          <span
            className={cn("font-semibold", isHero ? "text-hero-foreground" : "text-foreground")}
          >
            {profile.contact}
          </span>
        </p>
      )}
    </div>
  )
}
