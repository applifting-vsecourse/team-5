import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { ROUTES } from "@/app/routes"
import { canUseGoalTemplates } from "@/lib/roles"

export const Route = createFileRoute("/_ProtectedPages/templates")({
  beforeLoad: ({ context }) => {
    if (!canUseGoalTemplates(context.user)) throw redirect({ to: ROUTES.dashboard })
  },
  component: () => <Outlet />,
})
