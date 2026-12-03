# Status

Läget just nu, på en sida. **Högst 120 rader:** kontrollen före push stoppar en längre. Den som lägger till en rad tar
bort en som inte längre gäller. Här står bara det som väntar, pågår eller är trasigt. Det som är gjort står i Git
(`git log`), hur något fungerar står i mappens README, och hans ord om hur det ska se ut i `domen/DOMAR.md`. Den långa
statusen från 2026-12-02 finns kvar i Git: `git show 0ec3cfe5:STATUS.md`.

## Väntar på dig

1. **Grunddockans hand.** Tre standardstorlekar på ditt förslag (nr 351): liten 16,6 cm, mellan 17,8 och stor 18,9
   (dagens, en genomsnittlig mans). Vilken ska grunddockan ha: mellan (rådet) eller liten?
   [Arket](http://127.0.0.1:4319/studio/granska/?prov=grunddockans-hand-tre-storlekar-20261202). I insatsvilan är armen
   dessutom nästan rak (nr 352); förslaget är att handen vilar där en böjd arm lägger den. Inget byggs om före ditt svar.
2. **Provet på beställningen** (rycken, ansiktet, kastet till plats 1): är film 07 mjukare än 01, och är kastet något
   att ha? [Provet](http://127.0.0.1:4319/studio/granska/?prov=viktor-ansiktet-i-texten-20261203).
3. **Insamlingens bunt:** ritas den av kortlagret eller filmas den? (Det enda som är kvar att välja i kortregeln.)
4. **Viktors helfilm med 56 kort** väntar på din bedömning ([filmen/VIKTOR.md](filmen/VIKTOR.md)).
5. **Viktors film 11** (provet `viktor-fran-vilan-20261130`): rycker det i skarvarna? Och beställningen av hans två egna
   kort med vändningen från plats 1 (provet `viktor-egna-kort-20261201`, högst 207 krediter).
6. **Camila** är vilande: fyra ankarbilder för 35 krediter är förberedda (provet `camila-nyckelbilder-20261130`).
7. **Händerna i Viktors film 04, ruta 24** (nr 314): handen närmast kameran ser bredare ut i filmen än hos dockan.
8. **Den målade bakgrunden i grundljuset** ([filmen/MALAT-RUM.md](filmen/MALAT-RUM.md)): rummet är målat för 15 krediter
   (provet `malad-bakgrund-20261203`), och Viktors sekvens 02 läggs på det i `slask/filmen/malad-bakgrund/ut/malad/`.
   Skon i bilden ligger 8 bildpunkter fel, och filten har kortramarna ur Dockans bord. Är vägen värd att gå vidare med?
9. **Tre Grok-granskningar i Cursor Cloud** som du beställde: uppladdningen väntar på filåtkomst i Chrome. Ska de strykas?
10. **Filmen av livebordet finns på en enda disk.** En kopia på en yttre disk görs på ditt ord (den får inte ut på nätet).
11. **Två tal i pristabellen** (`filmen/fullmakt.json`, bara du ändrar dem): Gemini Omni som 7 och 10 per s plus 1 per
    bild, och Veo 3.1 Fast i två rader, med ljud 15 och utan 10.
12. **Hyrd maskin (RunPod):** av, på och timtak (0,75 USD) sätter du i `filmen/fullmakt.json` (`runpod`). Får rutor ur
    filmen av Danilo och Frasse skickas dit för mätningen? **Ur registret:** skarven beslut/10 till 11 ser fel ut, sju
    sekvenser har bara tagningar ur insatsfilmen du sa Inte bra om, och anteckning 316 och 330 står inte på någon rad.
13. **Vercel:** kopian där visar den äldre dealern och tas ned på ditt ord. Ett namn står kvar i Git-historien.
14. **Zip-paketen i proven** (633 MB som är kopior av det som ligger uppackat i samma prov): får de gå?

## Pågår och nästa steg

- **Handen vänder kortet i given** (din Bra, nr 361 och 362): handen håller kortet mellan tumme och finger och lägger
  det plant, i 8 av grunddockans 63 givar efter handbytet (bland dem plats 4). I de andra ryckte fingrarna, och där är
  vändningen som förut. Kvar: fler givar, dealerns egna kort och vändningen (samma fel), och att ta om grunddockans
  ankare och filmer när handen är vald.
- **Klippen:** alla Viktors 233 klipp från kamera 4 gjordes 2026-12-03 på en hyrd maskin (46 minuter, 0,31 USD): tom
  låda 2, kortborttagningen 3 med kortregeln, utskuren 3. Maskinen förstör sig själv vid tidsgränsen och efter 10
  minuters tystnad (`filmen/klipp-runpod.ts`). **Utskärningen** är version 4 (mjuk kant och skugga, inget skoglas vid
  fingrarna); öppningsgivens 17 klipp är gjorda i den, de andra klippen har version 3.
- **Rycken i filmerna** kom av bildtakten: dockans film skickades i 30 bilder/s och Kling ger 24, så vart fjärde steg
  blev dubbelt. Med dockfilmen i 24 är hacket borta (mätt på en film, skillen `runway`). **Nästa steg:** låt
  `personen/ny_dealer.py` (`filma_given`) spela in referensfilmen i 24, och lägg minen i dockans film och i texten.
- **Filmer ur enbart ankarbilder** ger rätt början och slut men modellens egen väg emellan. Vilans sex varianter ligger
  i registret som varianter av VILA A1>A1 med dina namn (nr 374–381); nästa beställning ber om mer rörelse i händerna
  (nr 382). Nya givar beställs när handen är vald. En film i 4K eller av en annan modell blir aldrig variant bland
  godkända klipp (ditt ord 2026-12-03): registret håller isär dem per klass (modell och upplösning).
- **Spelets ordnare för film** (steg 4 i `PROJEKTET.md`), inte påbörjad: från spelets händelser (GIV P4, GIV D,
  SPELARENS TUR P6, DEALERNS TUR, AVSLUT, VILA) till en väg genom ankarena och de klipp som täcker den, med vad som
  saknas i ord. Viktors register räcker till öppningsgiv, pekningar, vändning, marker och insamling. Det saknar en
  slinga i väntan A1V och vägen från ett kort hem till skon för de flesta kort, så en träff under spelarens tur går inte
  att spela än (läst ur registret, inte prövat med en ordnare).
- **Skärningen** (`filmen/klipp.ts`), överlämnat av lagringens chatt. Klippen från den hyrda maskinen är hemma med
  nycklar som skärningen godtar: `node filmen/klipp.ts viktor-berg plats4 --laget` sa 2026-12-03 att 233 av 233 är
  färdiga som de är, och med `--variant utskuren` att bara sista steget ska göras om, eftersom utskärningen blev
  version 4 efter körningen. Engångskommandot för handgjorda klipp behövs därmed inte. Kvar: `-bf 0` i snittet och
  förlustfria mellansteg som inte sparas; de 34 utskurna filerna med version 1 och 2 i klippmappen går när spellistan
  pekar på version 4; klipp över flera steg i registret (kedjans filmer, din Bra, ligger i provet tills dess); och
  städningen av `dockan/inspelningar/` (en variant och det ett prov visar tas aldrig).
- **Förval, variant eller bort** finns för en persons klipp i Karta → Klippen. En rörelse är en rad vad som än låg på
  bordet, för klippen spelas utan de liggande korten. Kvar: samma tre val för dockans rörelser och inspelningar.
- **Ljuset:** dockstudions lampor är grundljuset (`standarden/standard.ts`), som scenen lyser bordet med; varje rum har ett
  ljusmanifest (`scenen/rum.json`, `scenen/rumsljus.ts`), dockstudion filmar i ett rums ljus med `?ljus=<rum>`, och scenens
  reglage "Rummet efter dealern" följer ljuset mätt på Viktor (`scenen/dealerns-ljus.json`, förval 0). Kvar: scenen lyser
  inte bordet med rummets manifest, och tagningens namn säger inte vilket ljus den filmades i.

## Fungerar

- **Studion** (`http://127.0.0.1:4319/studio/`): Dockan, Karta (Schemat, Bordet, Rundan, Klippen, Källsegment), Granska,
  Beslut, Spegla och Scenen.
- **Grunddockan, Viktor och Camila** har alla 22 rörelsetyper (395 rörelsefiler var), från vilan genom given,
  spelarens tur, vändningen och marker till insamlingen. Grunddockan i varje ankare:
  [62 ankare genom kamera 4](http://127.0.0.1:4319/studio/granska/?prov=grunddockans-ankare-kamera4-20261202).
- **Smårörelserna** (andning, överkropp, huvud, fri hand, blinkningar) är ett lager för alla dockor och rörelser.
- **Kortregeln:** ett kort ligger kvar i filmen tills handen har nått nästa ankare; därefter ritar spelet det. Vilka
  kort varje rörelses film visar står i `standarden/MATT.md` ("Så skrivs varje rörelse, och korten filmen visar").
- **Viktors filmer från kamera 4:** 18 betalda original och 12 ankarbilder i Git (de fyra nya för vilan, skon,
  handbytet och kort 1 på plats 4 har din Bra, nr 366–369), 233 klipp i registret. Viktor spelar
  öppningsgiven i scenen: `http://127.0.0.1:4319/scenen/?dealer=viktor-berg&sekvens=oppningsgiv-16-kort`.
- **Scenen:** skon och lådan ur Dockans modell med klar akryl, och ytan "Skannat material" (CC0 ur Poly Haven och
  ambientCG: filt, läder, trä, mässingsfärgad metall) att pröva: `http://127.0.0.1:4319/scenen/?surface=skannat`.
- **En ny dealer ur tre bilder med ett kommando** (`python personen/ny_dealer.py <person>`), fram till färdiga anrop.
- **Pengarna:** ett betalt anrop inom sin ram lägger agenten själv och säger kostnaden efteråt; spärrarna kring anrop
  och kring vad som får lämna datorn är prövade. Runway-anropen går på Scoutgaming (`profile` i `filmen/fullmakt.json`).

## Kända brister

- `lyft-kolla` är inte grön för någon docka: armen in i bålen (Frasses givar cirka 2 cm), fingrar i kortet, kortet utan
  stöd i några rutor, ryck i tummen och kortet där det tas och läggs; kort 3–7 varnar för handledens vinkel.
- **Händerna** (en underagents mätning 2026-12-03, inte kontrollerad av mig): handläsaren ger ibland handen spegelvänd
  i djupet (7–8 % av givarnas råa rutor; grunddockans rörelser är skyddade, studions Källsegment inte; rättas i
  `live-bj/verktyg/lyft.py`), och i 92 av 395 rörelser står högerhanden över 50° mot underarmen, så riggen vrider
  tillbaka handen men inte kortet (tummen i kortet; rättas i lyftet). Görs ihop med handstorleken, i ett ombygge.
- **Dealerns egna kort och vändningen** har samma fel i vändningen som given (inte rättat; underagentens fynd).
- Kortets väg i handen är en modell efter två spårade givar. Kortplatserna för kort 3–7 följer en regel, inte en mätning.
- **Persondockan** har grunddockans hand, kön, längd och form; bara axlar, armar, bål och huvud är personens.
- **Spegla** kan bara hela givar till kort 1 och väntorna.
- **Efterarbetet för en hel film** (vårt eget kort med valör, vår egen sko) är inte prövat på en film med flera givar.
- **Kortborttagningen** (version 3) lämnar en flisa av ett äldre kort där ett nytt landar på det (runda16-2/023, rutorna
  16–20), en tunn rosa linje i överkanten av dealerns röda kort (beslut 01–11) och svaga vita hörn under den vilande
  handen (beslut/03, rutorna 22–26). De 19 insamlingsklippen görs inte förrän du har valt hur insamlingen ska se ut.
- **Utskärningen** (version 4): manschettens svarta öppning blir halvgenomskinlig, en fingertopp på skons glaskant blir
  6–8 bildpunkter kortare, och håret har en ljus kant mot mörkt (troligen filmens eget motljus).
- Fullmaktens dagstak räknas per dator: en annan dator med samma nyckel har sitt eget dygn.
- Inte prövat: att dra med musen i en öppnad tagning (riktig webbläsare), och den hyrda maskinens klocka vid tidsgränsen (tystnadsvakten höll på en riktig maskin 2026-12-03).

## För agenterna

- **Regler och ord:** `AGENTS.md`. **Vad projektet är:** `PROJEKTET.md`. **Måtten:** `standarden/MATT.md` (skrivs av
  `node standarden/matt.ts`). **Schemat:** `dockan/rorelsekatalog.json`. **Metoden för en film:** `filmen/METODEN.md`.
- **Dockan:** `dockan/README.md` (bygget `node dockan/verktyg/lyft-till-docka.ts --alla`, editorn, `titta.ts`,
  `lyft-kolla.ts`) och överlämningen `dockan/OVERLAMNING.md`.
- **Filmerna:** registret `filmen/bibliotek/<person>/<kamera>.json` (`lagret/filmregister.ts`), skärningen
  `filmen/klipp.ts` (klippen i `filmen/klipp/`, utanför Git), den hyrda maskinen `filmen/klipp-runpod.ts`.
- **Det han har sagt om ett prov:** `domen/anteckningar.json`; det som väntar på hans öga ligger i `domen/prov/`.
- Utvecklarprojektets Runway-saldo: `node filmen/runway-api.ts org`.
