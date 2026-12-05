// "Čeká na reakci" (#83): a client's record waits for one trainer while the
// client has written something (the record's note or a thread message) that
// the trainer has neither replied to nor marked as handled (Vyřízeno). It is a
// queue of questions, not a check on whether the client trains: a record
// without any text never waits.
//
// Each trainer has their own queue, and only client activity from the moment
// the dog was shared with that trainer counts, so a new collaboration does not
// start with the client's whole history.
export interface AwaitingReactionRecord {
  // The note counts from the record's own date, the one the app shows.
  completedAt: Date;
  authorId: string | null;
  note: string | null;
  messages: readonly { authorId: string | null; createdAt: Date }[];
  // This trainer's Vyřízeno, if any (at most one row).
  handledBy: readonly { handledAt: Date }[];
}

export interface AwaitingReactionParties {
  ownerId: string;
  trainerId: string;
  sharedSince: Date;
}

// When the oldest still unanswered client activity happened, or null when the
// record is not waiting for this trainer.
export function awaitingReactionSince(
  record: AwaitingReactionRecord,
  { ownerId, trainerId, sharedSince }: AwaitingReactionParties,
): Date | null {
  const clientActivity = record.messages
    .filter((message) => message.authorId === ownerId)
    .map((message) => message.createdAt);
  // Older records kept the opening text only as a note.
  if (record.note?.trim() && record.authorId === ownerId) {
    clientActivity.push(record.completedAt);
  }
  const reactions = [
    ...record.messages
      .filter((message) => message.authorId === trainerId)
      .map((message) => message.createdAt),
    ...record.handledBy.map((handled) => handled.handledAt),
  ];
  const lastReaction = Math.max(
    sharedSince.getTime() - 1,
    ...reactions.map((date) => date.getTime()),
  );
  const waiting = clientActivity
    .map((date) => date.getTime())
    .filter((time) => time > lastReaction);
  return waiting.length ? new Date(Math.min(...waiting)) : null;
}
