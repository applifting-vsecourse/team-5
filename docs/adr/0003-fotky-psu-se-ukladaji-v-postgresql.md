# ADR 0003: Fotky psů se ukládají v PostgreSQL

## Stav

Navrženo, 2026-12-03. Z nálezu BE-2 v [Code review #1 — backend (#289)](https://github.com/applifting-vsecourse/team-5/issues/289), story [#294](https://github.com/applifting-vsecourse/team-5/issues/294). Po potvrzení týmem s PO se přepne na _Přijato_.

## Kontext

Profilová fotka psa (#54) se po nahrání převede na WebP 500×500 (zhruba 20–60 kB) a dosud se ukládala jako soubor do `apps/backend/uploads` na disku kontejneru. Backend ji servíroval přes `express.static` na `/uploads` a `/api/uploads`.

- Staging nasazuje Coolify z image v registry a kontejner **nemá persistentní volume**. Každý deploy fotky smazal a v DB zůstaly neplatné `photoUrl`.
- Statická cesta fotky vydávala **komukoli s odkazem**, bez přihlášení a bez kontroly přístupu k psovi.
- Mazání souboru při smazání psa nebo účtu běželo mimo transakci databáze. Chyba při mazání nechala osiřelý soubor.

## Rozhodnutí

Fotka se ukládá **do PostgreSQL jako `Bytes`** v samostatné tabulce `DogPhoto` (`dog_photo`).

- `DogPhoto` má klíč `dogId`, data WebP, `mimeType` a `etag` (hash obsahu). S psem je spojená `onDelete: Cascade`, takže smazání psa nebo účtu smaže i fotku ve stejné transakci.
- Samostatná tabulka, aby běžné dotazy na psy nenačítaly data obrázku.
- `Dog.photoUrl` zůstává a drží cestu relativní k API: `/dogs/<id>/photo?v=<etag>`. Ukládá se ve stejné transakci jako data fotky. Ostatní moduly (klienti trenéra apod.) ho čtou beze změny.
- Fotku vrací `GET /api/dogs/:id/photo` se stejnými pravidly přístupu jako čtení psa: majitel, nebo trenér, se kterým je aktivní pes sdílený. Jinak 404.
- Odpověď má `Cache-Control: private, max-age=31536000, immutable` a `ETag`. Nová fotka mění `v` v URL, takže dlouhá cache je bezpečná. `private`, protože fotka není veřejná.
- Validace nahrávání (magic bytes, HEIC, limit velikosti a pixelů, převod na WebP 500×500) se nemění.

## Zvažované možnosti

1. **PostgreSQL `Bytes` (zvoleno).** Žádná nová infrastruktura ani tajné klíče. Fotky se zálohují s databází, mazání je transakční a přístup jde kontrolovat. Stejné chování lokálně, v CI i na stagingu. Cenou je růst databáze (~40 kB na psa, tedy ~40 MB na 1 000 psů) a to, že každý obrázek prochází Node. Z velké části to vyrovná cache v prohlížeči.
2. **Externí S3/R2 úložiště (zamítnuto).** Škáluje a uleví backendu, ale potřebuje bucket a přístupové klíče v Coolify a GitHub secrets, MinIO pro lokální vývoj a CI a řešení osiřelých objektů, protože mazání není v transakci s databází. Veřejný bucket by zachoval dnešní „kdokoli s odkazem“, presigned URL zas komplikují cache. Na náhledy 500×500 je to zbytečně složité.
3. **Persistentní volume na stagingu (zamítnuto).** Nejmenší změna v kódu (`UPLOADS_DIR` už existoval), ale závisí na ruční konfiguraci serveru mimo repozitář, funguje jen na jednom uzlu, nezálohuje se s databází a nechává veřejnou statickou cestu.

## Důsledky

- **Jednorázová migrace** vynulovala `photoUrl` všech psů se starou diskovou cestou (`/uploads/…`). Na stagingu soubory po deployi stejně neexistovaly. Lokálně se fotky musí nahrát znovu.
- **`photoUrl` je cesta relativní k API**, ne k webu. Frontend ji skládá s `VITE_API_URL` (`resolvePhotoUrl`). Obrázek se načítá s cookie session, proto frontend a API musí být na stejném webu (same-site), jak je dnes lokálně i na stagingu.
- **Zálohy a dumpy databáze jsou větší** o velikost fotek.
- **Videa nebo více fotek k psovi** by tento model neunesl. Až přijdou, nové ADR zváží objektové úložiště (možnost 2) a toto nahradí.
