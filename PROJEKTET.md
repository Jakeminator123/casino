# Projektet: målet, kedjan och dit vi går

Vad casino-repot är till för och hur delarna hänger ihop. Reglerna och orden står i [`AGENTS.md`](AGENTS.md), måtten i
[`standarden/MATT.md`](standarden/MATT.md) och läget i [`STATUS.md`](STATUS.md).

## Målet

En blackjackdealer som ser ut som en verklig människa, **sedd från varje spelares plats** (Jakob 2026-11-27: "samma
kvalitet som i 2D-videorna från olika vinklar ... i alla fall 7 vinklar ... DET är målet"). Vägen är sju filmer av samma
rörelse: dockan spelar rörelsen en gång och filmas genom sju kameror, och en filmmodell gör en film av personen ur var
och en. En film från en vinkel går att göra, men ingen är ännu godkänd av Jakob; flera vinklar är oprövat.

## Vad projektet är: en studio i tre steg

Jakob 2026-11-28. Spelet ingår inte; ett annat projekt bygger det senare.

1. **Studion med standarden.** Livebordets kamera, bord, sko och kort med mått; filmen av källorna Danilo och Frasse
   ("de enda som i dag bär sanningen"); grunddockan; och rörelseschemat med ankarena.
2. **En person blir en docka.** Några bilder av en person blir en persondocka som ärver alla grunddockans rörelser.
   Utseendet läggs på ovanpå.
3. **Allt går att byta.** Bordet, skon, bakgrunden och dealern, eftersom måtten finns. Dealern skärs ut ur sin film
   och sätts in i en miljö i 3D ("jag vill att bordet och bakgrunden ska vara i 3d så att t.ex. bordets färg ska kunna
   klickas om").

Syftet: "en docka som är personanpassad ska kunna spela upp rörelser som sedan ska kunna användas för att skapa
videos."

## Idén

En framställd film av en person är mycket bättre än något vi har fått ur en riggad 3D-figur. Men en filmmodell som
bara får en text gör inte samma rörelse två gånger, träffar inte kortplatserna och håller inte takten. Därför styrs
den av **dockan**: en 3D-figur som spelar rörelsen exakt, vid det uppmätta bordet, genom en bestämd kamera.
Filmmodellen gör om dockans film till en film av personen och följer den nästan ruta för ruta. Filmerna är målet och
dockan medlet: det spelaren ser är en film av en person.

Dockan bär det som ska vara lika varje gång: måtten (bordet, skon, kortet, kortplatserna, kamerorna), rörelserna
(lyfta ur filmen och sparade som var händerna, fingrarna, huvudet och kortet är över bordet, inte som en viss kropps
leder) och schemat (ankarena som klipp börjar och slutar i, så att de går att sätta ihop). Därför kan rörelser från
olika källor ligga i en samling, och en persondocka, grunddockan skalad efter personen, spela dem alla. Det som
klonas ur filmen är mått och rörelse, aldrig en verklig persons utseende.

## Kedjan

| Steg | Vad som händer | Var |
| --- | --- | --- |
| 1. Personen | Tre bilder av en person (porträtt, helfigur, halvfigur); de i `input/` är framställda. | `avatar-auto-pipeline/` |
| 2. Persondockan | Personen mäts ur bilderna och får grunddockan skalad efter måtten. | `avatar-auto-pipeline/` |
| 3. Rörelsen | Dockan får rörelserna som är lyfta ur filmen av källorna. | `dockan/`, `live-bj/` |
| 4. Inspelningen | Dockan filmas vid livebordet genom en kamera, i färger som går att skära ut. | `dockan/` |
| 5. Ankarbilderna | Rutor ur inspelningen görs om till personen av en bildmodell. Betalt. | `avatar-auto-pipeline/` |
| 6. Filmen | En filmmodell gör filmen mellan bilderna, med inspelningen som referens. Betalt. | `filmen/` |
| 7. Efterarbetet | Personen skärs ut och läggs på vårt bord med vår sko, och kortet ritas ur dockans tal. | `filmen/efterarbete/` |
| 8. Domen | En oberoende blick först, sedan Jakob. Det han godkänner blir kvar; resten raderas. | `domen/`, i studion |
| 9. Miljön | Den utskurna dealern sätts in vid bordet i 3D-scenen, där bord, sko och bakgrund byts. | `scenen/` |

Steg 2 till 5 och anropen för steg 6 körs med `python ny_dealer.py <person>` (skillen `ny-dealer`).

## Dit vi går

1. **Alla rörelser ur filmen** (Jakob 2026-11-28: "huvudsaken är ju att vi kan få in alla rörelser hämtade ur
   Youtubefilmerna"). Givarna till alla sju platser finns. Kvar: givarna där vänstern ger ensam, dealerns egna kort,
   korten in i lådan, svepet, väntorna och en ordnare som spelar en runda. Två källor i dag, fler ur mer film.
2. **3D-scenen byggd på livebordets mått,** med dealerns utskurna film och korten ur dockans tal. Den äldre dealerns
   flöde är borta.
3. **En av varje:** ett filmregister, ett ställe där något väntar på hans dom (provet), ett sätt att radera.
4. **En mapp per uppgift.** Flyttarna är gjorda (2026-11-29) utom en: `avatar-auto-pipeline/` blir `personen/` och
   dockans bygge i `dockan/` när dess modeller kan byggas om på nya platsen. Planerna ligger i arkivet bredvid repot
   (`casino-arkiv-paow-och-forra/underlag-stadningen-20261129/`).

| Mapp | Uppgift | Har i dag, och det som återstår |
| --- | --- | --- |
| `live-bj/` | mätningen av filmen | sig själv; namnet står kvar, eftersom filmen inte får flyttas |
| `standarden/` | måtten som allt läser | finns: måttfilerna, kamerorna, `matt.ts`, `MATT.md` och testerna som håller dem |
| `dockan/` | grunddockan, rörelserna, schemat och editorn | finns: kroppen, rörelserna, schemat, editorn och verktygen; tar över dockans bygge i Blender ur `avatar-auto-pipeline/` |
| `personen/` | från bilder till en persondocka | `avatar-auto-pipeline/` (måtten ur bilderna, `ny_dealer.py` steg 1–4) |
| `filmen/` | från inspelning till film av personen: anropen till Runway, liggaren, fullmakten och efterarbetet | finns: klienten, liggaren, fullmakten och efterarbetet; tar över `ny_dealer.py` steg 5–7 |
| `scenen/` | bordet i 3D, där allt byts | finns: 3D-sidan, modulerna, rummens register och hans sparade utseenden |
| `domen/` | hans domar, proven och anteckningarna | finns: `DOMAR.md`, proven, anteckningarna, Beslut och domarens verktyg |
| `studion/` | sidorna och servern | finns: sidorna (`sidor/`) och servern (`server/`); personernas väg (`server/personer.ts`) går till `personen/` |
| `lagret/` | kartan över allt som lagras, och raderingen | finns |

## Det proven har visat

Slutsatserna som styr arbetet; talen och sätten står i skillen `runway`.

- **Filmmodellen följer dockan nästan ruta för ruta,** så dockans fel blir filmens. Utseendet kommer ur bilderna av
  personen, inte ur dockan, och vem som spelar förlagan betyder lite.
- **En mätning säger inte att något är bra.** Kortet inom en bildpunkt och rätt takt sa ingenting om det Jakob fällde
  (glömt utseende, skakighet, blicken). Därför döms resultatet med ögat.
- **Dockan följer rörelsen, inte mätningens brus:** en filmmodell följer varje litet hopp.
- **Riktiga dealrar rör sig hela tiden** och bromsar bara i handbytet; vid skon ser de oftast åt skon eller ned, och
  de gör inga miner medan de ger.
- **En giv i taget håller;** en hel sekvens i en tagning gled i ansiktet och fick kort som inte fanns.
- **Klipp mellan samma ankarbilder går att sätta ihop** utan synligt hopp, och handbytet som egen ankarbild får handen
  att vända kortet genom kanten.
- **Samma giv från en annan kamera går,** med ankarbilder från den platsen; två kameror ger samma man i samma ögonblick.
- **Kortet ritas ur dockans tal** i efterarbetet: där filmen följer dockan ligger det 1–2 mm rätt.
- **Likheten sitter i formen:** först huvudets form, sedan kroppens mått, sist kläderna; ett utseende målat på en
  annans docka blir inte personen. En färdig figur som formas om till dockans skelett får trasiga händer.

## Det som är öppet

- **Gör dockan det den riktiga dealern gör?** Rörelsernas fel står i `STATUS.md`, och ingen film av grunddockan är dömd.
- **Håller sju filmer av samma rörelse ihop?** Görs först när en film från en kamera har fått Jakobs ja.
- **Hur många inspelningar per person behövs?** Sju kameror gånger alla rörelser blir många betalda filmer.
- **Persondockans kropp:** kön, längd, händer och form tas ännu inte ur bilderna.
- **Dealern i 3D-miljön:** att byta bord, sko och bakgrund runt en färdig film är inte prövat.
- **En 3D-figur direkt i scenen, utan film?** I dag nej: den behöver ett rörligt ansikte och bättre händer.
