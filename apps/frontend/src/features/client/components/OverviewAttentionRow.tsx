import { type ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { DesignIcon } from "@/components/DesignIcon"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { Attention } from "@/features/client/lib/trainerOverviewTypes"

const ATTENTION_STYLE: Record<
  Attention["kind"],
  { icon: string; surface: string; action: string }
> = {
  inactive: { icon: "trainer-Clock", surface: "bg-warning", action: "Napsat" },
  "low-success": { icon: "trainer-Down1", surface: "bg-danger-surface", action: "Upravit" },
  reply: { icon: "trainer-Msg", surface: "bg-accent", action: "Odpovědět" },
}
export function OverviewAttentionRow({ item }: { item: Attention }) {
  const style = ATTENTION_STYLE[item.kind]
  const actionLabel = `${style.action} – ${item.dog.name}`
  let action: ReactNode
  if (item.kind === "low-success") {
    action = (
      <Button
        asChild
        variant="secondary"
        className="shrink-0 rounded-field font-bold"
      >
        {item.goalId ? (
          <Link
            to="/dogs/$dogId/goals/$goalId"
            params={{ dogId: item.dog.id, goalId: item.goalId }}
            aria-label={actionLabel}
          >
            {style.action}
          </Link>
        ) : (
          <Link
            to="/dogs/$dogId"
            params={{ dogId: item.dog.id }}
            aria-label={actionLabel}
          >
            {style.action}
          </Link>
        )}
      </Button>
    )
  } else if (item.activityId) {
    action = (
      <Button
        asChild
        variant="secondary"
        className="shrink-0 rounded-field font-bold"
      >
        <Link
          to="/dogs/$dogId/activities/$activityId"
          params={{ dogId: item.dog.id, activityId: item.activityId }}
          aria-label={actionLabel}
        >
          {style.action}
        </Link>
      </Button>
    )
  } else {
    action = (
      <Button
        asChild
        variant="secondary"
        className="shrink-0 rounded-field font-bold"
      >
        <Link
          to="/clients/$clientId"
          params={{ clientId: item.client.id }}
          aria-label={actionLabel}
        >
          {style.action}
        </Link>
      </Button>
    )
  }
  return (
    <li className="flex items-center gap-3 rounded-card border border-border bg-card p-3">
      <span
        aria-hidden
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-field",
          style.surface,
        )}
      >
        <DesignIcon name={style.icon} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold break-words">
          {item.dog.name} · {item.client.name}
        </p>
        <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
      </div>
      {action}
    </li>
  )
}
