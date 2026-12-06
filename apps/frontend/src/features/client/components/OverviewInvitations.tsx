import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { UserPlus } from "lucide-react"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

import { clientInvitationsQueryOptions } from "@/features/client/api/clientsQueryOptions"

export function OverviewInvitations({ onInvite }: { onInvite: () => void }) {
  const query = useQuery(clientInvitationsQueryOptions())
  if (query.isLoading) return null
  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium text-muted-foreground">Pozvánky teď nejde načíst.</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          Zkusit znovu
        </Button>
      </div>
    )
  }
  const invitations = query.data ?? []
  if (!invitations.length) return null
  return (
    <section
      aria-labelledby="overview-invitations-heading"
      className="flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="overview-invitations-heading"
          className="text-section font-extrabold"
        >
          Čekající pozvánky
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="font-bold text-primary"
          onClick={onInvite}
        >
          <UserPlus
            className="size-4"
            aria-hidden
          />
          Pozvat
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="flex items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3"
          >
            <span className="min-w-0 truncate text-sm font-semibold">
              {invitation.email ?? "Pozvánka kódem"}
            </span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {invitation.code}
            </span>
          </li>
        ))}
      </ul>
      <Link
        to={ROUTES.clients}
        className="min-h-touch text-sm font-bold text-primary underline-offset-4 hover:underline"
      >
        Spravovat pozvánky v Klientech
      </Link>
    </section>
  )
}
