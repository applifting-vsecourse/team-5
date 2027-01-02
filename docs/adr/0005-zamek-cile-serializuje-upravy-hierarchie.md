# ADR 0005: Zámek cíle serializuje strukturální úpravy a plánování

## Stav

Navrženo, 2026-12-18. Z nálezu v [Code review #2 — backend (#350)](https://github.com/applifting-vsecourse/team-5/issues/350), issue [#364](https://github.com/applifting-vsecourse/team-5/issues/364). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Cíl (`TrainingGoal`) zastřešuje seřazené tréninky (`GoalTraining`), kroky (`PlanBlock`) a naplánované termíny (`ScheduledTraining`). Souběžné zápisy (dvojklik, dva klienti, nebo souběžná úprava trenéra a dokončení psovodem) mohou pod výchozí izolací `READ COMMITTED` způsobit nekonzistence:

- Dva souběžné požadavky na naplánování téhož tréninku na tentýž den oba neuvidí žádný `PLANNED` řádek a pokusí se vložit duplicitu.
- Přeřazení kroků/tréninků nebo vložení kroku na konkrétní pozici může při souběhu přepsat `position` cizího zápisu.
- Dokončení cíle nebo jeho archivace souběžně s přidáním kroku či naplánováním nového tréninku může zanechat plánovaný trénink pod uzavřeným cílem.

## Rozhodnutí

Strukturální zápisy do hierarchie cíle a plánování termínů se serializují **řádkovým zámkem na `training_goal`** (`SELECT "id" FROM "training_goal" WHERE "id" = $1 FOR UPDATE`) uvnitř databázové transakce:

- Centrální pomocník `lockEditableGoal` (`apps/backend/src/modules/dog/repositories/hierarchy.repository.ts`) zamkne řádek `training_goal` a pustí zápis jen k upravitelnému cíli podle `isGoalEditable` (`domain/hierarchy.ts`, #351): cíl je `ACTIVE` a jeho pes ani disciplína nejsou archivované. Jinak vrátí 409.
- Přes `lockEditableGoal` jdou i zápisy termínů v `ScheduledTrainingRepository`: `createPlannedTraining` (přes `resolveTraining`), `movePlannedTraining` a `restoreSkippedTraining`.
- `completeTraining` zamyká řádek `training_goal` přes JOIN na naplánovaný trénink (`FOR UPDATE OF g`), ale upravitelnost cíle nekontroluje: psovod smí dokončit trénink, který už má naplánovaný.
- `skipPlannedTraining` cíl nezamyká. Mění jen stav jednoho termínu podmíněným `UPDATE … WHERE status = 'PLANNED'`, takže ze dvou souběžných požadavků projde jen jeden a pořadí ani strukturu cíle nemění.
- Triggerová funkce `attach_concrete_training` (triggery `block_training` na `plan_block` a `session_training` na `scheduled_training`, migrace `20261105120000_training_hierarchy`) zamyká tentýž řádek `training_goal` i pro zápisy mimo repozitáře (seed, testy).
- Unikátní částečný index `scheduled_training_planned_training_date_key` na `("trainingId", "date") WHERE "status" = 'PLANNED'` slouží jako druhá pojistka na úrovni schématu.

## Zvažované možnosti

1. **Pesimistický řádkový zámek `SELECT … FOR UPDATE` na `training_goal` (zvoleno).** Jednoduchý, deterministický, nevyžaduje retry smyčky ani změnu aplikační izolace. Granularita jednoho cíle je dostatečně jemná — zápisy na různých cílech nebo psech se navzájem neblokují.
2. **Izolace `SERIALIZABLE` v PostgreSQL (zamítnuto).** Odstranila by ruční `FOR UPDATE`, ale vyžaduje jednotnou retry vrstvu pro chyby `40001` (serialization failure) kolem všech transakcí a riziko falešných kolizí přes predicate locks.
3. **Optimistické zamykání přes sloupec `version` (odloženo).** Vyžaduje předávání verze přes API a frontend a řešení konfliktů v UI (409 + reload). Pro aktuální provoz (1 psovod + 1 trenér) zbytečná složitost.

## Důsledky

- **Každý nový zápis**, který mění strukturu cíle, pořadí kroků/tréninků nebo termíny `ScheduledTraining`, musí běžet v transakci přes `lockEditableGoal` (nebo zamknout `training_goal` stejným způsobem).
- **Pořadí zamykání:** zamyká se vždy od kořene (`training_goal` → potom podřízené řádky), čímž se předchází deadlockům mezi souběžnými operacemi nad stejným cílem.
- Transakce držící zámek nesmí volat pomalé externí služby (e-maily, HTTP), aby nezdržovaly další požadavky nad stejným cílem.
