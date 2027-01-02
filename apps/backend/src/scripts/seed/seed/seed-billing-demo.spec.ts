import {
  MAREK_TRAINER_PROFILE,
  monthInAppZone,
  previousMonth,
  seedBillingDemo,
} from './seed-billing-demo';

describe('seedBillingDemo', () => {
  it('computes calendar months in Europe/Prague across UTC year boundaries', () => {
    // 2026-12-31T23:30:00Z is already 2027-01-01 00:30 in Prague.
    const current = monthInAppZone(new Date('2026-12-31T23:30:00.000Z'));
    expect(current).toBe('2027-01');
    expect(previousMonth(current)).toBe('2026-12');
    expect(previousMonth('2026-11')).toBe('2026-10');
  });

  it('keeps trainer profile bio and contact within schema column limits', () => {
    expect(MAREK_TRAINER_PROFILE.disciplines).toEqual([
      'Poslušnost',
      'Agility',
      'Přivolání',
    ]);
    expect(MAREK_TRAINER_PROFILE.bio.length).toBeLessThanOrEqual(300);
    expect(MAREK_TRAINER_PROFILE.contact.length).toBeLessThanOrEqual(200);
  });

  it('skips inserts cleanly when billing and profile tables do not exist yet', async () => {
    const queryRaw = jest.fn().mockResolvedValue([{ exists: false }]);
    const executeRaw = jest.fn().mockResolvedValue(0);

    await seedBillingDemo(
      { $queryRaw: queryRaw, $executeRaw: executeRaw },
      {
        trainerId: 'trainer-1',
        previousMonthClientIds: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
        currentMonthClientIds: ['c1', 'c2', 'c3', 'c4', 'c5'],
      },
      new Date('2027-01-02T14:00:00.000Z'),
    );

    expect(queryRaw).toHaveBeenCalledTimes(2);
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('populates trainer profile and 6 prev + 5 current month activities when tables exist', async () => {
    const queryRaw = jest.fn().mockResolvedValue([{ exists: true }]);
    const executeRaw = jest.fn().mockResolvedValue(1);
    const now = new Date('2027-01-02T14:00:00.000Z');

    await seedBillingDemo(
      { $queryRaw: queryRaw, $executeRaw: executeRaw },
      {
        trainerId: 'trainer-1',
        previousMonthClientIds: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
        currentMonthClientIds: ['c1', 'c2', 'c3', 'c4', 'c5'],
      },
      now,
    );

    expect(queryRaw).toHaveBeenCalledTimes(2);
    // 1 trainer_profile upsert + 6 previous-month rows + 5 current-month rows.
    expect(executeRaw).toHaveBeenCalledTimes(12);

    const calls = executeRaw.mock.calls.map((args) => args.slice(1));
    expect(calls[0]).toEqual([
      'trainer-1',
      MAREK_TRAINER_PROFILE.disciplines,
      MAREK_TRAINER_PROFILE.bio,
      MAREK_TRAINER_PROFILE.contact,
      now,
    ]);
    const prevRows = calls.slice(1, 7);
    expect(prevRows.every((values) => values[2] === '2026-12')).toBe(true);
    expect(prevRows.map((values) => values[1])).toEqual([
      'c1',
      'c2',
      'c3',
      'c4',
      'c5',
      'c6',
    ]);
    const currentRows = calls.slice(7);
    expect(currentRows.every((values) => values[2] === '2027-01')).toBe(true);
    expect(currentRows.map((values) => values[1])).toEqual([
      'c1',
      'c2',
      'c3',
      'c4',
      'c5',
    ]);
  });
});
