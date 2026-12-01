---
name: granska-rorelse
description: Använd i casino när en av grunddockans lyfta rörelser ska granskas eller rättas - en giv till en plats, handbytet, vägen till skon och hem, en väntan - om fingrarna och kortet hänger ihop, om händer, armar, huvud och blick följer källan. Verktygen lyft-kolla.ts, lyft-till-docka.ts, titta.ts och kropp-kolla.ts i dockan/verktyg/.
---

# Granska en av dockans rörelser

Två mått: vad dockan gör prövas mot källan i samma ögonblick, hur det ser ut mot `domen/DOMAR.md`. Sökvägar
räknas från casino-roten, och kommandona körs därifrån; verktygens huvud säger varje flagga.

## Rörelserna

En fil per rörelse i `dockan/rorelser/`, med källan sist i namnet (`danilo`, `frasse`). En persondocka
har samma filer med sitt namn i stället för `grund`. Granska grunddockan med ögat; persondockorna prövas bara i tal
(testerna och kroppsprovet) och finslipas aldrig för sig. Ett fel som bara syns hos en persondocka rättas i
grunddockans rörelse eller i koden som skalar den (`domen/DOMAR.md`, 2026-12-01).

| Fil | Rörelsen | Ankarena |
| --- | --- | --- |
| `lyft-grund-till-bytet-<källa>` | kortet ur skon till handbytet | A2.3 → A2M |
| `lyft-grund-bytet-p<n>-<källa>`, `-bytet-p<n>c2-<källa>` | bytet till kort 1 eller 2 på plats n, och handen hem | A2M → A2.3 |
| `lyft-grund-p<n>-<källa>`, `-p<n>c2-<källa>` | hela given | A2.3 → A2.3 |
| `lyft-grund-hem-till-skon-p<n>[c2]-<källa>` | svans: från rutan där handen lämnar kortet hem med källans vridning | A3PnCm → A2.3 |
| `lyft-grund-hem-till-bytet-p<n>[c2]-<källa>` | svans: från samma ruta direkt till nästa handbyte | A3PnCm → A2M |
| `lyft-grund-hem-till-vilan-p<n>[c2]-<källa>` | svans: från samma ruta direkt hem till vilan, vänstern från skon samtidigt, kortet kvar på platsen | A3PnCm → A1 |
| `lyft-grund-till-skon`, `lyft-grund-hem` | ur vilan till skon och tillbaka (vårt eget) | A1 ↔ A2.3 |
| `lyft-grund-vantan-<källa>-<n>` | en väntan i vilan: händerna ligger på filten och lever lite (handleden källans, fingrarna våra) | A1 |
| `lyft-grund-vila-<källa>-<n>` | en kort slinga genom vilan: ett stycke ur en väntan med en egen gest i händerna; n 1–3 de små (0,8–1,8 s), n 4–5 de större (1,1–2,0 s), där händerna gör mer och kommer tillbaka | A1 |

`samling-grund.json` säger standardgiven (Danilos, förvalet för varje kortplats utom där `varfor` säger annat; Frasses är
en variant, `--kalla frasse` i `titta.ts`), och `made` i filen hur rörelsen är gjord. Filerna skrivs
aldrig för hand: `dockan/verktyg/lyft-till-docka.ts` gör dem ur lyften i `live-bj/data/lyft/`, med sina delar i
`dockan/verktyg/lyft/` (vad som bor var står överst i verktyget). Ett fel rättas där eller i lyftet
(`live-bj/verktyg/lyft.py`), och rörelserna görs om med `node dockan/verktyg/lyft-till-docka.ts --alla`. Den som gör
om dem är ensam om det.

En svans är en egen fil bredvid sin giv, som står orörd: första rutan är givens ruta där handen står stillast vid kortet
(samlingens `svansar` `ruta`, mellan givens `made.times.ligger` och `vila`), tal för tal och i givens fart
(`tester/svansar.test.ts`). `samling-grund.json` (`svansar`) säger vilka varje kortplats har, och mönstret som väljer
står i `dockan/kropp/svans.ts`. `lyft-kolla.ts` säger handens vridning per ruta för varje rörelse; i en svans är dess
rader "mer än dealerns" mätta mot fel stycke av filmen (svansens lyft är givens lyft från samma ruta). "Höger axel rör
sig mer än dealerns" står på de flesta direkt-svansar: lyftets axel rör sig inte i djupled, men dockans dras tillbaka
30–160 mm från givens hållning över bordet. Hur långt, från vilken ruta och hur fort står i `made.hogern.axeln`, och
`axelFramMm` säger hur långt axeln ändå sköts fram mot handen (över ett par cm drogs den sedan med i handens fart).

Händernas form i en giv är inte lyftets: den är ställningarna satta för hand i `dockan/kropp/handstallningar.ts`
(vänstern vid skon, skjuter, lämnar, släpper, hem; högern väntar, tar, bär, vänder, faller, lägger), med kortets plats i
handen. Ser en hand fel ut i bytet rättas ställningens tal där, en gång för alla givar och dockor: `node
dockan/verktyg/stallning.ts <R|L> <namn>` visar lederna och hur långt varje fingertopp är från kortet (`--gir` prövar
kortets vinkel i handen, `--kalla frasse` en källas variant), sedan görs rörelserna om.

## Gången

1. **Mät:** `node dockan/verktyg/lyft-kolla.ts dockan/rorelser/<rörelse>.json` (utan filer alla). Raden SPÄRR säger det som inte får finnas. Kroppen: `node dockan/verktyg/kropp-kolla.ts --plats <n>` säger
   var modellens axlar, armbågar och handleder hoppar, och `node dockan/verktyg/kropp-prov.ts --docka <docka>` om
   rörelserna håller för dockans kropp (armbågen hoppar, handen når inte, armen i bålen, handleden knäckt), i ord.
2. **Titta:** `node dockan/verktyg/titta.ts --plats <n> --ut slask/dockan/granska-<rörelse> --kamera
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
- **Handbytet som källans:** kortet glider plant till högerns fingertoppar, lyfts först i bytet, högern tar det mellan
  pekfingrets och tummens toppar och bär det inne i en lös näve; ingen hand har utsträckta eller pekande fingrar.
  (Talen i `DOMAR.md` är de två spårade givarnas.)
- **Greppet:** kortet hålls eller glider under ett finger; aldrig löst bredvid handen, och inget finger genom det.
- **Vändningen:** en gång, i handen; kortet byter aldrig sida mellan två rutor.
- **Landningen:** kortet läggs plant före platsen och skjuts dit av handen; det flyttas aldrig utan att handen
  skjuter det.
- **Händerna och armarna:** på filten, inte i den; i ingen rörelse genom rullen vid hans kant, också inte på vägen hem
  efter ett kort nära honom (raden "i rullen vid hans kant" i `lyft-kolla.ts`, spärr över 1 mm i alla rörelser; i vilan
  ligger underarmen an); underarmarna över bordets kant; vänstern lågt och rakt tillbaka
  till skon; ingen hand stel eller i luften. Armbågen väljs i bygget för hela rörelsen (`armbagensVag`), och editorn
  ändrar den inte: en armbåge som ser fel ut rättas där, i vad den kostar (`TAL`), inte ruta för ruta.
- **Huvudet och blicken** som källans i samma ruta; bålen lutar inte mer än räckvidden kräver.
