import type { useTrainerOverview } from "@/features/client/hooks/useTrainerOverview"

import { OverviewAttentionRow as AttentionRow } from "./OverviewAttentionRow"

export function OverviewAttention({ editor }: { editor: ReturnType<typeof useTrainerOverview> }) {
  const { data } = editor
  if (!data) return null
  return (
    <>
      <section
        aria-labelledby="overview-attention-heading"
        className="flex flex-col gap-2.5"
      >
        <div className="flex items-center gap-3">
          <h2
            id="overview-attention-heading"
            className="flex-1 text-section font-extrabold"
          >
            Potřebuje pozornost
          </h2>
          {data.attention.length > 0 && (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">
              {data.attention.length}
            </span>
          )}
        </div>
        {data.attention.length ? (
          <ul className="flex flex-col gap-2.5">
            {data.attention.map((item) => (
              <AttentionRow
                key={item.id}
                item={item}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Nikdo teď nečeká na odpověď, všichni psi trénují a drží úspěšnost.
          </p>
        )}
      </section>
    </>
  )
}
