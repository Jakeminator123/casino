# Överlämning · Grunddockan v1.0

## Öppningsgiven i v1.0

I Granska finns en öppningsgiv från kamera 4 med två kort till var och en av de sju spelarna och till dealern. Den tar 33,47 sekunder. Alla 31 skarvar möts med 0 mm avvikelse. En kort jämförelse visar Viktors äldre personfilm överst och grunddockan v1.0 nederst. [Spela jämförelsen](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-v1-0-plats4-och-dealerns-kort-20261202&fil=01-grunddockan-v1-plats4-och-eget-kort.mp4) · [Spela de 16 korten](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-v1-0-plats4-och-dealerns-kort-20261202&fil=02-grunddockan-v1-oppningsgiven.mp4).

| Jakobs iakttagelse | Rörelsen i schemat och vad som händer |
|---|---|
| Plats 4, kort 2 | I Viktors äldre 56-kortsfilm börjar detta kort vid 24,88 s. Grundens `lyft-grund-bytet-p4c2-danilo` bär det från handbytet till A3P4C2. När fingrarna öppnar sig tar kortet stöd mot underlaget. I lokal ruta 38 minskade avståndet från 9,9 till 0,5 mm. Första kortet till plats 4 och det godkända handbytet har samma rutor som före denna ändring. |
| Dealerns första kort | Från A2.3 går [Kort till dealern själv](http://127.0.0.1:4319/studio/karta/?docka=grund&vy=schema&rorelse=GIV-EGET) till A3DC1. I Danilos tidigare giv gick kortets mitt 19,5 cm förbi den egna kortplatsen mot spelarna innan handen vände. I v1.0 vänder kortet 4,4 cm framför platsen. |
| Handrullningen i Viktors äldre film | Vid 16,54–18,00 s spelar filmen Danilos uppmätta [Handen hem direkt till vilan](http://127.0.0.1:4319/studio/karta/?docka=grund&vy=schema&rorelse=HEM-TILL-VILAN), från A3DC1 till A1. Därefter gick händerna ut till skon igen. Under fortsatt giv i v1.0 väljer ordnaren [Handen hem till skon](http://127.0.0.1:4319/studio/karta/?docka=grund&vy=schema&rorelse=HEM-TILL-SKON), från A3DC1 till A2.3. Vid en begärd vila eller avslutad giv finns vägen till A1 kvar. |

Grunddockan, Viktor och Camila byggs av samma rörelsekod. De befintliga personfilmerna av Viktor har sina tidigare rörelser. Jakobs **Bra** i anteckning 315 gäller film 11 av den föregående sjugiven. Den nya 16-kortsgiven är en egen inspelning.

### Uppföljning av vänsterhanden efter v1.0

I Viktors tidigare inspelning av dealerns första kort flyttades vänster handled 86 mm under ruta 29–30 och 65 mm åt andra hållet under ruta 30–31 (anteckning 288). När kortet reste sig bytte byggaren stöd från pekfingret till lillfingret för en ruta. Nu får pekfingrets kontaktyta glida längs kortets rygg medan det vrids. Samma två steg är 20 och 8 mm på Viktor och grunddockan. På alla tre dockors hudmodeller möter vänster pekfinger kortet i ruta 30 och högern har tagit det i ruta 31. Film 04 visar den rättade handen vid 16,0 s. Film 02 återskapar taggen `grunddockan-v1.0`. [Spela den senaste öppningsgiven](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-v1-0-plats4-och-dealerns-kort-20261202&fil=04-oppningsgiven-med-lugnt-handbyte.mp4).

## Kortgreppet och handbytet den 2 december

Grunddockan äger båda rättningarna. [Rörelsebygget](verktyg/lyft-till-docka.ts) ger samma handbyte och [grepp](verktyg/lyft/spelargrepp.ts) till Viktor och Camila med deras kroppsmått. Ändra grundens rörelse och bygg samlingarna med `node dockan/verktyg/lyft-till-docka.ts --alla`.

| I det lokala provet | Vad nästa agent behöver veta |
|---|---|
| 09 · Tummen och långsidan på plats 2 | Jakobs första bild motsvarar ruta 112 i kamera 4. I film 06 bad han om en annan vinkel och något lägre fri långsida. Film 09 visar samma ögonblick från tumsidan och snett under kortet. Tummens mellan- och ytterled böjs cirka 30° och 58° på grunddockan (tidigare 6° och 73°). Kortets lutning tvärs långsidorna gick från 20° till 13°. Vid den bärande tumdynan ligger huden inom 1 mm från pappret ungefär 6 mm innanför kanten. Film 09 är jämförelseunderlag till den godkända helfilmen. [Spela jämförelsen](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-greppet-i-spelargiven-20261202&fil=09-tummen-och-langsidan.mp4). |
| 02 · Handen direkt till nästa kort | Jakob gav **Bra** i anteckning 310. Det gäller Danilos övergång från A3P4C1 till A2M. Vid 0,85 s har kortet 4,1 mm till närmaste vänstra finger och 0,4 mm till högra på grunddockan. På Viktor och Camila är det 4,5 respektive 0,2 mm. [Öppna det godkända handbytet](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-greppet-i-spelargiven-20261202&fil=02-vansterhanden-vid-handbytet.mp4). |
| 10 · Tumgreppet från två håll och 11 · Hela given | Jakob gav **Bra** till hela given i film 11 i chatten (anteckning 315). Den visar alla sju platser i normal fart och alla 14 skarvar har 0 mm avvikelse. Bild 10 visar grunddockan i ruta 112. Film 06 och 08 bevarar föregående version. [Spela den godkända given](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-greppet-i-spelargiven-20261202&fil=11-hela-given-med-sankt-langsida.mp4). |

Originaltagningarna i provets `original/` sparar kamera och rörelsemärken. Det löpande testet `node --test dockan/tester/spelargrepp.test.ts` prövar handbytet, de 63 givvarianterna till spelarna per docka mot underlaget och de utpekade rutorna mot dockornas lokala hudmodeller. I rundprovet med grunddockan nådde alla kort slasken i 217 kortfördelningar. Största avvikelsen i de gemensamma ankarpunkterna var 0 mm.

Ruta 112 i hela given är ruta 9 i `lyft-grund-bytet-p2-danilo`. Återskapa bilden med `titta.ts --docka grund --giv lyft-grund-bytet-p2-danilo --kamera narakort --utseende nyckel --rygg rod --tider 0.30` och välj en utmapp med `--ut`. Tumsidan använder `--nara-fran 0.46,-0.016,0.045 --nara-vinkel 19`. Vinkeln under kortet använder `--nara-fran -0.34,-0.018,0.31 --nara-vinkel 17`.

I Granska ligger det ersatta provet med skjutna marker under **Alla prov**. Jakob gav helfilmen av insamlingen från plats 4 och 5 **Bra** i anteckning 309. Viktors 56-kortsrunda väntar på bedömning av helfilmen.

Viktors tolv levererade personfilmer visar rörelserna före denna ändring. På plats 1 är Danilo förvalet och syns i den nya helfilmen 11. Frasses alternativa, snabbare vändning lämnar fortfarande ett synligt mellanrum till pekfingret när tummen tar över. Bedöm den varianten för sig inför en personfilm. Det tidigare provet visar även kort 5 på plats 1 och den otydliga pekningen mot plats 3 i Viktors 56-kortsrunda. [Viktors giv och turpekningar](http://127.0.0.1:4319/studio/granska/?prov=viktor-giv-och-pekning-kamera4-20261202).

## Startprompt för nästa agent

Jakob kommenterade den äldre beslutsfilmen för Viktor i Granska (anteckning 313). När dealern visar vems tur det är vill han se pekfingret riktat mot spelaren och gärna lillfingersidan nedåt. Den nyare pekfingerfilmen visar alla sju platser. Vid plats 4 skymmer fingrarna varandra. [Öppna Viktors sju pekningar](http://127.0.0.1:4319/studio/granska/?prov=viktor-pekar-med-pekfingret-kamera4-20261202&fil=02-viktor-pekar-med-pekfingret.mp4).

I anteckning 314 tycker Jakob att händerna ser överdrivet stora ut i ruta 24 i Viktors äldre personfilm av insatserna. Vid 1,00 s ser den närmaste handen bredare ut i personfilmen än på motsvarande bild av Viktors docka. Manschetten täcker handleden i personfilmen. [Jämför händerna vid samma tid](http://127.0.0.1:4319/studio/granska/?prov=viktor-rorelsebibliotek-plats4-20261201&fil=07-handerna-i-ruta-24.jpg).

> Börja på aktuell `main` och läs avsnittet om öppningsgiven i v1.0. Git-taggen heter `grunddockan-v1.0`. Den nya helfilmen visar 16 kort. Jakobs tidigare godkännanden hör till filmerna 02 och 11 i kortgreppsprovet. Läs eventuella nya ord i Granska. Följ en giv eller skarv i grunddockans [Schema](http://127.0.0.1:4319/studio/karta/?vy=schema&docka=grund&saknas=1) eller [Rundan](http://127.0.0.1:4319/studio/karta/?vy=runda&docka=grund&rundkort=23000400).

## Öppna trädet

Skapa en ny översikt från huvudkopian med Node och `ffprobe`.

```sh
node studion/verktyg/rorelsetrad.ts ../casino-rorelsetrad.html
```

Öppna HTML-filen bredvid repot. Den går att läsa utan server. Starta studion med `npm start` för att följa länkarna. Trädet läser samma schema som Karta, grunddockans rörelsefiler, de lokala inspelningarna och tagningarna i Granska. Filtret visar familjer där en hel aktuell inspelning återstår att belägga. Klicka på en variant för att se inspelningar, även äldre, och spela just den filen i Dockan.

## Utgångsläge den 2 december 2026

| Vad vi kan belägga | Läget |
|---|---|
| Grunddockans katalog | 22/22 spelbara familjer i åtta stadier, med 395 skilda rörelsefiler. En fil kan täcka både en giv och handens väg hem. |
| Grunddockans filmunderlag | För taggen `grunddockan-v1.0` finns minst en hel inspelning från kamera 4 för alla 22 rörelsefamiljer. Tillsammans täcker de 24 av 395 skilda rörelsefiler. De 17 nytillkomna inspelningarna har 1 345 rutor. Trädet kontrollerar kamera, rörelseversion och klipplängd. Kör om kontrollen när rörelser eller prov ändras. |
| Rundans vägar | En vanlig runda med spelarbeslut, alla spelare spricker och dealerblackjack direkt. En hand per aktiv plats. Split saknar egna ankare och kortlägen. Extrakortet för dubbling går att spela. Fysiska marker finns som separata rörelser. |
| Viktor från kamera 4 | Viktor har personfilm för samtliga 22 familjer. Tolv av tolv nya filmer är hämtade och verifierade mot Runways kvitton. Helrundan med 56 kort har 162 småklipp. Den med 16 kort har 53. Den lugnare insamlingen med två kort på plats 4 och fem på plats 5 är demonstrerad som två upptag följda av ett slasksläpp. [Viktors filmer och spelvillkor](../filmen/VIKTOR.md). |

## Validera från källan till bilden

1. Följ `stadium → rörelse → ankare → konkret variant → dockans inspelning och bildruta`. Danilo och Frasse är källorna. Visa vad filmen faktiskt mäter, vad som riktats om till en ny plats och vad som rekonstruerats där handen var skymd.
2. Skilj på katalogens väg och filens spelade gränser. En tvåhandsgiv passerar källans handbyte A2M och kortets landning A3. Samma fil kan därefter fortsätta hem. Märk de verkliga rutorna där en sekvens kan delas. Små valbara rörelser ska bevara grepp och ankarställningar.
3. Pröva två kort hos dealern och två på plats 7. Pröva sedan två hos dealern, tre på plats 1 och fyra på plats 5. Hoppa över tomma platser. Följ varje kort på filten, i greppet och över kanten till slasken. Kontrollera även att handen möter nästa sekvens i rätt ställning. I Schemat öppnar första kortet på plats 4 sin landning i ruta 43.
4. Använd samma rörelse för olika platser och antal där ankaren medger det. För Viktor har 216 fördelningar hos dealern, P1 och P5 samt ett fullsatt bord prövats. De 206 rutorna i det första insamlingsexemplet beskriver en enda handbana. Antalet nödvändiga personfilmer är ännu öppet. Visa vilka klipp som faktiskt kan skarvas i kamera 4 innan fler beställs.
5. Börja den visuella genomgången med Jakobs [sparade omdömen](../domen/anteckningar.json), nr 288–298. De gäller armryck i Viktors egna kort, flimmer och upprepad bålrörelse i helrundan, Bra för markerfilmen samt tummens ställning i två klipp. På Viktor gäller det öppningsgiven vid ruta 11 och på grunddockan gäller det insamlingen. Den senare är rättad och visas i ruta 135 i [jämförelsen från kamera 4](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-insamling-kamera4-20261202). Spara hans nästa svar vid rätt prov och fil.

Katalogen finns i [rorelsekatalog.json](rorelsekatalog.json). Karta läser [schema-routes.ts](../studion/server/schema-routes.ts). [Rundprovet](../studion/server/rundprov.ts) räknar verkliga övergångar och [kortlägena](../studion/server/kortlagen.ts) läser landningen i vald dockas förvalda giv. Ett tomt filmunderlag efter ny kloning betyder att de lokala MP4-filerna behöver tillföras eller spelas in på den datorn. Huvudkopians prov ligger i `domen/prov/` och dess inspelningar i `dockan/inspelningar/`.

## När du tar över

- Börja från GitHubs `main` och den befintliga studion. Arbetskopiorna `insamling-ankare`, `fingrarnas-leder`, `viktor-filmvag` och `kortens-kartgeometri` är bortkopplade från den här chattens sidopanel och finns kvar på disken. `git worktree list` ger deras lokala adresser. De kan innehålla äldre prov, tagningar eller mellanresultat. Rörelsekoden från arbetet finns i `main`.
- I den äldre kopian `casino-wt-bordsgester` finns 219 genererade rörelsefiler vars namn redan finns i `main` och en tom fil. I `casino-wt-matta-fler` finns bland annat tolv äldre kontakt- och filmprov. Handförslaget finns på den lokala grenen `wt/stad-dockan`, commit `7fcc1a4`. Utgå från nuvarande byggkod om rörelser behöver göras om.
- Jakob har beställt och godkänt tre visuella granskningar i Cursor Cloud med Grok 4.7 Extra High Fast. Vid överlämningen är noll körningar bekräftade. Underlaget bredvid huvudkopian finns i `../casino-overlamning/tre-granskningar.zip`, med tre uppdrag och nio bildark av dockan. När anslutningen fungerar, kontrollera först om uppdragen redan finns och hämta deras svar. Skicka annars bildarken till varsin molnagent för giv/spelarbeslut, egna kort/vändning och insamling/släpp. Jakob tar emot resultatet i chatten.
