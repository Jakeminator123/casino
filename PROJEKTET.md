# Projektet: idén, kedjan och varför varje mapp finns

Vad casino-repot är till för och hur delarna hänger ihop. Reglerna står i [`AGENTS.md`](AGENTS.md), måtten i
[`MATT.md`](MATT.md), hur man startar i [`README.md`](README.md) och läget i
[`blackjack-dealer/STATUS.md`](blackjack-dealer/STATUS.md). Dokumentet rättas när ett prov har gett besked.

## Målet

En blackjackdealer som ser ut som en verklig människa, **sedd från varje spelares plats**: samma kvalitet som en
framställd 2D-film, men från minst sju vinklar runt bordet, så att flera spelare kan sitta bredvid varandra och var och
en ser dealern från sitt håll (Jakob 2026-11-27: "att kunna se samma kvalitet som i 2D-videorna från olika vinklar ...
i alla fall 7 vinklar och gärna så andra spelare kan sitta bredvid runt bj-bordet. DET är målet").

En film från en vinkel är i stort löst; det olösta är flera vinklar. Vägen vi går är **sju filmer av samma rörelse**:
dockan spelar rörelsen en gång och filmas genom sju kameror, och filmmodellen gör en film av personen ur var och en.
Filmmodellen kopierar dockans rörelse exakt, och eftersom rörelserna är lyfta ur riktiga dealrar är det en människas
rörelse som kopieras. En 3D-figur direkt i scenen skulle ge varje vinkel gratis, men når inte filmernas kvalitet i dag.

## Vad projektet är: en studio i tre steg

Jakob 2026-11-28. Spelet ingår inte: "Vi ska inte ha med casinodelens spel-del - det kan ett annat projekt göra
sedan." Orden (källa, grunddocka, persondocka, rörelse, ankare, kamera, inspelning, film) står i `AGENTS.md`.

1. **Studion med standarden.** Grunddockan med sina leder och punkter; livebordets kamera, bord, sko och kortlåda med
   mått; filmen av de två källorna Danilo och Frasse ("de enda som i dag bär sanningen"), som går att se och klippa
   ur; och rörelseschemat A1, A2.3, handbytet A2M och A3PnC1 (fler kort senare).
2. **En person blir en docka.** Några bilder av en person blir en persondocka som ärver alla grunddockans rörelser.
   Utseendet läggs på om det går; det är inte avgörande.
3. **Allt går att byta.** Bordet, skon, bakgrunden och framför allt dealern, eftersom måtten finns. Dealern skärs ut
   ur sin film och sätts in i en miljö i 3D ("jag vill att bordet och bakgrunden ska vara i 3d så att t.ex. bordets
   färg ska kunna klickas om till en ny färg. Detta skulle inte gå av enbart videomaterial").

Syftet med allt: "en docka som är personanpassad ska kunna spela upp rörelser som sedan ska kunna användas för att
skapa videos."

## Idén

Korta filmklipp av en person som ger kort, väntar och gör upp rundan. Filmerna görs av
filmmodeller i 2D (hos Runway), eftersom en framställd film av en person är mycket bättre än något vi har fått ur en
riggad 3D-figur (Jakob 2026-11-27: "kvaliteten från de 2D-genererade klippen på personerna är extremt mycket bättre än
vad jag hittills sett kunnat bli riggat"). Men en filmmodell som bara får en text gör inte samma rörelse två gånger,
träffar inte kortplatserna och håller inte takten. Därför styrs den av en **docka**: en 3D-figur som spelar rörelsen
exakt, vid det uppmätta bordet, genom en bestämd kamera. Filmmodellen gör om dockans film till en film av personen och
följer den ruta för ruta.

## Vad dockan är

Dockan är **en visuell standard att förhålla sig till** (Jakobs ord): "En standarddocka i min mening är bara någonting
som innehar alla rörelser, men utifrån rätt bord, kort. Men också i den vinkel som finns på youtubevideorna" (Jakob
2026-11-28). Den bär det som ska vara lika varje gång:

- **Måtten:** bordet, skon, kortet, kortplatserna och kamerorna, klonade ur filmen av ett riktigt livebord.
- **Rörelserna:** varje giv och varje väntan, lyfta ur samma film och sparade så att de kan spelas igen.
- **Schemat:** vilka ställningar klippen börjar och slutar i (ankarena), så att klippen går att sätta ihop.

Danilo och Frasse är de två riktiga dealrarna i filmen: källorna till måtten och rörelserna, inte dockor. Dockan är en,
grunddockan, och en persons docka är grunddockan skalad efter personen. Den spelar samma rörelser, räknade om för
personens axlar och armar, eftersom alla figurer delar samma skelett. Men varje person behöver sina **egna
inspelningar**.

## Kedjan

| Steg | Vad som händer | Var |
| --- | --- | --- |
| 1. Personen | Tre bilder av en person (porträtt, helfigur, halvfigur). De i `avatar-auto-pipeline/input/` är framställda, inga riktiga människor. | `avatar-auto-pipeline/` |
| 2. Personens docka | Personen mäts ur bilderna (kroppens leder, handens och ansiktets punkter) och får en docka efter måtten: grunddockan skalad efter personen. | `avatar-auto-pipeline/` |
| 3. Rörelsen | Dockan spelar rörelserna som är lyfta ur filmen av de riktiga dealrarna, räknade om för personens egna axlar och armar. | `blackjack-dealer/dealer3d/`, `live-bj/` |
| 4. Inspelningen | Dockan filmas vid livebordet genom livebordets kamera eller en spelarplats, i rena färger som går att skära ut. | `standarddocka/` |
| 5. Personens bilder vid bordet | Rutor ur dockans film, valda där något händer i rörelsen, görs om till personen av en bildmodell. Betalt. | `avatar-auto-pipeline/`, `blackjack-dealer/` |
| 6. Filmen | En filmmodell gör filmen mellan bilderna, med dockans film som referens. Betalt. | `blackjack-dealer/` |
| 7. Efterarbetet | Filmen får dockans takt, personen skärs ut och läggs på vårt bord med vår sko, och kortet ritas av oss ur dockans tal. | `standarddocka/` |
| 8. Domen | En oberoende domare dömer först, sedan Jakob. Det han godkänner får en roll; resten raderas. | studion i `blackjack-dealer/` |
| 9. Miljön | Den utskurna dealern sätts in vid bordet i 3D-scenen, där bord, sko och bakgrund går att byta. | `blackjack-dealer/` |

Steg 2 till 5 och anropen för steg 6 körs med ett kommando, `python ny_dealer.py <person>` i `avatar-auto-pipeline/`.

## Varför varje mapp finns

| Mapp | Dess uppgift i kedjan |
| --- | --- |
| `blackjack-dealer/` | **Studion, standarden och beställningarna.** Måttens källa (kameran, bordet, kortet, kortplatserna), 3D-scenen med bord, sko och rum, koden som spelar dockans rörelser (`dealer3d/`), beställningen och bokföringen av filmer hos Runway, och studion där Jakob granskar och dömer. |
| `standarddocka/` | **Verkstaden för rörelser.** Editorn där en rörelse spelas och filmas, verktygen som mäter den, efterarbetet, och Jakobs domar om dockan, bordet och rörelserna (`DOMAR.md`). Rörelseschemat står i `rorelsekatalog.json`. |
| `avatar-auto-pipeline/` | **Figurerna och föremålen.** Skripten som bygger dockornas kroppar, bordet, skon och stolen efter måtten, och vägen från bilder av en person till en docka på vårt skelett. Vilka vägar som finns står i `vagar.json`. |
| `live-bj/` | **Facit från verkligheten.** Mätning av två riktiga dealrar vid ett livebord ur en film: takt, hållning, blick, bordet och kameran, och rörelser lyfta ruta för ruta. Filmen och bilderna stannar på datorn; bara talen går vidare. |
| `slask/`, `inbox/` | Tillfälligt arbete, och lappar mellan chattar som arbetar samtidigt. |
| `MATT.md`, `matt.ts` | Alla mått på ett ställe, utskrivna ur koden bredvid det som är mätt på livebordet. |

## Det som är bestämt

- **Filmerna är målet, dockan är medlet.** Det spelaren ser är en film av en person; dockan syns inte.
- **Livestandarden är den enda standarden** (regeln i `AGENTS.md`): livebordets kamera, bord, sko, kort och
  kortplatser gäller för all inspelning, beställning och visning. Bakgrund, duk, ljus och kortens utseende läggs
  ovanpå och ändrar aldrig måtten.
- **Bara två dealrar, och inget spel** (Jakob 2026-11-28): Danilo och Frasse är källorna; inga andra dealrar följer
  med, och spelet byggs av ett annat projekt senare. Spelet och den äldre dealerns flöde står i Git under märket
  `fore-stadningen-20261128`.
- **Rörelserna kommer från verkligheten.** Att finputsa en ritad giv gav en skillnad som syntes i talen men inte för
  ögat. Det som klonas är mått och rörelse, aldrig en verklig persons utseende.
- **Rörelserna först, och en metod för alla dealrar** (Jakob 2026-11-28: "huvudsaken är ju att vi kan få in alla
  rörelser hämtade ur Youtubefilmerna", och "kunna skapa delningssekvenser till alla platser. När vi har modellen för
  detta så kan vi skapa vilken dealer som helst"). Dealrar som redan är gjorda räddas inte; målet är en generisk metod.
  Orden står i `standarddocka/DOMAR.md`.
- **En grunddocka och en rörelsesamling** (Jakob 2026-11-28: "en enda grunddocka som ... bär alla rörelser, som
  är plockad från olika dealers"). Rörelserna får komma från olika dealrar, Danilo, Frasse och senare fler ur mer
  film. Det går för att en rörelse sparas som var händerna, fingrarna, huvudet och kortet är över bordet, inte som en
  viss kropps leder, och för att varje rörelse börjar och slutar i samma ankare. En persons docka är grunddockan
  skalad efter personen, med samma händer. Alla figurer delar ett skelett. Ordningen är tre lager: grunddockan med alla
  rörelser, personens docka som ärver dem, och utseendet ovanpå (i dag i filmen, som Runway ritar efter dockans film).
- **Platser och riktningar** (Jakob 2026-11-27): plats 0 är dealern, plats 1 den närmast skon vid hans vänster, sedan
  runt till plats 7; höger och vänster är dealerns egna. Regeln, och att bytet inte är gjort i koden än, står i
  `AGENTS.md`.
- **Jakob dömer med ögat.** Kontrollerna säger var det är värt att titta; de avgör inte om något är bra. En oberoende
  domare dömer före honom.

## Dit vi går

Riktningen; läget står i `STATUS.md`.

1. **Alla rörelser ur filmen.** Givarna till alla sju platser, kort 1 och kort 2, finns sedan 2026-11-28: en gemensam
   första halva till handbytet och en andra halva per plats och kort. Kvar: givarna där vänstern ger ensam, dealerns
   egna kort, korten in i lådan, svepet, väntan under insatserna och en ordnare som spelar en runda i spelets ordning.
   Grunddockan (`grund`) bär sedan 2026-11-28 båda dealrarnas givar och väntor i en samling, där varje rörelse säger
   vilken källa den kommer från, och allt läser den.
2. **Platserna och namnen rättas i ett steg:** plats 1 närmast skon, stilarna `kameran` och `bordet` efter källorna,
   och höger och vänster som dealerns överallt. Kartlagt och planerat 2026-11-28 (`STATUS.md`, Nästa steg).
3. **Det sista av den äldre dealerns flöde bort:** 3D-scenen byggs om på livebordets mått, och sedan går kortplanens
   värld, träden, bankens bild och de delar av beställningarna som bara var hennes. Spelet är borta sedan 2026-11-28.
4. **En av varje:** ett filmregister (vilken rörelse, kamera och person, och hans dom), ett ställe där något väntar på
   hans dom (provet, med sina original), och ett sätt att radera (`lager-remove.ts`, som säger följden först).
5. **Studion visar saken** (bild, film, docka, karta; orden i Ordlistan): Granska, Prov, Dockan och Biblioteket gås
   igenom.
6. **Verkstäderna,** var och en med en uppgift, och måtten för sig. Först `dockan/` och `standarden/`:

| Verkstad | Uppgift | Tar över från |
| --- | --- | --- |
| Mätningen | mäta det riktiga bordet och de riktiga dealrarna | `live-bj/` |
| Dockan | kroppen, rörelserna, schemat och editorn | `standarddocka/`, `blackjack-dealer/dealer3d/` |
| Personen | från bilder till en persondocka och ett utseende, och Blender-byggena | `avatar-auto-pipeline/` |
| Filmen | beställa, hämta, granska och bokföra | beställnings- och granskningsverktygen i `blackjack-dealer/tools/` |
| Standarden | måtten som allt läser: bordet, skon, kortet, kortplatserna och kameran | `blackjack-dealer/src/table-live.ts`, `space.ts`, `standard.ts`, `matt.ts` |
| Studion | bordet i 3D, där bord, sko och bakgrund byts, och ingången till allt | resten av `blackjack-dealer/` |

En mapp flyttas inte förrän dess innehåll är rensat: en flytt ändrar varje sökväg i kod, skills och dokument, och görs
en verkstad i taget när inget annat arbete pågår i den.

## Det proven har visat

Slutsatserna som styr arbetet; proven själva står i Git och i skillen `runway`.

- **Filmmodellen följer dockan nästan ruta för ruta,** så dockans fel följer med in i filmen. Utseendet kommer ur
  bilderna av personen, inte ur dockan.
- **En mätning säger inte att något är bra.** Kortet inom en bildpunkt och rätt takt sa ingenting om det Jakob fällde
  (glömt utseende, skakighet, blicken, en vänsterhand som inte var dealerns). Därför dömer en domare med ögat.
- **En spärr mäter bilden, inte talen bakom den:** dockans ritade film mäts med samma ansiktsnät som den riktiga
  dealern (`live-bj/verktyg/lyft.py dockhuvud`).
- **Dockan följer rörelsen, inte mätningens brus.** Smårycken kom ur vårt eget verktyg, och den råa blicken byter håll
  18 gånger per sekund; en filmmodell följer varje sådant hopp.
- **Riktiga dealrar rör sig hela tiden** och bromsar bara in i handbytet (till 6–8 % av toppfarten); bålen börjar
  samtidigt med handen. De drar kortet utan att se på skon, och de gör inga miner medan de ger kort.
- **SAM 3D Body ger djupet** två till fyra gånger bättre än MediaPipe, som lägger en led 4–11 cm fel i djupled.
- **Kortet ritas ur dockans tal** i efterarbetet: där filmen följer dockan ligger det 1–2 mm rätt och flackar inte.
- **En giv i taget håller;** en hel sekvens i en tagning gled i ansiktet och fick kort som inte fanns. Scenen behöver
  alla kort som dealern rör.
- **Klipp mellan samma ankarbilder går att sätta ihop** utan synligt hopp, men rörelsen mellan bilderna är
  filmmodellens egen. Schemat är bärande; förlagan och modellen avgör om rörelsen blir bra.
- **Handbytet A2M som egen bild** får handen att vända kortet genom kanten.
- **Samma giv från en annan vinkel går,** med livefilmen som referensfilm och ankarbilder från spelarens plats.
  Referensfilmen klipps inte, och alla klipp har samma upplösning. Två kameror ger samma man i samma ögonblick.
- **Några stillbilder som förlaga** ger en rörelse som inte stannar vid bilderna och ett kort som landar rätt, men
  takten blir filmmodellens egen.
- **Likheten sitter i formen:** först huvudets form, sedan kroppens mått, sist kläderna. Ett utseende målat på en annan
  mans docka blir inte personen, en färdig figur som formas om till en annan dockas skelett får trasiga händer, och en
  hand som sätts på i efterhand dömde Jakob Inte bra.
- **En större eller mindre person löses med kroppens mått,** inte med en annan mans kropp. Sitsen är dealerns för
  alla: når armen inte skjuts axeln fram högst 9 cm och bålen lutas.
- **Bandet går för en ny person utan handpåläggning** (prövat på grunddockan 2026-11-28), men dockorna blir nästan samma docka:
  kön, längd, händer och kroppsform tas inte ur bilderna.

## Det som är öppet och avgörs av prov

- **Gör dockan det den riktiga dealern gör?** Givarna till alla platser är nya och inte dömda; läget per giv står i
  `STATUS.md`. Kvar i rörelsen: vänsterhanden vid skon, tummen när fingret ligger på kortet, och Frasses huvud, som
  inte är kalibrerat mot ansiktsnätet.
- **Dockans kropp.** Kroppen ska vara dealerns, inte en medelmans (Jakob: den tjocka dockan "känns riktigt klumpig"),
  och om en persons docka ska få personens kön, längd och kroppsform avgörs av en film av personen.
- **Håller sju filmer av samma rörelse ihop?** Alla sju görs först när rörelsen är rätt och en film från en kamera har
  fått Jakobs ja.
- **Händerna har var sin tid.** I filmen börjar vänsterhanden ofta nästa kort medan högern går hem. Filmen är indelad
  per hand (`live-bj/data/segment.json`), men inget av det är prövat som rörelse i dockan än.
- **Hur många inspelningar per person behövs?** Sju kameror gånger alla rörelser gånger alla personer blir många
  betalda filmer; vilka som verkligen behövs är inte bestämt.
- **Korten ovanpå filmen** ska ritas ur dockans tal. Det gamla överlägget står kvar tills det nya bär.
- **Ska någon 3D-figur visas direkt i scenen,** utan film? Då behöver den ett rörligt ansikte och bättre händer. I dag
  är svaret nej.
- **Hur dealern sätts in i 3D-miljön.** Utskärningen och bordet finns (steg 7); att byta bord, sko och bakgrund runt
  en färdig film är inte prövat.
