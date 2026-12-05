# Måtten: Livestandarden, Danilo och Frasse

Alla mått på ett ställe: kameran, bordet och det som står på det, var korten hamnar, dockorna och rörelserna, var och en bredvid det som är mätt på filmen av ett riktigt livebord och två riktiga dealrar (`live-bj/`).

**Den här filen ändras aldrig för hand.** Den skrivs av `node standarden/matt.ts` (från repots rot) ur måttens egna källor, och skrivs över nästa gång. `node standarden/matt.ts --kolla` säger om den inte längre stämmer med källorna. Ett mått ändras på riktigt där kolumnen Källa säger (oftast `standarden/table-live.ts`, se Källorna sist), och sedan körs `node standarden/matt.ts` igen. Jakobs domar står i `domen/DOMAR.md`; kolumnen Jakobs dom citerar dem och är aldrig källan till ett tal.

Så läses talen: meter, centimeter, millimeter, grader och sekunder. "Åt sidan" är åt dealerns vänster (bildens höger) med plus, räknat från kamerans fot. "Från kanten" är från bordets kant mot dealern, ut mot spelarna. Skillnaden är koden minus det mätta och ska vara noll där koden är kopierad ur mätningen; det som inte är mätt är vårt eget mått, märkt antaget. Mätningen är preliminär: kameran är inte bekräftad än.

## 1. Kameran

Höjden är över filten och avstånden längs filten från kamerans fot (punkten rakt under den). Bildvinkeln är hela bildens, kant till kant. Brännvidden står i bildpunkter, eftersom det är så den är mätt. Spelet, dockans editor, inspelningen och varje beställning ser genom den här kameran.

| Mått | Koden | Mätt på film (preliminärt) | Skillnad | Hur säkert | Källa |
| --- | --- | --- | --- | --- | --- |
| höjd över filten | 0,6175 m | 0,6175 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE_CAMERA.height` |
| lutning nedåt | 18,13° | 18,13° | ±0° | mätt | `table-live.ts LIVE_CAMERA.pitch` |
| rullning | −0,16° | −0,16° | ±0° | mätt | `table-live.ts LIVE_CAMERA.roll` |
| brännvidd | 1290,3 bildpunkter | 1290,3 bildpunkter | ±0 (±0 %) | mätt | `table-live.ts LIVE_CAMERA.focalPx` |
| bildvinkel i sidled och höjdled | 67,6° och 41,3° |  |  | mätt | `table-live.ts LIVE_CAMERA` |
| bilden | 1728 × 972 bildpunkter (1,78 : 1) | 1728 × 972 bildpunkter (1,78 : 1) | — | mätt | `table-live.ts LIVE_CAMERA.film` |
| kanten mot dealern från kamerans fot | 1,5375 m | 1,5375 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE.edge` |

## 2. Bordet och det som står på det

Livebordet i koden (`standarden/table-live.ts LIVE`), i kamerans linsvärld (kameran rakt över origo), kopierat ur mätningen (`live-bj/data/uppsattning.json`) och byggt i Blender av `dockan/bygge/bygg_bord.py`.

| Sak | Mått | Koden | Mätt på film (preliminärt) | Skillnad | Hur säkert | Källa | Jakobs dom |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Filten | djup; bredd vid kanten mot dealern | 0,714 m; 1,459 m | 0,714 m; 1,459 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE.felt` |  |
|  | bågens radie; mitten bakom kanten | 0,7295 m; 1,56 cm | 0,7295 m; 1,56 cm | ±0 m (±0 %) | mätt | `table-live.ts LIVE.felt` |  |
| Rullen | bredd utanför filten; rullens topp över filten; dess yttre sida under filtens nivå | 6,5 cm; 21 mm; 15 mm | 6,5 cm; 21 mm; 15 mm (1,4 bildpunkter fel) | ±0 m (±0 %) | mätt (höjden svagt) | `table-live.ts LIVE.rail` |  |
| Hyllan bakom kanten, vid dealerns höger | vänstra sidans ytterkant i sidled, mot mitten; bakre sidan bakom kanten | −0,403 m; 0,332 m | −0,403 m; 0,332 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE.shelf` |  |
| Skon | fotens längd × bredd | 0,274 m × 0,103 m | 0,274 m × 0,103 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE.shoe` |  |
|  | fotens tre hörn: största avstånd |  |  | 0 mm | mätt | `table-live.ts LIVE.shoe.foot` |  |
|  | höjd bak; den klara frontens topp | 0,117 m; 0,061 m | 0,117 m; 0,06 m och 0,062 m (de två topphörnen) | ±0 m (±0 %) | mätt | `table-live.ts LIVE.shoe` |  |
|  | frontens lutning bakåt från lodrätt | 33,4° | 34° och 32,8° (de två topphörnen) | — | mätt | `table-live.ts LIVE.shoe.plateLean` |  |
|  | bädden kortleken ligger på: lutning från filten; höjd fram | 13,4°; 3 mm | 13,4°; 3 mm | ±0° | mätt | `table-live.ts LIVE.shoe.bedLean, windowLift` |  |
|  | korten i skon: hur de ligger | långsidan tvärs skon, kortsidan uppför fronten, lutade som den | ryggens mönster 78 mm tvärs och 52 mm uppför | — | mätt | `table-live.ts liveShoeCard` |  |
|  | kortleken längs bädden | 0,18 m | — | — | skattat | `table-live.ts LIVE.shoe.deckLength` |  |
|  | nästa kort i fronten: mitten | 0,458 m åt sidan, 0,098 m från kanten, 2,9 cm över filten | 0,458 m åt sidan, 0,097 m från kanten, 2,9 cm över filten | 1,3 mm | mätt | `table-live.ts liveShoeCard` |  |
|  | den lösa klara biten framför skon: hörnen, största avstånd |  |  | 0 mm | mätt | `table-live.ts LIVE.clearPiece` |  |
| Lådan för använda kort | fotens mått; höjden | 0,076 m × 0,093 m; 0,1575 m | 0,076 m × 0,093 m; 0,159 m och 0,156 m | ±0 m (±0 %) | mätt | `table-live.ts LIVE.box` |  |
|  | mitten åt sidan; från kanten | −0,611 m; 0,035 m |  | hörnen 0 mm | mätt | `table-live.ts liveBox` |  |
|  | öppning invändigt | 73 mm × 90 mm med 1,5 mm akryl | — | — | väggtjocklek antagen | `table-live.ts LIVE.box.wall` |  |
|  | de använda korten | ligger plant, ryggen upp; högen 3 cm | ligger plant, ryggen upp | — | mätt; högen skattad | `table-live.ts LIVE.box.pile` |  |
| Skärkortet | mitten åt sidan; från kanten | −0,574 m; 0,133 m |  |  | mätt | `table-live.ts LIVE.cutCard` |  |
| Markerbrickan |  | ingen (vår kan läggas till i Blender som ett tillägg: bygg_bord.py --med-bricka) | ingen | — | mätt | `table-live.ts LIVE.tray` |  |
| Insatsmärkena | sju, största avstånd | plats 4 0,63 m från kanten |  | 0 mm | mätt | `table-live.ts LIVE.betMarks` |  |
|  | ringen runt märket: radie | 27 mm | — (spelets ritade knappar) | — | antaget (vår) | `standard.ts BET` |  |
| Kortet | bredd × höjd | 63 mm × 88 mm | passar bäst: poker 63,5 × 88,9 mm (fel 0,54 bildpunkter) | −0,5 mm × −0,9 mm | mätt | `space.ts CARD`; `scen.json camera.cardSize` | "Våra kort som används i 'standarddocka'-mappens editor är det som ska användas som standard" (2026-11-26) |
|  | tjocklek och hörnradie | 0,3 mm; hörnen 3,5 mm | — | — | antaget (ett riktigt kort) | `space.ts CARD.thickness, corner` |  |
|  | kortbunten i Blender | 8 lekar | — | — | antaget | `standard.yaml kort.lekar_i_skon` |  |
| Golvet | filten över golvet; sitsen | 1,05 m (±0,1); 0,67 m | 0,95 m; 0,67 m | +0,1 m (+11 %) | slutlett | `table-live.ts LIVE.floor` |  |

## 3. Var korten hamnar

Kortplatserna (`table-live.ts LIVE.cards`), kortets mitt. P är spelarnas platser och C kortets nummer, D dealerns egna (plats 0). Plats 1 är närmast skon, vid dealerns vänster (bildens höger), och platserna går medurs sett uppifrån till plats 7 vid hans höger. Sju kort per plats och sju för dealern. Vridningen är kortets långsida från tvärs kanten som mätningen har den, och inom parentes står varifrån platsen kommer: mätt i filmen, spegel av platsen mitt emot (kring bordets mittlinje, `table-live.ts liveMidline`), eller ur regeln (`table-live.ts LIVE.cardRule`): varje kort ligger 2,9 cm åt spelarens höger och 3,8 cm in mot dealern från kortet före, räknat i radens egen riktning och åt samma håll vid alla platser, och dealerns kort ligger 6,7 cm bredvid varandra. Där steget skulle lägga kortet 3 mm eller närmare skon, den klara biten, lådan, skärkortet, filtens kant, dealerns kort eller en annan plats rad viker raden, och platsen säger vad som var i vägen. Bildpunkten (x; y, origo uppe till vänster) är kortets mitt i bilden 1728 × 972 genom kameran (`table-live.ts liveSee`). Avståndet är koden mot mätningens mitt för det kortet (`uppsattning.json card_places`), där den har ett: så långt har en plats ur spegeln eller regeln flyttats från det mätningen sa.

| Plats | Åt sidan | Från kanten | Från kantens mitt | Vriden (varifrån platsen kommer) | Landningar | Bildpunkt | Mot mätningen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D.C1 | −0,027 m | 0,177 m | 0,179 m | 0,5° (mätt, vridningen ur de tio rundor där hans två första kort syns lämna skon) | 18 | 839,5; 627,6 | 0 mm |
| D.C2 | 0,04 m | 0,177 m | 0,181 m | 0,5° (ur regeln: bredvid D.C1, ett steg åt dealerns vänster) | 0 | 897,7; 627,6 | 22,1 mm |
| D.C3 | −0,094 m | 0,178 m | 0,201 m | 0,5° (ur regeln: bredvid D.C1, ett steg åt dealerns höger) | 0 | 781,2; 627,6 | 67,4 mm |
| D.C4 | −0,161 m | 0,178 m | 0,24 m | 0,5° (ur regeln: bredvid D.C3, ett steg åt dealerns höger) | 0 | 722,9; 627,6 | — |
| D.C5 | −0,228 m | 0,179 m | 0,29 m | 0,5° (ur regeln: bredvid D.C4, ett steg åt dealerns höger) | 0 | 664,6; 627,5 | — |
| D.C6 | −0,295 m | 0,179 m | 0,345 m | 0,5° (ur regeln: bredvid D.C5, ett steg åt dealerns höger) | 0 | 606,3; 627,5 | — |
| D.C7 | −0,362 m | 0,179 m | 0,404 m | 0,5° (ur regeln: bredvid D.C6, ett steg åt dealerns höger) | 0 | 548; 627,5 | — |
| P1.C1 | 0,426 m | 0,307 m | 0,525 m | 51,3° (mätt) | 14 | 1267,1; 679,9 | 0 mm |
| P1.C2 | 0,416 m | 0,261 m | 0,491 m | 51,3° (mätt, vridningen som P1.C1) | 11 | 1244,7; 660,8 | 0 mm |
| P1.C3 | 0,461 m | 0,264 m | 0,531 m | 55,1° (mätt) | 5 | 1287,2; 661,8 | 0 mm |
| P1.C4 | 0,509 m | 0,265 m | 0,574 m | 51,3° (ur regeln: i sidled och ut från P1.C3, som P1.C3 i filmen (den klara biten i vägen)) | 0 | 1331,5; 662,4 | — |
| P1.C5 | 0,52 m | 0,311 m | 0,606 m | 51,3° (ur regeln: ut åt andra sidan från P1.C4 (skon står i armens väg)) | 0 | 1357,6; 681,9 | — |
| P1.C6 | 0,568 m | 0,312 m | 0,648 m | 51,3° (ur regeln: i sidled och ut från P1.C5, som P1.C3 i filmen (P1.C4 i vägen)) | 0 | 1403,5; 682,5 | — |
| P1.C7 | 0,553 m | 0,3 m | 0,63 m | 51,3° (ur regeln: ett halvt steg rakt in från P1.C6, tätare (skon står i armens väg)) | 0 | 1385,1; 677,4 | — |
| P2.C1 | 0,292 m | 0,433 m | 0,522 m | 30° (mätt) | 14 | 1166,4; 739 | 0 mm |
| P2.C2 | 0,297 m | 0,387 m | 0,488 m | 30,1° (mätt) | 11 | 1161,3; 715,8 | 0 mm |
| P2.C3 | 0,303 m | 0,339 m | 0,455 m | 30° (ur regeln: ett steg från P2.C2) | 0 | 1157,1; 693,7 | 39,1 mm |
| P2.C4 | 0,31 m | 0,292 m | 0,425 m | 30° (ur regeln: ett steg från P2.C3) | 0 | 1153,3; 673,1 | — |
| P2.C5 | 0,291 m | 0,259 m | 0,389 m | 30° (ur regeln: rakt in från P2.C4 (P1.C2 i vägen)) | 0 | 1129,5; 659,5 | — |
| P2.C6 | 0,297 m | 0,212 m | 0,364 m | 30° (ur regeln: ett steg från P2.C5) | 0 | 1126,7; 641 | — |
| P2.C7 | 0,303 m | 0,164 m | 0,344 m | 30° (ur regeln: ett steg från P2.C6) | 0 | 1124; 623,7 | — |
| P3.C1 | 0,158 m | 0,497 m | 0,522 m | 13,9° (mätt) | 6 | 1034,8; 773,6 | 0 mm |
| P3.C2 | 0,18 m | 0,454 m | 0,488 m | 12,4° (mätt) | 4 | 1053,2; 749,5 | 0 mm |
| P3.C3 | 0,199 m | 0,41 m | 0,456 m | 13,9° (ur regeln: ett steg från P3.C2) | 0 | 1066,4; 726,9 | — |
| P3.C4 | 0,19 m | 0,373 m | 0,419 m | 13,9° (ur regeln: rakt in från P3.C3 (P2.C1 i vägen)) | 0 | 1051,9; 708,9 | — |
| P3.C5 | 0,181 m | 0,336 m | 0,382 m | 13,9° (ur regeln: rakt in från P3.C4 (P2.C2 i vägen)) | 0 | 1038,2; 691,9 | — |
| P3.C6 | 0,2 m | 0,292 m | 0,354 m | 13,9° (ur regeln: ett steg från P3.C5) | 0 | 1050,7; 672,9 | — |
| P3.C7 | 0,191 m | 0,255 m | 0,319 m | 13,9° (ur regeln: rakt in från P3.C6 (P2.C5 i vägen)) | 0 | 1037,8; 657,7 | — |
| P4.C1 | 0,015 m | 0,512 m | 0,513 m | 177,7° (mätt) | 11 | 879,8; 781,9 | 0 mm |
| P4.C2 | 0,044 m | 0,473 m | 0,475 m | 179° (mätt) | 9 | 909,9; 759,4 | 0 mm |
| P4.C3 | 0,074 m | 0,436 m | 0,442 m | 177,7° (ur regeln: ett steg från P4.C2) | 0 | 940,4; 739,9 | — |
| P4.C4 | 0,105 m | 0,399 m | 0,413 m | 177,7° (ur regeln: ett steg från P4.C3) | 0 | 969,2; 721,4 | — |
| P4.C5 | 0,106 m | 0,361 m | 0,376 m | 177,7° (ur regeln: rakt in från P4.C4 (P3.C3 i vägen)) | 0 | 967,8; 703,2 | — |
| P4.C6 | 0,079 m | 0,322 m | 0,332 m | 177,7° (ur regeln: in och åt andra sidan från P4.C5 (P3.C3 i vägen)) | 0 | 938,6; 685,5 | — |
| P4.C7 | 0,081 m | 0,284 m | 0,295 m | 177,7° (ur regeln: rakt in från P4.C6 (P3.C5 i vägen)) | 0 | 938,1; 669,2 | — |
| P5.C1 | −0,156 m | 0,499 m | 0,523 m | 166,7° (spegel av P3.C1) | 0 | 691,7; 773,6 | 85,9 mm |
| P5.C2 | −0,119 m | 0,469 m | 0,484 m | 166,7° (ur regeln: ett steg från P5.C1) | 0 | 735,3; 756,8 | — |
| P5.C3 | −0,082 m | 0,438 m | 0,446 m | 166,7° (ur regeln: ett steg från P5.C2) | 0 | 776,9; 740,7 | — |
| P5.C4 | −0,045 m | 0,408 m | 0,411 m | 166,7° (ur regeln: ett steg från P5.C3) | 0 | 816,6; 725,4 | — |
| P5.C5 | −0,037 m | 0,371 m | 0,373 m | 166,7° (ur regeln: rakt in från P5.C4 (P4.C2 i vägen)) | 0 | 826,6; 707,5 | — |
| P5.C6 | 0 m | 0,341 m | 0,341 m | 166,7° (ur regeln: ett steg från P5.C5) | 0 | 863,3; 693,6 | — |
| P5.C7 | −0,019 m | 0,297 m | 0,298 m | 166,7° (ur regeln: in och åt andra sidan från P5.C6 (P4.C6 i vägen)) | 0 | 845; 674,5 | — |
| P6.C1 | −0,292 m | 0,436 m | 0,525 m | 150,6° (spegel av P2.C1) | 0 | 559; 739 | 26,3 mm |
| P6.C2 | −0,248 m | 0,417 m | 0,485 m | 150,6° (ur regeln: ett steg från P6.C1) | 0 | 608,4; 729,4 | 51 mm |
| P6.C3 | −0,204 m | 0,398 m | 0,448 m | 150,6° (ur regeln: ett steg från P6.C2) | 0 | 656,4; 720,2 | — |
| P6.C4 | −0,16 m | 0,38 m | 0,412 m | 150,6° (ur regeln: ett steg från P6.C3) | 0 | 703,2; 711,1 | — |
| P6.C5 | −0,141 m | 0,346 m | 0,374 m | 150,6° (ur regeln: rakt in från P6.C4 (P5.C3 i vägen)) | 0 | 725,2; 695,8 | — |
| P6.C6 | −0,123 m | 0,313 m | 0,336 m | 150,6° (ur regeln: rakt in från P6.C5 (P5.C5 i vägen)) | 0 | 746,3; 681,2 | — |
| P6.C7 | −0,104 m | 0,28 m | 0,299 m | 150,6° (ur regeln: rakt in från P6.C6 (P5.C5 i vägen)) | 0 | 766,3; 667,2 | — |
| P7.C1 | −0,421 m | 0,319 m | 0,528 m | 129,3° (mätt, vridningen spegel av P1.C1) | 6 | 461; 682,8 | 0 mm |
| P7.C2 | −0,373 m | 0,322 m | 0,493 m | 136° (mätt) | 5 | 505,6; 684,2 | 0 mm |
| P7.C3 | −0,325 m | 0,32 m | 0,457 m | 129,3° (ur regeln: ett steg från P7.C2) | 0 | 551,7; 683,6 | 44,7 mm |
| P7.C4 | −0,278 m | 0,319 m | 0,423 m | 129,3° (ur regeln: ett steg från P7.C3) | 0 | 597,7; 683,1 | — |
| P7.C5 | −0,248 m | 0,294 m | 0,385 m | 129,3° (ur regeln: rakt in från P7.C4 (P6.C2 i vägen)) | 0 | 629,8; 672,8 | — |
| P7.C6 | −0,224 m | 0,294 m | 0,37 m | 129,3° (ur regeln: ett halvt steg från P7.C5, tätare (P6.C3 i vägen)) | 0 | 652,4; 672,5 | — |
| P7.C7 | −0,21 m | 0,282 m | 0,351 m | 129,3° (ur regeln: ett halvt steg rakt in från P7.C6, tätare (P6.C4 i vägen)) | 0 | 667,8; 667,5 | — |

## 4. Dockorna

Grunddockans kropp bygger på medelvärdet av Danilos och Frasses mått i filmen (`live-bj/data/kroppar.json passa`, `dockan/kropp/doll.ts`). Persondockorna använder personens mått och grunddockans plats vid bordet (`dockan/kropp/persondockor.ts`). Fötterna står på golvet. Axlarna är mätta i bilden på ett antaget plan bakom bordskanten. Armarnas längder kommer från dockornas modeller.

| Mått | Grund | Camila | Linh | Viktor | Danilo (dealer A, ser i kameran) | Frasse (dealer B, ser på bordet) | Källa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| överarm; underarm | 0,27 m; 0,261 m | 0,27 m; 0,261 m | 0,27 m; 0,261 m | 0,286 m; 0,261 m | — | — | `doll.ts upperArm, forearm` |
| räckvidd innan bålen böjer sig | 0,516 m | 0,516 m | 0,516 m | 0,532 m | — | — | `doll.ts reach` |
| handens längd, handled till långfingrets topp | 0,189 m | 0,19 m | 0,19 m | 0,19 m | — | — | `doll.ts hand.right[12]` |
| axelbredd | 0,33 m | 0,33 m | 0,33 m | 0,389 m | 0,357 m | 0,348 m | `doll.ts dollFrame`; `table-live.ts LIVE.dealer.styles.*.shoulderWidth` |
| axlarnas mitt över filten | 0,314 m | 0,314 m | 0,314 m | 0,314 m | 0,318 m | 0,31 m | `doll.ts place.shoulderHeight`; `table-live.ts LIVE.dealer.styles.*.shouldersMiddle` |
| ögonen över filten | — (ben i modellen) | — (ben i modellen) | — (ben i modellen) | — (ben i modellen) | 0,509 m | 0,514 m | `table-live.ts LIVE.dealer.styles.*.eyesOverFelt` |
| huvudets mitt över filten; radien | 0,534 m; 0,105 m | 0,54 m; 0,111 m | 0,534 m; 0,105 m | 0,548 m; 0,118 m | — | — | `doll.ts dollFrame.head, headRadius` |
| axlarna bakom kanten | 0,2 m | 0,2 m | 0,2 m | 0,2 m | 0,2 m (antaget; skattat 0,07 m) | 0,2 m (antaget; skattat 0,16 m) | `doll.ts place.behindEdge`; `table-live.ts LIVE.dealer.behindEdge` |
| höften under filten | 0,118 m | 0,118 m | 0,118 m | 0,142 m | — | — | `doll.ts hipBelowFelt` |
| mest lutning framåt; mest vridning | 25°; 20° | 25°; 20° | 25°; 20° | 25°; 20° | — | — | `doll.ts mostLean, mostTwist` |
| vänsterhandens grepp vid skon: höjd över filten | — | — | — | — | 4,8 cm | 3,7 cm | `table-live.ts LIVE.dealer.styles.*.leftAtShoe` |

## 5. Rörelserna

Dockornas rörelser, lyfta ur livebordets film och lagda på dockans kropp (`dockan/verktyg/lyft-till-docka.ts`), en fil per rörelse i `dockan/rorelser/`. Takten ur varje fils huvud: greppet vid skon tills kortet lämnar den, kortet ut tills det ligger, och handen hem. Jakobs dom om takten: "Att ge ett kort ska ta 1.2 sek och återgången 0.8" (2026-11-27).

| Rörelsen | Till | Hela | Greppet vid skon | Kortet ut | Handen hem |
| --- | --- | --- | --- | --- | --- |
| lyft-camila-byt-vila | — | 38 rutor = 1,27 s | — | — | — |
| lyft-camila-bytet-p1-danilo | P1.C1 | 58 rutor = 1,93 s | 0 s | 0,53 s | 1,37 s |
| lyft-camila-bytet-p1-frasse | P1.C1 | 51 rutor = 1,7 s | 0 s | 0,47 s | 1,2 s |
| lyft-camila-bytet-p1c2-danilo | P1.C2 | 57 rutor = 1,9 s | 0 s | 0,53 s | 1,33 s |
| lyft-camila-bytet-p1c2-frasse | P1.C2 | 58 rutor = 1,93 s | 0 s | 0,9 s | 1 s |
| lyft-camila-bytet-p1c3-danilo | P1.C3 | 59 rutor = 1,97 s | 0 s | 0,57 s | 1,37 s |
| lyft-camila-bytet-p1c4-danilo | P1.C4 | 61 rutor = 2,03 s | 0 s | 0,63 s | 1,37 s |
| lyft-camila-bytet-p1c5-danilo | P1.C5 | 62 rutor = 2,07 s | 0 s | 0,63 s | 1,4 s |
| lyft-camila-bytet-p1c6-danilo | P1.C6 | 64 rutor = 2,13 s | 0 s | 0,67 s | 1,43 s |
| lyft-camila-bytet-p1c7-danilo | P1.C7 | 63 rutor = 2,1 s | 0 s | 0,67 s | 1,4 s |
| lyft-camila-bytet-p2-danilo | P2.C1 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-camila-bytet-p2-frasse | P2.C1 | 46 rutor = 1,53 s | 0 s | 0,5 s | 1 s |
| lyft-camila-bytet-p2c2-danilo | P2.C2 | 53 rutor = 1,77 s | 0 s | 0,9 s | 0,83 s |
| lyft-camila-bytet-p2c2-frasse | P2.C2 | 44 rutor = 1,47 s | 0 s | 0,47 s | 0,97 s |
| lyft-camila-bytet-p2c3-danilo | P2.C3 | 51 rutor = 1,7 s | 0 s | 0,83 s | 0,83 s |
| lyft-camila-bytet-p2c4-danilo | P2.C4 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-camila-bytet-p2c5-danilo | P2.C5 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-camila-bytet-p2c6-danilo | P2.C6 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-camila-bytet-p2c7-danilo | P2.C7 | 52 rutor = 1,73 s | 0 s | 0,87 s | 0,83 s |
| lyft-camila-bytet-p3-danilo | P3.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-camila-bytet-p3-frasse | P3.C1 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-camila-bytet-p3c2-danilo | P3.C2 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-camila-bytet-p3c2-frasse | P3.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-camila-bytet-p3c3-danilo | P3.C3 | 50 rutor = 1,67 s | 0 s | 0,7 s | 0,93 s |
| lyft-camila-bytet-p3c4-danilo | P3.C4 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-camila-bytet-p3c5-danilo | P3.C5 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-camila-bytet-p3c6-frasse | P3.C6 | 42 rutor = 1,4 s | 0 s | 0,4 s | 0,97 s |
| lyft-camila-bytet-p3c7-danilo | P3.C7 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-camila-bytet-p4-danilo | P4.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-camila-bytet-p4-frasse | P4.C1 | 45 rutor = 1,5 s | 0 s | 0,53 s | 0,93 s |
| lyft-camila-bytet-p4c2-danilo | P4.C2 | 71 rutor = 2,37 s | 0 s | 1,47 s | 0,87 s |
| lyft-camila-bytet-p4c2-frasse | P4.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-camila-bytet-p4c3-danilo | P4.C3 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-camila-bytet-p4c5-frasse | P4.C5 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-camila-bytet-p4c6-danilo | P4.C6 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p4c7-danilo | P4.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p5-danilo | P5.C1 | 55 rutor = 1,83 s | 0 s | 0,5 s | 1,3 s |
| lyft-camila-bytet-p5-frasse | P5.C1 | 51 rutor = 1,7 s | 0 s | 0,73 s | 0,93 s |
| lyft-camila-bytet-p5c2-danilo | P5.C2 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-camila-bytet-p5c2-frasse | P5.C2 | 48 rutor = 1,6 s | 0 s | 0,63 s | 0,93 s |
| lyft-camila-bytet-p5c3-danilo | P5.C3 | 51 rutor = 1,7 s | 0 s | 0,4 s | 1,27 s |
| lyft-camila-bytet-p5c4-danilo | P5.C4 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p5c5-danilo | P5.C5 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p5c6-frasse | P5.C6 | 41 rutor = 1,37 s | 0 s | 0,4 s | 0,93 s |
| lyft-camila-bytet-p5c7-danilo | P5.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-camila-bytet-p6-danilo | P6.C1 | 68 rutor = 2,27 s | 0 s | 0,63 s | 1,6 s |
| lyft-camila-bytet-p6-frasse | P6.C1 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-camila-bytet-p6c2-danilo | P6.C2 | 67 rutor = 2,23 s | 0 s | 0,6 s | 1,6 s |
| lyft-camila-bytet-p6c2-frasse | P6.C2 | 48 rutor = 1,6 s | 0 s | 0,43 s | 1,13 s |
| lyft-camila-bytet-p6c3-danilo | P6.C3 | 61 rutor = 2,03 s | 0 s | 0,53 s | 1,47 s |
| lyft-camila-bytet-p6c4-danilo | P6.C4 | 56 rutor = 1,87 s | 0 s | 0,47 s | 1,37 s |
| lyft-camila-bytet-p6c5-danilo | P6.C5 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-camila-bytet-p6c6-danilo | P6.C6 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-camila-bytet-p6c7-danilo | P6.C7 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-camila-bytet-p7-danilo | P7.C1 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-camila-bytet-p7-frasse | P7.C1 | 52 rutor = 1,73 s | 0 s | 0,53 s | 1,17 s |
| lyft-camila-bytet-p7c2-danilo | P7.C2 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-camila-bytet-p7c2-frasse | P7.C2 | 51 rutor = 1,7 s | 0 s | 0,53 s | 1,13 s |
| lyft-camila-bytet-p7c3-frasse | P7.C3 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-camila-bytet-p7c4-danilo | P7.C4 | 58 rutor = 1,93 s | 0 s | 0,6 s | 1,3 s |
| lyft-camila-bytet-p7c5-danilo | P7.C5 | 56 rutor = 1,87 s | 0 s | 0,57 s | 1,27 s |
| lyft-camila-bytet-p7c6-danilo | P7.C6 | 55 rutor = 1,83 s | 0 s | 0,53 s | 1,27 s |
| lyft-camila-bytet-p7c7-danilo | P7.C7 | 54 rutor = 1,8 s | 0 s | 0,5 s | 1,27 s |
| lyft-camila-eget-c1-hem-danilo | D.C1 | 20 rutor = 0,67 s | — | — | 0,63 s |
| lyft-camila-eget-c1-hem-frasse | D.C1 | 25 rutor = 0,83 s | — | — | 0,8 s |
| lyft-camila-eget-c2-danilo | D.C2 | 65 rutor = 2,17 s | 0,57 s | 0,8 s | 0,77 s |
| lyft-camila-eget-c3-danilo | D.C3 | 66 rutor = 2,2 s | 0,57 s | 0,87 s | 0,73 s |
| lyft-camila-eget-c4-danilo | D.C4 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-camila-eget-c5-danilo | D.C5 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-camila-eget-c6-danilo | D.C6 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-camila-eget-c7-danilo | D.C7 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-camila-fler-danilo-dealern-kort-1 | D.C1 | 45 rutor = 1,5 s | 0,57 s | 0,83 s | 0,07 s |
| lyft-camila-fler-danilo-hem-a23-a1v | — | 34 rutor = 1,13 s | — | — | — |
| lyft-camila-fler-danilo-hem-a3d-a1 | D.C1 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-fler-danilo-stilla-a1-1 | — | 101 rutor = 3,37 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a1-kort-1 | — | 40 rutor = 1,33 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a1s-2 | — | 119 rutor = 3,97 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a1v-1 | — | 208 rutor = 6,93 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a1v-2 | — | 136 rutor = 4,53 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a23-1 | — | 214 rutor = 7,13 s | — | — | — |
| lyft-camila-fler-danilo-stilla-a23-2 | — | 141 rutor = 4,7 s | — | — | — |
| lyft-camila-fler-danilo-svep-a1s-a23 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-camila-fler-danilo-till-skon-a1-a23 | — | 36 rutor = 1,2 s | — | — | — |
| lyft-camila-fler-danilo-vila-1 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-camila-fler-danilo-vila-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-fler-danilo-vila-3 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-camila-fler-danilo-vila-4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-fler-frasse-dealern-kort-1 | D.C1 | 40 rutor = 1,33 s | 0,37 s | 0,8 s | 0,13 s |
| lyft-camila-fler-frasse-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-camila-fler-frasse-stilla-a1s-2 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-camila-fler-frasse-stilla-a1v-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-camila-fler-frasse-stilla-a1v-2 | — | 185 rutor = 6,17 s | — | — | — |
| lyft-camila-fler-frasse-stilla-a23-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-camila-fler-frasse-stilla-a23-2 | — | 187 rutor = 6,23 s | — | — | — |
| lyft-camila-fler-frasse-vila-1 | — | 70 rutor = 2,33 s | — | — | — |
| lyft-camila-fler-frasse-vila-2 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-camila-fler-frasse-vila-3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-fler-frasse-vila-4 | — | 31 rutor = 1,03 s | — | — | — |
| lyft-camila-fler-frasse-vila-5 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-camila-fler-frasse-vila-6 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-camila-hem-till-bytet-p1-danilo | P1.C1 | 25 rutor = 0,83 s | 0,57 s | — | — |
| lyft-camila-hem-till-bytet-p1-frasse | P1.C1 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-camila-hem-till-bytet-p1c2-danilo | P1.C2 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-camila-hem-till-bytet-p1c2-frasse | P1.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p1c3-danilo | P1.C3 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p1c4-danilo | P1.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p1c5-danilo | P1.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-camila-hem-till-bytet-p1c6-danilo | P1.C6 | 36 rutor = 1,2 s | 0,93 s | — | — |
| lyft-camila-hem-till-bytet-p1c7-danilo | P1.C7 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-camila-hem-till-bytet-p2-danilo | P2.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p2-frasse | P2.C1 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p2c2-danilo | P2.C2 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p2c2-frasse | P2.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-camila-hem-till-bytet-p2c3-danilo | P2.C3 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-camila-hem-till-bytet-p2c4-danilo | P2.C4 | 20 rutor = 0,67 s | 0,4 s | — | — |
| lyft-camila-hem-till-bytet-p2c5-danilo | P2.C5 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-camila-hem-till-bytet-p2c6-danilo | P2.C6 | 82 rutor = 2,73 s | 2,47 s | — | — |
| lyft-camila-hem-till-bytet-p2c7-danilo | P2.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p3-danilo | P3.C1 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-camila-hem-till-bytet-p3-frasse | P3.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-camila-hem-till-bytet-p3c2-danilo | P3.C2 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-camila-hem-till-bytet-p3c2-frasse | P3.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-camila-hem-till-bytet-p3c3-danilo | P3.C3 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-camila-hem-till-bytet-p3c4-danilo | P3.C4 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-camila-hem-till-bytet-p3c5-danilo | P3.C5 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-camila-hem-till-bytet-p3c6-frasse | P3.C6 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-camila-hem-till-bytet-p3c7-danilo | P3.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-camila-hem-till-bytet-p4-danilo | P4.C1 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-camila-hem-till-bytet-p4-frasse | P4.C1 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-camila-hem-till-bytet-p4c2-danilo | P4.C2 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-camila-hem-till-bytet-p4c2-frasse | P4.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-camila-hem-till-bytet-p4c3-danilo | P4.C3 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-camila-hem-till-bytet-p4c4-frasse | P4.C4 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-camila-hem-till-bytet-p4c5-frasse | P4.C5 | 21 rutor = 0,7 s | 0,47 s | — | — |
| lyft-camila-hem-till-bytet-p4c6-danilo | P4.C6 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-camila-hem-till-bytet-p4c7-danilo | P4.C7 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-camila-hem-till-bytet-p5-danilo | P5.C1 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-camila-hem-till-bytet-p5-frasse | P5.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-camila-hem-till-bytet-p5c2-danilo | P5.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p5c2-frasse | P5.C2 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-camila-hem-till-bytet-p5c3-danilo | P5.C3 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-camila-hem-till-bytet-p5c4-danilo | P5.C4 | 22 rutor = 0,73 s | 0,47 s | — | — |
| lyft-camila-hem-till-bytet-p5c5-danilo | P5.C5 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p5c6-frasse | P5.C6 | 64 rutor = 2,13 s | 1,9 s | — | — |
| lyft-camila-hem-till-bytet-p5c7-danilo | P5.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p6-danilo | P6.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p6-frasse | P6.C1 | 30 rutor = 1 s | 0,77 s | — | — |
| lyft-camila-hem-till-bytet-p6c2-danilo | P6.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p6c2-frasse | P6.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p6c3-danilo | P6.C3 | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-camila-hem-till-bytet-p6c4-danilo | P6.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p6c5-danilo | P6.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-camila-hem-till-bytet-p6c6-danilo | P6.C6 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-camila-hem-till-bytet-p6c7-danilo | P6.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-camila-hem-till-bytet-p7-danilo | P7.C1 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-camila-hem-till-bytet-p7-frasse | P7.C1 | 35 rutor = 1,17 s | 0,93 s | — | — |
| lyft-camila-hem-till-bytet-p7c2-danilo | P7.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-camila-hem-till-bytet-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | 0,9 s | — | — |
| lyft-camila-hem-till-bytet-p7c3-frasse | P7.C3 | 31 rutor = 1,03 s | 0,8 s | — | — |
| lyft-camila-hem-till-bytet-p7c4-danilo | P7.C4 | 43 rutor = 1,43 s | 1,17 s | — | — |
| lyft-camila-hem-till-bytet-p7c5-danilo | P7.C5 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-camila-hem-till-bytet-p7c6-danilo | P7.C6 | 37 rutor = 1,23 s | 0,97 s | — | — |
| lyft-camila-hem-till-bytet-p7c7-danilo | P7.C7 | 69 rutor = 2,3 s | 2,03 s | — | — |
| lyft-camila-hem-till-skon-p1-danilo | P1.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p1-frasse | P1.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-camila-hem-till-skon-p1c2-danilo | P1.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p1c2-frasse | P1.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-skon-p2-danilo | P2.C1 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-camila-hem-till-skon-p2-frasse | P2.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-camila-hem-till-skon-p2c2-danilo | P2.C2 | 27 rutor = 0,9 s | — | — | 0,87 s |
| lyft-camila-hem-till-skon-p2c2-frasse | P2.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-camila-hem-till-skon-p3-danilo | P3.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-camila-hem-till-skon-p3-frasse | P3.C1 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-camila-hem-till-skon-p3c2-danilo | P3.C2 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-camila-hem-till-skon-p3c2-frasse | P3.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-skon-p4-danilo | P4.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-camila-hem-till-skon-p4-frasse | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p4c2-danilo | P4.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-skon-p4c2-frasse | P4.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-skon-p5-danilo | P5.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-camila-hem-till-skon-p5-frasse | P5.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p5c2-danilo | P5.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p5c2-frasse | P5.C2 | 39 rutor = 1,3 s | — | — | 1,27 s |
| lyft-camila-hem-till-skon-p6-danilo | P6.C1 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-camila-hem-till-skon-p6-frasse | P6.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-skon-p6c2-danilo | P6.C2 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-camila-hem-till-skon-p6c2-frasse | P6.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-skon-p7-danilo | P7.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-skon-p7-frasse | P7.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-skon-p7c2-danilo | P7.C2 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-camila-hem-till-skon-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-vilan-p1-danilo | P1.C1 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-camila-hem-till-vilan-p1-frasse | P1.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-camila-hem-till-vilan-p1c2-danilo | P1.C2 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-camila-hem-till-vilan-p1c2-frasse | P1.C2 | 53 rutor = 1,77 s | — | — | 1,73 s |
| lyft-camila-hem-till-vilan-p1c3-danilo | P1.C3 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-camila-hem-till-vilan-p1c4-danilo | P1.C4 | 52 rutor = 1,73 s | — | — | 1,7 s |
| lyft-camila-hem-till-vilan-p1c5-danilo | P1.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-camila-hem-till-vilan-p1c6-danilo | P1.C6 | 78 rutor = 2,6 s | — | — | 2,57 s |
| lyft-camila-hem-till-vilan-p1c7-danilo | P1.C7 | 71 rutor = 2,37 s | — | — | 2,33 s |
| lyft-camila-hem-till-vilan-p2-danilo | P2.C1 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-camila-hem-till-vilan-p2-frasse | P2.C1 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-camila-hem-till-vilan-p2c2-danilo | P2.C2 | 45 rutor = 1,5 s | — | — | 1,47 s |
| lyft-camila-hem-till-vilan-p2c2-frasse | P2.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-hem-till-vilan-p2c3-danilo | P2.C3 | 44 rutor = 1,47 s | — | — | 1,43 s |
| lyft-camila-hem-till-vilan-p2c4-danilo | P2.C4 | 62 rutor = 2,07 s | — | — | 2,03 s |
| lyft-camila-hem-till-vilan-p2c5-danilo | P2.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-camila-hem-till-vilan-p2c6-danilo | P2.C6 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-camila-hem-till-vilan-p2c7-danilo | P2.C7 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-camila-hem-till-vilan-p3-danilo | P3.C1 | 41 rutor = 1,37 s | — | — | 1,33 s |
| lyft-camila-hem-till-vilan-p3-frasse | P3.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-vilan-p3c2-danilo | P3.C2 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-camila-hem-till-vilan-p3c2-frasse | P3.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-vilan-p3c3-danilo | P3.C3 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-camila-hem-till-vilan-p3c4-danilo | P3.C4 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-vilan-p3c5-danilo | P3.C5 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-hem-till-vilan-p3c6-frasse | P3.C6 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-camila-hem-till-vilan-p3c7-danilo | P3.C7 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-camila-hem-till-vilan-p4-danilo | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-camila-hem-till-vilan-p4-frasse | P4.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-vilan-p4c2-danilo | P4.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-hem-till-vilan-p4c2-frasse | P4.C2 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-camila-hem-till-vilan-p4c3-danilo | P4.C3 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-vilan-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-camila-hem-till-vilan-p4c5-frasse | P4.C5 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-camila-hem-till-vilan-p4c6-danilo | P4.C6 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p4c7-danilo | P4.C7 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-camila-hem-till-vilan-p5-danilo | P5.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-camila-hem-till-vilan-p5-frasse | P5.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-camila-hem-till-vilan-p5c2-danilo | P5.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p5c2-frasse | P5.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-camila-hem-till-vilan-p5c3-danilo | P5.C3 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-camila-hem-till-vilan-p5c4-danilo | P5.C4 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p5c5-danilo | P5.C5 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p5c6-frasse | P5.C6 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-camila-hem-till-vilan-p5c7-danilo | P5.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-hem-till-vilan-p6-danilo | P6.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-vilan-p6-frasse | P6.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p6c2-danilo | P6.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p6c2-frasse | P6.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-camila-hem-till-vilan-p6c3-danilo | P6.C3 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-camila-hem-till-vilan-p6c4-danilo | P6.C4 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-camila-hem-till-vilan-p6c5-danilo | P6.C5 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-camila-hem-till-vilan-p6c6-danilo | P6.C6 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-camila-hem-till-vilan-p6c7-danilo | P6.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-camila-hem-till-vilan-p7-danilo | P7.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-camila-hem-till-vilan-p7-frasse | P7.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-camila-hem-till-vilan-p7c2-danilo | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-camila-hem-till-vilan-p7c2-frasse | P7.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-camila-hem-till-vilan-p7c3-frasse | P7.C3 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-camila-hem-till-vilan-p7c4-danilo | P7.C4 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-camila-hem-till-vilan-p7c5-danilo | P7.C5 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-camila-hem-till-vilan-p7c6-danilo | P7.C6 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-camila-hem-till-vilan-p7c7-danilo | P7.C7 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-camila-hem | — | 45 rutor = 1,5 s | — | — | — |
| lyft-camila-kort-in | — | 200 rutor = 6,67 s | — | — | — |
| lyft-camila-marker-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-lyft-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-marker-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-camila-p1-danilo | P1.C1 | 87 rutor = 2,9 s | 0,73 s | 0,77 s | 1,37 s |
| lyft-camila-p1-frasse | P1.C1 | 68 rutor = 2,27 s | 0,37 s | 0,67 s | 1,2 s |
| lyft-camila-p1c2-danilo | P1.C2 | 86 rutor = 2,87 s | 0,73 s | 0,77 s | 1,33 s |
| lyft-camila-p1c2-frasse | P1.C2 | 75 rutor = 2,5 s | 0,37 s | 1,1 s | 1 s |
| lyft-camila-p2-danilo | P2.C1 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-camila-p2-frasse | P2.C1 | 63 rutor = 2,1 s | 0,37 s | 0,7 s | 1 s |
| lyft-camila-p2c2-danilo | P2.C2 | 82 rutor = 2,73 s | 0,73 s | 1,13 s | 0,83 s |
| lyft-camila-p2c2-frasse | P2.C2 | 61 rutor = 2,03 s | 0,37 s | 0,67 s | 0,97 s |
| lyft-camila-p3-danilo | P3.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-camila-p3-frasse | P3.C1 | 63 rutor = 2,1 s | 0,37 s | 0,77 s | 0,93 s |
| lyft-camila-p3c2-danilo | P3.C2 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-camila-p3c2-frasse | P3.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-camila-p4-danilo | P4.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-camila-p4-frasse | P4.C1 | 62 rutor = 2,07 s | 0,37 s | 0,73 s | 0,93 s |
| lyft-camila-p4c2-danilo | P4.C2 | 100 rutor = 3,33 s | 0,73 s | 1,7 s | 0,87 s |
| lyft-camila-p4c2-frasse | P4.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-camila-p5-danilo | P5.C1 | 84 rutor = 2,8 s | 0,73 s | 0,73 s | 1,3 s |
| lyft-camila-p5-frasse | P5.C1 | 68 rutor = 2,27 s | 0,37 s | 0,93 s | 0,93 s |
| lyft-camila-p5c2-danilo | P5.C2 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-camila-p5c2-frasse | P5.C2 | 65 rutor = 2,17 s | 0,37 s | 0,83 s | 0,93 s |
| lyft-camila-p6-danilo | P6.C1 | 97 rutor = 3,23 s | 0,73 s | 0,87 s | 1,6 s |
| lyft-camila-p6-frasse | P6.C1 | 67 rutor = 2,23 s | 0,37 s | 0,7 s | 1,13 s |
| lyft-camila-p6c2-danilo | P6.C2 | 96 rutor = 3,2 s | 0,73 s | 0,83 s | 1,6 s |
| lyft-camila-p6c2-frasse | P6.C2 | 65 rutor = 2,17 s | 0,37 s | 0,63 s | 1,13 s |
| lyft-camila-p7-danilo | P7.C1 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-camila-p7-frasse | P7.C1 | 69 rutor = 2,3 s | 0,37 s | 0,73 s | 1,17 s |
| lyft-camila-p7c2-danilo | P7.C2 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-camila-p7c2-frasse | P7.C2 | 68 rutor = 2,27 s | 0,37 s | 0,73 s | 1,13 s |
| lyft-camila-peka-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-peka-pekfinger-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-ratta-p1c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p1c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p2c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p3c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p4c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p5c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p6c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-ratta-p7c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-camila-till-bytet-danilo | — | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-camila-till-bytet-frasse | — | 18 rutor = 0,6 s | 0,37 s | — | — |
| lyft-camila-till-skon | — | 30 rutor = 1 s | — | — | — |
| lyft-camila-vand-eget | — | 115 rutor = 3,83 s | — | — | 0,63 s |
| lyft-camila-vantan-danilo-1 | — | 140 rutor = 4,67 s | — | — | — |
| lyft-camila-vantan-danilo-2 | — | 123 rutor = 4,1 s | — | — | — |
| lyft-camila-vantan-frasse-1 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-camila-vantan-frasse-2 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-camila-vila-danilo-1 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-camila-vila-danilo-2 | — | 39 rutor = 1,3 s | — | — | — |
| lyft-camila-vila-danilo-3 | — | 25 rutor = 0,83 s | — | — | — |
| lyft-camila-vila-danilo-4 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-camila-vila-danilo-5 | — | 60 rutor = 2 s | — | — | — |
| lyft-camila-vila-frasse-1 | — | 55 rutor = 1,83 s | — | — | — |
| lyft-camila-vila-frasse-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-camila-vila-frasse-3 | — | 37 rutor = 1,23 s | — | — | — |
| lyft-camila-vila-frasse-4 | — | 34 rutor = 1,13 s | — | — | — |
| lyft-camila-vila-frasse-5 | — | 51 rutor = 1,7 s | — | — | — |
| lyft-grund-byt-vila | — | 38 rutor = 1,27 s | — | — | — |
| lyft-grund-bytet-p1-danilo | P1.C1 | 58 rutor = 1,93 s | 0 s | 0,53 s | 1,37 s |
| lyft-grund-bytet-p1-frasse | P1.C1 | 51 rutor = 1,7 s | 0 s | 0,47 s | 1,2 s |
| lyft-grund-bytet-p1c2-danilo | P1.C2 | 57 rutor = 1,9 s | 0 s | 0,53 s | 1,33 s |
| lyft-grund-bytet-p1c2-frasse | P1.C2 | 58 rutor = 1,93 s | 0 s | 0,9 s | 1 s |
| lyft-grund-bytet-p1c3-danilo | P1.C3 | 59 rutor = 1,97 s | 0 s | 0,57 s | 1,37 s |
| lyft-grund-bytet-p1c4-danilo | P1.C4 | 61 rutor = 2,03 s | 0 s | 0,63 s | 1,37 s |
| lyft-grund-bytet-p1c5-danilo | P1.C5 | 62 rutor = 2,07 s | 0 s | 0,63 s | 1,4 s |
| lyft-grund-bytet-p1c6-danilo | P1.C6 | 64 rutor = 2,13 s | 0 s | 0,67 s | 1,43 s |
| lyft-grund-bytet-p1c7-danilo | P1.C7 | 63 rutor = 2,1 s | 0 s | 0,67 s | 1,4 s |
| lyft-grund-bytet-p2-danilo | P2.C1 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-grund-bytet-p2-frasse | P2.C1 | 46 rutor = 1,53 s | 0 s | 0,5 s | 1 s |
| lyft-grund-bytet-p2c2-danilo | P2.C2 | 53 rutor = 1,77 s | 0 s | 0,9 s | 0,83 s |
| lyft-grund-bytet-p2c2-frasse | P2.C2 | 44 rutor = 1,47 s | 0 s | 0,47 s | 0,97 s |
| lyft-grund-bytet-p2c3-danilo | P2.C3 | 51 rutor = 1,7 s | 0 s | 0,83 s | 0,83 s |
| lyft-grund-bytet-p2c4-danilo | P2.C4 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-grund-bytet-p2c5-danilo | P2.C5 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-grund-bytet-p2c6-danilo | P2.C6 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-grund-bytet-p2c7-danilo | P2.C7 | 52 rutor = 1,73 s | 0 s | 0,87 s | 0,83 s |
| lyft-grund-bytet-p3-danilo | P3.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-grund-bytet-p3-frasse | P3.C1 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-grund-bytet-p3c2-danilo | P3.C2 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-grund-bytet-p3c2-frasse | P3.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-grund-bytet-p3c3-danilo | P3.C3 | 50 rutor = 1,67 s | 0 s | 0,7 s | 0,93 s |
| lyft-grund-bytet-p3c4-danilo | P3.C4 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-grund-bytet-p3c5-danilo | P3.C5 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-grund-bytet-p3c6-frasse | P3.C6 | 42 rutor = 1,4 s | 0 s | 0,4 s | 0,97 s |
| lyft-grund-bytet-p3c7-danilo | P3.C7 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-grund-bytet-p4-danilo | P4.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-grund-bytet-p4-frasse | P4.C1 | 45 rutor = 1,5 s | 0 s | 0,53 s | 0,93 s |
| lyft-grund-bytet-p4c2-danilo | P4.C2 | 71 rutor = 2,37 s | 0 s | 1,47 s | 0,87 s |
| lyft-grund-bytet-p4c2-frasse | P4.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-grund-bytet-p4c3-danilo | P4.C3 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-grund-bytet-p4c5-frasse | P4.C5 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-grund-bytet-p4c6-danilo | P4.C6 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p4c7-danilo | P4.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p5-danilo | P5.C1 | 55 rutor = 1,83 s | 0 s | 0,5 s | 1,3 s |
| lyft-grund-bytet-p5-frasse | P5.C1 | 51 rutor = 1,7 s | 0 s | 0,73 s | 0,93 s |
| lyft-grund-bytet-p5c2-danilo | P5.C2 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-grund-bytet-p5c2-frasse | P5.C2 | 48 rutor = 1,6 s | 0 s | 0,63 s | 0,93 s |
| lyft-grund-bytet-p5c3-danilo | P5.C3 | 51 rutor = 1,7 s | 0 s | 0,4 s | 1,27 s |
| lyft-grund-bytet-p5c4-danilo | P5.C4 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p5c5-danilo | P5.C5 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p5c6-frasse | P5.C6 | 41 rutor = 1,37 s | 0 s | 0,4 s | 0,93 s |
| lyft-grund-bytet-p5c7-danilo | P5.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-grund-bytet-p6-danilo | P6.C1 | 68 rutor = 2,27 s | 0 s | 0,63 s | 1,6 s |
| lyft-grund-bytet-p6-frasse | P6.C1 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-grund-bytet-p6c2-danilo | P6.C2 | 67 rutor = 2,23 s | 0 s | 0,6 s | 1,6 s |
| lyft-grund-bytet-p6c2-frasse | P6.C2 | 48 rutor = 1,6 s | 0 s | 0,43 s | 1,13 s |
| lyft-grund-bytet-p6c3-danilo | P6.C3 | 61 rutor = 2,03 s | 0 s | 0,53 s | 1,47 s |
| lyft-grund-bytet-p6c4-danilo | P6.C4 | 56 rutor = 1,87 s | 0 s | 0,47 s | 1,37 s |
| lyft-grund-bytet-p6c5-danilo | P6.C5 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-grund-bytet-p6c6-danilo | P6.C6 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-grund-bytet-p6c7-danilo | P6.C7 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-grund-bytet-p7-danilo | P7.C1 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-grund-bytet-p7-frasse | P7.C1 | 52 rutor = 1,73 s | 0 s | 0,53 s | 1,17 s |
| lyft-grund-bytet-p7c2-danilo | P7.C2 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-grund-bytet-p7c2-frasse | P7.C2 | 51 rutor = 1,7 s | 0 s | 0,53 s | 1,13 s |
| lyft-grund-bytet-p7c3-frasse | P7.C3 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-grund-bytet-p7c4-danilo | P7.C4 | 58 rutor = 1,93 s | 0 s | 0,6 s | 1,3 s |
| lyft-grund-bytet-p7c5-danilo | P7.C5 | 56 rutor = 1,87 s | 0 s | 0,57 s | 1,27 s |
| lyft-grund-bytet-p7c6-danilo | P7.C6 | 55 rutor = 1,83 s | 0 s | 0,53 s | 1,27 s |
| lyft-grund-bytet-p7c7-danilo | P7.C7 | 54 rutor = 1,8 s | 0 s | 0,5 s | 1,27 s |
| lyft-grund-eget-c1-hem-danilo | D.C1 | 20 rutor = 0,67 s | — | — | 0,63 s |
| lyft-grund-eget-c1-hem-frasse | D.C1 | 25 rutor = 0,83 s | — | — | 0,8 s |
| lyft-grund-eget-c2-danilo | D.C2 | 65 rutor = 2,17 s | 0,57 s | 0,8 s | 0,77 s |
| lyft-grund-eget-c3-danilo | D.C3 | 66 rutor = 2,2 s | 0,57 s | 0,87 s | 0,73 s |
| lyft-grund-eget-c4-danilo | D.C4 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-grund-eget-c5-danilo | D.C5 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-grund-eget-c6-danilo | D.C6 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-grund-eget-c7-danilo | D.C7 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-grund-fler-danilo-dealern-kort-1 | D.C1 | 45 rutor = 1,5 s | 0,57 s | 0,83 s | 0,07 s |
| lyft-grund-fler-danilo-hem-a23-a1v | — | 34 rutor = 1,13 s | — | — | — |
| lyft-grund-fler-danilo-hem-a3d-a1 | D.C1 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-fler-danilo-stilla-a1-1 | — | 101 rutor = 3,37 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a1-kort-1 | — | 40 rutor = 1,33 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a1s-2 | — | 119 rutor = 3,97 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a1v-1 | — | 208 rutor = 6,93 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a1v-2 | — | 136 rutor = 4,53 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a23-1 | — | 214 rutor = 7,13 s | — | — | — |
| lyft-grund-fler-danilo-stilla-a23-2 | — | 141 rutor = 4,7 s | — | — | — |
| lyft-grund-fler-danilo-svep-a1s-a23 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-grund-fler-danilo-till-skon-a1-a23 | — | 36 rutor = 1,2 s | — | — | — |
| lyft-grund-fler-danilo-vila-1 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-grund-fler-danilo-vila-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-fler-danilo-vila-3 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-grund-fler-danilo-vila-4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-fler-frasse-dealern-kort-1 | D.C1 | 40 rutor = 1,33 s | 0,37 s | 0,8 s | 0,13 s |
| lyft-grund-fler-frasse-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-grund-fler-frasse-stilla-a1s-2 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-grund-fler-frasse-stilla-a1v-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-grund-fler-frasse-stilla-a1v-2 | — | 185 rutor = 6,17 s | — | — | — |
| lyft-grund-fler-frasse-stilla-a23-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-grund-fler-frasse-stilla-a23-2 | — | 187 rutor = 6,23 s | — | — | — |
| lyft-grund-fler-frasse-vila-1 | — | 70 rutor = 2,33 s | — | — | — |
| lyft-grund-fler-frasse-vila-2 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-grund-fler-frasse-vila-3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-fler-frasse-vila-4 | — | 31 rutor = 1,03 s | — | — | — |
| lyft-grund-fler-frasse-vila-5 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-grund-fler-frasse-vila-6 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-grund-hem-till-bytet-p1-danilo | P1.C1 | 25 rutor = 0,83 s | 0,57 s | — | — |
| lyft-grund-hem-till-bytet-p1-frasse | P1.C1 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-grund-hem-till-bytet-p1c2-danilo | P1.C2 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-grund-hem-till-bytet-p1c2-frasse | P1.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p1c3-danilo | P1.C3 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p1c4-danilo | P1.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p1c5-danilo | P1.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-grund-hem-till-bytet-p1c6-danilo | P1.C6 | 36 rutor = 1,2 s | 0,93 s | — | — |
| lyft-grund-hem-till-bytet-p1c7-danilo | P1.C7 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-grund-hem-till-bytet-p2-danilo | P2.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p2-frasse | P2.C1 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p2c2-danilo | P2.C2 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p2c2-frasse | P2.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-grund-hem-till-bytet-p2c3-danilo | P2.C3 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-grund-hem-till-bytet-p2c4-danilo | P2.C4 | 20 rutor = 0,67 s | 0,4 s | — | — |
| lyft-grund-hem-till-bytet-p2c5-danilo | P2.C5 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-grund-hem-till-bytet-p2c6-danilo | P2.C6 | 82 rutor = 2,73 s | 2,47 s | — | — |
| lyft-grund-hem-till-bytet-p2c7-danilo | P2.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p3-danilo | P3.C1 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-grund-hem-till-bytet-p3-frasse | P3.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-grund-hem-till-bytet-p3c2-danilo | P3.C2 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-grund-hem-till-bytet-p3c2-frasse | P3.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-grund-hem-till-bytet-p3c3-danilo | P3.C3 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-grund-hem-till-bytet-p3c4-danilo | P3.C4 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-grund-hem-till-bytet-p3c5-danilo | P3.C5 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-grund-hem-till-bytet-p3c6-frasse | P3.C6 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-grund-hem-till-bytet-p3c7-danilo | P3.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-grund-hem-till-bytet-p4-danilo | P4.C1 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-grund-hem-till-bytet-p4-frasse | P4.C1 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-grund-hem-till-bytet-p4c2-danilo | P4.C2 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-grund-hem-till-bytet-p4c2-frasse | P4.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-grund-hem-till-bytet-p4c3-danilo | P4.C3 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-grund-hem-till-bytet-p4c4-frasse | P4.C4 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-grund-hem-till-bytet-p4c5-frasse | P4.C5 | 21 rutor = 0,7 s | 0,47 s | — | — |
| lyft-grund-hem-till-bytet-p4c6-danilo | P4.C6 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-grund-hem-till-bytet-p4c7-danilo | P4.C7 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-grund-hem-till-bytet-p5-danilo | P5.C1 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-grund-hem-till-bytet-p5-frasse | P5.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-grund-hem-till-bytet-p5c2-danilo | P5.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p5c2-frasse | P5.C2 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-grund-hem-till-bytet-p5c3-danilo | P5.C3 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-grund-hem-till-bytet-p5c4-danilo | P5.C4 | 22 rutor = 0,73 s | 0,47 s | — | — |
| lyft-grund-hem-till-bytet-p5c5-danilo | P5.C5 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p5c6-frasse | P5.C6 | 64 rutor = 2,13 s | 1,9 s | — | — |
| lyft-grund-hem-till-bytet-p5c7-danilo | P5.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p6-danilo | P6.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p6-frasse | P6.C1 | 30 rutor = 1 s | 0,77 s | — | — |
| lyft-grund-hem-till-bytet-p6c2-danilo | P6.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p6c2-frasse | P6.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p6c3-danilo | P6.C3 | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-grund-hem-till-bytet-p6c4-danilo | P6.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p6c5-danilo | P6.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-grund-hem-till-bytet-p6c6-danilo | P6.C6 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-grund-hem-till-bytet-p6c7-danilo | P6.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-grund-hem-till-bytet-p7-danilo | P7.C1 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-grund-hem-till-bytet-p7-frasse | P7.C1 | 35 rutor = 1,17 s | 0,93 s | — | — |
| lyft-grund-hem-till-bytet-p7c2-danilo | P7.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-grund-hem-till-bytet-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | 0,9 s | — | — |
| lyft-grund-hem-till-bytet-p7c3-frasse | P7.C3 | 31 rutor = 1,03 s | 0,8 s | — | — |
| lyft-grund-hem-till-bytet-p7c4-danilo | P7.C4 | 43 rutor = 1,43 s | 1,17 s | — | — |
| lyft-grund-hem-till-bytet-p7c5-danilo | P7.C5 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-grund-hem-till-bytet-p7c6-danilo | P7.C6 | 37 rutor = 1,23 s | 0,97 s | — | — |
| lyft-grund-hem-till-bytet-p7c7-danilo | P7.C7 | 69 rutor = 2,3 s | 2,03 s | — | — |
| lyft-grund-hem-till-skon-p1-danilo | P1.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p1-frasse | P1.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-grund-hem-till-skon-p1c2-danilo | P1.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p1c2-frasse | P1.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-skon-p2-danilo | P2.C1 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-grund-hem-till-skon-p2-frasse | P2.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-grund-hem-till-skon-p2c2-danilo | P2.C2 | 27 rutor = 0,9 s | — | — | 0,87 s |
| lyft-grund-hem-till-skon-p2c2-frasse | P2.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-grund-hem-till-skon-p3-danilo | P3.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-grund-hem-till-skon-p3-frasse | P3.C1 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-grund-hem-till-skon-p3c2-danilo | P3.C2 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-grund-hem-till-skon-p3c2-frasse | P3.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-skon-p4-danilo | P4.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-grund-hem-till-skon-p4-frasse | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p4c2-danilo | P4.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-skon-p4c2-frasse | P4.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-skon-p5-danilo | P5.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-grund-hem-till-skon-p5-frasse | P5.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p5c2-danilo | P5.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p5c2-frasse | P5.C2 | 39 rutor = 1,3 s | — | — | 1,27 s |
| lyft-grund-hem-till-skon-p6-danilo | P6.C1 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-grund-hem-till-skon-p6-frasse | P6.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-skon-p6c2-danilo | P6.C2 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-grund-hem-till-skon-p6c2-frasse | P6.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-skon-p7-danilo | P7.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-skon-p7-frasse | P7.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-skon-p7c2-danilo | P7.C2 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-grund-hem-till-skon-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-vilan-p1-danilo | P1.C1 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-grund-hem-till-vilan-p1-frasse | P1.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-grund-hem-till-vilan-p1c2-danilo | P1.C2 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-grund-hem-till-vilan-p1c2-frasse | P1.C2 | 53 rutor = 1,77 s | — | — | 1,73 s |
| lyft-grund-hem-till-vilan-p1c3-danilo | P1.C3 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-grund-hem-till-vilan-p1c4-danilo | P1.C4 | 52 rutor = 1,73 s | — | — | 1,7 s |
| lyft-grund-hem-till-vilan-p1c5-danilo | P1.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-grund-hem-till-vilan-p1c6-danilo | P1.C6 | 78 rutor = 2,6 s | — | — | 2,57 s |
| lyft-grund-hem-till-vilan-p1c7-danilo | P1.C7 | 71 rutor = 2,37 s | — | — | 2,33 s |
| lyft-grund-hem-till-vilan-p2-danilo | P2.C1 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-grund-hem-till-vilan-p2-frasse | P2.C1 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-grund-hem-till-vilan-p2c2-danilo | P2.C2 | 45 rutor = 1,5 s | — | — | 1,47 s |
| lyft-grund-hem-till-vilan-p2c2-frasse | P2.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-hem-till-vilan-p2c3-danilo | P2.C3 | 44 rutor = 1,47 s | — | — | 1,43 s |
| lyft-grund-hem-till-vilan-p2c4-danilo | P2.C4 | 62 rutor = 2,07 s | — | — | 2,03 s |
| lyft-grund-hem-till-vilan-p2c5-danilo | P2.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-grund-hem-till-vilan-p2c6-danilo | P2.C6 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-grund-hem-till-vilan-p2c7-danilo | P2.C7 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-grund-hem-till-vilan-p3-danilo | P3.C1 | 41 rutor = 1,37 s | — | — | 1,33 s |
| lyft-grund-hem-till-vilan-p3-frasse | P3.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-vilan-p3c2-danilo | P3.C2 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-grund-hem-till-vilan-p3c2-frasse | P3.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-vilan-p3c3-danilo | P3.C3 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-grund-hem-till-vilan-p3c4-danilo | P3.C4 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-vilan-p3c5-danilo | P3.C5 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-hem-till-vilan-p3c6-frasse | P3.C6 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-grund-hem-till-vilan-p3c7-danilo | P3.C7 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-grund-hem-till-vilan-p4-danilo | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-grund-hem-till-vilan-p4-frasse | P4.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-vilan-p4c2-danilo | P4.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-hem-till-vilan-p4c2-frasse | P4.C2 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-grund-hem-till-vilan-p4c3-danilo | P4.C3 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-vilan-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-grund-hem-till-vilan-p4c5-frasse | P4.C5 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-grund-hem-till-vilan-p4c6-danilo | P4.C6 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p4c7-danilo | P4.C7 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-grund-hem-till-vilan-p5-danilo | P5.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-grund-hem-till-vilan-p5-frasse | P5.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-grund-hem-till-vilan-p5c2-danilo | P5.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p5c2-frasse | P5.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-grund-hem-till-vilan-p5c3-danilo | P5.C3 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-grund-hem-till-vilan-p5c4-danilo | P5.C4 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p5c5-danilo | P5.C5 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p5c6-frasse | P5.C6 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-grund-hem-till-vilan-p5c7-danilo | P5.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-hem-till-vilan-p6-danilo | P6.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-vilan-p6-frasse | P6.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p6c2-danilo | P6.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p6c2-frasse | P6.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-grund-hem-till-vilan-p6c3-danilo | P6.C3 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-grund-hem-till-vilan-p6c4-danilo | P6.C4 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-grund-hem-till-vilan-p6c5-danilo | P6.C5 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-grund-hem-till-vilan-p6c6-danilo | P6.C6 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-grund-hem-till-vilan-p6c7-danilo | P6.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-grund-hem-till-vilan-p7-danilo | P7.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-grund-hem-till-vilan-p7-frasse | P7.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-grund-hem-till-vilan-p7c2-danilo | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-grund-hem-till-vilan-p7c2-frasse | P7.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-grund-hem-till-vilan-p7c3-frasse | P7.C3 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-grund-hem-till-vilan-p7c4-danilo | P7.C4 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-grund-hem-till-vilan-p7c5-danilo | P7.C5 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-grund-hem-till-vilan-p7c6-danilo | P7.C6 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-grund-hem-till-vilan-p7c7-danilo | P7.C7 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-grund-hem | — | 45 rutor = 1,5 s | — | — | — |
| lyft-grund-kort-in | — | 200 rutor = 6,67 s | — | — | — |
| lyft-grund-marker-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-lyft-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-marker-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-grund-p1-danilo | P1.C1 | 87 rutor = 2,9 s | 0,73 s | 0,77 s | 1,37 s |
| lyft-grund-p1-frasse | P1.C1 | 68 rutor = 2,27 s | 0,37 s | 0,67 s | 1,2 s |
| lyft-grund-p1c2-danilo | P1.C2 | 86 rutor = 2,87 s | 0,73 s | 0,77 s | 1,33 s |
| lyft-grund-p1c2-frasse | P1.C2 | 75 rutor = 2,5 s | 0,37 s | 1,1 s | 1 s |
| lyft-grund-p2-danilo | P2.C1 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-grund-p2-frasse | P2.C1 | 63 rutor = 2,1 s | 0,37 s | 0,7 s | 1 s |
| lyft-grund-p2c2-danilo | P2.C2 | 82 rutor = 2,73 s | 0,73 s | 1,13 s | 0,83 s |
| lyft-grund-p2c2-frasse | P2.C2 | 61 rutor = 2,03 s | 0,37 s | 0,67 s | 0,97 s |
| lyft-grund-p3-danilo | P3.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-grund-p3-frasse | P3.C1 | 63 rutor = 2,1 s | 0,37 s | 0,77 s | 0,93 s |
| lyft-grund-p3c2-danilo | P3.C2 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-grund-p3c2-frasse | P3.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-grund-p4-danilo | P4.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-grund-p4-frasse | P4.C1 | 62 rutor = 2,07 s | 0,37 s | 0,73 s | 0,93 s |
| lyft-grund-p4c2-danilo | P4.C2 | 100 rutor = 3,33 s | 0,73 s | 1,7 s | 0,87 s |
| lyft-grund-p4c2-frasse | P4.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-grund-p5-danilo | P5.C1 | 84 rutor = 2,8 s | 0,73 s | 0,73 s | 1,3 s |
| lyft-grund-p5-frasse | P5.C1 | 68 rutor = 2,27 s | 0,37 s | 0,93 s | 0,93 s |
| lyft-grund-p5c2-danilo | P5.C2 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-grund-p5c2-frasse | P5.C2 | 65 rutor = 2,17 s | 0,37 s | 0,83 s | 0,93 s |
| lyft-grund-p6-danilo | P6.C1 | 97 rutor = 3,23 s | 0,73 s | 0,87 s | 1,6 s |
| lyft-grund-p6-frasse | P6.C1 | 67 rutor = 2,23 s | 0,37 s | 0,7 s | 1,13 s |
| lyft-grund-p6c2-danilo | P6.C2 | 96 rutor = 3,2 s | 0,73 s | 0,83 s | 1,6 s |
| lyft-grund-p6c2-frasse | P6.C2 | 65 rutor = 2,17 s | 0,37 s | 0,63 s | 1,13 s |
| lyft-grund-p7-danilo | P7.C1 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-grund-p7-frasse | P7.C1 | 69 rutor = 2,3 s | 0,37 s | 0,73 s | 1,17 s |
| lyft-grund-p7c2-danilo | P7.C2 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-grund-p7c2-frasse | P7.C2 | 68 rutor = 2,27 s | 0,37 s | 0,73 s | 1,13 s |
| lyft-grund-peka-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-peka-pekfinger-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-ratta-p1c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p1c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p2c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p3c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p4c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p5c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p6c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-ratta-p7c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-grund-till-bytet-danilo | — | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-grund-till-bytet-frasse | — | 18 rutor = 0,6 s | 0,37 s | — | — |
| lyft-grund-till-skon | — | 30 rutor = 1 s | — | — | — |
| lyft-grund-vand-eget | — | 115 rutor = 3,83 s | — | — | 0,63 s |
| lyft-grund-vantan-danilo-1 | — | 140 rutor = 4,67 s | — | — | — |
| lyft-grund-vantan-danilo-2 | — | 123 rutor = 4,1 s | — | — | — |
| lyft-grund-vantan-frasse-1 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-grund-vantan-frasse-2 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-grund-vila-danilo-1 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-grund-vila-danilo-2 | — | 39 rutor = 1,3 s | — | — | — |
| lyft-grund-vila-danilo-3 | — | 25 rutor = 0,83 s | — | — | — |
| lyft-grund-vila-danilo-4 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-grund-vila-danilo-5 | — | 60 rutor = 2 s | — | — | — |
| lyft-grund-vila-frasse-1 | — | 55 rutor = 1,83 s | — | — | — |
| lyft-grund-vila-frasse-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-grund-vila-frasse-3 | — | 37 rutor = 1,23 s | — | — | — |
| lyft-grund-vila-frasse-4 | — | 34 rutor = 1,13 s | — | — | — |
| lyft-grund-vila-frasse-5 | — | 51 rutor = 1,7 s | — | — | — |
| lyft-linh-byt-vila | — | 38 rutor = 1,27 s | — | — | — |
| lyft-linh-bytet-p1-danilo | P1.C1 | 58 rutor = 1,93 s | 0 s | 0,53 s | 1,37 s |
| lyft-linh-bytet-p1-frasse | P1.C1 | 51 rutor = 1,7 s | 0 s | 0,47 s | 1,2 s |
| lyft-linh-bytet-p1c2-danilo | P1.C2 | 57 rutor = 1,9 s | 0 s | 0,53 s | 1,33 s |
| lyft-linh-bytet-p1c2-frasse | P1.C2 | 58 rutor = 1,93 s | 0 s | 0,9 s | 1 s |
| lyft-linh-bytet-p1c3-danilo | P1.C3 | 59 rutor = 1,97 s | 0 s | 0,57 s | 1,37 s |
| lyft-linh-bytet-p1c4-danilo | P1.C4 | 61 rutor = 2,03 s | 0 s | 0,63 s | 1,37 s |
| lyft-linh-bytet-p1c5-danilo | P1.C5 | 62 rutor = 2,07 s | 0 s | 0,63 s | 1,4 s |
| lyft-linh-bytet-p1c6-danilo | P1.C6 | 64 rutor = 2,13 s | 0 s | 0,67 s | 1,43 s |
| lyft-linh-bytet-p1c7-danilo | P1.C7 | 63 rutor = 2,1 s | 0 s | 0,67 s | 1,4 s |
| lyft-linh-bytet-p2-danilo | P2.C1 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-linh-bytet-p2-frasse | P2.C1 | 46 rutor = 1,53 s | 0 s | 0,5 s | 1 s |
| lyft-linh-bytet-p2c2-danilo | P2.C2 | 53 rutor = 1,77 s | 0 s | 0,9 s | 0,83 s |
| lyft-linh-bytet-p2c2-frasse | P2.C2 | 44 rutor = 1,47 s | 0 s | 0,47 s | 0,97 s |
| lyft-linh-bytet-p2c3-danilo | P2.C3 | 51 rutor = 1,7 s | 0 s | 0,83 s | 0,83 s |
| lyft-linh-bytet-p2c4-danilo | P2.C4 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-linh-bytet-p2c5-danilo | P2.C5 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-linh-bytet-p2c6-danilo | P2.C6 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-linh-bytet-p2c7-danilo | P2.C7 | 52 rutor = 1,73 s | 0 s | 0,87 s | 0,83 s |
| lyft-linh-bytet-p3-danilo | P3.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-linh-bytet-p3-frasse | P3.C1 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-linh-bytet-p3c2-danilo | P3.C2 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-linh-bytet-p3c2-frasse | P3.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-linh-bytet-p3c3-danilo | P3.C3 | 50 rutor = 1,67 s | 0 s | 0,7 s | 0,93 s |
| lyft-linh-bytet-p3c4-danilo | P3.C4 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-linh-bytet-p3c5-danilo | P3.C5 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-linh-bytet-p3c6-frasse | P3.C6 | 42 rutor = 1,4 s | 0 s | 0,4 s | 0,97 s |
| lyft-linh-bytet-p3c7-danilo | P3.C7 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-linh-bytet-p4-danilo | P4.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-linh-bytet-p4-frasse | P4.C1 | 45 rutor = 1,5 s | 0 s | 0,53 s | 0,93 s |
| lyft-linh-bytet-p4c2-danilo | P4.C2 | 71 rutor = 2,37 s | 0 s | 1,47 s | 0,87 s |
| lyft-linh-bytet-p4c2-frasse | P4.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-linh-bytet-p4c3-danilo | P4.C3 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-linh-bytet-p4c5-frasse | P4.C5 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-linh-bytet-p4c6-danilo | P4.C6 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p4c7-danilo | P4.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p5-danilo | P5.C1 | 55 rutor = 1,83 s | 0 s | 0,5 s | 1,3 s |
| lyft-linh-bytet-p5-frasse | P5.C1 | 51 rutor = 1,7 s | 0 s | 0,73 s | 0,93 s |
| lyft-linh-bytet-p5c2-danilo | P5.C2 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-linh-bytet-p5c2-frasse | P5.C2 | 48 rutor = 1,6 s | 0 s | 0,63 s | 0,93 s |
| lyft-linh-bytet-p5c3-danilo | P5.C3 | 51 rutor = 1,7 s | 0 s | 0,4 s | 1,27 s |
| lyft-linh-bytet-p5c4-danilo | P5.C4 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p5c5-danilo | P5.C5 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p5c6-frasse | P5.C6 | 41 rutor = 1,37 s | 0 s | 0,4 s | 0,93 s |
| lyft-linh-bytet-p5c7-danilo | P5.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-linh-bytet-p6-danilo | P6.C1 | 68 rutor = 2,27 s | 0 s | 0,63 s | 1,6 s |
| lyft-linh-bytet-p6-frasse | P6.C1 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-linh-bytet-p6c2-danilo | P6.C2 | 67 rutor = 2,23 s | 0 s | 0,6 s | 1,6 s |
| lyft-linh-bytet-p6c2-frasse | P6.C2 | 48 rutor = 1,6 s | 0 s | 0,43 s | 1,13 s |
| lyft-linh-bytet-p6c3-danilo | P6.C3 | 61 rutor = 2,03 s | 0 s | 0,53 s | 1,47 s |
| lyft-linh-bytet-p6c4-danilo | P6.C4 | 56 rutor = 1,87 s | 0 s | 0,47 s | 1,37 s |
| lyft-linh-bytet-p6c5-danilo | P6.C5 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-linh-bytet-p6c6-danilo | P6.C6 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-linh-bytet-p6c7-danilo | P6.C7 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-linh-bytet-p7-danilo | P7.C1 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-linh-bytet-p7-frasse | P7.C1 | 52 rutor = 1,73 s | 0 s | 0,53 s | 1,17 s |
| lyft-linh-bytet-p7c2-danilo | P7.C2 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-linh-bytet-p7c2-frasse | P7.C2 | 51 rutor = 1,7 s | 0 s | 0,53 s | 1,13 s |
| lyft-linh-bytet-p7c3-frasse | P7.C3 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-linh-bytet-p7c4-danilo | P7.C4 | 58 rutor = 1,93 s | 0 s | 0,6 s | 1,3 s |
| lyft-linh-bytet-p7c5-danilo | P7.C5 | 56 rutor = 1,87 s | 0 s | 0,57 s | 1,27 s |
| lyft-linh-bytet-p7c6-danilo | P7.C6 | 55 rutor = 1,83 s | 0 s | 0,53 s | 1,27 s |
| lyft-linh-bytet-p7c7-danilo | P7.C7 | 54 rutor = 1,8 s | 0 s | 0,5 s | 1,27 s |
| lyft-linh-eget-c1-hem-danilo | D.C1 | 20 rutor = 0,67 s | — | — | 0,63 s |
| lyft-linh-eget-c1-hem-frasse | D.C1 | 25 rutor = 0,83 s | — | — | 0,8 s |
| lyft-linh-eget-c2-danilo | D.C2 | 65 rutor = 2,17 s | 0,57 s | 0,8 s | 0,77 s |
| lyft-linh-eget-c3-danilo | D.C3 | 66 rutor = 2,2 s | 0,57 s | 0,87 s | 0,73 s |
| lyft-linh-eget-c4-danilo | D.C4 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-linh-eget-c5-danilo | D.C5 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-linh-eget-c6-danilo | D.C6 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-linh-eget-c7-danilo | D.C7 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-linh-fler-danilo-dealern-kort-1 | D.C1 | 45 rutor = 1,5 s | 0,57 s | 0,83 s | 0,07 s |
| lyft-linh-fler-danilo-hem-a23-a1v | — | 34 rutor = 1,13 s | — | — | — |
| lyft-linh-fler-danilo-hem-a3d-a1 | D.C1 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-fler-danilo-stilla-a1-1 | — | 101 rutor = 3,37 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a1-kort-1 | — | 40 rutor = 1,33 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a1s-2 | — | 119 rutor = 3,97 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a1v-1 | — | 208 rutor = 6,93 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a1v-2 | — | 136 rutor = 4,53 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a23-1 | — | 214 rutor = 7,13 s | — | — | — |
| lyft-linh-fler-danilo-stilla-a23-2 | — | 141 rutor = 4,7 s | — | — | — |
| lyft-linh-fler-danilo-svep-a1s-a23 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-linh-fler-danilo-till-skon-a1-a23 | — | 36 rutor = 1,2 s | — | — | — |
| lyft-linh-fler-danilo-vila-1 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-linh-fler-danilo-vila-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-fler-danilo-vila-3 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-linh-fler-danilo-vila-4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-fler-frasse-dealern-kort-1 | D.C1 | 40 rutor = 1,33 s | 0,37 s | 0,8 s | 0,13 s |
| lyft-linh-fler-frasse-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-linh-fler-frasse-stilla-a1s-2 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-linh-fler-frasse-stilla-a1v-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-linh-fler-frasse-stilla-a1v-2 | — | 185 rutor = 6,17 s | — | — | — |
| lyft-linh-fler-frasse-stilla-a23-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-linh-fler-frasse-stilla-a23-2 | — | 187 rutor = 6,23 s | — | — | — |
| lyft-linh-fler-frasse-vila-1 | — | 70 rutor = 2,33 s | — | — | — |
| lyft-linh-fler-frasse-vila-2 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-linh-fler-frasse-vila-3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-fler-frasse-vila-4 | — | 31 rutor = 1,03 s | — | — | — |
| lyft-linh-fler-frasse-vila-5 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-linh-fler-frasse-vila-6 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-linh-hem-till-bytet-p1-danilo | P1.C1 | 25 rutor = 0,83 s | 0,57 s | — | — |
| lyft-linh-hem-till-bytet-p1-frasse | P1.C1 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-linh-hem-till-bytet-p1c2-danilo | P1.C2 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-linh-hem-till-bytet-p1c2-frasse | P1.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p1c3-danilo | P1.C3 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p1c4-danilo | P1.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p1c5-danilo | P1.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-linh-hem-till-bytet-p1c6-danilo | P1.C6 | 36 rutor = 1,2 s | 0,93 s | — | — |
| lyft-linh-hem-till-bytet-p1c7-danilo | P1.C7 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-linh-hem-till-bytet-p2-danilo | P2.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p2-frasse | P2.C1 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p2c2-danilo | P2.C2 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p2c2-frasse | P2.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-linh-hem-till-bytet-p2c3-danilo | P2.C3 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-linh-hem-till-bytet-p2c4-danilo | P2.C4 | 20 rutor = 0,67 s | 0,4 s | — | — |
| lyft-linh-hem-till-bytet-p2c5-danilo | P2.C5 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-linh-hem-till-bytet-p2c6-danilo | P2.C6 | 82 rutor = 2,73 s | 2,47 s | — | — |
| lyft-linh-hem-till-bytet-p2c7-danilo | P2.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p3-danilo | P3.C1 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-linh-hem-till-bytet-p3-frasse | P3.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-linh-hem-till-bytet-p3c2-danilo | P3.C2 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-linh-hem-till-bytet-p3c2-frasse | P3.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-linh-hem-till-bytet-p3c3-danilo | P3.C3 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-linh-hem-till-bytet-p3c4-danilo | P3.C4 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-linh-hem-till-bytet-p3c5-danilo | P3.C5 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-linh-hem-till-bytet-p3c6-frasse | P3.C6 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-linh-hem-till-bytet-p3c7-danilo | P3.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-linh-hem-till-bytet-p4-danilo | P4.C1 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-linh-hem-till-bytet-p4-frasse | P4.C1 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-linh-hem-till-bytet-p4c2-danilo | P4.C2 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-linh-hem-till-bytet-p4c2-frasse | P4.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-linh-hem-till-bytet-p4c3-danilo | P4.C3 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-linh-hem-till-bytet-p4c4-frasse | P4.C4 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-linh-hem-till-bytet-p4c5-frasse | P4.C5 | 21 rutor = 0,7 s | 0,47 s | — | — |
| lyft-linh-hem-till-bytet-p4c6-danilo | P4.C6 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-linh-hem-till-bytet-p4c7-danilo | P4.C7 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-linh-hem-till-bytet-p5-danilo | P5.C1 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-linh-hem-till-bytet-p5-frasse | P5.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-linh-hem-till-bytet-p5c2-danilo | P5.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p5c2-frasse | P5.C2 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-linh-hem-till-bytet-p5c3-danilo | P5.C3 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-linh-hem-till-bytet-p5c4-danilo | P5.C4 | 22 rutor = 0,73 s | 0,47 s | — | — |
| lyft-linh-hem-till-bytet-p5c5-danilo | P5.C5 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p5c6-frasse | P5.C6 | 64 rutor = 2,13 s | 1,9 s | — | — |
| lyft-linh-hem-till-bytet-p5c7-danilo | P5.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p6-danilo | P6.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p6-frasse | P6.C1 | 30 rutor = 1 s | 0,77 s | — | — |
| lyft-linh-hem-till-bytet-p6c2-danilo | P6.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p6c2-frasse | P6.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p6c3-danilo | P6.C3 | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-linh-hem-till-bytet-p6c4-danilo | P6.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p6c5-danilo | P6.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-linh-hem-till-bytet-p6c6-danilo | P6.C6 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-linh-hem-till-bytet-p6c7-danilo | P6.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-linh-hem-till-bytet-p7-danilo | P7.C1 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-linh-hem-till-bytet-p7-frasse | P7.C1 | 35 rutor = 1,17 s | 0,93 s | — | — |
| lyft-linh-hem-till-bytet-p7c2-danilo | P7.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-linh-hem-till-bytet-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | 0,9 s | — | — |
| lyft-linh-hem-till-bytet-p7c3-frasse | P7.C3 | 31 rutor = 1,03 s | 0,8 s | — | — |
| lyft-linh-hem-till-bytet-p7c4-danilo | P7.C4 | 43 rutor = 1,43 s | 1,17 s | — | — |
| lyft-linh-hem-till-bytet-p7c5-danilo | P7.C5 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-linh-hem-till-bytet-p7c6-danilo | P7.C6 | 37 rutor = 1,23 s | 0,97 s | — | — |
| lyft-linh-hem-till-bytet-p7c7-danilo | P7.C7 | 69 rutor = 2,3 s | 2,03 s | — | — |
| lyft-linh-hem-till-skon-p1-danilo | P1.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p1-frasse | P1.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-linh-hem-till-skon-p1c2-danilo | P1.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p1c2-frasse | P1.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-skon-p2-danilo | P2.C1 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-linh-hem-till-skon-p2-frasse | P2.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-linh-hem-till-skon-p2c2-danilo | P2.C2 | 27 rutor = 0,9 s | — | — | 0,87 s |
| lyft-linh-hem-till-skon-p2c2-frasse | P2.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-linh-hem-till-skon-p3-danilo | P3.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-linh-hem-till-skon-p3-frasse | P3.C1 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-linh-hem-till-skon-p3c2-danilo | P3.C2 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-linh-hem-till-skon-p3c2-frasse | P3.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-skon-p4-danilo | P4.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-linh-hem-till-skon-p4-frasse | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p4c2-danilo | P4.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-skon-p4c2-frasse | P4.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-skon-p5-danilo | P5.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-linh-hem-till-skon-p5-frasse | P5.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p5c2-danilo | P5.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p5c2-frasse | P5.C2 | 39 rutor = 1,3 s | — | — | 1,27 s |
| lyft-linh-hem-till-skon-p6-danilo | P6.C1 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-linh-hem-till-skon-p6-frasse | P6.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-skon-p6c2-danilo | P6.C2 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-linh-hem-till-skon-p6c2-frasse | P6.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-skon-p7-danilo | P7.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-skon-p7-frasse | P7.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-skon-p7c2-danilo | P7.C2 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-linh-hem-till-skon-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-vilan-p1-danilo | P1.C1 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-linh-hem-till-vilan-p1-frasse | P1.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-linh-hem-till-vilan-p1c2-danilo | P1.C2 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-linh-hem-till-vilan-p1c2-frasse | P1.C2 | 53 rutor = 1,77 s | — | — | 1,73 s |
| lyft-linh-hem-till-vilan-p1c3-danilo | P1.C3 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-linh-hem-till-vilan-p1c4-danilo | P1.C4 | 52 rutor = 1,73 s | — | — | 1,7 s |
| lyft-linh-hem-till-vilan-p1c5-danilo | P1.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-linh-hem-till-vilan-p1c6-danilo | P1.C6 | 78 rutor = 2,6 s | — | — | 2,57 s |
| lyft-linh-hem-till-vilan-p1c7-danilo | P1.C7 | 71 rutor = 2,37 s | — | — | 2,33 s |
| lyft-linh-hem-till-vilan-p2-danilo | P2.C1 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-linh-hem-till-vilan-p2-frasse | P2.C1 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-linh-hem-till-vilan-p2c2-danilo | P2.C2 | 45 rutor = 1,5 s | — | — | 1,47 s |
| lyft-linh-hem-till-vilan-p2c2-frasse | P2.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-hem-till-vilan-p2c3-danilo | P2.C3 | 44 rutor = 1,47 s | — | — | 1,43 s |
| lyft-linh-hem-till-vilan-p2c4-danilo | P2.C4 | 62 rutor = 2,07 s | — | — | 2,03 s |
| lyft-linh-hem-till-vilan-p2c5-danilo | P2.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-linh-hem-till-vilan-p2c6-danilo | P2.C6 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-linh-hem-till-vilan-p2c7-danilo | P2.C7 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-linh-hem-till-vilan-p3-danilo | P3.C1 | 41 rutor = 1,37 s | — | — | 1,33 s |
| lyft-linh-hem-till-vilan-p3-frasse | P3.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-vilan-p3c2-danilo | P3.C2 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-linh-hem-till-vilan-p3c2-frasse | P3.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-vilan-p3c3-danilo | P3.C3 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-linh-hem-till-vilan-p3c4-danilo | P3.C4 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-vilan-p3c5-danilo | P3.C5 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-hem-till-vilan-p3c6-frasse | P3.C6 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-linh-hem-till-vilan-p3c7-danilo | P3.C7 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-linh-hem-till-vilan-p4-danilo | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-linh-hem-till-vilan-p4-frasse | P4.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-vilan-p4c2-danilo | P4.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-hem-till-vilan-p4c2-frasse | P4.C2 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-linh-hem-till-vilan-p4c3-danilo | P4.C3 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-vilan-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-linh-hem-till-vilan-p4c5-frasse | P4.C5 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-linh-hem-till-vilan-p4c6-danilo | P4.C6 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p4c7-danilo | P4.C7 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-linh-hem-till-vilan-p5-danilo | P5.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-linh-hem-till-vilan-p5-frasse | P5.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-linh-hem-till-vilan-p5c2-danilo | P5.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p5c2-frasse | P5.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-linh-hem-till-vilan-p5c3-danilo | P5.C3 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-linh-hem-till-vilan-p5c4-danilo | P5.C4 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p5c5-danilo | P5.C5 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p5c6-frasse | P5.C6 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-linh-hem-till-vilan-p5c7-danilo | P5.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-hem-till-vilan-p6-danilo | P6.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-vilan-p6-frasse | P6.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p6c2-danilo | P6.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p6c2-frasse | P6.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-linh-hem-till-vilan-p6c3-danilo | P6.C3 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-linh-hem-till-vilan-p6c4-danilo | P6.C4 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-linh-hem-till-vilan-p6c5-danilo | P6.C5 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-linh-hem-till-vilan-p6c6-danilo | P6.C6 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-linh-hem-till-vilan-p6c7-danilo | P6.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-linh-hem-till-vilan-p7-danilo | P7.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-linh-hem-till-vilan-p7-frasse | P7.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-linh-hem-till-vilan-p7c2-danilo | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-linh-hem-till-vilan-p7c2-frasse | P7.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-linh-hem-till-vilan-p7c3-frasse | P7.C3 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-linh-hem-till-vilan-p7c4-danilo | P7.C4 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-linh-hem-till-vilan-p7c5-danilo | P7.C5 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-linh-hem-till-vilan-p7c6-danilo | P7.C6 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-linh-hem-till-vilan-p7c7-danilo | P7.C7 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-linh-hem | — | 45 rutor = 1,5 s | — | — | — |
| lyft-linh-kort-in | — | 200 rutor = 6,67 s | — | — | — |
| lyft-linh-marker-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-lyft-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-marker-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-linh-p1-danilo | P1.C1 | 87 rutor = 2,9 s | 0,73 s | 0,77 s | 1,37 s |
| lyft-linh-p1-frasse | P1.C1 | 68 rutor = 2,27 s | 0,37 s | 0,67 s | 1,2 s |
| lyft-linh-p1c2-danilo | P1.C2 | 86 rutor = 2,87 s | 0,73 s | 0,77 s | 1,33 s |
| lyft-linh-p1c2-frasse | P1.C2 | 75 rutor = 2,5 s | 0,37 s | 1,1 s | 1 s |
| lyft-linh-p2-danilo | P2.C1 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-linh-p2-frasse | P2.C1 | 63 rutor = 2,1 s | 0,37 s | 0,7 s | 1 s |
| lyft-linh-p2c2-danilo | P2.C2 | 82 rutor = 2,73 s | 0,73 s | 1,13 s | 0,83 s |
| lyft-linh-p2c2-frasse | P2.C2 | 61 rutor = 2,03 s | 0,37 s | 0,67 s | 0,97 s |
| lyft-linh-p3-danilo | P3.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-linh-p3-frasse | P3.C1 | 63 rutor = 2,1 s | 0,37 s | 0,77 s | 0,93 s |
| lyft-linh-p3c2-danilo | P3.C2 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-linh-p3c2-frasse | P3.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-linh-p4-danilo | P4.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-linh-p4-frasse | P4.C1 | 62 rutor = 2,07 s | 0,37 s | 0,73 s | 0,93 s |
| lyft-linh-p4c2-danilo | P4.C2 | 100 rutor = 3,33 s | 0,73 s | 1,7 s | 0,87 s |
| lyft-linh-p4c2-frasse | P4.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-linh-p5-danilo | P5.C1 | 84 rutor = 2,8 s | 0,73 s | 0,73 s | 1,3 s |
| lyft-linh-p5-frasse | P5.C1 | 68 rutor = 2,27 s | 0,37 s | 0,93 s | 0,93 s |
| lyft-linh-p5c2-danilo | P5.C2 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-linh-p5c2-frasse | P5.C2 | 65 rutor = 2,17 s | 0,37 s | 0,83 s | 0,93 s |
| lyft-linh-p6-danilo | P6.C1 | 97 rutor = 3,23 s | 0,73 s | 0,87 s | 1,6 s |
| lyft-linh-p6-frasse | P6.C1 | 67 rutor = 2,23 s | 0,37 s | 0,7 s | 1,13 s |
| lyft-linh-p6c2-danilo | P6.C2 | 96 rutor = 3,2 s | 0,73 s | 0,83 s | 1,6 s |
| lyft-linh-p6c2-frasse | P6.C2 | 65 rutor = 2,17 s | 0,37 s | 0,63 s | 1,13 s |
| lyft-linh-p7-danilo | P7.C1 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-linh-p7-frasse | P7.C1 | 69 rutor = 2,3 s | 0,37 s | 0,73 s | 1,17 s |
| lyft-linh-p7c2-danilo | P7.C2 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-linh-p7c2-frasse | P7.C2 | 68 rutor = 2,27 s | 0,37 s | 0,73 s | 1,13 s |
| lyft-linh-peka-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-peka-pekfinger-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-ratta-p1c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p1c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p2c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p3c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p4c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p5c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p6c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-ratta-p7c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-linh-till-bytet-danilo | — | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-linh-till-bytet-frasse | — | 18 rutor = 0,6 s | 0,37 s | — | — |
| lyft-linh-till-skon | — | 30 rutor = 1 s | — | — | — |
| lyft-linh-vand-eget | — | 115 rutor = 3,83 s | — | — | 0,63 s |
| lyft-linh-vantan-danilo-1 | — | 140 rutor = 4,67 s | — | — | — |
| lyft-linh-vantan-danilo-2 | — | 123 rutor = 4,1 s | — | — | — |
| lyft-linh-vantan-frasse-1 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-linh-vantan-frasse-2 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-linh-vila-danilo-1 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-linh-vila-danilo-2 | — | 39 rutor = 1,3 s | — | — | — |
| lyft-linh-vila-danilo-3 | — | 25 rutor = 0,83 s | — | — | — |
| lyft-linh-vila-danilo-4 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-linh-vila-danilo-5 | — | 60 rutor = 2 s | — | — | — |
| lyft-linh-vila-frasse-1 | — | 55 rutor = 1,83 s | — | — | — |
| lyft-linh-vila-frasse-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-linh-vila-frasse-3 | — | 37 rutor = 1,23 s | — | — | — |
| lyft-linh-vila-frasse-4 | — | 34 rutor = 1,13 s | — | — | — |
| lyft-linh-vila-frasse-5 | — | 51 rutor = 1,7 s | — | — | — |
| lyft-viktor-byt-vila | — | 38 rutor = 1,27 s | — | — | — |
| lyft-viktor-bytet-p1-danilo | P1.C1 | 58 rutor = 1,93 s | 0 s | 0,53 s | 1,37 s |
| lyft-viktor-bytet-p1-frasse | P1.C1 | 51 rutor = 1,7 s | 0 s | 0,47 s | 1,2 s |
| lyft-viktor-bytet-p1c2-danilo | P1.C2 | 57 rutor = 1,9 s | 0 s | 0,53 s | 1,33 s |
| lyft-viktor-bytet-p1c2-frasse | P1.C2 | 58 rutor = 1,93 s | 0 s | 0,9 s | 1 s |
| lyft-viktor-bytet-p1c3-danilo | P1.C3 | 59 rutor = 1,97 s | 0 s | 0,57 s | 1,37 s |
| lyft-viktor-bytet-p1c4-danilo | P1.C4 | 61 rutor = 2,03 s | 0 s | 0,63 s | 1,37 s |
| lyft-viktor-bytet-p1c5-danilo | P1.C5 | 62 rutor = 2,07 s | 0 s | 0,63 s | 1,4 s |
| lyft-viktor-bytet-p1c6-danilo | P1.C6 | 64 rutor = 2,13 s | 0 s | 0,67 s | 1,43 s |
| lyft-viktor-bytet-p1c7-danilo | P1.C7 | 63 rutor = 2,1 s | 0 s | 0,67 s | 1,4 s |
| lyft-viktor-bytet-p2-danilo | P2.C1 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-viktor-bytet-p2-frasse | P2.C1 | 46 rutor = 1,53 s | 0 s | 0,5 s | 1 s |
| lyft-viktor-bytet-p2c2-danilo | P2.C2 | 53 rutor = 1,77 s | 0 s | 0,9 s | 0,83 s |
| lyft-viktor-bytet-p2c2-frasse | P2.C2 | 44 rutor = 1,47 s | 0 s | 0,47 s | 0,97 s |
| lyft-viktor-bytet-p2c3-danilo | P2.C3 | 51 rutor = 1,7 s | 0 s | 0,83 s | 0,83 s |
| lyft-viktor-bytet-p2c4-danilo | P2.C4 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-viktor-bytet-p2c5-danilo | P2.C5 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-viktor-bytet-p2c6-danilo | P2.C6 | 54 rutor = 1,8 s | 0 s | 0,43 s | 1,33 s |
| lyft-viktor-bytet-p2c7-danilo | P2.C7 | 52 rutor = 1,73 s | 0 s | 0,87 s | 0,83 s |
| lyft-viktor-bytet-p3-danilo | P3.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-viktor-bytet-p3-frasse | P3.C1 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-viktor-bytet-p3c2-danilo | P3.C2 | 54 rutor = 1,8 s | 0 s | 0,83 s | 0,93 s |
| lyft-viktor-bytet-p3c2-frasse | P3.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-viktor-bytet-p3c3-danilo | P3.C3 | 50 rutor = 1,67 s | 0 s | 0,7 s | 0,93 s |
| lyft-viktor-bytet-p3c4-danilo | P3.C4 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-viktor-bytet-p3c5-danilo | P3.C5 | 49 rutor = 1,63 s | 0 s | 0,7 s | 0,9 s |
| lyft-viktor-bytet-p3c6-frasse | P3.C6 | 42 rutor = 1,4 s | 0 s | 0,4 s | 0,97 s |
| lyft-viktor-bytet-p3c7-danilo | P3.C7 | 46 rutor = 1,53 s | 0 s | 0,57 s | 0,93 s |
| lyft-viktor-bytet-p4-danilo | P4.C1 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-viktor-bytet-p4-frasse | P4.C1 | 45 rutor = 1,5 s | 0 s | 0,53 s | 0,93 s |
| lyft-viktor-bytet-p4c2-danilo | P4.C2 | 71 rutor = 2,37 s | 0 s | 1,47 s | 0,87 s |
| lyft-viktor-bytet-p4c2-frasse | P4.C2 | 43 rutor = 1,43 s | 0 s | 0,47 s | 0,93 s |
| lyft-viktor-bytet-p4c3-danilo | P4.C3 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-viktor-bytet-p4c5-frasse | P4.C5 | 42 rutor = 1,4 s | 0 s | 0,43 s | 0,93 s |
| lyft-viktor-bytet-p4c6-danilo | P4.C6 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p4c7-danilo | P4.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p5-danilo | P5.C1 | 55 rutor = 1,83 s | 0 s | 0,5 s | 1,3 s |
| lyft-viktor-bytet-p5-frasse | P5.C1 | 51 rutor = 1,7 s | 0 s | 0,73 s | 0,93 s |
| lyft-viktor-bytet-p5c2-danilo | P5.C2 | 53 rutor = 1,77 s | 0 s | 0,47 s | 1,27 s |
| lyft-viktor-bytet-p5c2-frasse | P5.C2 | 48 rutor = 1,6 s | 0 s | 0,63 s | 0,93 s |
| lyft-viktor-bytet-p5c3-danilo | P5.C3 | 51 rutor = 1,7 s | 0 s | 0,4 s | 1,27 s |
| lyft-viktor-bytet-p5c4-danilo | P5.C4 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p5c5-danilo | P5.C5 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p5c6-frasse | P5.C6 | 41 rutor = 1,37 s | 0 s | 0,4 s | 0,93 s |
| lyft-viktor-bytet-p5c7-danilo | P5.C7 | 50 rutor = 1,67 s | 0 s | 0,4 s | 1,23 s |
| lyft-viktor-bytet-p6-danilo | P6.C1 | 68 rutor = 2,27 s | 0 s | 0,63 s | 1,6 s |
| lyft-viktor-bytet-p6-frasse | P6.C1 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-viktor-bytet-p6c2-danilo | P6.C2 | 67 rutor = 2,23 s | 0 s | 0,6 s | 1,6 s |
| lyft-viktor-bytet-p6c2-frasse | P6.C2 | 48 rutor = 1,6 s | 0 s | 0,43 s | 1,13 s |
| lyft-viktor-bytet-p6c3-danilo | P6.C3 | 61 rutor = 2,03 s | 0 s | 0,53 s | 1,47 s |
| lyft-viktor-bytet-p6c4-danilo | P6.C4 | 56 rutor = 1,87 s | 0 s | 0,47 s | 1,37 s |
| lyft-viktor-bytet-p6c5-danilo | P6.C5 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-viktor-bytet-p6c6-danilo | P6.C6 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-viktor-bytet-p6c7-danilo | P6.C7 | 51 rutor = 1,7 s | 0 s | 0,43 s | 1,23 s |
| lyft-viktor-bytet-p7-danilo | P7.C1 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-viktor-bytet-p7-frasse | P7.C1 | 52 rutor = 1,73 s | 0 s | 0,53 s | 1,17 s |
| lyft-viktor-bytet-p7c2-danilo | P7.C2 | 61 rutor = 2,03 s | 0 s | 0,57 s | 1,43 s |
| lyft-viktor-bytet-p7c2-frasse | P7.C2 | 51 rutor = 1,7 s | 0 s | 0,53 s | 1,13 s |
| lyft-viktor-bytet-p7c3-frasse | P7.C3 | 50 rutor = 1,67 s | 0 s | 0,5 s | 1,13 s |
| lyft-viktor-bytet-p7c4-danilo | P7.C4 | 58 rutor = 1,93 s | 0 s | 0,6 s | 1,3 s |
| lyft-viktor-bytet-p7c5-danilo | P7.C5 | 56 rutor = 1,87 s | 0 s | 0,57 s | 1,27 s |
| lyft-viktor-bytet-p7c6-danilo | P7.C6 | 55 rutor = 1,83 s | 0 s | 0,53 s | 1,27 s |
| lyft-viktor-bytet-p7c7-danilo | P7.C7 | 54 rutor = 1,8 s | 0 s | 0,5 s | 1,27 s |
| lyft-viktor-eget-c1-hem-danilo | D.C1 | 20 rutor = 0,67 s | — | — | 0,63 s |
| lyft-viktor-eget-c1-hem-frasse | D.C1 | 25 rutor = 0,83 s | — | — | 0,8 s |
| lyft-viktor-eget-c2-danilo | D.C2 | 65 rutor = 2,17 s | 0,57 s | 0,8 s | 0,77 s |
| lyft-viktor-eget-c3-danilo | D.C3 | 66 rutor = 2,2 s | 0,57 s | 0,87 s | 0,73 s |
| lyft-viktor-eget-c4-danilo | D.C4 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-viktor-eget-c5-danilo | D.C5 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-viktor-eget-c6-danilo | D.C6 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-viktor-eget-c7-danilo | D.C7 | 68 rutor = 2,27 s | 0,57 s | 0,87 s | 0,8 s |
| lyft-viktor-fler-danilo-dealern-kort-1 | D.C1 | 45 rutor = 1,5 s | 0,57 s | 0,83 s | 0,07 s |
| lyft-viktor-fler-danilo-hem-a23-a1v | — | 34 rutor = 1,13 s | — | — | — |
| lyft-viktor-fler-danilo-hem-a3d-a1 | D.C1 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-fler-danilo-stilla-a1-1 | — | 101 rutor = 3,37 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a1-kort-1 | — | 40 rutor = 1,33 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a1s-2 | — | 119 rutor = 3,97 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a1v-1 | — | 208 rutor = 6,93 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a1v-2 | — | 136 rutor = 4,53 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a23-1 | — | 214 rutor = 7,13 s | — | — | — |
| lyft-viktor-fler-danilo-stilla-a23-2 | — | 141 rutor = 4,7 s | — | — | — |
| lyft-viktor-fler-danilo-svep-a1s-a23 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-viktor-fler-danilo-till-skon-a1-a23 | — | 36 rutor = 1,2 s | — | — | — |
| lyft-viktor-fler-danilo-vila-1 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-viktor-fler-danilo-vila-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-fler-danilo-vila-3 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-viktor-fler-danilo-vila-4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-fler-frasse-dealern-kort-1 | D.C1 | 40 rutor = 1,33 s | 0,37 s | 0,8 s | 0,13 s |
| lyft-viktor-fler-frasse-stilla-a1s-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-viktor-fler-frasse-stilla-a1s-2 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-viktor-fler-frasse-stilla-a1v-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-viktor-fler-frasse-stilla-a1v-2 | — | 185 rutor = 6,17 s | — | — | — |
| lyft-viktor-fler-frasse-stilla-a23-1 | — | 241 rutor = 8,03 s | — | — | — |
| lyft-viktor-fler-frasse-stilla-a23-2 | — | 187 rutor = 6,23 s | — | — | — |
| lyft-viktor-fler-frasse-vila-1 | — | 70 rutor = 2,33 s | — | — | — |
| lyft-viktor-fler-frasse-vila-2 | — | 52 rutor = 1,73 s | — | — | — |
| lyft-viktor-fler-frasse-vila-3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-fler-frasse-vila-4 | — | 31 rutor = 1,03 s | — | — | — |
| lyft-viktor-fler-frasse-vila-5 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-viktor-fler-frasse-vila-6 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-viktor-hem-till-bytet-p1-danilo | P1.C1 | 25 rutor = 0,83 s | 0,57 s | — | — |
| lyft-viktor-hem-till-bytet-p1-frasse | P1.C1 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-viktor-hem-till-bytet-p1c2-danilo | P1.C2 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-viktor-hem-till-bytet-p1c2-frasse | P1.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p1c3-danilo | P1.C3 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p1c4-danilo | P1.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p1c5-danilo | P1.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-viktor-hem-till-bytet-p1c6-danilo | P1.C6 | 36 rutor = 1,2 s | 0,93 s | — | — |
| lyft-viktor-hem-till-bytet-p1c7-danilo | P1.C7 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-viktor-hem-till-bytet-p2-danilo | P2.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p2-frasse | P2.C1 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p2c2-danilo | P2.C2 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p2c2-frasse | P2.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-viktor-hem-till-bytet-p2c3-danilo | P2.C3 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-viktor-hem-till-bytet-p2c4-danilo | P2.C4 | 20 rutor = 0,67 s | 0,4 s | — | — |
| lyft-viktor-hem-till-bytet-p2c5-danilo | P2.C5 | 24 rutor = 0,8 s | 0,53 s | — | — |
| lyft-viktor-hem-till-bytet-p2c6-danilo | P2.C6 | 82 rutor = 2,73 s | 2,47 s | — | — |
| lyft-viktor-hem-till-bytet-p2c7-danilo | P2.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p3-danilo | P3.C1 | 34 rutor = 1,13 s | 0,87 s | — | — |
| lyft-viktor-hem-till-bytet-p3-frasse | P3.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-viktor-hem-till-bytet-p3c2-danilo | P3.C2 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-viktor-hem-till-bytet-p3c2-frasse | P3.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-viktor-hem-till-bytet-p3c3-danilo | P3.C3 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-viktor-hem-till-bytet-p3c4-danilo | P3.C4 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-viktor-hem-till-bytet-p3c5-danilo | P3.C5 | 17 rutor = 0,57 s | 0,3 s | — | — |
| lyft-viktor-hem-till-bytet-p3c6-frasse | P3.C6 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-viktor-hem-till-bytet-p3c7-danilo | P3.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-viktor-hem-till-bytet-p4-danilo | P4.C1 | 28 rutor = 0,93 s | 0,67 s | — | — |
| lyft-viktor-hem-till-bytet-p4-frasse | P4.C1 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-viktor-hem-till-bytet-p4c2-danilo | P4.C2 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-viktor-hem-till-bytet-p4c2-frasse | P4.C2 | 19 rutor = 0,63 s | 0,4 s | — | — |
| lyft-viktor-hem-till-bytet-p4c3-danilo | P4.C3 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-viktor-hem-till-bytet-p4c4-frasse | P4.C4 | 20 rutor = 0,67 s | 0,43 s | — | — |
| lyft-viktor-hem-till-bytet-p4c5-frasse | P4.C5 | 21 rutor = 0,7 s | 0,47 s | — | — |
| lyft-viktor-hem-till-bytet-p4c6-danilo | P4.C6 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-viktor-hem-till-bytet-p4c7-danilo | P4.C7 | 26 rutor = 0,87 s | 0,6 s | — | — |
| lyft-viktor-hem-till-bytet-p5-danilo | P5.C1 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-viktor-hem-till-bytet-p5-frasse | P5.C1 | 25 rutor = 0,83 s | 0,6 s | — | — |
| lyft-viktor-hem-till-bytet-p5c2-danilo | P5.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p5c2-frasse | P5.C2 | 22 rutor = 0,73 s | 0,5 s | — | — |
| lyft-viktor-hem-till-bytet-p5c3-danilo | P5.C3 | 21 rutor = 0,7 s | 0,43 s | — | — |
| lyft-viktor-hem-till-bytet-p5c4-danilo | P5.C4 | 22 rutor = 0,73 s | 0,47 s | — | — |
| lyft-viktor-hem-till-bytet-p5c5-danilo | P5.C5 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p5c6-frasse | P5.C6 | 64 rutor = 2,13 s | 1,9 s | — | — |
| lyft-viktor-hem-till-bytet-p5c7-danilo | P5.C7 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p6-danilo | P6.C1 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p6-frasse | P6.C1 | 30 rutor = 1 s | 0,77 s | — | — |
| lyft-viktor-hem-till-bytet-p6c2-danilo | P6.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p6c2-frasse | P6.C2 | 28 rutor = 0,93 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p6c3-danilo | P6.C3 | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-viktor-hem-till-bytet-p6c4-danilo | P6.C4 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p6c5-danilo | P6.C5 | 31 rutor = 1,03 s | 0,77 s | — | — |
| lyft-viktor-hem-till-bytet-p6c6-danilo | P6.C6 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-viktor-hem-till-bytet-p6c7-danilo | P6.C7 | 33 rutor = 1,1 s | 0,83 s | — | — |
| lyft-viktor-hem-till-bytet-p7-danilo | P7.C1 | 29 rutor = 0,97 s | 0,7 s | — | — |
| lyft-viktor-hem-till-bytet-p7-frasse | P7.C1 | 35 rutor = 1,17 s | 0,93 s | — | — |
| lyft-viktor-hem-till-bytet-p7c2-danilo | P7.C2 | 27 rutor = 0,9 s | 0,63 s | — | — |
| lyft-viktor-hem-till-bytet-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | 0,9 s | — | — |
| lyft-viktor-hem-till-bytet-p7c3-frasse | P7.C3 | 31 rutor = 1,03 s | 0,8 s | — | — |
| lyft-viktor-hem-till-bytet-p7c4-danilo | P7.C4 | 43 rutor = 1,43 s | 1,17 s | — | — |
| lyft-viktor-hem-till-bytet-p7c5-danilo | P7.C5 | 38 rutor = 1,27 s | 1 s | — | — |
| lyft-viktor-hem-till-bytet-p7c6-danilo | P7.C6 | 37 rutor = 1,23 s | 0,97 s | — | — |
| lyft-viktor-hem-till-bytet-p7c7-danilo | P7.C7 | 69 rutor = 2,3 s | 2,03 s | — | — |
| lyft-viktor-hem-till-skon-p1-danilo | P1.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p1-frasse | P1.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-viktor-hem-till-skon-p1c2-danilo | P1.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p1c2-frasse | P1.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-skon-p2-danilo | P2.C1 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-viktor-hem-till-skon-p2-frasse | P2.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-viktor-hem-till-skon-p2c2-danilo | P2.C2 | 27 rutor = 0,9 s | — | — | 0,87 s |
| lyft-viktor-hem-till-skon-p2c2-frasse | P2.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-viktor-hem-till-skon-p3-danilo | P3.C1 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-viktor-hem-till-skon-p3-frasse | P3.C1 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-viktor-hem-till-skon-p3c2-danilo | P3.C2 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-viktor-hem-till-skon-p3c2-frasse | P3.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-skon-p4-danilo | P4.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-viktor-hem-till-skon-p4-frasse | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p4c2-danilo | P4.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-skon-p4c2-frasse | P4.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-skon-p5-danilo | P5.C1 | 38 rutor = 1,27 s | — | — | 1,23 s |
| lyft-viktor-hem-till-skon-p5-frasse | P5.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p5c2-danilo | P5.C2 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p5c2-frasse | P5.C2 | 39 rutor = 1,3 s | — | — | 1,27 s |
| lyft-viktor-hem-till-skon-p6-danilo | P6.C1 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-viktor-hem-till-skon-p6-frasse | P6.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-skon-p6c2-danilo | P6.C2 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-viktor-hem-till-skon-p6c2-frasse | P6.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-skon-p7-danilo | P7.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-skon-p7-frasse | P7.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-skon-p7c2-danilo | P7.C2 | 36 rutor = 1,2 s | — | — | 1,17 s |
| lyft-viktor-hem-till-skon-p7c2-frasse | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-vilan-p1-danilo | P1.C1 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-viktor-hem-till-vilan-p1-frasse | P1.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-viktor-hem-till-vilan-p1c2-danilo | P1.C2 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-viktor-hem-till-vilan-p1c2-frasse | P1.C2 | 53 rutor = 1,77 s | — | — | 1,73 s |
| lyft-viktor-hem-till-vilan-p1c3-danilo | P1.C3 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-viktor-hem-till-vilan-p1c4-danilo | P1.C4 | 52 rutor = 1,73 s | — | — | 1,7 s |
| lyft-viktor-hem-till-vilan-p1c5-danilo | P1.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-viktor-hem-till-vilan-p1c6-danilo | P1.C6 | 78 rutor = 2,6 s | — | — | 2,57 s |
| lyft-viktor-hem-till-vilan-p1c7-danilo | P1.C7 | 71 rutor = 2,37 s | — | — | 2,33 s |
| lyft-viktor-hem-till-vilan-p2-danilo | P2.C1 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-viktor-hem-till-vilan-p2-frasse | P2.C1 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-viktor-hem-till-vilan-p2c2-danilo | P2.C2 | 45 rutor = 1,5 s | — | — | 1,47 s |
| lyft-viktor-hem-till-vilan-p2c2-frasse | P2.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-hem-till-vilan-p2c3-danilo | P2.C3 | 44 rutor = 1,47 s | — | — | 1,43 s |
| lyft-viktor-hem-till-vilan-p2c4-danilo | P2.C4 | 62 rutor = 2,07 s | — | — | 2,03 s |
| lyft-viktor-hem-till-vilan-p2c5-danilo | P2.C5 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-viktor-hem-till-vilan-p2c6-danilo | P2.C6 | 61 rutor = 2,03 s | — | — | 2 s |
| lyft-viktor-hem-till-vilan-p2c7-danilo | P2.C7 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-viktor-hem-till-vilan-p3-danilo | P3.C1 | 41 rutor = 1,37 s | — | — | 1,33 s |
| lyft-viktor-hem-till-vilan-p3-frasse | P3.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-vilan-p3c2-danilo | P3.C2 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-viktor-hem-till-vilan-p3c2-frasse | P3.C2 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-vilan-p3c3-danilo | P3.C3 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-viktor-hem-till-vilan-p3c4-danilo | P3.C4 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-vilan-p3c5-danilo | P3.C5 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-hem-till-vilan-p3c6-frasse | P3.C6 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-viktor-hem-till-vilan-p3c7-danilo | P3.C7 | 55 rutor = 1,83 s | — | — | 1,8 s |
| lyft-viktor-hem-till-vilan-p4-danilo | P4.C1 | 37 rutor = 1,23 s | — | — | 1,2 s |
| lyft-viktor-hem-till-vilan-p4-frasse | P4.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-vilan-p4c2-danilo | P4.C2 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-hem-till-vilan-p4c2-frasse | P4.C2 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-viktor-hem-till-vilan-p4c3-danilo | P4.C3 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-vilan-p4c4-frasse | P4.C4 | 42 rutor = 1,4 s | — | — | 1,37 s |
| lyft-viktor-hem-till-vilan-p4c5-frasse | P4.C5 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-viktor-hem-till-vilan-p4c6-danilo | P4.C6 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p4c7-danilo | P4.C7 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-viktor-hem-till-vilan-p5-danilo | P5.C1 | 33 rutor = 1,1 s | — | — | 1,07 s |
| lyft-viktor-hem-till-vilan-p5-frasse | P5.C1 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-viktor-hem-till-vilan-p5c2-danilo | P5.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p5c2-frasse | P5.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-viktor-hem-till-vilan-p5c3-danilo | P5.C3 | 32 rutor = 1,07 s | — | — | 1,03 s |
| lyft-viktor-hem-till-vilan-p5c4-danilo | P5.C4 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p5c5-danilo | P5.C5 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p5c6-frasse | P5.C6 | 49 rutor = 1,63 s | — | — | 1,6 s |
| lyft-viktor-hem-till-vilan-p5c7-danilo | P5.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-hem-till-vilan-p6-danilo | P6.C1 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-vilan-p6-frasse | P6.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p6c2-danilo | P6.C2 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p6c2-frasse | P6.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-viktor-hem-till-vilan-p6c3-danilo | P6.C3 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-viktor-hem-till-vilan-p6c4-danilo | P6.C4 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-viktor-hem-till-vilan-p6c5-danilo | P6.C5 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-viktor-hem-till-vilan-p6c6-danilo | P6.C6 | 28 rutor = 0,93 s | — | — | 0,9 s |
| lyft-viktor-hem-till-vilan-p6c7-danilo | P6.C7 | 35 rutor = 1,17 s | — | — | 1,13 s |
| lyft-viktor-hem-till-vilan-p7-danilo | P7.C1 | 46 rutor = 1,53 s | — | — | 1,5 s |
| lyft-viktor-hem-till-vilan-p7-frasse | P7.C1 | 31 rutor = 1,03 s | — | — | 1 s |
| lyft-viktor-hem-till-vilan-p7c2-danilo | P7.C2 | 34 rutor = 1,13 s | — | — | 1,1 s |
| lyft-viktor-hem-till-vilan-p7c2-frasse | P7.C2 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-viktor-hem-till-vilan-p7c3-frasse | P7.C3 | 29 rutor = 0,97 s | — | — | 0,93 s |
| lyft-viktor-hem-till-vilan-p7c4-danilo | P7.C4 | 30 rutor = 1 s | — | — | 0,97 s |
| lyft-viktor-hem-till-vilan-p7c5-danilo | P7.C5 | 40 rutor = 1,33 s | — | — | 1,3 s |
| lyft-viktor-hem-till-vilan-p7c6-danilo | P7.C6 | 50 rutor = 1,67 s | — | — | 1,63 s |
| lyft-viktor-hem-till-vilan-p7c7-danilo | P7.C7 | 51 rutor = 1,7 s | — | — | 1,67 s |
| lyft-viktor-hem | — | 45 rutor = 1,5 s | — | — | — |
| lyft-viktor-kort-in | — | 200 rutor = 6,67 s | — | — | — |
| lyft-viktor-marker-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-in-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-lyft-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p1 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p2 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p3 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p4 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p5 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p6 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-marker-ut-p7 | — | 91 rutor = 3,03 s | — | — | — |
| lyft-viktor-p1-danilo | P1.C1 | 87 rutor = 2,9 s | 0,73 s | 0,77 s | 1,37 s |
| lyft-viktor-p1-frasse | P1.C1 | 68 rutor = 2,27 s | 0,37 s | 0,67 s | 1,2 s |
| lyft-viktor-p1c2-danilo | P1.C2 | 86 rutor = 2,87 s | 0,73 s | 0,77 s | 1,33 s |
| lyft-viktor-p1c2-frasse | P1.C2 | 75 rutor = 2,5 s | 0,37 s | 1,1 s | 1 s |
| lyft-viktor-p2-danilo | P2.C1 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-viktor-p2-frasse | P2.C1 | 63 rutor = 2,1 s | 0,37 s | 0,7 s | 1 s |
| lyft-viktor-p2c2-danilo | P2.C2 | 82 rutor = 2,73 s | 0,73 s | 1,13 s | 0,83 s |
| lyft-viktor-p2c2-frasse | P2.C2 | 61 rutor = 2,03 s | 0,37 s | 0,67 s | 0,97 s |
| lyft-viktor-p3-danilo | P3.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-viktor-p3-frasse | P3.C1 | 63 rutor = 2,1 s | 0,37 s | 0,77 s | 0,93 s |
| lyft-viktor-p3c2-danilo | P3.C2 | 83 rutor = 2,77 s | 0,73 s | 1,07 s | 0,93 s |
| lyft-viktor-p3c2-frasse | P3.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-viktor-p4-danilo | P4.C1 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-viktor-p4-frasse | P4.C1 | 62 rutor = 2,07 s | 0,37 s | 0,73 s | 0,93 s |
| lyft-viktor-p4c2-danilo | P4.C2 | 100 rutor = 3,33 s | 0,73 s | 1,7 s | 0,87 s |
| lyft-viktor-p4c2-frasse | P4.C2 | 60 rutor = 2 s | 0,37 s | 0,67 s | 0,93 s |
| lyft-viktor-p5-danilo | P5.C1 | 84 rutor = 2,8 s | 0,73 s | 0,73 s | 1,3 s |
| lyft-viktor-p5-frasse | P5.C1 | 68 rutor = 2,27 s | 0,37 s | 0,93 s | 0,93 s |
| lyft-viktor-p5c2-danilo | P5.C2 | 82 rutor = 2,73 s | 0,73 s | 0,7 s | 1,27 s |
| lyft-viktor-p5c2-frasse | P5.C2 | 65 rutor = 2,17 s | 0,37 s | 0,83 s | 0,93 s |
| lyft-viktor-p6-danilo | P6.C1 | 97 rutor = 3,23 s | 0,73 s | 0,87 s | 1,6 s |
| lyft-viktor-p6-frasse | P6.C1 | 67 rutor = 2,23 s | 0,37 s | 0,7 s | 1,13 s |
| lyft-viktor-p6c2-danilo | P6.C2 | 96 rutor = 3,2 s | 0,73 s | 0,83 s | 1,6 s |
| lyft-viktor-p6c2-frasse | P6.C2 | 65 rutor = 2,17 s | 0,37 s | 0,63 s | 1,13 s |
| lyft-viktor-p7-danilo | P7.C1 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-viktor-p7-frasse | P7.C1 | 69 rutor = 2,3 s | 0,37 s | 0,73 s | 1,17 s |
| lyft-viktor-p7c2-danilo | P7.C2 | 90 rutor = 3 s | 0,73 s | 0,8 s | 1,43 s |
| lyft-viktor-p7c2-frasse | P7.C2 | 68 rutor = 2,27 s | 0,37 s | 0,73 s | 1,13 s |
| lyft-viktor-peka-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p1 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p3 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p4 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p5 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p6 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-peka-pekfinger-p7 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-ratta-p1c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p1c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p2c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p3c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p4c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p5c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p6c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c1 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c2 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c3 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c4 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c5 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c6 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-ratta-p7c7 | — | 9 rutor = 0,3 s | — | — | 0 s |
| lyft-viktor-till-bytet-danilo | — | 30 rutor = 1 s | 0,73 s | — | — |
| lyft-viktor-till-bytet-frasse | — | 18 rutor = 0,6 s | 0,37 s | — | — |
| lyft-viktor-till-skon | — | 30 rutor = 1 s | — | — | — |
| lyft-viktor-vand-eget | — | 115 rutor = 3,83 s | — | — | 0,63 s |
| lyft-viktor-vantan-danilo-1 | — | 140 rutor = 4,67 s | — | — | — |
| lyft-viktor-vantan-danilo-2 | — | 123 rutor = 4,1 s | — | — | — |
| lyft-viktor-vantan-frasse-1 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-viktor-vantan-frasse-2 | — | 177 rutor = 5,9 s | — | — | — |
| lyft-viktor-vila-danilo-1 | — | 49 rutor = 1,63 s | — | — | — |
| lyft-viktor-vila-danilo-2 | — | 39 rutor = 1,3 s | — | — | — |
| lyft-viktor-vila-danilo-3 | — | 25 rutor = 0,83 s | — | — | — |
| lyft-viktor-vila-danilo-4 | — | 61 rutor = 2,03 s | — | — | — |
| lyft-viktor-vila-danilo-5 | — | 60 rutor = 2 s | — | — | — |
| lyft-viktor-vila-frasse-1 | — | 55 rutor = 1,83 s | — | — | — |
| lyft-viktor-vila-frasse-2 | — | 43 rutor = 1,43 s | — | — | — |
| lyft-viktor-vila-frasse-3 | — | 37 rutor = 1,23 s | — | — | — |
| lyft-viktor-vila-frasse-4 | — | 34 rutor = 1,13 s | — | — | — |
| lyft-viktor-vila-frasse-5 | — | 51 rutor = 1,7 s | — | — | — |

De riktiga dealrarnas takt, medianer (inom parentes det minsta och största där stil-filen har räknat det på mer än en antagen höjd för handen):

| Delen | Danilo (dealer A, ser i kameran) | Frasse (dealer B, ser på bordet) | Källa |
| --- | --- | --- | --- |
| Greppet vid skon, tills kortet har lämnat den | 0,2 s | 0,1 s | `stil-*.json tempo.left_at_shoe_s` |
| Vänsterhanden med kortet till mötet | 0,47 s | 0,37 s | `stil-*.json tempo.left_back_with_card_s` |
| Händerna möts, räknat från att vänstern är framme | −0,13 s | −0,13 s | `stil-*.json handover.meets_after_left_arrives_s` |
| Högerhanden ut med kortet | 0,73 s | 0,67 s | `stil-*.json tempo.right_out_s` |
| Högerhanden hem | 0,8 s | 0,6 s | `stil-*.json tempo.right_back_s` |
| Vänsterhanden tillbaka till skon efter släppet | 0,5 s | 0,47 s | `stil-*.json tempo.left_to_shoe_s` |
| Från ett grepp vid skon till nästa, när han ger i följd | 1,32 s | 1,12 s | `stil-*.json tempo.grip_to_grip_when_dealing_on_s` |
| En blinkning | 0,13 s | 0,23 s | `stil-*.json blinks.seconds` |

## 6. Rörelsekatalogen

Rörelseschemat som `dockan/rorelsekatalog.json` har det: det ändras där, inte här.

- **Läge.** Var en hand är, inte en hel bild: H för höger hand och V för vänster (dealerns egna händer; dealerns höger är till vänster i bilden), följt av samma siffror som ankarena: 1 vila, 2 skon, 3 ett kort på bordet, 4 lådan för använda kort. H1 är högern i vila, V2.3 vänstern vid skon, H3P4 högern vid kortet på plats 4.
- **Ankare.** Kallas också nod: en ställning där en bild kan tas och som ett klipp går från och till (Jakob 2026-12-02). En bild, inte en tid: en bestämd ställning där dockan står stilla, och som varje film börjar och slutar exakt i. Ett ankare är ett läge för varje hand (A2.3 = H1 + V2.3). Det är där två klipp kan sättas ihop, och där spelet kan välja vad som kommer härnäst. A står för ankare. Ett ankare kostar en bild per dealer och kamera, så de ska vara få: ett nytt läggs bara till där spelet måste kunna stanna och välja väg.
- **Rörelse.** Ett klipp: en rörelse från ett ankare till ett ankare (ofta tillbaka till samma). Heter efter vad dealern gör. Inuti klippet har händerna var sin tidslinje, som i filmen: vänstern kan ta nästa kort medan högern lägger det förra.
- **Stadium.** Vad dealern håller på med i spelet just nu: VILA, REDO, GIV, TILLBAKA och så vidare. Ett stadium har ett hemankare och en uppsättning klipp som får spelas medan spelet är där: ett grundklipp och varianter. VILA är till exempel ett grundklipp på ungefär en sekund i A1 och ett antal korta klipp som alla börjar och slutar i A1.
- **Schemat.** Ankarena är noderna, klippen är strecken mellan dem, och stadiet säger vilka streck som hör ihop. En runda är en väg genom schemat: A1 - A2.3 - A3P4C1 - A2.3 - A1.
- **Så skrivs ett klipp.** Så skrivs ett klipp (Jakob 2026-12-02: "främst ankare/noder och stadium"): stadiet och två ankare, GIV A2M>A3P4C1. Går klippet genom ett ankare på vägen står det emellan: GIV A2.3>A2M>A3P4C1. Platsen står efter stadiet när handen går ut till en spelare och tillbaka utan att stanna i ett ankare där (en pekning, marker): SPELARENS TUR P4 A1V>A1V. Marker har samma stadium, ankare och plats åt båda hållen och får ordet ut eller in: AVSLUT P4 ut A1>A1. Spelet säger ett stadium och en plats (GIV P4, GIV D, SPELARENS TUR P6, DEALERNS TUR, AVSLUT, VILA), och ordnaren lägger själv till REDO och TILLBAKA mellan korten. Rörelsernas id (TILL-SKON, GIV-FRAN-BYTET och så vidare) är pilarnas namn i filerna; fältet skrivs på varje rörelse säger hur den skrivs, med n för platsen och m för kortet. Ett klipp som täcker flera steg i följd skrivs med stegen i ordning och ett lodstreck emellan, REDO A1>A2.3 | GIV A2.3>A2M>A3P4C1: varje steg är en giltig form för sig, två steg i följd möts i samma ankare, och ett sådant klipp går inte att dela vid ankarna på vägen.
- **Korten.** Korten är ett lager (Jakob 2026-12-02): spelet ritar de liggande korten ovanpå filten och under dealerns händer. Ett kort hör till filmen från att det delas ut till och med rutan där handen har nått nästa ankare, så att kortet aldrig tas bort medan handen eller dess skugga ligger över det ("låta kortet ligga så pass länge att skugga från arm och överlappande händer etc lyckas försvinna ... lika gärna försvinna när t.ex. P3C2 -> nästa ankare"). Därefter ritar lagret det. Därför ingår bordets läge inte i ett klipps namn, och ett klipp passar varje spel. Vilka kort en rörelses film visar står på rörelsen (filmens_kort): inga, kortet som ges, kortet i ankaret rörelsen börjar i, eller korten rörelsen tar i. En ankarbild visar samma kort som filmen har i det ankaret: i ett kortankare just det kortet, i de andra inget, utom där rörelsen som följer tar i ett kort som ligger (vändningen, insamlingen). I insamlingen är korten på filten lagrets (Jakob 2026-12-05): ett svep per plats tar de kort som ligger där, två eller sju, och filmen visar handen och det den bär.
- **Brygga.** En kort rörelse som dockan gör själv, utan förlaga: från ankarets läge till där ett lyft stycke börjar, eller därifrån tillbaka. Den gör klippet aningen längre men låter oss lyfta det bästa stycket även när dealern började lite vid sidan av ankaret.
- **Det som inte härmas.** Det dealern gör som inte ska härmas (sköta skon, en oväntad gest): dockan väntar då i sitt läge tills dealern börjar nästa stycke som börjar i samma läge, den mest lika starten (Jakob 2026-11-27).

### Lägena per hand

Var en hand är när ett klipp börjar och slutar. Bredvid: hur många gånger och hur länge sammanlagt handen står stilla i läget hos de riktiga dealrarna (`live-bj/data/segment.json dealrar.<A|B>.lagen`).

| Läge | Hand | Namn | Var | I ankarena | Status | Danilo (dealer A) | Frasse (dealer B) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | höger | Vila framför | högern vilar på filten framför kroppen, vid eller bredvid de egna korten | A1, A1V, A2.3 | finns | 36 stopp, 114 s | 28 stopp, 144 s |
| H1S | höger | Vila åt sidan | högern utsträckt åt sidan på filten, mot lådan för använda kort: så vilar båda dealrarna medan insatserna läggs | A1S | finns | 5 stopp, 40 s | 11 stopp, 74 s |
| H2M | höger | Vid mötet | högern framme vid kortet i vänsterns hand, mitt framför dealern och en bit åt skon (grunddockans, ett per källa (Danilos och Frasses): högern i handbytets ruta i dealerns giv till plats 4, pekfingret på kortets övre kant och tummen mot dess sida) | A2M | finns | 3 stopp, 13 s | 3 stopp, 1 s |
| H3Pn | höger | Vid kortet på plats n | högern kvar vid kortet den just lagt på plats n (1–7) | A3PnCm | finns | 12 stopp, 12 s | 17 stopp, 5 s |
| H3D | höger | Vid dealerns egna kort | högern vid kortet den just lagt på dealerns egen plats, eller vilar där medan spelarna väljer | A3DCm | finns | 19 stopp, 26 s | 30 stopp, 31 s |
| H4 | höger | Vid lådan | högern lyft vid lådan för använda kort, med korten | — | finns | 3 stopp, 2 s | 2 stopp, 1 s |
| V1 | vänster | Vila framför | vänstern vilar på filten framför kroppen | A1, A1S, A3DCm | finns | 48 stopp, 118 s | 22 stopp, 14 s |
| V1S | vänster | Vila mot skon | vänstern vilar mellan kroppen och skon, där den också lämnar kortet i handbytet: så väntar båda dealrarna medan spelarna väljer | A1V, A2M | finns | 12 stopp, 43 s | 39 stopp, 199 s |
| V2.3 | vänster | Vid skon | vänstern vid skons front, redo att ta kortet | A2.3, A3PnCm | finns | 57 stopp, 74 s | 43 stopp, 67 s |
| V3D | vänster | Vid dealerns egna kort | vänstern vid kortet den lagt på dealerns egen plats, när den ger det ensam | A3DC2 | finns | 14 stopp, 15 s | 10 stopp, 9 s |
| V3Pn | vänster | Vid kortet på plats n | vänstern vid kortet på en plats nära skon (1 och 2), när den ger ensam (dockans vänsterhandsgiv till plats 1 och 2 slutar här) | — | finns | 6 stopp, 6 s | 5 stopp, 8 s |

### Ankarena

| Ankare | Namn | Höger + vänster | Var händerna är | Status | Anteckning |
| --- | --- | --- | --- | --- | --- |
| A1 | Vila | H1 + V1 | båda händerna vilar på filten framför dealern, blicken mot kameran | finns |  |
| A1S | Vila under insatserna | H1S + V1 | högern utsträckt mot lådan, vänstern framför kroppen (Frasse: mot skon), blicken mot kameran | finns | filmens vanligaste stillhet mellan rundorna; svepet över bordet börjar här när given börjar |
| A1V | Väntan medan spelarna väljer | H1 + V1S | högern framför kroppen, vänstern mot skon | finns | filmens vanligaste stillhet mitt i rundan, hos båda dealrarna |
| A2.3 | Redo vid skon | H1 + V2.3 | vänstern vid skons mynning, högern redo framför dealern, blicken på skon | finns | grunddockans är taget ur filmen, ur Danilos lyft och gemensamt för rörelserna från båda källorna: kroppen, vänstern, huvudet och blicken där dealern har dem när vänstern är vid skon i en giv till plats 4 (dealern ser där inte på skon: huvudet böjt mot bordet, vridet några grader mot skon). Givarna börjar och slutar här |
| A2M | Handbytet | H2M + V1S | båda händerna vid kortet mitt framför dealern, vänstern håller det och högern tar det | finns | grunddockans är ett per källa, tagna ur filmen: rutan där kortet byter hand i dealerns giv till plats 4, oförändrad (kortet på kant mellan händerna, vänstern på dess övre kortsida och högerns tumme nära dess nedre; kroppen, huvudet och blicken som dealerns). Skon till bytet slutar och bytet till platsen börjar här, samma ställning vart kortet än ska (Jakob 2026-11-27: en universell överlämning). Vänstern är här på väg tillbaka mot skon, inte i vila. Skarven när korten ges i följd: i filmen nästan stannar kortets hand här (6–8 % av toppfarten), och högern går oftast direkt från ett kort till nästa i stället för hem (av de kort hos en spelare som följs av ett nytt kort: Frasse 54 av 56, Danilo 18 av 26). Då behövs två klipp per kort (HEM-TILL-BYTET och GIV-FRAN-BYTET) i stället för ett för varje par av platser |
| A3PnCm | Kortet har landat hos en spelare | H3Pn + V2.3 | plats n (1–7), kort m; handen ligger kvar vid kortet | finns | grunddockan har kort 1 och kort 2 till alla sju platser, en variant per källa (GIV-KORT-1 och GIV-KORT-2): bytet till platsen går från A2M hit och hem till A2.3, och vänstern ligger vid skon (V2.3) medan högern lägger kortet. I filmen är vänstern oftast redan på väg med nästa kort i detta ögonblick. Svansarna (HEM-TILL-SKON, HEM-TILL-BYTET och HEM-TILL-VILAN) börjar här: i givens ruta där högern står stillast vid kortet, mellan att kortet ligger och att handen går (samlingens svansar, ruta; lyft-till-docka.ts svansensRuta), tal för tal och i givens fart |
| A3DCm | Kortet har landat hos dealern | H3D + V1 | dealerns egna kortplats, kort m; vänstern vilar på filten framför kroppen | finns | Ställningen vid dealerns kort 1–7. Första kortet har ett ankare per källa; i Frasses ligger vänstern närmare skon. Vänstern vilar framför kroppen som hos båda dealrarna (H3D + V1 i mätningen), inte vid skon.Vid kort två ligger vänstern vid det dolda kortet medan högern vilar. |
| A4D | Dealerns kort är upptagna | — | högern har tagit upp dealerns egna kort och håller dem | saknas | Klippunkt i insamlingen (AVSLUT), så att den kan spelas plats för plats i stället för som ett klipp per bord: A1>A4D>A4P4>A4P6>A1S, och bara platser med kort besöks. Dockan delar redan insamlingen i de här rutorna (dockan/editor/insamlingsklipp.ts, rundprovets insamlingsklipp); ankaret har ingen egen ställningsfil än, och greppet beror på hur många kort handen redan bär |
| A4Pn | Korten på en plats är upptagna | — | plats n (1–7); högern har tagit upp platsens kort och håller dem med dem den redan bär | saknas | Klippunkt i insamlingen (AVSLUT), så att den kan spelas plats för plats i stället för som ett klipp per bord: A1>A4D>A4P4>A4P6>A1S, och bara platser med kort besöks. Dockan delar redan insamlingen i de här rutorna (dockan/editor/insamlingsklipp.ts, rundprovets insamlingsklipp); ankaret har ingen egen ställningsfil än, och greppet beror på hur många kort handen redan bär |

Båda händerna stilla samtidigt hos de riktiga dealrarna, de åtta vanligaste paren av lägen (en hel bild; de vanligaste är kandidaterna till ankare):

| Höger + vänster | Ankare | Danilo (dealer A) | Frasse (dealer B) |
| --- | --- | --- | --- |
| H1 + V1S | A1V | 6 gånger, 28,7 s | 19 gånger, 64 s |
| H1 + V2.3 | A2.3 | 13 gånger, 24,3 s | 10 gånger, 52,1 s |
| H1S + V1S | — | — | 10 gånger, 74 s |
| H1 + V1 | A1 | 14 gånger, 37,8 s | 2 gånger, 0,8 s |
| H2 + V2.3 | — | 11 gånger, 25,2 s | — |
| H1S + V1 | A1S | 6 gånger, 25,1 s | — |
| H3D + V1 | A3DCm | 5 gånger, 3,3 s | 12 gånger, 9,9 s |
| H1 + V3Pn | — | 4 gånger, 4,4 s | 4 gånger, 7,1 s |

### Så skrivs varje rörelse, och korten filmen visar

Hur ett klipp av rörelsen skrivs (n är platsen, m kortet), och vilka kort filmen av den visar när korten är ett lager; alla andra kort ritar spelet (begreppet Korten ovan).

| Rörelse | Stadium | Skrivs | Filmens kort |
| --- | --- | --- | --- |
| Grundklippet i vila (VILA-GRUND) | VILA | VILA A1>A1, VILA A1V>A1V | inga |
| Korta slingor genom vilan (VILA-VARIANT) | VILA | VILA A1>A1, VILA A1S>A1S, VILA A1V>A1V | inga |
| Vila medan insatserna läggs (INSATS-VILA) | INSATSER | INSATSER A1S>A1S | inga |
| Byta viloställe (BYT-VILA) | VILA | VILA A1S>A1, VILA A1V>A1 | inga |
| Svepa bordet (SVEP) | INSATSER | INSATSER A1S>A2.3 | inga |
| Från vilan till skon (TILL-SKON) | REDO | REDO A1>A2.3 | inga |
| Grundklippet vid skon (REDO-GRUND) | REDO | REDO A2.3>A2.3 | inga |
| Från skon tillbaka till vilan (TILL-VILAN) | REDO | REDO A2.3>A1, REDO A2.3>A1V | inga |
| Första kortet till en spelare (GIV-KORT-1) | GIV | GIV A2.3>A2M>A3PnC1 | kortet som ges |
| Andra kortet och fler till en spelare (GIV-KORT-2) | GIV | GIV A2.3>A2M>A3PnCm | kortet som ges |
| Kort till dealern själv (GIV-EGET) | GIV | GIV A2.3>A3DCm, GIV A2.3>A2.3 | kortet som ges |
| Kortet ur skon till handbytet (SKON-TILL-BYTET) | GIV | GIV A2.3>A2M | kortet som ges, i handen |
| Kortet från handbytet till platsen, och handen hem (GIV-FRAN-BYTET) | GIV | GIV A2M>A3PnCm | kortet som ges |
| Handen hem till skon (HEM-TILL-SKON) | TILLBAKA | TILLBAKA A3PnCm>A2.3, TILLBAKA A3DCm>A2.3 | kortet i ankaret rörelsen börjar i |
| Högern från platsen tillbaka till nästa kort (HEM-TILL-BYTET) | TILLBAKA | TILLBAKA A3PnCm>A2M | kortet i ankaret rörelsen börjar i, och nästa kort som vänstern tar ur skon |
| Handen hem direkt till vilan (HEM-TILL-VILAN) | TILLBAKA | TILLBAKA A3PnCm>A1, TILLBAKA A3DCm>A1 | kortet i ankaret rörelsen börjar i |
| Rätta till ett kort (RATTA) | TILLBAKA | TILLBAKA A3PnCm>A3PnCm | kortet som rättas, som ligger i ankaret |
| Vända sitt eget kort (VAND-EGET) | DEALERNS TUR | DEALERNS TUR A1>A1 | dealerns dolda kort, som vänds |
| Peka på spelaren som ska agera (PEKA) | SPELARENS TUR | SPELARENS TUR Pn A1V>A1V | inga |
| Betala ut marker till en spelare (MARKER-UT) | AVSLUT | AVSLUT Pn ut A1>A1 | inga; markerna är filmens |
| Ta in marker från en spelare (MARKER-IN) | AVSLUT | AVSLUT Pn in A1>A1 | inga; markerna är filmens |
| Korten in i lådan (KORT-IN) | AVSLUT | AVSLUT A1>A1S | handen och det den bär; korten på filten är lagrets (Jakob 2026-12-05) |

### Rörelserna, stadium för stadium

I den ordning katalogen har stadierna. "Filerna" är rörelsens lyft i `dockan/rorelser/` (katalogens fält `lyfta`); "Stämmer?" jämför dem med katalogens status. Bredvid står samma kategori i indelningen av hela livefilmen (`live-bj/data/segment.json dealrar.<A|B>.kategorier`, mätt på film, preliminärt), hand för hand: hur många stycken och hur länge ett tar (median, och 10–90 % av dem). En kategori kan höra till flera rörelser: GIV är alla kort till en plats, vilket kort det än är.

#### Vila (VILA): hemankare A1, mellan rundorna och medan spelarna tänker

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grundklippet i vila (VILA-GRUND) | A1 → A1 | liggande på filten, med källans små rörelser i handleden och fingrar som lyfter lite då och då | finns | `lyft-grund-vantan-danilo-1`, `lyft-grund-vantan-danilo-2`, `lyft-grund-vantan-frasse-1`, `lyft-grund-vantan-frasse-2`, `lyft-grund-fler-danilo-stilla-a1-1`, `lyft-grund-fler-danilo-stilla-a1-kort-1`, `lyft-grund-fler-danilo-stilla-a1v-1`, `lyft-grund-fler-danilo-stilla-a1v-2`, `lyft-grund-fler-frasse-stilla-a1v-1`, `lyft-grund-fler-frasse-stilla-a1v-2` | ja | höger 43 st, 1,57 s (0,64–7,13); vänster 60 st, 1,27 s (0,63–5,28) | höger 49 st, 2,23 s (0,69–9,94); vänster 48 st, 2,15 s (0,62–6,76) | `VILA` | Väntorna i vilan framför kroppen och i A1V när spelarna väljer. Varje klipp slutar i den vila där det började. Individuella väntor från båda källorna. |
| Korta slingor genom vilan (VILA-VARIANT) | A1 → A1 | de små: en hand rättar till sig, ett finger lyfter, handen vrids lite. De större: högern glider 6 cm ut och tillbaka (Frasses egen), vänstern går ut till den klara biten framför skon och åter, båda händerna stryker utåt över filten, och han visar handflatorna tomma | finns | `lyft-grund-vila-danilo-1`, `lyft-grund-vila-danilo-2`, `lyft-grund-vila-danilo-3`, `lyft-grund-vila-frasse-1`, `lyft-grund-vila-frasse-2`, `lyft-grund-vila-frasse-3`, `lyft-grund-vila-frasse-4`, `lyft-grund-vila-danilo-4`, `lyft-grund-vila-frasse-5`, `lyft-grund-vila-danilo-5`, `lyft-grund-fler-danilo-vila-1`, `lyft-grund-fler-danilo-vila-2`, `lyft-grund-fler-danilo-vila-3`, `lyft-grund-fler-danilo-vila-4`, `lyft-grund-fler-frasse-vila-2`, `lyft-grund-fler-frasse-vila-3`, `lyft-grund-fler-frasse-vila-4`, `lyft-grund-fler-frasse-vila-5`, `lyft-grund-fler-frasse-vila-6` | ja | höger 13 st, 5,33 s (1,3–11,83); vänster 22 st, 3,3 s (1,68–6,99) | höger 6 st, 6,55 s (3,18–13,98); vänster 21 st, 3,5 s (1,5–13,03) | `VANTA` | Tio korta slingor genom A1 och de uppmätta vilovarianterna. Filmens små handrörelser har passats till dockans start- och slutställningar. |
| Byta viloställe (BYT-VILA) | A1S → A1 | en hand flyttar från en vila till en annan, till exempel högern från sidan till framför kroppen när given börjar, eller vänstern mellan kroppen och skon | finns | `lyft-grund-fler-frasse-vila-1`, `lyft-grund-byt-vila` | ja | höger 3 st, 0,3 s (0,27–0,38); vänster 5 st, 0,37 s (0,2–1,22) | höger 3 st, 0,47 s (0,28–0,79); vänster 13 st, 0,5 s (0,29–0,99) | `BYT-VILA` | Byggd övergång från A1S till A1 samt uppmätta byten mellan vilolägen. Varje variants början och slut står i samlingen. |

#### Insatserna läggs (INSATSER): hemankare A1S, från att rundan är uppgjord tills given börjar

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Vila medan insatserna läggs (INSATS-VILA) | A1S → A1S | högern utsträckt mot lådan, stilla; blicken i kameran | finns | `lyft-grund-fler-danilo-stilla-a1s-1`, `lyft-grund-fler-danilo-stilla-a1s-2`, `lyft-grund-fler-frasse-stilla-a1s-1`, `lyft-grund-fler-frasse-stilla-a1s-2` | ja | höger 43 st, 1,57 s (0,64–7,13); vänster 60 st, 1,27 s (0,63–5,28) | höger 49 st, 2,23 s (0,69–9,94); vänster 48 st, 2,15 s (0,62–6,76) | `VILA` | Uppmätta väntor från Danilo och Frasse i A1S. Händerna återvänder till insatsvilans ställning. |
| Svepa bordet (SVEP) | A1S → A2.3 | högern sveper lågt från sidan tvärs över platserna och fram till mötet, där den tar första kortet; vänstern går till skon | finns | `lyft-grund-fler-danilo-svep-a1s-a23` | ja | höger 2 st, 1,12 s (1,02–1,21) | — (inte i filmen) | `SVEP` | Danilos svep innan han börjar ge, uppmätt 136,75–138,45 s. Högern sveper över filten, vänstern går till skon. |

#### Redo vid skon (REDO): hemankare A2.3, medan korten delas ut, mellan två kort

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Från vilan till skon (TILL-SKON) | A1 → A2.3 | båda | finns | `lyft-grund-till-skon`, `lyft-grund-fler-danilo-till-skon-a1-a23` | ja | vänster 41 st, 0,63 s (0,4–0,97) | vänster 45 st, 0,57 s (0,38–0,97) | `TILL-SKON` | Dockans övergång och Danilos uppmätta väg till skon. |
| Grundklippet vid skon (REDO-GRUND) | A2.3 → A2.3 | stilla och redo, varken spänd eller slapp | finns | `lyft-grund-fler-danilo-stilla-a23-1`, `lyft-grund-fler-danilo-stilla-a23-2`, `lyft-grund-fler-frasse-stilla-a23-1`, `lyft-grund-fler-frasse-stilla-a23-2` | ja | — (ingen kategori i indelningen) | — (ingen kategori i indelningen) | — | Uppmätta väntor från Danilo och Frasse, med vänstern vid skon. Ordnaren kan spela en av dem mellan två kort. |
| Från skon tillbaka till vilan (TILL-VILAN) | A2.3 → A1 | båda | finns | `lyft-grund-hem`, `lyft-grund-fler-danilo-hem-a23-a1v` | ja | höger 19 st, 0,57 s (0,27–0,88); vänster 22 st, 0,5 s (0,2–0,83) | höger 25 st, 0,37 s (0,21–1,49); vänster 13 st, 0,33 s (0,23–0,49) | `HEM` | Dockans väg från skon till A1 och Danilos uppmätta väg från skon till A1V när spelarna väljer. |

#### Ett kort ut (GIV): hemankare A2.3, ett kort går från skon till en spelare eller till dealern

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Första kortet till en spelare (GIV-KORT-1) | A2.3 → A3PnC1 | vänstern drar, högern lägger | finns | `lyft-grund-p1-danilo`, `lyft-grund-p2-danilo`, `lyft-grund-p3-danilo`, `lyft-grund-p4-danilo`, `lyft-grund-p5-danilo`, `lyft-grund-p6-danilo`, `lyft-grund-p7-danilo`, `lyft-grund-p1-frasse`, `lyft-grund-p2-frasse`, `lyft-grund-p3-frasse`, `lyft-grund-p4-frasse`, `lyft-grund-p5-frasse`, `lyft-grund-p6-frasse`, `lyft-grund-p7-frasse` | ja | höger 33 st, 0,87 s (0,61–2,03); vänster 3 st, 0,23 s (0,23–0,34) | höger 61 st, 1 s (0,8–2,07); vänster 5 st, 0,37 s (0,17–0,65) | `GIV` | skon till bytet (SKON-TILL-BYTET) och bytet till platsen (GIV-FRAN-BYTET) efter varandra, ruta för ruta, i en fil; rutan där kortet ligger delar platsen och handen hem. Varje plats ur dealerns egen giv dit i filmen där den finns (vänstern drar, högern lägger), annars ur den giv vars kortplats ligger närmast, riktad om (kallor; dockan/verktyg/lyft-till-docka.ts riktaOm). Givar där vänstern ger ensam (de flesta nära skon) är inte lyfta |
| Andra kortet och fler till en spelare (GIV-KORT-2) | A2.3 → A3PnCm | som första kortet | finns | `lyft-grund-p1c2-danilo`, `lyft-grund-p2c2-danilo`, `lyft-grund-p3c2-danilo`, `lyft-grund-p4c2-danilo`, `lyft-grund-p5c2-danilo`, `lyft-grund-p6c2-danilo`, `lyft-grund-p7c2-danilo`, `lyft-grund-p1c2-frasse`, `lyft-grund-p2c2-frasse`, `lyft-grund-p3c2-frasse`, `lyft-grund-p4c2-frasse`, `lyft-grund-p5c2-frasse`, `lyft-grund-p6c2-frasse`, `lyft-grund-p7c2-frasse` | ja | höger 33 st, 0,87 s (0,61–2,03); vänster 3 st, 0,23 s (0,23–0,34) | höger 61 st, 1 s (0,8–2,07); vänster 5 st, 0,37 s (0,17–0,65) | `GIV` | Jakobs önskan: upp till sju kort per plats. Kort 2 finns till alla sju platser från båda källorna, lagt som kort 1 med samma modell och landat på P<n>.C2 (lyft-grund-p<n>c2-<källa>). Kort 3–7 ligger på standardens kortplatser ur regeln (standarden/table-live.ts LIVE.cardRule) och har sedan 2026-11-29 givens andra halva (lyft-grund-bytet-p<n>c<m>-<källa>, under GIV-FRAN-BYTET), från en källa per kort: den vars giv riktas om kortast. Hela given till ett sådant kort är den källans skon till bytet följd av halvan (samlingens rader, fältet spelas); det finns ingen egen fil för hela given, för att samlingen inte ska växa. Alla är riktade om, ingen är filmens egen. Filmens stycken säger inte vilket kort det är: kortplatsen kortet landade närmast avgör (live-bj/verktyg/lyft.py card_landed) |
| Kort till dealern själv (GIV-EGET) | A2.3 → A3DCm | kort 1 och kort 3 och fler: vänstern drar, högern lägger på dealerns plats; det dolda kortet (kort 2): vänstern ensam | finns | `lyft-grund-fler-danilo-dealern-kort-1`, `lyft-grund-fler-frasse-dealern-kort-1`, `lyft-grund-eget-c2-danilo`, `lyft-grund-eget-c3-danilo`, `lyft-grund-eget-c4-danilo`, `lyft-grund-eget-c5-danilo`, `lyft-grund-eget-c6-danilo`, `lyft-grund-eget-c7-danilo` | ja | höger 14 st, 0,77 s (0,38–0,86); vänster 4 st, 0,67 s (0,61–0,72) | höger 21 st, 0,73 s (0,43–1,47); vänster 4 st, 0,53 s (0,5–0,57) | `GIV-EGET` | Dealerns första kort finns uppvänt från båda källorna. Kort två dras med vänstern och läggs med ryggen upp på D.C2. Kort tre till sju bygger på Danilos uppvända giv, riktad till varje kortplats. Bara första kortets klipp stannar i A3, de följande visar också handen tillbaka till skon. |
| Kortet ur skon till handbytet (SKON-TILL-BYTET) | A2.3 → A2M | vänstern drar kortet ur skon och för det på kant till mötet; högern går fram och tar det | finns | `lyft-grund-till-bytet-danilo`, `lyft-grund-till-bytet-frasse` | ja | vänster 65 st, 0,67 s (0,35–0,97) | vänster 99 st, 0,83 s (0,4–0,97) | `DRA` | första halvan av varje giv, ett klipp för alla platser: källans giv till mitten (live-bj/data/lyft/<källa>-mitten-plats-4) fram till rutan där kortet byter hand; vänstern går ur ankaret in i lyftet på tio rutor |
| Kortet från handbytet till platsen, och handen hem (GIV-FRAN-BYTET) | A2M → A2.3 | högern för kortet till platsen och lägger det, och går hem; vänstern går lugnt tillbaka till skon och ligger där | finns | `lyft-grund-bytet-p1-danilo`, `lyft-grund-bytet-p1-frasse`, `lyft-grund-bytet-p1c2-danilo`, `lyft-grund-bytet-p1c2-frasse`, `lyft-grund-bytet-p1c3-danilo`, `lyft-grund-bytet-p1c4-danilo`, `lyft-grund-bytet-p1c5-danilo`, `lyft-grund-bytet-p1c6-danilo`, `lyft-grund-bytet-p1c7-danilo`, `lyft-grund-bytet-p2-danilo`, `lyft-grund-bytet-p2-frasse`, `lyft-grund-bytet-p2c2-danilo`, `lyft-grund-bytet-p2c2-frasse`, `lyft-grund-bytet-p2c3-danilo`, `lyft-grund-bytet-p2c4-danilo`, `lyft-grund-bytet-p2c5-danilo`, `lyft-grund-bytet-p2c6-danilo`, `lyft-grund-bytet-p2c7-danilo`, `lyft-grund-bytet-p3-danilo`, `lyft-grund-bytet-p3-frasse`, `lyft-grund-bytet-p3c2-danilo`, `lyft-grund-bytet-p3c2-frasse`, `lyft-grund-bytet-p3c3-danilo`, `lyft-grund-bytet-p3c4-danilo`, `lyft-grund-bytet-p3c5-danilo`, `lyft-grund-bytet-p3c6-frasse`, `lyft-grund-bytet-p3c7-danilo`, `lyft-grund-bytet-p4-danilo`, `lyft-grund-bytet-p4-frasse`, `lyft-grund-bytet-p4c2-danilo`, `lyft-grund-bytet-p4c2-frasse`, `lyft-grund-bytet-p4c3-danilo`, `lyft-grund-bytet-p4c4-frasse`, `lyft-grund-bytet-p4c5-frasse`, `lyft-grund-bytet-p4c6-danilo`, `lyft-grund-bytet-p4c7-danilo`, `lyft-grund-bytet-p5-danilo`, `lyft-grund-bytet-p5-frasse`, `lyft-grund-bytet-p5c2-danilo`, `lyft-grund-bytet-p5c2-frasse`, `lyft-grund-bytet-p5c3-danilo`, `lyft-grund-bytet-p5c4-danilo`, `lyft-grund-bytet-p5c5-danilo`, `lyft-grund-bytet-p5c6-frasse`, `lyft-grund-bytet-p5c7-danilo`, `lyft-grund-bytet-p6-danilo`, `lyft-grund-bytet-p6-frasse`, `lyft-grund-bytet-p6c2-danilo`, `lyft-grund-bytet-p6c2-frasse`, `lyft-grund-bytet-p6c3-danilo`, `lyft-grund-bytet-p6c4-danilo`, `lyft-grund-bytet-p6c5-danilo`, `lyft-grund-bytet-p6c6-danilo`, `lyft-grund-bytet-p6c7-danilo`, `lyft-grund-bytet-p7-danilo`, `lyft-grund-bytet-p7-frasse`, `lyft-grund-bytet-p7c2-danilo`, `lyft-grund-bytet-p7c2-frasse`, `lyft-grund-bytet-p7c3-frasse`, `lyft-grund-bytet-p7c4-danilo`, `lyft-grund-bytet-p7c5-danilo`, `lyft-grund-bytet-p7c6-danilo`, `lyft-grund-bytet-p7c7-danilo` | ja | höger 33 st, 0,87 s (0,61–2,03); vänster 3 st, 0,23 s (0,23–0,34) | höger 61 st, 1 s (0,8–2,07); vänster 5 st, 0,37 s (0,17–0,65) | `GIV` | andra halvan av en giv, en per kortplats (kort 1: bytet-p<n>-<källa>, kort 2: bytet-p<n>c2-<källa>, båda från båda källorna; kort 3–7: bytet-p<n>c<m>-<källa> från en källa, den som samlingens rader säger): från exakt A2M går kroppen, högern och kortet mjukt in i dealerns giv till platsen (eller den närmaste platsens, riktad om) och följer den; kortet läggs på kortplatsen (där dealerns kort låg om det låg på kortplatsen, inom 10 mm och 5°); högern går hem i lugn takt och sista rutan är A2.3 med det givna kortet kvar på platsen (nästa kort i skons mynning ritar editorn). Källan per plats står under GIV-KORT-1 och GIV-KORT-2 (kallor) |

#### Handen hem (TILLBAKA): hemankare A3PnCm, efter att kortet har landat

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Handen hem till skon (HEM-TILL-SKON) | A3PnCm → A2.3 | handen som lade kortet | finns | `lyft-grund-p1-danilo`, `lyft-grund-p1c2-danilo`, `lyft-grund-p2-danilo`, `lyft-grund-p2c2-danilo`, `lyft-grund-p3-danilo`, `lyft-grund-p3c2-danilo`, `lyft-grund-p4-danilo`, `lyft-grund-p4c2-danilo`, `lyft-grund-p5-danilo`, `lyft-grund-p5c2-danilo`, `lyft-grund-p6-danilo`, `lyft-grund-p6c2-danilo`, `lyft-grund-p7-danilo`, `lyft-grund-p7c2-danilo`, `lyft-grund-p1-frasse`, `lyft-grund-p1c2-frasse`, `lyft-grund-p2-frasse`, `lyft-grund-p2c2-frasse`, `lyft-grund-p3-frasse`, `lyft-grund-p3c2-frasse`, `lyft-grund-p4-frasse`, `lyft-grund-p4c2-frasse`, `lyft-grund-p5-frasse`, `lyft-grund-p5c2-frasse`, `lyft-grund-p6-frasse`, `lyft-grund-p6c2-frasse`, `lyft-grund-p7-frasse`, `lyft-grund-p7c2-frasse`, `lyft-grund-hem-till-skon-p1-danilo`, `lyft-grund-hem-till-skon-p1-frasse`, `lyft-grund-hem-till-skon-p1c2-danilo`, `lyft-grund-hem-till-skon-p1c2-frasse`, `lyft-grund-hem-till-skon-p2-danilo`, `lyft-grund-hem-till-skon-p2-frasse`, `lyft-grund-hem-till-skon-p2c2-danilo`, `lyft-grund-hem-till-skon-p2c2-frasse`, `lyft-grund-hem-till-skon-p3-danilo`, `lyft-grund-hem-till-skon-p3-frasse`, `lyft-grund-hem-till-skon-p3c2-danilo`, `lyft-grund-hem-till-skon-p3c2-frasse`, `lyft-grund-hem-till-skon-p4-danilo`, `lyft-grund-hem-till-skon-p4-frasse`, `lyft-grund-hem-till-skon-p4c2-danilo`, `lyft-grund-hem-till-skon-p4c2-frasse`, `lyft-grund-hem-till-skon-p5-danilo`, `lyft-grund-hem-till-skon-p5-frasse`, `lyft-grund-hem-till-skon-p5c2-danilo`, `lyft-grund-hem-till-skon-p5c2-frasse`, `lyft-grund-hem-till-skon-p6-danilo`, `lyft-grund-hem-till-skon-p6-frasse`, `lyft-grund-hem-till-skon-p6c2-danilo`, `lyft-grund-hem-till-skon-p6c2-frasse`, `lyft-grund-hem-till-skon-p7-danilo`, `lyft-grund-hem-till-skon-p7-frasse`, `lyft-grund-hem-till-skon-p7c2-danilo`, `lyft-grund-hem-till-skon-p7c2-frasse`, `lyft-grund-bytet-p1c3-danilo`, `lyft-grund-bytet-p1c4-danilo`, `lyft-grund-bytet-p1c5-danilo`, `lyft-grund-bytet-p1c6-danilo`, `lyft-grund-bytet-p1c7-danilo`, `lyft-grund-bytet-p2c3-danilo`, `lyft-grund-bytet-p2c4-danilo`, `lyft-grund-bytet-p2c5-danilo`, `lyft-grund-bytet-p2c6-danilo`, `lyft-grund-bytet-p2c7-danilo`, `lyft-grund-bytet-p3c3-danilo`, `lyft-grund-bytet-p3c4-danilo`, `lyft-grund-bytet-p3c5-danilo`, `lyft-grund-bytet-p3c6-frasse`, `lyft-grund-bytet-p3c7-danilo`, `lyft-grund-bytet-p4c3-danilo`, `lyft-grund-bytet-p4c4-frasse`, `lyft-grund-bytet-p4c5-frasse`, `lyft-grund-bytet-p4c6-danilo`, `lyft-grund-bytet-p4c7-danilo`, `lyft-grund-bytet-p5c3-danilo`, `lyft-grund-bytet-p5c4-danilo`, `lyft-grund-bytet-p5c5-danilo`, `lyft-grund-bytet-p5c6-frasse`, `lyft-grund-bytet-p5c7-danilo`, `lyft-grund-bytet-p6c3-danilo`, `lyft-grund-bytet-p6c4-danilo`, `lyft-grund-bytet-p6c5-danilo`, `lyft-grund-bytet-p6c6-danilo`, `lyft-grund-bytet-p6c7-danilo`, `lyft-grund-bytet-p7c3-frasse`, `lyft-grund-bytet-p7c4-danilo`, `lyft-grund-bytet-p7c5-danilo`, `lyft-grund-bytet-p7c6-danilo`, `lyft-grund-bytet-p7c7-danilo`, `lyft-grund-eget-c1-hem-danilo`, `lyft-grund-eget-c1-hem-frasse` | ja | — (ingen kategori i indelningen) | — (ingen kategori i indelningen) | — | grunden är andra halvan av givens fil (lyft-grund-p<n>-<källa>, från rutan där handen lämnar kortet, made.times.vila); för kort 3–7, som bara har givens andra halva, är det den halvans sista del (lyft-grund-bytet-p<n>c<m>-<källa>, från rutan där kortet ligger), och de har ingen svans än: handen svänger hem i en enda vridning, upp till 17,6° på en ruta. Bredvid den ligger varianten källans vridning som en egen fil från samma ruta (lyft-grund-hem-till-skon-p<n>[c2]-<källa>, sedan 2026-11-30): handen följer underarmen hem, vrids högst 6,2° på en ruta och håller näven till sista fjärdedelen; allt utom högerarmen är givens egna rutor i handens takt. Givens fil står orörd. Samlingens fält svansar säger vilken som spelas (dockan/kropp/svans.ts): källans vridning före en paus, grunden bara där den väljs. I filmen går högern hem mellan två kort hos Danilo i 8 av 26 och hos Frasse i 2 av 56 (av de kort hos en spelare som följs av ett nytt kort), och aldrig när nästa kort följer inom 0,7 s; se HEM-TILL-BYTET Från dealerns första kort finns en hemväg för varje källa. |
| Högern från platsen tillbaka till nästa kort (HEM-TILL-BYTET) | A3PnCm → A2M | högern går från kortet direkt till mötet, medan vänstern redan drar nästa kort ur skon | finns | `lyft-grund-hem-till-bytet-p1-danilo`, `lyft-grund-hem-till-bytet-p1-frasse`, `lyft-grund-hem-till-bytet-p1c2-danilo`, `lyft-grund-hem-till-bytet-p1c2-frasse`, `lyft-grund-hem-till-bytet-p2-danilo`, `lyft-grund-hem-till-bytet-p2-frasse`, `lyft-grund-hem-till-bytet-p2c2-danilo`, `lyft-grund-hem-till-bytet-p2c2-frasse`, `lyft-grund-hem-till-bytet-p3-danilo`, `lyft-grund-hem-till-bytet-p3-frasse`, `lyft-grund-hem-till-bytet-p3c2-danilo`, `lyft-grund-hem-till-bytet-p3c2-frasse`, `lyft-grund-hem-till-bytet-p4-danilo`, `lyft-grund-hem-till-bytet-p4-frasse`, `lyft-grund-hem-till-bytet-p4c2-danilo`, `lyft-grund-hem-till-bytet-p4c2-frasse`, `lyft-grund-hem-till-bytet-p5-danilo`, `lyft-grund-hem-till-bytet-p5-frasse`, `lyft-grund-hem-till-bytet-p5c2-danilo`, `lyft-grund-hem-till-bytet-p5c2-frasse`, `lyft-grund-hem-till-bytet-p6-danilo`, `lyft-grund-hem-till-bytet-p6-frasse`, `lyft-grund-hem-till-bytet-p6c2-danilo`, `lyft-grund-hem-till-bytet-p6c2-frasse`, `lyft-grund-hem-till-bytet-p7-danilo`, `lyft-grund-hem-till-bytet-p7-frasse`, `lyft-grund-hem-till-bytet-p7c2-danilo`, `lyft-grund-hem-till-bytet-p7c2-frasse`, `lyft-grund-hem-till-bytet-p1c3-danilo`, `lyft-grund-hem-till-bytet-p1c4-danilo`, `lyft-grund-hem-till-bytet-p1c5-danilo`, `lyft-grund-hem-till-bytet-p1c6-danilo`, `lyft-grund-hem-till-bytet-p1c7-danilo`, `lyft-grund-hem-till-bytet-p2c3-danilo`, `lyft-grund-hem-till-bytet-p2c4-danilo`, `lyft-grund-hem-till-bytet-p2c5-danilo`, `lyft-grund-hem-till-bytet-p2c6-danilo`, `lyft-grund-hem-till-bytet-p2c7-danilo`, `lyft-grund-hem-till-bytet-p3c3-danilo`, `lyft-grund-hem-till-bytet-p3c4-danilo`, `lyft-grund-hem-till-bytet-p3c5-danilo`, `lyft-grund-hem-till-bytet-p3c6-frasse`, `lyft-grund-hem-till-bytet-p3c7-danilo`, `lyft-grund-hem-till-bytet-p4c3-danilo`, `lyft-grund-hem-till-bytet-p4c4-frasse`, `lyft-grund-hem-till-bytet-p4c5-frasse`, `lyft-grund-hem-till-bytet-p4c6-danilo`, `lyft-grund-hem-till-bytet-p4c7-danilo`, `lyft-grund-hem-till-bytet-p5c3-danilo`, `lyft-grund-hem-till-bytet-p5c4-danilo`, `lyft-grund-hem-till-bytet-p5c5-danilo`, `lyft-grund-hem-till-bytet-p5c6-frasse`, `lyft-grund-hem-till-bytet-p5c7-danilo`, `lyft-grund-hem-till-bytet-p6c3-danilo`, `lyft-grund-hem-till-bytet-p6c4-danilo`, `lyft-grund-hem-till-bytet-p6c5-danilo`, `lyft-grund-hem-till-bytet-p6c6-danilo`, `lyft-grund-hem-till-bytet-p6c7-danilo`, `lyft-grund-hem-till-bytet-p7c3-frasse`, `lyft-grund-hem-till-bytet-p7c4-danilo`, `lyft-grund-hem-till-bytet-p7c5-danilo`, `lyft-grund-hem-till-bytet-p7c6-danilo`, `lyft-grund-hem-till-bytet-p7c7-danilo` | ja | höger 33 st, 0,87 s (0,61–2,03); vänster 3 st, 0,23 s (0,23–0,34) | höger 61 st, 1 s (0,8–2,07); vänster 5 st, 0,37 s (0,17–0,65) | `GIV` | så ger Frasse nästan alltid och Danilo oftast, med händerna i otakt (av de kort hos en spelare som följs av ett nytt kort: Frasse 54 av 56, Danilo 18 av 26); Danilo går hem oftare, och det hör till hans stil. Finns sedan 2026-11-30 som en svans per giv till kort 1 och 2 (lyft-grund-hem-till-bytet-p<n>[c2]-<källa>), från givens ruta där handen lämnar kortet (made.times.vila) till källans handbyte: högern står kvar vid kortet som källan och går sedan dit, i lyftets egna rutor där lyftet har vägen (17 av 28), annars i vår egen brygga; de sista rutorna, vänstern, kortet, huvudet och blicken är källans första halva (SKON-TILL-BYTET). Svansens kort är nästa kort; det givna ligger kvar på platsen (fältet lagt). Nästa klipp måste vara GIV-FRAN-BYTET från samma källa. Samlingens fält svansar säger när den spelas: när nästa kort följer från samma källa. Kort 3–7 har en egen väg från samma ruta i kortets giv från bytet, för den källa som ger kortet. Editorn spelar en giv följd av sin svans i en sekvens (given lämnas i svansens ruta), och ordnaren (dockan/editor/ordnare.ts) väljer svansen för varje kort i en runda |
| Handen hem direkt till vilan (HEM-TILL-VILAN) | A3PnCm → A1 | båda: högern från kortet, vänstern från skon | finns | `lyft-grund-hem-till-vilan-p1-danilo`, `lyft-grund-hem-till-vilan-p1c2-danilo`, `lyft-grund-hem-till-vilan-p2-danilo`, `lyft-grund-hem-till-vilan-p2c2-danilo`, `lyft-grund-hem-till-vilan-p3-danilo`, `lyft-grund-hem-till-vilan-p3c2-danilo`, `lyft-grund-hem-till-vilan-p4-danilo`, `lyft-grund-hem-till-vilan-p4c2-danilo`, `lyft-grund-hem-till-vilan-p5-danilo`, `lyft-grund-hem-till-vilan-p5c2-danilo`, `lyft-grund-hem-till-vilan-p6-danilo`, `lyft-grund-hem-till-vilan-p6c2-danilo`, `lyft-grund-hem-till-vilan-p7-danilo`, `lyft-grund-hem-till-vilan-p7c2-danilo`, `lyft-grund-hem-till-vilan-p1-frasse`, `lyft-grund-hem-till-vilan-p1c2-frasse`, `lyft-grund-hem-till-vilan-p2-frasse`, `lyft-grund-hem-till-vilan-p2c2-frasse`, `lyft-grund-hem-till-vilan-p3-frasse`, `lyft-grund-hem-till-vilan-p3c2-frasse`, `lyft-grund-hem-till-vilan-p4-frasse`, `lyft-grund-hem-till-vilan-p4c2-frasse`, `lyft-grund-hem-till-vilan-p5-frasse`, `lyft-grund-hem-till-vilan-p5c2-frasse`, `lyft-grund-hem-till-vilan-p6-frasse`, `lyft-grund-hem-till-vilan-p6c2-frasse`, `lyft-grund-hem-till-vilan-p7-frasse`, `lyft-grund-hem-till-vilan-p7c2-frasse`, `lyft-grund-fler-danilo-hem-a3d-a1`, `lyft-grund-hem-till-vilan-p1c3-danilo`, `lyft-grund-hem-till-vilan-p1c4-danilo`, `lyft-grund-hem-till-vilan-p1c5-danilo`, `lyft-grund-hem-till-vilan-p1c6-danilo`, `lyft-grund-hem-till-vilan-p1c7-danilo`, `lyft-grund-hem-till-vilan-p2c3-danilo`, `lyft-grund-hem-till-vilan-p2c4-danilo`, `lyft-grund-hem-till-vilan-p2c5-danilo`, `lyft-grund-hem-till-vilan-p2c6-danilo`, `lyft-grund-hem-till-vilan-p2c7-danilo`, `lyft-grund-hem-till-vilan-p3c3-danilo`, `lyft-grund-hem-till-vilan-p3c4-danilo`, `lyft-grund-hem-till-vilan-p3c5-danilo`, `lyft-grund-hem-till-vilan-p3c6-frasse`, `lyft-grund-hem-till-vilan-p3c7-danilo`, `lyft-grund-hem-till-vilan-p4c3-danilo`, `lyft-grund-hem-till-vilan-p4c4-frasse`, `lyft-grund-hem-till-vilan-p4c5-frasse`, `lyft-grund-hem-till-vilan-p4c6-danilo`, `lyft-grund-hem-till-vilan-p4c7-danilo`, `lyft-grund-hem-till-vilan-p5c3-danilo`, `lyft-grund-hem-till-vilan-p5c4-danilo`, `lyft-grund-hem-till-vilan-p5c5-danilo`, `lyft-grund-hem-till-vilan-p5c6-frasse`, `lyft-grund-hem-till-vilan-p5c7-danilo`, `lyft-grund-hem-till-vilan-p6c3-danilo`, `lyft-grund-hem-till-vilan-p6c4-danilo`, `lyft-grund-hem-till-vilan-p6c5-danilo`, `lyft-grund-hem-till-vilan-p6c6-danilo`, `lyft-grund-hem-till-vilan-p6c7-danilo`, `lyft-grund-hem-till-vilan-p7c3-frasse`, `lyft-grund-hem-till-vilan-p7c4-danilo`, `lyft-grund-hem-till-vilan-p7c5-danilo`, `lyft-grund-hem-till-vilan-p7c6-danilo`, `lyft-grund-hem-till-vilan-p7c7-danilo` | ja | höger 19 st, 0,57 s (0,27–0,88); vänster 22 st, 0,5 s (0,2–0,83) | höger 25 st, 0,37 s (0,21–1,49); vänster 13 st, 0,33 s (0,23–0,49) | `HEM` | En svans per giv till kort 1 och 2 (lyft-grund-hem-till-vilan-p<n>[c2]-<källa>), från givens ruta där handen står stillast vid kortet (samma ruta som HEM-TILL-SKON och HEM-TILL-BYTET) till vilan, med kortet kvar på platsen. Högern i källans takt och form: Frasses låga väg i jämn fart (frasse-plats-1-kort-2) och Danilos båge upp och ned (danilo-plats-2-kort-2), lyftets egna för de två platserna och riktade om till de andra, i källans fart längs vägen; axlarna och huvudet följer handen som i lyften, och bålen, som i given är vriden mot platsen så långt armen behövde för att nå kortet, vrids tillbaka i tid så att höger armbåge hänger under axeln där handen går tvärs framför bröstet (plats 1–3; vårt eget, källans axlar är mätta i bildens plan). Vänstern går från skon hem samtidigt, i vägen hem från skon (vårt eget: i filmen ligger den redan i vilan). I filmen går högern direkt hem efter ett extra kort i spelarnas tur (Frasse efter 7 av 7, Danilo 4 av 7), aldrig efter första givens sista kort: där går den först till dealerns egna kort (13 av 13), som finns i GIV-EGET. Mönstret (svansar.monster) väljer den före en vila och efter rundans sista kort. Kort 3–7 har en egen väg från samma ruta i kortets giv från bytet, för den källa som ger kortet. Danilos uppmätta hemväg från dealerns kort finns också. |
| Rätta till ett kort (RATTA) | A3PnCm → A3PnCm | en liten rörelse vid kortet som ligger | finns | `lyft-grund-ratta-p1c1`, `lyft-grund-ratta-p1c2`, `lyft-grund-ratta-p1c3`, `lyft-grund-ratta-p1c4`, `lyft-grund-ratta-p1c5`, `lyft-grund-ratta-p1c6`, `lyft-grund-ratta-p1c7`, `lyft-grund-ratta-p2c1`, `lyft-grund-ratta-p2c2`, `lyft-grund-ratta-p2c3`, `lyft-grund-ratta-p2c4`, `lyft-grund-ratta-p2c5`, `lyft-grund-ratta-p2c6`, `lyft-grund-ratta-p2c7`, `lyft-grund-ratta-p3c1`, `lyft-grund-ratta-p3c2`, `lyft-grund-ratta-p3c3`, `lyft-grund-ratta-p3c4`, `lyft-grund-ratta-p3c5`, `lyft-grund-ratta-p3c6`, `lyft-grund-ratta-p3c7`, `lyft-grund-ratta-p4c1`, `lyft-grund-ratta-p4c2`, `lyft-grund-ratta-p4c3`, `lyft-grund-ratta-p4c4`, `lyft-grund-ratta-p4c5`, `lyft-grund-ratta-p4c6`, `lyft-grund-ratta-p4c7`, `lyft-grund-ratta-p5c1`, `lyft-grund-ratta-p5c2`, `lyft-grund-ratta-p5c3`, `lyft-grund-ratta-p5c4`, `lyft-grund-ratta-p5c5`, `lyft-grund-ratta-p5c6`, `lyft-grund-ratta-p5c7`, `lyft-grund-ratta-p6c1`, `lyft-grund-ratta-p6c2`, `lyft-grund-ratta-p6c3`, `lyft-grund-ratta-p6c4`, `lyft-grund-ratta-p6c5`, `lyft-grund-ratta-p6c6`, `lyft-grund-ratta-p6c7`, `lyft-grund-ratta-p7c1`, `lyft-grund-ratta-p7c2`, `lyft-grund-ratta-p7c3`, `lyft-grund-ratta-p7c4`, `lyft-grund-ratta-p7c5`, `lyft-grund-ratta-p7c6`, `lyft-grund-ratta-p7c7` | ja | — (inte i filmen) | höger 2 st, 0,28 s (0,27–0,3) | `RATTA` | En rättning för vart och ett av spelarnas 49 kortlägen. Takten kommer från Frasses uppmätta handled. Kortet vrids kring tummens kontaktpunkt tills det ligger i givens riktning. |

#### Dealerns egna kort (DEALERNS TUR): hemankare A1, när spelarna är klara: dealern drar sina kort

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Vända sitt eget kort (VAND-EGET) | A1 → A1 | en hand | finns | `lyft-grund-vand-eget` | ja | — (ingen kategori i indelningen) | — (ingen kategori i indelningen) | — | Vänstern vänder det dolda kortet på D.C2 över långsidan. Danilos händer och synliga kortkonturer styr rörelsen. Vänster långfinger följer kortet. Vändningen mellan sista plana rygg och första plana framsida tar 0,37 sekunder. Tummens mothåll är rekonstruerat. |

#### Mot spelaren (SPELARENS TUR): hemankare A1V, när en spelare ska välja

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Peka på spelaren som ska agera (PEKA) | A1V → A1V (över plats n) | högern visar platsen med öppen hand eller med pekfingret och går tillbaka | finns | `lyft-grund-peka-p1`, `lyft-grund-peka-p2`, `lyft-grund-peka-p3`, `lyft-grund-peka-p4`, `lyft-grund-peka-p5`, `lyft-grund-peka-p6`, `lyft-grund-peka-p7`, `lyft-grund-peka-pekfinger-p1`, `lyft-grund-peka-pekfinger-p2`, `lyft-grund-peka-pekfinger-p3`, `lyft-grund-peka-pekfinger-p4`, `lyft-grund-peka-pekfinger-p5`, `lyft-grund-peka-pekfinger-p6`, `lyft-grund-peka-pekfinger-p7` | ja | höger 1 st, 1,23 s (1,23–1,23) | — (inte i filmen) | `PEKA` | Öppen hand eller utsträckt pekfinger med lillfingersidan nedåt. Båda varianterna finns för de sju platserna. Källorna pekar sällan. |

#### Rundan görs upp (AVSLUT): hemankare A1, marker betalas ut och tas in, korten samlas in

| Rörelse | Från → till | Händerna | Status | Filerna | Stämmer? | Danilo (dealer A) | Frasse (dealer B) | Kategorin i indelningen | Anteckning |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Betala ut marker till en spelare (MARKER-UT) | A1 → A1 (över plats n) | en hand från brickan till platsen och tillbaka | finns | `lyft-grund-marker-lyft-ut-p1`, `lyft-grund-marker-lyft-ut-p2`, `lyft-grund-marker-lyft-ut-p3`, `lyft-grund-marker-lyft-ut-p4`, `lyft-grund-marker-lyft-ut-p5`, `lyft-grund-marker-lyft-ut-p6`, `lyft-grund-marker-lyft-ut-p7`, `lyft-grund-marker-ut-p1`, `lyft-grund-marker-ut-p2`, `lyft-grund-marker-ut-p3`, `lyft-grund-marker-ut-p4`, `lyft-grund-marker-ut-p5`, `lyft-grund-marker-ut-p6`, `lyft-grund-marker-ut-p7` | ja | — (ingen kategori i indelningen) | — (ingen kategori i indelningen) | — | Byggd för vårt bord. Dealern lyfter tre marker mellan tummen och pekfingret och ställer dem på spelarens plats. Den äldre skjutna stapeln finns också för varje plats. |
| Ta in marker från en spelare (MARKER-IN) | A1 → A1 (över plats n) | en hand ut till platsen och tillbaka till brickan | finns | `lyft-grund-marker-lyft-in-p1`, `lyft-grund-marker-lyft-in-p2`, `lyft-grund-marker-lyft-in-p3`, `lyft-grund-marker-lyft-in-p4`, `lyft-grund-marker-lyft-in-p5`, `lyft-grund-marker-lyft-in-p6`, `lyft-grund-marker-lyft-in-p7`, `lyft-grund-marker-in-p1`, `lyft-grund-marker-in-p2`, `lyft-grund-marker-in-p3`, `lyft-grund-marker-in-p4`, `lyft-grund-marker-in-p5`, `lyft-grund-marker-in-p6`, `lyft-grund-marker-in-p7` | ja | — (ingen kategori i indelningen) | — (ingen kategori i indelningen) | — | Byggd för vårt bord. Dealern lyfter tre marker från spelaren och ställer dem på brickan. Den äldre skjutna stapeln finns också för varje plats. |
| Korten in i lådan (KORT-IN) | A1 → A1S | högern samlar korten från platserna och de egna (vänstern hjälper), lyfter dem till lådans öppning och lägger dem där, och vilar sedan åt sidan | finns | `lyft-grund-kort-in` | ja | höger 11 st, 4,47 s (1,8–8,43); vänster 6 st, 4,37 s (1,97–7,03) | höger 12 st, 5,73 s (0,65–9,13); vänster 10 st, 2,62 s (0,32–3,81) | `KORT-IN` | Danilos händer och tolv synliga kort från dealern och platserna 4, 2 och 1 styr klippet. Släppet i lådan är skymt och rekonstrueras. I en spelad runda används de utdelade kortens antal och lägen med en omriktad insamling för alla platser. |

### Bryggorna

| Brygga | Namn | Vad | Regel |
| --- | --- | --- | --- |
| BRYGGA-IN | In i ett lyft stycke | från mitten av ankarets läge till där dealerns stycke börjar | dockans egen mjuka rörelse, 0,5 m/s och minst 0,2 s; ingen under 3 cm |
| BRYGGA-UT | Ut ur ett lyft stycke | från där dealerns stycke slutar till mitten av ankarets läge | som BRYGGA-IN |
| VANTA-IN | Vänta in nästa liknande start | där dealern gör något som inte härmas står dockan kvar i läget hon var i, tills dealern börjar nästa stycke som börjar i samma läge | börjar nästa stycke i ett annat läge: en BRYGGA-IN dit |
| SVEP-IN | Svepet som väg in i given | från vilan under insatserna (A1S) går högern över bordet till första kortet | rörelsen SVEP; i filmen ofta ihopväxt med första kortet |

### Det som inte härmas

| Kategori | Namn | Vad | Danilo (dealer A) | Frasse (dealer B) |
| --- | --- | --- | --- | --- |
| SKON | Sköta skon | båda händerna vid skon: fylla på eller byta kortlek | höger 10 st, 1,02 s (0,26–4,95); vänster 16 st, 0,82 s (0,18–2,18) | — (inte i filmen) |
| ANNAT | Annat | en rörelse som inte passar någon av rörelserna ovan: handen upp till ansiktet eller kroppen, en hand som går ut från vilan och tillbaka utan att göra något med korten, skärkortet | höger 10 st, 0,9 s (0,52–4,18); vänster 12 st, 0,45 s (0,24–0,79) | höger 5 st, 1,23 s (0,79–5,09); vänster 5 st, 0,5 s (0,38–0,71) |

## 7. Det som inte har något mått i kod än

- Livebordets sko: kortleken ligger på en bädd som stiger bakåt, och korten lutar bakåt som fronten med långsidan tvärs skon. Bara kortlekens längd längs bädden är skattad: den krymper när korten delas ut (`table-live.ts LIVE.shoe`). Rullen är bara mätt i bildpunkter. Livebordet har ingen markerbricka; insatsmärkena är spelets ritade knappar i bilden.
- Dealrarnas avstånd bakom kanten är antaget (0,2 m, skattat 0,07–0,16 m). Armarnas längd kommer från dockan.
- Golvet syns aldrig i filmen. Höjden under filten är vald inom uppskattningen för att dockornas fötter ska nå golvet och händerna behålla sitt läge vid bordet.
- Dockornas ögon har ingen höjd i koden: ögonen är ben i modellerna (eyeL, eyeR i .glb-filerna), och närmast i koden är huvudets mitt.
- Antaget, inte mätt (`dockan/bygge/standard.yaml`, skrivet av gen_standard.py): stolen, kortbunten i skon, kortplatsernas ram (bara kort 1 och 2 har en) och Blenders extra kameror.
- Dockornas räckvidd, mest lutning och mest vridning är gissade (doll.ts säger det själv i `about`).

## Källorna

Det verktyget läste. "kod" är importerat som programmet självt använder det; "text" är tolkat ur filens text, därför att namnet inte exporteras eller filen inte går att importera i Node, och går sönder om skrivsättet ändras (då blir raden tom eller nämns här); "data" är en JSON-fil.

| Fil | Hur | Läst |
| --- | --- | --- |
| `standarden/table-live.ts` | kod | ja |
| `standarden/space.ts` | kod | ja |
| `standarden/standard.ts` | kod | ja |
| `dockan/kropp/doll.ts` | kod | ja |
| `domen/DOMAR.md` | text (bara citaten i kolumnen Jakobs dom) | ja |
| `dockan/bygge/standard.yaml` | text (rad för rad: det antagna och det som bara Blender har) | ja |
| `live-bj/data/scen.json` | data | ja |
| `live-bj/data/stil-danilo.json` | data | ja |
| `live-bj/data/stil-frasse.json` | data | ja |
| `live-bj/data/uppsattning.json` | data | ja |
| `live-bj/data/reling.json` | data | ja |
| `dockan/rorelser/lyft-*.json` | data (bara huvudet: fps, frameCount, leavesShoe, rests, to) | ja |
| `dockan/rorelsekatalog.json` | data | ja |
| `live-bj/data/segment.json` | data | ja |
