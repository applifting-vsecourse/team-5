import { UserPlus } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { useTrainerOverview } from "@/features/client/hooks/useTrainerOverview"
import { firstName, greeting } from "@/features/client/lib/trainerOverviewPresentation"

export function OverviewHeader({ editor }: { editor: ReturnType<typeof useTrainerOverview> }) {
  const { userName, setIsInviteOpen, now, dayHeading } = editor

  return (
    <>
      <header className="flex flex-wrap items-center gap-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-label font-semibold text-muted-foreground">
            {dayHeading.charAt(0).toUpperCase() + dayHeading.slice(1)}
          </p>
          <h1 className="text-page leading-tight font-extrabold tracking-tight">
            {userName ? `${greeting(now)}, ${firstName(userName)}` : "Přehled"}
          </h1>
        </div>
        <Button
          type="button"
          className="hidden font-bold md:inline-flex"
          onClick={() => setIsInviteOpen(true)}
        >
          <UserPlus
            className="size-4"
            aria-hidden
          />
          Pozvat klienta
        </Button>
      </header>
    </>
  )
}
