import { createFileRoute } from "@tanstack/react-router"

import { Seo } from "@/components/Seo"

import { GettingStartedChecklist } from "@/features/auth/components/GettingStartedChecklist"
import { useSession } from "@/features/auth/hooks/useSession"
import { TrainerOverview } from "@/features/client/components/TrainerOverview"
import { TodayView } from "@/features/week/components/TodayView"

export const Route = createFileRoute("/_ProtectedPages/dashboard")({
  component: DashboardPage,
})

export function DashboardPage() {
  const { user, isPending } = useSession()
  const isTrainer = user?.role === "trainer" || user?.role === "admin"

  if (isTrainer) {
    return (
      <>
        <Seo title="Přehled" />
        <TrainerOverview
          userName={user?.name}
          checklist={<GettingStartedChecklist />}
        />
      </>
    )
  }

  return (
    <>
      <Seo title="Dnes" />
      <TodayView
        userName={user?.name}
        userId={user?.id}
        isSessionPending={isPending}
        checklist={<GettingStartedChecklist />}
      />
    </>
  )
}
