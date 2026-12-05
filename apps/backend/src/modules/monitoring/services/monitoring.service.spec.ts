import { EmailService } from '@/core/email/interfaces/email-service.interface';
import { ErrorLog, ErrorSource } from '@/generated/prisma/client';
import { MonitoringRepository } from '@/modules/monitoring/repositories/monitoring.repository';
import { Config } from '@/shared/config/config.service';
import { mock } from 'jest-mock-extended';
import {
  ALERT_COOLDOWN_MS,
  DEFAULT_RETENTION_DAYS,
  MonitoringService,
} from './monitoring.service';

describe('MonitoringService', () => {
  const createService = (configOverrides?: Partial<Config>) => {
    const repository = mock<MonitoringRepository>();
    const emailService = mock<EmailService>();
    const config = {
      nodeEnv: 'test',
      alertEmail: 'alerts@team5.test',
      alertWebhookUrl: undefined,
      errorLogRetentionDays: DEFAULT_RETENTION_DAYS,
      ...configOverrides,
    } as Config;

    const service = new MonitoringService(repository, emailService, config);
    return { service, repository, emailService };
  };

  const makeSavedLog = (overrides?: Partial<ErrorLog>): ErrorLog => ({
    id: 'err-1',
    source: ErrorSource.BACKEND,
    fingerprint: 'fp-abc123',
    statusCode: 500,
    method: 'GET',
    path: '/api/dogs',
    message: 'Database timeout',
    stack: 'Error: Database timeout\n    at DogsService.getDogs',
    userId: 'user-1',
    createdAt: new Date('2026-12-02T10:00:00Z'),
    ...overrides,
  });

  describe('15-minute alert throttling per fingerprint', () => {
    it('alerts on first occurrence, suppresses within 15 min, and alerts again after 15 min', async () => {
      const { service, repository, emailService } = createService();
      const t0 = new Date('2026-12-02T10:00:00Z');
      const t5Min = new Date(t0.getTime() + 5 * 60 * 1000);
      const t15Min = new Date(t0.getTime() + ALERT_COOLDOWN_MS);
      const log = makeSavedLog({ createdAt: t0 });

      // 1st occurrence: atomic claim succeeds -> sends alert
      repository.claimAlertWindow.mockResolvedValueOnce(true);
      const firstResult = await service.maybeSendAlert(log, t0);
      expect(firstResult).toBe(true);
      expect(repository.claimAlertWindow).toHaveBeenCalledWith(
        log.fingerprint,
        t0,
        ALERT_COOLDOWN_MS,
      );
      expect(emailService.sendEmail).toHaveBeenCalledTimes(1);
      expect(emailService.sendEmail.mock.calls[0][0]).toBe('alerts@team5.test');

      // 2nd occurrence within 15 min -> atomic claim returns false -> suppressed
      repository.claimAlertWindow.mockResolvedValueOnce(false);
      const secondResult = await service.maybeSendAlert(log, t5Min);
      expect(secondResult).toBe(false);
      expect(emailService.sendEmail).toHaveBeenCalledTimes(1);

      // 3rd occurrence at >= 15 min -> atomic claim succeeds -> alerts again
      repository.claimAlertWindow.mockResolvedValueOnce(true);
      const thirdResult = await service.maybeSendAlert(log, t15Min);
      expect(thirdResult).toBe(true);
      expect(repository.claimAlertWindow).toHaveBeenCalledWith(
        log.fingerprint,
        t15Min,
        ALERT_COOLDOWN_MS,
      );
      expect(emailService.sendEmail).toHaveBeenCalledTimes(2);
    });

    it('still sends an alert and throttles in memory when the database is unavailable', async () => {
      const { service, repository, emailService } = createService();
      const t0 = new Date('2026-12-02T10:00:00Z');
      const t5Min = new Date(t0.getTime() + 5 * 60 * 1000);
      const t15Min = new Date(t0.getTime() + ALERT_COOLDOWN_MS);

      repository.createErrorLog.mockRejectedValue(
        new Error('DB connection refused'),
      );
      repository.claimAlertWindow.mockRejectedValue(
        new Error('DB connection refused'),
      );

      const input = {
        statusCode: 500,
        method: 'GET',
        path: '/api/dogs',
        message: 'DB connection refused',
      };

      const first = await service.recordBackendError(input, t0);
      expect(first).toBeNull();
      expect(emailService.sendEmail).toHaveBeenCalledTimes(1);

      // Within 15 min during outage -> suppressed by in-memory fallback
      await service.recordBackendError(input, t5Min);
      expect(emailService.sendEmail).toHaveBeenCalledTimes(1);

      // After 15 min during outage -> alerts again
      await service.recordBackendError(input, t15Min);
      expect(emailService.sendEmail).toHaveBeenCalledTimes(2);
    });

    it('logs cleanly without crashing when neither ALERT_EMAIL nor ALERT_WEBHOOK_URL is configured', async () => {
      const { service, repository, emailService } = createService({
        alertEmail: undefined,
        alertWebhookUrl: undefined,
      });
      const now = new Date('2026-12-02T10:00:00Z');
      repository.claimAlertWindow.mockResolvedValue(true);

      const result = await service.maybeSendAlert(makeSavedLog(), now);

      expect(result).toBe(true);
      expect(emailService.sendEmail).not.toHaveBeenCalled();
      expect(repository.claimAlertWindow).toHaveBeenCalledTimes(1);
    });
  });

  describe('PII stripping during error recording', () => {
    it('strips query strings and emails before persisting backend errors', async () => {
      const { service, repository } = createService();
      const now = new Date('2026-12-02T10:00:00Z');
      repository.createErrorLog.mockImplementation(async (data) => ({
        id: 'err-2',
        ...data,
        createdAt: data.createdAt ?? now,
      }));
      repository.claimAlertWindow.mockResolvedValue(true);

      await service.recordBackendError(
        {
          statusCode: 500,
          method: 'POST',
          path: '/api/dogs?email=owner@example.cz&token=secret',
          message: 'Crash for owner@example.cz with Bearer supersecret',
          stack: 'Error at https://app.test/dogs?token=abc',
          userId: 'user-42',
        },
        now,
      );

      expect(repository.createErrorLog).toHaveBeenCalledTimes(1);
      const saved = repository.createErrorLog.mock.calls[0][0];
      expect(saved.path).toBe('/api/dogs');
      expect(saved.message).not.toContain('owner@example.cz');
      expect(saved.message).not.toContain('supersecret');
      expect(saved.stack).not.toContain('token=abc');
      expect(saved.userId).toBe('user-42');
    });
  });

  describe('14-day retention cleanup', () => {
    it('deletes error logs older than 14 days by default', async () => {
      const { service, repository } = createService();
      const now = new Date('2026-12-16T12:00:00Z');
      repository.deleteOldErrorLogs.mockResolvedValue(7);

      const deleted = await service.cleanupExpiredLogs(now);

      expect(deleted).toBe(7);
      const expectedCutoff = new Date('2026-12-02T12:00:00Z');
      expect(repository.deleteOldErrorLogs).toHaveBeenCalledWith(
        expectedCutoff,
      );
    });

    it('respects custom ERROR_LOG_RETENTION_DAYS', async () => {
      const { service, repository } = createService({
        errorLogRetentionDays: 30,
      });
      const now = new Date('2026-12-31T00:00:00Z');
      repository.deleteOldErrorLogs.mockResolvedValue(3);

      const deleted = await service.cleanupExpiredLogs(now);

      expect(deleted).toBe(3);
      const expectedCutoff = new Date('2026-12-01T00:00:00Z');
      expect(repository.deleteOldErrorLogs).toHaveBeenCalledWith(
        expectedCutoff,
      );
    });
  });
});
