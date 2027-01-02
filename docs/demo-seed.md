# Demo seedy a příprava na prezentaci

Repozitář obsahuje dva seedy:

1. **Základní seed (`pnpm backend seed`)** — spouští se automaticky v `pnpm dev` i při nasazení. Slouží pro **12minutovou závěrečnou živou prezentaci**: primárně pro kompletní spolupráci trenéra s psovodem (pozvánka `K7M2PQ`, 6 klientů / 7 sdílených psů, plány s podkroky, vzory cílů, mobilní průchod tréninkem, soukromý deník, vlákna zpětné vazby s frontou _Čeká na reakci_) a navazující přírůstek Sprintu 6 (profil trenéra, tarif `147 Kč` / `98 Kč` a simulovaná platba).
2. **Velký demo seed (`pnpm backend seed:demo`)** — spouští se výslovně pro vizuální kontrolu okrajových stavů a stránkování (25 psů, 15 účtů, 8 týdnů historie).

---

## 12minutová závěrečná prezentace (`pnpm backend seed`)

Základní seed je plně idempotentní: opakované spuštění nezaloží duplicity ani nepřepíše ruční úpravy uživatelů. Po sloučení migrací profilu trenéra (`#383`) a tarifu (`#395`) navíc automaticky a bezpečně doplní profil trenéra Marka (`trainer_profile`) a jeho měsíční aktivitu (`trainer_client_activity`).

### Průchod živého dema (~6:15 — hlavní flows TrainLoop)

Jádrem dema je každodenní smyčka spolupráce **trenér ↔ psovod**; monetizace ze Sprintu 6 navazuje až jako závěrečný přírůstek:

1. **Krok 1 — Propojení trenéra s psovodem přes pozvánku `K7M2PQ`:** Na pozvánkové stránce se zobrazí veřejný profil trenéra Marka (disciplíny `Poslušnost`, `Agility`, `Přivolání` a bio — **bez kontaktu** před přijetím). Připravený nesdílený psovod `eva.novotna@email.cz` ukáže hladké přijetí pozvánky a propojení.
2. **Krok 2 — Trenér Marek (`/clients` → Rex & Baryk):** Přehled 6 klientů (7 sdílených psů) s heatmapou aktivity a úspěšností, úprava kroků cíle (_Přivolání s rozptýlením_ u Rexe už má podkroky, _Samostatný slalom_ u Baryka je schválně vcelku k rozdělení naživo), knihovna vzorů cílů (_Přivolání – základ_), soukromé poznámky trenéra a naplánování tréninku do týdne.
3. **Krok 3 — Psovod Jan (`/dashboard`, `/week`, `/dogs/dog-rex-1`):** Mobilní průchod dnešním tréninkem na place (stopky, instrukce, kritérium, zápis výsledku a poznámky), týdenní plán s barevnými proužky psů (přesun/přeskočení), upozornění na zanedbanou disciplínu a soukromý deník psa (poznámky ze seminářů a lekcí, nepřístupné trenérovi).
4. **Krok 4 — Zpětná vazba ve vlákně (`/history` a fronta _Čeká na reakci_):** U trenéra čeká na odpověď Barykův slalom (dotaz Jana s videem) i Luckyho canicross; u Jana svítí na `/dashboard` nepřečtená odpověď trenéra u Rexe a odznak _Trenér změnil plán_ — živé uzavření zpětné vazby přímo u tréninku místo WhatsAppu.
5. **Krok 5 — Přírůstek Sprintu 6 (Tarif trenéra a simulovaná platba v `/account`):** Přehled tarifu nad 3 klienty zdarma (**6 aktivních klientů = `147 Kč`** za uplynulý měsíc k úhradě, **5 aktivních klientů = `98 Kč`** průběžně v aktuálním měsíci) a ukázka simulované platby (**zamítnutá platba** s upozorněním → **úspěšná platba** s potvrzením).

### Účty a přístupové údaje

| Role   | E-mail                     | Heslo       | Popis                                                                                            |
| ------ | -------------------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| Trenér | `trener@trainloop.cz`      | `password1` | **Marek Trenér** — 6 klientů, 7 sdílených psů, vzor cíle _Přivolání – základ_, soukromé poznámky |
| Psovod | `jan.novak@seznam.cz`      | `password1` | **Jan Novák** — Rex (Border kolie) a Baryk (Německý ovčák); hlavní psovod pro živý průchod       |
| Psovod | `petra.svobodova@email.cz` | `password1` | **Petra Svobodová** — Alík (Kříženec, Nosework), uzavřené vlákno s trenérem                      |
| Psovod | `tomas.dvorak@gmail.com`   | `password1` | **Tomáš Dvořák** — Lucky (Ohař, Canicross), otevřený dotaz ve frontě _Čeká na reakci_            |
| Psovod | `lenka.kralova@email.cz`   | `password1` | **Lenka Králová** — Bady (Labradorský retrívr, Poslušnost); vhodná pro demo odpojení             |
| Psovod | `karolina.vesela@email.cz` | `password1` | **Karolína Veselá** — Mia (Australský ovčák, Agility / Poslušnost), 2 aktivní cíle a záznamy     |
| Psovod | `jakub.cerny@email.cz`     | `password1` | **Jakub Černý** — Max (Labradorský retrívr, Poslušnost / Přivolání), 2 aktivní cíle a záznamy    |
| Psovod | `eva.novotna@email.cz`     | `password2` | **Eva Novotná** — nesdílený psovod bez trenéra (pro demo pozvánky `K7M2PQ`)                      |

- **Platný kód pozvánky od Marka:** `K7M2PQ` (platnost 7 dní od prvního seedu).
- **Profil trenéra Marka** (po migraci `trainer_profile`): disciplíny `Poslušnost`, `Agility`, `Přivolání`, české bio a kontakt (kontakt je viditelný až propojeným klientům).

### Rozpad tarifu — přírůstek Sprintu 6 (`trener@trainloop.cz`)

Pravidlo tarifu: první **3 aktivní klienti zdarma**, každý další **49 Kč / měsíc**, strop **1 490 Kč / měsíc** (viz [rozhodnutí k monetizaci](rozhodnuti-monetizace.md)).

| Období                        | Aktivní klienti                                   | Zdarma | Placení | Částka     | Co ukazuje v kroku 5                                             |
| ----------------------------- | ------------------------------------------------- | ------ | ------- | ---------- | ---------------------------------------------------------------- |
| **Uplynulý kalendářní měsíc** | **6** (Jan, Petra, Tomáš, Lenka, Karolína, Jakub) | 3      | 3       | **147 Kč** | Částka k úhradě v sekci Účet — připraveno pro simulovanou platbu |
| **Běžící kalendářní měsíc**   | **5** (Jan, Petra, Tomáš, Karolína, Jakub)        | 3      | 2       | **98 Kč**  | Průběžný součet aktuálního měsíce nad rámec free tieru           |

### Krok za krokem: čistý reset a příprava lokální DB před prezentací

```sh
# 1. Spustit PostgreSQL v Dockeru (pokud ještě neběží)
pnpm backend docker:up:wait

# 2. Čistý reset databáze a aplikace všech migrací (pouze lokálně!)
pnpm backend db:reset

# 3. Naplnit základní prezentační seed (idempotentní — lze spustit opakovaně)
pnpm backend seed
```

Pokud chcete jen doplnit chybějící prezentační data bez mazání existujících záznamů:

```sh
pnpm backend migrate
pnpm backend seed
```

---

## Velký demo seed (`pnpm backend seed:demo`)

Pro vizuální kontrolu obrazovek a ruční průchody aplikací. Spouští se **výslovně**, není součástí `pnpm dev` ani deploye. Vyžaduje aktuální migrace větve `dev` a `DATABASE_URL` v `apps/backend/.env` ukazující na vývojovou databázi.

```sh
pnpm backend migrate
pnpm backend seed:demo
```

Seed funguje na prázdné databázi i vedle základního seedu. Nevyprazdňuje tabulky. V jedné transakci obnovuje pouze své záznamy s prefixem `demo-` a tři demo pozvánky. Opakované spuštění nastaví demo hesla, cíle, kroky, kalendář i demo historii zpět do výchozího stavu; ručně přidané záznamy a odpovědi zachová. Pokud jste demo plán ručně dokončili nebo přeskočili, zachová také tento plán včetně původního data a stavu. Ostatní přímé změny samotných demo záznamů se přepíšou. `NODE_ENV=production` spuštění odmítne.

## Přihlášení

Všech 15 účtů má heslo **`TrainLoop123!`**. E-maily používají vyhrazenou doménu `.test`; žádné e-maily se neposílají. Hesla jsou hashovaná stejnou funkcí jako v Better Auth.

| E-mail                                                          | Scénář                                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `owner@demo.trainloop.test`                                     | Anna, 4 psi: více disciplín a plánů, pes bez plánu, cíl bez tréninků, pes sdílený dvěma trenérům |
| `owner-2@demo.trainloop.test` až `owner-11@demo.trainloop.test` | Dalších 10 psovodů, každý se dvěma psy; aktivní a archivovaní psi, sdílená i soukromá data       |
| `owner-empty@demo.trainloop.test`                               | Nový psovod bez psů                                                                              |
| `trainer@demo.trainloop.test`                                   | Marek, 10 klientů, sdílení psi a vlastní Argo                                                    |
| `trainer-2@demo.trainloop.test`                                 | Jana, jediný klient a sdílený pes                                                                |
| `trainer-empty@demo.trainloop.test`                             | Trenér bez klientů                                                                               |

## Co proklikat

- **Psi a profil:** 25 psů, šest barev, různá plemena i chybějící plemeno, archiv, týdenní cíle 1–7, pes bez disciplín.
- **Cíle a editor:** šest disciplín, aktivní/dokončené/pozastavené/archivované cíle, dva tréninky na cíl, tři kroky na trénink, aktuální a zvládnutý krok, archivovaný trénink, cíl bez plánu.
- **Dnes a Týden:** plány relativně k dnešku v `Europe/Prague`, dnešek a dalších 14 dní, více psů ve stejný den. Archivovaní psi nemají budoucí plány.
- **Historie a metriky:** osm týdnů, stovky dokončených a přeskočených tréninků, všechny úrovně soustředění/chyb, úspěšnost 0–100 %, hodnocení 1–5, důvody přeskočení, víceřádkové poznámky, záznamy bez metrik a bez cíle. Odkazy na video jsou veřejné ukázkové odkazy, ne skutečná videa těchto psů.
- **Reakce:** vlákna s otázkou psovoda i celou konverzací s trenérem. Samotný seed nepřidává funkce z dosud nesloučených PR, například stav přečtení.
- **Soukromý deník:** poznámky ze semináře, zdraví a vlastní pozorování. Ověřit i nepřístupnost trenérovi.
- **Klienti a oprávnění:** klient s několika psy, částečně sdílená smečka, pes sdílený dvěma trenérům, nesdílený psovod, prázdný trenér.
- **Pozvánky:** `DMLIVE` platná, `DMOLD1` expirovaná, `DMUSED` použitá.

Fotografie nejsou součástí seedu; zůstávají lokální fallbacky aplikace.

## Regresní kontrola proti PostgreSQL

Použijte samostatnou jednorázovou databázi s aktuálními migracemi. Test obnovuje demo sadu, proto jej nespouštějte proti běžné vývojové databázi.

```sh
pnpm backend build
# DEMO_TEST_DATABASE_URL nastavte na izolovanou migrovanou testovací DB
pnpm backend test:seed:postgres
```

Kontrola ověřuje vazby a stavy záznamů, heslo, prázdné scénáře, datum na hranici UTC/Prague, opakované spuštění, posun týdne, zachování cizích dat i ručních poznámek a odmítnutí v produkci.
