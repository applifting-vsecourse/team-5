import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Config } from '@/shared/config/config.service';
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  type _Object,
} from '@aws-sdk/client-s3';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';

export const BACKUP_PREFIX = 'backups/';
export const BACKUP_FILE_PREFIX = 'trainloop-';
export const BACKUP_FILE_SUFFIX = '.dump';
const DEFAULT_RETENTION_DAYS = 14;
const DEFAULT_INTERVAL_HOURS = 24;
const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const MAX_DELETE_BATCH_SIZE = 1000;

export const BACKUP_DEPENDENCIES = Symbol('BACKUP_DEPENDENCIES');

export interface BackupS3Config {
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  retentionDays: number;
  intervalHours: number;
  databaseUrl: string;
}

export interface BackupDependencies {
  createS3Client: (cfg: BackupS3Config) => Pick<S3Client, 'send'>;
  runPgDump: (databaseUrl: string, outputPath: string) => Promise<void>;
  now: () => Date;
}

export function formatBackupKey(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  const mm = pad(date.getUTCMonth() + 1);
  const dd = pad(date.getUTCDate());
  const hh = pad(date.getUTCHours());
  const min = pad(date.getUTCMinutes());
  const ss = pad(date.getUTCSeconds());
  return `${BACKUP_PREFIX}${BACKUP_FILE_PREFIX}${yyyy}-${mm}-${dd}-${hh}${min}${ss}${BACKUP_FILE_SUFFIX}`;
}

export function sanitizeErrorMessage(
  error: unknown,
  secrets: string[] = [],
): string {
  let message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown error';

  // Redact any PostgreSQL connection URIs
  message = message.replace(/postgres(?:ql)?:\/\/\S+/gi, '[REDACTED_DB_URL]');

  // Redact any explicitly known secret values
  for (const secret of secrets) {
    if (secret && secret.length > 0) {
      message = message.split(secret).join('[REDACTED]');
    }
  }

  return message;
}

function defaultRunPgDump(
  databaseUrl: string,
  outputPath: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'pg_dump',
      [
        '--format=custom',
        '--compress=9',
        '--no-owner',
        '--no-acl',
        '--file',
        outputPath,
        databaseUrl,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );

    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      reject(new Error(`pg_dump failed to start: ${err.message}`));
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `pg_dump exited with code ${code ?? 'unknown'}: ${stderr.trim() || 'no stderr output'}`,
          ),
        );
      }
    });
  });
}

function defaultCreateS3Client(cfg: BackupS3Config): Pick<S3Client, 'send'> {
  return new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
}

@Injectable()
export class DatabaseBackupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseBackupService.name);
  private readonly deps: BackupDependencies;
  private intervalHandle: NodeJS.Timeout | null = null;
  private isRunning = false;
  private s3Client: Pick<S3Client, 'send'> | null = null;

  constructor(
    private readonly config: Config,
    @Optional()
    @Inject(BACKUP_DEPENDENCIES)
    deps?: Partial<BackupDependencies>,
  ) {
    this.deps = {
      createS3Client: deps?.createS3Client ?? defaultCreateS3Client,
      runPgDump: deps?.runPgDump ?? defaultRunPgDump,
      now: deps?.now ?? ((): Date => new Date()),
    };
  }

  onModuleInit(): void {
    const cfg = this.resolveConfig();
    if (!cfg) {
      this.logger.log(
        'Automated S3 database backups are disabled (BACKUP_S3_* not configured).',
      );
      return;
    }

    this.s3Client = this.deps.createS3Client(cfg);
    const intervalMs = cfg.intervalHours * MS_PER_HOUR;

    this.logger.log(
      `Automated S3 database backups enabled (bucket: ${cfg.bucket}, interval: ${cfg.intervalHours}h, retention: ${cfg.retentionDays}d).`,
    );

    this.intervalHandle = setInterval(() => {
      void this.runBackup();
    }, intervalMs);
    this.intervalHandle.unref();

    // Also trigger an initial backup if no recent backup exists (survives frequent redeploys)
    void this.runBackupIfDue();
  }

  onModuleDestroy(): void {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  resolveConfig(): BackupS3Config | null {
    const endpoint = this.config.backupS3Endpoint?.trim();
    const bucket = this.config.backupS3Bucket?.trim();
    const accessKeyId = this.config.backupS3AccessKeyId?.trim();
    const secretAccessKey = this.config.backupS3SecretAccessKey?.trim();
    const databaseUrl = (
      this.config.databaseUrl ?? process.env.DATABASE_URL
    )?.trim();

    if (
      !endpoint ||
      !bucket ||
      !accessKeyId ||
      !secretAccessKey ||
      !databaseUrl
    ) {
      return null;
    }

    const region = this.config.backupS3Region?.trim() || 'auto';
    const rawRetention = Number(this.config.backupRetentionDays);
    const retentionDays =
      Number.isFinite(rawRetention) && rawRetention > 0
        ? rawRetention
        : DEFAULT_RETENTION_DAYS;

    const rawInterval = Number(this.config.backupIntervalHours);
    const intervalHours =
      Number.isFinite(rawInterval) && rawInterval > 0
        ? rawInterval
        : DEFAULT_INTERVAL_HOURS;

    return {
      endpoint,
      bucket,
      region,
      accessKeyId,
      secretAccessKey,
      retentionDays,
      intervalHours,
      databaseUrl,
    };
  }

  async runBackupIfDue(): Promise<boolean> {
    const cfg = this.resolveConfig();
    if (!cfg) {
      return false;
    }

    try {
      const client = this.getOrCreateS3Client(cfg);
      const objects = await this.listBackupObjects(client, cfg.bucket);
      const latest = objects
        .filter((obj) => obj.LastModified instanceof Date)
        .sort(
          (a, b) =>
            (b.LastModified as Date).getTime() -
            (a.LastModified as Date).getTime(),
        )[0];

      const cutoff =
        this.deps.now().getTime() - cfg.intervalHours * MS_PER_HOUR;
      if (latest?.LastModified && latest.LastModified.getTime() > cutoff) {
        this.logger.log(
          `Recent backup ${latest.Key} exists; skipping startup backup.`,
        );
        return false;
      }
    } catch (error) {
      this.logger.warn(
        `Could not check latest backup on startup (${sanitizeErrorMessage(error, this.getSecrets(cfg))}); proceeding with backup.`,
      );
    }

    return this.runBackup();
  }

  async runBackup(): Promise<boolean> {
    const cfg = this.resolveConfig();
    if (!cfg) {
      return false;
    }

    if (this.isRunning) {
      this.logger.warn(
        'Database backup is already in progress, skipping overlapping run.',
      );
      return false;
    }

    this.isRunning = true;
    const tempFile = join(tmpdir(), `trainloop-backup-${randomUUID()}.dump`);
    const secrets = this.getSecrets(cfg);
    let bodyStream: ReturnType<typeof createReadStream> | null = null;

    try {
      const now = this.deps.now();
      const key = formatBackupKey(now);

      this.logger.log(`Starting database backup → s3://${cfg.bucket}/${key}`);

      await this.deps.runPgDump(cfg.databaseUrl, tempFile);

      const fileStat = await stat(tempFile);
      const client = this.getOrCreateS3Client(cfg);
      bodyStream = createReadStream(tempFile);

      await client.send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
          Body: bodyStream,
          ContentLength: fileStat.size,
          ContentType: 'application/octet-stream',
        }),
      );

      this.logger.log(
        `Database backup uploaded successfully: ${key} (${fileStat.size} bytes).`,
      );

      await this.pruneOldBackups(client, cfg, now);
      return true;
    } catch (error) {
      this.logger.error(
        `Database backup failed: ${sanitizeErrorMessage(error, secrets)}`,
      );
      return false;
    } finally {
      this.isRunning = false;
      if (bodyStream) {
        bodyStream.on('error', () => undefined);
        if (!bodyStream.closed) {
          await new Promise<void>((resolve) => {
            bodyStream?.once('close', resolve);
            bodyStream?.destroy();
          });
        }
      }
      await unlink(tempFile).catch(() => undefined);
    }
  }

  private getOrCreateS3Client(cfg: BackupS3Config): Pick<S3Client, 'send'> {
    if (!this.s3Client) {
      this.s3Client = this.deps.createS3Client(cfg);
    }
    return this.s3Client;
  }

  private getSecrets(cfg: BackupS3Config): string[] {
    return [cfg.databaseUrl, cfg.accessKeyId, cfg.secretAccessKey];
  }

  private async listBackupObjects(
    client: Pick<S3Client, 'send'>,
    bucket: string,
  ): Promise<_Object[]> {
    const objects: _Object[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: BACKUP_PREFIX,
          ContinuationToken: continuationToken,
        }),
      );

      if (response.Contents) {
        for (const item of response.Contents) {
          if (
            item.Key &&
            item.Key.startsWith(`${BACKUP_PREFIX}${BACKUP_FILE_PREFIX}`) &&
            item.Key.endsWith(BACKUP_FILE_SUFFIX)
          ) {
            objects.push(item);
          }
        }
      }

      continuationToken = response.IsTruncated
        ? response.NextContinuationToken
        : undefined;
    } while (continuationToken);

    return objects;
  }

  private async pruneOldBackups(
    client: Pick<S3Client, 'send'>,
    cfg: BackupS3Config,
    now: Date,
  ): Promise<void> {
    const cutoffMs = now.getTime() - cfg.retentionDays * MS_PER_DAY;
    const objects = await this.listBackupObjects(client, cfg.bucket);

    const expiredKeys = objects
      .filter(
        (obj) =>
          obj.Key &&
          obj.LastModified instanceof Date &&
          obj.LastModified.getTime() < cutoffMs,
      )
      .map((obj) => ({ Key: obj.Key as string }));

    if (expiredKeys.length === 0) {
      return;
    }

    for (let i = 0; i < expiredKeys.length; i += MAX_DELETE_BATCH_SIZE) {
      const batch = expiredKeys.slice(i, i + MAX_DELETE_BATCH_SIZE);
      await client.send(
        new DeleteObjectsCommand({
          Bucket: cfg.bucket,
          Delete: { Objects: batch, Quiet: true },
        }),
      );
    }

    this.logger.log(
      `Pruned ${expiredKeys.length} backup(s) older than ${cfg.retentionDays} days.`,
    );
  }
}
