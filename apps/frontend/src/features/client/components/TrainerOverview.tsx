import { QueryState } from "@/components/QueryState"

import { ClientActivityHeatmap } from "@/features/client/components/ClientActivityHeatmap"
import { InviteClientDialog } from "@/features/client/components/InviteClientDialog"
import { TrainerDogPanel } from "@/features/client/components/TrainerDogPanel"
import { useTrainerOverview } from "@/features/client/hooks/useTrainerOverview"
import type { TrainerOverviewProps } from "@/features/client/lib/trainerOverviewTypes"

import { OverviewAttention } from "./OverviewAttention"
import { OverviewClients } from "./OverviewClients"
import { OverviewHeader } from "./OverviewHeader"
import { OverviewInvitations as PendingInvitations } from "./OverviewInvitations"
import { OverviewMetrics } from "./OverviewMetrics"
import { OverviewShortcuts } from "./OverviewShortcuts"

export function TrainerOverview(props: TrainerOverviewProps) {
  const editor = useTrainerOverview(props)
  const {
    checklist,
    isInviteOpen,
    setIsInviteOpen,
    setSelectedClientId,
    setSelectedDogId,
    navigate,
    query,
    today,
    data,
    metrics,
    matrix,
    selectedRow,
    panelDog,
    selectMatrixRow,
  } = editor
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-gutter pt-3 pb-6 md:max-w-7xl md:px-gutter-desktop md:py-8">
      <OverviewHeader editor={editor} />
      {checklist}

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={false}
        empty={null}
        onRetry={() => void query.refetch()}
        loadingLabel="Načítání přehledu"
        errorTitle="Přehled se nepodařilo načíst"
        errorDescription="Zkontrolujte připojení a zkuste to znovu."
      >
        {data && metrics && (
          <div className="flex flex-col gap-6">
            <OverviewMetrics editor={editor} />

            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
              <div className="flex min-w-0 flex-1 flex-col gap-6">
                <OverviewAttention editor={editor} />

                {matrix && matrix.rows.length > 0 ? (
                  <div className="overflow-x-auto">
                    <ClientActivityHeatmap
                      matrix={matrix}
                      today={today}
                      selectedClientId={selectedRow?.clientId ?? null}
                      onSelectRow={(row) => selectMatrixRow(row)}
                    />
                  </div>
                ) : null}

                <OverviewClients editor={editor} />

                <PendingInvitations onInvite={() => setIsInviteOpen(true)} />
              </div>

              {panelDog && selectedRow ? (
                <div className="min-w-0 lg:block">
                  <TrainerDogPanel
                    dog={panelDog}
                    dogs={selectedRow.dogs}
                    clientName={selectedRow.clientName}
                    onClose={() => {
                      setSelectedClientId(null)
                      setSelectedDogId(null)
                    }}
                    onSelectDog={setSelectedDogId}
                    onSchedule={() =>
                      void navigate({
                        to: "/clients/$clientId",
                        params: { clientId: selectedRow.clientId },
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          </div>
        )}
      </QueryState>

      {/* Secondary navigation stays reachable even when the overview fails (#182). */}
      <OverviewShortcuts />

      <InviteClientDialog
        isOpen={isInviteOpen}
        onOpenChange={setIsInviteOpen}
      />
    </div>
  )
}
