---
name: granska-rorelse
description: Använd i casino när en av grunddockans lyfta rörelser ska granskas eller rättas - en giv till en plats, handbytet, vägen till skon och hem, en väntan - om fingrarna och kortet hänger ihop, om händer, armar, huvud och blick följer källan. Verktygen lyft-kolla.ts och lyft-till-docka.ts i blackjack-dealer/dealer3d/tools/, och titta.ts och kropp.ts i standarddocka/verktyg/.
---

# Granska en av dockans rörelser

Två mått: vad dockan gör prövas mot källan i samma ögonblick, hur det ser ut mot `standarddocka/DOMAR.md`. Sökvägar
räknas från casino-roten; verktygens huvud säger varje flagga.

## Rörelserna

En fil per rörelse i `blackjack-dealer/dealer3d/data/`, med källan sist i namnet (`danilo`, `frasse`). En persondocka
har samma filer med sitt namn i stället för `grund`.

| Fil | Rörelsen | Ankarena |
| --- | --- | --- |
| `lyft-grund-till-bytet-<källa>` | kortet ur skon till handbytet | A2.3 → A2M |
| `lyft-grund-bytet-p<n>-<källa>`, `-bytet-p<n>c2-<källa>` | bytet till kort 1 eller 2 på plats n, och handen hem | A2M → A2.3 |
| `lyft-grund-p<n>-<källa>`, `-p<n>c2-<källa>` | hela given | A2.3 → A2.3 |
| `lyft-grund-till-skon`, `lyft-grund-hem` | ur vilan till skon och tillbaka (vårt eget) | A1 ↔ A2.3 |
| `lyft-grund-vantan-<källa>-<n>` | en väntan i vilan | A1 |

`samling-grund.json` säger förvald källa per kortplats, och `made` i filen hur rörelsen är gjord. Filerna skrivs
aldrig för hand: `blackjack-dealer/dealer3d/tools/lyft-till-docka.ts` gör dem ur lyften i `live-bj/data/lyft/`. Ett
fel rättas där eller i lyftet (`live-bj/verktyg/lyft.py`), och rörelserna görs om med `node
dealer3d/tools/lyft-till-docka.ts --alla` från `blackjack-dealer/`. Den som gör om dem är ensam om det.

## Gången

1. **Mät:** `node dealer3d/tools/lyft-kolla.ts dealer3d/data/<rörelse>.json` (från `blackjack-dealer/`; utan filer
   alla). Raden SPÄRR säger det som inte får finnas. Kroppen: `node standarddocka/verktyg/kropp.ts --plats <n>` säger
   var modellens axlar, armbågar och handleder hoppar.
2. **Titta:** `node standarddocka/verktyg/titta.ts --plats <n> --ut slask/standarddocka/granska-<rörelse> --kamera
   spel,sida --tider <sekunder>` (`--giv <rörelse>` för en annan än platsens förval, `--sekvens` för flera efter
   varandra). Fingrarna och greppet syns bara i närbild: kamerorna `narahoger`, `naravanster`, `narakort` och
   `naraansikte`. Högst ett dussin bilder per körning: verktyget väntar på det delade låset.
3. **Jämför med källan** i samma ruta (arken i `live-bj/rutor/`, sidan Spegla). Ett tal är ingen dom: ett finger 3 mm
   "i kortet" kan vara ett grepp som ser rätt ut, och en rörelse utan märkningar kan se stel ut.
4. **Rätta orsaken,** gör om rörelserna, mät och titta igen. Blev det inte bättre tas ändringen bort.
5. **Rapportera** per fynd: ruta eller sekund, vad som är fel, belägget, och "rättat" eller "kräver". Ta bort din mapp
   i slasken.

## Vad som granskas

- **Skarvarna:** slutet av en rörelse är samma ställning och samma fart som början av nästa (`lyft-kolla.ts
  --skarvar grund`).
- **Handbytet som källans:** kortet glider plant till högerns fingertoppar, lyfts först i bytet, och högern bär det
  under handen. (Talen i `DOMAR.md` är de två spårade givarnas.)
- **Greppet:** kortet hålls eller glider under ett finger; aldrig löst bredvid handen, och inget finger genom det.
- **Vändningen:** en gång, i handen; kortet byter aldrig sida mellan två rutor.
- **Landningen:** kortet läggs plant före platsen och skjuts dit av handen; det flyttas aldrig utan att handen
  skjuter det.
- **Händerna och armarna:** på filten, inte i den; underarmarna över bordets kant; vänstern lågt och rakt tillbaka
  till skon; ingen hand stel eller i luften.
- **Huvudet och blicken** som källans i samma ruta; bålen lutar inte mer än räckvidden kräver.
