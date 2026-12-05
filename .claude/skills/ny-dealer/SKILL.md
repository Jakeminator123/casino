---
name: ny-dealer
description: Använd i casino när en ny dealer ska göras ur bilder av en person med personen/ny_dealer.py - måtten ur bilderna, persondockan, rörelserna, dockfilmen, de betalda anropen till Runway (stillbilder och Kling 4), en ny omgång, efterarbetet och provet - eller när frågan är hur långt en ny dealer har kommit (--lage).
---

# En ny dealer ur bilder

`personen/ny_dealer.py` gör allt som är gratis, från personens bilder till färdiga anrop hos Runway.
**Skriptets huvud säger varje steg och flagga; läs det.** Här står ordningen och det som inte står där. Sökvägar
räknas från casino-roten.

## Före

- Tre bilder i `personen/bilder/<person>/` (`1-portratt`, `2-helfigur`, `3-halvfigur`). Personerna där är
  framställda; ett foto av en riktig person går in bara på Jakobs ord.
- **Finns bara personens egna foton** (hur dåliga som helst) läggs de i `personen/bilder/<person>/kalla/`, och steg 0
  skriver de tre betalda bildanropen som gör standardbilderna: `… ny_dealer.py <person> --steg 0 --utseende "a man"
  [--bara-ansiktet]` (28 krediter med tre foton som bara visar ansiktet). De läggs i ordning, och varje bild ses
  innan nästa läggs: porträttet är referensbild i helfiguren, och båda i halvfiguren. Ett foto under 640 bildpunkter
  skickas förstorat, och texten säger vilka som är svartvita och små. Med `--bara-ansiktet` är kroppen och händerna
  bildmodellens gissning, och måtten ur dem en vanlig vuxen kropps: `--lage` säger det. Fotona lämnar datorn när
  anropen läggs.
- Blender med MPFB 2, FFmpeg, Node, SAM 3D Body i sin egen miljö och MediaPipe-miljön (`live-bj/python/.venv`), som
  skriptet körs med från repots rot:

  ```text
  live-bj\python\.venv\Scripts\python.exe -I personen/ny_dealer.py <person> --ankarklipp --rygg rod [--fran-vilan] [--kamera plats1] [--prov <provmapp>]
  ```

## Stegen

1. **Måtten** ur bilderna, till `personen/personer/<person>.json` (bara tal).
2. **Dockan:** grunddockan skalad efter personen, byggd i Blender utan fönster under låset för grafikkortet
   (`dockan/bygge/bygg_docka.py`), till `dockan/bygge/modeller/docka/standarddocka_<docka>.glb`. Låset är samma som
   `titta.ts` och `se-sidor.ts` tar: ett för alla arbetskopior, i huvudkopians `slask/studion/`, hållet med puls medan
   Blender arbetar och övertaget efter 20 minuter utan puls (då stängs Blender och steget stannar).
3. **Systemet:** dockan skrivs in i `dockan/kropp/persondockor.ts`, under registrets skrivlås (samma som
   `lagret/write-lock.ts`); en rad där som inte går att läsa stoppar steget.
4. **Rörelserna:** grunddockans hela samling på dockan, kontrollen `lyft-kolla.ts`, och kroppsprovet
   (`dockan/verktyg/kropp-prov.ts --docka <docka>`): håller rörelserna för just den här kroppen? Det säger i klartext
   vad dockan inte klarar. Vid de hårda felen, en armbåge som hoppar eller en hand som inte når, i en rörelse som steg
   5–6 filmar, stannar kommandot före steg 5–6: rätta orsaken i bygget eller måtten, eller gå vidare med `--trots-kroppen`
   och säg det till Jakob. Hårda fel i rörelser som inte filmas i körningen sägs men stoppar inte.
   Steg 6 för sig läser det sparade svaret och kör provet själv när inget finns: inga anrop skrivs för en oprövad docka.
   En arm i bålen, en knäckt handled och en rak arm sägs men stoppar inte (också grunddockan har dem).
5. **Dockfilmen** av given till `--plats` (förval 4) genom livebordets kamera (eller en annan plats, `--kamera`), en
   tagning filmad två gånger: i rörelsens 30 bilder/s (ankarrutorna A2.3, A2M, A3PnC1, A2.3 med kortet tas ur den) och i
   filmmodellens 24 (sändfilmen, `-nyckel-24.mp4`, `titta.ts --bildtakt 24`), ur vilken dockans film av varje steg skärs
   som referensfilm. Korten är ett lager i tagningen (`--adress kortlager=1`, Jakob 2026-12-03): ett kort finns från att
   det delas ut tills handen har nått nästa ankare och sedan inte, så inget kort tvättas bort ur filmen efteråt.
   Slasklådan står där, tom, som i ankarbilderna i biblioteket. De små rörelserna (andning, huvud, hand, kropp,
   blinkningar) är med, med ett fast frö (`LIV`), som i tagningen bakom film 16: samma rörelse i 30 och i 24, noll i
   ankarrutorna (i A3PnC1 flyttar de huvudets kant 1–2 bildpunkter). `--utan-liv` stänger av dem.
6. **Anropen,** färdiga men inte lagda, i körningens `anrop/` (`personen/korningar/<person>/dockfilm/anrop/`) med
   varje anrops namn, pris och ordning i `anrop/kostnad.json`: ankarbilderna först, och sedan tre klipp i Kling 4 mellan
   dem. Varje ankarbild tas först ur personens bibliotek för kameran (`filmen/bibliotek/<person>/<kamera>.json`): samma
   ankare och bord, samma grundmin (`GRUNDMIN` i skriptet, ett ställe), inte Inte bra, hans Bra först, och gjord efter
   samma ruta av dockan som nu (registrets `docka`; kanter som flyttats under en halv centimeter räknas inte). Bara de som
   saknas där får ett anrop. `kostnad.json` säger var varje bild kom ifrån och vad varje prövad bild fann (`bibliotek`).
   En ny ankarbild har inga liggande kort, utom det som just har landat, så att den tjänar i varje sekvens genom ankaret.
7. **Efterarbetet** (`--steg 7`, när klippen ligger där anropsfilen säger, `ut/klipp-<nr>-<kännetecken>.mp4`): given sätts ihop av klippens egna rutor
   och dealern läggs på vårt bord med vår sko och vårt kort. Under likheten 0,85 mot dockan varnar skriptet: se då på
   klippet innan det används.

Sju val till `--ankarklipp`, vart och ett i sin egen omgång (`--omgang <namn>`, en undermapp bredvid den första):

- **`--fran-vilan`:** hela sekvensen från vilan till vilan i stället för bara given (`titta.ts --sekvens
  till-skon,p<plats>,hem`): fyra ankarbilder (A1, A2.3, A2M, A3PnC1) och fyra klipp. Det sista går från kortet hem till
  vilan över skon; kortet försvinner ur tagningen när handen är vid skon, och klippet slutar i vilan igen, samma bild
  som vilan i början. A2.3 är grundbilden; A1 är en ändring av den med porträttet som tredje bild (ansiktet syns där
  framifrån), och A3PnC1 en ändring av A2.3 med kortet under handen, i rutan där handen lämnar det (samlingens svansar).
- **`--fart 0.5`:** dockan spelar varje steg i halv fart, med en egen ruta för varje ögonblick. Ankarbilderna tas ur
  omgången i hel fart. Ett steg över 3 s ger en längre referensfilm och ett lika långt klipp, i hela sekunder (4 s
  kostar 113 i stället för 85).
- **`--en-film`:** en enda film med alla stadier i stället för klippen (handen går direkt hem från kortet, som ligger
  kvar filmen ut, och sista bilden är A1 med kortet; Linhs första film 2026-12-05, 156 krediter med bilderna): hela dockfilmen som referensfilm och
  ankarbilderna som första bild, mellanbilder och sista bild (5 s från vilan till vilan: 141 mot 340 för fyra klipp).
  Takten är dockans. Mellanbilderna hålls löst, så filmen går att klippa i vilan och när kortet ligger, inte vid
  skon, och steg 7 finns inte för den. Camilas film gjord så fick hans Bra, "bra om än inte perfekt" (2026-11-30).
- **`--en-film --plats 4,6`:** en film med flera givar, platserna i den ordning korten ges (`1,2,3,4,5,6,7` är första
  kortet till alla; högst 30 s). Första givens ankarbilder är mellanbilder, och sista bilden är A1 med kortet: vilan
  med det sista kortet, som handen gick direkt hem från (de förra är borta ur tagningen när handen var vid skon igen),
  en ändring av A1 (8 krediter). Två givar är 9 s: 170 i 720p, 254 i 1080p
  (`--upplosning 720p`; förvalet är 1080p). Rörelsen bär ett kort per ruta (`card`) och de som redan ligger i
  `sekvens.lagda`; filmens `efter` säger hur `kortet-mot-dockan.ts` körs mot den. Två givar så fick hans 5/5.
- **`--bara-ankarbilder`:** en enda film i Kling 4 genom ankarbilderna (första bild, mellanbilder, sista bild) utan
  referensfilm, i rörelsens längd. Takten är filmmodellens egen, och steg 7 finns inte för den.
- **`--kalla frasse`:** givens källa. Utan ordet spelar dockan standardgiven, Danilos, till varje plats; med det bara
  Frasses givar till de valda platserna (`--en-film --plats 3,4,6 --kalla frasse --omgang frasse`). Ankarbilderna för
  vilan och skon (A1, A2.3) är samma för båda källorna och tas ur biblioteket eller en tidigare omgång; handbytets (A2M,
  ett per källa), landningens (A3PnC1) och den sista med kortet görs nya där dockan står annorlunda. `kostnad.json`
  säger vilka (`kalla.ankarbilder`).
- **`--kamera plats1`** (`plats2`, `plats3`, `plats5`, `plats6`, `plats7`; `spel` är livebordets kamera och förvalet,
  `plats4` är den): dockan filmas genom den platsens kamera, en spelares vy därifrån (`standarden/kameror.ts`), och
  anropen skrivs för den (`--en-film --plats 4,6 --kamera plats1 --omgang plats1`). Omgången säger sin kamera och steg 6
  läser den. Ankarbilderna är kamerans egna: ur personens bibliotek för den kameran, annars nya (35 krediter från vilan
  till vilan), och de tas aldrig ur en omgång genom en annan kamera. Nya inspelningar görs i dag bara genom kamera 4
  (`titta.ts`), så steg 5 genom en annan kamera stannar där. Det texterna säger i bildens termer räknas ur kameran: sidan av kortet den ser, var
  fingret ligger på kortet, varifrån dealern syns. Två saker blir andra än genom livebordets: i vilan ser dockan mot
  livebordets kamera, alltså förbi den här (texterna säger åt vilket håll i bilden), och från platsen närmast skon
  står kortet i skons mynning med kanten mot kameran. Steg 7 och `domen/domare/kortet-mot-dockan.ts` känner bara
  livebordets kamera: en film genom en annan kamera granskas för hand mot dockans film.

`--lage` säger vad som finns, vad som saknas och vad nästa betalda steg kostar; studions sida Avatarer visar samma sak
för varje person. `--steg 3-6` börjar om efter dockan.
Utan `--ankarklipp` görs en film mellan stillbilder utan referensfilm; det sättet gav hans Inte bra (skillen `runway`).

## Det som är lätt att göra fel

- **Namnen:** `<person>`, `--prov` och `--omgang` tar små bokstäver, siffror och bindestreck (som `camila-herrera`), och
  allt kommandot skriver ligger på verklig plats i sin egen mapp: en länk eller junction ut ur `personen/korningar/`
  eller `domen/prov/`, eller en personfil med två namn på disken, stannar innan något skrivs. En annan persons fil i
  `personen/personer/` som inte går att läsa stoppar också, eftersom dockans namn prövas mot den.
- **`--rygg rod`:** kortet har sin röda rygg med vit kant redan i dockans film, så att filmmodellen ritar den. Det gula
  spårkortet gick inte att byta ut rent.
- **`--utseende`** är personens utseende på engelska för bildmodellen, och börjar med "a woman …" eller "a man …".
  Kläder i nyckelfärgens gröna går inte att skära ut: säg andra kläder där. Läs det färdiga anropet innan det läggs.
- **Texten säger bara det som syns i klippet.** En beskriven framsida där bara ryggen syns blev ett stort vitt kort på
  filten.
- **Filmens rutor är klippens egna** (Kling 4 ger 24 bilder/s): inga upprepas och inga räknas fram. Säg vilken sorts
  ruta ett tal är; prov och granskare räknar i dockans rutor.
- **En omgång gäller dockan den filmades av.** Steg 5 skriver modellens och de spelade rörelsernas märke i omgången
  (`dockans-rutor.json`, `dockan`), och steg 6 för sig stannar när dockan har byggts om sedan dess: kör `--steg 5-6`. Steg 6
  tar också platsen ur omgången, inte ur kommandots förval, och rör inte en omgång gjord med `--ankarklipp` utan flaggan.
- **Dockans fel blir filmens.** Ett fel i rörelsen rättas i lyftet (`lyft-till-docka.ts`), och sedan görs en ny
  omgång med `--steg 4-6 --omgang <nästa>`. En ny omgång tar ankarbilderna ur en tidigare där dockans ruta är
  densamma, också när bilden där är beställd men inte gjord: `kostnad.json` säger då vilka anrop som läggs först
  (`laggs_forst`). En ny tagning av ett klipp: `--steg 6 --om-klipp <nr>`.

## Det betalda

Regel 1 i rotens `AGENTS.md`: anropen inom fullmakten (`filmen/fullmakt.json`, per anrop och per dygn) lägger
huvudagenten själv och säger kostnaden ur `kostnad.json` efteråt; ett större väntar på hans ja. Priserna tas ur pristabellen
`filmen/fullmakt.json`; efter ett prisbyte skrivs anropen igen med `--steg 6`, annars vägrar
klienten dem. Huvudagenten lägger anropen från
repots rot, i ordningen i `kostnad.json`: `node filmen/runway-api.ts place <anrop.json>`, sedan
`node filmen/runway-api.ts collect <anropets namn> <fil>`, med resultatet där anropets `ut` säger. En ankarbild ses
innan den används, och skalas till 1728 × 972 som `k-<namn>.png` bredvid, som klippen läser:
`ffmpeg -i ut/start.png -vf scale=1728:972:flags=lanczos ut/k-start.png`. När omgångens nya ankarbilder är hämtade och
sedda sparas de i personens bibliotek, så att nästa beställning tar dem därifrån: `… ny_dealer.py <person> --ankarklipp
--till-biblioteket [--prov …] [--omgang …]` (bilden, dockans ruta bredvid och en rad i registret; bara anrop som liggaren
har). Den som gjorde en underkänd tagning tar bort filen. Modeller, priser och vad proven visat: skillen `runway`.

## Provet

Med `--prov <provmapp>` hamnar filmen, rutorna och anropen i `domen/prov/<provmapp>/original/`.
Lägg filmen som ska visas direkt i provmappen. Ge provet en titel och området `avatarer` i `proof.json` när det hjälper Jakob hitta det. Visa filmen enligt `visa-for-jakob`.
