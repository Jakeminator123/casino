# filmen

Från en inspelning av dockan till en film av en person: det betalda anropet till Runway, liggaren över anropen,
fullmakten och efterarbetet. Reglerna för pengarna står i [AGENTS.md](AGENTS.md).

```
filmen/
  METODEN.md         metoden: hur dockans film blir en film av en person, vad det kostar och vad som är visat
  runway-api.ts      klienten, den enda vägen till Runways API: org, place, collect, task
  liggare.ts         liggaren över betalda anrop: läst, skriven hel och låst
  fullmakt.ts        reglerna i kod: taken, fullmakten, pristabellen (rena funktioner)
  fullmakt.json      hans tak, fullmakten och den enda pristabellen
  betalda-anrop.ts   läsvägen bakom studions sida Beställ (GET /api/anrop)
  efterarbete/
    lagg-pa-bord.ts    lägger en filmad dealer på vårt eget bord: klipper ut ur den gröna filmen, `--egen-sko` lägger
                       vår sko, `--docka` byter spårkortet mot vårt eget kort efter dockans tal
    i-dockans-takt.ts  ger en film som en filmmodell gjort ur dockans stillbilder dockans takt (`--takt`)
    plattor/           bordet ensamt och bordet med skon genom livebordets kamera (platta-bord-ensamt.png,
                       platta-bord-med-sko.png): indata som varje film läggs på. Går inte in i Git; receptet för att
                       göra om dem står överst i lagg-pa-bord.ts
  tester/            klienten, fullmakten och läsvägen, mot en liggare i en tillfällig mapp: inget anrop lämnar datorn
  .env.local         Runways nyckel (RUNWAY_API_KEY); inte i Git
```

Kommandona körs från repots rot. Allt räknas från roten, ur filernas egen plats: liggaren, fullmakten och en
anropsfils `"$file:<sökväg>"` är desamma var kommandot än skrivs. `../personen/ny_dealer.py` skriver
anropen för en persons film (steg 5–6) och kör efterarbetet (steg 7).

## Det betalda anropet

Till Runway går exakt det anropsfilen säger: text, modell, längd och format, bilderna och ibland en referensfilm.
Anropet är en fil `{name, what, endpoint, body, expectCredits}`, där en fil i `body` skrivs `"$file:<sökväg från
repots rot>"`; ett anrop som skickar en film som inte är en fil på datorn säger dess längd i `inputSeconds`.
`node filmen/runway-api.ts place <anrop.json>` lägger anropet, `collect <namn> <fil>` hämtar det levererade,
`task <namn>` frågar om läget och `org` om saldot (de två sista gratis).

- **Liggaren** `.runtime/runway-api/ledger.json` (i repots rot) har anropet innan det skickas, och ett namn tas en
  enda gång. Ett anrop utan svar är OSÄKERT och skickas aldrig igen; ett som vägras före sändningen skriver inget.
- **Reglerna** står i `fullmakt.json` och räknas av `fullmakt.ts`: strömbrytaren, taket per anrop, saldots golv,
  fullmakten (en agent själv högst `askAbove` och inom `perDayCredits` per dygn, räknat ur liggaren; större på hans ja
  med `--jakob`) och pristabellen. Taken hålls mot värsta fallet: tabellen har Runways listpris utan rabatt, och en
  film som görs om räknas per påbörjad sekund. Klienten mäter varje film ett anrop skickar med ffprobe innan något
  laddas upp. Ett anrop som säger mindre än tabellens pris, vars modell saknar rad där, eller som skickar en film
  vars längd inte går att veta, vägras; går reglerna inte att läsa läggs inget. `ny_dealer.py` prissätter sina anrop
  ur samma rader.
- **Beställ** i studion visar liggaren (`betalda-anrop.ts`): anropen med pris och dag, senast kända saldo och
  agenternas dag, med samma räkning som klienten. Vägen läser bara, och varken task-id, anropets innehåll eller hans
  ord lämnar servern.
- **Nyckeln** läses ur `filmen/.env.local` och sedan ur rotens `.env.local`. Saknas den säger klienten var den ska
  stå; allt annat än frågorna till Runway går utan den.

## Kortet i filmen

Kortet är ett verkligt kort (`CARD` i `../standarden/space.ts`), med rygg och framsidor ur kortatlasen i
`../dockan/bygge/modeller/bord/kort/`. I dockans film är kortet ett spårkort (gul rygg, röd med vit kant med
`--rygg rod`; vit framsida med turkos ram och märke), så att filmmodellen ser det och efterarbetet hittar det.
Efterarbetet byter det mot vårt eget kort ur dockans tal genom livebordets kamera, med valören
(`efterarbete/lagg-pa-bord.ts --docka`, `--valor H7`).

Görs ett tal igen: Scoutgamings renderer har ett avsiktligt lås som vi inte går förbi, och munnen görs av en egen
körare ur öppen källkod, aldrig med en köpt läppmodell.
