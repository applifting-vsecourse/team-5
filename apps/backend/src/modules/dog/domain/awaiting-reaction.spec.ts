import {
  AwaitingReactionRecord,
  awaitingReactionSince,
} from './awaiting-reaction';

const at = (minute: number) => new Date(Date.UTC(2026, 10, 20, 10, minute));
const parties = { ownerId: 'client', trainerId: 'trainer', sharedSince: at(0) };
const record = (
  extra: Partial<AwaitingReactionRecord> = {},
): AwaitingReactionRecord => ({
  completedAt: at(10),
  authorId: 'client',
  note: null,
  messages: [],
  handledBy: [],
  ...extra,
});
const message = (authorId: string, minute: number) => ({
  authorId,
  createdAt: at(minute),
});

describe('awaitingReactionSince', () => {
  it('ignores a record the client wrote nothing on', () => {
    expect(awaitingReactionSince(record(), parties)).toBeNull();
  });

  it('waits on a note or a client message', () => {
    expect(awaitingReactionSince(record({ note: 'Šlo to' }), parties)).toEqual(
      at(10),
    );
    expect(
      awaitingReactionSince(
        record({ messages: [message('client', 20)] }),
        parties,
      ),
    ).toEqual(at(20));
  });

  it('stops waiting once this trainer replies, and waits again on a new client message', () => {
    const answered = record({
      note: 'Šlo to',
      messages: [message('client', 10), message('trainer', 15)],
    });
    expect(awaitingReactionSince(answered, parties)).toBeNull();

    const followUp = record({
      messages: [
        message('client', 10),
        message('trainer', 15),
        message('client', 20),
        message('client', 25),
      ],
    });
    expect(awaitingReactionSince(followUp, parties)).toEqual(at(20));
  });

  it('does not count another trainer replying', () => {
    const otherTrainer = record({
      messages: [message('client', 10), message('other-trainer', 15)],
    });
    expect(awaitingReactionSince(otherTrainer, parties)).toEqual(at(10));
  });

  it('stops waiting when handled, until the client writes again', () => {
    const handled = { handledBy: [{ handledAt: at(30) }] };
    expect(
      awaitingReactionSince(
        record({ messages: [message('client', 20)], ...handled }),
        parties,
      ),
    ).toBeNull();
    expect(
      awaitingReactionSince(
        record({
          messages: [message('client', 20), message('client', 40)],
          ...handled,
        }),
        parties,
      ),
    ).toEqual(at(40));
  });

  it('ignores client activity from before the dog was shared', () => {
    const shared = { ...parties, sharedSince: at(30) };
    expect(
      awaitingReactionSince(
        record({ note: 'Starý záznam', messages: [message('client', 10)] }),
        shared,
      ),
    ).toBeNull();
    expect(
      awaitingReactionSince(
        record({ messages: [message('client', 10), message('client', 30)] }),
        shared,
      ),
    ).toEqual(at(30));
  });
});
