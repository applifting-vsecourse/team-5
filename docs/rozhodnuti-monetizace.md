# Rozhodnutí týmu k monetizaci (Sprint 6)

**Účel:** Zachytit produktová a technická rozhodnutí týmu pro monetizaci a tarifikaci trenérů v MVP (Sprint 6) i pro navazující nasazení platební brány po pilotu.
**Podklady:** [Lean Canvas v1.5](vystupy/lean-canvas.md), [ADR index](adr/README.md), stories `#392` (tarif trenéra), `#393` (simulovaná platba) a `#394` (veřejný ceník).
**Stav:** Přijato týmem pro Sprint 6; finální úprava parametrů (ceny, délka grace period) se ověří v pilotu s PO.

---

## 1. Zkušební období (trial) — vědomě nezavádíme

**Rozhodnutí:** Časově omezený trial (např. 14 nebo 30 dní zdarma a poté vynucená platba) **nezavádíme**. Místo něj platí **trvalý free tier: první 3 aktivní klienti měsíčně zdarma**.

**Odůvodnění:**

- **Nulový časový tlak v pilotu i při adopci:** Trenéři s klienty pracují nepravidelně (lekce cca 1× měsíčně). Čtrnáctidenní trial často vyprší dřív, než si trenér vyzkouší celý cyklus „zadání → domácí trénink → zpětná vazba“.
- **Přirozená aktivace bez platební karty:** Trenér si aplikaci zdarma vyzkouší na svých prvních 1–3 klientech bez zadávání karty a bez strachu, že zapomene zrušit předplatné.
- **Platba až při prokázané hodnotě:** Trenér začíná platit až ve chvíli, kdy mu TrainLoop reálně šetří práci u 4. a dalšího aktivního klienta (`49 Kč / aktivní klient / měsíc`, měsíční strop `1 490 Kč`, od 34 aktivních klientů dál zdarma). Psovod neplatí nikdy (`0 Kč` bez ohledu na počet psů či trenérů).

---

## 2. Co se stane, když trenér nezaplatí (neuhrazený měsíc / zamítnutá platba)

Tarif se účtuje zpětně za uplynulý kalendářní měsíc. Pokud platba za uplynulý měsíc neproběhne nebo je zamítnutá, platí dvoustupňový postup navržený tak, aby dal trenérovi čas problém vyřešit a **nikdy nepoškodil psovoda**:

| Fáze                                      | Dopad na trenéra                                                                                                                                                                | Dopad na psovoda                                                                                 | Stav v MVP (Sprint 6) vs. po pilotu                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| **Den 1–14 (grace period)**               | E-mailové upozornění + banner v sekci **Účet** s možností platbu zopakovat. **Plná funkčnost zůstává zachována** (žádné přerušení uprostřed týdne).                             | Žádný.                                                                                           | **Sprint 6:** simulovaná platba eviduje pokusy, posílá e-maily a zobrazuje upozornění k opakování v Účtu. |
| **Po 14 dnech bez úhrady**                | Editační akce trenéra u sdílených psů **nad rámec 3 aktivních klientů** se přepnou do **read-only režimu** (nelze upravovat plány ani zakládat cíle pro 4.+ aktivního klienta). | **Žádný.** Spolupráce se netrhá; psovod má plný přístup ke svým psům, plánům, deníku i historii. | **Po pilotu:** nasadí se spolu se skutečnou platební bránou (Stripe).                                     |
| **Po doplacení dlužného měsíce (obnova)** | Plný editační přístup trenéra se **okamžitě odemkne** bez ztráty rozpracovaných dat a bez zásahu podpory.                                                                       | Žádný (kontinuita dat zůstává nepřerušená).                                                      | **Sprint 6:** po úspěšném pokusu se měsíc označí jako `PAID`; **po pilotu** navíc odemkne read-only stav. |

### Klíčové principy ochrany dat psovoda

1. **Spolupráce se nikdy automaticky netrhá:** Neuhrazený tarif trenéra nesmaže propojení `ClientConnection` ani sdílení `DogShare`.
2. **Psovod nikdy nepřijde o svá data:** Psovod není platící stranou a nesmí být poškozen dluhem trenéra. I při omezení trenéra může psovod normálně cvičit, zaznamenávat tréninky, upravovat vlastní cíle a číst celou historii i soukromý deník.
3. **Zachování free tieru:** I v omezeném stavu po 14 dnech neodebíráme trenérovi čtení ani bezplatný rozsah do 3 aktivních klientů; blokuje se pouze další rozšiřování placené práce nad rámec free tieru, dokud není vyrovnán dlužný měsíc.

### Stav implementace v MVP (Sprint 6)

- V MVP běží **simulovaná platba** (`#393`, `POST /api/billing/payments` s volbou výsledku `success` / `decline`), která ukládá každý pokus (`SUCCEEDED` / `DECLINED`) včetně zamítnutých pokusů a po každém pokusu odešle e-mail (potvrzení úhrady nebo upozornění na zamítnutí s odkazem do sekce **Účet**).
- V sekci **Účet** vidí trenér vyúčtování za uplynulý měsíc a při nezaplacení nebo zamítnutí má přímo akci pro opakování platby.
- **Automatické zamykání po 14 dnech** (grace period → read-only nad 3 aktivní klienty) se v pilotu záměrně nespouští; je navrženo k nasazení společně se skutečnou platební bránou (Stripe) po vyhodnocení pilotu.

---

## 3. Definice aktivního klienta

Definice je sjednocená s implementací tarifu v `#392` (a navazujícím zápisem v `trainer_client_activity`):

- **Počítá se výhradně práce trenéra** na sdíleném psu klienta v daném kalendářním měsíci (časová zóna aplikace `Europe/Prague`, formát `YYYY-MM`):
  - práce na plánu: vytvoření, úprava, smazání nebo převzetí cíle ze vzoru; vytvoření, úprava, smazání nebo přeřazení tréninků a kroků plánu,
  - naplánování tréninku na konkrétní den (včetně akce „Naplánovat znovu“),
  - odpověď / zpráva trenéra u záznamu tréninku psovoda.
- **Samotná aktivita psovoda klienta nezpoplatňuje:** Pokud psovod v daném měsíci jen cvičí, zapisuje tréninky, píše soukromý deník nebo položí dotaz, ale trenér s jeho psem v aplikaci nepracoval, klient se za tento měsíc nepočítá.
- **Co se rovněž nepočítá:** Pouhé prohlížení detailu psa nebo záznamu, označení záznamu jako „Vyřízeno“ a soukromé poznámky trenéra.
- **Víc psů jednoho psovoda = stále 1 aktivní klient:** Záznam je unikátní pro trojici `(trainerId, month, clientId)`. Pokud má Jan Novák dva sdílené psy (Rexe i Baryka) a trenér v měsíci upraví plány oběma, Jan se počítá přesně **jednou**.
- **Zrušení spolupráce nemění zpětně odpracovaný měsíc:** Pokud trenér s klientem v měsíci pracoval a spolupráce se později ukončí (odebere se sdílení psa), odpracovaný měsíc se zpětně nesnižuje; v dalších měsících už klient bez nové práce aktivní nebude.

> **Poznámka k Lean Canvasu v1.5:** Původní text v [Lean Canvasu](vystupy/lean-canvas.md#ceník) zmiňoval i situaci, kdy „psovod poslal záznam či zprávu“. Ve Sprintu 6 tým pravidlo zpřesnil na **čistě aktivitu trenéra**, aby trenér měl náklady plně pod kontrolou a nikdy neplatil za pasivní zprávu od klienta, na kterou ještě nereagoval.

---

## 4. Přehled příkladů tarifu

| Aktivních klientů v měsíci | Zdarma | Placených | Částka (`49 Kč / klient`, strop `1 490 Kč`) | Poznámka                                               |
| -------------------------- | ------ | --------- | ------------------------------------------- | ------------------------------------------------------ |
| 0–3                        | 0–3    | 0         | **0 Kč**                                    | Trvalý free tier bez časového omezení                  |
| 5                          | 3      | 2         | **98 Kč**                                   | Běžící měsíc v demu (`trener@trainloop.cz`)            |
| 6                          | 3      | 3         | **147 Kč**                                  | Uplynulý měsíc k úhradě v demu (`trener@trainloop.cz`) |
| 10                         | 3      | 7         | **343 Kč**                                  | Příklad z veřejného ceníku (`#394`)                    |
| 15                         | 3      | 12        | **588 Kč**                                  | Typický trenér v ekonomickém modelu                    |
| 34+                        | 3      | 31+       | **1 490 Kč**                                | Měsíční strop (psí školy a vytížení trenéři)           |
