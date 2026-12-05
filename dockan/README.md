# dockan

Grunddockan och allt hon gör: kroppen i kod, rörelserna lyfta ur filmen av livebordet, rörelseschemat, editorn där hon
(eller en persondocka) spelar och filmas, och verktygen för agenter. Mappen lånar och kopierar inte: måtten kommer ur
`../standarden/` och lyften ur `../live-bj/data/lyft/`. Modellerna byggs i Blender av `bygge/` och ligger i
`bygge/modeller/` (i Git; `bygge/README.md`). Editorn spelar
rörelserna som de är och ändrar dem aldrig; de görs och rättas i `verktyg/lyft-till-docka.ts` (skillen `granska-rorelse`).
Det han ställer in ovanpå en rörelse i editorn sparar han som en tagning (`tagningar/`).
I studions Karta väljer du Grund, Camila eller Viktor och öppnar en av de 22 rörelsetyperna i Dockan.
Där kan du spela den och spela in den genom de sju spelarkamerorna. Varianterna av en rörelse har varsin fil.
I Karta → Källsegment finns också Danilos och Frasses 1 598 tidsmärkta segment. Där kan du välja källa, hand och rörelse och se båda händerna på grunddockan i filmens tempo. Hand- och huvudsegment kan överlappa i tiden. Kort har ett eget spår i de färdiga bordsmomenten.
Samma källsegment kan spelas in med `node dockan/verktyg/titta.ts --docka grund --kallsegment A-H-66 --kamera plats4 --spela-in hela`.
I kortvändningen och insamlingen öppnar **Spela Danilos uppmätta händer** hela det kontrollerade filmfönstret. I samma ruta under **Dockorna** öppnar du rörelsen med kort och ankarpassning.
De nya vilorna, dealerns kort, kortvändningen, kortjusteringen, pekningen, markerna och insamlingen står i
`samling-<docka>.json` under `moment`, med filnamn, rörelsetyp, start, slut och eventuell källa eller kortplats.
`node dockan/verktyg/lyft-till-docka.ts --alla` bygger samma repertoar på varje kropp. Med `--alla --moment` bygger du bara bordsmomenten ur de befintliga givarna och ankarena. Kör hela bygget när personens mått eller spelargivarna har ändrats.
Kör `node dockan/verktyg/lyft/fler.ts --svep grund camila linh viktor` för att bygga om insatssvepet på de tre dockorna ur Danilos handledsbana och deras ankare. Handen i svepet är vår egen, lugn med handflatan ned (Jakob 2026-12-02: grunddockan behöver inte följa källan helt där).
Med `--alla --handmoment` kan du göra om kortvändningen och insamlingen från deras mätningar. Resultatet blir samma filer som i hela bygget.

Hur Jakob vill att det ska se ut står i `../domen/DOMAR.md`.

## Mappar

```
dockan/
  rorelsekatalog.json  rörelseschemat: ankarena, stadierna och rörelserna, med vilka som finns och vilka som saknas
                       (studions Karta)
  STARTA editorn.cmd   Jakobs dubbelklick: startar editorn och öppnar den
  editor/              editorn i webbläsaren: en docka vid livebordet genom dess kamera, tidslinjen, kamerorna
                       (också från de sju platserna, ../standarden/kameror.ts), uttrycken i ansiktet och inspelningen
    server.ts          editorns server (bara den här datorn, port 4320): sidan, dess moduler, rörelserna och modellerna,
                       var och en mot en lista eller ett mönster; three.js ur paketen i repots rot
    inspelning.ts      inspelningarna: film av bilderna (FFmpeg), en i taget per namn, i inspelningar/, och bredvid varje
                       film tagningen som den var när filmen gjordes (<filmen>.tagning.json)
    tagning.ts         en tagnings form, namnens regler, adressen som öppnar den och filmens namn; ren kod
    tagningar.ts       tagningarna i servern: spara, öppna, lista och ta bort (det sista genom ../lagret/radera.ts)
    dockval.ts         vilken docka, plats, kort, sekvens och källa för given sidan visar ur adressen; ren kod
    schemat.ts         rörelseschemats rörelser för en docka, som finns eller saknas, och vilken ett klick spelar; ren kod
    ordnare.ts         ordnaren: en rundas händelser blir listan av rörelser att spela, från vilan och hem till vilan, med
                       varför varje steg valdes och vad som saknas; ren kod
    rorelse.ts         en rörelse som den är (`ensam`) eller flera från ankare till ankare (`sekvens`), takt, uttryck
    scen.ts, rum.ts    scenen och rummet: livebordet ur Blender, stolen och ljuset
    armar.ts           underarmarnas luft över bordets kant, mätt på dockan som visas (ändrar ingenting), och kroppens mått
    kroppens-granser.ts  spärren som håller en ställning inom vad en kropp kan
  kropp/               dockans kropp i kod: doll.ts (grunddockans och persondockornas mått), persondockor.ts (skrivs av
                       ../personen/ny_dealer.py), figure-model.ts (modellen i scenen), body.ts, hand-pose.ts,
                       hand-rule.ts, handstallningar.ts (handbytets och vilans handställningar, satta för hand), lyft.ts (armens
                       räckvidd, bordet under armen och armbågens jämna väg), svans.ts (svansarna efter ett kort
                       och mönstret som väljer mellan dem), fingertopp.ts, sitter.ts
  bygge/               bygget i Blender av dockorna, livebordet och stolen, och måttfilen det läser (bygge/README.md);
                       modellerna i bygge/modeller/ går inte in i Git
  rorelser/            rörelsefilerna (lyft-*, ankare-*, samling-*): tal per ruta, skrivna bara av
                       verktyg/lyft-till-docka.ts och dolda för sökningen (.ignore); läs dem med sökväg
  verktyg/             för agenter, utan fönster (skillen granska-rorelse)
    lyft-till-docka.ts gör rörelserna ur lyften: grunddockans samling och varje persondockas
    lyft/              dess delar: typerna och småsakerna, jämningen, handen och kortet ur lyftet, armen mot bordet
                       och bålen, lyftet läst, och händerna i en väntan och slingorna genom vilan (vad som bor var
                       står överst i lyft-till-docka.ts)
    lyft-kolla.ts      kontrollen av rörelserna, ruta för ruta, och skarvarna mellan dem
    stallning.ts       en handställning i tal: lederna, topparna och hur långt varje fingertopp är från kortet
    docka-matt.ts      mäter en dockas modell (modell.ts läser GLB-filen utan three.js)
    titta.ts           stillbilder ur valda kameror vid valda tider, eller en inspelning, i headless Chrome under det
                       delade låset
    kropp-kolla.ts     var kroppen hoppar: modellens leder mot rörelsens punkter (`--plats <n>` eller `--alla`)
    kropp-prov.ts      kroppsprovet: håller rörelserna för en annan kropp? Hela samlingen på påhittade kroppar i
                       ytterkanterna av en vuxens mått, eller en docka som finns (`--docka <namn>`), i vanliga ord
  tester/              testerna för kroppen, rörelserna och editorn; editor-adresser.test.ts håller varje adress sidan
                       laddar mot servern
  tagningar/           hans tagningar, en liten text var (<namn>.json), skrivna bara av editorns server; mappen finns
                       när den första är sparad
  inspelningar/        editorns inspelningar, var och en med sin tagning bredvid; går inte in i Git
```

Filmens efterarbete (`lagg-pa-bord.ts`, `i-dockans-takt.ts`) ligger i `../filmen/efterarbete/`.

## Köra

Kommandona körs från repots rot.

- Editorn: `node dockan/editor/server.ts --oppna` (Jakob: `STARTA editorn.cmd`), sidan
  `http://127.0.0.1:4320/dockan/editor/?docka=grund&plats=4`. Studions sida Dockan visar den. Servern säger på `/vem`
  vilken kopia av repot den hör till (dess rot) och sin process, och studion och `titta.ts` använder bara en editor ur
  sin egen kopia: står en annan arbetskopias editor på 4320 startar studion sin egen på en ledig port och visar den där,
  och en andra `server.ts` på en port där en annan kopias editor svarar slutar med ett fel (`--port <tal>` väljer en
  annan). En editor som har dött eller slutat svara startar studion om nästa gång sidan Dockan öppnas.
- Rörelserna görs om ur lyftet med `node dockan/verktyg/lyft-till-docka.ts --alla` och prövas med
  `node dockan/verktyg/lyft-kolla.ts`. Filernas namn står under Rörelserna nedan; varifrån varje plats är gjord står
  i `rorelsekatalog.json` (`kallor`).
- En sekvens spelas med `?sekvens=till-skon,p4,p6,hem` eller `titta.ts --sekvens till-skon,p4,p6,hem` (namnen
  efter `lyft-grund-`; ett tredje kort till plats 4: `till-bytet-danilo,bytet-p4c3-danilo`): vägen till skon och hem sätts in där den saknas, och två halvor av en giv från olika källor
  vägras. `?sekvens=1` är kort 1 till alla sju platser. Ett kort namn (`p4`, `p4c2`) är standardgiven, Danilos;
  Frasses variant väljs med knapparna Givens källa på sidan, `?kalla=frasse` eller `titta.ts --kalla frasse`, och ett
  namn som säger sin källa (`p4-frasse`) står som det är. En giv som samlingen går förbi (`kortplatser`, där förvalet
  inte är standardgiven: Danilos till plats 7, riktad om från hans giv till plats 6, vänder kortet genom kortet som
  ligger på plats 6) spelas inte i en sekvens, hela sekvensen eller en runda där ett kort redan ligger i dess väg (på
  plats 6), vilken källa som än är vald: förvalet spelas, och panelen säger varför (`dockval.ts` `forbigangen`). Ensam,
  och där inget kort ligger på plats 6 (`till-skon,p7,hem`), spelas den valda källans, som
  `../personen/ny_dealer.py --fran-vilan` räknar med. Med plats 6 före plats 7 och `--kalla danilo` räknar `ny_dealer.py`
  ännu med Danilos giv och stannar i steg 5 på filmens rutor.
- Knappen Öppningsgiv spelar två kort till varje spelare och till dealern. Samma öppning kan spelas med
  `?runda=vila,4,6,d,4,6,d,vila` eller `titta.ts --runda vila,4,6,d,4,6,d,vila`: mottagarna i den ordning korten ges (1–7, `d` för dealern) och orden `paus` och `vila`. Ordnaren
  (`editor/ordnare.ts`) gör händelserna till en sekvens från vilan och hem till vilan: vägen efter varje kort väljs av
  mönstret i `kropp/svans.ts` efter vad som följer, och en giv följd av sin svans lämnas i rutan där svansen tar vid
  (där handen står stillast vid kortet). Efter rundans sista kort och före en vila går handen direkt hem till vilan; en
  paus efter rundans sista kort (`4,paus`) är en paus i spelet, och där går handen hem till skon och sedan hem.
  Varför varje steg valdes står vid delen i panelen och i `window.editor.state().runda`, tillsammans med eventuella saknade filer. `?fro=<heltal>` (`titta.ts --rundans-fro`) är fröet,
  som bara säger var i slingornas varv rundan börjar; utan det börjar den med den första, och ingenting slumpas. I varje
  vila spelas en kort slinga, nästa i samlingens ordning. En tagning sparar rundans rörelser vid namn.
- Korten som ett lager: `&kortlager=1` i adressen eller `titta.ts --adress kortlager=1`. Ett kort hör till filmen från
  att det delas ut till och med nästa ankare, och ritas inte därefter (Jakob 2026-12-02; regeln för varje rörelse står
  i `rorelsekatalog.json`, begreppet korten och fältet `filmens_kort`). Given ritar sitt kort, vägen från kortet
  (TILLBAKA A3PnCm>…) har kortet kvar på sin plats till sitt slut, och en giv, en väg eller en väntan som börjar i ett
  annat ankare börjar på tom filt, så att klippet passar i vilken runda som helst; spelet ritar de liggande korten som
  ett lager. Kortet i skon ritas som förut, och dockan rör sig likadant. Rutan där en giv som går hem i sin egen fil
  lämnas för sin svans säger samlingens svansar och dealerns ankare (`dockval.ts` `slapprutor`). Tagningen och filmen
  bär läget (filmens namn slutar `-kortlager`). Vändningen har dealerns dolda kort hela rörelsen och insamlingen
  korten den samlar; om bunten ska ritas av lagret eller filmas väntar på Jakob. En beställning av en persons film
  (`../personen/ny_dealer.py --ankarklipp`) filmar alltid med korten som ett lager.
- En inspelning i filmmodellens 24 bilder/s i stället för rörelsens 30: `titta.ts --spela-in hela --bildtakt 24`
  (`spelaIn` med `bildtakt`). Rutorna ligger jämnt från delarnas början till deras slut, båda exakta, och filmens namn
  slutar `-24bps`. Det är referensfilmen som skickas till filmmodellen (`../standarden/README.md`, Bildtakt, filmen).
- Ett kort till en plats väljs med knapparna Platsens kort, `?plats=4&kort=3` eller `titta.ts --plats 4 --kort 3`:
  kort 1 och 2 är hela givar, kort 3–7 spelas som samlingen säger (`dockval.ts` `kortval`), och ett kort dockan saknar
  går inte att välja. Under Alla rörelser står rörelseschemats rörelser för dockan: de som finns spelas med ett klick,
  de andra står som saknas (`schemat.ts`; samma filer och samma schema som studions Karta läser). En rörelse vars filer
  är för flera kort gäller kortet du står på: handen hem till skon efter kort 3–7 är den sista delen av kortets andra
  halva (`bytet-p<n>c<m>`). Därifrån finns även en direkt väg till nästa handbyte och en väg tillbaka till vilan. `?giv=` spelar en rörelse (`lyft-…`): ett ankare eller en samling, som ligger
  bland rörelserna, sägs i vanliga ord, och inget visas i stället.
- I Dockan visar **Rörelser** rörelseschemat och delarnas tempo. Sök på en rörelse eller ett stadium, till exempel `slask`.
  Under rörelsens namn står dess ankare och, när källan är känd, dealerns namn. Under **Redigera** ändras kroppen och smårörelserna.
  **Visa fingerleder** visar tre leder per finger och markerar tummen i gult. Punkterna döljs när kameran spelar in.
  **Filma** spelar in från kamera 4. Kameraknapparna och den fria vyn används för att titta på rörelsen.
  **Tagningar** öppnar egna namnsparade inställningar och inspelningar från kamera 4 vars rörelser stämmer med dagens filer.
  Sparade jämförelser och tidigare inspelningar går att öppna direkt i Granska.
  En länk kan välja flik med `?panel=rorelser`, `redigera`, `filma` eller `tagningar`.
- En tagning öppnas med listan i panelen, `?tagning=<namn>` eller `titta.ts --tagning <namn>`, och tagningen som en
  film spelades in med öppnas med `?film=<filmens namn>` eller `titta.ts --film <filmens namn>`.
- Ljuset är grundljuset (`../standarden/standard.ts` `GRUNDLJUS`). Ett rums eget ljus väljs med `?ljus=<rum>` eller
  `titta.ts --adress ljus=<rum>`: rummets id i `../scenen/rum.json` (`venedig`, `bankett`, eller `salong` och `hall` för de
  byggda), där ljuset står bredvid rummet (`editor/scen.ts` `rummetsLjus`). Huvudljuset blir lampan som kastar skuggorna,
  resten himmel och mark; `om` i registret säger varifrån och hur starkt. Tagningen och filmens namn bär inte ljuset.
- Bilder att granska: `node dockan/verktyg/titta.ts --ut <mapp> --plats 4 --kamera spel,sida` (grunddockan är
  förvald; `--docka <namn>` för en persondocka, `--giv` för en giv). Verktyget startar en egen editor på en ledig port
  (`--port <tal>` väljer en) och använder bara den; står något annat på porten stannar det med ett fel. Det tar det
  delade låset för grafikkortet (ett för alla arbetskopior) och ger det puls efter varje bild och klipp.
- Kroppsprovet: `node dockan/verktyg/kropp-prov.ts --docka viktor` prövar en dockas rörelser mot hennes kropp, och
  utan `--docka` görs samlingen för elva påhittade kroppar (kort och lång bål, smala och breda axlar, korta och långa
  armar, litet och stort huvud, liten och stor kropp) i `slask/dockan/kropp-prov/`, en till flera minuter per kropp.
  Hårda fel är en armbåge som hoppar och en hand som inte når; `../personen/ny_dealer.py` steg 4 stannar på dem.
- Testerna: `npm test` i repots rot kör dem med standardens och studions; bara dockans:
  `node --test dockan/tester/*.test.ts`.

## Dockan och rörelserna

Grunddockan (`grund`, `GRUND` i `kropp/doll.ts`) är den enda dockan: ett skelett, en kropp och hela
rörelsesamlingen, vid livebordet. Danilo och Frasse är källorna, de riktiga dealrarna i filmen. En persondocka är
grunddockan skalad efter en person (`kropp/persondockor.ts`, skriven av `../personen/ny_dealer.py`) och
får hela samlingen (`verktyg/lyft-till-docka.ts --docka <namn>`). Alla har samma skelett, med de bennamn
`kropp/figure-model.ts` letar efter; måtten står i `LIVE_DOLLS` och mäts på modellen med `verktyg/docka-matt.ts`.

- **Handen har tre storlekar** (Jakob 2026-12-03, nr 351): stor 18,9 cm, mellan 17,8 och liten 16,6 från handleden till
  långfingrets topp (`bygge/bygg_docka.py` `HANDEN`; en person kan ha sin i `docka.handen`). Hans val är grunddockan och
  en man mellan, en kvinna liten. Greppen räknar i handens egen storlek (`kropp/hand-rule.ts` `handensSkala`: fingrarnas
  tjocklek och avstånd, dynorna och kulorna; insamlingens dyna och tumme ur dockans `hand.topp`), men insamlingens tumme
  är kalibrerad ruta för ruta mot den stora handens hud (`verktyg/lyft/bordsgester.ts` `tumhudForeSlapp`). Därför är alla
  dockor byggda med stor tills den mäts per docka (STATUS).

- **Standardgiven är Danilos** (Jakob 2026-11-30: "Danilos giv [är] standard för den giv som ges idag"): grunddockans
  giv bygger på hans. Hans giv är förvalet för varje kortplats (`samling-<docka>.json`, `standard` och `forval`;
  `STANDARDGIV` i `verktyg/lyft-till-docka.ts`), utom första kortet till plats 7: hans giv dit vänder kortet genom ett
  kort som ligger på plats 6, så där är Frasses egen giv förvalet tills den är rättad (`INTE_STANDARD`). Bara valet
  byttes 2026-11-30: ingen rörelse, och radens senare kort har kvar sin källa. Till plats 1, 2 och 4 är det hans
  egen giv dit i filmen; till plats 3, 5, 6 och 7 har filmen ingen ren giv av honom till första kortet, så där är det hans
  giv till en grannplats riktad om (10–22 cm; `rorelsekatalog.json` `kallor`). Frasses giv är en variant till samma
  platser (`lyft-<docka>-p<n>-frasse`), med sitt eget handbyte: de två källornas halvor blandas aldrig i en giv.
- **Armbågen** står inte i lyftet som dockan kan ha den: den väljs i bygget för hela rörelsen på en gång
  (`armbagensVag`), så nära filmens armbåge i bilden som kroppen tillåter: underarmen över filten och rullen längs
  kanten med modellens tjocklek (`doll.ts` `forearmSkin`), armen utanför bålen, handen högst 40–50 grader från
  underarmen och armbågen där axeln når. Varje ruta följer den förra, från ankare till ankare, för vilken kropp som
  helst. Händerna, handlederna och kortet står efter armbågen som den räknades till 2026-11-30 (`armbageVinkelForr`),
  så att grundsekvenserna är tal för tal som de var utom i armbågen. Därför kan handen stå mer än 50° från rörelsens
  underarm, och riggen vrider då tillbaka handen men inte kortet (STATUS, Kända brister). Editorn ändrar inget;
  `window.editor.state().armar` och `granskaGrund()` säger vad den mäter på huden.
- **Rörelserna** är lyfta ur filmen av livebordet: `verktyg/lyft-till-docka.ts --alla` lägger lyften i
  `../live-bj/data/lyft/` på grunddockan och varje persondocka, i livebordets linsvärld, med källan sist i namnet
  (`danilo` eller `frasse`). I `rorelser/`: `lyft-grund-p<n>-<källa>.json` och `-p<n>c2-<källa>.json` är hela given
  till plats n, kort 1 och 2, delad i `-till-bytet-<källa>` (A2.3 till handbytet A2M) och `-bytet-p<n>-<källa>` (till
  kortplatsen och hem till A2.3); kort 3–7 (standardens regel) har bara den andra halvan, `-bytet-p<n>c<m>-<källa>`,
  från en källa per kort, och spelas efter den källans första halva (`samling-grund.json` `rader`, fältet `spelas`); `-vantan-<källa>-<n>` är en väntan i vilan (4–6 s) och `-vila-<källa>-<n>` en kort slinga genom vilan (n 1–3 de små, 0,8–1,8 s; n 4–5 de större, 1,1–2,0 s). Vårt eget, utan källa: `-till-skon` och
  `-hem` (mellan vilan och skon) och vilan `ankare-vila-grund.json` (A1). Ur filmen: ankarena `ankare-skon-grund.json` (A2.3) och
  `ankare-byte-grund-<källa>.json` (A2M). `samling-grund.json` säger standardgiven, varianterna per kortplats och förvald väntan. En
  persondockas filer heter likadant med hennes namn i stället för `grund`. Det råa lyftet är sanningen om var
  händerna är; det som är vårt eget står i verktygets huvud och i rörelsens `made`. Filerna skrivs aldrig för hand.
  Kontrollen är `verktyg/lyft-kolla.ts` och testet `tester/lyft-till-docka.test.ts`.
- **Vilan (A1) är vår egen** (Jakobs val 2026-11-30): båda händerna liggande på filten framför honom, handflatan ned
  (handställningen `vilar`), handlederna 10 cm framför filtens kant och 19 cm från kroppens mitt åt var sida (en kropp
  med bredare axlar: 2,5 cm utanför axelleden), händerna riktade 10° inåt, så att de går fria från hans två första kort
  med minst 1 cm; underarmarna ligger an mot rullen vid hans kant (`VILAN` och `ankaret` i `verktyg/lyft-till-docka.ts`).
  Väntorna, `-till-skon` och `-hem` börjar och slutar exakt där. I en väntan lever händerna (`VANTAN`): handleden följer
  källans små rörelser tvärs synlinjen längs filten, högst 15 mm, och fingrarna lyfter lite då och då, vårt eget; axlar,
  armbågar, huvud, blick och min är källans. Ankaret vid skon (A2.3) och givarna är byggda från vilan som den var
  (`vilanForr`) och står tal för tal.
- **Insatsvilan (A1S)** (Jakob 2026-12-03, nr 351: med armen nästan rak "ser [det] bara inte normalt ut"): högern vilar
  plant mot lådan där en böjd arm lägger den, armbågen 120° och handleden minst 8 cm in på filten, i den riktning från
  axeln där källans hand låg, och handen pekar längs underarmen; i väntorna där vrids den som källans hand vrids från sin
  egen mitt (`verktyg/lyft/fler.ts` `INSATSVILAN`, `vidLadan`). Lyftets handled ligger där filmens hand låg, men dockans
  axlar står längre från kanten än lyftets, så att armen sträcktes till 155° för att nå dit.
- **De korta slingorna genom vilan** (Jakob 2026-11-30: ensekundersklipp där händerna inte är fixerade och som passerar
  A1 ofta, så att en giv kan börja utan att vänta): sex stycken, `lyft-<docka>-vila-<källa>-<n>`, var och en ett stycke ur
  en väntan i filmen som börjar och slutar exakt i vilan (`VILSLINGOR` i `verktyg/lyft/vantan.ts`). Källans är
  huvudet, blicken, minen, axlarna och handledens rörelse, räknade från styckets första ruta med driften till den sista
  borttagen (`slingansLyft`); vårt eget är en liten gest i händerna, olika i varje slinga (`Gest`: en hand glider 16 mm
  och tillbaka, ett finger lyfter, handen vrids lite), lagd efter vad mätningen säger att händer gör i vilan (1–3 cm och
  tillbaka på en till två sekunder).
- **De större slingorna** (Jakob 2026-11-30 om de små: "vi kan ha lite andra slingor/varianter, där ska också händerna
  röra en del saker för att komma tillbaka"): fyra till, `lyft-<docka>-vila-<källa>-4` och `-5` (`stor` i `VILSLINGOR`),
  1,1–2,0 s, där en hand eller båda gör något som syns genom livebordets kamera. En är filmens egen: Frasses högerhand
  som glider 6 cm åt hans höger och tillbaka (`frasse-4`, ur `live-bj/data/lyft/fler/frasse-vila-1`; handleden är
  lyftets, handens vridning och fingrarnas lyft satta efter hans fingertopp). De tre andra är våra egna gester kring
  mätningens förlagor, med källans huvud, blick och min: vänstern glider ut till den klara biten framför skon, rör vid
  den och kommer tillbaka (`danilo-4`), båda händerna stryker 7 cm utåt över filten (`frasse-5`), och han lyfter båda
  händerna och visar handflatorna tomma med fingrarna raka (`danilo-5`). `Gest` har för dem handens lyft från filten,
  tippning (`lut`), vändning (`rulle`), fingrarnas böjning och sträckning (`boj`) och en plats på bordet att glida till
  (`till`). Händerna går aldrig lågt över hans två första kortplatser, aldrig i filten eller rullen, och farten är noll
  i ändarna (testet håller det för varje docka). En vänster som lyfts med hängande fingrar och fingrar som trummar
  prövades och togs bort: den första gör inget en dealer gör, den andra syntes inte mer än de små genom kameran.
- **Ordningen** (`vila.ordning`, `VILORDNING`): ett varv på tio där varje slinga kommer en gång och de större står
  jämnt spridda bland de små (liten, liten, större, liten, större, och samma igen), så att ingen följer på sig själv och
  två större aldrig kommer efter varandra; källorna turas om bland de små och bland de större, och ingen slump. I listan
  Alla rörelser spelar ett klick på Korta slingor genom vilan nästa i ordningen, och en vila i en runda tar nästa på samma
  väg (`editor/dockval.ts` `vilordning` och `slingaEfter`). Listan minns bara vilken slinga som spelas, inte var i varvet
  den är: därför står varje slinga en gång per varv, annars når klicken inte alla.
- **Ingenting går genom rullen vid hans kant** (Jakob 2026-11-30: "händerna [får] inte gå igenom dennes egna reling vid
  magen"), i någon rörelse: varje rättning av en hand räknar rullen som bordet där en del av handen är över den
  (`overFilten`; i vilan och väntorna `overBordet`), så att en hand som skulle gå i den vrids upp eller lyfts som ur
  filten, också i en giv där högern går hem över kanten efter ett kort nära dealern (bytet till plats 2 kort 7 gick förut
  2,7 mm i den). Underarmen går över rullen genom armbågens väg (`armbagensVag`, rullen är en kostnad), och i rörelserna
  vid vilan vrids en armbåge vars underarm ändå skulle gå i den (`urRullen`). `lyft-kolla.ts` spärrar på mer än 1 mm
  (`iRullen`) i alla rörelser, och testet prövar varje rörelse hos varje docka. Att ligga an är tillåtet.
- **Svansarna** (Jakob 2026-11-30, om handens sväng hem efter varje kort: den "ska kunna finnas, men om den ska finnas
  så ska den varieras med andra"). Från rutan där högern står stillast vid kortet med tummen på det, mellan att kortet
  ligger och att handen går (schemats A3PnCm; `svansensRuta`, samlingens `svansar` `ruta`, och `handledInMm` hur långt
  handleden går in i den) har varje giv till kort 1 och 2 tre svansar som egna filer bredvid given, som står orörd:
  `-hem-till-skon-p<n>[c2]-<källa>` är källans vridning hem till A2.3 (handen följer underarmen och vrids högst 6° per
  ruta mot grundens upp till 17, går i gång lugnt och tummen lyfter på tio rutor, näven hålls till sista fjärdedelen,
  och allt utom högerarmen är givens egna rutor, grundens väg hem jämnt utdragen över handens), och
  `-hem-till-bytet-p<n>[c2]-<källa>` går direkt till källans handbyte A2M (högern står kvar vid kortet som källan och
  går sedan dit, i lyftets egna rutor där lyftet har vägen och högst 8° per ruta; vänstern, kortet, huvudet och blicken
  är källans första halva; höger axel dras tillbaka från givens hållning först när armen når handen, högst 10 mm per
  ruta, annars går handen långsammare). I den är kortet nästa kort, och det givna står i fältet `lagt`; nästa del måste vara
  `bytet-p<m>` från samma källa. `-hem-till-vilan-p<n>[c2]-<källa>` (HEM-TILL-VILAN, Jakobs idé 2026-11-30) går direkt
  hem till vilan A1, med det givna kortet kvar på platsen i varje ruta: högern i källans takt och form, ur de två lyft där
  källans hand går hem efter ett kort (`lyft/vilan.ts` `VILAN_KALLOR`: Frasses låga väg från plats 1 kort 2, Danilos båge
  upp och ned från plats 2 kort 2), riktad om till de andra platserna, i källans medelfart längs vägen och aldrig fortare
  än hans topp; handen öppnas i luften och sätts ned på filten, underarmen an mot rullen. Vänstern går samtidigt hem från
  skon i vägen `hem` (vårt eget; från plats 1, där högerns arm ligger över dess väg, först när den har passerat, så att
  armarna inte korsar varandra), och axlarna och huvudet reser sig medan handen går, som i källornas lyft (inte efter
  händerna som i `hem`). Givens bål är vriden mot platsen så långt armen behövde för att nå kortet; där handen går tvärs
  framför bröstet (plats 1–3) vrids den tillbaka i tid, så att höger armbåge hänger minst 4 cm under axeln
  (`lyft/vilan.ts` `balensBehov`, `balensVag`: med bålen i källans takt stod armbågen upp till 75 mm över axeln). Handen
  vrids högst 6° per ruta och är hemma efter 0,7–1,4 s från plats 1 och 2 (filmen: 0,5–0,8 s) och 0,5–1,1 s från de andra.
  Alla tre går in i svansen i givens fart (arvet): handleden, handens vridning, armbågen,
  huvudet, blicken och axlarna har sitt första steg som givens sista, och skillnaden tonas bort på minst åtta rutor
  (2026-11-30; förut tog svansen vid där lyftet säger att handen går, och handen gick upp till 17 mm per ruta in i
  skarven och stod sedan still). Där handen aldrig står stilla vid kortet (Danilos giv till plats 2 kort 2) ärver
  svansen farten och bromsar in. En persons docka har svansarna i grunddockans ruta och takt, ruta för ruta. Vilken som spelas säger mönstret i `kropp/svans.ts`, som samlingen bär i fältet `svansar`: direkt när nästa
  kort följer från samma källa, direkt hem till vilan före en vila och efter rundans sista kort, källans vridning före en
  paus och före ett kort från en annan källa, grunden bara där den väljs, aldrig slump utan frö.
  Editorn spelar en svans ensam (`?giv=`, med det givna kortet på sin plats) och efter sin giv i en sekvens: given lämnas
  i svansens ruta (`editor/rorelse.ts` `klippFor`), det lagda kortet ligger kvar, och en svans vägras efter en annan giv.
  Vilka svansar en runda får väljer ordnaren (`editor/ordnare.ts`) med mönstret. `lyft-kolla.ts` säger
  handens vridning per ruta. För kort 3–7 börjar vägen till nästa handbyte och vägen direkt till vilan i samma ruta i kortets giv från bytet. Kontraktet håller `tester/svansar.test.ts`.
- **Händerna i en giv är satta för hand** (Jakob 2026-11-30): handbytet är samma få ögonblick i varje giv, och vart och
  ett är en ställning med namn i `kropp/handstallningar.ts`: fingrarnas och tummens leder i grader, handens lutning mot
  filten och var kortet sitter i handen. Båda: `vilar` (vilan). Vänstern: `vidSkon`, `drar`, `skjuter`, `lamnar`, `slapper`, `hem`. Högern:
  `vantar`, `tar` (kortet mellan pekfingrets och tummens toppar), `bar` (en lös näve med kortet under fingrarna),
  `vander` (på kant mellan tummen och pekfingret), `faller` och `lagger` (plant under tummen). Rörelsen går mellan dem
  i lyftets takt (`GANGEN`), handledernas väg är lyftets, och det en källa gör annorlunda står i `KALLANS`: Frasse
  skjuter kortet med vänstern platt och låg och tar det nästan plant, tvärs högerns fingrar, med tummen under kanten
  (`stallning.ts R tar --kalla frasse`). En
  ställning justeras genom att ändra talen, se den med `node dockan/verktyg/stallning.ts R tar` (utan namn: alla, med
  fel mot lederna och kortet) och göra om rörelserna; alla givar och alla dockor följer med.
- **Kortet i händerna** följer spårningen av kort och händer (`../live-bj/data/spar/`): plant under vänsterns fingrar
  till högern, rest bara i bytet, och sedan i högerns hand, fäst i handens kontaktpunkter (pekfingrets topp medan det
  fälls in och vänds upp, tummens dyna på kant, den bortre långsidan på filten medan det faller). Kortets vinkel kring
  handflatans normal är givens; är den större än ställningarna håller för vrids handen mot platsen. En giv tar det
  sista mötet mellan händerna före landningen; ett lyft kan ha slutet av kortet före. Frasses kort reses knappt
  (mitten 2 cm över filten och 10° från plant i bytet): det glider under vänsterns fingrar ända fram till högern, som
  i hans skon till bytet går ur ankaret och väntar med tummen mot filten, eftersom lyftets höger där kommer från det
  förra kortet (`lyft-till-docka.ts`, `platt` och `tillBytetR`).
- **Kort 2–7 ligger på korten de täcker:** radens senare kort läggs delvis över de tidigare (standardens regel), så ett
  kort ligger plant en korttjocklek och 0,15 mm luft över det högsta av korten det täcker, och kort 1 på filten
  (`kortetsHojd` och `KORT_PA_KORT` i `verktyg/lyft/kortet.ts`; luften gör att filernas avrundning till 0,1 mm aldrig
  ritar två kort i varandra). Kort 7 har mitten 2,85 mm över filten. Där handen för kortet över dem bär den det över
  deras ovansida i stället för över filten (`kortOver`, i bygget och från handbytet), med tummen på kortet, och var i
  filtens plan kortet landar är detsamma. När kortet har fallit plant glider det på sin egen höjd till platsen, ovanpå
  korten det passerar (i filerna minst 0,40 mm mitt över mitt; kort 3 till plats 1 faller plant nästan rakt över kort
  1, 1,0 mm över det). `tester/kort-pa-kort.test.ts` prövar det ruta för ruta i varje docka,
  `tester/editor-sekvens.test.ts` rundan med två kort till plats 4 och 6, och `tester/ordnare.test.ts` att kortet som
  ges i en ordnad runda bara kommer nära ett lagt korts mitt ovanpå det. Mellan rutorna räknar editorn med kortets böjda underkant. Där kortet passerar en hög bär handen
  och kortet samma extra höjd tills vägen är fri. Sekvensprovet spelar öppningen med alla tre dockorna i 240 bilder
  per sekund och prövar även en ny giv förbi sju redan lagda kort på plats två respektive tre.
- **När kortet läggs** (Jakob 2026-11-30: dockan "småskakar" i plats 1): djupet längs livebordets synlinje, det lyftet
  är osäkrast på, går jämnt genom rutan där kortet faller plant och står när kortet ligger. Tummen vilar på kortet genom
  att handen vrids kring handleden, och handleden hålls på handens längd från tumtoppen (högst 2 cm tvärs synlinjen);
  går de andra fingrarna då mot filten rullas handen kring linjen till tumtoppen. Tummen lyfter rakt upp på fyra rutor
  när filmens handled har gått mer än 3 mm bortom tummens räckvidd (`TUM_SLAPP`), senast där handen går, och pekar till
  dess mot punkten den lyfter till. På vägen hem tonas lyftet bort, och tumtoppen hålls minst så högt över kortet som
  lyftet säger, med handen vriden kring sin egen längd; den fria högern vrids där mot underarmen (högst 48°) så långt det
  går utan att tummen går under lyftet (`lyft-till-docka.ts`, `FINGRET VILAR` och `tumGolv`).
- **Formatet**, per ruta: armarna `R` och `L` (axel `s`, armbåge `e`, handled `w`, `k`, 21 punkter `p` per hand),
  huvudet `h`, blicken `g`, huvudets eget mål `hv`, minen `a` och kortet `card` (mitt `c`, långsida `l`, framsidans
  normal `n`, och där en hand böjer det `b`: pilhöjden i meter tvärs kortet och längs det, mitten ut åt framsidan
  positivt, som det buktar i högerns grepp; utan `b` är kortet plant); rörelsen bär `fps`, `frameCount`, `hip`, `ankare` och i `made.times`
  händelsernas rutor.
- **Editorn** (`editor/`) spelar rörelserna som de är och filmar dem genom livebordets kamera eller en plats kamera
  (`verktyg/titta.ts`); inspelningarna ligger i `inspelningar/`.
- **Små rörelser** finns i Karta och Dockan. Andning, huvud, fri hand, överkropp och blinkning kan väljas var för sig
  eller tillsammans. Nya tagningar börjar med alla fem och frö 1. `?liv=hand,blinkning&fro=831` upprepar samma variant
  i varje kamera. `?liv=av` visar grundrörelsen. En sparad tagning återger sina egna val.
- **Tagningarna** (Jakob 2026-11-30: "editera egna tagningar som ska kunna återställas", "att de ska kunna
  reproduceras så hela scenen också sparas"): en tagning är allt som gör en uppspelning till den den är, sparat under
  ett namn i `tagningar/<namn>.json`: dockan, rörelsernas namn, farten per del, ändringarna han har dragit, uttrycken,
  de små egna rörelserna, utseendet, om bordet, stolen och kortplatserna syns, och kameran, den fria med sitt läge, sin
  lins och kameran den drogs ur, så att den öppnas med samma bild (Uppifrån vidgas inte i ett smalt fönster, de andra
  gör det; den fria står alltid rak, med världens upp). `editor/tagning.ts` säger formen; en tagning sparad före
  2026-11-30 öppnas som förut, med allt synligt och livebordets lins och bild. Den ligger bredvid rörelserna och ändrar
  dem aldrig; Återställ till rörelsen tar honom till grunden, och den sparade tagningen ligger kvar. Den bär ett märke
  för varje rörelse den spelade: har en rörelse gjorts om sedan dess säger panelen det, och det han ställde in ligger då
  ovanpå den nya. En film av en sparad tagning heter `tagning-<namn>-<delen>-<kameran>-<dockan>`, och bredvid varje film
  ligger tagningen som den var när filmen gjordes, så att filmen kan göras om från en annan kamera också när tagningen
  har ändrats. En tagning som pekar på en docka eller rörelse som inte finns längre säger det och spelar inget annat.
  Ett byte som laddar om sidan (plats, kort, källa, docka, en rad i Alla rörelser, en annan tagning) frågar först när
  det han har lagt ovanpå rörelsen (ändringarna, farten, uttrycken, de små egna rörelserna) inte är sparat i någon
  tagning, eller när den öppna tagningen är ändrad sedan den sparades; att stänga eller ladda om fliken frågar med
  webbläsarens ruta. Utan en tagning frågar det inte för kameran, som följer med bytet, och inte för ett dolt bord eller
  en dold stol, som syns igen efter bytet. Två flikar skriver aldrig över varandra utan att få veta det: en sparning
  skriver bara över den version fliken öppnade, annars säger panelen att den har sparats igen någon annanstans, och ett
  andra tryck skriver över. Namn som Windows har för sig själv (`con`, `nul`, `com1` …) går inte att ge en tagning.
  **En tagning Git har står fast:** sidan skriver inte över den och tar inte bort den (lagrets regel för det Git har),
  och hans ändring av den sparas som en egen tagning bredvid. Committa därför en tagning bara när den ska stå fast;
  hans egna ligger i mappen utan att vara committade, och tas bort från sidan genom `../lagret/radera.ts`.

| Ord | Betydelse |
| --- | --- |
| Ankare | En ställning som klipp börjar och slutar i (rörelseschemat `rorelsekatalog.json`). |
| A1, A2.3, A2M, A3PnCm | Vila; högern vilar och vänstern är vid skon; handbytet, kortet på kant mellan händerna; där kortet har landat, plats n, kort m. A2.1 (nyp) och A2.2 (släp) var den förra dealerns lägen vid skon. Alltid A och numret, aldrig en bokstav efter. |
| `LH`, `RH` | Dealerns anatomiska vänster och höger. |
| `BACK`, `EDGE`, `FRONT` | Observerad kortsida mot kameran; `CLOSED`/`OPEN` är bara etiketter. |
| `TAKE`, `PASS`, `TURN`, `LAND`, `RELEASE` | Ta kortet, handbyte, vända, landning, släpp: olika händelser och rutor. |
