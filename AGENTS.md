# casino

Jakobs repo för en studio som framställer blackjackdealrar: en docka spelar rörelser som är mätta ur film av riktiga
dealrar, filmas, och blir film av en person. Publikt på `github.com/Jakeminator123/casino`. Jakob äger allt här och är
inte programmerare: svara på svenska, slutsatsen först, och förklara val i vanliga ord.

Filen gäller i hela repot och i alla verktyg (`CLAUDE.md` importerar den bara); skicka med den i ett anrop direkt mot
en modells API. Läs `PROJEKTET.md` (vad projektet är till för) och `STATUS.md` (läget, nästa steg och
det som väntar på honom) innan du börjar. En sak står på ett ställe: reglerna här, hur han vill att det ska se ut i
`domen/DOMAR.md`, ett arbetsmoment i sin skill (`.claude/skills/`), en mapps karta och kommandon i dess README.

**Reglerna och dokumenten ändrar du själv** (Jakob 2026-12-02: "det är som att ni inte får ändra dem ... men jag vill
just det"): korta, slå ihop, skriv om och ta bort, också i den här filen, när något har vuxit, står dubbelt eller
hindrar arbetet, och säg efteråt vad du ändrade. Bara de fyra hårda reglerna nedan ändras på hans ord.

## Orden

Ett ord har en betydelse, i kod, data, filnamn och svar.

| Ord | Betyder |
| --- | --- |
| källa | En riktig dealer i filmen av livebordet: Danilo (ung och smal) och Frasse (med skägg). Ingen docka. |
| grunddockan | Den enda dockan (`grund`): ett skelett, en kropp och hela rörelsesamlingen. |
| persondocka | Grunddockan skalad efter en persons mått. Den ärver alla rörelser. |
| rörelse | Ett förlopp mellan två ankare; filen säger källan och om rörelsen är äkta eller riktad om. |
| ankare | En ställning där en bild kan tas och som klipp börjar och slutar i, också kallad nod: A1 (vilan), A1S och A1V (vilan under insatserna och medan spelarna väljer), A2.3 (vid skon), A2M (handbytet, ett per källa), A3PnCm (kort m på plats n), A3DCm (dealerns kort m). |
| ankarbild | Bilden av en person i ett ankare, gjord av en bildmodell ur personens utseende och personens dockas ruta i ankaret. Betald, en per ankare, person och kamera. Dockans egen ruta i ett ankare är ingen ankarbild: den räknas fram när den behövs, ur grunddockan som referens och ur personens docka inför en beställning (Jakob 2026-12-02). |
| stadium | Det dealern håller på med: VILA, INSATSER, REDO, GIV, TILLBAKA, SPELARENS TUR, DEALERNS TUR, AVSLUT. Ett klipp skrivs som stadium och två ankare, `GIV A2M>A3P4C1`; hela regeln står i `dockan/rorelsekatalog.json` (begreppet skrivs). |
| variant | En alternativ tagning av samma sekvens (samma stadium och ankare) som förvalet: en rörelse, en inspelning eller ett klipp. Förvalet är det som spelas, varianten sparas bredvid. Ingen städning tar en variant; vad som är förval, variant eller ska bort bestämmer han (Jakob 2026-12-02). Kort som bara ligger på bordet skiljer inte två klipp åt (filmen spelas utan dem); en film av en annan klass (modell och upplösning) är aldrig variant till ett klipp av en annan (Jakob 2026-12-03). |
| kamera | Ett läge, en riktning och en lins. Livebordets är mätt, de sex vid spelarnas platser räknade ur den. |
| inspelning | Dockans egen film av en rörelse genom en kamera. |
| film | En framställd film av en person, gjord efter en inspelning. Ett lagt anrop är ingen film. |
| prov | Det som väntar på hans bedömning, med sina original (`domen/prov/<namn>/`). |
| bedömning | Hans ord om ett prov eller en film: Bra eller Inte bra, och det han skriver. En granskares ord är märkt som inte hans. |

- **Höger och vänster är dealerns egna:** skon står vid hans vänster, och i bilden från spelarnas sida är hans vänster
  till höger. Det som räknas från den som tittar skrivs ut ("i bilden"). I koden är +x dealerns vänster, +y upp från
  filten och +z fram mot spelarna. Ett kort ligger plant eller står på högkant.
- **Platserna:** 0 är dealern (`D` i kod och data), 1 är närmast skon, sedan runt till 7 vid hans höger. Det som
  skrevs före 2026-11-29 räknar från bildens vänster: plats n där är 8 − n nu.

## Mapparna

| Mapp | Vad det är |
| --- | --- |
| `studion/` | Studion i webbläsaren, ingången till allt: sidorna (`sidor/`) och servern (`server/`). |
| `scenen/` | 3D-scenen: bordet, skon och rummet i 3D, där duk, rum och ljus byts, och hans sparade utseenden. |
| `standarden/` | Måtten och formaten som allt annat läser: livebordet, kortet, kortplatserna, kamerorna, grundljuset, bilden och bildtakten (dockans film till filmmodellen i 24/s), med utskriften `MATT.md`; formaten står i dess README. |
| `dockan/` | Grunddockan: kroppen i kod (`kropp/`), rörelserna (`rorelser/`), rörelseschemat (`rorelsekatalog.json`), editorn där hon spelar och filmas, verktygen, och bygget i Blender av dockan, bordet och stolen (`bygge/`, med modellerna i `bygge/modeller/`, i Git). |
| `personen/` | Vägen från bilder av en person till en persondocka, med ett kommando: `python personen/ny_dealer.py <person>`. |
| `filmen/` | Metoden för en film (`METODEN.md`), det betalda anropet till Runway (`runway-api.ts`), liggaren, fullmakten (`fullmakt.json`), filmbiblioteket (`bibliotek/`: Runways original, ankarbilderna och filmregistret per person och kamera, i Git), skärningen av klipp ur dem (`klipp.ts`, till `klipp/`, utanför Git) och efterarbetet (`efterarbete/`). |
| `domen/` | `DOMAR.md` (hur han vill att det ska se ut), proven (`prov/`), hans anteckningar, Beslut och domarens verktyg. |
| `spelmotorn/` | Blackjackspelets regler, sko och saldo: Scoutgamings regelkärna (Renders `croupier-v3`), fristående, läser inget annat i repot. Studions flik Spelet spelar med den; `filmen/spelordnare.ts` gör dess händelser till steg genom ankarena. |
| `lagret/` | Kartan över det som lagras utanför Git (`karta.ts`), det enda sättet att radera (`radera.ts`), kopian till en disk och hem (`kopia.ts`), och filmregistrets form, läsare och skrivare (`filmregister.ts`). |
| `live-bj/` | Mätningen av källorna ur filmen, och Python-miljön (`python/`). Bara talen (`data/`) och verktygen går in i Git. |

Varje mapp har en README; en mapps egen `AGENTS.md` har bara det som gäller där (`studion/`: servern och bygget,
`filmen/`: pengarna). Verktygens eget på datorn (liggare, kvitton, loggar, lås) ligger i
`.runtime/` i repots rot, utanför Git.

## Fyra hårda regler

Bara de här är regler. Allt annat i repot är arbetssätt och får ändras när det hindrar.

1. **Pengar och nätet.** Ett betalt anrop (Runway, Meshy, OpenAI, RunPod) inom sin ram lägger agenten själv, och säger
   efteråt vad det kostade (Jakob 2026-12-02: "Lösgör regeln väldigt mycket ang köp"). Över ramen, och för en tjänst
   utan ram, krävs hans ja i chatten: förbered anropen, säg kostnaden och vänta. Ramarna: fullmakten för anropen till
   Runway (`filmen/AGENTS.md`, talen i `filmen/fullmakt.json`), den externa granskaren högst 5 USD per tolv timmar
   (`domen/domare/extern-domare.ts`), RunPod högst 50 USD per dygn. Ingen deploy, uppladdning eller radering
   hos Vercel utan hans ord, ett ja per gång. Push till GitHub är ingen sådan publicering.
   När Jakob uttryckligen beställer en liten granskning i Cursor räcker beställningen i chatten. Tre Grok-granskningar
   med en uppskattad sammanlagd modellkostnad omkring 0,38 USD är hans exempel. Vid väsentligt större kostnad frågar vi.
2. **Hemligheter.** Nycklar står bara i en `.env` som Git ignorerar. En agent läser dem inte, skriver aldrig ut dem
   och lägger dem aldrig i en annan fil.
3. **Riktiga människor.** Filmen av livebordet och allt ur den (rutor, ark, jämförelser) och hans egna foton
   (`private/`) går aldrig in i Git, ett prov eller `assets/`, kopieras och flyttas inte, och lämnar inte datorn utan
   hans ord. Det vi tar ur filmen är mått och rörelse i tal, aldrig en verklig persons utseende.
4. **Det som används och är bra raderas inte:** det han har godkänt eller valt, och det ett bygge behöver. Allt annat
   får skrivas över och tas bort, också betald media.

## Så arbetar vi

- **Bestäm själv, och säg det efteråt** (Jakob 2026-11-29: "Ta egna beslut utifrån DITT omdöme"). Kod, mått,
  byggskript, rörelser och dokument ändras utan att fråga. Ett beslut som går emot något han har sagt får en rad under
  "Väntar på Jakob" i `STATUS.md`, så att han kan säga nej. En regel eller ett äldre ord som låser fel ger vika.
- **Rätta orsaken** där felet uppstår, inte med en lösning ovanpå, en ny spärr eller en ny regel.
- **Titta själv och visa resultatet.** Den som gjort filmen spelar upp den i normal fart och tittar närmare där
  något ser fel ut. Visa resultatet i chatten och länka till Granska. Jakob svarar normalt i chatten. Ta hans ord där som
  bedömning och spara citatet med `proof-notes.ts --chatt` när det gäller ett prov. Han kan också svara direkt i Granska.
  Beslut är till för en separat fråga som kräver ett val. En extra bedömning görs på Jakobs begäran.
  Vad dealern gör avgörs av källan där den är mätt, hur det ska se ut av `domen/DOMAR.md`.
- **Ett prov är för hans öga, inte för koden** (Jakob 2026-12-02: "jag skulle vilja att kodändringar ska göras som
  vanligt"). En film eller bild av en docka, en person eller en rörelse, som bara går att bedöma genom att titta, läggs
  i ett prov. En ändring i kod, i studions sidor, i ett verktyg eller i ett dokument går till `main` efter den egna
  kontrollen och visas i chatten; den läggs aldrig som prov eller som en väntande PR för hans godkännande.
- **Måtten har en källa, koden** (`standarden/table-live.ts`, `standarden/space.ts` och `dockan/kropp/doll.ts`).
  Livebordet är den enda standarden; utseende läggs ovanpå. `standarden/MATT.md` skrivs av `node standarden/matt.ts`,
  aldrig för hand.
- **Git sköter agenten:** committa dina egna filer med vad och varför, och pusha till `main`; ingen force-push och
  ingen `--no-verify`. Kontrollen före push (`node .githooks/check.ts`, `--install` en gång per utcheckning) stoppar
  hemligheter, media utanför sina mappar, tung text och sökvägar till en viss dator, prövar utskriften `MATT.md` och kör
  testerna (`npm test` i roten) på en ren kopia; är den röd rättas orsaken. Dockans tunga test (en hel persons samling,
  flera minuter) körs bara när det det läser har ändrats sedan det senast gick igenom (Jakob 2026-12-03: "väldigt
  sällan, eller smartare"); ändrar du dockan, kör det i förväg med `node .githooks/check.ts --tunga-testet` när datorn
  är ledig, så hoppar pushen över det. En annan push tar omkring en minut.
- **Det som används och är bra ligger i Git, också media** (Jakob 2026-12-02): dockan, bordet, stolen, det bordet
  byggs av, scenens bilder, och Runways betalda original och ankarbilder i filmbiblioteket
  (`filmen/bibliotek/<person>/<kamera>/`, med registret bredvid). En mapp öppnas för media med en rad sist i
  `.gitignore` (`!/<mapp>/**`, högst 50 MB per fil), aldrig `live-bj/` eller `private/`. Utanför Git ligger det som går
  att göra om (dockans inspelningar, klippen som skärs ur originalen) och det som väntar på hans ord (proven). Det köpta
  kortspelspaketet går aldrig in. Ett register i Git pekar aldrig in i ett prov eller slasken.
- **Den stationära datorn är hemmet** (Jakob 2026-12-05): det som ligger utanför Git bor där, och betalda anrop läggs
  där (liggaren och dygnets tak är datorns). En annan dator arbetar genom Git; det den gör utanför Git förs hem, och
  hemmet säkerhetskopieras till en disk, med `node lagret/kopia.ts` (`--fran` tar hem).
- **Tester** skrivs för det som ska bestå (publiceringsskyddet, registren, de betalda anropen, kontrakten mellan
  mapparna). Ett rött test som inte skyddar något sådant tas bort; säg vilket.
- **Städa i samma steg:** ta bort det ändringen gjorde överflödigt och rätta dokumenten den gjorde fel. Dokumenten
  beskriver det som gäller nu; historien står i Git. Ett register pekar bara på det som finns. `STATUS.md` (högst 120
  rader) och den här filen (högst 150) håller sig korta av sig själva: kontrollen före push stoppar en längre, så den
  som lägger till en rad tar bort en som inte längre gäller. `STATUS.md` har bara det som väntar, pågår eller är trasigt.
- **Det som är bra sparas, resten går** (Jakob 2026-11-30). Arbetsfiler ligger i `slask/<mapp>/<uppgift>/` och tas bort
  när arbetet är klart (`node slask/slask.ts klar <mapp>/<uppgift>`); det som glöms går av sig självt efter tre dygn. Det
  han ska se ligger i ett prov tills han har svarat: Bra stannar, Inte bra går när ersättaren visas. Det som räknas fram
  (inspelningar, utskrifter) görs om när det det bygger på ändras, och sparas inte för hand. Annat raderas med
  `node lagret/radera.ts <sak>`.
- **Sökningen:** `.ignore` döljer maskindata som Git har, så en tom sökträff betyder inte att filen saknas.

## Flera chattar och underagenter

- **Allt lever på `main`,** också dockan: modellerna (`dockan/bygge/modeller/`), kroppen, rörelserna och schemat. Det
  finns ingen gren som bär dockan eller någon annan del. En gren är en chatts tillfälliga arbetskopia: den förs in eller
  tas bort när arbetet är klart. Ett förslag som inte förs in men ska sparas blir en tagg (`forslag/<namn>`), inte en gren.
- Återanvänd chattens arbetskopia för arbete i följd. Flera som skriver samtidigt använder varsin gren och arbetskopia.
  Den som bara granskar kan läsa samma filer. Studion visar huvudkopian på `main`.
- Läs diffen och för in den färdiga grenen med dess historik när hela ändringen hör ihop. Plocka enskilda commits om
  grenen innehåller blandat arbete. Pusha de valda ändringarna samlat till `main` och kontrollera att GitHub har samma commit.
- Arkivera chattens färdiga kopior efter kontroll av lokalt arbete, inspelningar och prov som Git inte har.
  En kopia med unikt material kan kopplas loss från sidopanelen och stå kvar på disk. Skriv var materialet finns i överlämningen.
- En genererad samling (rörelsefilerna) slås aldrig ihop för hand: koden slås ihop, och filerna byggs om ur den
  (`node dockan/verktyg/lyft-till-docka.ts --alla`).
- Blender och headless Chrome körs en i taget; verktygen tar själva ett lås som alla arbetskopior delar
  (`studion/verktyg/se-sidor.ts`). Rör aldrig ett Blender-fönster som redan är öppet.
