import { EmailService } from '@/core/email/interfaces/email-service.interface';
import { ErrorLog, ErrorSource } from '@/modules/monitoring/domain/error-log';
import { MonitoringRepository } from '@/modules/monitoring/repositories/monitoring.repository';
import {
  computeFingerprint,
  MAX_MESSAGE_LENGTH,
  MAX_STACK_LENGTH,
  sanitizePath,
  sanitizeText,
} from '@/modules/monitoring/utils/sanitize-error';
import { Config } from '@/shared/config/config.service';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

export const ALERT_COOLDOWN_MS = 15 * 60 * 1000;
export const DEFAULT_RETENTION_DAYS = 14;
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEBHOOK_TIMEOUT_MS = 5000;
const MAX_FALLBACK_ALERT_KEYS = 1000;

export interface RecordBackendErrorInput {
  statusCode: number;
  method?: string | null;
  path: string;
  message: string;
  stack?: string | null;
  userId?: string | null;
}

export interface RecordClientErrorInput {
  path: string;
  message: string;
  stack?: string | null;
  userId?: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MonitoringService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MonitoringService.name);
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private isCleaning = false;
  // In-memory cooldown fallback used only when DB alert state is unreachable.
  private readonly fallbackAlertTimestamps = new Map<string, number>();

  constructor(
    private readonly repository: MonitoringRepository,
    @Inject('EmailService') private readonly emailService: EmailService,
    private readonly config: Config,
  ) {}

  onModuleInit(): void {
    if (this.config.nodeEnv === 'test' || process.env.NODE_ENV === 'test') {
      return;
    }
    this.cleanupTimer = setInterval(() => {
      void this.cleanupExpiredLogs();
    }, CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref?.();
    void this.cleanupExpiredLogs();
  }

  onModuleDestroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  async recordBackendError(
    input: RecordBackendErrorInput,
    now: Date = new Date(),
  ): Promise<ErrorLog | null> {
    const path = sanitizePath(input.path);
    const method = input.method
      ? input.method.toUpperCase().slice(0, 16)
      : null;
    const message =
      sanitizeText(input.message, MAX_MESSAGE_LENGTH) ||
      'Internal server error';
    const stack = input.stack
      ? sanitizeText(input.stack, MAX_STACK_LENGTH) || null
      : null;
    const userId = input.userId ? input.userId.slice(0, 128) : null;
    const fingerprint = computeFingerprint({
      source: ErrorSource.BACKEND,
      method,
      path,
      statusCode: input.statusCode,
      message,
    });

    this.logger.error(
      JSON.stringify({
        event: 'error_captured',
        source: ErrorSource.BACKEND,
        fingerprint,
        statusCode: input.statusCode,
        method,
        path,
        userId,
        message,
        timestamp: now.toISOString(),
      }),
    );

    const fallbackLog: ErrorLog = {
      id: 'unsaved',
      source: ErrorSource.BACKEND,
      fingerprint,
      statusCode: input.statusCode,
      method,
      path,
      message,
      stack,
      userId,
      createdAt: now,
    };

    let saved: ErrorLog | null = null;
    try {
      saved = await this.repository.createErrorLog({
        source: ErrorSource.BACKEND,
        fingerprint,
        statusCode: input.statusCode,
        method,
        path,
        message,
        stack,
        userId,
        createdAt: now,
      });
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'error_persistence_failed',
          fingerprint,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    await this.maybeSendAlert(saved ?? fallbackLog, now);
    return saved;
  }

  async recordClientError(
    input: RecordClientErrorInput,
    now: Date = new Date(),
  ): Promise<ErrorLog | null> {
    const path = sanitizePath(input.path);
    const message =
      sanitizeText(input.message, MAX_MESSAGE_LENGTH) ||
      'Unhandled frontend error';
    const stack = input.stack
      ? sanitizeText(input.stack, MAX_STACK_LENGTH) || null
      : null;
    const userId = input.userId ? input.userId.slice(0, 128) : null;
    const fingerprint = computeFingerprint({
      source: ErrorSource.FRONTEND,
      method: null,
      path,
      statusCode: null,
      message,
    });

    this.logger.warn(
      JSON.stringify({
        event: 'error_captured',
        source: ErrorSource.FRONTEND,
        fingerprint,
        path,
        userId,
        message,
        timestamp: now.toISOString(),
      }),
    );

    try {
      return await this.repository.createErrorLog({
        source: ErrorSource.FRONTEND,
        fingerprint,
        statusCode: null,
        method: null,
        path,
        message,
        stack,
        userId,
        createdAt: now,
      });
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'client_error_persistence_failed',
          fingerprint,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      return null;
    }
  }

  /**
   * Sends at most one alert per 15 minutes per error fingerprint.
   * Returns true if an alert was dispatched (or logged as unconfigured),
   * false if suppressed by the cooldown window.
   */
  async maybeSendAlert(
    errorLog: ErrorLog,
    now: Date = new Date(),
  ): Promise<boolean> {
    try {
      const shouldAlert = await this.claimAlertWindow(
        errorLog.fingerprint,
        now,
      );
      if (!shouldAlert) {
        return false;
      }

      const alertEmail = this.config.alertEmail?.trim();
      const alertWebhookUrl = this.config.alertWebhookUrl?.trim();

      if (!alertEmail && !alertWebhookUrl) {
        this.logger.warn(
          JSON.stringify({
            event: 'error_alert_unconfigured',
            fingerprint: errorLog.fingerprint,
            source: errorLog.source,
            statusCode: errorLog.statusCode,
            method: errorLog.method,
            path: errorLog.path,
            message: errorLog.message,
            timestamp: now.toISOString(),
          }),
        );
        return true;
      }

      if (alertEmail) {
        await this.sendAlertEmail(alertEmail, errorLog, now);
      }

      if (alertWebhookUrl) {
        await this.sendAlertWebhook(alertWebhookUrl, errorLog, now);
      }

      return true;
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'error_alert_dispatch_failed',
          fingerprint: errorLog.fingerprint,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      return false;
    }
  }

  private async claimAlertWindow(
    fingerprint: string,
    now: Date,
  ): Promise<boolean> {
    try {
      const claimed = await this.repository.claimAlertWindow(
        fingerprint,
        now,
        ALERT_COOLDOWN_MS,
      );
      if (claimed) {
        this.recordFallbackTimestamp(fingerprint, now.getTime());
      }
      return claimed;
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'error_alert_state_unavailable',
          fingerprint,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      const last = this.fallbackAlertTimestamps.get(fingerprint);
      if (last !== undefined && now.getTime() - last < ALERT_COOLDOWN_MS) {
        return false;
      }
      this.recordFallbackTimestamp(fingerprint, now.getTime());
      return true;
    }
  }

  private recordFallbackTimestamp(
    fingerprint: string,
    timestamp: number,
  ): void {
    if (
      !this.fallbackAlertTimestamps.has(fingerprint) &&
      this.fallbackAlertTimestamps.size >= MAX_FALLBACK_ALERT_KEYS
    ) {
      const oldestKey = this.fallbackAlertTimestamps.keys().next().value;
      if (oldestKey !== undefined) {
        this.fallbackAlertTimestamps.delete(oldestKey);
      }
    }
    this.fallbackAlertTimestamps.set(fingerprint, timestamp);
  }

  async cleanupExpiredLogs(now: Date = new Date()): Promise<number> {
    if (this.isCleaning) return 0;
    this.isCleaning = true;
    try {
      const configuredDays = Number(this.config.errorLogRetentionDays);
      const retentionDays =
        Number.isFinite(configuredDays) && configuredDays >= 1
          ? configuredDays
          : DEFAULT_RETENTION_DAYS;
      const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
      const deletedCount = await this.repository.deleteOldErrorLogs(cutoff);
      if (deletedCount > 0) {
        this.logger.log(
          JSON.stringify({
            event: 'error_logs_cleaned',
            deletedCount,
            retentionDays,
            cutoff: cutoff.toISOString(),
          }),
        );
      }
      return deletedCount;
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'error_logs_cleanup_failed',
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      return 0;
    } finally {
      this.isCleaning = false;
    }
  }

  async getRecentErrors(limit = 50): Promise<ErrorLog[]> {
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 50, 1), 200);
    return this.repository.findRecentErrors(safeLimit);
  }

  async sendTestAlert(
    userId: string,
    now: Date = new Date(),
  ): Promise<{
    sent: boolean;
    emailConfigured: boolean;
    webhookConfigured: boolean;
  }> {
    const alertEmail = this.config.alertEmail?.trim() ?? '';
    const alertWebhookUrl = this.config.alertWebhookUrl?.trim() ?? '';
    const emailConfigured = alertEmail.length > 0;
    const webhookConfigured = alertWebhookUrl.length > 0;

    const fingerprint = computeFingerprint({
      source: ErrorSource.BACKEND,
      method: 'POST',
      path: '/monitoring/test-alert',
      statusCode: 500,
      message: `Test alert ${now.toISOString()}`,
    });

    const testLog: ErrorLog = {
      id: 'test-alert',
      source: ErrorSource.BACKEND,
      fingerprint,
      statusCode: 500,
      method: 'POST',
      path: '/monitoring/test-alert',
      message: 'Testovací monitoring alert (vyvolán administrátorem)',
      stack: null,
      userId: userId.slice(0, 128),
      createdAt: now,
    };

    let saved: ErrorLog | null = null;
    try {
      saved = await this.repository.createErrorLog({
        source: testLog.source,
        fingerprint: testLog.fingerprint,
        statusCode: testLog.statusCode,
        method: testLog.method,
        path: testLog.path,
        message: testLog.message,
        stack: null,
        userId: testLog.userId,
        createdAt: now,
      });
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: 'test_alert_persistence_failed',
          fingerprint,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    if (!emailConfigured && !webhookConfigured) {
      return { sent: false, emailConfigured: false, webhookConfigured: false };
    }

    const logEntry = saved ?? testLog;
    if (emailConfigured) {
      await this.sendAlertEmail(alertEmail, logEntry, now);
    }
    if (webhookConfigured) {
      await this.sendAlertWebhook(alertWebhookUrl, logEntry, now);
    }

    return { sent: true, emailConfigured, webhookConfigured };
  }

  private async sendAlertEmail(
    to: string,
    errorLog: ErrorLog,
    now: Date,
  ): Promise<void> {
    const envLabel = this.config.nodeEnv ?? 'unknown';
    const subject =
      `[TrainLoop ${envLabel}] ${errorLog.source} ${errorLog.statusCode ?? ''} ${errorLog.method ?? ''} ${errorLog.path}`.replace(
        /\s+/g,
        ' ',
      );

    const html = [
      '<h2>TrainLoop Error Alert</h2>',
      '<table style="border-collapse:collapse;font-family:sans-serif;font-size:14px;">',
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Time (UTC)</strong></td><td>${escapeHtml(now.toISOString())}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Environment</strong></td><td>${escapeHtml(envLabel)}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Source</strong></td><td>${escapeHtml(errorLog.source)}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Status</strong></td><td>${escapeHtml(String(errorLog.statusCode ?? 'N/A'))}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Route</strong></td><td>${escapeHtml(`${errorLog.method ?? ''} ${errorLog.path}`.trim())}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>User ID</strong></td><td>${escapeHtml(errorLog.userId ?? 'anonymous')}</td></tr>`,
      `<tr><td style="padding:4px 12px 4px 0;"><strong>Fingerprint</strong></td><td><code>${escapeHtml(errorLog.fingerprint)}</code></td></tr>`,
      '</table>',
      `<p><strong>Message:</strong> ${escapeHtml(errorLog.message)}</p>`,
      errorLog.stack
        ? `<pre style="background:#f5f5f5;padding:12px;overflow:auto;font-size:12px;">${escapeHtml(errorLog.stack)}</pre>`
        : '',
    ].join('\n');

    await this.emailService.sendEmail(to, subject, html);
  }

  private async sendAlertWebhook(
    webhookUrl: string,
    errorLog: ErrorLog,
    now: Date,
  ): Promise<void> {
    const payload = {
      text: `[TrainLoop ${this.config.nodeEnv ?? 'unknown'}] ${errorLog.source} ${errorLog.statusCode ?? ''} ${errorLog.method ?? ''} ${errorLog.path}: ${errorLog.message}`.replace(
        /\s+/g,
        ' ',
      ),
      error: {
        id: errorLog.id,
        source: errorLog.source,
        fingerprint: errorLog.fingerprint,
        statusCode: errorLog.statusCode,
        method: errorLog.method,
        path: errorLog.path,
        message: errorLog.message,
        userId: errorLog.userId,
        timestamp: now.toISOString(),
      },
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Alert webhook responded with HTTP ${response.status}`);
    }
  }
}
