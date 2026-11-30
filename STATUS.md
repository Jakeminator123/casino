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
- Spärrarna kring betalda anrop och vägarna för bilder ut ur datorn är prövade och rättade efter de två
  granskningarna (2026-11-30): dygnstaket går inte att gå runt, och inget under filmen av livebordet kan skickas ut
  genom en länk. I Scenen vilar ett reglage som inte gäller just nu (färgen under en Runway-duk).

**Byggs nu,** var och en i sin egen gren

- **Två körningar med underagenter (Opus 5.5, startade 2026-11-30), var grupp i sin arbetskopia och gren, med en
  oberoende granskning per ändring; huvudagenten slår ihop.** Rörelser: `wt/ryck` (rycken i plats 1, upptaget från
  den stoppade agentens commit 9e19d79, sedan farten in i svansen), `wt/kort2` (andra kortet i det första, sedan
  Frasses hopp vid plats 3 och handen i rullen i `bytet-p2c7`), `wt/slingor` (de större slingorna, upptaget från
  d5b55a2). Buggar: `wt/pengar2`, `wt/personen`, `wt/lager`, `wt/studio`, `wt/tagning`, `wt/editor`, `wt/scen`
  (uppdragen: de kända punkterna under "Granskningarnas fynd" och "Andra svärmrundan"). Arbetskopiorna heter
  `../casino-wt-<namn>`; `../casino-wt-koll` har bara skripten som prövar editorns fel på nytt.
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

Två granskningar av andra hjälpare, klistrade in av Jakob; inget i dem är sant förrän det är prövat här. Var och en
prövas av en underagent i egen arbetskopia, som skriver ett rött test, rättar orsaken och låter testet stå.

- **Pengar: alla åtta stämde och är rättade** (inne i main; varje fel först som ett rött test i
  `filmen/tester/anropsfilen.test.ts`; underagentens tal, huvudagenten har läst att fullmaktens tal är orörda och kört
  testerna). En anropsfil kan inte sätta fälten som bara programmet skriver (`jakob`, `error`, `cost`: dygnstaket gick
  att gå runt helt), allt ett anrop skickar är filer i repot som mäts (ingen adress, ingen nyckelfil, inget utanför),
  `outputCount` räknas i priset, nyckeln går bara till Runways värd och de fem adresser pristabellen gäller för,
  ett svar som inte säger om anropet gick är OSÄKERT och räknas, alla arbetskopior räknar mot huvudkopians liggare
  (`filmen/liggare.ts ledgerHome`), golvet prövas under låset, och `ny_dealer.py` steg 6 kör kroppsprovet själv.
  Av de 64 förberedda anropen vägras inget av det nya. Kvar: `collect`s bokföring (`settle`) saknar tester, en
  uppgift i `body` som pristabellen inte känner prissätts inte, och klienten hindrar inte i sig att en bild ur
  `private/` laddas upp.
- **Läckor och lås: sex av sju stämde och är rättade** (inne i main; underagentens tal). Den externa granskaren och
  `sam_runpod.ts` prövar filens verkliga plats innan något läses (`lagret/may-leave.ts`: länk, junction, hård länk och
  `..`), granskarens tak bokas under lås, Beslut skrivs under `lagret/write-lock.ts` (anteckningarna hade det redan),
  studions server svarar inte sidor från andra webbplatser (`notAnswered` i `adresser.ts`), lagrets svep håller sig
  till sin utcheckning, och låset för grafikkortet är ett för alla arbetskopior och hålls med puls (`se-sidor.ts`
  `pulseLock`). Kvar: `titta.ts` ger ingen puls än (tas över efter 20 minuter som förut), `ny_dealer.py` tar låset i
  sin egen kopias slask, `domen/domare/underlag.ts` avgör "inne i live-bj" på den skrivna vägen, och en agent som
  ändrar `beslut.json` för hand tar inget lås.
- **Editorn och Scenen: prövat, alla sex stämmer** (en underagent körde dem mot 51168c0 och ändrade ingen kod;
  skripten ligger i `../casino-wt-koll/slask/domen/koll/` för omkörning efter en rättning):
  1. *Kortet i en sekvens* (`dockan/editor/rorelse.ts`, `sekvens()` och `greppVid`): handen flyttad 20 mm ger kortet
     20,00 mm i en giv ensam och 0,00 mm i samma giv som sekvens, och alltid 0 för kort 3–7. **Rättat** (varje rörelse säger
     sina egna tider för kortet, `kortetsTider`; test `dockan/tester/editor-grepp.test.ts`; sett i närbild).
  2. *Fel kopia:* studion och `titta.ts` tar den editor som redan står på porten och frågar bara efter namnet
     (`/vem`), inte vilken mapp den hör till (`studion/server/casino-routes.ts` 39–53, `dockan/editor/server.ts`,
     `titta.ts` 115–122). Två agenter med samma port kan mäta fel kopia; därför får varje agent en egen port.
  3. *En tagning sparar inte allt* (`dockan/editor/editor.ts`, `tagning.ts`): inte om bordet och stolen syns och inte
     den fria kamerans lins (sedd: en närbild öppnades som en prick mitt i golvet), och inget märke för vilken
     version av rörelsen den gjordes på.
  4. *Ett byte kastar osparat* utan fråga: plats, kort, källa, docka och rörelse (`editor.ts`, åtta ställen).
  5. *Två flikar:* en gammal flik skriver över en nyare tagning utan varning (`dockan/editor/tagningar.ts` 70–82);
     Scenens utseenden har skyddet (`scenen/spara-utseende.ts`). Två samtidiga "ny" kräver samma millisekund.
  6. *Färgen i Scenen:* med en Runway-duk tar bilden över färgen, men knappen lyser och färgen sparas ändå
     (`scenen/bord.ts` 492–501, `sida.ts` 71, `nycklar.ts`). Att Dockans ljus och bakgrund är fasta är avsikt.
  Punkt 6 är rättad (panelen läser registrets `inUse`, och reglaget vilar). Punkt 2–5 väntar: inga nya agenter
  startas förrän Jakob säger till (tokens, 2026-11-30).
- **Andra svärmrundan** (17 punkter, klistrad in av Jakob 2026-11-30; gjord mot äldre kod, och bara punkt 1 är prövad
  här). *Redan rättad:* 1, `endpoint` som `@annan.värd/...` skickade nyckeln till en annan server (rättad samma dag
  i `filmen/runway-api.ts runwayUrl`, testet "the key goes only to Runway's own host" i `anropsfilen.test.ts`).
  *Känd, inte rättad:* 3, `collect` räknar kostnaden ur saldots skillnad när Runway inte säger den, upp till 25
  minuter senare (`runway-api.ts settle`, `fullmakt.ts`). *Inte prövade, tas i den här ordningen* (pengar, nycklar
  och radering först): 2, `person` och `--prov` utan namnspärr (`../` kan skapa mappar i `.git/`) och
  `matt_ur_bilder --ut` som skriver var som helst (`personen/ny_dealer.py`, `matt_ur_bilder.py`); 4, raderingen i
  lagret tar filer som Git har när `git` saknas i PATH (`lagret/karta.ts gitHar` sväljer felet); 5, `sam_runpod.ts`
  läser liggaren och pod-listan utan lås; 6, "Hela sekvensen" med Danilo som källa spelar `p7-danilo` där kortet går
  genom kortet på plats 6 (`dockan/editor/dockval.ts`, `editor.ts`; testet körs utan källa); 7, Granska svarar 416 på
  vanliga byte-intervall (`studion/server/server.ts`); 8, filer som slutar på `.JPG`, `.jpeg`, `.PNG`, `.MP4` syns
  inte i Granska (`adresser.ts`); 9, filmens CLI jämför sökvägar med stora och små bokstäver, så `place` och
  `collect` kan tyst göra ingenting på Windows (`runway-api.ts`); 10, en oläsbar person-JSON hoppas över
  (`personmatt.py`); 11, `skriv_persondockor` utan lås (`ny_dealer.py`); 12, Beslut sparas utan nytt försök när
  Windows har filen låst (`decision-store.ts`); 13, `proof.json` skrivs utan skydd mot halv skrivning efter ett
  betalt granskarsvar (`extern-domare.ts`); 14, Windows-namn som `con` och `nul` som tagningsnamn (`tagning.ts`);
  15–16, `collect` och `ledger()` kraschar på svar utan `output` och utan felhantering; 17, Spegla säger "filmen
  saknas" medan en ny görs (`SpeglaView.tsx`).
- **Inte utdelat än** (tas efter att `wt/koll` har svarat och `wt/ordnare` är inne, eftersom de rör samma filer):
  editorn startar inte om efter en krasch (`studion/server/casino-routes.ts`), kortet följer inte handen från skon
  till bytet (`arGiv` kräver `rests`, `dockan/editor/rorelse.ts`), editorn kraschar på ett ankare eller en samling i
  `?giv=`, HEM-TILL-SKON spelar kort 1:s väg hem för kort 3–7, bordet 91 cm över golvet i Scenens salong
  (`scenen/rum.ts`), Scenen ritar kortrutor, filten 5,7 mm från livebordets form, `?forval=casino` visar fel utseende
  tills svaret kommer, skrivningar nekas när sidorna körs på port 4321, två samtidiga starter av editorn,
  `FilmPlayer` som hänger, `lagret/karta.ts` läser inte `material.json`, `GIV-EGET` satt efter greppet i mätningen,
  och småsaker (Nodes versionskoll, en kommentar som säger tre timmar, `zoom=abc`, fel som sväljs, `eval` på
  dockmåtten, `windowsHide`). Redan kända eller rättade i dag: Frasses vänster som hoppade 99 mm (rättad), armen i
  bålen, `bytet-p2c7` i rullen och den blå kortryggen i mätningen.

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
