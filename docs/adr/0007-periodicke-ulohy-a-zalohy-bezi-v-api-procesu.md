# ADR 0007: Periodické úlohy a zálohy DB běží v API procesu (vztah k ADR 0003)

## Stav

Navrženo, 2026-12-18. Z nálezu a „Questions for Tuesday“ v [Code review #2 — backend (#350)](https://github.com/applifting-vsecourse/team-5/issues/350), issue [#364](https://github.com/applifting-vsecourse/team-5/issues/364). Navazuje na [ADR 0003](0003-fotky-psu-se-ukladaji-v-postgresql.md) a [ADR 0004](0004-emailovy-digest-bezi-v-jedne-instanci-s-backoffem.md). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Backend dnes spouští čtyři periodické úlohy uvnitř jediného NestJS procesu přes `setInterval` (každá s příznakem proti překrytí běhů; časovač má `.unref()`, takže sám nedrží proces naživu, a `onModuleDestroy` ho při vypnutí zruší):

1. **E-mailový digest** (`TrainingNotificationService`, každá 1 min — viz ADR 0004).
2. **Ranní připomínky tréninků** (`TrainingReminderService`, každá 1 min; řádky si atomicky nárokuje podmíněným `UPDATE` a zastaví po 3 pokusech za den).
3. **Úklid error logů** (`MonitoringService`, periodická retence 14 dní; cooldown alertů je uložený v DB).
4. **Denní zálohy databáze do S3/R2** (`DatabaseBackupService`, `pg_dump` do `/tmp` + upload do S3/R2 + retence 14 dní, #90).

V Code review #2 zazněly dvě zásadní otázky:

- Proč jsme pro zálohy DB zapojili S3/R2 bucket, zatímco o den později ADR 0003 odmítlo S3/R2 pro fotky psů?
- Kdy dává smysl přesunout periodické úlohy mimo API proces?

## Rozhodnutí

Všechny čtyři periodické úlohy **zůstávají pro MVP a pilot uvnitř jedné instance API procesu** a zálohy databáze zůstávají na **S3/R2**, zatímco **fotky psů zůstávají v PostgreSQL (ADR 0003)**:

- **Zálohy DB vs. fotky psů řeší odlišný problém:**
  - Záloha databáze _musí_ opustit databázový server (záloha uložená v téže DB nechrání před ztrátou DB). Navíc je záloha volitelná infrastrukturní funkce: bez `BACKUP_S3_*` se lokálně i v CI čistě vypne, takže vývoj ani testy nepotřebují MinIO ani klíče.
  - Fotky psů jsou naopak součástí každodenního běhu aplikace (lokálně, v CI i na stagingu), musí být pod přístupovou kontrolou (`GET /api/dogs/:id/photo`), transakčně smazatelné se psem/účtem a mají velikost ~20–60 kB. I dnes s existujícím S3/R2 bucketem pro zálohy tedy ADR 0003 stále platí: sdílet zálohovací bucket s aplikačním provozem by míchalo oprávnění (zálohy potřebují izolované klíče a retenci), přidalo závislost lokálního vývoje na S3/MinIO a rozbilo transakční mazání.
- **In-process `setInterval` v jedné instanci:** všechny úlohy jsou krátké, nízkofrekvenční (jednotky uživatelů/klientů v pilotu), mají guard proti překrytí a při nasazení v Coolify běží právě jedna instance backendu.

## Zvažované možnosti

1. **In-process `setInterval` v jedné instanci API + oddělený S3/R2 bucket pouze pro zálohy (zvoleno).** Nulová provozní režie navíc (žádný Redis, žádný druhý kontejner/cron orchestrátor), bezpečné vypnutí v testech (notifikační, připomínkový a monitoring job kontrolují `NODE_ENV === 'test'`, backup job se vypíná při nenastavených `BACKUP_S3_*`) a jednotná správa konfigurace přes `Config`.
2. **Samostatný worker proces nebo systémový cron (odloženo po pilotu).** Oddělil by zátěž (`pg_dump`, e-maily) od HTTP vlákna a umožnil více instancí API, ale vyžaduje druhý nasazovaný kontejner / službu v Coolify a sdílenou koordinaci (např. PostgreSQL advisory lock nebo BullMQ + Redis).
3. **Ukládat fotky psů do téhož S3/R2 bucketu jako zálohy (zamítnuto).** Znamenalo by buď míchání produkčních dat se zálohami pod stejným přístupem, nebo druhý bucket + lokální emulaci + řešení osiřelých souborů a presigned URL.

## Důsledky

- **Kdy přesunout joby mimo API proces (spouštěče změny):**
  1. Potřeba spustit **2 a více paralelních instancí API** (horizontální škálování / zero-downtime rolling deploy s překryvem instancí) — pak přejít na samostatný worker nebo DB zámek (`FOR UPDATE SKIP LOCKED` / advisory lock).
  2. **Růst databáze nad ~100–200 MB**, kdy `pg_dump` v API kontejneru začne citelně brát CPU/paměť nebo místo v `/tmp` — pak přesunout `scripts/db-backup.mjs` do samostatného Coolify cron jobu.
  3. Potřeba **přísných záruk doručení** (přes restart kontejneru) — pak zavést perzistentní frontu úloh (BullMQ / pg-boss).
- **Kdy přehodnotit ADR 0003 pro média:** při zavedení více fotek na psa nebo přímého nahrávání videí (zřídit samostatný mediální bucket oddělený od záloh).
