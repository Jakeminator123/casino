# Överlämning · Grunddockans rörelseträd

## Startprompt för nästa agent

> Börja på aktuell `main`. Öppna grunddockans [Schema](http://127.0.0.1:4319/studio/karta/?vy=schema&docka=grund&saknas=1) och [Rundan](http://127.0.0.1:4319/studio/karta/?vy=runda&docka=grund&rundkort=23000400). Jag vill kunna följa varje spelbar väg genom en blackjackrunda, välja ett stadium och en rörelse, se start-, mellan- och slutankare och spela exakt den delen i Dockan. Visa vilka varianter som har en motsvarande inspelning av dagens grunddocka och vilka som behöver filmas eller rättas. Jag vill kunna stanna vid en ruta och bedöma greppet, kortet, handleden och armbågen direkt i chatten. Utgå från den befintliga Kartan och jämför med trädet bredvid projektet. Lägg till det som saknas för att jag ska kunna göra kontrollen där.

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
| Grunddockans filmunderlag | Nya inspelningar görs från kamera 4. Den lokala jämförelsen av insamlingen visar klipp 13 och dagens rörelse från samma kamera, med tolv kort i ruta 135. Trädet kontrollerar kamera, rörelseversion och klipplängd. Det anger äldre filmer och andra kameror vid sina varianter. Kör om kontrollen när rörelser eller prov ändras. |
| Rundans vägar | En vanlig runda med spelarbeslut, alla spelare spricker och dealerblackjack direkt. En hand per aktiv plats. Split saknar egna ankare och kortlägen. Extrakortet för dubbling går att spela. Fysiska marker finns som separata rörelser. |
| Viktor från kamera 4 | Tre dockinspelningar täcker 22/22 familjer i 34 kapitel. Före den 2 december omfattade de bevarade personfilmerna från kameran fem familjer. Runway har också levererat sekvens 02 efter dockinspelningen med det nya greppet. Dess 15 småklipp omfattar elva familjer. Jakob gav personfilmen Bra som grund. Den nyare helrundan från kamera 4 har tre levererade personfilmer och 53 småklipp. Det sammanhängande provet tar 65 sekunder. Sekvens 02 och helrundan täcker tillsammans 16 av de 22 rörelsefamiljerna i personfilm. För de 14 lyfta markerrörelserna finns två förberedda filmbeställningar. [Öppna provet](http://127.0.0.1:4319/studio/granska/?prov=viktor-beslut-och-insamling-plats4-20261202) · [Viktors underlag](../filmen/VIKTOR.md). |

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
