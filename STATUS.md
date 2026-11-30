# Status

Överst läget på en sida för Jakob, sedan det en agent behöver. Ersätt det som inte längre gäller; historien står i
Git. Målet står i `PROJEKTET.md`, hans ord om hur det ska se ut i `domen/DOMAR.md`, och metoden för en film i
`filmen/METODEN.md`.

## För Jakob (2026-11-30)

**Fungerar**

- Vilan är B sedan 2026-11-30: händerna plant på filten framför honom, och de rör sig lite i Väntan.
- Sex korta slingor (0,8–1,8 s) går genom vilan, var och en med en liten egen handrörelse, spelade i en skriven
  ordning så att ingen följer på sig själv. Rörelserna är små: de syns i närbild men knappt genom livebordets kamera.
- Frasses väg från skon till handbytet är rättad: kortet skjuts plant över filten och händerna korsar inte varandra.
- Axeln vinglar inte längre i givarna.
- En ny dealer ur tre bilder med ett kommando, fram till färdiga anrop. Camila och Viktor är gjorda.
- Film där dockan styr rörelsen (Kling 4). Camilas film med två givar har din 5/5.
- Grunddockan ger kort 1–7 till alla sju platser: kort 1 och 2 som hela givar, kort 3–7 riktade om från dem.
- Efter ett kort finns två varianter bredvid grunden: högern direkt till nästa kort, och en lugnare vridning hem.
  Knappen En runda i Dockan spelar två kort till varje plats med dem emellan, från vilan och hem till vilan, och
  korten ligger kvar på bordet.
- Drar du i handen följer kortet med, också i en sekvens och för kort 3–7.
- Studion: Dockan (spela, dra, spara tagningar, filma genom sju kameror), Karta, Granska, Beslut och Spegla.
- Spärrarna kring betalda anrop och vägarna för bilder ut ur datorn är prövade och rättade efter granskningarna och
  svärmrundorna (2026-11-30): dygnstaket går inte att gå runt, kostnaden räknas aldrig ur saldot, och inget ur
  filmen av livebordet eller dina foton i `private/` kan skickas till Runway, OpenAI eller RunPod, inte heller genom
  en länk. Raderingen stannar om Git inte svarar.
- Scenen: filten följer livebordet, golvet ligger där bordets fot står, kortrutorna är borta, och ett reglage som
  inte gäller just nu vilar (färgen under en Runway-duk).

**Byggs nu,** var och en i sin egen gren

- **Grunddockan, med underagenter på Opus 5.5 extra hög (högst tre samtidigt), var och en i sin arbetskopia och
  gren; huvudagenten slår ihop:** rycken i plats 1 och sedan farten in i svansen (`wt/ryck`), andra kortet i det
  första (gjort, granskas) och sedan Frasses hopp vid plats 3 och handen i rullen (`wt/kort2`), och fyra större
  slingor i vilan (gjorda, granskas; `wt/slingor`). Buggarna i studion, tagningarna och editorn (`wt/studio`,
  `wt/tagning`, `wt/editor`) lagas eller granskas; se "Granskningarnas fynd". Arbetskopiorna heter
  `../casino-wt-<namn>`; `../casino-wt-koll` har bara skripten som prövar editorns fel på nytt. Den första
  körningen 2026-11-30 stoppades av användningsgränsen mitt i; inget av det som gjordes gick förlorat.
- Ur filmen: 30 nya rörelser är lyfta i tal (vilan med händerna framför sig, tio små rörelser i vilan, svepet,
  dealerns uppvända kort). Nästa steg är att dockan spelar dem.

**Väntar på dig**

- **Ditt ja till Camilas fyra ankarbilder, 35 krediter** (provet `camila-nyckelbilder-20261130`, där dockans fyra
  rutor ligger: vilan, redo vid skon, handbytet och kortet på plats 2). Korten läggs på i efterarbetet, så ingen bild
  med kortet liggande behövs (`--kort-efterat`). Sedan filmer ur bara de fyra bilderna, utan dockans film
  (`personen/nyckelbilder.py`): Kling 4 genom alla fyra (högst 63) och Gemini Omni 1.2 Flash (72), som får ett eget
  ja när du har sett bilderna; Kling O3 (117) och Veo 3.1 Fast (180) finns att lägga till. Inget är lagt. De fem nya
  raderna i pristabellen är prövade mot Runways prislista (`guides/pricing.md`, läst av huvudagenten 2026-11-30):
  Kling O3 13 och 17 per s, Veo 3.1 Fast 15 med ljud och 10 utan, Gemini Omni 1.2 7 (720p) och 10 (1080p) per s
  plus 1 per nyckelbild, minst 6. Raderna räknar 8 och 11 per s, vilket täcker första och sista bild i de klipp på
  minst 3 s som `nyckelbilder.py` skriver; ingen rad räknar lägre än Runway.
- Två tal i pristabellen (`filmen/fullmakt.json`; bara du ändrar dem). Gemini Omni 1.2 räknas som 8 och 11 krediter
  per s, men Runway tar 7 och 10 per s plus 1 per bild: det räcker för de klipp vi skriver i dag (två bilder, minst
  3 s), men räknar för lågt om ett anrop skickar fler bilder än klippet har sekunder. Veo 3.1 Fast räknas med ljud
  (15 per s) fast våra anrop skickas utan (10). Rådet: Gemini som 7 och 10 per s plus 1 per bild, och Veo i två rader,
  med ljud 15 och utan 10. Inget förberett anrop berörs.
- Viktors filmer (plats 1:s kamera, och givarna igen efter armen) väntar tills grunddockan är klar (Jakob 2026-11-30:
  "vi måste ha grunddockan klar"). De anrop som skrevs för plats 1 (221 krediter) är gjorda före vilan som B och
  skrivs om då.
- Vad du tycker om Viktors film 5 (vilan som slinga), Camilas film 12 (alla sju platser) och provet om armbågen.
- RunPod: får rutor ur filmen av Danilo och Frasse skickas till en hyrd maskin, för bättre djup i mätningen?
- Vad som ska ligga bakom dockans bord i en film. I dag är det grått; ett målat rum kostar cirka 6 krediter per vinkel.
- Fyra äldre förberedda anrop för Camila (118, 141, 25 och 661 krediter): säg till om de ska bort.
- Kopian hos Vercel visar ännu den äldre dealern och tas ned på ditt ord. Ett namn står kvar i Git-historien: det
  skrivs om på ditt ord, eller så görs repot privat.

**Sedan**

- Vägen direkt hem till vilan, dealerns kort, vändningen och korten in i lådan.
- Frasse: armen går 2 cm in i bålen genom hela hans giv, och tummen går genom kortet i tre rutor efter handbytet.
- Filmer från alla sju kameror, och efterarbetet för en hel film: utskärningen och riktiga kort.

**Pengar:** Runway 2 914 krediter (1 013 använda 2026-11-30), Meshy 363. Ramarna står i `AGENTS.md`.

## För agenterna

### Läget

- **Standarden är livebordet,** mätt ur filmen (`standarden/table-live.ts`, `space.ts`, `standard.ts`; utskriften
  `standarden/MATT.md`). Plats 1 är närmast skon. Kortplatserna följer en regel (`LIVE.cardRule`): 56 platser, tolv
  mätta, resten ett steg från kortet före. Bordets höjd över golvet är antagen.
- **Ett bord:** bordet i Dockans vy (`standardbord_live.glb`, byggt i Blender) är den enda standarden för 3D-vyer.
  Scenen (`scenen/bord.ts`) ritar ännu ett eget, utan ramen bakom dealerns kant; den ska visa Dockans.
- **Grunddockan** (`grund`): kroppen är källornas medel, och samlingen (`dockan/rorelser/samling-grund.json`) har 28
  givar (kort 1 och 2 till plats 1–7, en per källa; 12 äkta, resten riktade om), 35 andra halvor för kort 3–7 (spelas
  efter källans väg från skon till handbytet), fyra väntor, sex korta slingor genom vilan (fältet `vila`: ordningen
  de spelas i), två svansar efter varje giv (fältet `svansar`), till skon och hem. Allt börjar och slutar i A1 eller A2.3;
  handbytet A2M är ett per källa. Danilos giv är förvalet utom första kortet till plats 7. En persondocka (`camila`,
  `viktor`) får hela samlingen. Rörelserna byggs ur lyften med `node dockan/verktyg/lyft-till-docka.ts --alla` och är
  genererade: samma kod ger samma filer.
- **Handbytet** är tolv handställningar satta för hand (`dockan/kropp/handstallningar.ts`). **Armbågen** räknas för hela
  rörelsen på en gång (`armbagensVag`). **Kroppsprovet** (`dockan/verktyg/kropp-prov.ts`) kör alla rörelser på tio
  kroppar i ytterkanterna, och `ny_dealer.py` steg 4 stannar vid hårda fel.
- **Rörelseschemat** (`dockan/rorelsekatalog.json`, studions Karta): 7 ankare, 8 stadier, 22 rörelser, varav 8 finns, 3
  delvis och 11 saknas. Karta visar kort 3–7 som rutor "från bytet".
- **Dockan** (`dockan/editor/`): spelar en rörelse eller sekvens och filmar genom sju kameror. Tagningar sparas i
  `dockan/tagningar/` (utanför Git) och öppnas med `?tagning=<namn>`; bredvid varje film ligger tagningen som den var.
  Kort 1–7 till en plats, och listan Alla rörelser. Inte prövat i en riktig webbläsare: att dra med musen i en öppnad
  tagning. Osparat försvinner utan fråga vid ett byte av plats, kort eller docka.
- **En ny dealer:** `python personen/ny_dealer.py <person>` (skillen `ny-dealer`): standardbilderna (`--steg 0`), måtten,
  dockan, rörelserna, dockans film och anropen. `--plats 4,6 --en-film` är en film med flera givar, `--kamera plats1` en
  annan plats kamera (en omgång har en kamera; steg 7 och `kortet-mot-dockan.ts` känner bara livebordets), och dockans
  film görs utan stolen. Persondockan har ännu grunddockans hand, kön, längd och form.
- **Filmen:** metoden och tabellen över gjorda filmer står i `filmen/METODEN.md`. Efterarbetet
  (`filmen/efterarbete/lagg-pa-bord.ts`) skär ut dealern och lägger honom med skuggorna på Dockans bord; det går på en
  hel film, men vårt eget kort med valör och vår egen sko är inte prövade där. Varningen
  `domen/domare/kortet-mot-dockan.ts` jämför filmens kort med dockans.
- **Spegla** visar filmen av den riktiga dealern bredvid dockans inspelning av samma giv, för de 14 givarna till kort 1
  och de fyra väntorna. En inspelning som saknas eller är äldre än rörelsen görs om av sig själv när sidan frågar
  (`studion/server/spegla-filma.ts`: en i taget, genom livebordets kamera), så sidan står aldrig tom efter ett ombygge.
- **Lagret:** kartan över allt som lagras är `lagret/karta.ts` (studions Biblioteket). Arbetsfiler i slasken tas bort när
  arbetet är klart (`node slask/slask.ts klar <mapp>/<uppgift>`), annars efter tre dygn.

### Ordningen nu

Efter hans tre punkter om vilan, givarna och gesten mellan dem, och tre utredningar av underagenter. Talen är deras, om
det inte står att huvudagenten har prövat eller sett dem.

- **Vilan (A1) är B och byggd** (2026-11-30, hans val i Beslut; sedd före och efter av huvudagenten, provet
  `vilan-var-handerna-ligger-20261130`): händerna plant på filten, handlederna 10 cm framför filtens kant och 19 cm från
  kroppens mitt åt var sida, fria från hans två första kortplatser (högern med 1,0 cm). Underarmen ligger an mot rullen,
  och varken hand eller underarm går genom den: bygget håller det (`overBordet`, `urRullen`) och `lyft-kolla.ts` spärrar
  på mer än 1 mm i rörelserna vid vilan. I väntorna rör sig handleden som källans (högst 15 mm tvärs synlinjen) och
  fingrarna lite för sig, med ett frö per väntan; det syns i närbild men knappt genom livebordets kamera. A2.3 och
  givarna står tal för tal (`vilanForr`). **Sex korta slingor** (`lyft-<docka>-vila-<källa>-<n>`, 0,83–1,83 s) börjar
  och slutar i A1: huvud och blinkningar är källans, och varje slinga har en egen liten handrörelse (ett finger lyfter,
  handen glider 15 mm, vrids 6°). Ordningen är skriven (`VILORDNING`, samlingens `vila.ordning`: tolv i ett varv, ingen
  efter sig själv), och editorn spelar nästa för varje klick (`nastaSlinga`). Huvudagenten har sett dem i följd genom
  livebordets kamera: inga hopp i skarvarna (störst 2,3 gånger medelrörelsen), och händernas rörelse syns knappt på det
  avståndet. Kvar: ankarbilderna A1 och A1
  med korten vid nästa beställning, samlingens `about` som ännu säger att båda ankarena är Danilos, och en giv
  (`bytet-p2c7-danilo`) där handen går 2,7 mm i rullen i tre rutor (givarna spärras inte än). I vägen hem börjar kroppen
  resa sig medan högern gör sina sista nio rutor.
- **Bålen i givarna: axeln är rättad, rycken i plats 1 är kvar.** Axeln som sköts fram mot handen följde bruset i
  mätningen; `axelnFram()` jämnar den (plats 1: nio vändningar, nu noll; handleder, kort och landningar orörda; underagentens
  tal). Huvudagenten har prövat `lyft-kolla.ts` före och efter på plats 1: spärren "höger armbåge hoppar" är borta i
  kort 1, men kvar står i `lyft-grund-p1-danilo` höger handled som rycker (fartbytet 22,5 mm mot dealerns 3,8, ruta
  45) och vänster (34,7 mot 11,3, ruta 22), och i `lyft-grund-bytet-p1c5-danilo` höger handled (27,6 mot 3,8, ruta
  19), höger axel 24 mm på en ruta (ruta 6) och kortet som hoppar 79 mm (ruta 11). Det är alltså inte bara bålen
  han såg skaka i plats 1 och kort 5. I `danilo-hoger-plats-6` slår vridningen i taket 20° i alla rutor.
- **Mellan givarna: svansarna finns** (2026-11-30; huvudagenten har sett rutbladet för plats 4). Gesten är högerns sväng
  på vägen hem efter varje kort (41,5–129°, median 89°, i alla 91 givfiler; 35° av den sitter i ankaret A2.3), och
  källorna går aldrig hem när nästa kort följer inom 0,7 s. Grunden står orörd. Från rutan där handen lämnar kortet
  (`made.times.vila`, A3PnCm) har varje giv till kort 1 och 2 två svansar som egna filer, för alla tre dockor:
  `lyft-<docka>-hem-till-skon-p<n>[c2]-<källa>` (källans vridning hem till A2.3, högst 6° per ruta) och
  `lyft-<docka>-hem-till-bytet-p<n>[c2]-<källa>` (direkt till källans A2M; högern i lyftets egna rutor i 17 av 28, eget
  bygge i 11; det givna kortet står i fältet `lagt`). Mönstret står i `dockan/kropp/svans.ts` och samlingens `svansar`:
  direkt när nästa kort följer från samma källa, vridningen före en paus, grunden bara där den väljs, ingen slump.
  **Ordnaren finns** (`dockan/editor/ordnare.ts`, en ren funktion; huvudagenten har sett rundan `vila,4,6,d,4,6,d,vila`
  var åttonde ruta och i Dockans panel): `ordna(händelser, …)` ger stegen med ankare, rutan där given lämnas för
  svansen och varför den valde, och säger vad som saknas (dealerns kort, svansen efter kort 3–7, vägen direkt hem till
  vilan, en väntan vid skon under en paus). Knappen En runda och `?runda=vila,4,6,d,4,6,d,vila` (`&fro=` säger var i
  slingornas varv rundan börjar); `titta.ts --runda`. Läget är 0 mm i varje skarv (test för alla tre dockorna).
  Kvar, i rörelserna själva (underagentens tal, `lyft-till-docka.ts`): **andra kortet ligger i det första** (kort 2
  vilar i samma plan som kort 1 över 24–36 % av ytan, i alla 14 `p<n>c2`; testet `iVarandra` fäller rundan `4,6,4,6`,
  som därför står utanför testet), och **farten in i svansen** (läget är lika i skarven men inte farten: handen går
  upp till 15,9 mm per ruta in i rutan där svansen börjar och står sedan still; över 3 mm per ruta i 18 av 28
  direkt-svansar och 20 av 28 vridningar, eftersom rutan `made.times.vila` ofta inte är den där handen står stilla).
  Kort 3–7 har ingen svans, `lyft-kolla.ts` spärrar på 53 av 56 svansar (mest ärvt från given), och
  `lyft-grund-p3-frasse` hoppar 39,5 mm i handleden mellan ruta 37 och 38.
- **Frasses givar: första halvan är rättad** (2026-11-30; huvudagenten har sett plats 4 i närbild, från sidan och
  genom livebordets kamera, före och efter; Jakob: Bra samma dag, provet `frasse-skon-till-bytet-20261130`). Egna handställningar för honom (`KALLANS.frasse` i
  `dockan/kropp/handstallningar.ts`): vänstern skjuter kortet platt och lågt (handleden 3–5 cm upp, förr 10), kortet
  ligger nästan plant till högern (mitten 21 mm upp, 10°; spårningen 16–19 mm), och högern går rakt ur ankaret till
  bytet och väntar där (`Bygg.tillBytet`). Spärrarna i `lyft-grund-till-bytet-frasse` gick från 20 till 1 (underagentens
  tal). Kvar: armen 17–26 mm i bålen genom hela hans giv (kroppens hållning i lyftet, `kroppen()`), tummen genom kortet
  i ruta 18–20 när kortet vrids i handen (`hogernsGrepp`; under handen, syns inte i närbilden), "höger hand: finger i
  eller genom kortet" som steg från 18 till 44 rutor över hans givar, och plats 3 (hoppet i ruta 38) och 5–7 som inte
  är sedda. Camila och Viktor är bara byggda.
- **Ur filmen** (mätningen görs i huvudkopian, bara i `live-bj/`). Rättat 2026-11-30 av en underagent (huvudagenten har
  prövat att de 17 gamla lyften står byte för byte och att testerna går; inget nytt lyft är sett i bild): handen som
  lägger ett kort avgörs av kortet (`rorelser.py`; förr blev 39 av 78 givar "vänstern ensam"), och `lyft.py` har lägena
  `stilla` (väntor valda efter ankaret händerna ligger i), `fonster` (ett fritt tidsfönster) och `eget` (dealerns första
  kort). 30 nya lyft ligger i `live-bj/data/lyft/fler/`, dit dockans bygge inte läser än: den första väntan där Danilo
  vilar med båda händerna framför sig (153,18–156,52 s; Frasse har ingen), vilan under insatserna (A1S), väntan medan
  spelarna väljer (A1V), grundklippet vid skon, svepet, vägen till skon, vägen från skon till väntan A1V, dealerns
  uppvända kort från båda dealrarna, och tio korta varianter i vilan (`<källa>-vila-<n>`, 1,0–2,3 s). En tom väg från
  skon hem till A1 finns inte i filmen. I vilan rör sig händerna bara 1–3 cm och kommer tillbaka (bara
  `danilo-vila-1` ligger i A1; `frasse-vila-1` och `-2` går längre men slutar inte där de började), så klipp där fler
  saker sker får byggas av dockans egna rörelser kring de förlagorna. `lyft.py fonster` prövar nu varje fönster mot
  kortspåret och varnar när händerna inte är tomma. Nästa: `lyft-till-docka.ts` läser `lyft/fler/` (en väntan börjar och slutar i sitt eget ankare, inte i A1;
  ett fönster har inget kort; dealerns kort har målet D.C1, och ankarena A1S, A1V och A3DC1 finns inte på dockan än).
  Redan lyft men kastat i bygget: vägen direkt hem till vilan och högern direkt till nästa handbyte. Inte lyft: det
  dolda kortet (vänstern ensam), vändningen, Frasses första kort och svep, korten in i lådan. Pekning och marker finns
  inte i filmen. Kvar av felen i mätningen: de tre om dealerns kort (blå rygg, resan till skon, kortlekens byte) kräver
  en ny läsning av filmen, Frasses snabba rader parar ibland drag och kort fel, och sex kortplatser till har en ren
  giv som inte är lyft (`live-bj/README.md`).
- **Lärdomar ur hans äldre repo `dealer`** (läst av en underagent, inte prövat): vilans klipp måste spela klart före en
  giv, så dess längd blev väntetiden, och korta slingor genom A1 löser det. Ren slump räckte inte i vilan: det blev ett
  mönster, aldrig samma klipp två gånger i rad och ingen av de senaste gesterna. Vad som följer avgör vägen efter ett
  kort. En ordnare för en runda är en ren funktion från spelets händelser till en lista klipp, som säger varför den
  valde och var det saknas något, med ett frö; ett test håller att varje steg börjar där det förra slutade. Fällor: en
  ny ankarbild fick äldre filmer att hoppa vid huvudet, och returerna slutade 2–3 bildpunkter från vilan och ljusare.

### Granskningarnas fynd (2026-11-30)

Två granskningar av andra hjälpare och två svärmrundor, klistrade in av Jakob. Varje punkt prövades av en underagent i
egen arbetskopia (rött test först, orsaken rättad, testet står kvar), och varje ändring gicks igenom av en oberoende
granskare som letade fel. Det granskaren fann rättas; allt arbete går in.

- **Inne i main:**
  - *Pengar* (två omgångar): anropsfilen kan inte sätta programmets fält; allt ett anrop skickar är filer i repot som
    mäts och prövas på verklig plats (inget ur `live-bj/` eller `private/`, inte genom länk); `outputCount` och fält
    som ändrar priset räknas; nyckeln går bara till Runways värd; en liggare och en fullmakt för alla arbetskopior;
    kostnaden skrivs bara som Runways eget tal, och dygnet räknar minst det anropet lades för (`settle`); `collect`
    hämtar alla leveranser och bara över https; en trasig liggare ger besked i ord. Testerna:
    `filmen/tester/anropsfilen.test.ts`, `hamta.test.ts`, `fullmakt.test.ts`.
  - *Läckor och lås:* den externa granskaren, RunPod-verktyget och `underlag.ts` prövar verklig plats
    (`lagret/may-leave.ts`); granskarens tak, RunPods liggare (`.runtime/runpod/maskiner.json`: en maskin i taget,
    50 USD per dygn), Beslut och anteckningarna skrivs under lås; studions server svarar inte andra webbplatser;
    låset för grafikkortet är ett för alla arbetskopior och hålls med puls.
  - *Personen:* namnspärr och skrivplatser prövade på verklig plats (`personen/skydd.py`); en oläsbar personfil
    stoppar; persondockorna skrivs under lås; `ny_dealer.py` tar det delade låset med puls; dockans mått läses som
    JSON i stället för med eval; underprocesser utan eget fönster.
  - *Lagret:* raderingen vägras när Git inte svarar eller något som avgör den inte går att läsa (regel 4); kartan
    läser `scenen/material.json`; kort i Beslut läggs och tas ut med `node domen/verktyg/beslut.ts lagg <kort.json>`
    och `ut <id>`, under studions lås, aldrig för hand.
  - *Scenen:* filten följer livebordets (avvek 5,70 mm), golvet i salongen och spelhallen ligger där bordets fot
    står (låg 0,89 m för lågt), kortrutorna är borta (DOMAR), `?zoom=abc` ger ingen svart bild, och ett reglage som
    inte gäller just nu vilar.
  - *Editorn:* kortet följer handen i sekvenser och för kort 3–7 (`kortetsTider`).
- **Pågår** (körningen `rent-i-repot-resten`, högst tre agenter samtidigt, startad efter användningsgränsen): studion
  (granskaren fann att en dockinspelning som misslyckas inte sägs någonstans, `spegla-filma.ts`) och tagningarna (en
  fri kamera som dragits ur Uppifrån kommer tillbaka med en annan bild) lagas; editorn (fel kopia, omstart efter en
  krasch, `?giv=` med ankare och samling, HEM-TILL-SKON för kort 3–7, Hela sekvensen med Danilo, puls i `titta.ts`),
  andra kortet (kort 2–7 ligger på korten de täcker) och de större slingorna (fyra) granskas; rycken i plats 1,
  farten in i svansen och Frasses hopp vid plats 3 med handen i rullen görs.
- **Kvar efter rundan** (smått, ur agenternas och granskarnas rapporter; tas i nästa svep):
  - En vanlig klon av repot, eller en raderad liggare, ger ett nytt fullt dygn.
  - Samma sökvägsjämförelse (`argv[1]` mot `import.meta.url`) som fick filmens kommandon att tyst inte göra något
    finns i fler kommandon: `dockan/verktyg/` (kropp-prov, lyft-kolla, lyft-till-docka, stallning),
    `domen/verktyg/proof-notes.ts`, `domen/domare/extern-domare.ts`, `lagret/karta.ts`, `lagret/radera.ts`,
    `studion/server/schema-routes.ts`, `studion/verktyg/se-sidor.ts`, `live-bj/verktyg/sam_runpod.ts`, `slask/slask.ts`.
  - `filmen/fullmakt.json`: about-texten är inaktuell (Jakobs fil). Beställ läser arbetskopians fullmakt, medan
    klienten läser huvudkopians. `filmen/tester/anropsfilen.test.ts` rad 158 ger ett typfel.
  - Personen: `exec` på MATT-blocket ur `dockan/bygge/bygg_docka.py` i `personmatt.py` (MATT behöver bli en datafil);
    Pythons lås vid en skadad låsfil; Blenders utskrift i ett rör utan `-X utf8`; venvens python-startare öppnar ett
    eget fönster när den startas utan konsol.
  - Lagret: listan över det som väntar kan inte skrivas och felet sväljs (`karta.ts` kring rad 204); RunPods rad
    lämnas öppen när en maskin förstörs igen (`drop`).
  - Scenen: en film som webbläsaren vägrar starta sägs inte; `readQuery` har en egen avkodare bredvid `decodeValue`;
    `STANDARD.bord {halfWidth, depth}` används inte längre; barens pallar har inget test; `MARKS` och `FELT_MARKS` ska
    vara en lista; "Miljöns bild saknas" står också när det är spelhallens modul som inte byggs; första raden i
    `scenen/bord.ts` är inaktuell.
  - Studion: `?forval=casino` visar scenens grund tills listan har svarat (`SceneView.tsx` kring rad 38–54);
    kommentaren i `se-sidor.ts` om `ny_dealer.py`:s lås.
  - Editorn: blandningen mellan två rutor (`rorelse.ts rutaVid`) drar kortet upp till 0,5 mm nedåt där det faller
    plant, så sju kort till plats 1–5 går i varandra mellan rutorna; skon till bytet låter kortet glida under plats 2:s
    och 3:s kort 5–6.
  - Mätningen: `GIV-EGET` sätts efter greppet i stället för `laid_by`; den blå kortryggen räknas som framsida (71 av 74
    dealerkort).

### Kvar utanför ordningen

- **Städningens andra del** (när grenarna för rörelserna är ihopslagna): mappen `domen/`, filen `DOMAR.md`, skillen
  `doma` och fältet `domare` byter namn efter orden bedömning och granskare; gamla prov tas bort med det bestående i
  hans anteckningar fört till `DOMAR.md`; `AGENTS.md` kortas.
- **Spegla** kan bara hela givar till kort 1 och väntorna: kort 2–7, sekvenser och tagningar går inte att spegla än.
- **Filmen från två vinklar med en bakgrund för sig** (hans idé): dealern skuren ur den gröna filmen och lagd på en bild
  av Dockans bord genom samma kamera. Prövat utan kostnad från livebordets kamera. Kvar: en bakgrund bakom bordet,
  bordets bild och verktygets mätning genom en annan plats kamera, och vårt eget kort på en film med flera givar.
  Molnsessionens sätt (personen, bordet och rummet målade i en bild) prövas bara vid sidan av; ett målat rum mot film
  10 är förberett i Camilas prov (`original/malat-rum/`) och inte lagt.
- **Handens storlek per person** (grunddockans hand är en mans; kräver att modellen byggs om i Blender), och ankarbilden
  i vilan, där högerhanden ligger cirka 6 cm från dockans hos både Camila och Viktor.
- **Rörelsernas övriga fel:** tummen i vändningen (yttersta leden böjs 110° i ruta 36 av given till plats 4), vänsterns
  fingrar i bytet, landningen (handen står på fingertopparna), höger axel mot plats 6 och 7, armen nästan rak i 78 av 99
  rörelser, och ansiktet som blundar och ler i väntorna.
- **Dockan ställs upp,** eftersom dealrarna står (`LIVE.dealer.sits`, `dockan/kropp/sitter.ts`). Sidan Dockan byter
  rörelse utan att ladda om, och får en vy som streckgubbe.
- **Avatarer:** skapa och ta bort en docka på sidan, och en tidslinje över stegen som gör den.
- **Facken och filmregistret:** ett fack är en rörelse i schemat för en plats och ett kort, fyllt per person och kamera;
  ett register har en rad per klipp med ankare, rutor och hans bedömning; klippunkter räknas ur dockans rutor.
- **Scenen:** dealerns utskurna film, korten ur dockans tal, platsernas kameror och hyllan vid dealerns höger.
- **Spårningen till alla givar** (cirka 90, fem timmar på processorn), och media in i Git när grunddockan håller.

### Kända brister

- `lyft-kolla` är inte grön för någon docka: armen in i bålen, fingrar i kortet, kortet utan stöd i några rutor, och
  ryck i tummen och kortet där det tas och läggs.
- Händerna: vänstern är en klo vid skon, tummen är tunn och spetsig, och handens mått är en medelmans.
- Kortets väg i handen är en modell efter två spårade givar, inte en mätning ruta för ruta.
- Kortplatserna för kort 3–7 är ur regeln, inte mätta; givarna dit är riktade om 5–24 cm.
- Den stränga typkontrollen (`tsc -p tsconfig.json`) ger tre fel i två testfiler (`dockan/tester/lyft-till-docka.test.ts`,
  `personen/tester/kroppssparr.test.ts`); testerna själva går igenom.
- Fullmaktens dagstak räknas ur en liggare per dator: huvudkopians, som alla arbetskopior (`git worktree`) delar. En
  annan dator eller en egen klon med samma nyckel har sin egen liggare och sitt eget dygn. En uppgift i ett anrop som
  pristabellen inte känner (något annat än modell, format, kvalitet, längd, filmerna och `outputCount`) prissätts inte.
- Beställ visar varje anrops egen beskrivning, med filnamn i.
