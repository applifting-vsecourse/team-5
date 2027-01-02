import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS_DIR = join(__dirname, '../../../prisma/migrations');

// An in-memory PostgreSQL with every Prisma migration applied in order, for
// specs that need the real schema (constraints, indexes, raw SQL) without Docker.
export async function createMigratedPglite(): Promise<PGlite> {
  const db = new PGlite();
  const migrations = (await readdir(MIGRATIONS_DIR))
    .filter((name) => /^\d/.test(name))
    .sort();
  for (const name of migrations) {
    await db.exec(
      await readFile(join(MIGRATIONS_DIR, name, 'migration.sql'), 'utf8'),
    );
  }
  return db;
}
