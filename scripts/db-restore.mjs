#!/usr/bin/env node
/**
 * Restore a PostgreSQL custom-format backup (.dump) using pg_restore --clean --if-exists.
 *
 * Usage:
 *   pnpm db:restore -- backups/trainloop-2026-05-20-020000.dump
 *   pnpm db:restore -- --from-s3
 *   pnpm db:restore -- --from-s3 backups/trainloop-2026-05-20-020000.dump
 *   pnpm db:restore -- backups/my.dump --docker-container backend-db-1 --database-url postgresql://quacker:quacker@localhost:5433/trainloop_restore_test
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  readFileSync,
} from 'node:fs';
import { unlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');

function loadEnvFallback() {
  const candidates = [
    resolve(repoRoot, 'apps/backend/.env'),
    resolve(repoRoot, '.env'),
  ];
  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function parseArgs(argv) {
  const opts = {
    file: null,
    fromS3: false,
    s3Key: null,
    databaseUrl: null,
    dockerContainer: null,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-f' || arg === '--file') opts.file = argv[++i];
    else if (arg === '--database-url') opts.databaseUrl = argv[++i];
    else if (arg === '--docker-container') opts.dockerContainer = argv[++i];
    else if (arg === '--from-s3') {
      opts.fromS3 = true;
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        opts.s3Key = argv[++i];
      }
    } else if (!arg.startsWith('-') && !opts.file) {
      opts.file = arg;
    }
  }
  return opts;
}

function hasLocalCommand(cmd) {
  const res = spawnSync(cmd, ['--version'], { stdio: 'ignore' });
  return !res.error && res.status === 0;
}

function sanitize(text) {
  return String(text).replace(/postgres(?:ql)?:\/\/\S+/gi, '[REDACTED_DB_URL]');
}

async function downloadFromS3(requestedKey) {
  const endpoint = process.env.BACKUP_S3_ENDPOINT?.trim();
  const bucket = process.env.BACKUP_S3_BUCKET?.trim();
  const region = process.env.BACKUP_S3_REGION?.trim() || 'auto';
  const accessKeyId = process.env.BACKUP_S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.BACKUP_S3_SECRET_ACCESS_KEY?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY_ID, or BACKUP_S3_SECRET_ACCESS_KEY for --from-s3.',
    );
  }

  const backendRequire = createRequire(
    resolve(repoRoot, 'apps/backend/package.json'),
  );
  const { GetObjectCommand, ListObjectsV2Command, S3Client } =
    backendRequire('@aws-sdk/client-s3');

  const client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });

  let key = requestedKey;
  if (!key) {
    const listed = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: 'backups/' }),
    );
    const dumps = (listed.Contents || [])
      .filter((item) => item.Key && item.Key.endsWith('.dump'))
      .sort(
        (a, b) =>
          (b.LastModified?.getTime() || 0) - (a.LastModified?.getTime() || 0),
      );
    if (dumps.length === 0) {
      throw new Error(`No .dump backups found in s3://${bucket}/backups/`);
    }
    key = dumps[0].Key;
  }

  const tempPath = join(tmpdir(), `trainloop-restore-${randomUUID()}.dump`);
  console.log(`Downloading s3://${bucket}/${key} → ${tempPath}`);

  const response = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!response.Body) {
    throw new Error(`Empty response body for s3://${bucket}/${key}`);
  }

  await pipeline(response.Body, createWriteStream(tempPath));
  return tempPath;
}

function runRestore({ databaseUrl, inputPath, dockerContainer }) {
  return new Promise((resolvePromise, rejectPromise) => {
    const restoreArgs = ['--clean', '--if-exists', '--no-owner', '--no-acl'];

    let child;
    if (dockerContainer) {
      const parsed = new URL(databaseUrl);
      const user = decodeURIComponent(parsed.username || 'postgres');
      const db = decodeURIComponent(parsed.pathname.replace(/^\//, '') || user);
      const password = decodeURIComponent(parsed.password || '');

      const dockerArgs = [
        'exec',
        '-i',
        ...(password ? ['-e', `PGPASSWORD=${password}`] : []),
        dockerContainer,
        'pg_restore',
        '-U',
        user,
        '-d',
        db,
        ...restoreArgs,
      ];
      child = spawn('docker', dockerArgs, {
        stdio: ['pipe', 'inherit', 'pipe'],
      });
      createReadStream(inputPath).pipe(child.stdin);
    } else {
      child = spawn(
        'pg_restore',
        [...restoreArgs, '--dbname', databaseUrl, inputPath],
        { stdio: ['ignore', 'inherit', 'pipe'] },
      );
    }

    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      rejectPromise(
        new Error(`Failed to execute pg_restore: ${sanitize(err.message)}`),
      );
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolvePromise();
      } else {
        rejectPromise(
          new Error(
            `pg_restore exited with code ${code ?? 'unknown'}: ${sanitize(stderr.trim() || 'no stderr')}`,
          ),
        );
      }
    });
  });
}

async function main() {
  loadEnvFallback();
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help || (!opts.file && !opts.fromS3)) {
    console.log(
      [
        'Usage: pnpm db:restore -- <dump-file | --from-s3 [s3-key]> [options]',
        '',
        'Options:',
        '  -f, --file <path>              Local .dump file to restore',
        '  --from-s3 [key]                Download latest (or specific) dump from S3/R2',
        '  --database-url <url>           Target PostgreSQL URL (default: DATABASE_URL)',
        '  --docker-container <name>      Run pg_restore inside a Docker container',
      ].join('\n'),
    );
    if (!opts.help) process.exit(1);
    return;
  }

  const databaseUrl = opts.databaseUrl || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. Pass --database-url or set DATABASE_URL in apps/backend/.env.',
    );
  }

  if (!opts.dockerContainer && !hasLocalCommand('pg_restore')) {
    throw new Error(
      'Local pg_restore was not found on PATH. Install PostgreSQL client tools or pass --docker-container <container_name>.',
    );
  }

  let inputPath = opts.file ? resolve(repoRoot, opts.file) : null;
  let downloadedTemp = null;

  try {
    if (opts.fromS3) {
      downloadedTemp = await downloadFromS3(opts.s3Key);
      inputPath = downloadedTemp;
    }

    if (!inputPath || !existsSync(inputPath)) {
      throw new Error(`Backup file not found: ${inputPath}`);
    }

    console.log(`Restoring database from ${inputPath}...`);
    await runRestore({
      databaseUrl,
      inputPath,
      dockerContainer: opts.dockerContainer,
    });
    console.log('Database restored successfully.');
  } finally {
    if (downloadedTemp) {
      await unlink(downloadedTemp).catch(() => undefined);
    }
  }
}

main().catch((err) => {
  console.error(`Error: ${sanitize(err instanceof Error ? err.message : err)}`);
  process.exit(1);
});
