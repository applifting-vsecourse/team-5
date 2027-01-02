# Návrh monetizace — TrainLoop

**Účel:** Porovnat reálné modely monetizace TrainLoop před rozhodnutím o obchodním modelu pro spuštění po pilotu (`#337`).
**Podklady:** [Lean Canvas v1.5](vystupy/lean-canvas.md), [Nákladová struktura](vystupy/nakladova-struktura.xlsx), [Výsledky rozhovoru s trenérkou](vystupy/rozhovor/vysledky.md).
**Stav:** Návrh týmu k projednání s PO. Platným modelem zůstává rozhodnutí PO z [FB2](vystupy/po-feedback.md#fb2-po-rozhovoru): platí jen trenér, a to za aktivní klienty (varianta A). Dokument je hotový, až ho PO projde a odsouhlasí (poslední akceptační kritérium #337).
**Mimo rozsah:** Technická specifikace platební brány, databázové schéma předplatného, právní a účetní detaily (VOP, fakturace, DPH).

---

## 1. Výchozí ekonomický a produktový kontext

Z předchozího výzkumu a finančního modelu plyne pět pevných omezení, kterým se musí monetizace přizpůsobit:

1. **Hlavní bolest nese psovod, ale hodnotu prodává trenér (Z1, Z6, Z7).** Klienti si z lekce nezapamatují celé zadání a vracejí se k videím a poznámkám. Trenérce samotné WhatsApp stačí a úsporu času jako samostatný prodejní argument nevnímá — aplikace jí ale umožňuje zpoplatnit podporu mezi lekcemi, kterou dnes dává zdarma.
2. **Klienti chodí nepravidelně, zhruba 1× měsíčně, a trenér má desítky klientů (Z7, Z9).** Respondentka z rozhovoru vede ~40 klientů měsíčně. Fixní tarif „do 15 psů“ z dřívější verze Lean Canvasu jí neseděl, proto Lean Canvas v1.5 tarify Solo / Pro nahradil platbou za aktivního klienta. Klient, který měsíc nic nedělá, se neplatí.
3. **Psovod bez trenéra je důležitý akviziční kanál.** Deník psa zdarma (včetně poznámek ze seminářů, Z11) odstraňuje bariéru pro psovody a vytváří spodní tlak směrem k trenérům („pošli mi zadání do TrainLoop“).
4. **Provozní náklady jsou nízké, ale údržba a akvizice táhnou bod zvratu nahoru.** Podle [nákladové struktury](vystupy/nakladova-struktura.xlsx):
   - vývoj MVP: `192 000 Kč` (CAPEX celkem `192 400 Kč`),
   - fixní provoz v plném režimu od M08: `11 650 Kč / měsíc` (`9 600 Kč` údržba 16 h/měs. + `2 050 Kč` server, DB, notifikace),
   - akvizice trenéra: `1 500 Kč` (osobní schůzka + onboarding), poplatek platební brány `2 %`, předpokládaný churn `3 % / měsíc`.
   - Pro pokrytí fixních nákladů bez akvizice potřebujeme měsíční příjem ~`12 000 Kč` (`11 650 Kč` + 2 % brána); s akvizicí 3–4 nových trenérů měsíčně (`4 500–6 000 Kč`) zhruba `16 500–18 000 Kč`. Lean Canvas počítá s měsíčním bodem zvratu `20 000 Kč` v 15. měsíci (≈ 34 platících trenérů).
5. **Pilot po MVP běží se 3–5 trenéry zdarma.** Cílem pilotu je ověřit ochotu platit dřív, než budeme investovat do složitého fakturačního systému.

---

## 2. Přehled a porovnání variant monetizace

| Varianta                                                  | Kdo platí                 | Za co                                                     | Orientační cena                                                                                                                | Potřebných platících na pokrytí fixu (`~12 tis. Kč/měs.`)                 | Hlavní výhoda                                                                  | Hlavní riziko                                                                                                                                    |
| --------------------------------------------------------- | ------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A. Aktivní klient se stropem** _(současný Lean Canvas)_ | Trenér                    | Každý aktivní propojený klient nad 3 zdarma               | `49 Kč` / aktivní klient / měs., strop `1 490 Kč` (ARPU `~588 Kč` při 15 klientech)                                            | ~21 trenérů _(~34 vč. akvizice)_                                          | Férové při nepravidelném chození; nulová bariéra startu                        | Nepředvídatelná měsíční faktura; spory o definici „aktivní“; složitější metered billing                                                          |
| **B. Jednoduché fixní tarify pro trenéry**                | Trenér                    | Pásmo podle aktivních propojených klientů (+ roční sleva) | Free (`0 Kč`, do 3 klientů), Solo (`390–490 Kč/měs.`, do 15–20 klientů), Pro (`990–1 190 Kč/měs.`, neomezeně); ročně −2 měsíce | ~18 trenérů _(při mixu 60 % Solo `490` / 40 % Pro `990`, ARPU `~690 Kč`)_ | Maximální srozumitelnost, předvídatelný náklad, jednoduchý Stripe subscription | Přechod mezi pásmy (19 → 21 klientů) působí skokově                                                                                              |
| **C. Freemium pro psovody**                               | Psovod                    | Pokročilé funkce nad bezplatným deníkem                   | Základ `0 Kč`; Plus `79–99 Kč/měs.` (neomezeno psů, neomezená historie/export, pokročilé šablony/připomínky)                   | ~120–150 platících psovodů                                                | Platí ten, kdo nejvíc cítí bolest (Z1, Z6)                                     | Vysoký churn v B2C, malý český trh, oslabuje akvizici „psovod přivede trenéra“, nízký ARPU vs. CAC                                               |
| **D. Balíčky podpory / provize z transakcí**              | Trenér (z platby klienta) | Prodej balíčků podpory mezi lekcemi přes aplikaci         | `8–12 %` provize z balíčku (např. `250 Kč/měs.` → `25 Kč` pro TrainLoop)                                                       | ~480 aktivních balíčků (~32 trenérů × 15 platících klientů)               | Přímé napojení na byznys trenéra; platí se jen když trenér vydělá              | Největší právní, daňová a technická složitost (Stripe Connect, faktury za třetí stranu, refundace); jak trenéři dnes inkasují, jsme nezjišťovali |
| **E. B2B licence pro psí školy a kluby**                  | Psí škola / klub          | Týmový provoz více trenérů pod jednou fakturou            | `1 990–2 990 Kč/měs.` (3–6 trenérů, sdílené vzory cílů, fakturace na IČO) nebo roční licence                                   | ~4–6 psích škol                                                           | Nejrychlejší cesta k bodu zvratu, nižší CAC na trenéra, nižší churn            | Delší prodejní cyklus; vyžaduje týmové funkce (sdílené vzory, role školy), které v MVP nejsou                                                    |

---

## 3. Detailní zhodnocení jednotlivých variant

### Varianta A — Platba trenéra za aktivního klienta se stropem _(stávající návrh v Lean Canvasu v1.5)_

- **Model:** První 3 aktivní klienti zdarma, každý další aktivní klient `49 Kč / měsíc`, strop `1 490 Kč / měsíc` (od 34 aktivních klientů). Aktivní klient = propojený psovod, se kterým v daném měsíci proběhla aktivita (úprava plánu, záznam nebo zpráva). Psovod neplatí nic.
- **Soulad s produktem a rozhovory:** Velmi dobrý pro sezónní a nepravidelný rytmus lekcí (Z7, Z9) — trenér neplatí za spící klienty a strop `1 490 Kč` pokrývá i silně vytížené trenéry se 40 klienty. Počítá ale s tím, že si trenér náklad promítne do ceny lekce nebo podpory (např. +100 Kč klientovi).
- **Srozumitelnost a přijetí:** Střední. Základní myšlenka je férová, ale v praxi vzniká tzv. _metered billing anxiety_: trenér na začátku měsíce přesně neví, kolik zaplatí, a může váhat napsat klientovi krátkou zprávu („díky, super!“), pokud by tím klienta „aktivoval“ za 49 Kč. Hraniční případy definice aktivity vyžadují jasnou komunikaci v UI.
- **Náročnost implementace:** Středně vysoká. Vyžaduje spolehlivý auditní log aktivity za kalendářní měsíc, náhled „aktuální počet aktivních klientů tento měsíc“ v účtu trenéra a variabilní fakturaci (Stripe usage-based / metered billing).
- **Pro / Proti:**
  - `+` Nulové riziko pro začínajícího trenéra, přirozený růst výnosu s využitím.
  - `-` Psychologický odpor k „platbě za zprávu“, variabilní faktura, těžší implementace než fixní tarif.

### Varianta B — Jednoduché fixní tarify pro trenéry _(Free / Solo / Pro + roční sleva)_

- **Vztah k rozhodnutí PO:** Jde proti FB2 („platí jen trenér za aktivní klienty“) a vrací tarify Solo / Pro, které Lean Canvas v1.5 po rozhovoru (Z9) opustil. Vrátit se k nim může jen PO; tarify řeší problém „do 15 psů“ jinak (limit na klienty, neomezený horní tarif), ale zda je trenéři přijmou, rozhovor neověřil.
- **Model:** Psovod zdarma. Trenér si vybere jedno z mála předvídatelných pásem podle počtu aktivně propojených (nearchivovaných) klientů — případně s roční platbou za cenu 10 měsíců:
  - **Free (`0 Kč / měs.`):** do 3 propojených klientů (plné funkce na vyzkoušení).
  - **Solo (`390–490 Kč / měs.` / `3 900–4 900 Kč / rok`):** do 15–20 propojených klientů (typický samostatný trenér).
  - **Pro (`990–1 190 Kč / měs.` / `9 900–11 900 Kč / rok`):** neomezeně klientů (vytížený trenér s ~40 klienty jako respondentka v rozhovoru).
- **Soulad s produktem a rozhovory:** Velmi dobrý. Vyhýbá se chybě původního tarifu „do 15 psů“ (Z9 — limit je na klienty a horní tarif je neomezený) a zároveň zachovává bezplatného psovoda i bezplatný start do 3 klientů. Trenér nikdy neřeší, jestli zpráva „spustí poplatek“.
- **Srozumitelnost a přijetí:** Vysoká. Ceník se vejde na tři karty, trenér okamžitě ví svůj fixní měsíční náklad a snadno ho rozpočítá do ceny lekcí (při 15 klientech je Solo `33 Kč` na klienta; při 40 klientech je Pro `25–30 Kč` na klienta). Roční platba snižuje churn a zlepšuje cashflow.
- **Náročnost implementace:** Nízká (nejjednodušší z placených variant). Standardní Stripe Checkout + Customer Portal + jednoduchá kontrola limitu propojených klientů při vytváření pozvánky (existující spolupráce se nikdy netrhají, jen nejde přidat další nad limit).
- **Pro / Proti:**
  - `+` Nejvyšší srozumitelnost, nulová úzkost z používání, nejrychlejší implementace, vyšší ARPU u trenérů s 4–12 klienty (platí 490 Kč místo 49–441 Kč).
  - `-` Trenér s 4–5 klienty může považovat `490 Kč` za drahé oproti `49–98 Kč` v modelu A; skok na hranici 20 klientů vyžaduje citlivou komunikaci (např. měkké upozornění + 14denní tolerance).

### Varianta C — Freemium pro psovody _(B2C předplatné)_

- **Model:** Základní deník pro 1 psa a příjem zadání od trenéra zůstává zdarma; placený tarif pro psovoda (`79–99 Kč / měs.`) odemyká více psů, neomezenou historii / exporty, vlastní šablony nebo chytrá připomenutí.
- **Soulad s produktem a rozhovory:** Nízký až střední. Rozhovor sice potvrdil, že bolest s videi a poznámkami cítí primárně psovod (Z1, Z6, Z11), ale zároveň víme, že papírový deník a WhatsApp jsou zdarma a už fungují. Zpoplatnění počtu psů navíc trestá nejaktivnější sportovní psovody (respondentka má 3 vlastní psy, Z8), kteří mají být našimi ambasadory směrem k trenérům.
- **Srozumitelnost a přijetí:** Nízká v kontextu produktu „deník od trenéra“. Pokud trenér pozve klienta a aplikace po klientovi chce kartu, klient ji odmítne a celý vztah spadne zpět na WhatsApp.
- **Náročnost implementace:** Střední (feature gating na mnoha místech v aplikaci + B2C platební podpora pro stovky drobných plátců).
- **Pro / Proti:**
  - `+` Přímo zpoplatňuje skupinu, která má nejsilnější každodenní potřebu.
  - `-` Zabíjí hlavní virální smyčku (psovod → trenér), vyžaduje 6–8× víc platících uživatelů na bod zvratu, vysoký B2C churn.
- **Verdikt:** Nevhodné jako primární model. Lze zvážit až výhledově jako volitelný doplněk pro samostatné psovody bez trenéra (např. export do PDF / záloha videí), nikdy ne pro blokování spolupráce s trenérem.

### Varianta D — Prodej balíčků podpory mezi lekcemi / provizní model

- **Model:** Trenér v aplikaci nastaví vlastní „balíček podpory mezi lekcemi“ (např. `250–400 Kč / měsíc` za zpětnou vazbu k videím a úpravy plánu), klient platí kartou v TrainLoop a TrainLoop si bere `8–12 %` provizi.
- **Soulad s produktem a rozhovory:** Koncepčně atraktivní, protože řeší hlavní bariéru z Lean Canvasu — trenér dnes neumí snadno prodat podporu, kterou dává přes WhatsApp zdarma. Prakticky ale nevíme, jak trenéři za lekce dnes inkasují (rozhovor se na to neptal) ani zda by byli ochotni odvádět `8–12 %` z každého klienta. To je potřeba ověřit dřív, než se varianta začne zvažovat.
- **Srozumitelnost a přijetí:** Střední až nízká na startu. Přidává tření na obou stranách (trenér musí projít KYC verifikací Stripe Connect, klient musí zadávat kartu pro nového prostředníka).
- **Náročnost implementace:** Velmi vysoká (mimo rozsah po-pilotního MVP). Vyžaduje Stripe Connect, KYC trenérů, řešení storn/chargebacků, rozdělení fakturace a daňových dokladů.
- **Pro / Proti:**
  - `+` Teoreticky nejvyšší dlouhodobý potenciál příjmu (roste s cenou služeb trenéra).
  - `-` Extrémní technická i právní zátěž pro malý tým; vysoké riziko obcházení mimo aplikaci („pošli mi to na účet“).
- **Verdikt:** Nevhodné pro pilot a první rok provozu. Dává smysl až ve chvíli, kdy má platforma stovky aktivních trenérů a jasnou poptávku po integrovaných platbách.

### Varianta E — B2B / roční licence pro psí školy a kynologické kluby

- **Model:** Jedna faktura na IČO za celou psí školu (např. `1 990 Kč / měs.` do 3 trenérů, `2 990 Kč / měs.` do 6 trenérů, nebo zvýhodněná roční faktura). Součástí je sdílená knihovna vzorů cílů školy, přenos klienta mezi trenéry a centrální přehled.
- **Soulad s produktem a rozhovory:** Velmi dobrý strategický směr — už Lean Canvas v1.5 upozorňuje, že jedna psí škola nahradí 2–3 samostatné trenéry a výrazně zkracuje cestu k bodu zvratu. Zároveň ale současné MVP nemá organizační vrstvu (tým trenérů, sdílené vzory, role správce školy).
- **Srozumitelnost a přijetí:** Předpokládáme vysokou (jedna faktura na IČO za celou školu), ale s majitelem psí školy jsme zatím nemluvili; ověřit v pilotu.
- **Náročnost implementace:** Střední až vysoká pro plnou verzi (multi-trainer organizace + sdílená knihovna vzorů), ale **nízká pro pilotní ruční fakturu** (majiteli školy stačí vystavit 1 roční fakturu a ručně aktivovat Pro tarify jeho trenérům).
- **Pro / Proti:**
  - `+` Vysoký ARPU (`2 000–3 000 Kč/měs.`), nižší akviziční náklady na trenéra, nízký churn.
  - `-` Malý počet větších škol v ČR, delší rozhodování (majitel + více trenérů), vyžaduje doplnění týmových funkcí po pilotu.

---

## 4. Doporučení: 2 favorité k ověření v pilotu

Pro rozhodnutí s PO a ověření u 3–5 trenérů v pilotu tým navrhuje **psovoda ponechat 100 % zdarma** a postavit proti sobě **dva hlavní favority** (s výhledem na B2B balíček pro psí školy jako další stupeň):

### Favorit 1 (návrh týmu, vyžaduje změnu FB2): **Varianta B — Jednoduché fixní tarify (Free / Solo / Pro) + roční sleva**

- **Podmínka:** Pilot může variantu B testovat jen se souhlasem PO, protože mění její rozhodnutí z FB2. Bez něj zůstává v pilotu varianta A a B se ověřuje jen otázkou v rozhovorech s trenéry (otázka 1 níže).

- **Navrhovaný ceník k otestování:**
  - **Zdarma (`0 Kč`):** do 3 propojených klientů (vyzkoušení bez karty).
  - **Solo (`390–490 Kč / měs.`):** do 15–20 propojených klientů _(při roční platbě 2 měsíce zdarma)_.
  - **Pro (`990–1 190 Kč / měs.`):** neomezeně klientů _(cíleno na vytížené trenéry se 30–50 klienty)_.
- **Proč je primárním favoritem:**
  - Odstraňuje psychickou brzdu _„každá zpráva mě stojí 49 Kč“_, která by mohla potlačit používání vlákna u tréninku — tedy právě té funkce, kterou chceme v pilotu rozjet.
  - Je nejjednodušší na vysvětlení během 30 sekund i na implementaci hned po pilotu (standardní předplatné bez měření měsíční aktivity).
  - Dává lepší předvídatelnost cashflow a při mixu Solo + Pro dosahuje srovnatelného nebo vyššího ARPU než model A (`~650–700 Kč` vs. `588 Kč`), čímž zkracuje cestu k bodu zvratu.
  - **Hlavní podmínka:** V pilotu musíme ověřit, že hranice přechodu z Free (3 klienti) na Solo (`390–490 Kč`) není pro menší trenéry (5–8 klientů) příliš strmá.

### Favorit 2 (platný model podle FB2 a Lean Canvasu v1.5): **Varianta A — Platba za aktivního klienta (`49 Kč`) se stropem (`1 490 Kč`)**

- **Kdy zvolit raději Variantu A:**
  - Pokud rozhovory v pilotu ukážou, že velká část trenérů má **silnou sezónnost** (např. 20 klientů v létě, 4 v zimě) nebo výrazně kolísající aktivitu klientů mezi lekcemi, a fixní paušál `490 Kč` by přes zimu rušili.
  - Pokud trenéři sami řeknou, že chtějí cenu přímo navázanou na jednotlivého klienta, aby mu ji mohli 1:1 přeúčtovat (`+100 Kč` k měsíční podpoře).
- **Nutná úprava proti dnešní definici:** Pokud zvítězí Varianta A, zjednodušit definici „aktivního klienta“ tak, aby nevznikaly spory (např. počítá se až klient, kterému trenér v měsíci upravil plán nebo napsal zpětnou vazbu — ne pasivní otevření aplikace psovodem).

### Doplněk po pilotu: **Varianta E (B2B psí školy)**

- Nemusíme kvůli ní předělávat architekturu před pilotem. Pokud se v pilotu ozve psí škola se 3+ trenéry, lze ji obsloužit ručně vystavenou roční fakturou na IČO (např. `1 990 Kč / měs.` / `19 900 Kč / rok`) a teprve při zájmu více škol postavit sdílené vzory a týmovou správu.

---

## 5. Rozhodnutí týmu: zkušební doba a neplacení

Pro zjednodušení startu a jednoznačné chování v pilotu i po nasazení platební brány přijal tým ve Sprintu 6 následující politiku:

### Zkušební doba (trial)

- **Časově omezenou zkušební dobu (14/30 dní) vědomě nezavádíme.**
- Nahrazuje ji **trvalý free tier — první 3 aktivní klienti měsíčně zdarma** bez nutnosti zadávat platební kartu.
- **Důvod:** Nulové tření a žádný časový tlak v pilotu — trenér si může aplikaci libovolně dlouho vyzkoušet a začne platit přirozeně až od 4. aktivního klienta, kdy mu TrainLoop prokazatelně šetří práci.

### Co se stane, když trenér nezaplatí _(neuhrazený měsíc / zamítnutá platba)_

- **Den 1–14 (grace period):** Trenér dostane e-mailové upozornění a banner v sekci **Účet** s možností platbu zopakovat; plná funkčnost aplikace zůstává bez přerušení.
- **Po 14 dnech bez úhrady:** Trenérovy úpravy u sdílených psů nad rámec free tieru (4.+ aktivní klient) se přepnou do **read-only režimu** — nelze upravovat plány ani zakládat nové cíle pro další klienty.
- **Ochrana psovoda (zásadní princip):** Spolupráce se nikdy automaticky netrhá a **psovod nikdy nepřijde o přístup ke svým psům, plánům, deníku ani historii tréninků** (psovod neplatí a nesmí být poškozen).
- **Obnovení:** Po doplacení dlužného měsíce se plný přístup okamžitě odemkne.
- **Stav v MVP (Sprint 6):** Simulovaná platba ukládá pokusy (úspěšné i zamítnuté), posílá e-maily a umožňuje opakování; automatické zamykání po 14 dnech se nasadí spolu se skutečnou platební bránou (Stripe) po pilotu.

---

## 6. Otevřené otázky k ověření v pilotu a s PO

Před zafixováním ceníku a implementací platební brány potřebujeme z pilotu (3–5 trenérů po dobu 2–3 měsíců) získat odpovědi na těchto 6 otázek. S PO navíc rozhodnout, zda se FB2 otevírá pro variantu B.

1. **Předvídatelný paušál vs. platba za aktivního klienta:** Kterou ze dvou cenových karet (B vs. A) trenéři po 4 týdnech reálného používání spontánně zvolí jako férovější?
2. **Citlivost na cenu a strop (willingness to pay):** Jaká cena Solo (`390` vs. `490 Kč`), Pro (`990` vs. `1 190 Kč`) a strop varianty A (`1 490 Kč`) je pro trenéra bez váhání přijatelná, a kde už by odešel zpět na WhatsApp?
3. **Promítnutí do ceny klientovi:** Jsou trenéři skutečně ochotni klientům účtovat příplatek za podporu mezi lekcemi (předpoklad `+100 Kč/měs.` z Lean Canvasu), nebo vnímají TrainLoop spíš jako vlastní provozní náklad / konkurenční výhodu zahrnutou v ceně lekce?
4. **Sezónnost a počet reálně aktivních klientů:** Kolik klientů na trenéra je v aplikaci aktivních za jeden kalendářní měsíc v praxi? Platí předpoklad `15 aktivních klientů` z [nákladové struktury](vystupy/nakladova-struktura.xlsx), nebo je reálné číslo výrazně nižší (např. 6–8)?
5. **Konverze psovod → trenér:** Kolik psovodů z bezplatného deníku skutečně přivede vlastního trenéra, a nebrání jim v tom něco v onboardingu?
6. **Fakturace a roční platba:** Preferují trenéři měsíční strhávání z karty, nebo roční fakturu na IČO (případně kombinaci obojího)? Jak dnes od klientů inkasují (hotově, převodem, QR) — to rozhoduje o smyslu varianty D.
