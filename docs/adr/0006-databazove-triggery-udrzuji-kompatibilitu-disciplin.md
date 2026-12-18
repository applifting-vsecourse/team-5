# ADR 0006: Databázové triggery udržují kompatibilitu disciplín a hierarchie

## Stav

Navrženo, 2026-12-18. Z nálezu v [Code review #2 — backend (#350)](https://github.com/applifting-vsecourse/team-5/issues/350), issue [#364](https://github.com/applifting-vsecourse/team-5/issues/364). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Při přechodu na novou hierarchii `pes → disciplína → cíl → trénink → krok` (#160, migrace `20261105120000_training_hierarchy`) přibyly tabulky `Discipline`, `DogDiscipline` a `GoalTraining`. Zároveň ale část stávajícího API, seed skriptů a formulářů dál pracovala se starým sloupcem `Dog.disciplines String[]`, textovým polem `TrainingGoal.discipline` a zápisy bez explicitního `trainingId`.

Bez synchronizace v databázi by přímé zápisy přes Prisma (např. seed, starší endpointy, testy) mohly rozjet `Dog.disciplines` oproti `DogDiscipline` nebo vytvořit `PlanBlock` / `ScheduledTraining` bez platné vazby na `GoalTraining`.

## Rozhodnutí

Kompatibilitu a integritu mezi projekcí a relačními tabulkami udržuje sada 5 PostgreSQL triggerů zavedených v migraci `20261105120000_training_hierarchy`:

1. **`normalize_dog_disciplines`** (`BEFORE INSERT/UPDATE OF disciplines ON dog`): ořízne mezery, odstraní prázdné hodnoty a deduplikuje pole `Dog.disciplines`.
2. **`dog_disciplines`** (`AFTER INSERT/UPDATE OF disciplines ON dog`): vytvoří chybějící záznamy v `discipline`, aktivuje přiřazení v `dog_discipline` pro aktuální názvy a archivuje odstraněné.
3. **`goal_discipline`** (`BEFORE INSERT/UPDATE OF discipline, disciplineId, dogId ON training_goal`): zajistí, že každý cíl má platné `disciplineId` i textový název `discipline` (prázdný spadne na „Obecné“), obnoví případné archivované `dog_discipline` a atomicky doplní název do `dog.disciplines`.
4. **`block_training`** (`BEFORE INSERT/UPDATE OF goalId, trainingId ON plan_block`) a **`session_training`** (`BEFORE INSERT/UPDATE OF goalId, trainingId, dogId ON scheduled_training`), oba volají funkci `attach_concrete_training`: zamknou řádek `training_goal` (viz ADR 0005); u zápisu bez `trainingId` doplní jediný trénink cíle, při více trénincích vyhodí chybu a když cíl žádný trénink nemá, založí ho s názvem cíle; nakonec ověří, že `trainingId` patří k danému `goalId` (u `scheduled_training` i k `dogId`).

## Zvažované možnosti

1. **PostgreSQL triggery přímo v migraci (zvoleno).** Invarianty platí pro každý zápis do databáze — z API, ze seedu i z testů — a migrace #160 proběhla bez přerušení stávajících klientů.
2. **Synchronizace pouze v aplikačních repozitářích (zamítnuto pro fázi přechodu).** Vyžadovalo by okamžitě přepsat všechny seedy, testy a legacy endpointy v jednom obřím PR a stačil by jeden opomenutý `prisma.dog.update`, aby se `Dog.disciplines` a `DogDiscipline` rozešly.
3. **Okamžité odstranění `Dog.disciplines` a `TrainingGoal.discipline` (odloženo).** Zjednodušilo by schéma, ale rozbilo by existující API kontrakty v době, kdy na nich stály formuláře a testy.

## Důsledky

- **Skrytá logika v databázi:** změny v `dog`, `training_goal`, `plan_block` nebo `scheduled_training` spouštějí SQL triggery, které nejsou vidět v `schema.prisma`. Vývojáři o nich musí vědět před úpravou těchto tabulek.
- **Testování musí běžet nad reálným PostgreSQL / PGlite** (viz `training-hierarchy.migration.mjs` a `dog-access.postgres.test.mjs`), protože unit testy s mockovanou Prismou triggery nespustí.
- Jakmile budou všechny klienty i seedy pracovat výhradně s `DogDiscipline` a explicitním `trainingId`, lze staré projekční sloupce a triggery bezpečně odstranit v samostatné budoucí migraci (nové ADR nahradí toto).
