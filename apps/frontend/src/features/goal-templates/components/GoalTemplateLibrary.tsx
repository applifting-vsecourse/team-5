import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Library } from "lucide-react"

import { EmptyState } from "@/components/EmptyState"
import { QueryState } from "@/components/QueryState"
import { countPhrase, type GoalTemplateSummary } from "@/lib/goalSchemas"

import { ownGoalTemplatesQueryOptions } from "@/features/goal-templates/api/goalTemplates"

export function groupTemplates(templates: GoalTemplateSummary[]) {
  const groups = new Map<string, { label: string; items: GoalTemplateSummary[] }>()
  const sorted = [...templates].sort(
    (left, right) =>
      left.discipline.localeCompare(right.discipline, "cs", { sensitivity: "base" }) ||
      left.title.localeCompare(right.title, "cs"),
  )
  for (const template of sorted) {
    const key = template.discipline.trim().toLocaleLowerCase("cs")
    const entry = groups.get(key)
    if (entry) {
      entry.items.push(template)
    } else {
      groups.set(key, { label: template.discipline.trim(), items: [template] })
    }
  }
  return [...groups.values()].map(
    ({ label, items }) => [label, items] as [string, GoalTemplateSummary[]],
  )
}

export function GoalTemplateLibrary() {
  const templates = useQuery(ownGoalTemplatesQueryOptions())
  const groups = groupTemplates(templates.data ?? [])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-6">
      <header>
        <h1 className="text-page font-extrabold tracking-tight">Vzory</h1>
        <p className="text-label text-muted-foreground">
          Osvědčené cíle, které můžeš převzít u dalšího psa se stejnou disciplínou.
        </p>
      </header>
      <QueryState
        isLoading={templates.isLoading}
        error={templates.error}
        onRetry={() => void templates.refetch()}
        isEmpty={templates.data?.length === 0}
        empty={
          <EmptyState
            icon={Library}
            title="Zatím nemáš žádné vzory."
            description="Vzor uložíš z cíle akcí Uložit jako vzor."
          />
        }
      >
        <div className="space-y-6">
          {groups.map(([discipline, items]) => (
            <section
              key={discipline}
              className="space-y-2"
            >
              <h2 className="text-label font-bold tracking-wide text-muted-foreground uppercase">
                {discipline}
              </h2>
              <ul className="space-y-2">
                {items.map((template) => (
                  <li key={template.id}>
                    <Link
                      to="/templates/$templateId"
                      params={{ templateId: template.id }}
                      className="flex min-h-11 flex-col gap-1 rounded-card border border-border bg-card px-4 py-3 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      <span className="font-bold">{template.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {countPhrase(template.trainingCount, "trénink", "tréninky", "tréninků")}
                        {" · "}
                        {countPhrase(template.stepCount, "krok", "kroky", "kroků")}
                        {" · "}
                        {template.updatedAt.toLocaleDateString("cs-CZ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </QueryState>
    </div>
  )
}
