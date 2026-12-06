import { Target } from "lucide-react"

import { EditorIcon } from "@/components/EditorIcon"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"

import type { useGoalEditor } from "@/features/dog/hooks/useGoalEditor"

import { GoalSessionRow } from "./GoalSessionRow"

export function GoalSessionList({ editor }: { editor: ReturnType<typeof useGoalEditor> }) {
  const { setNewTraining, sessions, isReadOnly } = editor

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-section font-extrabold">Tréninky · {sessions.length}</h2>
        {!sessions.length ? (
          <EmptyState
            icon={Target}
            title="Přidej první trénink"
            description="Každý trénink má vlastní kroky a dá se naplánovat na konkrétní dny."
          />
        ) : (
          <ol className="space-y-3">
            {sessions.map((s, index) => (
              <GoalSessionRow
                key={s.id}
                session={s}
                index={index}
                editor={editor}
              />
            ))}
          </ol>
        )}
        {!isReadOnly && (
          <Button
            size="lg"
            className="w-full"
            onClick={() => setNewTraining(true)}
          >
            <EditorIcon name="Plus" />
            Přidat trénink
          </Button>
        )}
      </section>
    </>
  )
}
