import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Check, ChevronRight, Folder, Plus, Target } from "lucide-react"

import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { QueryState } from "@/components/QueryState"
import { Button } from "@/components/ui/button"
import { apiCalendarDate, todayCalendarDate } from "@/lib/calendarDate"
import { goalTrainingProgress } from "@/lib/goalTrainingProgress"
import { cn } from "@/lib/utils"

import { dogPlanQueryOptions, type PlanGoal } from "@/features/dog/api/trainingEditor"
import { useSetDogDiscipline } from "@/features/dog/hooks/useSetDogDiscipline"

export function GoalProgressCard({ goal, dogId }: { goal: PlanGoal; dogId: string }) {
  const { trainings, completed, total: count, percent } = goalTrainingProgress(goal)
  const today = todayCalendarDate()
  const plannedItems = goal.sessions
    .filter((session) => !session.isArchived)
    .flatMap((session) =>
      (session.scheduledTrainings ?? [])
        .filter((training) => training.status === "PLANNED")
        .map((training) => ({ session, training })),
    )
    .sort((a, b) => a.training.date.getTime() - b.training.date.getTime())
  const upcoming = plannedItems.filter((item) => apiCalendarDate(item.training.date) >= today)
  const chosen = upcoming[0] ?? plannedItems[0]
  const isOverdue = chosen != null && upcoming.length === 0
  const next = chosen?.session
  const planned = chosen?.training
  return (
    <article className="space-y-3 rounded-card border border-border bg-card p-4">
      <Link
        to="/dogs/$dogId/goals/$goalId"
        params={{ dogId, goalId: goal.id }}
        className="flex min-h-touch items-center justify-between gap-3 rounded-field"
      >
        <span className="min-w-0">
          <span className="block text-base font-extrabold break-words">{goal.title}</span>
          <span className="text-xs text-muted-foreground">
            {goal.createdBy ? `Cíl nastavil ${goal.createdBy.name} · ` : ""}
            {goal.deadline
              ? `do ${new Date(`${goal.deadline}T12:00:00`).toLocaleDateString("cs-CZ")}`
              : "Bez termínu"}
            {goal.status === "ARCHIVED" ? " · Archiv" : ""}
          </span>
        </span>
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-full p-1 text-xs font-extrabold"
          style={{
            background: `conic-gradient(var(--success-foreground) ${percent}%, var(--secondary) 0)`,
          }}
          role="img"
          aria-label={`${percent} % tréninků dokončeno`}
        >
          <span className="flex size-full items-center justify-center rounded-full bg-card">
            {percent}%
          </span>
        </span>
      </Link>
      {goal.criterion && (
        <p className="flex items-start gap-2 rounded-field bg-secondary p-3 text-xs leading-relaxed">
          <EditorIcon name="Target" />
          <span>Hotovo, když: {goal.criterion}</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="flex min-w-0 flex-1 gap-1"
          aria-hidden="true"
        >
          {trainings.map((training) => (
            <span
              key={training.id}
              className={cn(
                "h-4 max-w-4 min-w-0 flex-1 rounded-sm",
                training.status === "COMPLETED"
                  ? "bg-success-foreground"
                  : training.id === planned?.id
                    ? "bg-primary"
                    : "bg-secondary",
              )}
            />
          ))}
        </div>
        <p className="shrink-0 text-xs text-muted-foreground">
          {completed} z {count} tréninků
        </p>
      </div>
      {next && goal.status !== "ARCHIVED" && goal.status !== "COMPLETED" && (
        <Link
          to="/dogs/$dogId/goals/$goalId"
          params={{ dogId, goalId: goal.id }}
          search={{ session: next.id }}
          className="flex min-h-touch items-center gap-3 rounded-field border border-border bg-background p-3"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-extrabold text-primary-foreground">
            {completed + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">
              {isOverdue ? "ZMEŠKANÝ" : `DALŠÍ · TRÉNINK ${completed + 1}`}
              {planned
                ? ` · ${new Date(`${apiCalendarDate(planned.date)}T12:00:00`).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" })}`
                : ""}
            </span>
            <span className="block text-sm font-bold break-words">
              {next.title} · {next.steps.length} kroků
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </article>
  )
}

export function DogGoalsSection({
  dogId,
  dogName,
  shouldHideTitle = false,
  discipline,
}: {
  dogId: string
  dogName: string
  shouldHideTitle?: boolean
  discipline?: string
}) {
  const query = useQuery(dogPlanQueryOptions(dogId))
  const setDisciplineMutation = useSetDogDiscipline(dogId)
  const groups = (query.data ?? []).filter(
    (d) => d.goals.length > 0 && (!discipline || d.discipline.name === discipline),
  )
  const archivedGoals = groups
    .filter((group) => !group.isArchived)
    .flatMap((group) =>
      group.goals
        .filter((goal) => goal.status === "ARCHIVED")
        .map((goal) => ({ discipline: group.discipline.name, goal })),
    )
  const archivedGroups = groups.filter((group) => group.isArchived)
  const archiveCount =
    archivedGoals.length + archivedGroups.reduce((count, group) => count + group.goals.length, 0)
  return (
    <section
      className="space-y-6"
      aria-labelledby="goals-heading"
    >
      {shouldHideTitle ? (
        <h2
          id="goals-heading"
          className="sr-only"
        >
          Cíle podle disciplín
        </h2>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="goals-heading"
              className={shouldHideTitle ? "sr-only" : "text-section font-extrabold"}
            >
              Cíle
            </h2>
            <p className="text-xs text-muted-foreground">
              {dogName} · {groups.length} disciplín ·{" "}
              {groups.flatMap((d) => d.goals).filter((g) => g.status === "ACTIVE").length} aktivní
              cíle
            </p>
          </div>
          <Button
            asChild
            size="icon"
            className="rounded-field"
          >
            <Link
              to="/dogs/$dogId/goals/new"
              params={{ dogId }}
              aria-label="Nový cíl"
            >
              <Plus />
            </Link>
          </Button>
        </div>
      )}
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        isEmpty={!groups.length}
        loadingLabel="Načítání cílů"
        errorTitle="Cíle se nepodařilo načíst"
        empty={
          <EmptyState
            icon={Target}
            titleAs="p"
            title={`${dogName} zatím nemá žádný cíl`}
            description="Vytvoř cíl v disciplíně a přidej první trénink."
          />
        }
      >
        <div className="space-y-6">
          {groups
            .filter((group) => !group.isArchived)
            .map((group) => (
              <section
                key={group.id}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wide uppercase">
                      <Folder className="size-4 text-primary" />
                      {group.discipline.name}
                      {group.isArchived ? " · Archiv" : ""}
                    </h3>
                    {group.isArchived ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setDisciplineMutation.mutate({
                            name: group.discipline.name,
                            isArchived: false,
                          })
                        }
                        disabled={setDisciplineMutation.isPending}
                        className="h-7 px-2.5 text-xs font-semibold"
                      >
                        Obnovit disciplínu
                      </Button>
                    ) : (
                      <ConfirmDestructiveDialog
                        title={`Ukončit disciplínu ${group.discipline.name}?`}
                        description="Disciplína se přesune do archivu. Všechny její cíle, tréninky a historie zůstanou zachovány a můžete ji kdykoliv znovu obnovit."
                        confirmLabel="Ukončit disciplínu"
                        tone="reversible"
                        onConfirm={() =>
                          setDisciplineMutation.mutate({
                            name: group.discipline.name,
                            isArchived: true,
                          })
                        }
                        trigger={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={setDisciplineMutation.isPending}
                            className="h-7 px-2.5 text-xs font-semibold text-muted-foreground"
                          >
                            Ukončit
                          </Button>
                        }
                      />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {group.goals.filter((g) => g.status === "ACTIVE").length} aktivní ·{" "}
                    {group.goals.filter((g) => g.status === "COMPLETED").length} splněné
                  </span>
                </div>
                {group.goals
                  .filter((goal) => goal.status !== "ARCHIVED")
                  .map((goal) =>
                    goal.status === "COMPLETED" ? (
                      <Link
                        key={goal.id}
                        to="/dogs/$dogId/goals/$goalId"
                        params={{ dogId, goalId: goal.id }}
                        className="flex min-h-touch items-center gap-3 rounded-card bg-success p-3 text-success-foreground"
                      >
                        <Check className="size-8 shrink-0" />
                        <span>
                          <span className="block text-sm font-bold">{goal.title}</span>
                          <span className="text-xs">
                            Splněný cíl · {goalTrainingProgress(goal).completed} odcvičených
                            tréninků
                          </span>
                        </span>
                      </Link>
                    ) : (
                      <GoalProgressCard
                        key={goal.id}
                        dogId={dogId}
                        goal={goal}
                      />
                    ),
                  )}
              </section>
            ))}
          {archiveCount > 0 && (
            <details className="space-y-3 rounded-card border border-border bg-card p-3">
              <summary className="flex min-h-touch cursor-pointer list-none items-center font-bold">
                Archiv ({archiveCount})
              </summary>
              <div className="space-y-3 pt-2">
                {archivedGoals.map(({ discipline: disciplineName, goal }) => (
                  <Link
                    key={goal.id}
                    to="/dogs/$dogId/goals/$goalId"
                    params={{ dogId, goalId: goal.id }}
                    className="flex min-h-touch flex-col justify-center rounded-field text-muted-foreground"
                  >
                    <span className="text-sm font-bold">{goal.title}</span>
                    <span className="text-xs">{disciplineName} · Archiv</span>
                  </Link>
                ))}
                {archivedGroups.map((group) => (
                  <div
                    key={group.id}
                    className="space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-extrabold tracking-wide uppercase">
                        {group.discipline.name} · Archiv
                      </h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setDisciplineMutation.mutate({
                            name: group.discipline.name,
                            isArchived: false,
                          })
                        }
                        disabled={setDisciplineMutation.isPending}
                        className="h-7 px-2.5 text-xs font-semibold"
                      >
                        Obnovit disciplínu
                      </Button>
                    </div>
                    {group.goals.map((goal) => (
                      <Link
                        key={goal.id}
                        to="/dogs/$dogId/goals/$goalId"
                        params={{ dogId, goalId: goal.id }}
                        className="flex min-h-touch flex-col justify-center rounded-field text-muted-foreground"
                      >
                        <span className="text-sm font-bold">{goal.title}</span>
                        <span className="text-xs">
                          {goal.status === "COMPLETED" ? "Splněný cíl · " : ""}
                          Archiv
                        </span>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </QueryState>
    </section>
  )
}
