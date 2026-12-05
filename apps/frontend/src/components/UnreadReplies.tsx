import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { MessageCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  collapseUnreadReplies,
  replyDog,
  replyRecordId,
  unreadRepliesOptions,
} from "@/lib/trainingReplies"

export function UnreadBadge() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-info px-2.5 py-1 text-xs font-bold text-info-foreground">
      <MessageCircle
        className="size-3"
        aria-hidden
      />
      nová odpověď
    </span>
  )
}
export function RecordUnreadBadge({
  activityId,
  scheduledId,
  dogIds,
  hasUnread,
}: {
  activityId?: string
  scheduledId?: string
  dogIds?: string[]
  /** When provided by a parent that already loaded unread replies, skips a per-card query. */
  hasUnread?: boolean
}) {
  const query = useQuery({
    ...unreadRepliesOptions(),
    enabled: hasUnread === undefined,
  })
  if (hasUnread !== undefined) return hasUnread ? <UnreadBadge /> : null
  if (query.isError) return null
  const shouldShow = (query.data ?? []).some(
    (reply) =>
      (activityId !== undefined && replyRecordId(reply) === activityId) ||
      (scheduledId !== undefined && reply.scheduledTraining?.id === scheduledId) ||
      (dogIds?.includes(replyDog(reply)?.id ?? "") ?? false),
  )
  return shouldShow ? <UnreadBadge /> : null
}
export function UnreadNavDot() {
  const { data = [], isError } = useQuery(unreadRepliesOptions())
  if (isError || data.length === 0) return null
  return (
    <span className="inline-flex items-center">
      <span
        aria-hidden
        className="size-2 rounded-full bg-current"
      />
      <span className="sr-only">Nové odpovědi</span>
    </span>
  )
}

export function UnreadReplyList({
  dogIds,
  zpet,
}: {
  dogIds?: string[]
  zpet?: "dnes" | "tyden" | "historie"
}) {
  const query = useQuery(unreadRepliesOptions())
  const replies = (query.data ?? []).filter(
    (reply) => !dogIds || dogIds.includes(replyDog(reply)?.id ?? ""),
  )
  const unique = collapseUnreadReplies(replies)
  if (query.isLoading) {
    return (
      <p
        role="status"
        className="text-sm text-muted-foreground"
      >
        Načítám nové odpovědi…
      </p>
    )
  }
  if (query.isError) {
    return (
      <div
        role="alert"
        className="text-sm"
      >
        Nové odpovědi se nepodařilo načíst.{" "}
        <Button
          variant="outline"
          onClick={() => void query.refetch()}
        >
          Zkusit znovu
        </Button>
      </div>
    )
  }
  if (!unique.length) return null
  return (
    <section
      aria-label="Nové odpovědi"
      className="space-y-3 rounded-card border border-border bg-card p-4"
    >
      <div>
        <h2 className="text-lg font-extrabold">
          Nové odpovědi <span className="text-muted-foreground">({unique.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Zprávy a změny plánu ze všech týdnů. Otevřením je označíte jako přečtené.
        </p>
      </div>
      <ul className="divide-y divide-border">
        {unique.map((reply) => {
          const dog = replyDog(reply)!
          // Opening the training marks every day of that plan read. A completed
          // day would otherwise link to its record and leave the siblings unread.
          const planTrainingId =
            reply.kind === "PLAN_CHANGED" ? reply.scheduledTraining?.id : undefined
          const activityId = planTrainingId ? undefined : replyRecordId(reply)
          const text = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block font-bold break-words">
                  {dog.name} · {reply.workoutLog?.title ?? reply.scheduledTraining?.training.title}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {reply.kind === "PLAN_CHANGED" ? "Trenér změnil plán" : "Nová zpráva"} ·{" "}
                  {reply.createdAt.toLocaleDateString("cs-CZ")}
                </span>
              </span>
              <UnreadBadge />
            </>
          )
          return (
            <li key={reply.id}>
              {activityId ? (
                <Link
                  className="flex min-h-touch flex-wrap items-center gap-2 rounded-md py-3 text-sm"
                  to="/dogs/$dogId/activities/$activityId"
                  params={{ dogId: dog.id, activityId }}
                >
                  {text}
                </Link>
              ) : (
                <Link
                  className="flex min-h-touch flex-wrap items-center gap-2 rounded-md py-3 text-sm"
                  to="/trainings/$trainingId"
                  params={{ trainingId: planTrainingId ?? reply.scheduledTraining!.id }}
                  search={zpet ? { zpet } : {}}
                >
                  {text}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
