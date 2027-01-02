# ADR 0010: Trenér platí uplynulý měsíc a každý pokus o platbu se ukládá

## Stav

Navrženo, 2027-01-02. Story [#393](https://github.com/applifting-vsecourse/team-5/issues/393) (simulovaná platba, zadání sprintu 6). Navazuje na [ADR 0009](0009-aktivni-klienti-trenera-se-zapisuji-pri-praci.md). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Tarif trenéra (#392) se počítá z aktivních klientů v kalendářním měsíci. Částka za běžící měsíc ještě není konečná: každý další klient ji může zvýšit. Služby placené podle spotřeby proto účtují zpětně, za období, které skončilo. Zároveň evidují neúspěšné platby a dají o nich zákazníkovi vědět e-mailem.

Platba je jen simulovaná. Peníze se nestrhnou a výsledek (úspěch, nebo zamítnutí) si trenér zvolí sám. Tým ještě nerozhodl, co se stane, když trenér nezaplatí, ani jestli bude zkušební období. Obojí je mimo rozsah #393.

## Rozhodnutí

- **Platí se uplynulý měsíc.** `GET /api/billing/statement` vrátí poslední skončený měsíc v Praze: počet aktivních klientů, částku a stav `DUE`, `PAID` nebo `NOTHING_DUE`. Aktuální měsíc zůstává v `GET /api/billing/tariff` jako průběžný součet. Starší nezaplacené měsíce se nedoplácejí.
- **Každý pokus je řádek.** `POST /api/billing/payments` s `outcome: success | decline` a výpisem, který trenér potvrdil (`month`, `amountCzk`, `activeClients`), uloží do `trainer_payment` měsíc, částku, počet klientů, stav `SUCCEEDED`/`DECLINED` a čas. Zamítnuté pokusy zůstávají a měsíc je dál k zaplacení.
- **Zaplacená částka se nemění.** Jakmile má měsíc úspěšný pokus, výpis ukazuje uloženou částku a počet klientů, ne nový přepočet. Pozdější změna aktivity (ADR 0009: smazání účtu klienta) zaplacený měsíc nezmění.
- **Dvakrát zaplatit nejde.** Pokus běží v transakci se zámkem řádku trenéra (`SELECT … FOR UPDATE`). Když už měsíc úspěšný pokus má, nebo stojí 0 Kč, odpověď je 409 a nic se neuloží.
- **Platí se jen potvrzený výpis.** Když se měsíc mezi zobrazením a potvrzením přehoupne (potvrzení po půlnoci 1. dne), nebo se pod zámkem spočítá jiná částka či počet klientů (klient mezitím smazal účet), odpověď je 409 dřív, než se pokus uloží nebo odejde e-mail. Aplikace pak načte nový výpis a nechá trenéra potvrdit znovu.
- **E-mail po každém pokusu.** Úspěch pošle potvrzení, zamítnutí upozornění s odkazem do Účtu. Selhání e-mailu se zaloguje a platbu nezruší. Odpověď říká v `emailSent`, jestli e-mail odešel, aby aplikace neslibovala e-mail, který nepřijde. E-mail se odesílá před odpovědí, ale čeká se na něj nejvýš 5 s; pak platba odpoví s `emailSent: false` (e-mail může i tak dorazit později).
- **Nejvýš 5 pokusů za minutu.** Každý zamítnutý pokus uloží řádek a pošle e-mail, takže `POST /api/billing/payments` má vlastní limit (`@Throttle`), aby nešlo vyčerpat kvótu e-mailů.

## Zvažované možnosti

1. **Platba za uplynulý měsíc, pokusy jako řádky (zvoleno).** Platí se konečná částka a historie pokusů stačí pro pozdější rozhodnutí o upomínkách a následcích nezaplacení.
2. **Platba za aktuální měsíc předem (zamítnuto).** Částka se ještě mění, takže by po zaplacení vznikl nedoplatek nebo přeplatek.
3. **Jeden řádek na měsíc se stavem (zamítnuto).** Ztratí se zamítnuté pokusy, které má #393 evidovat.
4. **Částečný unikátní index na úspěšnou platbu za měsíc (odloženo).** Hlídal by dvojí platbu přímo v databázi, ale Prisma částečné indexy nepopisuje a každá další migrace by ho hlásila jako odchylku. Stačí zámek, jaký už používají repozitáře plánu.

## Důsledky

- **Nový měsíc má hned co platit.** Prvního dne v měsíci se objeví částka za předchozí měsíc, pokud byla vyšší než 0 Kč.
- **Nezaplacení zatím nemá následky.** Trenér dostane upozornění, ale aplikace ho nijak neomezuje, dokud tým nerozhodne jinak.
- **Skutečná platební brána** nahradí volbu výsledku. Tabulka pokusů a e-maily zůstanou.
