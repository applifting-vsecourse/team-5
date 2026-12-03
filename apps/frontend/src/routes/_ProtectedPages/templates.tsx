import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { ROUTES } from "@/app/routes"

export const Route = createFileRoute("/_ProtectedPages/templates")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "trainer") throw redirect({ to: ROUTES.dashboard })
  },
  component: () => <Outlet />,
})
