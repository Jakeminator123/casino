# filmen

Rotens [AGENTS.md](../AGENTS.md) gäller; här står bara det som är eget för den här mappen: pengarna.

## Betalt

- **Ett betalt anrop är en anropsfil** som läggs med `node filmen/runway-api.ts place <anrop.json>` från repots rot
  (skillen `bestalla-film`). Det finns ingen annan väg till Runways API.
- **Fullmakten** (Jakob 2026-11-25: "Alla agenter har en rimlig fullmakt för budget och beställningar som inte ska
  vara hårt satt mer än att 'stora' beställningar ska valideras med mig") står med taken och pristabellen i
  [fullmakt.json](fullmakt.json) och hålls av verktyget: en agent lägger själv ett anrop på högst `askAbove`
  krediter och inom `perDayCredits` per dygn, räknat ur liggaren; ett större bara på hans ja i chatten
  (`place --jakob "<hans ord och datum>"`). Talen i filen ändrar bara han.
- **Bara huvudagenten lägger anrop.** En underagent förbereder dem och säger kostnaden.
- **Liggaren** (`.runtime/runway-api/ledger.json` i repots rot, inte i Git) har varje anrop innan det skickas. Den
  rättas aldrig för hand. Ett anrop utan svar är OSÄKERT och skickas aldrig igen.
- **Nyckeln** står i `filmen/.env.local` (eller i rotens `.env.local`), som Git ignorerar; den skrivs aldrig ut.
  Signerade adresser från Runway skrivs aldrig i repot.
