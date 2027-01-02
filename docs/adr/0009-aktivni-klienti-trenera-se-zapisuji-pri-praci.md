# ADR 0009: Aktivní klienti trenéra se zapisují při práci do tabulky po měsících

## Stav

Navrženo, 2027-01-02. Story [#392](https://github.com/applifting-vsecourse/team-5/issues/392) (tarif trenéra, zadání sprintu 6). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Trenér platí za aktivní klienty: první 3 zdarma, každý další 49 Kč, nejvýš 1 490 Kč za měsíc (FB2, Lean Canvas v1.5). Aktivní klient je psovod, se kterým trenér v daném kalendářním měsíci v aplikaci aspoň jednou pracoval. Tým vybral, co se jako práce počítá:

- práce na plánu: cíl (vytvoření, úprava, smazání, převzetí ze vzoru), tréninky a kroky plánu (vytvoření, úprava, smazání, přeřazení),
- plánování tréninku na den, včetně „Naplánovat znovu“,
- zpráva trenéra u záznamu psovoda.

Nepočítá se čtení, označení záznamu jako vyřízeného ani soukromé poznámky trenéra. Vlastní práce psovoda z něj aktivního klienta nedělá.

Stávající data na počítání nestačí. Úpravy plánu neukládají autora (`PlanBlock`, `GoalTraining` ani úprava `TrainingGoal` nemají `updatedById`) a smazáním cíle nebo zprávy by zmizel i doklad o práci, takže by se počet za už uplynulý měsíc zpětně změnil. Na počet aktivních klientů navazuje simulovaná platba (#393), kde se platí konkrétní částka.

## Rozhodnutí

Nová tabulka `trainer_client_activity` má jeden řádek na trenéra, klienta a měsíc (`trainerId`, `clientId`, `month` ve formátu `YYYY-MM`, primární klíč v tomto pořadí s `month` uprostřed).

- **Zápis při práci:** Služby psů (`GoalsService`, `GoalTemplatesService`, `PlanBlocksService`, `HierarchyService`, `TrainingsService.scheduleTraining`, `ConversationService.reply`) po úspěšném zápisu volají `TrainerActivityService.recordWorkOnDog`. Ten zapíše řádek jen tehdy, když je pes sdílený s tímto trenérem a trenér není jeho majitel. Opakovaná práce ve stejném měsíci nic nepřidá (`ON CONFLICT DO NOTHING`).
- **Měsíc podle Prahy:** Měsíc se určuje v časové zóně aplikace (`Europe/Prague`), stejně jako kalendářní dny tréninků. Práce v 00:30 1. února se počítá do února.
- **Počítání:** `GET /api/billing/tariff` spočítá řádky trenéra za aktuální měsíc a vrátí počet, částku i pravidla tarifu (3 zdarma, 49 Kč, strop 1 490 Kč). Pravidla jsou na jednom místě (`modules/billing/domain/tariff.ts`), aby je ceník (#394) nemohl ukázat jinak.
- **Kaskáda:** Smazáním účtu trenéra nebo klienta se jeho řádky smažou.

## Zvažované možnosti

1. **Tabulka aktivity po měsících, zapisovaná při práci (zvoleno).** Počítá i úpravy plánu, počet za uplynulý měsíc se už nemění a dotaz na počet je jedno vyhledání v primárním klíči. Stojí to jednu migraci a volání ve službách, které se musí doplnit u každé nové akce, jež má být placená.
2. **Odvození z existujících dat (zamítnuto).** Bez migrace, počítání z `createdById` a `createdAt` cílů, naplánovaných tréninků a zpráv. Nepočítá úpravy plánu a smazání cíle nebo zprávy zpětně sníží počet za měsíc, za který už mohlo být zaplaceno.
3. **Obecný audit log všech akcí (odloženo).** Řešil by i jiné budoucí potřeby (historie změn plánu), ale pro tarif je zbytečně velký a otevírá otázky retence a osobních údajů.

## Důsledky

- **Nová placená akce se musí zapsat.** Kdo přidá akci, která má klienta aktivovat, musí zavolat `TrainerActivityService.recordWorkOnDog` a přidat test. Seznam akcí je v komentáři té služby.
- **Smazání účtu mění historii.** Když klient smaže účet, zmizí i jeho řádky a počet za minulé měsíce u trenéra klesne. Pro zobrazení aktuálního měsíce to nevadí. Zaplacené měsíce si proto musí simulovaná platba (#393) uložit s částkou, ne ji počítat znovu.
- **Ukončení spolupráce počet nesnižuje.** Práce, která v měsíci proběhla, se počítá i po odebrání sdílení psa.
- **Data před nasazením chybí.** Tabulka začíná prázdná, takže měsíc nasazení počítá jen práci od nasazení.
