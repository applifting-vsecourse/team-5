import { Link } from "@tanstack/react-router"

import { dogColorClass } from "@/lib/dogColors"
import { cn } from "@/lib/utils"

import { lastActivityLabel } from "@/features/client/lib/trainerOverviewPresentation"
import type { OverviewClient } from "@/features/client/lib/trainerOverviewTypes"

import { OverviewSparkline as Sparkline } from "./OverviewSparkline"

export function OverviewClientRow({ client, now }: { client: OverviewClient; now: Date }) {
  return (
    <li>
      <Link
        to="/clients/$clientId"
        params={{ clientId: client.id }}
        className="flex min-h-touch items-center gap-3 rounded-card border border-border bg-card p-3 outline-hidden transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex shrink-0">
          {client.dogs.length ? (
            client.dogs.slice(0, 3).map((dog, index) => (
              <span
                key={dog.id}
                aria-label={dog.name}
                role="img"
                className={cn(
                  "flex size-7 items-center justify-center rounded-full border-2 border-card text-xs font-extrabold text-dog-foreground",
                  dogColorClass(dog.color),
                  index > 0 && "-ml-1.5",
                )}
              >
                {dog.name.trim().charAt(0).toUpperCase()}
              </span>
            ))
          ) : (
            <span
              aria-hidden
              className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs text-muted-foreground"
            >
              –
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{client.name}</span>
          <span className="block truncate text-xs font-medium text-muted-foreground">
            {lastActivityLabel(client, now)}
          </span>
        </span>
        {client.dogs.length > 0 && <Sparkline client={client} />}
        <span className="w-10 shrink-0 text-right text-sm font-extrabold tabular-nums">
          {client.successRate === null ? "—" : `${Math.round(client.successRate)} %`}
        </span>
      </Link>
    </li>
  )
}
