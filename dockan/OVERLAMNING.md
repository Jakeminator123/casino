# Överlämning · Grunddockans rörelseträd

## Kortgreppet och handbytet den 2 december

Grunddockan äger båda rättningarna. [Rörelsebygget](verktyg/lyft-till-docka.ts) ger samma handbyte och [grepp](verktyg/lyft/spelargrepp.ts) till Viktor och Camila med deras kroppsmått. Ändra grundens rörelse och bygg samlingarna med `node dockan/verktyg/lyft-till-docka.ts --alla`.

| I det lokala provet | Vad nästa agent behöver veta |
|---|---|
| 01 · Kortgreppet till sju spelare | Hela given från kamera 4 i normal fart och därefter sju närbilder. Vid ruta 62 och 115 möter både tummen och pekfingret pappret på grunddockan. Vid ruta 158 ligger pekfingret cirka 0,3 mm från kortet. |
| 02 · Handen direkt till nästa kort | Danilos övergång från A3P4C1 till A2M i normal fart och i en fjärdedels fart. I spelkameran vid exakt 0,85 s passerade kortet tidigare genom tre fingrar på vänstern. På grunddockan är avståndet nu 4,1 mm till närmaste vänstra finger och 0,4 mm till högra. På Viktor och Camila är det 4,5 respektive 0,2 mm. Grunddockans högra fingerleder och handled följer samma bana som tidigare. |
| Svaren | De två filmerna väntar på Jakobs ord. Bild 03, bild 04 och tidigare film 05 är jämförelseunderlag. Hans kommentar om genomskärningen hör till film 05. Ta emot hans nästa svar här i chatten eller i Granska. [Öppna provet](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-greppet-i-spelargiven-20261202). |

Originaltagningarna i provets `original/` sparar kamera och rörelsemärken. Det löpande testet `node --test dockan/tester/spelargrepp.test.ts` prövar handbytet, de 63 givvarianterna till spelarna per docka mot underlaget och de utpekade rutorna mot dockornas lokala hudmodeller. I rundprovet med grunddockan nådde alla kort slasken i 217 kortfördelningar. Största avvikelsen i de gemensamma ankarpunkterna var 0 mm.

I Granska ligger det ersatta provet med skjutna marker under **Alla prov**. För Viktors 56-kortsrunda och dockans insamling från plats 4 och 5 är det helfilmerna som väntar på bedömning. De korta utdragen kan användas för att titta närmare.

Viktors tolv levererade personfilmer visar rörelserna före denna ändring. Frasses snabba vändning är en egen kvarstående fråga. På grunddockans väg till plats 1 ligger pekfingret cirka 6,6 mm från kortet när vändningen börjar. Prova detta särskilt före en ny personfilm. Det tidigare provet visar även kort 5 på plats 1 och den otydliga pekningen mot plats 3 i Viktors 56-kortsrunda. [Viktors giv och turpekningar](http://127.0.0.1:4319/studio/granska/?prov=viktor-giv-och-pekning-kamera4-20261202).

## Startprompt för nästa agent

> Börja på aktuell `main` och läs avsnittet om kortgreppet ovan. Om Jakob har svarat om någon av de två jämförelserna, spara hans egna ord på rätt fil. Om han vill justera rörelsen, gör ändringen på grunddockan, pröva den även på Viktor och Camila och visa före och efter i chatten. Grunddockans [Schema](http://127.0.0.1:4319/studio/karta/?vy=schema&docka=grund&saknas=1) och [Rundan](http://127.0.0.1:4319/studio/karta/?vy=runda&docka=grund&rundkort=23000400) visar vägen via ankaren till en bestämd giv eller skarv.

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
| Grunddockans filmunderlag | Den uppdaterade trädkontrollen hittar minst en hel inspelning som matchar dagens grunddocka i 4 av 22 familjer. Det gäller 7 av 395 rörelsefiler. Nya inspelningar görs från kamera 4. Jämförelsen av insamlingen visar klipp 13 och dagens rörelse med tolv kort vid ruta 135. Trädet kontrollerar kamera, rörelseversion och klipplängd. Kör om kontrollen när rörelser eller prov ändras. |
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
- I den äldre kopian `casino-wt-bordsgester` finns 219 genererade rörelsefiler vars namn redan finns i `main` och en tom fil. I `casino-wt-matta-fler` finns bland annat tolv äldre kontakt- och filmprov. I `casino-wt-stad-dockan` ligger ett förslag att ta bort handkod. Dessa lokala rester är bevarade. Utgå från nuvarande byggkod om rörelser behöver göras om.
- Jakob har beställt och godkänt tre visuella granskningar i Cursor Cloud med Grok 4.7 Extra High Fast. Vid överlämningen är noll körningar bekräftade. Underlaget bredvid huvudkopian finns i `../casino-overlamning/tre-granskningar.zip`, med tre uppdrag och nio bildark av dockan. När anslutningen fungerar, kontrollera först om uppdragen redan finns och hämta deras svar. Skicka annars bildarken till varsin molnagent för giv/spelarbeslut, egna kort/vändning och insamling/släpp. Jakob tar emot resultatet i chatten.
