# Viktors personfilmer

**Sparas säkert.** Jakob 2026-12-02: "Viktors klipp som alltså är bra ska sparas säkert i projektet". De tolv originalen från Runway och de 268 klippen från kamera 4 raderas, flyttas och skrivs inte över (regel 4 i `AGENTS.md`). En ny version av ett klipp läggs bredvid det gamla.

Status verifierad 2 december 2026 mot Runways lokala liggare, leveransernas SHA-256 och MP4-filerna i Granska. `viktor` är persondockan och `viktor-berg` är personen. En inspelning av den vita dockan kan öppnas igen i Dockan. En personfilm är den hämtade filmen av den framställde Viktor.

De tolv levererade personfilmerna visar given före grunddockan v1.0. Viktors docka har nu samma rättade handbyte, spelargrepp och kortare väg till dealerns egen kortplats som grunddockan. [Jämför Viktors äldre personfilm med öppningsgiven i v1.0](http://127.0.0.1:4319/studio/granska/?prov=grunddockan-v1-0-plats4-och-dealerns-kort-20261202&fil=01-grunddockan-v1-plats4-och-eget-kort.mp4).

I provet med Viktors två egna kort såg Jakob ett armryck (nr 288). När kortet reste sig flyttade sig vänster handled först 8,6 cm och sedan 6,5 cm tillbaka. Pekfingret följer nu kortet genom handbytet. De två stegen är 2,0 och 0,8 cm. Den rättade dockinspelningen av två egna kort och vändningen från kamera 4 tar 10,53 s. Det tidigare förberedda Runway-anropet använder den äldre referensen från plats 1. [Spela första egna kortet i Karta](http://127.0.0.1:4319/studio/karta/?docka=viktor&vy=schema&rorelse=GIV-EGET&kortplats=D.C1) · [Spela båda korten och vändningen i Granska](http://127.0.0.1:4319/studio/granska/?prov=viktor-egna-kort-20261201&fil=03-viktors-egna-kort-kamera4.mp4).

| Rörelse och ankare | Personfilm som finns | Kamera | Vad som återstår |
| --- | --- | --- | --- |
| Väntan och korta slingor i A1 | Film 5 (5,04 s) och film 10 (9,04 s). Film 11 (16,83 s) återanvänder viloslingorna i ny ordning. | Livekameran för 5, plats 1 för 10–11 | Övriga kameror och viloställningarna A1S/A1V |
| Ur A1 till skon, genom handbytet till P4.C1 och P6.C1, hem via skon | Film 4 (9,04 s). Jakob pekade på armen i sista 0,4 s av referensinspelningen och gav personfilmen Inte bra. | Livekameran (plats 4) | Se även den nyare personfilmen av hela bordets öppningsgiv, beskriven nedan |
| P4.C1 från enbart ankarbilder | Runway hämtade leveransen. Granska registrerade Inte bra. Ingen lokal kopia i prov eller personkörning motsvarar kvittots SHA-256. | Livekameran | En spelbar och bedömd ersättning |
| Dealerns öppna och dolda kort, vändning i A1 | Ny referensinspelning med Viktor, 10,53 s från A1 och tillbaka i A1. En förberedd beställning för dessa två egna kort och vändningen. | Plats 1 | Personfilmen. Övriga egna kort och kameror |
| Spelarbeslut, extrakort till P4.C3, vändning, insamling och byte av vila | Sekvens 02 med 15 småklipp. Jakob bedömde hela personfilmen som Bra, tillräcklig som grund för fortsatt arbete (nr 295). | Plats 4 | Fingrets stöd under hela bunten är svårt att urskilja |
| Insatsvila, svep, redo vid skon och rätta kort | Personfilmen med den rättade insatsvilan finns i 17 klipp. Viktor ger två kort till plats 4, två till plats 6 och två till sig själv. | Plats 4 | Jakobs bedömning av filmerna |
| Marker ut och in | Två personfilmer med 14 småklipp, ett ut och ett in för var och en av de sju spelarna. | Plats 4 | Jakobs bedömning av personfilmen |

Äldre prov är `domen/prov/viktor-fran-vilan-20261130/`. Fyra videoordrar har status HÄMTAD och debiterades 136, 76, 39 respektive 136 krediter. Tre leveransoriginal finns med exakt SHA-256. Där finns även anropsfilen `original/plats1/anrop/film.json` för en sidovy av två givar. Order med det namnet saknas i liggaren. Bilder av Viktor och de sju kamerainspelningarna av hans persondocka räknas för sig.

## Hela rörelseschemat från plats 4

I Granska ligger `viktor-rorelsebibliotek-plats4-20261201`. Tre inspelningar av Viktors persondocka genom livekameran innehåller alla 22 rörelsefamiljer. Inspelningarna har 30 bilder per sekund i 1728 × 972. Varje kapitel har sina egna klippgränser i `original/rorelsemanifest.json`.

| Inspelning | Tid | Kapitel | Gränser |
| --- | ---: | ---: | --- |
| 01 · Insatser och öppningsgiv | 28,37 s | 17 | A1S till A1V, sex kort kvar på filten |
| 02 · Spelarbeslut, egna kort och insamling | 29,67 s | 15 | Samma ruta i A1V till A1, sju kort i slasken |
| 03 · Tre marker ut och tillbaka | 6,03 s | 2 | A1 till A1 över plats 4 |

De 34 kapitlen använder 31 skilda rörelsefiler. Film 01 och 02 delar en identisk ruta i skarven. Före beställningen den 2 december täckte de två bevarade Runway-personfilmerna från samma kamera sammanlagt fem av familjerna. Granskaren gav vilan i film 5 Bra. För dessa personfilmer saknas ett dokumenterat Bra från Jakob. Vilka platser en film kan återanvändas på prövas för sig.

Jakob gav **Bra** till dockinspelning 03 med marker. För 01 skrev han att tummen ser konstig ut vid ruta 11. De två sparade tagningarna finns i Git och går att öppna i Dockan. [Öppna hela tagningen till 01 och 02](http://127.0.0.1:4319/studio/dockan/?tagning=viktor-runda-plats-4) eller [öppna markertagningen till 03](http://127.0.0.1:4319/studio/dockan/?tagning=viktor-marker-plats-4). I den sammanhängande tagningen omfattar 01 ruta 0–850 och 02 ruta 850–1739, inklusive båda ändarna.

I provets `original/nyckel-plats4/` finns referenserna mot grön bakgrund i 720p. Rörelserna har samma tider och den sista rutan hålls stilla fram till 29, 30 respektive 7 sekunder. `nyckelmanifest.json` anger bildrutor, skarv och underlag för personankarna. Till sekvens 02 finns nu två nya personbilder från plats 4, A1V med sex kort och A1 med sju kort i slasken. Till 01 finns insatsvilan A1S i provets `original/komplettering-insats-01/`. Till 03 behöver A1 få rätt markerläge för båda händerna. I den äldre personbilden i A1 hamnar högerhanden för nära mitten. De fem fingertopparna på markertagningens docka ligger 84–157 bildpunkter från närmaste hud i personbilden, räknat vid 1728 × 972.

## Spelarbeslut och insamling från kamera 4

Den 2 december beställde Jakob sekvens 02. Runway drog 9 krediter för vardera av två personbilder och 564 för filmen, sammanlagt 582. I startbilden ligger två kort vardera hos spelarna på plats 4 och 6 och två hos dealern. Plats 4 får ett extrakort. I slutbilden ligger alla sju i slasken. Två bilder av Viktor styr kameran, utseendet och händerna vid skarvarna. Däremellan följer Runway en 30 sekunder lång inspelning av Viktors persondocka. [Personfilmen med kapitel i Granska](http://127.0.0.1:4319/studio/granska/?prov=viktor-beslut-och-insamling-plats4-20261202&fil=02-viktor-runway-plats4.mp4).

| Från kamera 4 | Leverans och klippgränser |
| --- | --- |
| Dockinspelningen | 890 rutor vid 30 bilder/s, 15 kapitel, 14 olika rörelsefiler och 11 familjer. Bytet från spelarvila till grundvila används två gånger, med sex respektive sju kort på bordet. Kroppens skarvar möts vid 0 mm. Insamlingens rörelsemärke är `19b6fcaad79966`. |
| Personfilmen | Originalet har 721 rutor vid 24 bilder/s. Runway flyttar tidpunkterna. Bunten syns över lådan vid ungefär 19,5 s i personfilmen och 21,5 s i dockinspelningen. Pekfingrets stöd under hela bunten är oklart i personfilmen. |
| Femton småklipp | Klippgränserna uppskattades ur kroppens rörelse i personfilmen och jämfördes i bild med dockans. De två sista vilorna liknar varandra. Den exakta klippunkten mellan dem är osäker. Jakob gav den sammanhängande personfilmen Bra som grund för fortsatt arbete (nr 295). |
| Två klipp av den godkända dockinspelningen med marker | Utbetalningen och returen delar exakt samma avkodade bild. Båda börjar i kroppens vila. Utbetalningen börjar med tre marker hos Viktor, returen med de tre markerna ute på plats 4. [Spela klippen i Granska](http://127.0.0.1:4319/studio/granska/?prov=viktor-marker-spelklipp-plats4-20261202). |

Provet `viktor-beslut-och-insamling-plats4-20261202` innehåller båda filmerna. I `original/personklipp/` ligger 15 MP4-filer och `klipp.json` med startankare, slutankare, kortläge och bildrutor vid 24 bilder/s. `original/dockklipp/` har motsvarande klipp vid 30 bilder/s. Granskningen gäller sekvensen från kamera 4 med spelare på plats 4 och 6. Vid en skarv visas den gemensamma bildrutan en gång. Övriga kortuppställningar behöver sin egen kontroll av handen, bunten och bordet.

## Sju spelare från kamera 4

| Prov | Leverans | Klippgränser |
| --- | --- | --- |
| [Två kort till var och en](http://127.0.0.1:4319/studio/granska/?prov=viktor-sju-spelare-tva-kort-plats4-20261202) | Tre Runway-personfilmer, 18, 29 och 18 s, för sammanlagt 1 224 krediter. Alla sju spelare och Viktor får två kort. Sedan följer besluten, vändningen, insamlingen och slasksläppet. | 53 personklipp, fördelade 17, 24 och 12. De använder 44 rörelsefiler i dockans manus. Varje film har sina egna kapitel vid 24 bilder/s. |
| [Sju kort till var och en](http://127.0.0.1:4319/studio/granska/?prov=viktor-hela-bordet-plats4-20261202&fil=10-viktor-hela-rundan-56-kort.mp4) | Personfilmen tar 3 min 19 s. Viktor ger alla sju spelare och sig själv varsitt par och sedan fem extrakort var. Från 2:57 tar han upp korten. Bunten landar i slasken vid 3:16. | 162 separata personklipp från 116 olika rörelsefiler i dockmanuset. Alla 161 inre skarvar delar samma avkodade bildruta. |
| [Två kort på plats 4, fem på plats 5](http://127.0.0.1:4319/studio/granska/?prov=viktor-plats4-tva-plats5-fem-20261202) | Dockinspelning av den lugnare insamlingen. Den slutar med sju kort i slasken. | Ruta 37 delar upptagen. Ruta 85 delar upptag och slaskklipp. Släppet sker i ruta 125. |

I varje prov ligger de små filmerna och `klipp.json` under `original/`. För ett klipp anger registret start, slut och vilka kort som är på filten, i handen och i slasken. Två upptag kan följa på varandra när ställningen, platsen och den medförda bunten stämmer. Valörerna kan senare ritas av spelet. Handens räckvidd, kortens lägen och buntens tjocklek styr inspelningen.

Av de 52 skarvarna mellan de 53 personklippen delar 50 exakt samma avkodade bild. Vid de två bytena mellan Runway-originalen är kortläget detsamma, men ljus och handkontur skiljer sig lite. Det genomsnittliga pixelavståndet är 1,98 respektive 2,43 av 255. Ett godkännande av hela sekvens 02 gäller den filmen. Jakob gav den sammanhängande rundan Bra i chatten (nr 299) och betonade att rörelserna ska vara generiska på grunddockan.

I 16-kortsprovet finns hela personfilmen `05-viktor-hela-rundan-tom-slask.mp4`, 65 sekunder med 53 kapitel. Slasken börjar tom och släppet syns vid ungefär 62 sekunder. De sista 561 bildrutorna är identiska med den första helfilmen. De 53 småklippen i `original/personklipp-tom-slask.zip` delar exakt samma avkodade gränsbild vid samtliga 52 skarvar.

Insatssekvensen och den tidigare beslutssekvensen kan spelas i följd i en 59 sekunder lång personfilm med 32 kapitel. Efter 29 sekunder möts de i spelarvilan med samma sex kort och tom slask. I det köpta materialet dök en bunt upp i slasken före insamlingen. Spelkopiorna håller slasken tom tills bunten landar. I öppningsgivens klipp 08 börjar Viktor redan dra sitt kort innan högerhanden lämnat plats 6. Registret kopplar därför 08 och 09 till varandra. Den lilla korträttningen är svår att urskilja. [Spela hela rundan med plats 4 och 6](http://127.0.0.1:4319/studio/granska/?prov=viktor-rorelsebibliotek-plats4-20261201&fil=06-viktor-hela-kortrundan-plats4-och6.mp4).

16- och 56-kortsrundorna delar sina första 35 kapitel. De omfattar 37,4 sekunder av dockinspelningen och slutar i A1V efter pekningen på plats 1. De första 903 personrutorna kommer från 16-kortsfilmen med tom slask. Åtta nya filmer tar vid. Helfilmen har 4 766 rutor jämförda med källorna. Kortet böjer sig synligt vid handbytet i del 2 runt 7,2 sekunder. Bunten kan följas över lådans kant fram till släppet. Kamera 4 skymmer delvis pekfingret under bunten. [Se lyftet och släppet i närbild](http://127.0.0.1:4319/studio/granska/?prov=viktor-hela-bordet-plats4-20261202&fil=11-viktor-narbild-slaskslapp-56-kort.mp4).

I markerfilmerna betalar Viktor ut en röd stapel till varje plats och tar tillbaka den till brickan. Vid 18–24 sekunder syns båda rörelserna vid plats 4. Dockans stapel innehåller tre marker och lyfts 5,5 cm. Enskilda marker och lyfthöjden är svåra att urskilja i personfilmen. Tolv av tretton skarvar är bildidentiska. Vid bytet av originalfilm mellan plats 4 och 5 är den genomsnittliga bildskillnaden 2,05 av 255. Provet har en 42 sekunder lång helfilm med 14 kapitel och ett arkiv med de 14 separata klippen. [Spela markerfilmen i Granska](http://127.0.0.1:4319/studio/granska/?prov=viktor-lyfta-marker-sju-platser-kamera4-20261202&fil=04-viktor-alla-lyfta-marker.mp4).

Runway levererade alla tolv filmer i beställningen för 4 594 krediter. Varje original har kontrollerats mot sitt kvitto. Pekfingervarianten ger sju småklipp, ett för varje spelare. Handen återgår till vila mellan pekningarna. Vid plats 4 skymmer fingrarna varandra. Vridningen syns tydligare vid plats 6 och 7. [Spela pekningarna](http://127.0.0.1:4319/studio/granska/?prov=viktor-pekar-med-pekfingret-kamera4-20261202&fil=02-viktor-pekar-med-pekfingret.mp4).

De sex serierna omfattar 268 klippförekomster. Insatssekvensen har 17, beslutssekvensen 15, 16-kortsrundan 53, 56-kortsrundan 162, markerfilmen 14 och pekfingervarianten 7. De använder 147 olika rörelsefiler över alla 22 familjer. Grunddockan har motsvarande källa, rörelsefamilj, plats och ankare för samtliga 147. Siffran 149 i den äldre inventeringen omfattade också två markerrörelser med skjuten stapel. Andra handfördelningar och split kräver egna kontroller.

[Hämta de sex serierna för speluppspelning](../domen/prov/viktor-rorelsebibliotek-plats4-20261201/original/viktor-spelklipp-kamera4.zip). Vid ett klippbyte behöver föregående slutläge och nästa startläge stämma för kroppen, korten, markerna och kameran. När registret anger `kraverNastaKlipp` eller `kraverForegaendeKlipp` följer spelaren det angivna grannklippet. Där har filmerna en delad bild men handen eller korten avviker från dockans planerade ankare. I 56-kortsrundan gäller det 21 av 161 skarvar. Till exempel kommer ett extrakort tidigt på plats 6. Genom de berörda skarvarna spelas den tagningen i ordning. Vid en bildidentisk skarv visas den gemensamma rutan en gång.

### Given till plats 1–3 och turpekningarna i kamera 4

- På plats 1 kommer alla sju kort i ordning. Andra kortet ligger 4,6 cm längre in mot dealern. Tredje och fjärde går i sidled, femte går 4,6 cm tillbaka mot spelarsidan och det sjunde täcker 78 % av det sjätte. Efter varje giv ligger kortets färgprick inom två bildpunkter från samma prick i dockinspelningen vid 1280 × 720. Kort 1–3 följer mätningar. För kort 4–7 väljer bordets regel väg runt skons genomskinliga front, armens väg till skon och kort som redan ligger där.
- I öppningsfilmen syns kortets röda rygg under knogarna, särskilt på plats 2 omkring 3,8–4,0 sekunder. I tre motsvarande rutor i dockinspelningen (62, 115 och 158 vid 30 bilder/s) mättes minsta avstånd från båda händernas hud till kortet. På grunddockan blev det cirka 2,5, 1,8 och 2,7 mm för plats 1–3. På Viktors docka blev det 2,6, 1,6 och 2,9 mm. Avståndet gäller den böjda kortytan och provpunkter på den visade huden. Det finns alltså en glipa redan i underlaget. I personfilmen skymmer handen dessutom kortets undersida.
- Vid turbyte väljer båda rundorna rätt plats i schemat. I personfilmerna med öppen hand liknar gesten för plats 1 och 2 varandra. Vid plats 3 i 56-kortsrundan (1:13) stannar högerhanden vid dealerkorten. I 16-kortsrundan (0:39) syns en gest. Den separata pekfingerfilmen visar sju olika riktningar. På grunddockan och Viktors persondocka pekar fingret närmast avsedd insatsring vid alla sju turerna. Riktningen till grannplatserna är svårare att skilja åt i personfilmen.

[Se landningarna, närbilden av given och de sju turerna i Granska](http://127.0.0.1:4319/studio/granska/?prov=viktor-giv-och-pekning-kamera4-20261202).

## Förberedd personfilm från plats 1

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
| Olika par av rörelsefiler som möts | 73 |
| Alla skarvar när de 216 rundorna spelas igenom | 8 208, största avvikelsen 0 mm |
| Olika insamlingsbanor från samma rörelsefil KORT-IN | 216 |
| Filmstycken om varje runda filmas separat från en kamera | 549 (99 rundor med två, 117 med tre) |

De 14 familjerna omfattar vägen till skon, till vilan och bytet av vila, första och andra spelarkortet, egna kort, sko till handbyte, giv från handbytet, hem till skon, hem till handbytet, hem till vilan, vändning, pekning och insamling. Insatssvep, rättning av kort, marker och vänteslingor täcks av andra moment än dessa rundprov.

Filvarianterna uppstår när given kan fortsätta hela vägen eller klippas vid det lagda kortet för nästa rörelse. Katalogfamiljer kan dela en fil. En hel giv innehåller även handens väg hem. Handbanorna mättes från båda händernas punkt vid långfingrets knoge i bordsplanet, avrundat till millimeter, i varje ruta vid 30 bilder/s. Kortens fördelning ändrar vägen och antalet kort ändrar greppet om bunten.

`ny_dealer.py --runda` delar i vila vid högst 30 sekunder per filmstycke. Förra delens sista ruta och nästa dels första visar samma kroppsposition och kortläge. Kartan ger en gemensam tom första ställning, 90 olika lägen i filmstyckenas inre skarvar och 26 sista när även de undre kortens riktning och ordning räknas. Slutbuntens översta kort och tjocklek ger 16 lägen, från 6 till 21 kort. Antalet medräknar kortets sida och vridning. Valörer, ljus och kameror ingår inte. Om varje runda filmas separat från alla sju kameror ger denna delning 3 997 stycken före återbruk. Före helrundan från kamera 4 fanns fem videoleveranser för Viktor, inklusive sekvens 02. Helrundan har därefter gett tre ytterligare videoleveranser. Det minsta antal nya, godtagbara personfilmer som kan bära dessa rundor är fortfarande okänt.

### Hur en 2D-film kan återanvändas

1. Filma samma kroppsankare i samma kamera vid varje delning. Spara Viktor i vila utan spelkort, använd samma personbild på båda sidor och lägg till det bordsläge som gällde i just rundan. Det fungerar redan i de tre personbilderna till niokortsprovet på plats 1.
2. Frilägg den rörliga personen och skuggan från den gröna filmen. Rita bordet, skon, lådan och de liggande korten separat. Bevara ordningen mellan staplade kort och den rätta framsidan eller ryggen. Vid handen behövs en mask per ruta så att tummen täcker kortets ovansida och fingret som bär kortet syns under kanten. Kort och fingrar måste försvinna bakom skons eller lådans främre vägg när de passerar den.
3. Använd separata klipp per kamera där hela handrörelsen och greppet stämmer. Filma rörliga buntgrepp för rätt uppställning eller dela upp insamlingen vid verifierade kontaktlägen som kan fogas ihop med den bunt som redan finns i handen. Prova först i en kamera och kontrollera fingrar, kortkant, skugga och sista ruta innan en annan vinkel framställs.

`filmen/efterarbete/lagg-pa-bord.ts` kan frilägga dealern mot en fast bordsbild, följa ett spårkort, ersätta dess valör och ta hänsyn till fingrar, skugga och sko i livekameran. Den skriver en färdig H.264-film. `scenen/film.ts` tar emot video med genomskinlighet och projicerar den på två ytor i 3D-scenen. En frilagd leverans med alfakanal, separata djupmasker för rörliga fingrar och buntar samt prov på samtliga sju kameror återstår. En stillbild kan bära korten i en viloskarv medan själva utdelningen, vändningen och insamlingen kräver den rörliga handen.
