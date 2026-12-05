# filmen

Från en inspelning av dockan till en film av en person: det betalda anropet till Runway, liggaren över anropen,
fullmakten och efterarbetet. Reglerna för pengarna står i [AGENTS.md](AGENTS.md).

```
filmen/
  METODEN.md         metoden: hur dockans film blir en film av en person, vad det kostar och vad som är visat
  VIKTOR.md          Viktors personfilmer: vad som finns, klippgränserna och vad som återstår
  MALAT-RUM.md       hur molnsessionens klipp blev naturliga (27 november), och förslaget för bord och bakgrund
  runway-api.ts      klienten, den enda vägen till Runways API: preview, org, place, collect, task
  liggare.ts         liggaren över betalda anrop: läst, skriven hel och låst
  fullmakt.ts        reglerna i kod: taken, fullmakten, pristabellen (rena funktioner)
  fullmakt.json      hans tak, fullmakten och den enda pristabellen
  betalda-anrop.ts   läsvägen bakom studions sida Beställ (GET /api/anrop)
  bibliotek/         filmbiblioteket, i Git: registret per person och kamera (viktor-berg/plats4.json) och Runways
                     betalda original och ankarbilder i mappen bredvid (viktor-berg/plats4/): se nedan
  klipp.ts           skär klippen ur originalen efter registret och skriver spellistan, bara när alla delar finns: se nedan
  klipp/             inte i Git: de skurna klippen per person eller docka och kamera (<vem>/<kamera>/), var och en med
                     sin nyckel (<klipp>.nyckel), och spellistorna bredvid (<namn>.spellista.json); görs om
  vagvaljare.ts      vägväljaren: en väg genom ankarna och registrets rader in, klippen per steg och ett förslag ut: se nedan
  spelordnare.ts     spelets ordnare: spelmotorns händelser blir rop (GIV P4, DEALERNS TUR) och en väg genom ankarena: se nedan
  spelgranskning.ts  granskningen av nodträdet mot en persons klipp: node filmen/spelgranskning.ts viktor-berg plats4
  spelsteg.ts        spelets steg och täckningen: stegen spelets ordnare kan be om (spelordnare.ts spelstegAv räknar dem
                     ur schemat, prövade mot hela rundor genom spelmotorn), vilka av dockans rörelser som går dem, och vilka
                     av dem en persons klipp går, räknat nerifrån och upp (steg, rörelse i schemat, ankare, kortplats,
                     stadium: helt, delvis eller saknas); setet planerar ur samma steg och studions Karta färgar efter dem
  tackning.ts        täckningen och setet: vilka steg spelet kan be om som en person har på film i grundklassen, vilka som
                     saknas helt, vad de betalda filmerna gick till (nya steg, upprepning, steg spelet inte ber om), och
                     tagningarna mellan filmankarena (A1, A1S, A1V, A2.3) som filmar det som saknas med så lite upprepning
                     som möjligt, var och en prövad i dockans egen sekvens, med priset och ankarbilderna som behövs;
                     --fran-noll ger hela setet för en ny person, kamera eller ombyggd docka (samma för varje docka),
                     --kort 5 utan kort 6 och 7, --upplosning 1080p priset i den höjden, --kommandon kommandot som spelar
                     in varje tagning, --kort-kvar korten kvar på bordet i stället för som lager (METODEN.md, Setet):
                     node filmen/tackning.ts viktor-berg plats4 [--alla] [--fran-noll] [--kort 5] [--upplosning 1080p]
  kortlager.ts       kortlagret: klippen där ett kort läggs eller vänds görs om med ett hål för spelets eget kort, och
                     kortets läge skrivs ruta för ruta: se nedan
  klipp-runpod.ts    gör klippen på en hyrd maskin hos RunPod med flera arbetare och tar hem dem: se nedan
  klipp-runpod-maskin.ts  maskinens egen lilla tjänst, som maskinen kör ur sin klon av repot
  runpod.ts          det som alla verktyg som hyr hos RunPod delar: kontot, liggarna, taken, beställningen, vakten
                     och stängningen (också ../live-bj/verktyg/sam_runpod.ts)
  efterarbete/
    lagg-pa-bord.ts    lägger en filmad dealer på vårt eget bord: klipper ut ur den gröna filmen, `--egen-sko` lägger
                       vår sko, `--docka` byter spårkortet mot vårt eget kort efter dockans tal; `--utskuren` skriver
                       dealern och hans skugga som en film med genomskinlighet (WebM) för scenens filmlager; en film
                       där dealern får hål blir inte färdig (spärren mot hål)
    i-dockans-takt.ts  ger en film som en filmmodell gjort ur dockans stillbilder dockans takt (`--takt`)
    dela-personfilm.py delar en hämtad personfilm efter dockans kapitel och jämför gränsrutorna
    utan-liggande-kort.py  tar bort de liggande kort som inte hör till klippet, så att spelet lägger korten som ett lager:
                       ett kort hör till filmen från det att det delas ut tills handen har nått nästa ankare, så klippet
                       behåller sina egna kort och kortet vid ankaret det börjar i; utanför korten är bilden indata.
                       `gor` gör det för en rad i filmregistret och säger vilka kort som behölls och hur mycket av de
                       borttagnas kännetecken som är kvar
    tom-slask.py       tömmer lådan där registret säger att den är tom (iSlasken 0), tills bunten faller i den; `gor`
                       som ovan. Efterarbetet tom-slask i registret. Båda skriver utan förlust i full färgupplösning
                       (yuv444p), eftersom bara den utskurna filmen spelas, och lämnar ingen fil när något inte går
    levande-bakgrund.py  lägger den utskurna dealern på en platta där rummet bakom bordet lever: ur en film av rummet
                       som går i slinga, rätad och färgpassad mot plattan; bara det som rör sig byts, aldrig bordet, och
                       slingans slut tonas in i dess början (filmen/MALAT-RUM.md, Levande rum)
    kortplatser-i-bilden.ts  kortplatserna (dockans landningar), skon, lådan och den klara biten, och bordets kontur, i
                       livebordets bild
    plattor/           bordet ensamt och bordet med skon genom livebordets kamera (platta-bord-ensamt.png,
                       platta-bord-med-sko.png): indata som varje film läggs på, i Git; receptet för att göra om
                       dem står överst i lagg-pa-bord.ts
  tester/            klienten, anropsfilen, hämtningen, fullmakten och läsvägen, mot en liggare i en tillfällig mapp
                     och ett låtsasnät: inget anrop lämnar datorn; skärningen av klippen (klipp.test.ts);
                     borttagningen av liggande kort, tömningen av lådan och den levande bakgrunden på påhittade
                     rutor; och klippen på en
                     hyrd maskin mot ett låtsaskonto och maskinens tjänst här på datorn (klipp-runpod.test.ts);
                     vägväljaren på påhittade rader (vagvaljare.test.ts); spelets ordnare mot schemat och hela rundor
                     genom spelmotorn (spelordnare.test.ts); kortlagrets klipp och filnamn (kortlager.test.ts)
  .env.local         Casinots Runway-nyckel (RUNWAY_API_KEY), utanför Git
  .env.scoutgaming   Scoutgamings Runway-nyckel i huvudkopian, utanför Git
```

Kommandona körs från repots rot. Allt räknas från roten, ur filernas egen plats: en anropsfils `"$file:<sökväg>"` är
densamma var kommandot än skrivs (också genom en länk eller en junction), och liggaren och fullmakten är huvudkopians
också i en arbetskopia. `../personen/ny_dealer.py` skriver anropen för en persons film (steg 5–6) och kör
efterarbetet (steg 7).

## Det betalda anropet

Till Runway går exakt det anropsfilen säger: text, modell, längd och format, bilderna och ibland en referensfilm.
Anropet är en fil `{name, what, endpoint, body, expectCredits}`, där en fil i `body` skrivs `"$file:<sökväg från
repots rot>"`. `node filmen/runway-api.ts preview <anrop.json>` kontrollerar lokala filer, filmens verkliga längd, pris och om namnet redan står i liggaren. `node filmen/runway-api.ts place <anrop.json>` lägger anropet, `collect <namn> <fil>` hämtar det
levererade (flera bilder eller filmer: `<fil>`, `<namn>-2.<ändelse>` …), `task <namn>` frågar om läget och `org` om
saldot (de två sista gratis).

- **Anropsfilen** litar klienten inte på. Raden i liggaren byggs av de fem fälten (och `inputSeconds`); en fil som
  sätter något programmet själv skriver (`jakob`, `error`, `cost`, `taskId`, `status` …) vägras, och annat i filen
  (`ut`, `efter`) är skrivarens egna anteckningar. `endpoint` är en av Runways adresser som pristabellen gäller för
  (`PRICED_ENDPOINTS` i `fullmakt.ts`), och nyckeln går aldrig till en annan värd än Runways.
- **Det som skickas** är filer som verkligen ligger i ett prov (`domen/prov/`) eller i en persons mappar
  (`personen/bilder/`, `personen/korningar/`; `SENDABLE` i `runway-api.ts`): en bild (PNG, JPEG, WebP, känd på sina
  första byte) eller en film, som klienten mäter med ffprobe innan något laddas upp, vad filen än heter. Platsen avgörs
  på disken av `../lagret/may-leave.ts`, samma prövning som för den externa granskaren: filmen av livebordet och allt
  ur den (en mapp `live-bj` var som helst i vägen), hans foton (`private/`), en nyckelfil, en hård länk och allt annat i
  repot vägras, också genom en länk, en junction eller `..`, och också med hans ja. En adress (`https://`,
  `runway://`, `data:`, också med blanktecken runt), och i fälten som bär bilder och filmer allt som inte är en fil,
  vägras, liksom allt vars namn börjar med punkt (`.env.local`, `.git`, `.runtime`). `inputSeconds` i en anropsfil är
  skrivarens egen uppgift om filmernas längd: den kan höja priset, aldrig sänka det som mättes.
- **Runways svar** litar klienten inte heller på. En uppladdning utan `runway://`-adress, eller till en adress som inte
  är https, lägger inget anrop. En leverans som inte är en https-adress hämtas inte: anropet står då som MISSLYCKAD och
  räknas som lagt. Ett svar som inte är ett uppdrag ger ett fel i ord, och en fråga med nyckeln följer ingen
  omdirigering. Kostnaden i liggaren (`cost`) är Runways eget tal om vad det drog, eller ingen; aldrig saldots
  skillnad, som räknade in andra anrop och blev för låg eller negativ när potten fylldes på.
- **Liggaren** `.runtime/runway-api/ledger.json` (i huvudkopians rot) har anropet innan det skickas, och ett namn tas
  en enda gång. Den är en: en arbetskopia gjord med `git worktree` läser, skriver och låser huvudkopians (`ledgerHome`
  i `liggare.ts`), så dygnet och namnen är gemensamma. Ett anrop utan svar är OSÄKERT och skickas aldrig igen, och
  detsamma gäller ett som Runway svarade på utan att säga om det gick (5xx, eller 200 utan uppdrags-ID): båda räknas
  i agenternas dygn. Bara Runways eget nej (4xx) räknas som inte lagt; ett som vägras före sändningen skriver inget.
  En liggare som inte går att läsa ger ett fel i ord och tas aldrig som tom.
- **Reglerna** står i `fullmakt.json` (huvudkopians, också för ett anrop från en arbetskopia) och räknas av
  `fullmakt.ts`: strömbrytaren, taket per anrop, saldots golv, fullmakten (en agent själv högst `askAbove` och inom
  `perDayCredits` per dygn, räknat ur liggaren med varje anrop till minst priset det lades för; större på hans ja med
  `--jakob`) och pristabellen. Taken hålls mot värsta fallet: tabellen har Runways listpris utan rabatt, en film som
  görs om räknas per påbörjad sekund, och ett anrop som ber om flera bilder eller filmer (`outputCount`) kostar så
  många gånger priset. Golvet hålls under liggarens lås, mot det andra anrop på väg kan dra. Ett anrop vägras om det
  säger mindre än tabellens pris, om dess modell saknar rad, om det har ett fält som tabellen inte vet vad det kostar
  (`BODY_FIELDS` i `fullmakt.ts`), eller om det skickar en film som raden inte prissätter eller som inte går att mäta.
  Passar flera rader gäller den dyraste, och går reglerna inte att läsa läggs inget. `ny_dealer.py` prissätter sina
  anrop ur samma rader.
- **Beställ** i studion visar liggaren (`betalda-anrop.ts`): anropen med konto, pris och dag (liggarens kostnad när den finns,
  annars priset anropet lades för), senaste avlästa saldo med kontonamn och agenternas gemensamma dygnsram, med samma räkning som klienten. Vägen läser
  bara, och varken task-id, anropets innehåll eller hans ord lämnar servern.
- **Kontot** väljs före kommandot med `--profil scoutgaming` för Scoutgaming. Förvalet är Casino.
  Nyckelfiler och gemensam liggare beskrivs i [filmens regler](AGENTS.md).

## Filmregistret

`bibliotek/<person>/<kamera>.json` är biblioteket över en persons filmer från en kamera, med personen och kameran som
`../personen/korningar/` och klippen heter dem (`viktor-berg`, `plats4`), en registerrad per textrad. En rad är ett
**original** (en betald film från Runway: filen, dess sha256, liggarens order, krediterna, dockinspelningen och tagningen
den gjordes efter, bildtakten, filmens klass, `modell` och `hojd` (vilken modell och hur många bildpunkter hög), och
`styrd`: om dockans film styrde rörelsen eller bara ankarbilderna), en **ankarbild** (en betald bild för ett ankare, med
bordets läge, och när `../personen/ny_dealer.py --till-biblioteket` sparade den `docka`, dockans ruta som bilden gjordes
efter, i en fil bredvid, och `min`, grundminen; en beställning tar bilden när dockans ruta i ankaret är densamma, och
`sparaAnkarbild` skriver raden) eller ett **klipp** (en
bit av ett original: hur det skrivs i rörelseschemat, `GIV A2M>A3P4C1`, bordet i bilden före och efter, originalets och
dockans rutor, rörelsefilen och dess märke, grannen när skarven bara håller mot just den, efterarbetet, och hans val:
förvalet är klippet som spelas för sin sekvens, en variant är en alternativ tagning som sparas, bort är ett klipp han
har valt bort (det spelas aldrig, men raden står kvar), och ingen städning tar ett förval eller en variant
(`valjKlipp` skriver valet, och `sekvenser` ger klippen per sekvens). Där han inte har valt något förval ger `sekvenser`
ett automatiskt (`spelas`, `automatiskt`, `osakert`), räknat när registret läses och aldrig skrivet: aldrig ett klipp han
har valt bort, och i tur och ordning efter Inte bra sist, gjort efter dagens rörelse, hans Bra, det nyaste originalet och
den utskurna filen i dagens version (`forvalsordning` i `../lagret/filmregister.ts`). En **sekvens** är det som måste vara
lika för att två klipp ska gå att byta mot varandra (`sekvensAv`): hur klippet skrivs, källan där ett ankare är ett per
källa (Danilos väg till handbytet är ingen tagning av Frasses), det filmen själv visar utöver det (ett kort
klippet lägger som skrivningen inte nämner, korten i slasken, markerna) och filmens klass. Kort som bara ligger på
bordet hör inte dit, för filmen spelas utan dem (`utan-liggande-kort`); bara i insamlingen, där korten är kvar i
filmen, hör hela bordet före till sekvensen. En film av en annan klass (4K, en annan modell) blir därför aldrig
variant till ett klipp i den vanliga klassen (Jakob 2026-12-03); en film ur enbart ankarbilder i samma modell och
upplösning kan bli det, och dess klipp har ingen rörelsefil, inget märke och inga dockrutor. Ett klipp kan ha ett
`namn`, hans eget ("tveksam"). Originalen
och ankarbilderna ligger i Git i `bibliotek/<person>/<kamera>/`, en fil per rad med radens id som namn: de är betalda
och går inte att göra om. Hans omdöme står som numret på hans anteckning. Läs registret med
`lasFilmregister(person, kamera)` i `../lagret/filmregister.ts`, som också säger om varje klipp är aktuellt (rörelsen är
densamma i dag som när filmen gjordes) och vad som inte håller; skriv det bara med `skrivFilmregister`, som prövar det
mot rörelseschemat och skriver under lagrets lås.

Ett klipp skärs ur originalet efter sin rad med `klipp.ts` och ligger utanför Git i `klipp/<person>/<kamera>/`, med
radens id som namn och snedstrecket som två bindestreck (`runda56-1191-1741--037-till-skon.mp4`); klippraden pekar
inte på någon fil. Snittet är bildexakt: originalets rutor första till sista, båda
med, så att två klipp i följd delar skarvrutan och den är samma bild i båda. Ett klipp görs i steg, en fil per steg:
snittet, radens eget efterarbete när raden säger ett (`…tom-slask-2.mp4`), och den variant som den som spelar ber om för
hela listan (`…utskuren-1.webm`). Efterarbetena står vid namn och version i `EFTERARBETEN` i `klipp.ts`; ett som saknas
där görs inte, och raden säger det. Bredvid varje fil ligger dess nyckel (`<fil>.nyckel`): originalets sha256,
rutorna, bildtakten, stegen och skärningens version. En fil vars nyckel stämmer med raden lämnas, annars görs den om,
så ett klipp sparas aldrig för hand.

| Kommando | Gör |
| --- | --- |
| `node filmen/klipp.ts <person> <kamera> [id …]` | skär de klipprader som saknas (utan id: alla), ett i taget, och säger vad som inte gick och varför |
| `… --variant <namn>` | gör varianten av dem (`utskuren`) |
| `… --spellista <namn>` | skriver `klipp/<person>/<kamera>/<namn>.spellista.json` som scenen spelar, bara när alla delar finns |
| `… --laget` | gör ingenting: säger hur många klipp som är färdiga med en nyckel som duger, och från vilket steg resten skulle göras; så prövas filer som gjorts på en hyrd maskin |

Scenen gör samma sak med `spellista(person, kamera, namn, ider, {variant})` innan något spelas, och `forbered` säger
vad som är klart och vad som inte gick.

### Spelets ordnare

`spelordnare.ts` gör ett steg av spelet till det dealern gör. `ropAv(händelser)` läser spelmotorns händelser
(`../spelmotorn/`) och ropar som schemat skriver det: `GIV P4`, `GIV D`, `SPELARENS TUR P6`, `DEALERNS TUR`,
`AVSLUT P4 ut`, `AVSLUT`, `INSATSER`. `ordnare(katalog).ordna(rop, står, vilar, finns)` lägger till vägarna emellan (REDO,
TILLBAKA, VILA), från ankaret där dealern står till det där spelet väntar (A1S på insatserna, A1V på en spelare, A1 på
insamlingen). Nodträdet är schemat självt, läst på ett ställe (`../dockan/rorelseschema.ts`: skrivningen, ankarena,
stegen med stadium och vägsökningen): vägen väljs kortast, hellre över steg som har klipp (`finns`). Det spelet ber om och schemat saknar står i `saknas`.

Ett steg som börjar och slutar i samma ankare känns inte igen på ankarena: VILA, DEALERNS TUR och AVSLUT P4 ut är alla
A1>A1, och dealerns kort 2–7 skrivs alla GIV A2.3>A2.3. `kravFor(steg, stadier)` ger vägväljaren regeln (`krav`) som
kräver rätt stadium, plats, riktning och lagt kort för sådana steg. Dealerns kort 2–7 hålls isär av bordet före och
efter i registret; ett klipp med korten som lager (utan bord) går därför inte att välja för dem förrän skrivningen
säger kortet.

`node filmen/spelgranskning.ts <person> <kamera> [--rundor 400] [--json]` prövar en persons klipp: varje rop för sig, och
spelade rundor genom motorn på fröade skor, med stegen som saknar klipp i ordning efter hur ofta de behövs.

### Kortlagret

Kortets valör ligger inte i filmen: spelet ritar kortet självt, under dealerns utskurna film (Jakob 2026-12-03). För ett
klipp där ett kort läggs eller vänds med framsidan upp gör `node filmen/kortlager.ts <person> <kamera> (--plats 4 | --alla |
--id <klipp>)` två filer bredvid klippets utskurna film (`klipp/<person>/<kamera>/`, utanför Git):

- `<klipp>.kortlager-<version>.webm`: dealern utskuren som vanligt, men utan filmens eget kort i rutorna där framsidan
  syns. Fingrarna som ligger över kortet är kvar, och tummens skugga på kortet ligger i filmen som skuggan på filten.
- `<klipp>.kortlager-<version>.kortspar.json`: kortets fyra hörn i bilden för varje sådan ruta (flera lägen i en ruta där
  kortet rör sig, som ritade med lika vikt ger rörelseoskärpan), och läget där klippet slutar.

Båda skrivs av `efterarbete/lagg-pa-bord.ts --utskuren --docka <rörelse> --takt <takt> --kortspar <fil>`: kortets läge är
dockans, flyttat dit filmens eget kort ligger (inom 1–2 mm där filmen följer dockan). Den som ritar bordet, de liggande
korten, kortet på spårets hörn och sedan filmen ovanpå får samma bild som när verktyget ritar kortet självt, vilken valör
det än är, och filmen görs en gång per klipp. Ingenting tolkas i webbläsaren, och bilden ritas när webbläsaren visar filmens
ruta, så kortet och filmen kan inte komma i otakt. Studions flik Spelet gör så (`../studion/sidor/lib/spelbild.ts`).

Det som inte ingår: medan kortet visar ryggen (ur skon, i handen, dealerns dolda kort) är filmens egen röda rygg kortet,
och ett annat ryggmotiv kräver att de rutorna görs om. Insamlingen har filmens egna kort. Ett klipp ur en film gjord ur
enbart ankarbilder har ingen rörelse att följa och får inget kortlager.

### Vägväljaren

`valjVag(ankare, rader, {klass, valda, krav})` i `vagvaljare.ts` tar en väg genom dealerns ankare (`['A1', 'A2.3', 'A2M',
'A3P4C1']`) och registrets rader som `lasFilmregister` ger dem, och säger vilka klipp som spelar vägen. Den är ren: den
läser ingen disk, så att scenens kontrollplatta (genom `GET /api/klipp/vag`, `../studion/server/klipp-routes.ts`) och
spelets ordnare frågar samma sak.

- **Stegen:** för varje steg bitarna som börjar där, ett klipp vars ankare står i vägen i samma följd (ett klipp kan gå
  flera steg, `GIV A2.3>A2M>A3P1C1`), med registrets sekvenser (`sekvenser`): klassen, förvalet och om det är hans eget,
  varianterna, de oklassade och de bortvalda. `satt` säger hur många sätt vägen kan täckas på.
- **Förslaget** (`delar`) väljs för hela vägen på en gång: ett klipp som den som frågar har valt vid sitt index i vägen
  (`valda`), annars förvalet, ett aktuellt utskuret oklassat, en utskuren variant och sist ett utskuret oklassat efter en
  äldre rörelse; färre skarvar före fler, och det utskurna som i dag före en äldre version. Det håller källan vid
  handbytet och dealerns första kort (A2M, A3DC1), en bunden granne, korten i handen och i slasken (och på filten där
  filmen behåller sina liggande kort) och en klass i taget; `klass` begränsar förslaget till en klass. Ett bortvalt
  väljs aldrig, och ett steg som inget klipp kan spela blir en lucka.
- **Skarvarna och det som saknas** står i ord (`skarvar`, `saknas`): "Vid A2M byts källan från Frasse till Danilo",
  "Inget klipp går från A2M till A3P5C2".

### Klippen på en hyrd maskin

`klipp-runpod.ts` gör samma kedja på en hyrd maskin hos RunPod med flera arbetare samtidigt (förvalt åtta, alla klipp
ur ett original hos samma arbetare) och tar hem filerna med sina nycklar. Maskinen klonar det publika repot vid en
commit som GitHub har och läser kod, register och original ur sin egen klon; härifrån går bara beställningen (med
commiten, repots adress och körningens hemlighet) och uppdraget (person, kamera, variant och id), aldrig en fil. Där
filerna klippen görs av skiljer sig här från commiten sägs det innan något hyrs. Hemma prövas varje fil mot manifestet
(sha256) och varje nyckel mot registret här, och flyttas in under `klipp.ts` lås; en fil vars nyckel redan säger samma
sak ersätts inte. Maskinen är processorkärnor, inget grafikkort när det finns en processormaskin under taket: högst
0,60 USD i timmen, 240 minuter och 3 USD per körning, dygnstaket och en maskin i taget delas med
`../live-bj/verktyg/sam_runpod.ts` (`runpod.ts`). Körningens mapp är `../slask/filmen/<körning>/`. Maskinen förstörs
av körningen när den är klar, vid tidsgränsen och när något faller, och den förstör sig också själv, så att det inte
hänger på att datorn här är vaken: en klocka i startkommandot vid tidsgränsen, och tjänsten efter 10 minuter utan
kontakt. Första riktiga körningen 2026-12-03: 233 klipp, 46 minuter, 0,31 USD. Att hyra kostar: rotens `AGENTS.md`,
regel 1. **Strömbrytaren** står i `fullmakt.json`, blocket `runpod`: `enabled` false gör att inget verktyg hyr en
maskin, och `maxPerHour` är det högsta en maskin får kosta i timmen, vad `--hogst-per-timme` än säger. Bara Jakob
ändrar de två.

| Kommando | Gör |
| --- | --- |
| `node filmen/klipp-runpod.ts kor <person> <kamera> [id …] --variant <namn> --torr` | allt utom hyrningen: commiten, filerna som skiljer, arbetarna, det som skulle skickas, maskinen och vad den kostar som mest |
| `node filmen/klipp-runpod.ts kor <person> <kamera> [id …] --variant <namn>` | hyr, gör klippen, tar hem dem och förstör maskinen (`--arbetare`, `--commit`, `--hogst-per-timme`, `--minuter`, `--tak`) |
| `node filmen/klipp-runpod.ts lage <körning>` | vad maskinen gör nu (gratis: frågar maskinens egen tjänst) |
| `node filmen/klipp-runpod.ts hamta <körning> [--nu]` | när `kor` stannade: tar hem det som är klart, flyttar in det och förstör maskinen |
| `node filmen/klipp-runpod.ts stang <körning>` | förstör körningens maskin om den finns kvar, och stänger den i liggarna |

## Kortet i filmen

Kortet är ett verkligt kort (`CARD` i `../standarden/space.ts`), med rygg och framsidor ur kortatlasen i
`../dockan/bygge/modeller/bord/kort/`. I dockans film är kortet ett spårkort (gul rygg, röd med vit kant med
`--rygg rod`; vit framsida med turkos ram och märke), så att filmmodellen ser det och efterarbetet hittar det.
Efterarbetet byter det mot vårt eget kort ur dockans tal genom livebordets kamera, med valören
(`efterarbete/lagg-pa-bord.ts --docka`, `--valor H7`).

Görs ett tal igen: Scoutgamings renderer har ett avsiktligt lås som vi inte går förbi, och munnen görs av en egen
körare ur öppen källkod, aldrig med en köpt läppmodell.

[Viktors personfilmer och nästa förberedda beställning](VIKTOR.md).
