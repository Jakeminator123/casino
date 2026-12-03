---
name: bestalla-film
description: Använd i casino när en film eller stillbild ska beställas hos Runway - att skriva, lägga och hämta ett betalt anrop (runway-api place, collect, task, org), priset och fullmakten (filmen/fullmakt.json), efterarbetet och provet - eller när ett anrop som vägrades eller föll ska förklaras. Inte granskningen (granska-film) eller en hel ny dealer ur bilder (ny-dealer).
---

# Beställa en film eller stillbild

Kommandon körs från repots rot. Vilken modell, vilka fält och vad proven har visat: skillen `runway`.

## Ramarna

- **Betalt** är regel 1 i rotens `AGENTS.md`: ett anrop inom fullmakten (`filmen/fullmakt.json`) lägger du själv och
  säger kostnaden efteråt; ett större förbereder du, säger kostnaden och väntar på hans ja i chatten.
  Huvudagenten lägger dem. Läs saldot först (`node filmen/runway-api.ts org`, gratis).
- **En tagning per klipp,** och en ny bara av det som föll. Ett oprövat sätt prövas med ett anrop innan fler görs.
- **Det som återanvänds i ett betalt anrop** (en ankarbild, en styrbild) är först sett och godkänt.
- **Ett anrop som inte svarade är OSÄKERT och läggs aldrig om:** det kan ha gått och kostat. Läs läget med `task`.
- Signerade adresser från Runway skrivs aldrig i repot.

## Anropet

`personen/ny_dealer.py` skriver anropen färdiga (skillen `ny-dealer`). Ett eget prov skrivs som en fil
`{ name, what, endpoint, body, expectCredits }`, där `"$file:<sökväg från repots rot>"` i `body` laddar upp en fil.
Namnet tas en enda gång. Filen säger bara anropet: det programmet skriver i liggaren (`jakob`, `error`, `cost`,
`taskId`, `status` …) vägras där, och hans ja ges med `--jakob`. `endpoint` är en av adresserna pristabellen gäller för
(`/v1/text_to_image`, `/v1/image_to_video`, `/v1/text_to_video`, `/v1/video_to_video`, `/v1/character_performance`,
`/v1/video_upscale` för uppskalningen; skillen `runway` säger dess fält och pris).

```text
node filmen/runway-api.ts place <anrop.json> [--jakob "<hans ord och datum>"]
node filmen/runway-api.ts task <namn>              läget, gratis
node filmen/runway-api.ts collect <namn> <fil>     väntar och sparar det levererade (flera: <fil>, <namn>-2.<ändelse> …)
```

- **Priset** står i pristabellen i `filmen/fullmakt.json` (`prices`: en rad per modell, format och kvalitet, med
  källan). Det är listpriset, och en film som görs om räknas per påbörjad sekund: `expectCredits` är minst tabellens
  pris, så anropet får säga mer än Runway till slut drar, aldrig mindre. Flera bilder eller filmer i ett anrop
  (`outputCount`) kostar så många gånger priset. Ett anrop som säger mindre, eller vars modell saknar rad, vägras
  innan något skickas. En ny modell eller ett nytt format: läs Runways prislista (skillen `runway`) och skriv in
  raden först.
- **Allt som skickas är filer i ett prov eller en persons mappar** (`$file:` under `domen/prov/`, `personen/bilder/`
  eller `personen/korningar/`): en bild (PNG, JPEG, WebP) eller en film. En adress (`https://`, `runway://`), en fil
  någon annanstans, allt vars namn börjar med punkt (`.env.local`) och allt ur filmen av livebordet (`live-bj/`) eller
  hans foton (`private/`) vägras, också genom en länk eller en hård länk och också med `--jakob`: lägg filen i provets
  `original/` och ange den. En film som skickas med är en del av priset, och verktyget mäter den med ffprobe innan
  något laddas upp, vad filen än heter. `inputSeconds` i anropsfilen (`ny_dealer.py` skriver det) kan höja priset,
  aldrig sänka det som mättes. En film som inte går att mäta vägras: inget läggs på ett lägsta pris.
- **Fälten i `body`** ska vara kända av pristabellen (`BODY_FIELDS` i `filmen/fullmakt.ts`): ett fält som kan ändra
  vad Runway drar men som tabellen inte vet något om (`mode`, `draft`, `seed` …) vägras tills det är inskrivet där med
  vad prislistan säger.
- **Taken** står i samma fil och hålls av verktyget (`filmen/fullmakt.ts`): strömbrytaren `enabled`, högst
  `maxPerOrder` per anrop och saldots golv `minBalance` gäller alla. En agent lägger själv högst `askAbove` och inom
  agenternas `perDayCredits` per dygn, räknat ur liggaren; ett större anrop går med `--jakob` och hans ord.
- **Agenternas dygn** räknar varje anrop till minst priset det lades för (`expectCredits`), också sedan det är hämtat:
  `collect` skriver bara Runways eget tal som kostnad, aldrig saldots skillnad. Taken och tabellen är huvudkopians
  `fullmakt.json`, också från en arbetskopia.
- **Liggaren** (`.runtime/runway-api/ledger.json` i huvudkopian; en arbetskopia räknar mot samma) har anropet innan det
  skickas. Ett anrop som vägras före sändningen skriver inget och kan läggas igen. Svarar Runway 5xx, eller 200 utan
  uppdrags-ID, är anropet OSÄKERT som ett utan svar: det räknas i dygnet och läggs inte om. Sidan `/studio/bestall/` visar liggaren: varje anrop med pris och dag,
  det som väntar på att hämtas, senast kända saldo och agenternas dag. Den läser bara.

## Efter leveransen

1. **Originalet** sparas där anropets `ut` säger (i en körnings eller ett provs `original/`) och ändras aldrig.
2. **Efterarbetet:** en film i nyckelfärger får dockans takt och läggs på vårt bord med
   `filmen/efterarbete/i-dockans-takt.ts` och `filmen/efterarbete/lagg-pa-bord.ts` (verktygens huvud säger hur;
   `ny_dealer.py --steg 7` gör det för en giv).
3. **Spela upp och visa filmen** i Granska (skillen `visa-for-jakob`). Vid ett synligt fel hjälper `granska-film` att hitta orsaken.

## Fällorna

- **Texten:** bilderna säger vem och var, texten bara rörelsen. En handling per film, positivt formulerad, utan
  bildpunkter eller tider, och bara det som syns i klippet.
- **Ett prisbyte:** ett anrop skrivet före bytet säger för lite efter det och vägras; skriv det igen.
