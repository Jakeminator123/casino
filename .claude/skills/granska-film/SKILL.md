---
name: granska-film
description: Använd i casino när en levererad film eller stillbild från Runway ska granskas innan Jakob dömer den, eller när granskarens dom ska föras in i provets proof.json. Gäller rutgranskningen, rapporten och fellistan.
---

# Granska en levererad film

Kommandon körs från repots rot. Granskaren är en underagent som inte beställde filmen. Bedöm bara det du ser
och mäter i rutorna, och var inte generös: kontaktark har kallat filmer lovande som rutorna sedan fällde. Vad Jakob
fäller på och hur domen förs in står i skillen `doma`. Ändra inget i repot: arbeta i en mapp i slasken och ta bort
den efteråt.

## Underlaget

- **Ett anrop ur `ny_dealer.py`:** i provets `original/` ligger anropen (texten och bilderna som gick), dockfilmen och
  `dockans-rutor.json` (vad dockan gör och hur kortet står i varje ruta).
- `node domen/domare/underlag.ts <film>` ger blad, närbilder och mått på skak, ansikte och händer.
- `node domen/domare/kortet-mot-dockan.ts <film> --docka <dockfilmen> --rorelse <original/rorelse.json> --efter <s>`
  (sekunderna filmen ligger efter dockan, som `--steg 7` mäter dem) varnar där filmens kort skiljer sig från dockans i
  samma ögonblick: hud som lyser igenom kortet, kortet blekt, mörkt, borta, för stort eller med ett kort till. Bladen
  (dockan, filmen och det verktyget tog för kortet) hamnar i `slask/domen/domare/<provet>/kortet/`. En varning är
  ingen dom: titta på rutan och rutorna intill i full upplösning. Det ser inte handens grepp, och vid skon, i
  vändningen och där dockans hand döljer kortet mäter det inte (rutorna skrivs ut): de granskas med ögat som förut.
- Rutor räknas från 0. Kortets rygg är röd med vit kant (`--rygg rod`) eller spårkortets gula.

## Metoden

- **Bilderna före filmen:** ankarbilderna mot dockans rutor, led för led på båda armarna. Fäll underlaget om en led
  saknas eller en hand har fel storlek.
- **Dockfilmen före tagningen:** dockans fel blir filmens, så se först vad dockan gör.
- **Full upplösning:** rutorna ut med ffmpeg (PNG). Varje påstående om kortet, fingrarna, vändningen och de första
  och sista 15 rutorna bygger på dem. Skript i filer, aldrig `node -e`; högst två ffmpeg åt gången.

## Det som ses efter

- **Skarvarna:** första och sista rutan mot ankarbilderna (läge, ljus).
- **Kortet ruta för ruta:** när det lämnar skon, greppet, vändningen, landningen. Samma storlek hela vägen (inom
  ±10 %); inget tryck, ingen ljus kant, inget andra kort. Ett kort som rör sig utan en hand, eller vrids mellan stilla
  fingrar, fäller. Ett kort som läggs ned och skjuts längs filten av handen är inget fel.
- **Händerna:** antalet fingrar, anatomin, vad den andra handen gör.
- **Rörelsen:** stopp, frysta rutor, takten mot dockans (`ny_dealer.py --steg 7` mäter likheten).
- **Personen:** ansiktet i första, mittersta och sista rutan, blicken, hur levande han är.

## Rapporten

Först domen på en rad (Bra, Nja eller Inte bra, och "lagbar" om allt som fäller går att laga), sedan fynden i
ordningen ovan med rutor. Märk varje påstående [M] mätt eller [S] sett. Flera tagningar rangordnas.

## Laga

Lagbart: en enda felritad ruta i en film på vårt bord hålls med rutan före
(`filmen/efterarbete/lagg-pa-bord.ts --hall`), och några rutor i början eller slutet klipps bort med ffmpeg. Inte
lagbart: en hands eller kropps rörelse, ett kort som byter storlek, fingrar genom kortet, ansiktet som glider: då görs
en ny tagning. Den lagade kopian är en egen film och granskas på nytt; originalet ändras aldrig.

## Föra in

I provets `proof.json`, i blocket `domare`, som skillen `doma` säger.
