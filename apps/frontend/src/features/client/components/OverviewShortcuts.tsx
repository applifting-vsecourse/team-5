import { Link } from "@tanstack/react-router"
import { Users } from "lucide-react"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

export function OverviewShortcuts() {
  return (
    <nav
      aria-label="Rychlé odkazy"
      className="grid gap-2"
    >
      {[{ to: ROUTES.clients, label: "Klienti", icon: Users }].map(({ to, label, icon: Icon }) => (
        <Button
          key={to}
          asChild
          variant="outline"
          className="bg-card"
        >
          <Link to={to}>
            <Icon
              className="size-4"
              aria-hidden
            />
            {label}
          </Link>
        </Button>
      ))}
    </nav>
  )
}
