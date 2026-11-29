# new_docka – dockorna

Dockorna som de byggs i dag. Reglerna står i `AGENTS.md`, mapparna och kommandona i `README-SV.md`, och varje väg att
bygga en docka i `VAGAR.md`. Måtten har en källa, koden i `../standarden` och `../dockan/kropp`; `scen/standard.yaml` är de talen i
Blenders koordinater. Avsnittens nummer står kvar, eftersom koden och `vagar.json` hänvisar till dem.

## 1–3. Syfte, mappar och vägar

Dockan är grunden och filmen ett lager ovanpå: **rörelsen ska redan stämma i 3D**, genom livebordets kamera, innan en
filmmodell gör dockans film till en film av en person. För en namngiven dealer: börja med dockan för proportioner och
skelett, och använd fotostegen bara för ansikte, hud och kläder, aldrig för att byta skelett.

---

## 4. Koordinatsystem

Allt i Blender och i `standard.yaml` är **meter, Z upp, högerhänt**:

| | Värde |
| --- | --- |
| Origo | Golvet rakt under dealerkantens mitt (`LIVE.edge` i `standarden/table-live.ts`) |
| +X | Dealerns vänster = bildens höger sett från spelarna (samma x som livebordets linsvärld) |
| +Y | Bakåt, från spelarna mot dealerns rygg; spelarna står på −Y, och Blenders Front-vy ser dealern framifrån |
| +Z | Upp; filten på 0,95 m (`LIVE.floor`, slutlett) |
| Bordets (x, s) | X = x, Y = −s; s = 0 är dealerkanten och ökar mot spelarna |
| Yaw | Grader moturs sett ovanifrån, 0 = längs +X |

Från livebordets linsvärld (three.js, Y upp, kameran i (0, h, 0) mot −z): `X = x`, `Y = −(z + 1,5375)`, `Z = y + 0,95`,
och riktningar `(x, −z, y)`. Koden är `gemensamt/riggverktyg.py` (`Ram`).

---

## 5. Mått och standarder

Varje tal i `scen/standard.yaml` har `# källa: fil (namn)` eller `# antaget:` med motivering, och **koden vinner**;
talen står bredvid det som är mätt på filmen i `../standarden/MATT.md`. Det Blender lägger till som är vårt eget och antaget
(sargen, benen, färgerna, vår markerbricka som livebordet inte har, stolen, kamerorna utöver `film`) står i
`gen_standard.py`.

---

## 6. Dockorna

Dockorna har **100 % identiskt skelett och samma bennamn**, så att varje rörelse går på varje docka, och samma grund:
mannen. Motor: **MPFB 2** (CC0) med Mixamo-namnat skelett, namn utan `mixamorig:`-prefix, `neck` med litet n.

- **Mannen** (`--kon man`, bara som figuren `verktyg/mat_figur.py` mäter en person bredvid): MPFB:s kropp för en man på
  1,75 m, flyttad till medlet i ANSUR II där den avviker. Talen och källorna står i `MATT` i `scen/bygg_docka.py`, och
  bygget skriver vad det blev i `docka-rapport-<namn>.json` (slasken, `bygge/`).
- **Grunddockan** (`--kon grund`) bär varje rörelse från båda dealrarna i filmen, med medelvärdet av deras kroppar mätta
  ur filmen (`../live-bj/data/kroppar.json`); det filmen inte visar är mannens.
- **En person efter sin figur** (`verktyg/mat_figur.py`): figuren och mannen mäts med kläder och hår avdragna, och
  måtten blir en nyckel i `MATT` (`--kon <nyckeln>`).
- **En person ur sina bilder** (`personer/<person>.json`, steg 15) är grunddockan skalad efter personen, med bara det
  som skiljer mer än mätningens osäkerhet (`ny_dealer.py`), och ärver grunddockans hela samling av rörelser.

---

## 7. Skelett, leder, IK och ansikte

**81 ben totalt**, varav **71 deformerande**: 77 kropps-, hand- och ansiktsben (med rot och IK) och två vridben i varje
underarm (7.1b). Längderna nedan är mannens, ur bygget.

### 7.1 Kropp och ben (Mixamo-namn, utan prefix)

| Ben | Förälder | Längd (m) | Roll |
| --- | --- | --- | --- |
| rot | – | – | Rot; IK-kontrollerna hänger här. Deformerar inte. |
| Hips | rot | 0,090 | Höft |
| Spine, Spine1, Spine2 | Hips → … | 0,107 / 0,140 / 0,223 | Ryggrad till axelgördel |
| neck | Spine2 | 0,062 | Nacke (`neck` med litet n, som dockans kod) |
| Head | neck | 0,214 | Huvud |
| Left-/RightShoulder | Spine2 | 0,142 / 0,137 | Nyckelben |
| Left-/RightArm | Shoulder | 0,279 | Överarm |
| Left-/RightForeArm | Arm | 0,272 | Underarm |
| Left-/RightForeArmTwist1, Twist2 | ForeArm | 0,091 var | Vridben i underarmen (7.1b) |
| Left-/RightHand | ForeArm | 0,083 | Handled |
| Left-/RightUpLeg, Leg, Foot, ToeBase | Hips → … | 0,417 / 0,420 / 0,157 / 0,058 | Lår, underben, fot, tå |

### 7.1b Vridben i underarmen

En underarm som vrids mer än cirka 60 grader på `ForeArm` nyper huden vid armbågen. Därför har varje underarm två
vridben, `*ForeArmTwist1` (från en tredjedel till två tredjedelar av underarmen) och `*ForeArmTwist2` (därifrån till
handleden), barn till `ForeArm` med dess egen rullning; de tar bara rullning kring sin lokala Y (X och Z låsta, ±120
grader). Underarmens hud går från bara `ForeArm` vid armbågen över `Twist1` till bara `Twist2` vid handleden. Så länge
vridbenen inte vrids är huden exakt som utan dem. Kod som känner dem böjer `ForeArm` utan rullning, lägger en tredjedel
av rullningen på `Twist1`, två tredjedelar på `Twist2` och hela på handen; kod som mäter underarmens hud räknar alla tre
som underarmen.

### 7.2 Fingrar (båda händer, tre leder vardera)

Länk 1 har förälder `*Hand`, sedan kedjan 1 → 2 → 3. Längder (m): `*HandThumb1/2/3` 0,032 / 0,038 / 0,029,
`*HandIndex1/2/3` 0,027 / 0,024 / 0,028, `*HandMiddle1/2/3` 0,035 / 0,029 / 0,028, `*HandRing1/2/3` 0,031 / 0,026 /
0,028, `*HandPinky1/2/3` 0,022 / 0,016 / 0,021.

### 7.3 Ansiktsben under Head (16 st, inklusive headfront)

Alla har `Head` som förälder. `headfront` (en referens framåt på huvudet) läses inte av dockans kod, men bryggan och
exportens kontroll använder den (7.6). De övriga 15 är MPFB:s ansiktsben för minen: `jaw` (käken), `eye.L`/`eye.R`
(blicken), `oculi01/02.L/R` (ögonlock), `orbicularis03/04.L/R` (ögats ringmuskel), `oris01`, `oris05` (munnen) och
`risorius03.L/R` (mungiporna).

### 7.4 IK-kontroller (deformerar inte, förälder `rot`)

`IK_hand.L/R`, `pol_armbage.L/R`, `IK_fot.L/R`, `pol_kna.L/R`. Arm-IK: kedja 2 på `ForeArm`, poltarget `pol_armbage`,
handen `COPY_ROTATION` från `IK_hand`; ben-IK: kedja 2 på `Leg`, poltarget `pol_kna`. **IK står på 0 (av)**, så att
retargeting ur dockans kod och inbakade Actions inte slåss med den; slå på den när du poserar för hand.

### 7.5 Ledgränser

Lokala `LIMIT_ROTATION`-constraints (`ledgrans`) och IK-gångjärn, i grader, symmetriskt ± om inget annat sägs (källa
`scen/bygg_docka.py`):

| Led | X | Y | Z | Kommentar |
| --- | --- | --- | --- | --- |
| ForeArm, Leg (IK-gångjärn) | 0…150 på böjaxeln, övriga låsta | | | Armbågen och knät böjs bara åt ett håll |
| ForeArmTwist1 / Twist2 | 0 (låst) | ±120 | 0 (låst) | Bara rullning kring underarmen (7.1b) |
| Fingerleder | ±100 | ±25 | ±100 | |
| Spine, Spine1, Spine2 | ±30 | ±25 | ±25 | |
| neck | ±35 | ±40 | ±30 | |
| Head | ±35 | ±45 | ±30 | |
| jaw | ±35 | ±5 | ±10 | |
| eye.L / eye.R | ±30 | ±5 | ±35 | |

Dockans tillåtna bållutning och bålvridning (`mostLean`, `mostTwist` i `../dockan/kropp/doll.ts`) är dockans egna, inte Blenders.

### 7.6 Bennamn mot dockans kod

Dockans kod (`../dockan/kropp/figure-model.ts`) kräver exakt dessa namn, **utan** `mixamorig:`-prefix, och `Hips` ovanför båda axlarna:
`Hips`, `RightArm`, `LeftArm`, `RightForeArm`, `LeftForeArm`, `RightHand`, `LeftHand`, `RightUpLeg`, `LeftUpLeg`,
`RightLeg`, `LeftLeg`, `RightFoot`, `LeftFoot`, `neck`, `Head`. Bryggan (`verktyg/dealer3d_till_blender.py`) använder
`headfront`, och exportens kontroll kräver den (`KRAVDA_BEN` i `gemensamt/riggverktyg.py`). Vridben, fingrar, ögonen
och ansiktsformerna används av dockans kod när de finns.

### 7.7 30 ARKit shape keys – och vad som saknas

Från MPFB:s uttrycks-targets, namngivna enligt ARKit. Utöver `Basis`: `eyeBlinkLeft/Right`, `eyeWideLeft/Right`,
`eyeSquintLeft/Right`, `browDownLeft/Right`, `browInnerUp`, `browOuterUpLeft/Right`, `jawOpen`, `mouthSmileLeft/Right`,
`mouthFrownLeft/Right`, `mouthPucker`, `mouthFunnel`, `mouthPressLeft/Right`, `mouthUpperUpLeft/Right`,
`mouthLowerDownLeft/Right`, `mouthStretchLeft/Right`, `mouthDimpleLeft/Right`, `noseSneerLeft/Right`.

ARKit har 52; **22 saknas**: `eyeLookDown/In/Out/Up` (8 st; blicken styrs av `eye.L/R`), `cheekPuff`,
`cheekSquintLeft/Right`, `mouthClose`, `mouthLeft`, `mouthRight`, `mouthRollLower/Upper`, `mouthShrugLower/Upper`,
`jawForward`, `jawLeft`, `jawRight` (`jaw`-benet täcker öppningen) och `tongueOut`. Det räcker för blink, bryn, leende,
trut och käke, men inte för tal eller kinder som lyfts.

### 7.8 Ansiktets utseende: ögon, bryn, läppar och mun

Allt står i `ANSIKTE` i `scen/bygg_docka.py`.

- **Färgerna är hörnfärger** (attributet `farg`) på dockans enda material, i glTF en primitiv med `COLOR_0`: flera
  material hade blivit flera primitiver, och `dockan/verktyg/modell.ts` läser bara den första.
- **Ögonen:** en glob per öga med vikt 1 på `eye.L`/`eye.R`. Irisen och pupillen är ringar kring polen rakt fram, dit
  `figure-model.ts` räknar att ögat ser i vila, så de följer benet när blicken vrids.
- **Brynen:** en tunn yta strax utanför huden över varje öga, bunden till huden under sig, så att brynet följer
  `browInnerUp`, `browOuterUp*` och `browDown*`.
- **Munnen:** munhålan mörk och läpparna något mörkare och varmare än huden. MPFB:s tänder står kvar, tungan inte.

---

## 8. Bryggan dockans kod ↔ Blender

Dockans kod sparar rörelser som JSON (till exempel `../dockan/rorelser/lyft-grund-p4-danilo.json`) i **livebordets linsvärld**:

| Fält | Innehåll |
| --- | --- |
| `fps`, `frameCount` | Bildtakt (30) och antal rutor |
| `hip` | Dockans höft, linsvärld (m) |
| `frames[i].L`, `.R` | Vänster och höger arm: `s` axel, `e` armbåge, `w` handled, `k`, `p` 21 handpunkter i MediaPipe-ordning |
| `frames[i].h`, `.g`, `.hv` | Huvudets mitt; blickpunkten; huvudets eget mål |
| `frames[i].a` | Minen |
| `frames[i].card` | Kortet: `c` mitt, `l` långsida, `n` normal |

`verktyg/dealer3d_till_blender.py` (kommandot i `README-SV.md`) placerar `Hips` på källans `hip`, siktar `neck/Head`
mot `h` och blicken `g` och använder armbågen `e` som poltarget; omräkningen sköts av `gemensamt/riggverktyg.py`.

---

## 9. Kontroll

Kommandona står i `README-SV.md`. Det som bedöms är bilder: kontrollbilder genom de fasta kamerorna, där `film` är
livebordets kamera, och kodens egna bildpunkter ritade över renderingen (de ska ligga mitt i Blenders kort). En modell
som en agent ska förstå dumpas till text med `verktyg/inspektera.py`. Kontrollbilderna renderas med EEVEE; i Cycles på
laptopens processor tar en ruta 20–30 s.

---

## 10. Hur en dealer anpassas

Grundregeln: **samma skelett, byt det som syns**. Då fungerar alla rörelser utan ny retargeting.

1. **Proportioner.** Utgå från grunddockan: personens mått i `personer/<person>.json` (steg 15) eller en nyckel i
   `MATT` i `bygg_docka.py`, och bygg om. Ändra inte bennamn. Kontrollera att räckvidden når P1, P7 och skon, eller låt
   dockan luta bålen (högst `mostLean` i `doll.ts`).
2. **Ansikte och hud från foton** (steg 12 och 13, eller Version 1): byt huvudets mesh och textur på dockan, behåll
   `Head` och ansiktsbenen och överför vikterna; ansiktsformerna kan behöva projiceras om.
3. **Kläder som egna mesh**, bundna till samma armatur (vikter överförda från kroppen), aldrig inbakade i kroppen.
   Därför är dockan naken.
4. **Hår och tillbehör:** egna objekt, på samma rig eller med child-of mot ett ben (`Head`, `RightHand` …).
5. **Rörelser:** samma för alla. Når en giv inte kortplatsen rättas det i skript, aldrig genom att skriva över en
   godkänd rörelse.
6. **Export till dockans kod:** samma GLB-kontrakt (bennamnen i 7.6). Pröva en känd rörelse tur och retur med bryggan.

---

## 11. Tekniska val och varför

- **Bordet, korten, skon och brickan byggs i skript**, inte hos Meshy: en millimeter fel på ett kort syns i filmen.
  Stolen, där formen är organisk och måtten lösa, är det enda Meshy-objektet.
- **MPFB 2 med Mixamo-ben**, inte Rigify eller Meshys rigg: dockans kod väntar sig Mixamos namn, och MPFB ger mätbara
  proportioner och en CC0-kropp. Ett skelett för alla dockor: en dealer är mått och yta, inte en ny rigg.
- **Rörelserna lyfts ur filmen av livebordet**, inte ur text eller regler, så kameran, kortplatserna och skon måste vara
  filmens. Filmmodellen kommer efter 3D (skillen `runway`).

---

## 12. Licenser

| Tillgång | Licens |
| --- | --- |
| MPFB 2.0.18, kropp och targets | CC0 |
| Kortframsidor, 52 st (Wikimedia Commons, Dmitry Fomin, SVG English pattern) | CC0 1.0; adress per fil i `assets/bord/kort/kallor.json` |
| Kortbaksida | Egen, fri |
| Filt (Poly Haven «Scuba Suede»), trä («American Walnut Veneer»), läder («Brown Leather») | CC0 (https://polyhaven.com/license) |
| Mixamo-klipp, om de används | Adobe förbjuder omdistribution av råfiler och att träna AI på dem; egna rörelser påverkas inte. |
| Meshy-stolen | Meshys villkor för den betalda uppgiften; råfilen i `assets/meshy/`. |

Detaljerna för texturerna och kortatlasen (13 × 5 rutor, 315 × 440 bildpunkter per kort) står i
`assets/bord/LICENSER.md`.

---

## 13. Meshy-logg

Varje anrop loggas i `assets/meshy/meshy-logg.json` bredvid råfilen: det är kvittot. `scen/meshy_stol.py` beställer
inget när råfilen finns och kräver `--betala`.

---

## 14. Kända brister

- Grunddockans händer, höft, ben och bålens längd är mannens, eftersom filmen inte visar dem (`MATT` i
  `scen/bygg_docka.py`).
- Dockorna saknar kläder (medvetet); nästa steg är skjorta, väst och byxor som egna mesh på samma rigg.
- Version 1 (steg 01–08) är inte kopplad till standardscenen: steg 08 bygger sitt eget bord.
- Texturerna, korten och kortatlasen i `assets/bord/` hämtades för hand (adresserna i `kallor.json`, men inget skript
  hämtar dem), och stolens betalda råfil finns bara på datorn där den beställdes.
- Blenders vila `sitt_vila` (`SITT` i `bygg_docka.py`) står med axlarna 0,38 m bakom kanten och handlederna framför en
  markerbricka, inte på dockans plats i `standard.yaml` (`docka`).
- Knogarna sitter för långt ut i handen: i MPFB:s skelett sitter långfingrets knoge 107 mm från handleden hos mannen,
  mot en människas 86–95 mm.
- Sargen, benen, hyllans botten, stolen och kamerorna utöver `film` är antagna, rullens höjd är bara svagt mätt, och
  golvets och sitsens höjd är slutledda.
- Skon är byggd efter måtten på livebordets sko, inte en fotograferad modell.
- Bryggan från dockans kod är grov: den sätter handleden över kortets mitt, medan dockan där når
  kortet med fingrarna, så armen sträcks, bålen lutar och fingrarna pekar ned (`--naturlig-hand` vänder handflatan).
