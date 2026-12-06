import { Link } from "@tanstack/react-router"
import { UserPlus, Users } from "lucide-react"

import { ROUTES } from "@/app/routes"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

import type { useTrainerOverview } from "@/features/client/hooks/useTrainerOverview"

import { OverviewClientRow as ClientRow } from "./OverviewClientRow"

export function OverviewClients({ editor }: { editor: ReturnType<typeof useTrainerOverview> }) {
  const { setIsInviteOpen, now, data } = editor
  if (!data) return null
  return (
    <>
      <section
        aria-labelledby="overview-clients-heading"
        className="flex flex-col gap-2.5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="overview-clients-heading"
            className="text-section font-extrabold"
          >
            Klienti
          </h2>
          {data.clients.length > 0 && (
            <Link
              to={ROUTES.clients}
              className="flex min-h-touch items-center text-sm font-bold text-primary"
            >
              Všech {data.clients.length}
            </Link>
          )}
        </div>
        {data.clients.length === 0 ? (
          <EmptyState
            icon={Users}
            chip="BEZ KLIENTŮ"
            title="Zatím nemáte žádné klienty"
            titleAs="p"
            description="Pozvěte prvního klienta kódem nebo e-mailem a uvidíte tady jeho sdílené psy."
            action={
              <Button
                size="lg"
                className="w-full"
                onClick={() => setIsInviteOpen(true)}
              >
                <UserPlus
                  className="size-4"
                  aria-hidden
                />
                Pozvat klienta
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {data.clients.slice(0, 5).map((client) => (
              <ClientRow
                key={client.id}
                client={client}
                now={now}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
