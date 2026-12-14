// Shared training conversation, update feed, and unread reply query keys.
export const conversationKeys = {
  all: ["training-conversation"] as const,
  detail: (activityId: string) => [...conversationKeys.all, activityId] as const,
  updates: () => ["training-updates"] as const,
  unreadReplies: () => ["unread-training-replies"] as const,
}
