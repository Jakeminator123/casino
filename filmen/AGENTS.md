# filmen

Rotens [AGENTS.md](../AGENTS.md) gäller; här står bara det som är eget för den här mappen: pengarna.

## Betalt

- **Ett betalt anrop är en anropsfil** som läggs med `node filmen/runway-api.ts place <anrop.json>` från repots rot
  (skillen `bestalla-film`). Det finns ingen annan väg till Runways API.
- **Fullmakten** (Jakob 2026-11-25: "Alla agenter har en rimlig fullmakt för budget och beställningar som inte ska
  vara hårt satt mer än att 'stora' beställningar ska valideras med mig") står med taken och pristabellen i
  [fullmakt.json](fullmakt.json) och hålls av verktyget: en agent lägger själv ett anrop på högst `askAbove`
  krediter och inom `perDayCredits` per dygn, räknat ur liggaren med varje anrop till minst priset det lades för; ett
  större bara på hans ja i chatten (`place --jakob "<hans ord och datum>"`). Talen i filen ändrar bara han, och det är
  huvudkopians fil som gäller, också för ett anrop från en arbetskopia.
- **Bara huvudagenten lägger anrop.** En underagent förbereder dem och säger kostnaden.
- **Hyrda maskiner (RunPod)** har sin strömbrytare i samma fil, blocket `runpod`: `enabled` (av: inget verktyg hyr en
  maskin) och `maxPerHour` (det högsta en maskin får kosta i timmen). Bara han ändrar dem; `runpod.ts` håller dem.
- **Anropsfilen säger bara anropet:** `name`, `what`, `endpoint`, `body`, `expectCredits`. Det programmet själv skriver i
  liggaren (hans ja, svaret, kostnaden) går inte att sätta där, och allt anropet skickar är bilder och filmer i ett prov
  eller en persons mappar (`"$file:<sökväg>"`), som verktyget ser och mäter innan något går: aldrig en adress, en
  nyckelfil eller något utanför, och aldrig något ur filmen av livebordet (`live-bj/`) eller hans foton (`private/`),
  inte genom en länk och inte med hans ja (rotens regel 3).
- **Liggaren** (`.runtime/runway-api/ledger.json` i huvudkopians rot, inte i Git) har varje anrop innan det skickas. Det
  finns en enda: en arbetskopia (`git worktree`) räknar mot huvudkopians, så dygnet är ett. Den rättas aldrig för hand.
  Ett anrop utan svar, eller med ett svar som inte säger om det gick, är OSÄKERT: det räknas som lagt och skickas
  aldrig igen.
- **Nyckeln** står i `filmen/.env.local` (eller i rotens `.env.local`), som Git ignorerar; den skrivs aldrig ut.
  Kontot som används när inget nämns står i `fullmakt.json` (`profile`: `casino`, som är Croupier, eller `scoutgaming`; bara han ändrar det).
  Ett enskilt anrop väljer konto med `node filmen/runway-api.ts --profil scoutgaming org` eller `--profil scoutgaming place <anrop.json>`.
  Det andra kontots nyckel heter `RUNWAY_API_KEY_ANDRA` i samma nyckelfil: den hör till det andra projektet på Runways utvecklarsida (Scoutgaming), och den första (`RUNWAY_API_KEY`) till Croupier.
  Den kan också stå som `RUNWAY_API_KEY` i huvudkopians ignorerade `filmen/.env.scoutgaming`. Kontot ärver aldrig det förstas nyckel och har egna tillfälliga uppladdningar.
  Båda kontona delar liggare, ordernamn och dygnsram. `task` och `collect` använder automatiskt kontot som beställde filmen.
  Signerade adresser från Runway skrivs aldrig i repot.
