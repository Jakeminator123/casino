---
name: bestalla-film
description: Använd i blackjack-dealer när en film eller stillbild ska beställas hos Runway - att skriva, lägga och hämta ett betalt anrop (runway-api place, collect, task, org), priset och fullmakten (data/order-policy.json), efterarbetet och provet - eller när ett anrop som vägrades eller föll ska förklaras. Inte granskningen (granska-film) eller en hel ny dealer ur bilder (ny-dealer).
---

# Beställa en film eller stillbild

Kommandon körs från `blackjack-dealer/`. Vilken modell, vilka fält och vad proven har visat: skillen `runway`.

## Ramarna

- **Betalt** är regel 1 i rotens `AGENTS.md`: förbered anropen, säg kostnaden och vänta på hans ja i chatten.
  Huvudagenten lägger dem. Läs saldot först (`node tools/runway-api.ts org`, gratis).
- **En tagning per klipp,** och en ny bara av det som föll. Ett oprövat sätt prövas med ett anrop innan fler görs.
- **Det som återanvänds i ett betalt anrop** (en ankarbild, en styrbild) är först sett och godkänt.
- **Ett anrop som inte svarade är OSÄKERT och läggs aldrig om:** det kan ha gått och kostat. Läs läget med `task`.
- Signerade adresser från Runway skrivs aldrig i repot.

## Anropet

`avatar-auto-pipeline/ny_dealer.py` skriver anropen färdiga (skillen `ny-dealer`). Ett eget prov skrivs som en fil
`{ name, what, endpoint, body, expectCredits }`, där `"$file:<sökväg>"` i `body` laddar upp en fil. Namnet tas en
enda gång.

```text
node tools/runway-api.ts place <anrop.json> [--jakob "<hans ord och datum>"]
node tools/runway-api.ts task <namn>              läget, gratis
node tools/runway-api.ts collect <namn> <fil>     väntar och sparar det levererade
```

- **Priset** står i pristabellen i `data/order-policy.json` (`prices`: en rad per modell, format och kvalitet, med
  källan). Det är listpriset, och en film som görs om räknas per påbörjad sekund: `expectCredits` är minst tabellens
  pris, så anropet får säga mer än Runway till slut drar, aldrig mindre. Ett anrop som säger mindre, eller vars modell
  saknar rad, vägras innan något skickas. En ny modell eller ett nytt format: läs Runways prislista (skillen `runway`)
  och skriv in raden först.
- **En film som skickas med** (`videoUri`, `referenceVideos`) är en del av priset. Är den en fil (`$file:`) mäter
  verktyget längden med ffprobe innan något laddas upp. Är den en adress skriver anropsfilen filmernas längd i
  sekunder i `inputSeconds`, bredvid `expectCredits`. Utan känd längd vägras anropet: inget läggs på ett lägsta pris.
- **Taken** står i samma fil och hålls av verktyget (`tools/order-policy.ts`): strömbrytaren `enabled`, högst
  `maxPerOrder` per anrop och saldots golv `minBalance` gäller alla. En agent lägger själv högst `askAbove` och inom
  agenternas `perDayCredits` per dygn, räknat ur liggaren; ett större anrop går med `--jakob` och hans ord.
- **Liggaren** (`.runtime/runway-api/ledger.json`) har anropet innan det skickas. Ett anrop som vägras före
  sändningen skriver inget och kan läggas igen. Sidan `/studio/bestall/` visar liggaren: varje anrop med pris och dag,
  det som väntar på att hämtas, senast kända saldo och agenternas dag. Den läser bara.

## Efter leveransen

1. **Originalet** sparas där anropets `ut` säger (i en körnings eller ett provs `original/`) och ändras aldrig.
2. **Efterarbetet:** en film i nyckelfärger får dockans takt och läggs på vårt bord med
   `../filmen/efterarbete/i-dockans-takt.ts` och `../filmen/efterarbete/lagg-pa-bord.ts` (verktygens huvud säger hur;
   `ny_dealer.py --steg 7` gör det för en giv).
3. **Granska** (skillen `granska-film`) och visa det som ett prov (skillen `visa-for-jakob`). Den som gjorde en
   underkänd tagning tar bort filen.

## Fällorna

- **Texten:** bilderna säger vem och var, texten bara rörelsen. En handling per film, positivt formulerad, utan
  bildpunkter eller tider, och bara det som syns i klippet.
- **Ett prisbyte:** ett anrop skrivet före bytet säger för lite efter det och vägras; skriv det igen.
