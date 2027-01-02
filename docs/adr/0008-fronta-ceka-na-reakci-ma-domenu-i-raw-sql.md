# ADR 0008: Pravidlo „čeká na reakci“ má doménovou funkci i agregované raw SQL

## Stav

Navrženo, 2026-12-18. Z „Questions for Tuesday“ v [Code review #2 — backend (#350)](https://github.com/applifting-vsecourse/team-5/issues/350), issue [#364](https://github.com/applifting-vsecourse/team-5/issues/364). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Fronta „Čeká na reakci“ (#83) určuje, které záznamy tréninků obsahují nezodpovězený text od psovoda (poznámku nebo zprávu ve vlákně) novější než poslední reakce trenéra (odpověď nebo označení _Vyřízeno_) a novější než začátek sdílení psa.

Toto pravidlo se vyhodnocuje na dvou místech s odlišným datovým objemem:

1. **Detail jednoho záznamu tréninku** (`ConversationService.detail` → `awaitingReactionSince` v `apps/backend/src/modules/dog/domain/awaiting-reaction.ts`) — pracuje nad jedním již načteným záznamem `WorkoutLog` a jeho zprávami v paměti.
2. **Přehled trenéra napříč všemi klienty a psy** (`TrainerOverviewRepository.inputs` v `apps/backend/src/modules/dog/repositories/trainer-overview.repository.ts`) — potřebuje najít všechny čekající záznamy napříč celou historií bez načítání kompletní historie všech `WorkoutLog` a `TrainingMessage` řádků do Node.js (nález výkonu z #289 / #296).

## Rozhodnutí

Ponecháváme **obě implementace** — čistou doménovou funkci `awaitingReactionSince` pro práci nad načteným záznamem a parametrizovaný raw SQL dotaz (`Prisma.sql`) v `TrainerOverviewRepository` pro celkový přehled trenéra — za podmínky, že jejich shodu hlídají automatické testy:

- **Kdy výkon ospravedlňuje druhou kopii pravidla:** pouze tehdy, když by vyhodnocení v aplikaci vyžadovalo neomezené načítání historických řádků napříč všemi psy a klienty (O(celá historie) přenesená po síti do paměti procesu), zatímco SQL agregace vrátí jen několik desítek čekajících ID.
- **Jak bráníme rozjetí obou kopií:**
  - `trainer-overview.repository.spec.ts` přehrává celou řadu migrací v reálném PostgreSQL enginu (**PGlite**) a ověřuje SQL dotaz na scénářích starý nezodpovězený záznam, znovuotevřený po _Vyřízeno_, zodpovězený trenérem, vyřízený, prázdná poznámka / whitespace, záznam před začátkem sdílení, budoucí datum, nesdílený pes a záznam jiného autora.
  - `awaiting-reaction.spec.ts` ověřuje doménovou funkci. Se SQL testem se překrývá ve scénářích nezodpovězená poznámka nebo zpráva, odpověď trenéra, _Vyřízeno_ a nová zpráva po něm a aktivita před začátkem sdílení. Navíc má odpověď **jiného** trenéra (čekání neukončí); SQL test ji nemá. Prázdnou poznámku, budoucí datum, nesdíleného psa a jiného autora má naopak jen SQL test.
  - Sady tedy **nejsou** totožné; rozdíly výše jsou známá mezera, kterou uzavře sdílená testovací matice (viz Důsledky).
  - Komentář u SQL dotazu v `trainer-overview.repository.ts` explicitně odkazuje na `awaitingReactionSince` jako kanonickou specifikaci pravidla.

## Zvažované možnosti

1. **Doménová funkce + raw SQL v přehledu trenéra kryté PGlite regresními testy (zvoleno).** Přehled trenéra čte metriky jen z posledních 8 týdnů a frontu řeší jedním omezeným SQL dotazem bez načítání celé historie zpráv.
2. **Jediná implementace v TypeScriptu (zamítnuto v #296).** Musela by pro přehled trenéra načítat všechny `workout_log` a `training_message` všech sdílených psů bez časového limitu, což se s rostoucí historií lineárně zpomaluje a může shodit paměť procesu.
3. **Materializovaný sloupec / stavový automat `awaitingReactionSince` na tabulce per `(workoutLogId, trainerId)` (odloženo).** Odstranil by raw SQL dotaz, ale vyžadoval by novou tabulku udržovanou při každé změně sdílení, poznámky, zprávy i _Vyřízeno_. Zvážit až pokud by počet záznamů na trenéra rostl do desítek tisíc.

## Důsledky

- **Každá produktová změna definice „čeká na reakci“** musí upravit jak `awaitingReactionSince`, tak SQL v `TrainerOverviewRepository`, a doplnit stejný testovací scénář do `awaiting-reaction.spec.ts` i `trainer-overview.repository.spec.ts`.
- Při příštím větším zásahu do logiky fronty (např. přidání dalšího stavu reakce) zvážit sdílenou testovací matici (jeden seznam případů pouštěný proti oběma implementacím) nebo přechod na možnost 3.
