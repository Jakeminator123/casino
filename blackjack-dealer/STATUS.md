# Status

Läget och nästa steg. Ersätt det som inte längre gäller; historien står i Git. Jakobs egna ord står i
`../standarddocka/DOMAR.md`, målet och kedjan i `../PROJEKTET.md`, och vad proven med Runway har visat i skillen `runway`.

## Läget (2026-11-28, natt, efter städningen)

- **En standard: livebordet,** klonat ur Youtubefilmen av ett riktigt livebord: kameran, bordet, skon, korten och
  kortplatserna (`src/table-live.ts`, kortet i `src/space.ts`, det allt läser i `src/standard.ts`; `../MATT.md`). Det
  som filmar, efterarbetar och tar emot en ny dealer läser bara den källan (granskat 2026-11-28). Antaget och inte
  mätt: hur långt bakom bordskanten dealern sitter (0,2 m i koden; mätt samma dag till 18–20 cm), bordets höjd över
  golvet, vridningen på 7 av 20 kortplatser (speglade), och kortplatsen P5.C2 (härledd).
- **Spelet är borta, och den äldre dealerns flöde är delvis kvar** (Jakob 2026-11-28: "Vi ska inte ha med
  casinodelens spel-del - det kan ett annat projekt göra sedan"). Spelet, markerna, ljudet, spelvyn och
  kompositionerna är borttagna; allt står i Git under märket `fore-stadningen-20261128`. Kvar av den äldre dealern,
  eftersom något ännu läser det: kortplanens värld (`src/plan-lens.ts`, `card-plan.ts`, `placement-model.ts`,
  `placements/default.json`; 3D-scenen i `scene3d-geometry`, `-view` och `-deal`, `tools/order-images.ts`,
  `order-store.ts` och Beställ läser den), träden (`src/dealer-trees.ts`; `schema-routes.ts`, Granska och gallringen
  läser dem), bankens bild 1764 × 1174 (`data/scene-contract.json`, `SHOE_BOX` i `src/scene3d-matte.ts`),
  kortöverlägget och spåret (`card-overlay*`, `card-track`, `tools/track-card.ts`) och talet (`speech-lines.ts`,
  `data/speech*.json`). Hans kortplan och hans sparade utseenden ligger också som kopior i arkivet
  `casino-arkiv-paow-och-forra` bredvid repot.
- **Det som skyddar hans data** (2026-11-28): hans ord i Prov, rollerna i Material, beställningarna, kvittona och
  dockans filmer skrivs under ett lås mellan processer (`tools/write-lock.ts`). En radering flyttar först filerna
  undan (`.runtime/raderas/`), skriver sedan alla register i ett steg och raderar sist; ett nej eller ett fel lämnar
  allt som det var. Kontrollen före push testar en ren kopia av det som pushas, väljer testerna efter vad de läser och
  stoppar stor text som sökningen ser.
- **Grunddockan finns** (`grund`; Jakob 2026-11-28: "en enda grunddocka som ... bär alla rörelser, som är plockad från
  olika dealers", och den bär bara rörelserna). En kropp: medel av de två dealrarna mätta ur filmen
  (`../live-bj/data/kroppar.json`: axellederna 33,0 cm isär, överarmen 27,0 och underarmen 26,1; hals, bål och ben är
  mannens), och en sittplats: medel av deras. En samling med båda dealrarnas rörelser
  (`dealer3d/data/samling-grund.json`): 28 givar (kort 1 och 2 till plats 1–7, en variant per dealer; 12 är
  äkta, resten omriktade från närmaste plats), fyra väntor, till skon och hem. Förvalet per kortplats är en äkta variant
  där det finns en: Frasse på plats 3 och 7 och på P1.C2, Danilo på resten. Varje rörelse börjar och slutar i
  samma vila (A1) och samma ställning vid skon (A2.3), tagna ur Danilos lyft; handbytet (A2M) är ett per dealer, så
  halvorna paras bara inom samma dealer. Skarvarna mellan dealrarnas rörelser är 0 mm
  (`node dealer3d/tools/lyft-kolla.ts --skarvar grund`). En rörelses fil säger källan i `made.kalla` och det som syns
  i `marke.kalla`. Inte dömd: sekvensfilmen ligger i `../standarddocka/klipp/` (väntan, till skon, plats 1 till 7
  med förvalen, hem, väntan); den är inspelad före platsbytet och namnet räknar platserna från bildens vänster, så den
  spelas in igen (Nästa steg 2).
- **En docka.** Danilo och Frasse är källor och inte längre dockor, och Kenji och Amara är borta (2026-11-28). Källan
  står sist i en rörelsefils namn (`lyft-grund-p4-danilo.json`) och i `made.kalla`. En persons docka är grunddockan
  skalad efter personen och får hela samlingen. Alla dockor har samma skelett (52 ben i kropp och händer, 16 i
  ansiktet, två vridben per underarm; 21 punkter per hand) och rörelsefiler av samma form. Modellerna av Danilos och
  Frasses dockor ligger kvar på disken, eftersom han dömde provet med dem Bra.
- **Rörelsernas fel är orörda.** Domaren (inte Jakob) fällde samma dag Danilos och Frasses sekvens: vänsterhanden
  hänger i luften efter bytet i varje giv (förlagan: lågt och rakt tillbaka till skon på sex rutor), höger axel går
  sönder mot plats 6 och 7, Frasses givar till plats 3, 4 och 5 tar en omväg, i väntorna står händerna på
  fingertopparna och ansiktet blundar och ler, och kortet reses lodrätt i bytet. Jakob såg själv i en ruta mitt i
  Danilos giv till plats 4 att dealern har båda händerna lågt ihop med kortet mellan dem medan dockan håller kortet lyft
  i vänsterhanden ("höger/vänster missuppfattas av vår docka"; bilderna i `../live-bj/rutor/jamfor/kropp/`). Nytt med
  grunddockan: de 2 cm kortare armarna gör att bålen lutar mer (11,8° mot 8,9° till plats 7) och att högern inte
  når i tre rutor till P4.C2, och Frasses givar ur Danilos ställning vid skon har ett armbågshopp på 64 mm i bytet (34
  på hans egen docka). Kortets väg i handen är en modell skriven efter en enda giv, inte en mätning. Ett test håller
  ett fel i datan på plats tills det rättas: i Danilos givar (15 filer, `KORTFELET` i `tools/editor-sekvens.test.ts`)
  skär det dragna kortet genom nästa kort i skon i rutorna 18–20.
- **Spårningen i filmen** (Jakob 2026-11-28: "hitta och spåra korten och händerna vid rörelseövergångar såsom A2M samt
  där korten vrids och vänds och framförallt till platserna") är gjord för två givar, Danilos och Frasses till
  plats 4, kort 1 (`../live-bj/verktyg/spar.py`, talen i `../live-bj/data/spar/`, fyra ark och en långsam film per giv
  i `../live-bj/rutor/spar/`). Båda gör likadant: kortet glider plant med ryggen upp under vänsterns fingrar ända fram
  till högerns fingertoppar; det reses på högkant med ryggen mot kameran först i själva bytet, i cirka 0,1 s; det vänds
  dolt under högerns knutna hand; det läggs plant 6–8 cm före sin plats och skjuts dit med tummen på kortets kant mot
  dealern; och vänstern går rakt tillbaka till skon på 0,25–0,37 s och ligger stilla där. Vår modell har alltså fel på
  två ställen: den reser kortet i vänsterns grepp före bytet (det Jakob såg som höger och vänster), och den håller
  kortet på platsen med pekfingret. Säkert mätt där kortet ligger plant, osäkert (±20°) där det står, och vändningen
  syns inte alls. Filmen har bara cirka 25 egna bilder i sekunden (en skärminspelning i 60), så tider är säkra på
  0,04 s. Fynd: lyftet `frasse-mitten-plats-4.json` tar fel korts tid ur skon (`leavesShoe` är kortet till plats 2;
  `rorelser.json` parar de två korten fel).
- **Rörelseschemat** (`../standarddocka/rorelsekatalog.json`, studions Karta): 7 ankare, 8 stadier och 22 rörelser.
  5 rörelser finns, 5 finns delvis, 11 saknas och 1 är ett förslag. Karta visar grunddockans samling, och ingen fil
  står utanför katalogen. En beställning räknas som film först när en hämtad tagning finns på disken.
- **Saknas i samlingen:** givarna där vänstern ger ensam (de flesta nära skon och alla dealerns egna kort: Danilo 12
  gånger i filmen, Frasse 16), korten in i lådan, svepet, och väntan under insatserna och medan spelarna väljer.
  Filmen har inte att vända det dolda kortet eller markerna.
- **Editorn** (`../standarddocka/editor/`, studions sida Dockan) väljer grunddockan, visar varje rörelses källa, spelar
  en rörelse eller hela sekvensen och filmar genom sju kameror: plats 4 är livebordets och är mätt, de andra sex är
  räknade ur den. Den ritar kortet själv (röd mönstrad rygg med vit kant, rundade hörn, i bordets mått). Ramarna på
  filten visar var dealrarna lade kort 1 och 2; de finns inte på filmens bord. Stolen syns bakom dockan, vilket
  filmens inte gör (Jakob 2026-11-28: "tror Frasse och youtubearna står upp ändå"). Han vill se handens leder, en zoom
  som inte blir vidvinkel, och kort som böjs. En sekvens går bara ihop där rörelserna har samma ankare: vägen till skon
  eller hem sätts in där den saknas, och två halvor av en giv från olika källor vägras. En övergiven inspelning släpper
  sitt namn efter en minut. Det avstängda äldre flödet (rundan och Spara) är borttaget.
- **En ny dealer ur bilder:** `python ny_dealer.py <person>` i `../avatar-auto-pipeline/` (skillen `ny-dealer`). De
  fria stegen (måtten, dockan, rörelserna, dockfilmen, anropen) går utan handpåläggning: prövat 2026-11-28 med en
  framställd person på grunddockan, 40 minuter varav 33 för SAM på processorn (provpersonens filer är raderade).
  Personens docka är grunddockan skalad efter personen och får hela samlingen (`lyft-till-docka.ts --docka <namn>`);
  namnet prövas innan något skrivs. Dockan blir ännu nästan grunddockan: kön, längd, händer och form tas inte ur
  bilderna. Ordningen (Jakob 2026-11-28): grunddockan med alla rörelser, personens docka som ärver dem, och utseendet som ett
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
  Prov, Mått, Scenen (3D-bordet utan dealer, där miljö, filt, duk och underrede klickas om och ett utseende sparas
  under ett namn), Spegla (vår vy över Youtubefilmen ruta för ruta; filmen strömmas och kopieras aldrig), Biblioteket
  och Beslut. Scenens ringar är numrerade från skon; rummet bakom bordet räknar ännu i bankens bild.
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
2. **Platsbytet är gjort i Git (bytet 2026-11-29); resten görs i huvudträdet** (Jakob 2026-11-28: "i alla fall måste
   platsnumren bli så här ändå"). Plats 1 är närmast skon, källorna heter `danilo` och `frasse` i kod, data och
   filnamn, och höger och vänster är dealerns. Hans kortplan (`placements/default.json`) är numrerad om på samma sätt,
   med samma kort på samma ställe (kopian före bytet ligger i arkivet `casino-arkiv-paow-och-forra`), så Beställ, en
   beställning och standarden menar samma plats med P1.C1. Ingen text till en betald modell ändrades: recepten står
   kvar på mallen de prövades med, och stillbildens nya ord om skon ("at the right of the picture") är mall 17 med två
   oprövade recept. Samma kort ligger på samma ställe på filten före och efter, och varje rörelse har samma rutor under
   sitt nya namn (`tools/platserna.test.ts` håller varje namn mot ett läge). Studion bygger med den nya koden (prövat i
   arbetskopian med `next build --webpack`; Turbopack bygger inte där, eftersom `node_modules` är en länk). Underlaget
   ligger i `../casino-wt-platserna/slask/casino/platserna/`. Kvar, i den här ordningen, när huvudträdet har dragit in
   bytet (kommandona från huvudträdets rot):
   - **Direkt efter sammanslagningen, utan bygge:** den gamla sekvensfilmen, vars namn räknar platserna som före
     bytet, tas bort: `node blackjack-dealer/tools/lager-remove.ts
     standarddocka/klipp/live-sekvens-vantan-danilo-1-till-skon-p7-danilo-p6-danilo-p5-frasse-p4-2fd6545b-kameran-grund.mp4`
     visar följden, och samma kommando med `--ja --vem <namn>` raderar (den görs om gratis nedan). Provens texter
     (`proof.json` i `blackjack-dealer/assets/proofs/` `hela-filmen-indelad-20261127`, `livebordet-klonat-20261127`,
     `livebordet-i-spelet-20261127`, `kartan-over-schemat-20261127` och `lyftet-troget-filmen-20261127`) får "(plats n
     före bytet, plats 8 − n nu)" där en agent har skrivit en annan plats än 4; i `kartan-over-schemat-20261127` byts
     "(dagens numrering, där plats 7 är närmast skon)" mot "(numreringen före bytet 2026-11-29, då plats 7 var närmast
     skon)", eftersom "dagens" annars betyder den nya. Hans domar rörs inte. Nästa försök med `lyftet-troget-filmen`
     tar kameran `plats1` för vyn vid skon.
   - **Studion och servern** (huvudagentens; säg till i inkorgen först), från `blackjack-dealer/`:
     `./studio/node_modules/.bin/tsc --noEmit -p studio`, `npm --prefix studio run build` och
     `node tools/preview.ts --restart`.
   - **Livebordet i Blender** direkt efter omstarten, under låset `slask/blackjack-dealer/gpu-och-headless.lock`, från
     `avatar-auto-pipeline/`: `blender -b --factory-startup --python-exit-code 1 --python scen/bygg_bord.py`.
     `markering_P1C1` ska ligga vid x ≈ +0,43, bredvid skon.
   - **Filerna som bara finns på datorn:** `blackjack-dealer/tools/python/.venv/Scripts/python.exe -I
     ../casino-wt-platserna/slask/casino/platserna/byt-data.py lokalt . --prova`, och är den grön samma utan
     `--prova`. Den byter platserna i kortfilerna i `live-bj/matt/` och namnen på händerna i de två spåren
     (`matt/spar-<spår>-hander.json`). Allt prövas innan något skrivs, och faller något gör en körning till klart det
     som återstår. Inget under `live-bj/rutor/` flyttas, eftersom där ligger en film av den riktiga dealern; arken ritas
     i stället om gratis under de nya namnen med kommandona skriptet skriver ut: `lyft.py rita
     live-bj/data/lyft/<nytt namn>.json live-bj/data/uppsattning.json live-bj/rutor/lyft/<nytt namn>.png` för de sex
     lyften, `spar.py rita danilo-plats-4-kort-1` och `spar.py rita frasse-plats-4-kort-1`, och `segment.py blad
     live-bj/data live-bj/matt live-bj/video/kalla.mp4 live-bj/rutor/segment` (arken och tidslinjen har platserna
     inbrända), alla med `blackjack-dealer/tools/python/.venv/Scripts/python.exe -I live-bj/verktyg/…`. De gamla står
     kvar för hans ord (Väntar på Jakob).
   - **Sekvensfilmen spelas in igen** under låset: `node standarddocka/verktyg/titta.ts --spela-in hela --sekvens 1
     --kamera spel`.
   - **Jakob ser** filten med siffrorna, plats 1 vid skon och Dockans knappar i bildens ordning, dömda först av en
     oberoende domare (skillen `doma`). Säg att en sparad adress med plats 7 nu visar platsen längst från skon.
   - **Nästa commit görs i arbetskopian,** eftersom `fore-efter.ts` bara jämför där: `git -C ../casino-wt-platserna
     merge --ff-only main`, sedan bort med fälten som har blivit dubbla (`style` bredvid `docka`, `made.kalla.stil`,
     `kallor[].stil`, `LiveDealer.name`, `dealer.*.docka` i `uppsattning.json` och de fälten i `vagar.py`), rörelserna
     gjorda om med `node dealer3d/tools/lyft-till-docka.ts --docka grund --ut <tom mapp>` och jämförda, `node
     slask/casino/platserna/fore-efter.ts --efter .` i arbetskopian mot samma `fore.json`, `lyft-kolla`, och en andra
     sammanslagning i main. Sist `git worktree remove ../casino-wt-platserna`: den lämnar mappen med länkarna
     `blackjack-dealer\node_modules` och `blackjack-dealer\studio\node_modules` kvar, så de tas bort med `cmd /c rmdir
     <länk>` (utan `/s`, så att huvudträdets `node_modules` står), sedan den tomma mappen och grenen `wt/platserna`.
3. **Mapparna:** allt om dockan till `dockan/` (dagens `../standarddocka/` och `dealer3d/`) och måttens källa till
   `standarden/` (`src/table-live.ts`, `space.ts`, `standard.ts`, `../matt.ts`, `../MATT.md`). Kartlagt samma dag;
   underlaget ligger i samma arbetskopia under `slask/casino/mappflytten/`. Efter punkt 2, inte samtidigt.
4. **Resten av den äldre dealern bort:** 3D-scenen byggs om på livebordets mått (`data/scene-contract.json`,
   `SHOE_BOX`, kortlagret), sedan går kortplanen, träden, kortöverlägget, talet och de delar av beställningarna som
   bara var hennes. Det ändrar vad Scenen visar och måste ses i bild.
5. **Rörelsernas fel rättas efter spårningen, och döms av en oberoende domare** (skillen `doma`). Kortets modell i
   `dealer3d/tools/lyft-till-docka.ts`: plant på filten till högerns fingertoppar, rest bara i själva bytet (0,1 s),
   tummen på kortets kant på platsen, och vänstern rakt tillbaka till skon (0,25–0,37 s). Lyftets tid ur skon för
   Frasses giv till plats 4. Sedan höger axel, Frasses omväg och hans handbyte ur Danilos ställning, väntornas
   händer och ansikte, och det de kortare armarna gav. Först då visas grunddockans film för Jakob.
   **Står eller sitter dealrarna?** Jakob säger att de står (2026-11-29: "danilo och frasse ... faktiskt står").
   Mätningen säger hög stol: när de står vid bordet är ögonen 0,63–0,69 m över filten, 0,15 m mer än när de ger
   (`../live-bj/data/uppsattning.json`, `floor`: härlett, golvet syns aldrig; sitsen cirka 0,67 m och filten cirka
   0,95 m över golvet), och vid grannborden syns stolsryggar. Rörelsedatan avgör inget: höften är skymd och antagen
   (0,47 m under axlarnas mitt), axlarnas djup är låst i lyftet, och axlarnas mitt rör sig 2–9 cm i sidled i en giv
   (alla 17 lyft). Hans att avgöra (`../standarddocka/DOMAR.md`, Öppna frågor). Oavsett svaret: ta stolen ur dockans
   film, eftersom den inte syns i filmen, och pröva en höft som får följa med när höger axel rättas.
6. **Vänstern som ger ensam,** vilket ger dealerns egna kort (kräver sin egen ordning för kortet i vänsterhanden, och
   att `lyft.py` lyfter till dealerns plats). Sedan korten in i lådan (en ruta bär i dag ett enda kort), svepet,
   väntorna, och en ordnare som spelar en runda i spelets ordning.
7. **Dockan:** det som syns (händerna, axelns yta), dockans vila i Blender (`SITT` i
   `../avatar-auto-pipeline/scen/bygg_docka.py` står på en äldre plats), och en persons kön, längd och form.
8. **Editorn:** handens leder som visningsläge, zoomen, böjliga kort, ramarna och stolen som filmens.
9. **Media in i Git** när grunddockan är dömd: öppna `.gitignore` och kontrollen före push för grunddockans och bordets
   modeller (3 MB var), så att en ny utcheckning kan köra editorn utan Blender.
10. **En persons film med den nya samlingen,** först från en kamera tills han säger ja, sedan alla sju. Första halvan
   av given görs en gång per person och kamera. Betalt, på hans ja.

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
- **Gamla bilder med de gamla platserna under `../live-bj/rutor/`:** de sex lyftarken i `rutor/lyft/` (`kameran-…` och
  `bordet-…`, som säger stilen och den gamla platsen i bilden), spårmapparna `rutor/spar/kameran-plats-4-kort-1/` och
  `bordet-plats-4-kort-1/` (med en film av den riktiga dealern) och 42 bilder från 2026-11-27 i `rutor/spegla/las/` och
  `nara/`, som inget läser och inget verktyg ritar. Nya ritas under de nya namnen (Nästa steg 2); de gamla står kvar
  tills han säger om de ska bort (`lager-remove.ts` raderar inget under `live-bj/rutor/`).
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
- Spegla visar en inspelning av dockan bara när filen är nyare än rörelsens fil, och ingen inspelning av grunddockan
  finns än.
- Inget av städningen 2026-11-28 är dömt i bild av Jakob. Scenen och Dockan är sedda av agenten efter ombygget:
  bordet, skon och grunddockan visas, och Casino är borta ur menyn.
- `media-thin.ts --ta-bort` (arkiv och papperskorg, inte studions radering) ändrar ännu registret före filerna.
- Betalda anrop: ett 429 eller 5xx på saldofrågan före anropet förbrukar en godkänd tagning fast inget skickades
  (`tools/runway-api.ts`; så var det före städningen).
- Småfel i koden som dokumentgenomgången fann 2026-11-28 och som inte är rättade: inget skriver `data/media-fit.json`
  fast två filer läser den; `lager-remove.ts` och `media-thin.ts` säger ännu "Spelet spelar den" i sina texter;
  `studio/lib/rounds.ts` läses bara av ett test; `lyft-kolla.ts` och `lyft-till-docka.ts` nämner verktyg som inte finns
  (`mat.ts`, `koreo-giv.ts`, `ren-giv.ts`); `data/speech-patches.json` pekar på filer som inte finns.
- Hans anteckningar om raderade prov står kvar i `data/proof-notes.json`.
- Kling 4 ger 24 bilder per sekund, minst 3 sekunder, och kan göra en enstaka ruta där hela bilden skalas (`--hall`).
- Den externa domaren ser inte det riktiga klippet, så den fäller det den riktiga dealern faktiskt gör.
- Fullmaktens dagstak räknar bara den här utcheckningens liggare. Ingen granskare kan höra: ljud bedöms av Jakob.

Önskemål, inget beställt (2026-11-11, 2026-11-13): ett tredje och fjärde dealerkort, kaffe ur en mugg i bilden, en
animation på bordet, marker som dealern tar och betalar, en andra spelarfigur.
