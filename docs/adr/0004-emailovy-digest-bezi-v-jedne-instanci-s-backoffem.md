# ADR 0004: E-mailový digest job běží v jedné instanci s backoffem a limitem pokusů

## Stav

Navrženo, 2026-12-14. Z nálezu v [Code review #1 — backend (#289)](https://github.com/applifting-vsecourse/team-5/issues/289), issue [#297](https://github.com/applifting-vsecourse/team-5/issues/297). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

`TrainingNotificationService` sdružuje e-mailové notifikace k záznamům tréninku (#97) do hodinového digestu. Zpracování spouští `setInterval` každou minutu uvnitř NestJS procesu (`flushDueDigests`) a souběh hlídá příznak `isFlushing` v paměti procesu.

- Při výpadku odesílání (SMTP / Resend) zůstával `nextDigestAt` v minulosti, takže job zkoušel neúspěšný digest každou minutu donekonečna a zahlcoval logy i e-mailovou službu.
- Stráž `isFlushing` chrání pouze jediný Node.js proces — při více paralelních instancích API by více instancí mohlo načíst a odeslat stejný digest duplicitně.
- Backend dnes běží jako jedna instance v kontejneru (lokálně i na stagingu v Coolify). Zavedení distribuované fronty (BullMQ / Redis) je pro aktuální rozsah a provoz nepřiměřeně složité.

## Rozhodnutí

E-mailový digest job zůstává **in-process `setInterval` v jedné instanci API** (stejně jako denní připomínky v `TrainingReminderService`) a doplňuje se o **stupňovaný backoff a horní limit pokusů**:

- **Jedna instance API:** Aplikace počítá s jednou běžící instancí backendu. Paralelní horizontální škálování bez předchozí úpravy koordinace jobů není podporováno.
- **Stupňovaný backoff při selhání:** Pokud odeslání digestu selže, posune se `nextDigestAt` v tabulce `TrainingEmailNotification` dopředu podle stupňovaného backoffu: **5 min → 15 min → 60 min** (`DIGEST_RETRY_BACKOFF_MS`).
- **Limit pokusů:** Počet po sobě jdoucích selhání pro dané `notificationId` se drží v paměti procesu. Po dosažení limitu (**4 selhání celkem** — počáteční pokus + 3 opakování, `DIGEST_MAX_FAILURES`) se chyba zaloguje, čekající události daného běhu se odstraní (`clearEvents`, čímž se při prázdné frontě nastaví `nextDigestAt = null`) a nekonečné opakování se zastaví.
- **Reset stavu:** Úspěšné odeslání (`markDigestSent`), odhlášení notifikací nebo ztráta přístupu ke sdílenému psu (`clearEvents`) vynuluje počítadlo selhání pro danou notifikaci. Nové události po zahození založí běžný nový cyklus.

## Zvažované možnosti

1. **In-process job v jedné instanci se stupňovaným backoffem a limitem pokusů (zvoleno).** Nevyžaduje žádnou novou infrastrukturu ani databázovou migraci. Okamžitě řeší nekonečné minutové opakování při výpadku e-mailu a explicitně zachycuje předpoklad jedné instance.
2. **Distribuovaná fronta úloh (BullMQ + Redis) (zamítnuto pro tuto fázi).** Řeší více instancí i perzistentní retry frontu, ale vyžaduje provoz Redisu v Coolify, lokálním Dockeru i CI. Při jedné instanci a nízkém objemu zpráv je to zbytečná provozní režie.
3. **Databázový zámek (`SELECT … FOR UPDATE SKIP LOCKED`) a sloupce pro počet pokusů v PostgreSQL (odloženo).** Umožnilo by více instancí i perzistenci počtu pokusů přes restart bez Redisu, ale pro současný jednoinstanční provoz zbytečně komplikuje schéma i repository.

## Důsledky

- **Backend nesmí být nasazen ve více paralelních instancích**, dokud se koordinace periodických jobů nepřevede na databázový zámek nebo frontu úloh.
- **Restart procesu vynuluje počítadlo selhání v paměti**, takže dlouhodobě selhávající digest dostane po restartu ještě jednu sérii pokusů s backoffem. Samotný posunutý `nextDigestAt` v databázi restart přežije, takže ani po restartu nedochází k minutovému spamování.
- **Při výpadku e-mailové služby delším než ~80 minut** se nedoručené digest události po zalogování zahodí. Vlastní zprávy a záznamy tréninků zůstávají normálně dostupné v aplikaci.
- Až bude potřeba horizontálně škálovat backend na více instancí, nahradí toto rozhodnutí nové ADR (možnost 2 nebo 3).
