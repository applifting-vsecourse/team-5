import { writeFile } from 'node:fs/promises';
import { Config } from '@/shared/config/config.service';
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { Logger } from '@nestjs/common';
import {
  DatabaseBackupService,
  formatBackupKey,
  sanitizeErrorMessage,
} from './database-backup.service';

function makeConfig(overrides: Partial<Config> = {}): Config {
  return {
    databaseUrl: 'postgresql://secret_user:super_secret_pw@db:5432/trainloop',
    backupS3Endpoint: 'https://account-id.r2.cloudflarestorage.com',
    backupS3Bucket: 'trainloop-backups',
    backupS3Region: 'auto',
    backupS3AccessKeyId: 'AKIA_TEST_KEY_ID',
    backupS3SecretAccessKey: 'TEST_SECRET_ACCESS_KEY_999',
    backupRetentionDays: 14,
    backupIntervalHours: 24,
    ...overrides,
  } as Config;
}

describe('DatabaseBackupService', () => {
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('formats backup keys in UTC as backups/trainloop-YYYY-MM-DD-HHmmss.dump', () => {
    const key = formatBackupKey(new Date('2026-04-15T03:07:09Z'));
    expect(key).toBe('backups/trainloop-2026-04-15-030709.dump');
  });

  it('sanitizes PostgreSQL URLs and explicit secret values from error messages', () => {
    const raw = new Error(
      'Failed connecting to postgresql://u:p@host:5432/db with key AKIA_123 and secret SEC_456',
    );
    const cleaned = sanitizeErrorMessage(raw, ['AKIA_123', 'SEC_456']);
    expect(cleaned).not.toContain('u:p@host');
    expect(cleaned).not.toContain('AKIA_123');
    expect(cleaned).not.toContain('SEC_456');
    expect(cleaned).toContain('[REDACTED_DB_URL]');
    expect(cleaned).toContain('[REDACTED]');
  });

  it('skips backups and logs once at startup when S3 env vars are not configured', async () => {
    const createS3Client = jest.fn();
    const runPgDump = jest.fn();
    const service = new DatabaseBackupService(
      makeConfig({
        backupS3Endpoint: undefined,
        backupS3Bucket: undefined,
        backupS3AccessKeyId: undefined,
        backupS3SecretAccessKey: undefined,
      }),
      { createS3Client, runPgDump },
    );

    service.onModuleInit();
    const result = await service.runBackup();
    service.onModuleDestroy();

    expect(result).toBe(false);
    expect(createS3Client).not.toHaveBeenCalled();
    expect(runPgDump).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('Automated S3 database backups are disabled'),
    );
  });

  it('uploads dump with expected key format and prunes backups older than 14 days', async () => {
    const now = new Date('2026-05-20T02:00:00Z');
    const sentCommands: unknown[] = [];
    const mockSend = jest.fn().mockImplementation(async (command: unknown) => {
      sentCommands.push(command);
      if (command instanceof ListObjectsV2Command) {
        return {
          IsTruncated: false,
          Contents: [
            {
              Key: 'backups/trainloop-2026-05-01-020000.dump',
              LastModified: new Date('2026-05-01T02:00:00Z'), // 19 days old -> delete
            },
            {
              Key: 'backups/trainloop-2026-05-05-020000.dump',
              LastModified: new Date('2026-05-05T02:00:00Z'), // 15 days old -> delete
            },
            {
              Key: 'backups/trainloop-2026-05-10-020000.dump',
              LastModified: new Date('2026-05-10T02:00:00Z'), // 10 days old -> keep
            },
            {
              Key: 'backups/trainloop-2026-05-20-020000.dump',
              LastModified: new Date('2026-05-20T02:00:00Z'), // today -> keep
            },
            {
              Key: 'backups/unrelated-file.txt',
              LastModified: new Date('2025-01-01T00:00:00Z'), // not a backup dump -> ignore
            },
          ],
        };
      }
      return {};
    });

    const runPgDump = jest
      .fn()
      .mockImplementation(async (_dbUrl: string, outputPath: string) => {
        await writeFile(outputPath, Buffer.from('PGDMP-test-payload'));
      });

    const service = new DatabaseBackupService(makeConfig(), {
      createS3Client: (): Pick<S3Client, 'send'> => ({ send: mockSend }),
      runPgDump,
      now: (): Date => now,
    });

    const ok = await service.runBackup();
    expect(ok).toBe(true);
    expect(runPgDump).toHaveBeenCalledTimes(1);

    const putCmd = sentCommands.find(
      (cmd): cmd is PutObjectCommand => cmd instanceof PutObjectCommand,
    );
    expect(putCmd).toBeDefined();
    expect(putCmd?.input.Bucket).toBe('trainloop-backups');
    expect(putCmd?.input.Key).toBe('backups/trainloop-2026-05-20-020000.dump');
    expect(putCmd?.input.ContentLength).toBe(
      Buffer.byteLength('PGDMP-test-payload'),
    );

    const deleteCmd = sentCommands.find(
      (cmd): cmd is DeleteObjectsCommand => cmd instanceof DeleteObjectsCommand,
    );
    expect(deleteCmd).toBeDefined();
    expect(deleteCmd?.input.Bucket).toBe('trainloop-backups');
    expect(deleteCmd?.input.Delete?.Objects).toEqual([
      { Key: 'backups/trainloop-2026-05-01-020000.dump' },
      { Key: 'backups/trainloop-2026-05-05-020000.dump' },
    ]);
  });

  it('prevents overlapping runs with an in-progress lock', async () => {
    let releaseDump!: () => void;
    const dumpStarted = new Promise<void>((resolve) => {
      releaseDump = resolve;
    });

    const runPgDump = jest
      .fn()
      .mockImplementation(async (_dbUrl: string, outputPath: string) => {
        await dumpStarted;
        await writeFile(outputPath, Buffer.from('PGDMP'));
      });

    const mockSend = jest.fn().mockResolvedValue({ IsTruncated: false });

    const service = new DatabaseBackupService(makeConfig(), {
      createS3Client: (): Pick<S3Client, 'send'> => ({ send: mockSend }),
      runPgDump,
    });

    const firstRun = service.runBackup();
    const secondRun = await service.runBackup();

    expect(secondRun).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('already in progress'),
    );

    releaseDump();
    await expect(firstRun).resolves.toBe(true);
    expect(runPgDump).toHaveBeenCalledTimes(1);
  });

  it('handles pg_dump errors gracefully without leaking DATABASE_URL or S3 secrets', async () => {
    const cfg = makeConfig();
    const runPgDump = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `pg_dump failed for ${cfg.databaseUrl} (accessKey=${cfg.backupS3AccessKeyId}, secret=${cfg.backupS3SecretAccessKey})`,
        ),
      );
    const mockSend = jest.fn();

    const service = new DatabaseBackupService(cfg, {
      createS3Client: (): Pick<S3Client, 'send'> => ({ send: mockSend }),
      runPgDump,
    });

    const ok = await service.runBackup();

    expect(ok).toBe(false);
    expect(mockSend).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = String(errorSpy.mock.calls[0][0]);
    expect(loggedMessage).not.toContain('super_secret_pw');
    expect(loggedMessage).not.toContain('AKIA_TEST_KEY_ID');
    expect(loggedMessage).not.toContain('TEST_SECRET_ACCESS_KEY_999');
  });

  it('handles S3 upload errors gracefully without leaking credentials', async () => {
    const cfg = makeConfig();
    const runPgDump = jest
      .fn()
      .mockImplementation(async (_dbUrl: string, outputPath: string) => {
        await writeFile(outputPath, Buffer.from('PGDMP'));
      });
    const mockSend = jest
      .fn()
      .mockRejectedValue(
        new Error(`AccessDenied for ${cfg.backupS3SecretAccessKey}`),
      );

    const service = new DatabaseBackupService(cfg, {
      createS3Client: (): Pick<S3Client, 'send'> => ({ send: mockSend }),
      runPgDump,
    });

    const ok = await service.runBackup();

    expect(ok).toBe(false);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = String(errorSpy.mock.calls[0][0]);
    expect(loggedMessage).not.toContain('TEST_SECRET_ACCESS_KEY_999');
  });

  it('skips startup backup in runBackupIfDue when a recent backup already exists', async () => {
    const now = new Date('2026-05-20T10:00:00Z');
    const mockSend = jest.fn().mockResolvedValue({
      IsTruncated: false,
      Contents: [
        {
          Key: 'backups/trainloop-2026-05-20-020000.dump',
          LastModified: new Date('2026-05-20T02:00:00Z'), // 8h ago (< 24h)
        },
      ],
    });
    const runPgDump = jest.fn();

    const service = new DatabaseBackupService(makeConfig(), {
      createS3Client: (): Pick<S3Client, 'send'> => ({ send: mockSend }),
      runPgDump,
      now: (): Date => now,
    });

    const ran = await service.runBackupIfDue();
    expect(ran).toBe(false);
    expect(runPgDump).not.toHaveBeenCalled();
  });

  it('reads DATABASE_URL strictly from Config and ignores process.env fallback', () => {
    const previousEnv = process.env.DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://env_user:env_pass@db:5432/env_db';
    try {
      const service = new DatabaseBackupService(
        makeConfig({ databaseUrl: undefined }),
      );
      expect(service.resolveConfig()).toBeNull();
    } finally {
      if (previousEnv === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previousEnv;
      }
    }
  });
});
