import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS_DIR = join(__dirname, '../../../../prisma/migrations');

describe('GoalTemplate & TrainerNote PostgreSQL schema and FK constraints (#363)', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    for (const name of (await readdir(MIGRATIONS_DIR))
      .filter((entry) => /^\d/.test(entry))
      .sort()) {
      await db.exec(
        await readFile(join(MIGRATIONS_DIR, name, 'migration.sql'), 'utf8'),
      );
    }

    await db.exec(`
      INSERT INTO "user" (id, name, email, "emailVerified", role, "createdAt", "updatedAt")
      VALUES
        ('owner-1', 'Jan', 'owner1@test.cz', true, 'user', now(), now()),
        ('trainer-1', 'Marek', 'trainer1@test.cz', true, 'trainer', now(), now()),
        ('trainer-2', 'Lucie', 'trainer2@test.cz', true, 'trainer', now(), now());

      INSERT INTO "discipline" (id, name) VALUES
        ('disc-obedience', 'Poslušnost'),
        ('disc-nosework', 'Nosework');

      INSERT INTO "dog" (id, name, color, "ownerId", "isArchived", disciplines) VALUES
        ('dog-1', 'Rex', 1, 'owner-1', false, ARRAY['Poslušnost']),
        ('dog-2', 'Alík', 2, 'owner-1', false, ARRAY['Nosework']),
        ('dog-archived', 'Baryk', 3, 'owner-1', true, ARRAY['Poslušnost']);

      INSERT INTO "client_connection" (id, "trainerId", "clientId") VALUES
        ('conn-1', 'trainer-1', 'owner-1'),
        ('conn-2', 'trainer-2', 'owner-1');

      INSERT INTO "dog_share" (id, "dogId", "trainerId") VALUES
        ('share-1', 'dog-1', 'trainer-1'),
        ('share-archived', 'dog-archived', 'trainer-1');
    `);
  }, 30_000);

  beforeEach(async () => {
    await db.exec('BEGIN');
  });

  afterEach(async () => {
    await db.exec('ROLLBACK');
  });

  afterAll(async () => {
    await db?.close();
  });

  describe('GoalTemplate schema constraints', () => {
    it('enforces ON DELETE RESTRICT on discipline, keeps copied goals independent on template delete, and cascades trainer delete', async () => {
      const snapshot = JSON.stringify({
        version: 1,
        principle: 'Odměňuj u nohy',
        criterion: 'Přiběhne do 3 s',
        trainings: [
          {
            id: 't1',
            title: 'Lekce 1',
            isArchived: false,
            steps: [
              {
                id: 's1',
                title: 'Krok 1',
                durationMinutes: 5,
                instruction: 'Krátká vzdálenost',
                criterion: 'Okamžitá reakce',
                subSteps: [],
              },
            ],
          },
        ],
      });

      await db.query(
        `INSERT INTO "goal_template" (id, "trainerId", "disciplineId", title, content)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        ['tpl-1', 'trainer-1', 'disc-obedience', 'Přivolání', snapshot],
      );
      await db.query(
        `INSERT INTO "goal_template" (id, "trainerId", "disciplineId", title, content)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        ['tpl-2', 'trainer-2', 'disc-nosework', 'Hledání skořice', snapshot],
      );

      // Deleting a discipline referenced by a template fails with PostgreSQL FK violation 23503 (onDelete: Restrict)
      await db.exec('SAVEPOINT before_restrict_check');
      await expect(
        db.query(`DELETE FROM "discipline" WHERE id = 'disc-obedience'`),
      ).rejects.toMatchObject({ code: '23503' });
      await db.exec('ROLLBACK TO SAVEPOINT before_restrict_check');

      // A copied goal on a client's dog survives template deletion and trainer deletion
      await db.query(
        `INSERT INTO "training_goal" (id, "dogId", "createdById", title, discipline)
         VALUES ('copied-goal-1', 'dog-1', 'trainer-2', 'Hledání skořice', 'Nosework')`,
      );
      await db.query(`DELETE FROM "goal_template" WHERE id = 'tpl-2'`);
      const afterTemplateDelete = await db.query<{ id: string }>(
        `SELECT id FROM "training_goal" WHERE id = 'copied-goal-1'`,
      );
      expect(afterTemplateDelete.rows).toEqual([{ id: 'copied-goal-1' }]);

      // Re-insert trainer-2 template and verify user delete cascades template while setting goal.createdById = NULL
      await db.query(
        `INSERT INTO "goal_template" (id, "trainerId", "disciplineId", title, content)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        ['tpl-2b', 'trainer-2', 'disc-nosework', 'Hledání skořice 2', snapshot],
      );
      await db.query(`DELETE FROM "user" WHERE id = 'trainer-2'`);

      const remainingTemplates = await db.query<{ id: string }>(
        `SELECT id FROM "goal_template" WHERE "trainerId" = 'trainer-2'`,
      );
      expect(remainingTemplates.rows).toEqual([]);

      const copiedGoal = await db.query<{
        id: string;
        createdById: string | null;
      }>(
        `SELECT id, "createdById" FROM "training_goal" WHERE id = 'copied-goal-1'`,
      );
      expect(copiedGoal.rows).toEqual([
        { id: 'copied-goal-1', createdById: null },
      ]);
    });
  });

  describe('TrainerNote schema constraints and cascades', () => {
    it('cascades dog-scoped notes on dog delete while preserving general notes, and cascades all notes on trainer delete', async () => {
      await db.exec(`
        INSERT INTO "trainer_note" (id, "trainerId", "clientId", "dogId", date, title, text, "isPinned")
        VALUES
          ('note-general', 'trainer-1', 'owner-1', NULL, '2026-12-01', 'Obecná', 'Domluva na lekci', false),
          ('note-pinned', 'trainer-1', 'owner-1', 'dog-1', '2026-11-20', 'Připnutá', 'Citlivý na hluk', true),
          ('note-archived-dog', 'trainer-1', 'owner-1', 'dog-archived', '2026-12-02', 'Archivovaný pes', 'Skrytý v aktivním seznamu', false),
          ('note-other-trainer', 'trainer-2', 'owner-1', NULL, '2026-12-03', 'Jiný trenér', 'Soukromé pro trainer-2', false);
      `);

      // Deleting dog-1 cascades dog-scoped note (onDelete: Cascade) while keeping general & other notes
      await db.query(`DELETE FROM "dog" WHERE id = 'dog-1'`);
      const afterDogDelete = await db.query<{
        id: string;
        trainerId: string;
        dogId: string | null;
      }>(`SELECT id, "trainerId", "dogId" FROM "trainer_note" ORDER BY id ASC`);
      expect(afterDogDelete.rows).toEqual([
        {
          id: 'note-archived-dog',
          trainerId: 'trainer-1',
          dogId: 'dog-archived',
        },
        { id: 'note-general', trainerId: 'trainer-1', dogId: null },
        { id: 'note-other-trainer', trainerId: 'trainer-2', dogId: null },
      ]);

      // Deleting trainer-1 cascades only trainer-1's notes and leaves trainer-2's notes untouched
      await db.query(`DELETE FROM "user" WHERE id = 'trainer-1'`);
      const afterTrainerDelete = await db.query<{
        id: string;
        trainerId: string;
      }>(`SELECT id, "trainerId" FROM "trainer_note" ORDER BY id ASC`);
      expect(afterTrainerDelete.rows).toEqual([
        { id: 'note-other-trainer', trainerId: 'trainer-2' },
      ]);
    });
  });
});
