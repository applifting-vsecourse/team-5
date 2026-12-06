import { EmailService } from '@/core/email/interfaces/email-service.interface';
import {
  PendingTrainingReminder,
  TrainingReminderRepository,
} from '@/modules/dog/repositories/training-reminder.repository';
import { Config } from '@/shared/config/config.service';
import {
  formatCzechDateLabel,
  getDateAndTimeInZone,
  isWithinSendWindow,
  MAX_ATTEMPTS_PER_DAY,
  ReminderRunSummary,
  TrainingReminderService,
} from './training-reminder.service';

jest.mock('@/core/email/render', () => ({
  renderEmail: jest.fn(async (_component: unknown, props: unknown) =>
    JSON.stringify(props),
  ),
}));

const makeReminder = (
  overrides: Partial<PendingTrainingReminder> = {},
): PendingTrainingReminder => ({
  id: 'st-1',
  dogId: 'dog-1',
  dogName: 'Rex',
  ownerId: 'owner-1',
  ownerName: 'Jana Nováková',
  ownerEmail: 'jana@example.com',
  goalTitle: 'Přivolání',
  discipline: 'Poslušnost',
  trainingTitle: 'Trénink 1',
  stepCount: 3,
  durationMinutes: 15,
  ...overrides,
});

describe('TrainingReminderService', () => {
  const findPendingRemindersForDate = jest.fn();
  const claimRemindersForDate = jest.fn();
  const releaseRemindersForDate = jest.fn();
  const sendEmail = jest.fn();

  const repository = {
    findPendingRemindersForDate,
    claimRemindersForDate,
    releaseRemindersForDate,
  } as unknown as TrainingReminderRepository;

  const emailService: EmailService = {
    sendEmail,
  };

  const makeConfig = (overrides: Partial<Config> = {}): Config =>
    ({
      frontendUrl: 'https://trainloop.app',
      nodeEnv: 'test',
      trainingReminderEnabled: true,
      trainingReminderTime: '08:00',
      trainingReminderTimezone: 'Europe/Prague',
      ...overrides,
    }) as Config;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('formats calendar date and 24-hour time in the configured timezone', () => {
    // 2026-11-20T07:05:00Z is 08:05 in Europe/Prague (CET, UTC+1)
    const result = getDateAndTimeInZone(
      new Date('2026-11-20T07:05:00.000Z'),
      'Europe/Prague',
    );
    expect(result).toEqual({
      calendarDate: '2026-11-20',
      timeHHMM: '08:05',
    });
    expect(formatCzechDateLabel('2026-11-20')).toBe('20. 11. 2026');
  });

  it('groups multiple trainings for the same owner into a single email and sends separately per owner', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig(),
    );

    findPendingRemindersForDate.mockResolvedValue([
      makeReminder({ id: 'st-1', dogName: 'Rex', trainingTitle: 'Trénink A' }),
      makeReminder({ id: 'st-2', dogName: 'Bela', trainingTitle: 'Trénink B' }),
      makeReminder({
        id: 'st-3',
        ownerId: 'owner-2',
        ownerName: 'Petr',
        ownerEmail: 'petr@example.com',
        dogName: 'Max',
        trainingTitle: 'Trénink C',
      }),
    ]);
    claimRemindersForDate
      .mockResolvedValueOnce(['st-1', 'st-2'])
      .mockResolvedValueOnce(['st-3']);
    sendEmail.mockResolvedValue(undefined);

    const summary = await service.sendDailyReminders(
      new Date('2026-11-20T07:00:00.000Z'),
    );

    expect(summary).toEqual({ sentCount: 2, skippedCount: 0, failedCount: 0 });
    expect(findPendingRemindersForDate).toHaveBeenCalledWith(
      new Date('2026-11-20T00:00:00.000Z'),
    );
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(sendEmail).toHaveBeenNthCalledWith(
      1,
      'jana@example.com',
      'Připomínka: 2 naplánované tréninky na dnešek (20. 11. 2026)',
      expect.stringContaining('Trénink A'),
    );
    expect(sendEmail.mock.calls[0][2]).toContain('Trénink B');
    expect(sendEmail).toHaveBeenNthCalledWith(
      2,
      'petr@example.com',
      'Připomínka: 1 naplánovaný trénink na dnešek (20. 11. 2026)',
      expect.stringContaining('Trénink C'),
    );
  });

  it('does not send duplicate emails when reminders were already claimed on the same day', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig(),
    );

    findPendingRemindersForDate.mockResolvedValue([makeReminder()]);
    claimRemindersForDate.mockResolvedValue([]);

    const summary = await service.sendDailyReminders(
      new Date('2026-11-20T07:00:00.000Z'),
    );

    expect(summary).toEqual({ sentCount: 0, skippedCount: 1, failedCount: 0 });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('releases claimed reminders if email delivery fails and continues with other owners', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig(),
    );

    findPendingRemindersForDate.mockResolvedValue([
      makeReminder({ id: 'st-1', ownerId: 'owner-1', ownerEmail: 'a@test.cz' }),
      makeReminder({ id: 'st-2', ownerId: 'owner-2', ownerEmail: 'b@test.cz' }),
    ]);
    claimRemindersForDate
      .mockResolvedValueOnce(['st-1'])
      .mockResolvedValueOnce(['st-2']);
    sendEmail
      .mockRejectedValueOnce(new Error('SMTP down'))
      .mockResolvedValueOnce(undefined);

    const summary = await service.sendDailyReminders(
      new Date('2026-11-20T07:00:00.000Z'),
    );

    expect(summary).toEqual({ sentCount: 1, skippedCount: 0, failedCount: 1 });
    expect(releaseRemindersForDate).toHaveBeenCalledWith(
      ['st-1'],
      new Date('2026-11-20T00:00:00.000Z'),
    );
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('handleTick only runs at or after configured time, once per day, and runs again the next day', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig({ trainingReminderTime: '08:00' }),
    );
    findPendingRemindersForDate.mockResolvedValue([]);

    // 07:59 Prague time -> too early
    expect(
      await service.handleTick(new Date('2026-11-20T06:59:00.000Z')),
    ).toBeNull();
    expect(findPendingRemindersForDate).not.toHaveBeenCalled();

    // 08:00 Prague time -> runs
    expect(
      await service.handleTick(new Date('2026-11-20T07:00:00.000Z')),
    ).toEqual({ sentCount: 0, skippedCount: 0, failedCount: 0 });
    expect(findPendingRemindersForDate).toHaveBeenCalledTimes(1);

    // 08:05 Prague time same day -> already completed today
    expect(
      await service.handleTick(new Date('2026-11-20T07:05:00.000Z')),
    ).toBeNull();
    expect(findPendingRemindersForDate).toHaveBeenCalledTimes(1);

    // Next day 08:00 Prague time -> runs again
    expect(
      await service.handleTick(new Date('2026-11-21T07:00:00.000Z')),
    ).toEqual({ sentCount: 0, skippedCount: 0, failedCount: 0 });
    expect(findPendingRemindersForDate).toHaveBeenCalledTimes(2);
  });

  it('keeps release failures from stopping the run for other owners', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig(),
    );

    findPendingRemindersForDate.mockResolvedValue([
      makeReminder({ id: 'st-1', ownerId: 'owner-1', ownerEmail: 'a@test.cz' }),
      makeReminder({ id: 'st-2', ownerId: 'owner-2', ownerEmail: 'b@test.cz' }),
    ]);
    claimRemindersForDate
      .mockResolvedValueOnce(['st-1'])
      .mockResolvedValueOnce(['st-2']);
    sendEmail
      .mockRejectedValueOnce(new Error('SMTP down'))
      .mockResolvedValueOnce(undefined);
    releaseRemindersForDate.mockRejectedValueOnce(new Error('DB gone'));

    const summary = await service.sendDailyReminders(
      new Date('2026-11-20T07:00:00.000Z'),
    );

    expect(summary).toEqual({ sentCount: 1, skippedCount: 0, failedCount: 1 });
    expect(sendEmail).toHaveBeenLastCalledWith(
      'b@test.cz',
      expect.any(String),
      expect.any(String),
    );
  });

  it('only sends within the window after the configured time, capped at midnight', () => {
    expect(isWithinSendWindow('07:59', '08:00')).toBe(false);
    expect(isWithinSendWindow('08:00', '08:00')).toBe(true);
    expect(isWithinSendWindow('09:59', '08:00')).toBe(true);
    expect(isWithinSendWindow('10:00', '08:00')).toBe(false);
    expect(isWithinSendWindow('22:45', '08:00')).toBe(false);
    expect(isWithinSendWindow('23:59', '23:00')).toBe(true);
    expect(isWithinSendWindow('00:30', '23:00')).toBe(false);
  });

  it('handleTick does nothing when the process starts after the send window', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig({ trainingReminderTime: '08:00' }),
    );

    // 22:45 Prague time, e.g. right after an evening deploy
    expect(
      await service.handleTick(new Date('2026-11-20T21:45:00.000Z')),
    ).toBeNull();
    expect(findPendingRemindersForDate).not.toHaveBeenCalled();
  });

  it('handleTick retries failed deliveries a bounded number of times, spaced out', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig({ trainingReminderTime: '08:00' }),
    );
    findPendingRemindersForDate.mockResolvedValue([makeReminder()]);
    claimRemindersForDate.mockResolvedValue(['st-1']);
    sendEmail.mockRejectedValue(new Error('mailbox does not exist'));

    const at = (pragueHHMM: string): Promise<ReminderRunSummary | null> =>
      service.handleTick(new Date(`2026-11-20T${pragueHHMM}:00+01:00`));

    expect(await at('08:00')).toMatchObject({ failedCount: 1 });
    // Too soon for a retry
    expect(await at('08:01')).toBeNull();
    expect(await at('08:14')).toBeNull();
    expect(await at('08:15')).toMatchObject({ failedCount: 1 });
    expect(await at('08:30')).toMatchObject({ failedCount: 1 });
    expect(sendEmail).toHaveBeenCalledTimes(MAX_ATTEMPTS_PER_DAY);

    // Given up for today
    expect(await at('08:45')).toBeNull();
    expect(await at('09:30')).toBeNull();
    expect(sendEmail).toHaveBeenCalledTimes(MAX_ATTEMPTS_PER_DAY);

    // Next day starts fresh
    sendEmail.mockResolvedValue(undefined);
    expect(
      await service.handleTick(new Date('2026-11-21T08:00:00+01:00')),
    ).toMatchObject({ sentCount: 1, failedCount: 0 });
  });

  it('handleTick counts a thrown run as an attempt', async () => {
    const service = new TrainingReminderService(
      repository,
      emailService,
      makeConfig({ trainingReminderTime: '08:00' }),
    );
    findPendingRemindersForDate.mockRejectedValue(new Error('DB down'));

    for (const hhmm of ['08:00', '08:15', '08:30', '08:45', '09:00']) {
      await service.handleTick(new Date(`2026-11-20T${hhmm}:00+01:00`));
    }
    expect(findPendingRemindersForDate).toHaveBeenCalledTimes(
      MAX_ATTEMPTS_PER_DAY,
    );
  });
});
