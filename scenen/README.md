# scenen

3D-scenen: bordet, skon, lådan och rummet i 3D, sedda genom livebordets kamera, där duk, rum och ljus byts. Studions
sida Scenen visar den i en ram. Måtten läser den ur `../standarden/`; här ändras bara utseendet.

```
scenen/
  index.html         3D-sidan, adressen /scenen/ på studions server
  sida.ts            sidan: reglagen och det som läses ur adressen
  scen.ts            scenen själv (createScene, SceneState, DEFAULTS)
  bord.ts  mugghallare.ts  sko-och-lada.ts      bordet med rullen och mugghållarna, skon och lådan
  rum.ts  spelhall.ts  rumsbyte.ts  rok.ts      360°-rummen, den byggda spelhallen, bytet mellan rum, röken
  ljus.ts  film.ts  geometri.ts                 ljuset, filmlagret, kameran och bordets geometri ur standarden
  spellista.ts       en sekvens av utskurna klipp: spellistan läst tolerant, vad ett klipp visar i ord, skarvarna
  kontrollplatta.ts  kontrollplattan i panelen: ankarna, en väg genom dem och klippen per steg, spelad som en sekvens
  nycklar.ts         registret över scenens nycklar: reglagen och gränserna, märkta D (utseendet) eller U (kalibrering),
                     och sidans egna ord i adressen (dealer, sekvens)
  utseenden.ts       reglerna för ett sparat utseende; spara-utseende.ts är lagret som skriver dem (/api/scene-presets)
  utseenden/         basgrund.json (följer med, skrivs aldrig över), casino.json (hans) och det han sparar
  rum.json           registret över rummen: varje bild med SHA-256 och varifrån den kom, varje rums horisont och grundljus;
                     material.json bordets kartor, var och en med källa, licens och SHA-256
  rumsljus.ts        räknar ut rummens grundljus och skriver dem i rum.json (Node, ingen modul för sidan)
  dealerns-ljus.ts   mäter ljuset på varje dealer i filmbibliotekets original (Node, ingen modul för sidan);
                     dealerns-ljus.json är mätningen, som sidan läser
  media/             bilderna och filmerna (rooms/, thumbs/, materials/, panorama-*.jpg); i Git
  tester/            utseenden.test.ts (utseendena och adressen), bordet.test.ts (filten, golvet, rummets ögonhöjd och
                     horisonter, och kortplatserna),
                     filmlagret.test.ts (var filmen landar, rutorna, skarvarna och spellistan; kontrollplattans vägar
                     prövas i ../studion/tester/klipp.test.ts och vägen mellan två tryckta ankare i kontrollplatta.test.ts), rumsljus.test.ts
                     (rummens grundljus och rummets ljus på dealern), dealerns-ljus.test.ts (mätningen av dealern och vad rummet tar av den),
                     skannat.test.ts (de skannade ytorna och deras register, sömmarna, Dockans sko och låda),
                     skon.test.ts (den verkliga skon och lådan: måtten, skärkortet, plattorna och nyckeln)
```

Fristående TypeScript-moduler som webbläsaren läser direkt (typavskalade av servern), three.js 0.180.0 via
importkartan, ingen bundler. En adress är filens väg här: `/scenen/bord.js` är `bord.ts`, och sidan läser `rum.json`
och `media/…` räknat från sin egen mapp. En ny modul skrivs först in i `SCRIPTS` i
`../studion/server/adresser.ts`, sedan startas servern om, sist görs importen
(`../studion/tester/scenens-adresser.test.ts` håller det); bara de fjorton modulerna, sidan, `rum.json`,
`dealerns-ljus.json`, media och Dockans bordsmodell (`TABLE_MODEL_FILE`, en fil) lämnas ut.

- **Lagren**, bakifrån: rummet (`rum.json`), bordet och rekvisitan, filmlagret och ljuset. Bordet, skon och lådan lyses
  av grundljuset (`STANDARD.ljus` i `../standarden/standard.ts`, `baseLamps` i `ljus.ts`): dockstudions lampor, som dealern
  i filmen är lyst av, vid dockfilmens exponering; reglaget Grundljus av ger scenens eget varma ljus. Reflexerna kommer ur
  rummet, inga målade sken. Filmlagret (`film.ts`) projicerar en redan utskuren film från filmkameran på en upprätt yta vid
  dealerkanten och på filten. Utan vald dealer står bordet utan dealer.
- **Rummens grundljus:** varje rum har ett eget ljus i grundljusets form (`grundljus` i `rum.json`, de byggda rummens under
  `builtRooms`), uträknat av `node scenen/rumsljus.ts`: huvudljuset ur det ljusaste området som sfären visar det (dess håll
  och höjd, färg och andel av ljuset) som lampan som kastar skuggorna, resten som himmel och mark, och hela ljuset
  standardens gånger den nivå filmlagret ger dealern i rummet; de byggda rummens ur deras lampor. `om` säger det i ord.
  Verktyget görs om när en bild byts (ljuset nämner sin bilds SHA-256 i `bild`, och `rumsljus.test.ts` säger till) eller
  ett byggt rums lampor ändras; `--kolla` säger om registret stämmer. Dockstudion filmar i ett rums ljus med `?ljus=<rum>`
  (`../dockan/`). Scenen får ljuset med rummet ur `readRegister` (`grundljus`, och `builtLight` för de byggda): dealern tar
  det (nedan), men bordet lyses ännu med standardens. De byggda rummen har ingen bild att läsa nivån ur och är mörka (bakom
  dealern lika mörka som Las Vegas och Saloonen, mätt i scenens bild), så deras nivå är filmlagrets lägsta (`BYGGD_NIVA`).
- **Rummets ljus på dealern** (nyckeln `dealerRoom`, under Ljus; förval 1, hela): dealern är filmad i dockstudions ljus, och
  tar rummets: dess färg och nivå, så att ett mörkt rum tonar ned honom, och mer ljus på den sida rummets ljus kommer ifrån
  (Jakob 2026-12-03). Det rummet ger dealerns framsida och bildens två sidor är ett panoramarums ur dess bild (`roomGlow`,
  vid den nivå bilden ger, `pictureLevel`), ett byggt rums ur registret (`dealern` bredvid grundljuset, uträknat ur samma
  lampor av `rumsljus.ts`, vid grundljusets nivå, `lightLevel`); "Ljus i rummet" ändrar nivån i båda. Ljuset på sidorna tas
  ur rummets lampor och inte ur grundljuset, där resten av ljuset blir en himmel som är lika åt alla håll: 3D-salongens
  lampor står lika på båda sidor, Spelhallens ger bildens vänster 0,96 av dess höger, varmare till vänster och kallare till
  höger, men dess grundljus hade gett 0,43. `lightOnDealer` i `film.ts` gör av det en ton och nivå över filmen och
  en mjuk skillnad från bildens vänster till dess höger, inom `DEALER_LIGHT` (färgen högst 12 % från grått, en sida högst
  20 % från 1, nivån 0,78–1,1). Sidorna är rummets egen vänster mot dess höger: studions lampor ger dealerns två sidor nästan
  samma ljus (vänstern 1,08 av högern), och Viktors filmer mäter lika (`dealerns-ljus.json`, 1,00).
- **Dealern** väljs i gruppen Dealer, först i panelen: vem (en person eller en docka) och vilken sekvens. Det som finns
  är de utskurna sekvenserna på datorn, `../filmen/klipp/<vem>/<kamera>/<namn>.spellista.json` med sina klipp bredvid
  (utanför Git), och bara de vars `efterarbete` är `utskuren`; de gröna snitten i samma mappar visas inte. Servern listar
  dem (`GET /api/klipp`, `../studion/server/klipp-routes.ts`) och lämnar ut spellistan och dess filmer, bara `.webm` och
  `.mp4`. Namnen är som man säger dem: en person vid förnamn (Viktor), en docka som Grunddockan eller Viktors docka. Bara
  sekvenser från scenens kamera (`plats4`, livebordets) erbjuds. Adressen kan välja: `/scenen/?dealer=viktor-berg&sekvens=<namn>`
  (`PAGE_WORDS` i `nycklar.ts`). Raden överst säger vad som syns ("Kort 1 till plats 4 · GIV A2M>A3P4C1"), och ett klipp
  som saknas, inte går att spela, har en annan bildform än kameran eller är gjort före dagens rörelse, och vad en
  spellista saknar.
- **Kontrollplattan** (`kontrollplatta.ts`, gruppen Kontrollplatta under Dealer, går att fälla ihop): dealerns ankare
  utlagda efter var handen är (vilorna, skon och handbytet, kortplatserna som ett rutnät med plats 1 vid skon till höger
  som i bilden, dealerns egna kort, korten som tas upp). Bara ankare som något klipp går genom går att trycka på, och de
  ett klipp går vidare till från vägens sista ankare är märkta. Vägen knappas in i tur och ordning och står som en rad
  där varje ankare går att ta bort; vägen mellan två tryckta ankare läggs in av sig själv (`mellanAnkare`: den väg klippen
  går med färst klipp, annars till en spelares kort över skon och handbytet och till dealerns eget kort från skon), så att en runda knappas in kort för kort. Under den per steg klippen ur personens filmregister: förslaget valt från början,
  de andra ett klick bort, ett klipp över flera steg under steget där det börjar, ett bortvalt överstruket. Varje klipp
  är märkt med sitt namn när han har gett det ett, filmen det är ur och var, källan, förval (hans eget eller automatiskt)
  eller variant, klassen eller "okänd klass", utskärningens version, äldre rörelse, och om det inte är utskuret. Vid en
  skarv står det som inte håller (källan vid handbytet, en bunden granne, korten), och över stegen det som saknas.
  Spela spelar vägen med samma spelare och skarvar som en sparad sekvens; ett klipp som inte kan spelas hoppas över och
  sägs. Allt räknas på servern (`GET /api/klipp/rader` och `GET /api/klipp/vag`, `../studion/server/klipp-routes.ts`,
  med vägväljaren `../filmen/vagvaljare.ts`); sidan läser in plattan för sig, så att scenen står också utan den.
- **Klippen spelas som en film** (`createPlayers` i `film.ts`): varje klipp i sin egen takt (spellistans `fps`), de två
  närmast efter det som syns laddade och väntande på sin första ruta, och skarven görs i den bild scenen ritar (`tick`).
  Där ett klipp börjar i det ankare det förra slutar i hoppas dess första ruta över, så att ankaret syns en gång
  (`skarvar` i `spellista.ts`). En film landar efter sin andel av bilden, så en film på 1280 × 720 av kamerans bild står
  där en på 1728 × 972 står (`placeFilmCamera`).
- **Rummet efter dealern** (nyckeln `roomFromDealer`, under Ljus; förval 0): rummet tar ljuset på dealern i filmerna,
  inte tvärtom, eftersom filmerna finns (`../filmen/MALAT-RUM.md`). Ljuset mäts en gång per person och kamera i
  filmbibliotekets original med `node scenen/dealerns-ljus.ts` (hudens nivå och värme, skjortans nivå, de vita kortens
  färg som ljusets färg, och bildens vänster mot höger i ansiktet och skjortan; filens huvud säger hur), och görs om när
  ett original läggs till. Sidan läser `dealerns-ljus.json` första gången nyckeln är på med en dealer vald. Scenen mäter
  rummet som det visas ovanför bordskanten och för dess nivå mot den som passar dealerns hud, dess färg mot ljusets
  (inom gränser, `ROOM_FROM_DEALER` och `roomFromDealer` i `film.ts`), och lägger hans skillnad mellan sidorna över
  bilden; bordets lampor får ljusets färg och samma sidor. Utan vald dealer, för en docka eller en person som inte är
  mätt ändras inget. Servern lämnar ut mätningen (`SCENE_FILES` i `../studion/server/adresser.ts`).
- **Läget** är `SceneState` (`scene.set({...})`, samma ord i adressen), förvalen i `DEFAULTS` i `scen.ts`. Varje nyckel
  står som data i `nycklar.ts`.
- **Gränssnittet** är `createScene`; rekvisita läggs med `addProp` och byggs vid dealerkanten. 3D-sidan lägger sitt
  läge och scenens grund på `window.scene3d`, som Scenen läser när den sparar.
- **Filmkameran** är livebordets (`setupCamera` i `geometri.ts`); filmens bildmått och rullning hör till kameran
  (`FilmCamera`).
- **Rummets vy** (`ROOM_VIEW` i `rum.ts`, `aimRoom` i `scen.ts`) är scenens egen, livebordets kamera med dess lins och
  18° nedåt, från kamerans ögonhöjd (1,67 m över golvet, också i ett byggt rums egna meter: `roomEyeHeight`): rummets
  horisont ligger där bordets gör, 63 rader från bildens topp, och golv och tak syns som för en kamera som står vid bordet
  (Jakob 2026-12-03, nr 421: "ibland ... för mycket mark eller ibland för mycket tak"). Till 2026-12-03 hade rummet en egen
  nästan vågrät vy, 67° hög där kamerans är 41°, som lade varje rums horisont vid dealerns bröst. Varje rum höjer
  eller sänker sin horisont från kamerans (`horisont` i `rum.json`: `grader`, uppåt visar mer golv, och i `om` hur det är
  funnet): ett fotografi i våg har horisonten i bildens mittlinje, och där kameran stod lägre än 1,67 m (mätt på
  dörrhandtag, bord, bardiskar eller folk i bilden) sänks rummet så att det som står 5 m bort hamnar i rätt höjd; en
  genererad stillbild som lutade nedåt sänks så mycket som golvets linjer möts över dess mittlinje. Nyckeln `horizon`
  ("Bakgrundens höjd" under Miljö, ±20°) flyttar det därifrån och är 0 när ett rum väljs. Vyn vrids, flyttas och zoomas med
  scenens, och i ett rumsbyte har vart och ett av de två rummen sin horisont.
- **Föremålen:** skon och lådan för använda kort, i två utseenden under nyckeln `shoe` (Bord → Sko och låda, `liveProps` i
  `sko-och-lada.ts`). Båda står där livebordets mått sätter dem (`LIVE.shoe`, `LIVE.box`, `LIVE.clearPiece`) och bär
  Dockans egna kort, lästa ur Blenders livebord (`../dockan/bygge/modeller/bord/standardbord_live.glb`, byggt av
  `bygg_bord.py` ur samma mått): leken, korten främst i skon och bunten i lådan; aldrig Blenders bord. Genom livebordets
  kamera ligger de inom 1,5 bildpunkter från de som ritas ur måtten, och lådan inom 0,4 från
  `../filmen/efterarbete/kortplatser-i-bilden.ts`. Går modellen inte att läsa ritas båda ur måtten (`drawnProps`).
  - **Verklig** (förval, Jakob 2026-12-03: "När kommer de mer verklighetstrogna", `realProps`): varje skiva är en sluten
    platta av akryl, skons väggar och rygg 5 mm som den målade skon och Dockans, och lådans väggar `LIVE.box.wall` på en klar
    bas 12 mm tjock, så att ett kort (88 mm) ryms i dess uppmätta djup. En yta släpper igenom det som ligger bakom, brutet
    genom plattans tjocklek (Snell, ior 1,49: det bakom syns förskjutet, mest genom basen och klossen bakom leken), minus
    det båda ytorna speglar (Fresnel efter vinkeln) och lite som plasten tar; de slipade kanterna är ljusa linjer som
    skiftar med ljuset (`realAcrylic`). Det som ligger bakom läses ur en kopia av bilden så som den är ritad just före
    plattan (`copyBehind`, bara den del plattan täcker): three.js egen `transmission` ser bara det ogenomskinliga i samma
    scen (läst i three.js 0.180), och rummet och dealern ritas i egna lager, så bakom den höga lådan och skons rygg hade
    den visat bildens nästan svarta grundfärg. Med Skärpa på ritas förgrunden i ett eget mål som inte går att kopiera ur;
    då ligger plattan obruten över det bakom, som Dockans. Dessutom ett rött skärkort i leken som står 5 mm upp och syns
    som en linje i lekens sidor, en låg klar läpp över skons fot där kortet dras ut, en klar kloss med ett hjul bakom leken
    (filmen visar en sådan), den klara biten framför skon med rundade hörn, de översta korten i lådans bunt lite snett
    lagda, och mjuka skuggor på filten under skon, leken och lådan. Måtten som livebordet inte ger står i `REAL`.
  - **Dockans:** skon och lådan precis som i Dockans modell, med klar akryl lagd över det som redan är ritat bakom
    (`clearAcrylic`: ior 1,49, Fresnel efter vinkeln). Dockans studio, dess inspelningar och ankarbilderna som jämförs med
    dem har alltid den: beställningskedjan jämför skons del av dockans rutor med ankarbilderna.
- **Ytorna Skannat material och Skannat material 2** (`surface=skannat`, `surface=skannat-2`, en rad var i `SCANS` i
  `bord.ts`; Skannat material 2 är bordets förval sedan 2026-12-03, Jakobs "Strålande", nr 417, och de andra ytorna väljs
  under Bord, Yta): filt, läder, trä och borstad metall ur Poly Haven och ambientCG (CC0, `material.json` "scanned" säger vilken
  yta som använder vad, kartorna i `media/materials/`). Filten ligger under trycket, så duk, filtfärg och tryck följer
  panelen; den ger lugg (normalkarta), fin ton och sheen i filtens färg. Rullen är läder med lätt clearcoat, sargen och
  foten lackat mahogny (4K), listen, fotens metall och mugghållarna borstad metall i mässingens färg; allt i rummets ljus och
  reflexer, som Fotomaterial. Den första har en grå hantverksfilt och mörkt narvläder. Den andra (efter det målade bordet,
  `../filmen/MALAT-RUM.md`) har en tät ullfilt skannad från flera vinklar (caban), kastanjebrunt möbelläder med narv
  (leather_red_02) och rullens två sömmar med stygn lagda över skanningen (`seamLayer`), och mässing i dess uppmätta
  reflektans med högdagern utdragen tvärs borstningen (anisotropi). Kartorna är 2K, träet 4K: genom livebordets kamera på en
  4K-skärm är den närmaste relingen och filten cirka 29 bildpunkter per centimeter, och kartorna ger filten 75, lädret 34 och
  träet 20 (där sargen syns, cirka 24). Filtens trianglar vänder uppåt (`feltGeometry`): till 2026-12-03 vände de nedåt, och
  de ljusa ytorna lystes underifrån och var nästan svarta i salongen; filtens albedo (`LIT_CLOTH`, `albedo` i `SCANS`) är
  satt så att filten i salongen är ungefär lika ljus som den målade.
- **Bordet** är livebordets filt (`LIVE.felt`: en halvcirkel vars mitt ligger 1,56 cm bakom dealerns kant), och rullen,
  mugghållarna och trycket följer den kanten (`edgeAt` i `bord.ts`). Rullen går också rakt längs dealerns kant, bakom
  den, och ramar in hyllan vid hans höger (`LIVE.rail`, `LIVE.shelf`; `alongEdge` och `shelfPlan`), som Dockans bord
  (`../dockan/bygge/bygg_bord.py`). Dealerns film är skuren vid den rullen, så den döljer hans kropp under sin topp som i
  filmen och hans underarmar ligger över den; dess topp ligger genom kameran där filmens gör (rad 402 av 720). Hyllans
  botten är filten som fortsätter, och rullen, ramen och sargen bär bordets egna material, så duk, filtfärg och yta
  följer panelen. Kortplatserna får inga ramar: livebordet har
  inga, och de syns aldrig i Scenen (`../domen/DOMAR.md`). De byggda rummen (salongen och spelhallen) står på bordets
  golv, `LIVE.floor` under filten (`FLOOR` i `rum.ts`, i rummets egna meter, som är `ROOM_VIEW.unit` av scenens).

## Utseendet

Ett utseende (rum, duk och filtfärg, bordets storlek, ljuset, kamerans flytt) sparas under ett namn i studions Scenen
(`utseenden/<namn>.json`). `basgrund` följer med och skrivs aldrig över; `casino` är hans sparade och tas aldrig bort.

Lagren, sist vinner: scenens grund (`DEFAULTS` i `scen.ts`) → utseendets nycklar (`effective` i `utseenden.ts`) →
adressens nycklar. Ett utseende sparar bara det som skiljer sig från grunden (`savedState`), med reglagen och gränserna
i `nycklar.ts`. Det ändrar aldrig standardens mått och har ingen egen kamera: scenens kamera är alltid livebordets, i
verkliga meter. En nyckel som har gått (`RETIRED_KEYS`) läses förbi utan ett ord, ett val som har gått
(`RETIRED_VALUES`) läses som det som står i dess ställe och ett tryck som har gått (kortrutorna, `RETIRED_MARKS`)
lämnas utanför, så att ett sparat utseende och en gammal adress håller. 3D-sidan läser sin adress med samma regler
(`readQuery` i `nycklar.ts`): ett värde som inte passar sin nyckel (`zoom=abc`) lämnas utanför och sägs i sidans rad.

Görans material (Jakobs fristående blackjack-studio) används inte, utom möbler, panoramarummen och Poly Havens texturer
(CC0). De skannade materialen är hämtade direkt från Poly Haven och ambientCG (CC0).
