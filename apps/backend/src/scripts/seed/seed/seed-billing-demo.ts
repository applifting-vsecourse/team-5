import { PrismaService } from '@/core/prisma/prisma.service';
import { APP_TIME_ZONE } from '@/modules/dog/domain/calendar-date';

export const MAREK_TRAINER_PROFILE = {
  disciplines: ['Poslušnost', 'Agility', 'Přivolání'],
  bio: 'Certifikovaný trenér psích sportů s 9 lety praxe. Zaměřuji se na spolehlivé přivolání, pozitivní poslušnost a přípravu na závody v agility.',
  contact: '+420 602 481 920 · cvičák Praha 4 – Krč · trener@trainloop.cz',
};

/** Calendar month ("YYYY-MM") in the app time zone (Europe/Prague). */
export function monthInAppZone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).format(now);
}

/** Calendar month immediately preceding `month` ("2027-01" → "2026-12"). */
export function previousMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthNumber === 1
    ? `${year - 1}-12`
    : `${year}-${String(monthNumber - 1).padStart(2, '0')}`;
}

type RawSqlPrisma = Pick<PrismaService, '$queryRaw' | '$executeRaw'>;

async function tableExists(
  prisma: RawSqlPrisma,
  tableName: string,
): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ exists: boolean }[]>`
    SELECT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_tables
      WHERE schemaname = current_schema()
        AND tablename = ${tableName}
    ) AS "exists"
  `;
  return rows[0]?.exists === true;
}

export type BillingDemoSeedInput = {
  trainerId: string;
  previousMonthClientIds: string[];
  currentMonthClientIds: string[];
};

/**
 * Resiliently seeds Marek's trainer profile (#92 / #383) and monthly trainer
 * client activity (#392 / #395) whenever those tables exist in the database.
 * Uses parameterized Prisma raw SQL and `ON CONFLICT DO NOTHING` so it stays
 * safe both before those migrations land and across repeated deploys.
 */
export async function seedBillingDemo(
  prisma: RawSqlPrisma,
  {
    trainerId,
    previousMonthClientIds,
    currentMonthClientIds,
  }: BillingDemoSeedInput,
  now: Date = new Date(),
): Promise<void> {
  if (await tableExists(prisma, 'trainer_profile')) {
    await prisma.$executeRaw`
      INSERT INTO "trainer_profile" ("userId", "disciplines", "bio", "contact", "updatedAt")
      VALUES (
        ${trainerId},
        ${MAREK_TRAINER_PROFILE.disciplines}::text[],
        ${MAREK_TRAINER_PROFILE.bio},
        ${MAREK_TRAINER_PROFILE.contact},
        ${now}
      )
      ON CONFLICT ("userId") DO NOTHING
    `;
  }

  if (await tableExists(prisma, 'trainer_client_activity')) {
    const currentMonth = monthInAppZone(now);
    const prevMonth = previousMonth(currentMonth);
    const prevMonthDate = new Date(`${prevMonth}-15T10:00:00.000Z`);

    for (const clientId of previousMonthClientIds) {
      await prisma.$executeRaw`
        INSERT INTO "trainer_client_activity" ("trainerId", "clientId", "month", "createdAt")
        VALUES (${trainerId}, ${clientId}, ${prevMonth}, ${prevMonthDate})
        ON CONFLICT ("trainerId", "month", "clientId") DO NOTHING
      `;
    }

    for (const clientId of currentMonthClientIds) {
      await prisma.$executeRaw`
        INSERT INTO "trainer_client_activity" ("trainerId", "clientId", "month", "createdAt")
        VALUES (${trainerId}, ${clientId}, ${currentMonth}, ${now})
        ON CONFLICT ("trainerId", "month", "clientId") DO NOTHING
      `;
    }
  }
}
