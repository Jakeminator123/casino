# standarden

Måttens enda källa: livebordet som det är mätt ur filmen, och det allt annat i repot läser. Ett mått ändras här, aldrig
i en mapp som läser det.

```
standarden/
  table-live.ts   livebordet: kameran, filten, sargen, skon, lådan, kortplatserna, insatsmärkena och källornas stilar
  space.ts        kortet (63 × 88 mm) och vektorerna
  standard.ts     STANDARD: det som allt som spelar in, redigerar och visar läser; kopierar inga mått. Där står också
                  grundljuset (GRUNDLJUS): dockstudions lampor, som dockan filmas i och scenen lyser bordet med, och
                  dess form (Grundljus, lasGrundljus), som varje rums eget ljus har (../scenen/rum.json, grundljus),
                  och hur mycket ljus ett sådant ger dockan (medelljus: ett rums mot standardens är rummets nivå)
  kameror.ts      kamerorna: livebordets (mätt) och de sex vid spelarnas platser, räknade ur den
  matt.ts         skriver MATT.md ur källorna; `--kolla` säger om den stämmer, `--json` ger samma text som data
  MATT.md         utskriften av alla mått bredvid det som är mätt; ändras aldrig för hand
  tester/         kontrakten som håller standarden mot dem som läser den: standard.test.ts, platserna.test.ts och
                  kortplatser.test.ts (ingen kortplats på skon, lådan, kanten, en ring eller en annan rad)
```

De fyra måttfilerna är rena: de importerar bara varandra och gör ingen I/O, så att webbläsaren läser samma filer som
Node (editorns server och studions server lämnar ut dem under `/standarden/`). `matt.ts` och testerna läser också
dockan (`../dockan/`), mätningen (`../live-bj/data/`), domarna (`../domen/DOMAR.md`) och Blenders utskrift
(`../dockan/bygge/standard.yaml`).

- Skriv om utskriften efter en ändring: `node standarden/matt.ts` (från repots rot). Kontrollen före push prövar den.
- Testerna: `npm test` i repots rot; bara standardens: `node --test standarden/tester/*.test.ts`.

Hit kommer inget mer än det som är ett mått, ett format som allt följer (bilden, bildtakten, filmmodellen: tabellen
nedan) och grundljuset (Jakob 2026-12-02: "en standard för hur ljuset ska vara"; 2026-12-03: "ett dokument som talar om
standarder som dessa"). Blenders utskrift `standard.yaml` ligger hos bygget som läser den
(`../dockan/bygge/`) och skrivs ur måtten här.

## Format och koordinater

| Vad | Värde | Källa |
| --- | --- | --- |
| Standardens bild (dockfilm, stillbild, efterarbete) | 1728 × 972 | `bild` i `standard.ts` (`LIVE_CAMERA.film` i `table-live.ts`) |
| Bildtakt, dockan | dockans rörelser och editorns egna filmer: 30 bilder/s | `fps` i rörelsen (`FPS` i `../dockan/verktyg/lyft/smasaker.ts`); `Part.fps` i `../scenen/film.ts` |
| Bildtakt, filmen | 24 bilder/s, filmmodellens: Kling 4 ger 24, och dockans film som skickas till den spelas in i 24 (`titta.ts --bildtakt 24`: rutorna jämnt från tagningens början till dess slut, båda exakta, en ruta i 30 högst 0,02 s från närmaste i 24). I 30 följer Kling dockans film ruta för ruta, och vart fjärde steg blir dubbelt så långt: ett jämnt hack (mätt 2026-12-03) | mätningen i skillen `runway` (`../.claude/skills/runway/SKILL.md`); `REF_FPS` i `../personen/ny_dealer.py` och `../personen/rundfilm.py`, som spelar in tagningen i 30 och i 24 och skär referensfilmerna ur den i 24; `bildtakt` i `../dockan/editor/editor.ts` spelaIn |
| Filmmodellen | Kling 4 (`kling_4`), 1080p som förval och 720p på val. En film av en annan modell eller i en annan upplösning är en annan klass och aldrig variant till ett klipp i en annan | `KLING_VAL` i `../personen/ny_dealer.py`; `klassAv` i `../lagret/filmregister.ts` |
| Bordskanten | dealerkantens mitt (`LIVE.edge`), i bilden den rad där kameran ser den | `setupCamera` i `../scenen/geometri.ts` |
| Grönt | ingen fast färg: efterarbetet mäter det gröna i varje ruta; scenen nycklar ingenting | `../filmen/efterarbete/lagg-pa-bord.ts` |

Bildpixlar räknas från övre vänstra hörnet med y nedåt; normaliserad bildrymd har `u` åt höger och `v` uppåt i `[0,1]`.
Originalmätningar och referenshashar bevaras; en adapter konverterar vid en uttrycklig systemgräns. Rutor räknas från
0, ark och filnamn från 1.

## Livebordet

Ett riktigt livebord mätt på film i `../live-bj/` och kopierat hit, så att inget läser `../live-bj/` när det körs.
Måtten står i `table-live.ts` (`LIVE`, `LIVE_CAMERA`), kortet och vektorerna i `space.ts`, och `STANDARD` i
`standard.ts` är det som allt som spelar in, redigerar och visar läser; den kopierar inga mått. Varje tal säger hur
säkert det är (mätt, skattat, slutlett, antaget). Talen står utskrivna i `MATT.md`, och `tester/standard.test.ts`
håller dem.

| Del | Vad | Källa |
| --- | --- | --- |
| Världen | livebordets linsvärld i meter: x mot bildens höger (dealerns vänster), y upp med filten på 0, z mot spelarna, kameran rakt över origo | `table-live.ts` |
| Kameran | brännvidd, lutning nedåt, rullning och höjd över filten, mätta ur korten på filten; bilden 1728 × 972 | `LIVE_CAMERA`, `liveFrame`, `liveSee`, `liveOnFelt` |
| Bordet | en halvcirkel med rak kant mot dealern; rullen runt bågen och längs kanten mot dealern, och hyllan bakom kanten vid dealerns höger | `LIVE.felt`, `LIVE.rail`, `LIVE.shelf`; `STANDARD.bord` |
| Kortet | ett verkligt kort, 63 × 88 mm, 0,3 mm tjockt, hörn 3,5 mm | `CARD` i `space.ts` |
| Kortplatserna | sju per plats och sju för dealern, i meter med sin vinkel: mätta där filmen har nog med kort som låg stilla, annars spegelbilden av platsen mitt emot (första kortet på plats 5 och 6) eller regeln, ett steg från kortet före (2,9 cm åt spelarens höger, 3,8 cm in mot dealern; dealerns 6,7 cm bredvid varandra). Där steget går in i skon, den klara biten, lådan, kanten, en ring, dealerns kort, en annan rad eller bakom skon för armen viker raden. Varje plats säger varifrån den kommer (`turnFrom`). Plats 1 närmast skon (dealerns vänster, bildens höger) och medurs till plats 7 | `LIVE.cards`, `LIVE.cardRule`, `liveMidline`, `liveCardBlocked`; `STANDARD.kortplatser()`, `liveCardHeading` |
| Insatserna | de mätta insatsmärkena, och våra ringar kring dem | `LIVE.betMarks`; `BET` i `standard.ts` |
| Skon, lådan och den lösa biten | en klar sko, en klar låda för använda kort vid dealerns höger och en lös klar bit framför skon; ingen markerbricka | `LIVE.shoe`, `liveShoePose`, `liveShoeCard`; `LIVE.box`, `liveBox`; `LIVE.clearPiece` |
| Dealern | hur de två källorna sitter (axlarna, axelbredden, ögonens höjd), en per källa (`danilo`, `frasse`) | `LIVE.dealer` |
| Dockan | grunddockan, och persondockorna som är den skalad efter en person | `GRUND` och `LIVE_DOLLS` i `../dockan/kropp/doll.ts`; `STANDARD.dockor` |

**Vem följer den:** dockans rörelser och editorn i `../dockan/`, inspelningen och varje film, bordet i Blender
(`../dockan/bygge/standard.yaml`, skriven ur måtten av `gen_standard.py` där) och 3D-scenen
(`../scenen/geometri.ts`, `bord.ts` och `sko-och-lada.ts`).

Två lager: **standarden** är de fasta måtten ovan, som dockan, inspelningen, scenens grund och varje film utgår från;
**utseendet** (rum, duk och filtfärg, bordets storlek, ljuset, kamerans flytt) läggs ovanpå i `../scenen/` och ändrar
aldrig måtten.
