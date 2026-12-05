# Metoden: dockans film blir en film av en person

Så görs en film av en dealer i dag (2026-11-30). Jakob gav filmen med två givar i Kling 4 5/5 och vill bygga vidare på sättet
("ett, kanske av flera, mycket bra"). Här står metoden, vad den kostar, vad som är visat och vad som inte är prövat.
Hur ett anrop läggs står i skillen `bestalla-film`, modellernas fält och fällor i skillen `runway`, och kommandot för en
ny avatar i skillen `ny-dealer`.

## I korthet

1. **Dockan spelar hela sekvensen i en tagning** och filmas genom livebordets kamera, i rena nyckelfärger.
2. **Ankarbilder av personen** görs en gång per kamera: dockans rutor i schemats ankare, gjorda om till personen, och
   sparade i personens bibliotek, där varje beställning tar dem först.
3. **En filmmodell gör en enda film** av hela sekvensen. Dockans film är förlagan för rörelsen och takten, och
   ankarbilderna säger vem det är och hur bordet ser ut.
4. **Den som gjort filmen** ser den i normal fart och visar den för Jakob i Granska.

Rörelsen kommer alltså ur dockan och utseendet ur bilderna. Filmmodellen hittar inte på vad dealern gör.

## Vad som måste finnas först

- **Grunddockan med rörelserna.** Den enda dockan, med en giv av första kortet till var och en av de sju platserna,
  kort 2–7 på varje plats, vägen ur vilan till skon och vägen hem. En bra giv per plats räcker (samlingens förval,
  `dockan/rorelser/samling-grund.json`). Danilo och Frasse, de riktiga dealrarna i filmen, är källor och referenser:
  de behövs för att göra grunddockan bra, inte i varje film (Jakob 2026-11-30).
- **Persondockan.** En ny avatar är grunddockan skalad efter personens mått, och den ärver alla rörelser:
  `python personen/ny_dealer.py <person>` (steg 1–4) gör måtten, dockan och hela samlingen.
- **Tre standardbilder av personen** (porträtt, helfigur, halvfigur). De kan göras ur några egna foton med en
  bildmodell (`ny_dealer.py --steg 0`, tre betalda bildanrop): porträttet ur fotona, helfiguren ur porträttet och
  halvfiguren ur de två (2026-11-30, 28 krediter). Visar fotona bara ansiktet är kroppen bildmodellens gissning, och
  dockans mått tas ur den.
- **Sekvensen** sätts ihop av samlingens namn mellan schemats ankare: `till-skon` (A1 → A2.3), `p1` … `p7` (en giv:
  A2.3 → A2M → A3PnC1 → A2.3) och `hem` (A2.3 → A1).

## Steg för steg

### 1. Dockans film

```text
node dockan/verktyg/titta.ts --docka <docka> --sekvens till-skon,p4,p6,hem --spela-in hela --bildtakt 24 --kamera spel --utseende nyckel --rygg rod --adress "kortlager=1 slask=1"
```

- **Korten är ett lager i tagningen** (Jakob 2026-12-03): ett kort finns i dockans film från att det delas ut tills
  handen har nått nästa ankare, och sedan inte, så att inget kort behöver tvättas bort ur filmen efteråt som med Viktor.
  Spelet ritar de liggande korten. Slasklådan står i bilden, tom. Den enda långa film som är beställd så fick påhittade
  kort (nr 430): i setet går därför ankarbilderna in som mellanbilder, se Setet nedan.
- Bakgrunden och bordet är gröna, så att dealern går att skära ut. Kortet är ett spårkort: röd rygg med vit kant, vit
  framsida med turkos ram och ett litet rosa märke i ett hörn. Märket visar hur kortet ligger, så att efterarbetet kan
  lägga den riktiga valören ovanpå.
- Filmen fylls med stillhet i början och slutet till hela sekunder och klipps aldrig: filmmodellen tar längden i hela
  sekunder, och takten ska vara dockans.
- **Filmen som skickas spelas in i 24 bilder/s,** filmmodellens takt (`titta.ts --bildtakt 24`: rutorna jämnt från
  tagningens början till dess slut, båda exakta). I 30 hackar filmen vart fjärde steg (mätt 2026-12-03; standarden i
  `standarden/README.md`, talen i skillen `runway`). `ny_dealer.py` spelar in tagningen i både 30 (ankarrutorna och
  efterarbetet räknar i den) och 24 (referensfilmerna), och `rundfilm.py` likaså.

### 2. Ankarbilderna

- Fyra bilder för sekvensen från vilan med en giv till plats 4: A1, A2.3, A2M och A3P4C1; vilan igen är samma bild som
  vilan. De har inga liggande kort, utom det som just har landat (A3P4C1), så att varje bild tjänar i varje sekvens som går
  genom ankaret (Jakob 2026-12-03). De görs med GPT Image 2.6 Sunburst ur dockans ruta och personens tre foton
  (`ny_dealer.py --ankarklipp --fran-vilan --rygg rod`, steg 5–6), en gång per person och kamera: 35 krediter.
- En beställning tar varje bild först ur personens bibliotek (`bibliotek/<person>/<kamera>.json`, i Git), där bilden
  står med dockans ruta den gjordes efter och grundminen; den tas när dockans ruta i ankaret är densamma nu, och bara de
  som saknas beställs. Viktors fyra godkända (nr 366–369) tas så: en ny beställning av honom från kamera 4 kostar bara
  filmen.
- Jakob ser dem innan de används i en film, och då sparas de i biblioteket (`ny_dealer.py --till-biblioteket`).
- Filmen behöver inte en bild per ankare. I filmen med två givar hade bara den första given ankarbilder, och filmen till
  alla sju platser fick bara A1, A2.3 och A2M.

### 3. Filmen

Kling 4, `/v1/image_to_video`:

| Fält | Vad som skickas |
| --- | --- |
| `promptImage` | A1 som första bild, ankarbilder som mellanbilder (högst 8), och en sista bild om det finns en |
| `referenceVideos` | hela dockans film, 3–31 s |
| `duration` | referensfilmens längd i hela sekunder, 3–30 |
| `ratio` | `auto_720p` eller `auto_1080p` |
| `promptText` | att hon gör exakt referensfilmens rörelse i dess takt, att dockan bara ger rörelsen och aldrig utseendet, stegen i ordning, hur kortet ser ut, hur många kort som delas ut och att de ligger kvar |

Texten säger bara det som syns, positivt formulerat och utan tider (fällorna står i skillen `runway`).

Ett billigare sätt med samma förlaga, som han fällde (film 11): Hailuo 3 Lite, modellen molnsessionen använde, genom `/v1/text_to_video` med
dockans film som `referenceVideos` och bilder av personen som `references`. Modellen tar ingen första bild tillsammans
med en referensfilm, och filmen och referensfilmen får vara högst 15 s.

### 4. Lägga, hämta, granska

- Anropet är en fil med sitt pris (`expectCredits`), prövat mot pristabellen i `filmen/fullmakt.json`. Det läggs på
  Jakobs ja i chatten: `node filmen/runway-api.ts place <anrop.json> --jakob "<hans ord och datum>"`, och hämtas med
  `collect <namn> <fil>`.
- Spela filmen och se efter hur händer, kort och ansikte rör sig. Vid ett synligt fel, pausa och jämför med dockan vid samma tidpunkt.
- Visa filmen i Granska (`/studio/granska/?prov=<namn>`). Jakob kan svara direkt vid filmen.

### 5. Efterarbetet

Dealern skärs ut ur det gröna (`filmen/efterarbete/lagg-pa-bord.ts --utskuren`) och spelas i scenen ovanpå dess bord,
sko och rum; filmregistret gör det för varje klipp (`EFTERARBETEN` i `klipp.ts`). Utskärningen är ett fast steg så
länge dealern filmas på grönt och läggs i en scen där rum och bord byts: filmmodellen ger ingen genomskinlighet. Det
steget gör alltid samma saker, eftersom varje film på grönt har dem (2026-12-02, version 3): tyg som fått grönt sken
från bakgrunden står kvar, brus i det nästan svarta hör till dealern, filmens färg i halv upplösning läses utjämnad,
kantens bildpunkter får det gröna på stället uttaget i rätt mängd, och ett klipp där dealern ändå får hål blir inte färdigt.
Det som inte ska kompenseras utan undvikas är förlust före utskärningen: varje mellansteg som kodar om filmen med
förlust (helfilmen, småklippen, kortborttagningen) lägger till grönt i mörka kläder och suddar kanten; mellanstegen ska
vara så nära filmmodellens original som möjligt. Bara det målade rummet ([MALAT-RUM.md](MALAT-RUM.md)) klarar sig utan
utskärning, och där går rum och bord inte att byta.

Läget med vår platta i stället för scenen (`--platta`, Dockans bord genom samma kamera) finns kvar för en film som ska
visas ensam, med vår sko och kortets valör ur dockans tal (`--egen-sko`, `--docka`, skrivet för klipp mellan ankare).

## Setet: alla klipp för en person

Ett set är tagningarna som tillsammans filmar varje rörelse spelet kan be om, en gång var, för en person och en kamera.
Det räknas ur dockans rörelser och är detsamma för varje docka (grunddockan för en person som ingen har än):

```text
node filmen/tackning.ts <person> <kamera> --fran-noll [--kort 5] [--upplosning 1080p] [--kommandon]
```

- **Ett klipp är en rörelse mellan två ankare, med bara sitt eget kort.** Spelet spelar klippen i den ordning rundan
  kräver och ritar själv korten som redan ligger. Kort 4 till plats 3 och sedan kort 2 till plats 7 är därför två klipp
  som redan finns, ingen ny inspelning: omkring hundra rörelser räcker till varje giv i varje ordning.
- **En tagning är en insamlingsrunda, ingen spelrunda.** Den börjar och slutar i ett filmankare (A1, A1S, A1V eller
  A2.3), där dockan står stilla med tomt bord, och går däremellan genom så många ofilmade rörelser som ryms. Filmen visas
  aldrig hel: den skärs i klipp mellan ankarena (`klipp.ts`). Därför ser ordningen konstig ut (kort 2 på plats 3, sedan
  kort 4 på plats 6): den är vald så att så lite som möjligt filmas två gånger.
- **Korten är ett lager också i en lång tagning** (hans ord 2026-12-05: de ska försvinna när de har landat, så att
  ankarbilderna blir bra och ett ensamt klipp inte har andra klipps kort): kortet finns i dockans film från att det delas
  ut tills handen har nått nästa ankare, så bordet är tomt i varje ankare. Vändningen börjar sin tagning, med dealerns
  dolda kort lagt på första bilden ur dockans ruta; likaså kortet ur en tagnings sista rörelse på sista bilden, stapeln
  med marker och korten som samlas in (`personen/rundfilm.py` `ruta_med_korten`, utan kostnad).
- **Ankarbilderna går in som mellanbilder** (filmmodellen tar högst åtta per film, i ordning): varje gång handen står i
  ett ankare som har en bild i standarden får filmmodellen den bilden, med tomt bord. Det är svaret på luckornas tagning
  5, den enda långa film som är beställd med lagret: utan en enda mellanbild hittade filmmodellen på en rad kort längs
  spelarnas båge när korten försvann ur referensfilmen (hans Inte bra, nr 430). En kort tagning med två eller tre givar
  prövas först. Blir korten påhittade igen finns läget med korten kvar på bordet (`--kort-kvar`: en plats får sina kort
  i stigande ordning, och de tas bort ur klippen efteråt med `efterarbete/utan-liggande-kort.py`).
- **Talen** (2026-12-05, utan kort 6 och 7: 119 steg, 84 rörelser): cirka 212 s film, resten utöver rörelserna själva
  är nya varianter på vägen och upprepning, mest handen från skon till handbytet före ett kort. I 720p 10 tagningar och
  cirka 3 970 krediter, i 1080p 16 tagningar och cirka 6 010. Insatsvilans slinga och svepet filmas inte: spelet
  spelar dem aldrig (dealern väntar i vilan mellan rundorna). Taket per tagning sätts så att var och en ryms i
  fullmaktens gräns för ett anrop (26 s i 720p, 17 s i 1080p); kortare tagningar kostar nästan inget mer, för en tagning
  får börja och sluta vid skon. Kort 6 och 7 på en plats (0,2 % av händerna) är 40 s till: cirka 750 krediter i 720p,
  1 100 i 1080p.
- **Delarna:** grundsetet; markerna för sig (stapeln ut till en plats och in igen i följd); insamlingen för sig (i dag
  ett klipp för hela bordet; den görs om plats för plats, se `domen/DOMAR.md`); kort 6 och 7 sist, i egna tagningar som
  kan vänta (`--kort 5` tar bort dem).
- **Ankarbilderna, standarden** (hans ord 2026-12-05: de ska alltid tas, på de lämpligaste ställena, så att varianter
  kan göras senare): 14 per person och kamera, cirka 130 krediter. Fyra med tomt bord i filmankarena: de är tagningarnas
  första och sista bild, och ur dem görs en variant senare utan dockans film (en slinga i ankaret, vägen mellan två av
  dem). Tio som en ny variant av en giv går genom: handbytet hos Danilo och hos Frasse, kort 1 på var och en av de sju
  platserna och dealerns första kort.
- **Ordningen för en ny person:** ankarbilderna först (hans öga på dem), sedan en kort tagning som prov, sedan resten.
  `filmen/tester/tackning.test.ts` prövar att setet går ihop i dockans egen sekvens när rörelserna har byggts om.
- **Hans val 2026-12-05:** Linh i 1080p, kort 6 och 7 senare, och väntan (A1V) går upp i vilan (A1) när rörelserna är
  byggda om (då är filmankarena tre, och standarden 13 ankarbilder).
- **Inte byggt:** verktyget som gör setets tagningar till färdiga anrop (dockans film i 24 bilder/s, första bild,
  mellanbilder och sista bild, anropsfilen). `--kommandon` skriver kommandot som spelar in varje tagning.

## Vad som är gjort

Film 8 till 12 är Camila (`camila-herrera`), en person som inte hade körts förut, i provet `camila-fran-vilan-20261129`.

| Film | Sekvens | Modell och bilder | Drog | Dom |
| --- | --- | --- | --- | --- |
| 8 | Vilan, en giv till plats 4, vilan (5 s) | Kling 4 i 1080p, sex ankarbilder med sista bild | 113 | Jakob: Bra, "bra om än inte perfekt". Granskaren: Nja, för handbytets fem rutor |
| 10 | Vilan, givar till plats 4 och 6, vilan (9 s) | Kling 4 i 720p, ankarbilder bara för första given, ingen sista bild | 136 | Jakob 2026-11-30: 5/5 "för Camila och de två givar hon ger". Granskaren: Nja |
| 11 | Samma som film 10 | Hailuo 3 Lite i 768p, dockans film och två referensbilder | 72 | Jakob 2026-11-30: Inte bra ("Hailuo Lite var skit"). Granskaren: Inte bra, ansiktet byts och takten tappas |
| 12 | Vilan, första kortet till alla sju platser, vilan (21 s) | Kling 4 i 1080p, A1, A2.3 och A2M, ingen sista bild | 475 | Väntar på Jakobs dom. Granskaren: Nja, samma nivå som film 10 giv för giv |
| Viktor | En ny dealer hela vägen: vilan, givar till plats 4 och 6, vilan (9 s), i provet `viktor-fran-vilan-20261130` | Kling 4 i 720p, samma sätt som film 10; standardbilderna gjorda ur tre egna foton | 215 (bilder 28, ankarbilder 51, film 136) | Jakob 2026-11-30, i Granska: Inte bra på filmen (utan text) och på dockans film ("Viker in arm sista 0,4 sek på onaturligt sätt"); i chatten: "Allt ser mycket bra ut" utom armen. Granskaren: Nja, samma nivå som film 10 |

Det filmerna har visat:

- Takten blir dockans (film 8: likhet 0,98, 0,05 s efter dockan), och det är samma kvinna hela vägen.
- Första och sista bilden hålls hårt, mellanbilderna löst. En film går att klippa i vilan och när kortet ligger, inte
  vid skon.
- Dockans fel blir filmens. Handbytet är den svåra delen, och det är samma få rutor i varje giv.
- Persondockan har grunddockans hand, som är en mans: Camila fick för stora händer (6,9 cm över knogarna mot hennes
  mätta 5,9). Ankarbilden gör dem ännu bredare än dockans, och i filmen är högerhanden 10–20 % större än dockans
  (granskaren, film 10 och 12).
- En film på 21 s med sju givar håller lika bra i sjunde given som i första: takten (0,96, 0,09 s efter dockan),
  ansiktet och korten, som alla ligger kvar (granskaren, film 12).
- Varje handbyte har en till fyra felritade rutor där fingrar syns genom kortet, och fler i givarna mätta från
  Frasse (plats 3 och 7) än från Danilo. Felen kommer ur dockans handbyte.
- Korten landar upp till 2 cm från dockans platser, och utan sista bild stannar handen cirka 4 cm från där den
  började. Efterarbetet ska alltså följa filmens kort, och en hel film bör få en sista bild.
- Ankarbilden i vilan följer inte dockans ruta (högerhanden 6 cm åt sidan), lika hos Camila och Viktor: felet sitter i
  steget som gör den bilden. Filmen drar handen rätt själv, men börjar då inte på sin ankarbild, och i Viktors film
  ritades ansiktet om redan i första rutan (slätare hud, högre hårfäste). Likheten döms på filmens första ruta.
- En persondocka med andra mått än grunddockan kan få armbågen fel: Viktors (bredare axlar, längre överarm) gick 17 cm
  in mot kroppen och 28 cm bakåt på vägen hem och hoppade tillbaka på en ruta. Filmen jämnade ut det.

## Priserna

Krediter per sekund färdig film, efter Runways listpris (0,01 dollar per kredit). Pristabellen är
`filmen/fullmakt.json`.

| Modell | Utan referensfilm | Med dockans film som referens |
| --- | --- | --- |
| Kling 4, 1080p | 23,5 | 14,1 + 14,1 (28,2) |
| Kling 4, 720p | 15,7 | 9,4 + 9,4 (18,8) |
| Hailuo 3 Lite, 768p | från 3 (inte prövat) | 8 (mätt i ett anrop) |
| Ankarbild, GPT Image 2.6 Sunburst | 8–10 per bild | |

En giv är cirka 2,7 s och vägen ur och till vilan 2,3 s tillsammans: två givar blir 9 s, sju givar 21 s.

## Inte prövat och inte gjort

- **Bakgrunden och ljuset runt dealern.** I dag är det grått bakom bordet. Molnsessionens förslag, att måla plattan som
  filmerna läggs på och pröva den först på en film som redan finns, står i [MALAT-RUM.md](MALAT-RUM.md), med hur dess
  klipp den 27 november blev naturliga.
- **Flera kameror.** Målet är samma sekvens sedd från alla sju platser. Varje kamera behöver sin dockfilm och sina
  ankarbilder.
- **Efterarbetet för en enda film** med flera givar, alltså utskärningen och kortens valörer.
- **Rörelser som saknas:** dealerns egna kort, svepet när korten samlas in och väntan mellan givarna.
- **Handbytet för hand och handen i personens storlek.** Arbetet pågår i dockan; efter det görs ankarbilderna om för
  de ställningar som ändras.
- **Kommandots film med flera givar.** `ny_dealer.py --ankarklipp --fran-vilan --en-film --plats 4,6` skriver filmen
  som de två lagda anropen (provets `original/tva-givar/anrop/` och `original/alla-platser/anrop/`), med en sista bild
  till: vilan med det sista kortet (korten före det är borta ur dockans tagning när handen är tillbaka vid skon). För en
  ny omgång går handen direkt hem från sista kortplatsen när samlingen har den vägen. Den hämtade filmen av Viktor är gjord
  med den äldre hemvägen via skon och med korten kvar.
- **Kortregeln i tagningen** (2026-12-03) är beställd en gång, i en lång tagning med många kort (luckornas tagning 5,
  376 krediter, hans Inte bra nr 430). I en film med ett enda kort är den inte prövad.
- **Vilan som slinga** (Viktor, 2026-11-30): dockans väntan som referensfilm och samma ankarbild i vilan som första och
  sista bild gav ett klipp vars sista ruta är nästan lik den första. Inte dömt än.
- **Andra filmmodeller genom ankarbilderna**, utan dockans film (`personen/nyckelbilder.py`, förberett 2026-11-30, inget
  lagt): från vilan till kortet på platsen genom A1, A2.3, A2M och A3PnC1, med Kling 4 som en film genom alla fyra och
  med Gemini Omni 1.2 Flash, Kling O3 och Veo 3.1 Fast som ett klipp per steg med första och sista bild. Bara Kling 4 tar
  mellanbilder; de andra klippen är minst 3–4 s mot stegens 0,5–1,5 s i dockan. Ankarbilderna är beställningens egna.
- **Given utan dockans film**, bara ankarbilder och text (Viktor, 2026-11-30, 3 s): filmmodellen lade till en egen
  omväg med kortet före handbytet. Det sättet gav också förut modellens egen takt (skillen `runway`).
- **Ett tidigare försök** med en hel runda i en tagning utan dockans film som referens föll (ansiktet gled och kort som
  inte fanns kom till). Med referensfilmen höll nio sekunder, och film 12 går genom alla sju givarna på 21 sekunder; närbilderna är inte granskade än.

## Var allt hamnar

| Vad | Var |
| --- | --- |
| Dockans film, anropen och de betalda originalen | provets `original/` (`domen/prov/<namn>/original/`), bara på datorn |
| Filmerna han dömer, med en stillbild var | provets rot, visade i Granska |
| Vad som är betalt | liggaren `.runtime/runway-api/ledger.json`, visad på Beställ |
| Hans domar | `domen/anteckningar.json` och `domen/DOMAR.md` |
| Läget och det som väntar på honom | `STATUS.md` |
