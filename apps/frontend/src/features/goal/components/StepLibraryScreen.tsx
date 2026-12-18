import { useId, useState } from "react"
import { Loader2, Target } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import { stepTemplates } from "@/features/goal/api/trainingEditor"

const iconSurfaces = {
  whistle: "bg-success-foreground",
  dogs: "bg-info-foreground",
  run: "bg-primary",
  stay: "bg-primary",
  heel: "bg-warning-foreground",
  start: "bg-primary",
  calm: "bg-info-foreground",
} as const

export function StepLibraryScreen({
  selected,
  onSelectedChange,
  isPending,
  error,
  onInsert,
  onBack,
  onCreate,
  onQuickAdd,
  pendingTemplateId,
  shouldHideHeader = false,
  variant = "page",
}: {
  selected: string[]
  onSelectedChange: (ids: string[]) => void
  isPending: boolean
  error: string | null
  onInsert: () => void
  onBack: () => void
  onCreate: () => void
  /** Single-click insert mode for the desktop contextual panel. */
  onQuickAdd?: (templateId: string) => void
  pendingTemplateId?: string | null
  shouldHideHeader?: boolean
  /** `panel` = desktop sidebar column without full-page chrome (Figma 132:1413). */
  variant?: "page" | "panel"
}) {
  const searchId = useId()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("Vše")
  const isPanel = variant === "panel"
  const isQuickAdd = Boolean(onQuickAdd)
  const templates = stepTemplates.filter(
    (t) =>
      (category === "Vše" || t.category === category) &&
      `${t.title} ${t.criterion}`.toLocaleLowerCase("cs").includes(search.toLocaleLowerCase("cs")),
  )
  return (
    <div
      className={cn(
        "space-y-4",
        isPanel
          ? "flex h-full min-h-0 flex-col rounded-card border border-border bg-card p-4"
          : "mx-auto w-full max-w-2xl space-y-6 px-gutter pt-6 pb-32",
      )}
    >
      {!shouldHideHeader && (
        <header className="flex items-center gap-3">
          {!isPanel && (
            <Button
              variant="outline"
              size="icon"
              className="rounded-field"
              onClick={onBack}
              disabled={isPending}
              aria-label="Zpět do tréninku"
            >
              <EditorIcon name="ChevL" />
            </Button>
          )}
          <div className="min-w-0 flex-1">
            {isPanel ? (
              <h2 className="text-section font-extrabold tracking-tight">Knihovna kroků</h2>
            ) : (
              <h1 className="text-page font-extrabold tracking-tight">Knihovna kroků</h1>
            )}
            {!isPanel && (
              <p className="mt-1 text-label text-muted-foreground">
                {stepTemplates.length} vzorových kroků
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="rounded-field"
            aria-label="Vytvořit vlastní krok"
            onClick={onCreate}
            disabled={isPending}
          >
            +
          </Button>
        </header>
      )}
      {isQuickAdd && (
        <p className="text-xs text-muted-foreground">
          Klepnutím na vzor ho rovnou vložíš do tréninku.
        </p>
      )}
      <div className="space-y-2">
        <Label
          htmlFor={searchId}
          className="sr-only"
        >
          Vyhledat krok
        </Label>
        <div className="flex items-center gap-2 rounded-field border border-input bg-card px-3">
          <EditorIcon name="Search" />
          <Input
            id={searchId}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-field border-0 shadow-none"
            placeholder="Hledat vzor (např. přivolání)"
          />
        </div>
      </div>
      <div
        role="group"
        className="flex flex-wrap gap-1.5"
        aria-label="Kategorie kroků"
      >
        {["Vše", "Přivolání", "Poslušnost", "Canicross", "Socializace"].map((c) => (
          <Button
            key={c}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={c === category}
            className={cn(
              "rounded-full px-3 text-xs",
              category === c &&
                "bg-hero text-hero-foreground hover:bg-hero-accent hover:text-hero-foreground",
            )}
            onClick={() => setCategory(c)}
          >
            {c}
          </Button>
        ))}
      </div>
      <div className={cn(isPanel && "min-h-0 flex-1 overflow-y-auto")}>
        {!templates.length ? (
          <EmptyState
            icon={Target}
            titleAs="p"
            title="Žádný odpovídající krok"
            description="Zkus jiný název nebo kategorii."
          />
        ) : (
          <ul className="space-y-2.5">
            {templates.map((t) => {
              const isSelected = !isQuickAdd && selected.includes(t.id)
              const isAddingThis = isQuickAdd && pendingTemplateId === t.id
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    disabled={isPending}
                    aria-busy={isAddingThis || undefined}
                    aria-pressed={isQuickAdd ? undefined : isSelected}
                    onClick={() => {
                      if (onQuickAdd) {
                        onQuickAdd(t.id)
                        return
                      }
                      onSelectedChange(
                        selected.includes(t.id)
                          ? selected.filter((id) => id !== t.id)
                          : [...selected, t.id],
                      )
                    }}
                    className={cn(
                      "flex min-h-touch w-full items-center gap-3 rounded-card border border-border bg-card p-3 text-left transition-colors hover:bg-accent/50",
                      isSelected && "border-primary bg-accent ring-1 ring-primary",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-field",
                        iconSurfaces[t.id],
                      )}
                    >
                      <EditorIcon name={t.icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{t.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {t.durationMinutes} min · {t.category}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full",
                        isSelected ? "bg-primary" : "border border-border",
                      )}
                    >
                      {isAddingThis ? (
                        <Loader2 className="size-4 animate-spin text-muted-foreground" />
                      ) : (
                        <EditorIcon name={isSelected ? "Check" : "Plus1"} />
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {!isQuickAdd && selected.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-card bg-hero p-4 text-hero-foreground",
            !isPanel &&
              "fixed right-gutter bottom-[calc(var(--spacing-tab-bar)+var(--spacing-safe-bottom))] left-gutter z-20 mx-auto mb-4 max-w-2xl md:bottom-4",
          )}
        >
          <span className="text-sm font-bold">{selected.length} vybrané</span>
          <Button
            disabled={isPending}
            onClick={onInsert}
          >
            {isPending ? "Vkládám…" : "+ Přidat do tréninku"}
          </Button>
        </div>
      )}
    </div>
  )
}
