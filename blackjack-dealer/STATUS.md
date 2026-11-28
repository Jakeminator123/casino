# Status

Läget och nästa steg. Ersätt det som inte längre gäller; historien står i Git. Jakobs egna ord står i
`../standarddocka/DOMAR.md`, målet och kedjan i `../PROJEKTET.md`, och vad proven med Runway har visat i skillen `runway`.

## Läget (2026-11-28, sen kväll)

- **En standard: livebordet,** klonat ur Youtubefilmen av ett riktigt livebord: kameran, bordet, skon, korten och
  kortplatserna (`src/table-live.ts`, kortet i `src/space.ts`, det allt läser i `src/standard.ts`; `../MATT.md`). Det
  som filmar, efterarbetar och tar emot en ny dealer läser bara den källan (granskat 2026-11-28). Antaget och inte
  mätt: hur långt bakom bordskanten dealern sitter (0,2 m i koden; mätt samma dag till 18–20 cm), bordets höjd över
  golvet, vridningen på 7 av 20 kortplatser (speglade), och kortplatsen P3.C2 (härledd).
- **Kvar av det förra** (ett eget steg): kortplanens värld (`src/plan-lens.ts`, `card-plan.ts`,
  `placements/default.json`), den äldre dealerns beställningsväg och träd, och bankens register. Det räknar i bankens
  bild, 1764 × 1174, och två ställen i spelet läser den ännu: rummet bakom bordet (`data/scene-contract.json`) och
  skons fönster som förval (`SHOE_BOX` i `src/scene3d-matte.ts`). Hans filer där är orörda.
- **Grunddockan finns** (`grund`; Jakob 2026-11-28: "en enda grunddocka som ... bär alla rörelser, som är plockad från
  olika dealers", och den bär bara rörelserna). En kropp: medel av de två dealrarna mätta ur filmen
  (`../live-bj/data/kroppar.json`: axellederna 33,0 cm isär, överarmen 27,0 och underarmen 26,1; hals, bål och ben är
  mannens), och en sittplats: medel av deras. En samling med båda dealrarnas rörelser
  (`dealer3d/data/samling-grund.json`): 28 givar (kort 1 och 2 till dagens plats 1–7, en variant per dealer; 12 är
  äkta, resten omriktade från närmaste plats), fyra väntor, till skon och hem. Förvalet per kortplats är en äkta variant
  där det finns en: Frasse på dagens plats 1 och 5 och på P7.C2, Danilo på resten. Varje rörelse börjar och slutar i
  samma vila (A1) och samma ställning vid skon (A2.3), tagna ur Danilos lyft; handbytet (A2M) är ett per dealer, så
  halvorna paras bara inom samma dealer. Skarvarna mellan dealrarnas rörelser är 0 mm
  (`node dealer3d/tools/lyft-kolla.ts --skarvar grund`). En rörelses fil säger källan i `made.kalla` och det som syns
  i `marke.kalla`. Inte dömd: sekvensfilmen ligger i `../standarddocka/klipp/` (väntan, till skon, dagens plats 7 till
  1 med förvalen, hem, väntan).
- **Danilo och Frasse står kvar som dockor** (`dealer3d/src/doll.ts`, 66 rörelsefiler) tills steg B är gjort (Nästa
  steg 2), och Kenjis och Amaras dockor likaså (`persondockor.ts`, 72 filer, två modeller). Alla dockor har samma
  skelett (52 ben i kropp och händer, 16 i ansiktet, två vridben per underarm; 21 punkter per hand) och rörelsefiler av
  samma form.
- **Rörelsernas fel är orörda.** Domaren (inte Jakob) fällde samma dag Danilos och Frasses sekvens: vänsterhanden
  hänger i luften efter bytet i varje giv (förlagan: lågt och rakt tillbaka till skon på sex rutor), höger axel går
  sönder mot dagens plats 2 och 1, Frasses givar till dagens plats 5, 4 och 3 tar en omväg, i väntorna står händerna på
  fingertopparna och ansiktet blundar och ler, och kortet reses lodrätt i bytet. Jakob såg själv i en ruta mitt i
  Danilos giv till plats 4 att dealern har båda händerna lågt ihop med kortet mellan dem medan dockan håller kortet lyft
  i vänsterhanden ("höger/vänster missuppfattas av vår docka"; bilderna i `../live-bj/rutor/jamfor/kropp/`). Nytt med
  grunddockan: de 2 cm kortare armarna gör att bålen lutar mer (11,8° mot 8,9° till dagens plats 1) och att högern inte
  når i tre rutor till P4.C2, och Frasses givar ur Danilos ställning vid skon har ett armbågshopp på 64 mm i bytet (34
  på hans egen docka). Kortets väg i handen är en modell skriven efter en enda giv, inte en mätning.
- **Spårningen i filmen** (Jakob 2026-11-28: "hitta och spåra korten och händerna vid rörelseövergångar såsom A2M samt
  där korten vrids och vänds och framförallt till platserna") är gjord för två givar, Danilos och Frasses till dagens
  plats 4, kort 1 (`../live-bj/verktyg/spar.py`, talen i `../live-bj/data/spar/`, fyra ark och en långsam film per giv
  i `../live-bj/rutor/spar/`). Båda gör likadant: kortet glider plant med ryggen upp under vänsterns fingrar ända fram
  till högerns fingertoppar; det reses på högkant med ryggen mot kameran först i själva bytet, i cirka 0,1 s; det vänds
  dolt under högerns knutna hand; det läggs plant 6–8 cm före sin plats och skjuts dit med tummen på kortets kant mot
  dealern; och vänstern går rakt tillbaka till skon på 0,25–0,37 s och ligger stilla där. Vår modell har alltså fel på
  två ställen: den reser kortet i vänsterns grepp före bytet (det Jakob såg som höger och vänster), och den håller
  kortet på platsen med pekfingret. Säkert mätt där kortet ligger plant, osäkert (±20°) där det står, och vändningen
  syns inte alls. Filmen har bara cirka 25 egna bilder i sekunden (en skärminspelning i 60), så tider är säkra på
  0,04 s. Fynd: lyftet `bordet-mitten-plats-4.json` tar fel korts tid ur skon (`leavesShoe` är kortet till dagens plats
  6; `rorelser.json` parar de två korten fel).
- **Rörelseschemat** (`../standarddocka/rorelsekatalog.json`, studions Karta): 7 ankare, 8 stadier och 22 rörelser.
  5 rörelser finns, 5 finns delvis, 11 saknas och 1 är ett förslag. Karta visar Danilos och Frasses filer; grunddockans
  69 filer står ännu utanför katalogen (steg B).
- **Saknas i samlingen:** givarna där vänstern ger ensam (de flesta nära skon och alla dealerns egna kort: Danilo 12
  gånger i filmen, Frasse 16), korten in i lådan, svepet, och väntan under insatserna och medan spelarna väljer.
  Filmen har inte att vända det dolda kortet eller markerna.
- **Editorn** (`../standarddocka/editor/`, studions sida Dockan) väljer grunddockan, visar varje rörelses källa, spelar
  en rörelse eller hela sekvensen och filmar genom sju kameror: plats 4 är livebordets och är mätt, de andra sex är
  räknade ur den. Den ritar kortet själv (röd mönstrad rygg med vit kant, rundade hörn, i bordets mått). Ramarna på
  filten visar var dealrarna lade kort 1 och 2; de finns inte på filmens bord. Stolen syns bakom dockan, vilket
  filmens inte gör (dealrarna sitter på en hög stol). Jakob 2026-11-28 vill se handens leder, en zoom som inte blir
  vidvinkel, och kort som böjs.
- **En ny dealer ur bilder:** `python ny_dealer.py <person>` i `../avatar-auto-pipeline/` (skillen `ny-dealer`). De
  fria stegen (måtten, dockan, rörelserna, dockfilmen, anropen) går utan handpåläggning på sex minuter (prövat med två
  personer). Den bygger ännu personens docka på Danilos eller Frasses (`--stil`); efter steg B på grunddockan.
  Ordningen (Jakob 2026-11-28): grunddockan med alla rörelser, personens docka som ärver dem, och utseendet som ett
  lager ovanpå; i dag läggs utseendet på i filmen (Runway ritar personen efter dockans film), inte på 3D-dockan.
- **Sättet för en persons film:** fyra ankarbilder och tre klipp i Kling 4 med dockans film av varje steg som
  referensfilm och röd kortrygg (`--ankarklipp --rygg rod`), och efterarbetet i steg 7
  (`../standarddocka/verktyg/lagg-pa-bord.ts`). Kling följer dockan till 96–98 %, så dockans fel blir filmens. Kvar i
  efterarbetet: tumtoppen i farten.
- **Raderat 2026-11-28 på hans ord** ("ALLT med denna avatar och andra avatarer förutom 'Danilo' och 'Frasse' kan med
  lätthet raderas"; "det är gammalt material som finns"): Tomasz, Kenjis och Amaras tolv prov, modellerna av Tomasz,
  körningarna i `../avatar-auto-pipeline/output/`, de gamla jämförelserna under `../live-bj/rutor/`, och det som dagens
  arbete ersatte (proven `givar-till-alla-platser` och `dockans-kropp-ur-filmen`, provdockorna, Danilos och Frasses
  inspelade klipp): runt 1,4 GB. Kvar: visningsfilmen (`visning-for-chefen-20261127`) och personernas indatabilder
  (`input/`). Beslut är tomt.
- **Reglerna är ändrade 2026-11-28** (rotens `AGENTS.md`): media som används och är bra får gå in i Git, en mapp i
  taget; domar får skrivas över; betald media får raderas; det som används och är bra raderas inte. Kontrollen före
  push stoppar ännu all media.
- **Studion** (`http://127.0.0.1:4319/studio/`): Start, Avatarer, Dockan, Karta med Schemat, Beställ, Granska med
  Prov, Casino, Mått, Spegla (vår vy över Youtubefilmen ruta för ruta; filmen strömmas och kopieras aldrig),
  Biblioteket och Beslut. Spelet ritar bordet, skon och korten men ingen dealer.
- **Lagret:** `node ../lager.ts` säger att allt registren pekar på finns. Den förra standardens bord ligger i arkivet
  `casino-arkiv-paow-och-forra` bredvid repot.
- **Pengar:** Runway 4 091 krediter; inget använt 2026-11-28. Av hans budget på 3 000 för arbetet är 1 055 använda
  (Kenjis filmer, nu raderade). Ett betalt anrop i en ny chatt går inte igenom förrän han har sagt ja i den chatten.
  Meshy 363, orört. Den externa domaren (OpenAI) har ett tak på 5 USD per tolv timmar. RunPod: hans tak är 50 USD per
  dygn (2026-11-28), inget använt.

## Nästa steg

Jakob 2026-11-28: "huvudsaken är ju att vi kan få in alla rörelser hämtade ur Youtubefilmerna". I den här ordningen om
han inte säger annat.

1. **Spårningen till alla givar.** `spar.py` tar i dag en giv i taget (3–4 minuter). Gör ett läge för alla givar ur
   `../live-bj/data/rorelser.json` och `givar.json` (cirka 90 givar, fem timmar på processorn), med paret giv och kort
   kontrollerat (felet i Läget), och pröva givarna med vänstern ensam. En hyrd maskin skulle följa kortet bättre när det
   är skymt, men ingen modell ser vändningen; pröva först en liten segmenteringsmodell på processorn.
2. **Steg B: allt byts till grunddockan, och de andra dockorna tas bort.** Byt i `src/standard.ts` (och
   `tools/standard.test.ts`), Karta (`tools/schema-routes.ts` med test, `../standarddocka/rorelsekatalog.json`),
   Spegla (`tools/spegla-routes.ts`, `studio/lib/spegla.ts`), studions namn (`studio/lib/avatars.ts`, `schemat.ts`,
   WorkshopView), editorn (`scen.ts` MODELLER, `server.ts`, `dockval.ts` med grund som förval),
   `dealer3d/page/server.ts`, och `../avatar-auto-pipeline/` (`ny_dealer.py --stil`, `steg/15-matt-ur-bilder/`,
   `steg/14-dockans-hander/`, `scen/las_spelet.ts`): en persons docka byggs på grunddockan och får hela samlingen
   (`lyft-till-docka.ts`, `persondockor.ts`). Ta sedan bort Danilo och Frasse som dockor (`DANILO`, `FRASSE` och
   `liveDoll` per stil i `doll.ts`, deras 66 rörelsefiler, modellerna, `MATT['danilo']` och `['frasse']` i
   `bygg_docka.py`) och Kenji och Amara helt (`persondockor.ts`, 72 filer, modellerna, `personer/*.json`,
   `dealer3d/data/uttryck-tomasz.json`, Tomasz mått i `bygg_docka.py`). Rätta dokumenten och skills som nämner dem
   (`ny-dealer`, `granska-rorelse`, `doma`, `runway`, `../avatar-auto-pipeline/README-SV.md`, `new_docka.md`,
   `vagar.json`), `../lager.ts` och `../matt.ts`. Kör en ny person genom bandet som prov på att hon ärver allt.
3. **Rörelsernas fel rättas efter spårningen, och döms av en oberoende domare** (skillen `doma`). Kortets modell i
   `dealer3d/tools/lyft-till-docka.ts`: plant på filten till högerns fingertoppar, rest bara i själva bytet (0,1 s),
   tummen på kortets kant på platsen, och vänstern rakt tillbaka till skon (0,25–0,37 s). Lyftets tid ur skon för
   Frasses giv till dagens plats 4. Sedan höger axel, Frasses omväg och hans handbyte ur Danilos ställning, väntornas
   händer och ansikte, och det de kortare armarna gav. Först då visas grunddockans film för Jakob.
4. **Vänstern som ger ensam,** vilket ger dealerns egna kort (kräver sin egen ordning för kortet i vänsterhanden, och
   att `lyft.py` lyfter till dealerns plats). Sedan korten in i lådan (en ruta bär i dag ett enda kort), svepet,
   väntorna, och en ordnare som spelar en runda i spelets ordning.
5. **Dockan:** det som syns (händerna, axelns yta), dockans vila i Blender (`SITT` i
   `../avatar-auto-pipeline/scen/bygg_docka.py` står på en äldre plats), och en persons kön, längd och form.
6. **Editorn:** handens leder som visningsläge, zoomen, böjliga kort, ramarna och stolen som filmens.
7. **Media in i Git** när grunddockan är dömd: öppna `.gitignore` och kontrollen före push för grunddockans och bordets
   modeller (3 MB var), så att en ny utcheckning kan köra editorn utan Blender.
8. **En persons film med den nya samlingen,** först från en kamera tills han säger ja, sedan alla sju. Första halvan
   av given görs en gång per person och kamera. Betalt, på hans ja.
9. **Det sista av den äldre dealern bort,** och platserna och namnen rättade i ett steg (plats 1 närmast skon;
   lyftfilernas `hoger` och `vanster` är bildens sidor; stilarna `kameran` och `bordet`; mappen `standarddocka`).

## Väntar på Jakob

- **Frågor från 2026-11-28:** om rutor ur filmen får skickas till hans hyrda maskin hos RunPod (taket har han satt;
  i dag stannar filmens rutor på datorn och den hyrda maskinen tar bara vår egen dockfilm, `../live-bj/README.md`;
  inte brådskande, spårningen går på datorn och det gäller 5 000–7 000 beskurna bilder för alla givar); om
  visningsfilmen också ska raderas; om ramarna bara ska vara en hjälp i editorn och stolen göras som filmens; och mer
  film (hjälper mest för det filmen saknar: det dolda kortet, markerna, fler givar med vänstern).
- **Prov från 2026-11-27 utan hans dom:** domaren Bra på `kartan-over-schemat-20261127`, `studion-i-roten-20261127`,
  `skon-med-liggande-kort-20261127` och `hela-filmen-indelad-20261127`; domarna oense om
  `lyftet-troget-filmen-20261127`; domaren Nja på `studion-mindre-text-20261127`; inte dömda: `biblioteket-20261127`,
  `scen-ratt-film-20261127`, `livebordet-i-spelet-20261127` och `visning-for-chefen-20261127`. De som visar gårdagens
  dockor och rörelser är gamla och kan raderas med samma ord; säg till.
- **Dömda av honom, står kvar som prov:** `livebordet-klonat-20261127` och `danilo-frasse-kroppar-20261127` Bra.
- **Blicken vid skon.** Hans dom 2026-11-26 säger att blicken vid skon är på skon. Danilo ser mot bordets mitt när
  han drar kortet, och Frasse vrider huvudet 29° mot skon; dockorna följer de riktiga.
- **Git-historien:** ett namn står kvar i historien; den skrivs om på hans ord, eller så görs repot privat.

## Kända brister

- `lyft-kolla` är inte grön för någon docka: fingrar i kortet, kortet utan stöd i några rutor, armen in i bålen.
- Händerna: vänstern är en klo vid skon (värst i Frasses drag), tummen är tunn och spetsig, och handens mått är en
  medelmans.
- Danilos huvud är kalibrerat mot ansiktsnätet, Frasses räknat från vilan; en persons huvud inte alls.
- De nya lyften har MediaPipes djup; SAM har bara läst 70 nyckelrutor, nästan alla Danilos.
- Spegla visar en inspelning av dockan bara när filen är nyare än rörelsens fil; Danilos och Frasses inspelningar är
  raderade, så Spegla och Karta saknar dem tills steg B har bytt till grunddockan.
- Hans anteckningar om raderade prov står kvar i `data/proof-notes.json`.
- Kling 4 ger 24 bilder per sekund, minst 3 sekunder, och kan göra en enstaka ruta där hela bilden skalas (`--hall`).
- Den externa domaren ser inte det riktiga klippet, så den fäller det den riktiga dealern faktiskt gör.
- Spelet låser sig när ett svar går förlorat ("The session is at version N") tills sidan laddas om.
- Fullmaktens dagstak räknar bara den här utcheckningens liggare. Ingen granskare kan höra: ljud bedöms av Jakob.

Önskemål, inget beställt (2026-11-11, 2026-11-13): ett tredje och fjärde dealerkort, kaffe ur en mugg i bilden, en
animation på bordet, marker som dealern tar och betalar, en andra spelarfigur.
