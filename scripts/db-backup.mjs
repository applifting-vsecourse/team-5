#!/usr/bin/env node
/**
 * Create a PostgreSQL custom-format compressed backup (pg_dump --format=custom --compress=9).
 *
 * Usage:
 *   pnpm db:backup
 *   pnpm db:backup -- --output backups/my-backup.dump
 *   pnpm db:backup -- --docker-container backend-db-1
 *   pnpm db:backup -- --upload
 *
 * Reads DATABASE_URL (and optional BACKUP_S3_* vars) from the environment or apps/backend/.env.
 */
import { spawn, spawnSync } from 'node:child_process';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  readFileSync,
} from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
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

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`,
  ].join('-');
}

function parseArgs(argv) {
  const opts = {
    output: null,
    databaseUrl: null,
    dockerContainer: null,
    upload: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-o' || arg === '--output') opts.output = argv[++i];
    else if (arg === '--database-url') opts.databaseUrl = argv[++i];
    else if (arg === '--docker-container') opts.dockerContainer = argv[++i];
    else if (arg === '--upload') opts.upload = true;
    else if (!arg.startsWith('-') && !opts.output) opts.output = arg;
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

function runDumpToFile({ databaseUrl, outputPath, dockerContainer }) {
  return new Promise((resolvePromise, rejectPromise) => {
    let child;
    const dumpArgs = [
      '--format=custom',
      '--compress=9',
      '--no-owner',
      '--no-acl',
    ];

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
        'pg_dump',
        '-U',
        user,
        '-d',
        db,
        ...dumpArgs,
      ];
      child = spawn('docker', dockerArgs, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } else {
      child = spawn('pg_dump', [...dumpArgs, databaseUrl], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    }

    const outStream = createWriteStream(outputPath);
    child.stdout.pipe(outStream);

    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      rejectPromise(
        new Error(`Failed to execute pg_dump: ${sanitize(err.message)}`),
      );
    });

    outStream.on('error', (err) => {
      rejectPromise(new Error(`Failed to write backup file: ${err.message}`));
    });

    let exited = false;
    let exitCode = 0;
    let streamClosed = false;

    const maybeFinish = () => {
      if (!exited || !streamClosed) return;
      if (exitCode === 0) {
        resolvePromise();
      } else {
        rejectPromise(
          new Error(
            `pg_dump exited with code ${exitCode}: ${sanitize(stderr.trim() || 'no stderr')}`,
          ),
        );
      }
    };

    child.on('close', (code) => {
      exited = true;
      exitCode = code ?? 1;
      maybeFinish();
    });

    outStream.on('close', () => {
      streamClosed = true;
      maybeFinish();
    });
  });
}

async function uploadToS3(outputPath, key) {
  const endpoint = process.env.BACKUP_S3_ENDPOINT?.trim();
  const bucket = process.env.BACKUP_S3_BUCKET?.trim();
  const region = process.env.BACKUP_S3_REGION?.trim() || 'auto';
  const accessKeyId = process.env.BACKUP_S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.BACKUP_S3_SECRET_ACCESS_KEY?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY_ID, or BACKUP_S3_SECRET_ACCESS_KEY for --upload.',
    );
  }

  const backendRequire = createRequire(
    resolve(repoRoot, 'apps/backend/package.json'),
  );
  const { PutObjectCommand, S3Client } = backendRequire('@aws-sdk/client-s3');

  const client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });

  const info = await stat(outputPath);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: createReadStream(outputPath),
      ContentLength: info.size,
      ContentType: 'application/octet-stream',
    }),
  );

  console.log(`Uploaded backup to s3://${bucket}/${key} (${info.size} bytes)`);
}

async function main() {
  loadEnvFallback();
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    console.log(
      [
        'Usage: pnpm db:backup [-- [options]]',
        '',
        'Options:',
        '  -o, --output <path>            Output .dump file path (default: backups/trainloop-<UTC>.dump)',
        '  --database-url <url>           PostgreSQL connection URL (default: DATABASE_URL)',
        '  --docker-container <name>      Run pg_dump inside a Docker container instead of local pg_dump',
        '  --upload                       Also upload the dump to configured S3/R2 bucket',
      ].join('\n'),
    );
    return;
  }

  const databaseUrl = opts.databaseUrl || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. Pass --database-url or set DATABASE_URL in apps/backend/.env.',
    );
  }

  if (!opts.dockerContainer && !hasLocalCommand('pg_dump')) {
    throw new Error(
      'Local pg_dump was not found on PATH. Install PostgreSQL client tools or pass --docker-container <container_name>.',
    );
  }

  const filename = `trainloop-${formatTimestamp()}.dump`;
  const outputPath = resolve(repoRoot, opts.output || `backups/${filename}`);
  await mkdir(dirname(outputPath), { recursive: true });

  console.log(`Creating database backup → ${outputPath}`);
  await runDumpToFile({
    databaseUrl,
    outputPath,
    dockerContainer: opts.dockerContainer,
  });

  const info = await stat(outputPath);
  console.log(`Backup created successfully (${info.size} bytes).`);

  if (opts.upload) {
    await uploadToS3(outputPath, `backups/${filename}`);
  }
}

main().catch((err) => {
  console.error(`Error: ${sanitize(err instanceof Error ? err.message : err)}`);
  process.exit(1);
});
