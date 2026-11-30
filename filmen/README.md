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
  tester/            klienten, anropsfilen, fullmakten och läsvägen, mot en liggare i en tillfällig mapp: inget anrop
                     lämnar datorn
  .env.local         Runways nyckel (RUNWAY_API_KEY); inte i Git
```

Kommandona körs från repots rot. Allt räknas från roten, ur filernas egen plats: fullmakten och en anropsfils
`"$file:<sökväg>"` är desamma var kommandot än skrivs, och liggaren är huvudkopians också i en arbetskopia.
`../personen/ny_dealer.py` skriver anropen för en persons film (steg 5–6) och kör efterarbetet (steg 7).

## Det betalda anropet

Till Runway går exakt det anropsfilen säger: text, modell, längd och format, bilderna och ibland en referensfilm.
Anropet är en fil `{name, what, endpoint, body, expectCredits}`, där en fil i `body` skrivs `"$file:<sökväg från
repots rot>"`. `node filmen/runway-api.ts place <anrop.json>` lägger anropet, `collect <namn> <fil>` hämtar det
levererade, `task <namn>` frågar om läget och `org` om saldot (de två sista gratis).

- **Anropsfilen** litar klienten inte på. Raden i liggaren byggs av de fem fälten (och `inputSeconds`); en fil som
  sätter något programmet själv skriver (`jakob`, `error`, `cost`, `taskId`, `status` …) vägras, och annat i filen
  (`ut`, `efter`) är skrivarens egna anteckningar. `endpoint` är en av Runways adresser som pristabellen gäller för
  (`PRICED_ENDPOINTS` i `fullmakt.ts`), och nyckeln går aldrig till en annan värd än Runways.
- **Det som skickas** är filer i repot: en bild (PNG, JPEG, WebP, känd på sina första byte) eller en film, som
  klienten mäter med ffprobe innan något laddas upp, vad filen än heter. En adress (`https://`, `runway://`, `data:`),
  en fil utanför repot, en länk ut ur det och allt vars namn börjar med punkt (`.env.local`, `.git`, `.runtime`)
  vägras. `inputSeconds` i en anropsfil är skrivarens egen uppgift om filmernas längd: den kan höja priset, aldrig
  sänka det som mättes.
- **Liggaren** `.runtime/runway-api/ledger.json` (i huvudkopians rot) har anropet innan det skickas, och ett namn tas
  en enda gång. Den är en: en arbetskopia gjord med `git worktree` läser, skriver och låser huvudkopians (`ledgerHome`
  i `liggare.ts`), så dygnet och namnen är gemensamma. Ett anrop utan svar är OSÄKERT och skickas aldrig igen, och
  detsamma gäller ett som Runway svarade på utan att säga om det gick (5xx, eller 200 utan uppdrags-ID): båda räknas
  i agenternas dygn. Bara Runways eget nej (4xx) räknas som inte lagt; ett som vägras före sändningen skriver inget.
- **Reglerna** står i `fullmakt.json` och räknas av `fullmakt.ts`: strömbrytaren, taket per anrop, saldots golv,
  fullmakten (en agent själv högst `askAbove` och inom `perDayCredits` per dygn, räknat ur liggaren; större på hans ja
  med `--jakob`) och pristabellen. Taken hålls mot värsta fallet: tabellen har Runways listpris utan rabatt, en film
  som görs om räknas per påbörjad sekund, och ett anrop som ber om flera bilder eller filmer (`outputCount`) kostar
  så många gånger priset. Golvet hålls under liggarens lås, mot det andra anrop på väg kan dra. Ett anrop som säger
  mindre än tabellens pris, vars modell saknar rad där, eller som skickar en film som raden inte prissätter eller som
  inte går att mäta, vägras; går reglerna inte att läsa läggs inget. `ny_dealer.py` prissätter sina anrop ur samma
  rader.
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
