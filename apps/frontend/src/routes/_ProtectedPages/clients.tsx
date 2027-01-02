import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { ROUTES } from "@/app/routes"
import { isTrainer } from "@/lib/roles"

// Clients are a trainer area (the API enforces the same roles). The parent
// route has already resolved the session, so anonymous visitors never get here;
// owners are sent back to their dogs.
export const Route = createFileRoute("/_ProtectedPages/clients")({
  beforeLoad: ({ context }) => {
    if (!isTrainer(context.user)) throw redirect({ to: ROUTES.dogs })
  },
  component: Outlet,
})
