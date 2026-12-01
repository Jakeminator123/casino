# Viktors personfilmer

Status verifierad 1 december 2026 mot Runways lokala liggare, leveransernas SHA-256 och MP4-filerna i Granska. `viktor` är persondockan och `viktor-berg` är personen. En inspelning av den vita dockan kan öppnas igen i Dockan. En personfilm är den hämtade filmen av den framställde Viktor.

| Rörelse och ankare | Personfilm som finns | Kamera | Vad som återstår |
| --- | --- | --- | --- |
| Väntan och korta slingor i A1 | Film 5 (5,04 s) och film 10 (9,04 s). Film 11 (16,83 s) återanvänder viloslingorna i ny ordning. | Livekameran för 5, plats 1 för 10–11 | Övriga kameror och viloställningarna A1S/A1V |
| Ur A1 till skon, genom handbytet till P4.C1 och P6.C1, hem via skon | Film 4 (9,04 s). Jakob pekade på armen i sista 0,4 s av referensinspelningen och gav personfilmen Inte bra. | Livekameran (plats 4) | Övriga platser, kort 2–7, skarv direkt till nästa handbyte och direkt hem till A1 |
| P4.C1 från enbart ankarbilder | Runway hämtade leveransen. Granska registrerade Inte bra. Ingen lokal kopia i prov eller personkörning motsvarar kvittots SHA-256. | Livekameran | En spelbar och bedömd ersättning |
| Dealerns öppna och dolda kort, vändning i A1 | Ny referensinspelning med Viktor, 10,53 s från A1 och tillbaka i A1. En förberedd beställning för dessa två egna kort och vändningen. | Plats 1 | Personfilmen. Övriga egna kort och kameror |
| Insatsvila, svep, redo vid skon, spelarbeslut, rätta kort, marker ut/in, insamling och byte av vila | Saknar belagd Viktor-personfilm. | Alla sju | Film av respektive förlopp och bedömning |

Äldre prov är `domen/prov/viktor-fran-vilan-20261130/`. Fyra videoordrar har status HÄMTAD och debiterades 136, 76, 39 respektive 136 krediter. Tre leveransoriginal finns med exakt SHA-256. Där finns även anropsfilen `original/plats1/anrop/film.json` för en sidovy av två givar. Order med det namnet saknas i liggaren. Bilder av Viktor och de sju kamerainspelningarna av hans persondocka räknas för sig.

## Hela rörelseschemat från plats 4

I Granska ligger `viktor-rorelsebibliotek-plats4-20261201`. Tre inspelningar av Viktors persondocka genom livekameran innehåller alla 22 rörelsefamiljer. Inspelningarna har 30 bilder per sekund i 1728 × 972. Varje kapitel har sina egna klippgränser i `original/rorelsemanifest.json`.

| Inspelning | Tid | Kapitel | Gränser |
| --- | ---: | ---: | --- |
| 01 · Insatser och öppningsgiv | 28,37 s | 17 | A1S till A1V, sex kort kvar på filten |
| 02 · Spelarbeslut, egna kort och insamling | 29,67 s | 15 | Samma ruta i A1V till A1, sju kort i slasken |
| 03 · Tre marker ut och tillbaka | 6,03 s | 2 | A1 till A1 över plats 4 |

De 34 kapitlen använder 31 skilda rörelsefiler. Film 01 och 02 delar en identisk ruta i skarven. Två bevarade Runway-personfilmer från samma kamera täcker sammanlagt fem av familjerna. Granskaren gav vilan i film 5 Bra. För dessa personfilmer saknas ett dokumenterat Bra från Jakob. Vilka platser en film kan återanvändas på prövas för sig.

Jakob gav **Bra** till dockinspelning 03 med marker. För 01 skrev han att tummen ser konstig ut vid ruta 11. De två sparade tagningarna finns i Git och går att öppna i Dockan. [Öppna hela tagningen till 01 och 02](http://127.0.0.1:4319/studio/dockan/?tagning=viktor-runda-plats-4) eller [öppna markertagningen till 03](http://127.0.0.1:4319/studio/dockan/?tagning=viktor-marker-plats-4). I den sammanhängande tagningen omfattar 01 ruta 0–850 och 02 ruta 850–1739, inklusive båda ändarna.

I provets `original/nyckel-plats4/` finns referenserna mot grön bakgrund i 720p. Rörelserna har samma tider och den sista rutan hålls stilla fram till 29, 30 respektive 7 sekunder. `nyckelmanifest.json` anger bildrutor, skarv och underlag för personankarna. För en beställning behövs Viktor i insatsvilan A1S, spelarvilan A1V och vilan A1 från den här kameran, med rätt kort eller marker vid varje gräns. I den äldre personbilden i A1 hamnar högerhanden för nära mitten. De fem fingertopparna på markertagningens docka ligger 84–157 bildpunkter från närmaste hud i personbilden, räknat vid 1728 × 972.

## Nästa personfilm

`domen/prov/viktor-egna-kort-20261201/` innehåller den spelbara Viktor-tagningen, originalinställningarna, tiderna, två personankare från samma kamera och anropsfilen. Första och sista bilden visar samma Viktor i vila. Sista bilden har de två öppna korten från tagningens slut. Kling 4 i 720p får 11 sekunder referens och gör 11 sekunder film. Taket är 207 krediter. I referensen hålls den sista bildrutan 14 extra rutor i normal fart.

```text
node filmen/runway-api.ts preview domen/prov/viktor-egna-kort-20261201/original/anrop.json
```

Större rundor förbereds med `ny_dealer.py --runda`. Varje delbeställning anger sitt kortläge och båda personankarna från samma kamera. Se [personens filmväg](../personen/README.md).

## Vad de 216 rundproven täcker

De 216 fallen spelar vanlig runda med två spelare på plats 1 och 5. Dealern och de två spelarna får var och en 2–7 kort, alltså 6 × 6 × 6 olika uppställningar. I första fallet, `22000200`, kontrolleras **206 bildrutor under insamlingen** av sex kort. Prov 217 är det separata fullsatta bordet med 56 kort. Kör hela mätningen lokalt med `node studion/verktyg/prova-rundkort.ts viktor`.

| Vad som räknas för de 216 fallen | Resultat |
| --- | ---: |
| Unika Viktor-filer i editorns faktiska spelföljder | 54 |
| Rörelsefamiljer i katalogen som dessa filer tillhör | 14 |
| Olika filvarianter när det spelade start- och slutankaret räknas med | 56 |
| Kroppsankare som används som klippgränser, med källans handbyte åtskilt | 21 |
| Olika vägar mellan två sådana ankare | 49 |
| Olika par av rörelsefiler som möts | 74 |
| Alla skarvar när de 216 rundorna spelas igenom | 8 424, största avvikelsen 0 mm |
| Olika insamlingsbanor från samma rörelsefil KORT-IN | 216 |
| Filmstycken om varje runda filmas separat från en kamera | 571 (77 rundor med två, 139 med tre) |

De 14 familjerna omfattar vägen till skon, till vilan och bytet av vila, första och andra spelarkortet, egna kort, sko till handbyte, giv från handbytet, hem till skon, hem till handbytet, hem till vilan, vändning, pekning och insamling. Insatssvep, rättning av kort, marker och vänteslingor täcks av andra moment än dessa rundprov.

Filvarianterna uppstår när given kan fortsätta hela vägen eller klippas vid det lagda kortet för nästa rörelse. Katalogfamiljer kan dela en fil. En hel giv innehåller även handens väg hem. Handbanorna mättes från båda händernas punkt vid långfingrets knoge i bordsplanet, avrundat till millimeter, i varje ruta vid 30 bilder/s. Kortens fördelning ändrar vägen och antalet kort ändrar greppet om bunten.

`ny_dealer.py --runda` delar i vila vid högst 30 sekunder per filmstycke. Förra delens sista ruta och nästa dels första visar samma kroppsposition och kortläge. Kartan ger en gemensam tom första ställning, 90 olika lägen i filmstyckenas inre skarvar och 26 sista när även de undre kortens riktning och ordning räknas. Slutbuntens översta kort och tjocklek ger 16 lägen, från 6 till 21 kort. Antalet medräknar kortets sida och vridning. Valörer, ljus och kameror ingår inte. Om varje runda filmas separat från alla sju kameror ger denna delning 3 997 stycken före återbruk. Det finns fyra historiska leveranskvitton för Viktor i tabellen ovan. Det minsta antal nya, godtagbara personfilmer som kan bära dessa rundor är fortfarande okänt.

### Hur en 2D-film kan återanvändas

1. Filma samma kroppsankare i samma kamera vid varje delning. Spara Viktor i vila utan spelkort, använd samma personbild på båda sidor och lägg till det bordsläge som gällde i just rundan. Det fungerar redan i de tre personbilderna till niokortsprovet på plats 1.
2. Frilägg den rörliga personen och skuggan från den gröna filmen. Rita bordet, skon, lådan och de liggande korten separat. Bevara ordningen mellan staplade kort och den rätta framsidan eller ryggen. Vid handen behövs en mask per ruta så att tummen täcker kortets ovansida och fingret som bär kortet syns under kanten. Kort och fingrar måste försvinna bakom skons eller lådans främre vägg när de passerar den.
3. Använd separata klipp per kamera där hela handrörelsen och greppet stämmer. Filma rörliga buntgrepp för rätt uppställning eller dela upp insamlingen vid verifierade kontaktlägen som kan fogas ihop med den bunt som redan finns i handen. Prova först i en kamera och kontrollera fingrar, kortkant, skugga och sista ruta innan en annan vinkel framställs.

`filmen/efterarbete/lagg-pa-bord.ts` kan frilägga dealern mot en fast bordsbild, följa ett spårkort, ersätta dess valör och ta hänsyn till fingrar, skugga och sko i livekameran. Den skriver en färdig H.264-film. `scenen/film.ts` tar emot video med genomskinlighet och projicerar den på två ytor i 3D-scenen. En frilagd leverans med alfakanal, separata djupmasker för rörliga fingrar och buntar samt prov på samtliga sju kameror återstår. En stillbild kan bära korten i en viloskarv medan själva utdelningen, vändningen och insamlingen kräver den rörliga handen.
