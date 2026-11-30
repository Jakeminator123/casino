# Status

Läget, nästa steg och det som väntar på Jakob. Ersätt det som inte längre gäller; historien står i Git. Målet står i
`PROJEKTET.md`, hur han vill att det ska se ut i `domen/DOMAR.md`.

## Läget (2026-11-30)

- **Standarden är livebordet,** mätt ur filmen: kameran, bordet, skon, korten och kortplatserna (`standarden/table-live.ts`,
  `space.ts`, `standard.ts`; `standarden/MATT.md`). Antaget och inte mätt: bordets höjd över golvet. Plats 1 är
  närmast skon sedan 2026-11-29.
- **Kortplatserna följer en regel** (2026-11-29, `LIVE.cardRule`): 56 platser, sju per plats och sju för dealern. Tolv
  är mätta i filmen (kort 1 och 2 på plats 1–4 och 7, plats 1:s tredje och dealerns första); plats 5:s och 6:s första
  kort är spegelbilden av plats 3:s och 2:s; resten ligger ett steg från kortet före, 2,9 cm åt spelarens höger och
  3,8 cm in mot dealern, åt samma håll vid alla platser. Dealerns kort ligger 6,7 cm bredvid varandra. Där något är i
  vägen viker raden, och platsen säger vad (`turnFrom`, `MATT.md` avsnitt 3).
- **Grunddockan finns** (`grund`): kroppen är källornas medel (`live-bj/data/kroppar.json`), och samlingen
  (`dockan/rorelser/samling-grund.json`) har 28 givar (kort 1 och 2 till plats 1–7, en variant per källa; 12 är äkta,
  resten riktade om från närmaste plats), 35 byten till kort 3–7 (bara givens andra halva, från en källa per kort,
  alla riktade om; spelas efter den källans skon till bytet), fyra väntor, till skon och hem. Alla börjar och slutar i samma A1 och A2.3;
  handbytet A2M är ett per källa, så en givs halvor paras bara inom samma källa. En persondocka får hela samlingen.
- **Rörelserna är inte rätt än, och ingen film av grunddockan är dömd av honom.** En granskare fällde sekvensen;
  kvar av det: höger axel går sönder mot plats 6 och 7, händerna står på fingertopparna i väntorna, ansiktet blundar
  och ler, bålen lutar mer än källornas, och högern når inte i tre rutor till P4.C2.
- **Handbytet, greppet och vändningen är gjorda om efter spårningen** (2026-11-29, sett i dockans närbilder av en
  agent, inte dömt av honom; provet `handbytet-som-filmen-20261129`): från bytet ligger kortet under högerns fyra
  fingrar med tummen under kanten, vänds i handen kring långsidan vid pekfingret (på kant mellan tummen och
  pekfingret, framsidan mot tummen: åt andra hållet än förr) och läggs plant under tummen. Kortet är lite böjt i
  greppet (rutans `card.b`, som editorn ritar). Vänstern går tillbaka till skon på 0,3–0,37 s i källans fart.
  Frasses givar till plats 3–5 tar inte längre omvägen: en giv tar det sista mötet mellan händerna före landningen,
  inte det förra kortets (två lyft hade två handbyten). Det dragna kortet går framför nästa kort i skon i stället för
  genom det. Kvar: vänsterns fingrar i själva bytet (pekfinger och tumme, filmen har lång- och ringfingret), Frasses
  kort lyfts cirka 6 cm i bytet (filmen knappt 2), tummen är knölig när kortet står på kant, vändningen är jämnad
  till högst 40° per ruta (filmen är fortare), och landningen är inte ändrad.
- **Spårningen av kort och händer** är gjord för två givar, Danilos och Frasses kort 1 till plats 4
  (`live-bj/verktyg/spar.py`, `live-bj/data/spar/`), och det den säger om bytet står per källa i
  `dockan/verktyg/lyft-till-docka.ts` (`SPARAT`). Vänsterns tumme är i de två givarna 1–5 cm från kortet medan det
  glider och nära kanten först när det lyfts; om den böjer kortet går inte att mäta där.
- **Rörelseschemat** (`dockan/rorelsekatalog.json`, studions Karta): 7 ankare, 8 stadier och 22 rörelser,
  varav 6 finns, 4 delvis, 11 saknas och en är ett förslag (högern direkt till nästa kort). Saknas: givarna där
  vänstern ger ensam (alla dealerns egna kort), korten in i lådan, svepet och väntan under insatserna. Filmen har inte
  det dolda kortets vändning eller markerna.
- **Editorn** (`dockan/editor/`, studions Dockan) spelar en rörelse eller en sekvens och filmar genom sju
  kameror: livebordets är mätt, de sex andra räknade ur den. Sedan 2026-11-30: **tagningar** (allt som gör en
  uppspelning till den den är sparas under ett namn i `dockan/tagningar/`, utanför Git; öppnas igen, också med
  `?tagning=<namn>`; spelas in genom en kamera eller alla sju, med tagningen sparad bredvid varje film), **kort 1–7** till
  en plats, och listan **Alla rörelser** med schemats rörelser för dockan som finns eller saknas. Den fria kameran står
  kvar vid ett byte av docka. Inte prövat i en riktig webbläsare: att dra med musen i en öppnad tagning, och valet i
  listan med ett klick. Ett byte av plats, kort eller docka lämnar tagningen, och osparat försvinner utan fråga. En film
  av en tagning räknas inte till en rörelse i Karta, Spegla eller Biblioteket.
- **En ny dealer ur bilder:** `python personen/ny_dealer.py <person>` (skillen `ny-dealer`) går utan handpåläggning fram till
  de färdiga anropen. Prövat efter ombyggnaden 2026-11-29 på en framställd person (steg 1–6, cirka tio minuter, inget
  betalt lagt): måtten, dockan, rörelserna, dockfilmen och sju anrop för 289 krediter; körningen är återställd.
  Persondockan blir ännu nästan grunddockan: kön, längd, händer och form tas inte ur bilderna.
  Sättet för filmen: fyra ankarbilder och tre klipp i Kling 4 med dockans film som referens (skillen `runway`).
- **Camila finns som persondocka** (`camila-herrera`, 2026-11-29, en person som inte har körts förut): måtten, dockan
  (grunddockan med hennes huvud, 22,9 × 15,8 cm; allt annat inom mätningens osäkerhet), raden i
  `dockan/kropp/persondockor.ts` och hela samlingen. `ny_dealer.py --ankarklipp` tar nu också sekvensen från vilan
  till vilan (`--fran-vilan`: A1, A2.3, A2M, A3P4C1, A2.3 med kortet, A1 med kortet; sex ankarbilder och fem klipp),
  dockan i halv fart (`--fart 0.5`), en enda film med alla stadier och hela dockfilmen som referensfilm (`--en-film`)
  och en enda film genom ankarbilderna utan referensfilm (`--bara-ankarbilder`).
  Anropen för alla tre är skrivna i `domen/prov/camila-fran-vilan-20261129/original/`. De sex ankarbilderna är
  lagda och hämtade 2026-11-29 på hans ord (51 krediter; agentens läsning: samma kvinna i alla sex, och bordet läses
  som ett bord). Klippen är inte lagda: fem i hel fart 425, fem i halv fart 425, en film genom bara ankarbilderna
  118, efter listpriset. Den första filmen är gjord som `--en-film` skriver den (113 krediter) och har hans Bra
  (2026-11-30: "bra om än inte perfekt"); dockans egen film av sekvensen fick Inte bra, och han ser att hon har väldigt
  stora händer (grunddockans hand är en mans, 19,1 cm från handled till långfingrets topp). Efterarbetet är prövat gratis på sekvensen med dockans film i klippens ställe.
- **Varningen i en levererad film finns** (`node domen/domare/kortet-mot-dockan.ts`, 2026-11-30; hans ord: "om kortet är
  igenom handen … varnas det"): den jämför filmens kort med dockans i samma ögonblick och varnar för fingrar genom kortet,
  ett kort som är borta, blekt, i fel storlek eller färg, och ett kort till. På Camilas film varnar den i handbytet (ruta 42,
  43, 45, 46, 47) och inte i landningen eller vilan. Den ser inte greppet och mäter inte kortet i skon eller på kant i
  vändningen (47 av 121 rutor där): de granskas med ögat som förut. Gränserna är satta på en enda film.
- **Det målade rummet är förberett och oprövat** (2026-11-29): molnsessionens sätt med vår docka som ställning.
  Camilas sex gröna ankarbilder görs om med Nano Banana 2.1 till en bild med bord, kasinorum och rummets ljus
  (grundbilden först, de fem andra med den som rum; 36 krediter), och mellan dem fem klipp där MiniMax H3 Max hittar
  på rörelsen (200) och fem där dockans film styr den i Kling 4 (425). Anropen ligger i provets
  `original/malat-rum/anrop/` med `kostnad.json`; inget är lagt. Modellen molnsessionen använde (MiniMax H3 Lite,
  `hailuo3_lite`) saknar rad i Runways prislista och går därför inte att lägga; de fem anropen väntar i
  `anrop/vantar-pa-pris/`.
- **Den äldre dealerns flöde är borta:** spelet, klippbanken, kortplanen, beställningskön och deras register. Allt
  äldre står i Git under märket `fore-stadningen-20261128`, och hans kortplan och sparade utseenden också i arkivet
  `casino-arkiv-paow-och-forra`.
- **En mapp per uppgift** (2026-11-29): `studion/` (sidorna och servern), `scenen/`, `filmen/`, `domen/`, `lagret/`,
  `dockan/` (med bygget i Blender i `dockan/bygge/`), `personen/`, `standarden/` och `live-bj/`; mapparna
  `blackjack-dealer` och `avatar-auto-pipeline` är tömda. Servern står i repots rot, och en adress
  är filens väg i repot (3D-sidan på `/scenen/`, den gamla adressen leder dit). Verktygens eget på datorn (liggaren,
  kvittona, loggarna) ligger i `.runtime/` i roten.
- **Media** står i kartan `lagret/karta.ts` (studions Biblioteket), varje ställe räknat ur sin egen mapp, och raderas på
  ett sätt, `lagret/radera.ts`. Inget raderas av sig självt. Proven ligger i `domen/prov/`, scenens bilder i
  `scenen/media/`.
- **Studion** (`http://127.0.0.1:4319/studio/`): Start, Avatarer, Dockan, Karta, Beställ (de betalda anropen ur
  liggaren, bara läsning), Granska (proven), Mått, Scenen (3D-bordet utan dealer), Spegla (vår vy över filmen, ruta
  för ruta), Biblioteket och Beslut. Beslut är tomt.
- **Pengar:** Runway 2 914 krediter (1 013 använda 2026-11-30, varav två prov med den nya dealern 115: två filmer med två givar, 136 och 72, filmen till alla sju
  platser 475, och den nya dealern 215; 164 använda 2026-11-29:
  Camilas ankarbilder 51 och första film 113), Meshy 363. Ramarna står i rotens `AGENTS.md`.

## Nästa steg

**Ordningen nu** (2026-11-30, efter hans tre punkter om vilan, givarna och gesten mellan dem, och tre utredningar av
underagenter som inte ändrade något; talen är deras, och det huvudagenten själv har prövat eller sett står sagt):

- **Vilan (A1) först.** Ankaret är byggt ur Danilos väntan 1, där vänstern ligger vid plats 2 och högern mot skon
  (lyftets egna ord; prövat): händernas mitt ligger 9,5 cm åt hans vänster. Handen står på tummens och pekfingrets
  toppar med handflatan 2,6–3,0 cm över filten (sett i närbild; handledens 4,0 cm är ett antagande i `lyft.py`, och
  `ankaret()` i `lyft-till-docka.ts` gör handflatan vågrät). Bålvridningen på 7–18° som bygget lade till i alla fyra
  väntor är borta (2026-11-30, sett i bild uppifrån före och efter): `kroppen()` räknar en väntans vridning mot väntans
  egen axelbredd (medianen, med 2 % marginal: 1 % smalare axlar är redan 8°) i stället för mot en "full bredd" ur andra
  filmstycken. Axlarna går nu 4–12 mm från A1 (förr 24–56; källans 3–7), och bara de tolv väntfilerna ändrades. Givarna
  är orörda: där står den fulla bredden kvar, och i `danilo-hoger-plats-6` slår den i taket 20° i alla rutor (bredden
  35,6–36,9 cm mot 39,2), så det som syns i given till plats 6 är bara åt vilket håll händerna är (axellinjen svänger
  −5° till +10°); utredningen lade också armen som viker in på vägen hem på den räkningen. Händerna är låsta i väntorna
  (prövat: samma punkter i första, mittersta och sista rutan), medan höger armbåge ännu går 30–50 mm från A1 i tre av
  väntorna (källans 15–24). Byggordning:
  A1 med händerna liggande på filten framför honom (läget väljer han ur stillbilder); A2.3
  och givarna prövade tal för tal; källans små rörelser i händer och armar; sex slingor på 0,8–1,9 s som börjar och
  slutar exakt i A1. En ny A1 gör om `till-skon`, `hem` och väntorna för alla dockor, och ankarbilderna A1 och A1 med
  korten görs om vid nästa beställning.
- **Mellan givarna.** Gesten han ser är högerns sväng på vägen hem efter varje kort (41,5–129°, median 89°, i alla 91
  givfiler; 35° av den sitter i ankaret A2.3, där handen ligger knäckt mot underarmen). Källorna går aldrig hem när
  nästa kort följer inom 0,7 s (Danilo 0 av 18, Frasse 0 av 53). Grunden står orörd; bredvid byggs svansar från rutan
  där handen lämnar kortet: källans lugnare vridning, och direkt till nästa handbyte (HEM-TILL-BYTET), valda efter ett
  skrivet mönster.
- **Frasses givar.** Felen sitter mest i hans första halva (`lyft-grund-till-bytet-frasse`, 18 rutor mot Danilos 30;
  prövat), som alla hans givar delar: vänstern och kortet hoppar i ruta 9–11, kortet lyfts 6,5 cm i bytet (hans egna
  handställningar saknas), och högerarmen går in i bålen. Landningarna håller (0–5 mm).
- **Ur filmen.** Nästan allt som saknas i schemat finns i talen; verktygen fattas. Redan lyft men kastat i bygget:
  vägen hem direkt till vilan (två lyft) och högern direkt till nästa handbyte (sju lyft). Ordning: väntor valda efter
  var händerna är (ger grundklippet vid skon och vilan under insatserna), vägen hem till vilan, ett fönsterläge i
  `lyft.py` (svepet), dealerns uppvända kort, det dolda kortet (vänstern ensam), vändningen, korten in i lådan.
  Pekning och marker finns inte i filmen. Fel i mätningen som står i vägen: `rorelser.py` kallar 39 av 78 givar
  "vänstern ensam" (högern räknas bara när den går till en spelarplats), väntorna väljs bara efter längd, Frasses
  lägen ligger 4–9 cm isär och blandas ihop, och de tre kända felen om dealerns kort.
- **Lärdomar ur hans äldre repo `dealer`** (läst av en underagent 2026-11-30, för logiken och inte för att efterlikna;
  inte prövat av huvudagenten). Där måste vilans klipp spela klart innan en giv kan börja, så klippets längd blev
  väntetiden (4–5 s, upp till 8); att klippa in mitt i vilan eller spela ut den fortare gav de upp. Korta slingor genom
  A1 löser det. Bara viktad slump räckte inte i vilan (de ovanliga gesterna kom aldrig): det blev ett mönster, aldrig
  samma klipp två gånger i rad, två lugna och sedan en gest, och ingen av de senaste gesterna. Vad som följer avgör
  vägen efter ett kort: nästa kort direkt ger högern till nästa handbyte, rundans sista kort vägen hem till vilan. En
  ordnare för en runda är en ren funktion från spelets händelser till en lista klipp, som säger varför den valde och
  var det saknas något, med ett frö så att samma runda kan spelas om; ett test håller att varje steg börjar där det
  förra slutade. Fällor där: en ny ankarbild fick äldre filmer att hoppa vid huvudet, och returerna slutade 2–3
  bildpunkter från vilan och ljusare, så att skarven syntes.

1. **Handen och handbytet för hand** (hans ord 2026-11-30): persondockans hand får personens storlek (grunddockans är en
   mans: 6,9 cm över knogarna mot hennes mätta 5,9, alltså 17 % bredare; längden mäts olika och jämförs inte rakt av), med kortet fäst i handens
   kontaktpunkter; handbytets få rutor görs som handställningar satta för hand som rörelsen går mellan, i stället för ur
   mätningen och regler. Hans påpekanden går in där: kortet mellan högerns pekfinger och tumme, inga utsträckta
   vänsterfingrar och buktningen åt andra hållet. Läget 2026-11-30: handbytet av tolv handställningar satta för hand
   (`dockan/kropp/handstallningar.ts`) är ihopslaget och alla dockor har det. Frasses giv tar kortet som Danilos (det låga
   bytet i spårningen är inte med). Kvar av handbytet: filmerna i långsam fart och ett prov för honom, vänsterns pekfinger
   genom kortet i ruta 27 enligt kontrollen, handleden mot underarmen, och handens storlek per person. Hans prioritet samma
   dag: att dealrar kan skapas generellt, för vilken kropp som helst ("tjock/smal/lång/kort/kvinna"); Viktor är provperson,
   inte målet. Det arbetet är ihopslaget (2026-11-30, provet `armbagen-for-olika-kroppar-20261130`, agentens läsning, väntar på
   hans blick): armbågen räknas för hela rörelsen på en gång (`armbagensVag` i `lyft-till-docka.ts`, `jamnVag` i
   `kropp/lyft.ts`) och sidan vrider den inte längre. I grunddockans filer ändrades bara armbågens fält (R.e, L.e) och
   kvittots handledsvinkel; händerna, kortet och raderna är tal för tal som förut. Synligt: grunddockans högra armbåge
   ligger lägre och ut åt sidan på vägen hem (förut lyft framåt vid 0,40–0,80 s), och Viktors arm går inte längre in i
   bålen. Kroppsprovet (`node dockan/verktyg/kropp-prov.ts`) kör alla rörelser på tio kroppar i ytterkanterna: ingen har
   en armbåge som hoppar eller en hand som inte når. `ny_dealer.py` steg 4 kör provet på en ny docka och stannar före de
   betalda stegen vid hårda fel (`--trots-kroppen` går vidare). Danilos giv är förvalet för alla kortplatser utom första
   kortet till plats 7, som är kvar hos Frasse: Danilos giv dit vänder kortet genom ett kort på plats 6, och det kräver en
   bestämd ändring av den given. Danilo har ingen egen giv för första kortet till plats 3, 5, 6 och 7: de är hans giv till en
   grannplats riktad om 10–22 cm. Sidan Dockan har ett val "Givens källa", Danilo eller Frasse, och kommandot `--kalla frasse`.
   Kvar: armen är nästan rak i 78 av 99 rörelser, handleden över 50° i 62, och kontrollraden "höger armbåge hoppar" gick
   från 10 till 15 filer (armbågen skjuter i sidled när armen är rak). På hans ja: en film av Viktor med bara Frasses
   givar till några platser (cirka 200 krediter: nya ankarbilder för Frasses handbyte och filmen i 720p).
2. **En ny dealer hela vägen är gjord** (2026-11-30, provet `viktor-fran-vilan-20261130`, väntar på hans dom): standardbilderna
   28 krediter, ankarbilderna 51 och filmen med två givar i Kling 4 i 720p 136, alltså 215. Kedjan kördes med dockan som den
   är (det gamla handbytet, grunddockans hand), mot hans ord att anpassningarna skulle göras först, eftersom han inte ville
   vänta i timmar; anpassningarna nedan gäller nästa film. Fotosteget gjordes för hand och står nu i kommandot:
   `--steg 0` gör standardbilderna och `--plats 4,6 --en-film` filmen med flera givar.
   Hans ord om provet i chatten: "Allt ser mycket bra ut", utom dockans sista halva sekund: högra armbågen på vägen hem till
   vilan. I Granska satte han Inte bra på dockans film ("Viker in arm sista 0,4 sek på onaturligt sätt") och Inte bra på
   filmen: "just den konstiga armen som fäller". Två prov till med Viktor är lagda på hans ja 2026-11-30 (Kling 4 i 720p):
   vilan som slinga, med dockans första väntan som referensfilm och A1 som både första och sista bild (76 krediter), och
   given till plats 4 utan dockans film, bara ankarbilderna A2.3, A2M och A3P4C1 och en text (39). Väntornas klipp är 4–6 s;
   hans idé är klipp på cirka en sekund som alla går genom A1. Båda proven är levererade och ligger i provet som film 5 och 6
   (filernas nummer; i Granskas lista, som bara räknar filmerna, står de som nummer 3 och 4),
   granskade i närbild av en agent som inte beställde dem (film 5 Bra som vila; film 6 Inte bra: kortet dyker upp vid
   högerhanden ur tomma luften i ruta 6 och kommer aldrig ur skon; det står i provet). Film 6 har hans Inte bra
   (2026-11-30: ankarbilderna "så fel"; han läste den påhittade omvägen som en ankarbild till. Filmen fick tre: vid skon,
   handbytet och kortet på plats 4). Film 5 är inte bedömd av honom: vilans sista ruta är nästan lik den första (PSNR 39 dB mot 27 dB mot mitten), så
   slingan sluter sig; i given utan dockans film bär högern först ut kortet åt sidan och tillbaka före handbytet, en
   rörelse filmmodellen hittade på.
   Mätt i editorn: Viktors armbåge går 17 cm in mot kroppen och 28 cm bakåt och hoppar tillbaka på en ruta (grunddockans
   går 4 cm och 10 cm, jämnt). Dockan har bredare axlar och längre överarm än grunddockan men samma handlägen, och
   armbågens uträkning håller inte för det: den ska följa sin förra ruta och aldrig gå in i bålen. Det rättas först i
   nästa omgång på dockan. En oberoende granskare (inte hans ord) säger Nja om filmen, på samma nivå som Camilas film 10:
   takten 0,07 s efter dockan, en felritad ruta per handbyte, korten kvar, och slutet går tillbaka till början. Nytt: filmens
   första ruta är inte ankarbilden (ansiktet är omritat med slätare hud och högre hårfäste), och ankarbilden i vilan har
   högerhanden 51 bildpunkter fel hos både Camila och Viktor, så felet sitter i steget som gör den bilden.
   Bakgrunden (hans ord 2026-11-30): en person som inte har körts förut, ur tre dåliga foton som görs om
   med AI till de tre standardbilderna, sedan mått, docka, rörelser, dockans film, ankarbilder och filmen med två givar
   (vilan, plats 4, plats 6, vilan) i Kling 4. Personen är hans vän, som enligt honom har samtyckt; fotona ligger i
   `personen/bilder/viktor-berg/kalla/` (utanför Git, artistnamn) och visar bara ansiktet, så kroppen i standardbilderna blir
   bildmodellens gissning. Hans ja i chatten: "Kör hela vägen, 720p", högst cirka 260 krediter (standardfotona cirka 30,
   ankarbilderna cirka 51, filmen 170 efter listpriset). Före körningen: handbytet för hand ihopslaget, Danilos giv som
   förval för alla sju platser med Frasses som variant, och persondockans hand i personens storlek med samma ställen på
   handen mot kortet.
3. **Metoden vidare** (`filmen/METODEN.md`, hans 5/5 på film 10): `ny_dealer.py --plats 4,6 --en-film` skriver filmen för
   flera givar (Camilas anrop för två och sju givar skrevs av engångsskript före det och ligger i provets `original/`).
   Kvar: efterarbetet (utskärningen och kortens valörer) för en enda film, och samma sekvens genom de andra platsernas
   kameror. Betalt, på hans ja.
4. **Styckningen och facken** (hans ord 2026-11-30: styckningar ska vara "exakta och precisa", och sättas in i Karta och
   dockans schema som "slots som fylls på med material", också från olika vinklar). Inte byggt. Upplägget: ett fack är en
   rörelse i schemat för en plats och ett kort; det fylls per person och kamera. Ett filmregister har en rad per klipp:
   fack, person, kamera, fil, ankare i början och slutet, exakta rutor och hans dom. Karta visar facken och vilka som har
   material. Klippunkter räknas ur dockans rutor (ankarets ruta, filmens bildtakt och den mätta eftersläpningen), aldrig för
   hand. En skarv är sömlös bara där filmen står i en känd bild: i början och slutet (ankarbilden) och när kortet ligger;
   vid skon och i handbytet ligger handen upp till 3 cm fel. Byggstenarna är därför slingor genom A1 och klipp med
   ankarbild i båda ändar. På hans ja samma dag ("kör alternativ 1"): Viktor från plats 1:s kamera med två givar, cirka 220
   krediter (ankarbilder från den kameran 51, filmen i 720p 170). Armbågen är rättad, och `ny_dealer.py` har valet
   `--kamera` (`spel`, `plats1`–`plats3`, `plats5`–`plats7`; steg 5 och 6 med `--ankarklipp`): det som sägs om bilden till
   bildmodellen räknas ur den valda kameran, en omgång har en kamera, och steg 7 och `kortet-mot-dockan.ts` känner ännu
   bara livebordets. Från plats 1 ser dockan i vilan förbi kameran (blicken går mot livebordets kamera, cirka 50 grader
   åt sidan), kortet i skon står med kanten mot kameran, och ansiktet ska ritas från sidan ur bilder tagna framifrån.
   Det exakta priset sägs till honom innan något läggs.
5. **Spårningen till alla givar** (cirka 90, fem timmar på processorn): ett läge i `spar.py` för alla givar ur
   `live-bj/data/rorelser.json`, med paret giv och kort kontrollerat, och givarna med vänstern ensam.
6. **Handbytet väntar på hans dom** (provet `handbytet-som-filmen-20261129`, och Spegla med de två nya
   inspelningarna); det som är kvar står under Läget. Sedan plats 1:s
   rad (hans dom ovan), och Dockans ord mot schemat: delarna säger sina ankare (A2.3 → A2M), "Väntan" heter som
   schemats varianter i vila (A1 → A1), kort 2 sägs i en sekvens, en knapp för en hel runda (i dag bara med adressen
   `?sekvens=`, där korta namn som `p1` och `p1c2` är samlingens förval) och en länk från Dockan till Karta (Karta
   länkar redan till Dockan). Dockan byter rörelse utan att ladda om sidan (i dag laddas bordet och dockan om vid
   varje val), och får ett visningsläge som streckgubbe: lederna och handens 21 punkter som streck, som i spårningens
   ark (hans ord 2026-11-29). Karta visar kort 3–7, som bara har givens andra halva, som rutor
   "från bytet" som spelar kortet i Dockan (14 hela och 35 från bytet av 56; 2026-11-30); dealerns kolumn är tom, för de
   rörelserna är inte byggda.
7. **Rörelsernas övriga fel rättas** i `dockan/verktyg/lyft-till-docka.ts`: tummen i vändningen (yttersta leden
   böjs 110° i ruta 36 av given till plats 4, där en tumme klarar cirka 80°, och slår tillbaka 100° på tre rutor:
   det är knölen han ser; benen är rätt till antal och längd, 32, 38 och 24 mm), vänsterns fingrar i bytet, Frasses
   låga byte, landningen (handen står på fingertopparna med handleden 7 cm upp, lyftet har den 2–3 cm), höger axel,
   högerarmen in i bålen (fler rutor i Frasses givar sedan de tar rätt handbyte), väntornas händer och ansikte.
   Stolen är borta ur dockans film i `ny_dealer.py` (steg 5, 2026-11-30); editorns egna inspelningar har den kvar.
   Först därefter får grunddockans film en oberoende blick och visas för Jakob.
8. **Scenen får sina nya delar:** dealerns utskurna film, korten ur dockans tal och platsernas kameror; kortplatsernas
   ramar bort ur bilden. Det måste ses i bild.
9. **Dealerns egna kort och de andra rörelserna** (utredningen 2026-11-30; tiderna i filmen står i `live-bj/README.md`): i
   filmen får dealern sitt första kort öppet av högern, och sitt andra som sista kort i given med ryggen upp, av vänstern
   ensam; när spelarna är klara vänds det dolda kortet. Ordningen att bygga i: (1) dealerns kort 1 och det dolda kortet
   (vänstern ger ensam, nytt i `lyft.py`; ankarena A3DC1 och A3DC2), (2) vändningen (kräver spårning av greppet), (3)
   högern direkt från kortet till nästa handbyte (HEM-TILL-BYTET), som tar bort handsvängen mellan givarna, (4) väntan
   medan spelarna väljer (A1V) och vilan under insatserna (A1S) som slingor, (5) svepet in i given, (6) handen hem till
   vilan efter sista kortet, (7) korten in i lådan. Pekningen och markerna finns inte i filmen och ritas för hand.
   Mätningens tre fel om dealerns kort (blå rygg, resan till skon, kortlekens byte) är inte rättade. Sedan en ordnare
   för en hel runda.
10. **Dockan och editorn:** dockan ställs upp, eftersom dealrarna står (hans ord 2026-11-29; `LIVE.dealer.sits`,
   `dockan/kropp/sitter.ts` och stolen säger ännu att hon sitter); händerna och axelns yta, en persons kön, längd och form; handens leder som visningsläge
   och zoomen. Källornas egna dockor (Danilos och Frasses) kan göras valbara i editorn som referens.
11. **Avatarer:** skapa och ta bort en avatar på sidan (allt utom fotona), och en tidslinje över stegen som gör
   dockan, med det varje steg producerar (hans ord 2026-11-29).
12. **Media in i Git** när grunddockan är dömd: grunddockans och bordets modeller, så att editorn går utan Blender.
13. **En persons film med samlingen,** från en kamera tills han säger ja, sedan alla sju. Betalt, på hans ja. Med den
   första filmen skrivs filmregistret, en rad per film som finns (i dag finns ingen film att föra in).

Ombyggnaden av repot är gjord (2026-11-29): den äldre dealern är borta och varje mapp har en uppgift. Planerna, kartorna,
granskarnas svar och bilderna före och efter ligger bredvid repot i `casino-arkiv-paow-och-forra/underlag-stadningen-20261129/`.

## Väntar på Jakob

- **Hans ja med priset: Viktor från plats 1:s kamera, 221 krediter** (sex ankarbilder 51, filmen i Kling 4 i 720p 170).
  Dockan är filmad genom den kameran utan stolen, och de sju anropen ligger skrivna i provets `original/plats1/anrop/`;
  inget är lagt. Att veta före: i vilan ser han förbi kameran (samma rörelse som från livebordets kamera, sedd från
  sidan), huvudet ligger nära bildens överkant, och ansiktet ritas cirka 45 grader från sidan ur bilder tagna framifrån,
  så de två första ankarbilderna (19 krediter) bör ses innan resten läggs. Huvudagentens råd samma dag: vänta tills
  vilan (A1) är byggd om, eftersom filmen börjar och slutar i den och två av de sex ankarbilderna är vilan.
- **Var händerna ska ligga i vilan** väljer han i Beslut (kortet `vilan-handernas-lage`) ur provet
  `vilan-var-handerna-ligger-20261130`: A där de ligger i dag men liggande (sned: händernas mitt 9,5 cm åt hans vänster,
  och högerns handlov får inte plats på filten), B båda på filten 10 cm framför kanten (över hans egna kortplatser), D
  handlederna på bordets kant med fingrarna på filten (hans tanke om kanten; håller bäst och ser mest avslappnad ut,
  agentens läsning). C, där Danilo har händerna, håller inte: händerna går genom varandra. Inget är inbyggt. B och A:s
  vänster kräver att bygget låter underarmen ligga an mot rullen i vilan; D kräver att `ankaret()` och `lyft-kolla.ts`
  känner rullen under handen. En vald A1 gör om 21 filer (vilan, fyra väntor, `till-skon` och `hem` för tre dockor); A2.3
  och givarna rörs inte.
- **Bakgrunden för sig, dealern insatt** (hans idé 2026-11-30): bakgrunden görs utan dealer genom samma kamera som
  filmen, och dealern skärs ut ur den gröna filmen och läggs på den. Prövat utan kostnad på Viktors film med två givar
  (film 4) genom livebordets kamera, med `filmen/efterarbete/lagg-pa-bord.ts`: på vårt eget bord, och på en bild av
  3D-scenen med hans utseende `casino` (rummet, filten utan tryck). Utskärningen och skuggorna på filten håller hela
  filmen (217 rutor, sex minuter). Hans ord om provet på 3D-scenen: bordet i Dockans vy är den enda standarden för
  3D-vyer, och Scenens eget bord och rum hör inte in nu. Scenens bord saknar ramen bakom dealerns kant, så provet på det
  fick en glipa vid hans mage; på Dockans bord finns ingen. Kvar: en bakgrund bakom Dockans bord (grå i dag); spårkortet
  står kvar (vårt eget kort är inte prövat på en film med flera givar); stolen syns. Den andra vinkeln (plats 1:s
  kamera) kräver filmen därifrån, en bild av Dockans bord genom den kameran och att verktyget mäter det gröna genom den. Filmerna ligger
  utanför repot, i mappen `cc` på hans skrivbord. En agents läsning, ingen dom.
- **Molnsessionens sätt prövas parallellt** (hans ord 2026-11-30: "kanske är värd att undersöka, men ska inte vara den
  enda vägen just nu"; kedjan där dockan styr är huvudspåret). Förslagen (ur molnsessionens överlämning, som står kvar i Git-historien): det målade rummet som
  ett prov mot film 10, med film 10:s anrop oförändrat utom ankarbilderna, som målas i ett rum ur 3D-scenen (cirka
  180–210 krediter i stället för 661; först rumsbilden ur 3D-scenen, cirka 6 krediter, som han ser innan något mer
  läggs), och dealern utlyft med skuggorna mot den rena rumsbilden, så att rum och bord kan bytas efteråt (inga betalda
  anrop). Inget är lagt: varje betalt steg väntar på hans ja i chatten. Molnsessionens två bästa filmer (den nya mannens
  giv med takten rättad, och samma giv från plats 3 bredvid livekameran) ligger utanför repot, i mappen `cc` på hans
  skrivbord. En agents läsning i närbild, ingen dom: ljuset, skuggorna på filten och rummet ser ut som ett foto och
  klippet slutar där det började, men kortet står på högkant mellan händerna i cirka 0,7 s i bytet, högern ligger kvar
  vid kortet i cirka en sekund, han ser aldrig upp, och bordet är bildmodellens eget. Recepten (texterna till
  bildmodellen och klippen, skriptet som rättade takten) finns bara i molnsessionen, som en agent på datorn inte når.
- **Hans frågor om de andra rörelserna** (2026-11-30) är utredda; svaren står i `live-bj/README.md` och under Nästa steg,
  Dealerns egna kort.
  Handen som vänder sig mellan givarna: dockans högerhand svänger 44–129° kring lodlinjen (91° för plats 4) på 0,37 s på
  vägen hem efter varje kort. Svängen är dockans egen brygga till ankaret A2.3, där handen ligger knäckt 35° mot
  underarmen; källan vrider handen mindre (64° på 0,7 s) och går oftast direkt till nästa kort. Den tas bort som egen
  gest: handen följer underarmen i bryggan, och HEM-TILL-BYTET införs. Dealern har ett dolt kort i varje runda (hans
  skärmbild hade rätt och det tidigare påståendet fel). Filmen zoomas ibland, men bara i partier som inte är mätta.
  Bygget kommer efter att `wt/kroppar` är ihopslagen.
- **Hans ja till fler filmer av Camila.** Den första (film 8 i provet `camila-fran-vilan-20261129`) har hans Bra. Förberedda
  och inte lagda, på hans uttryckliga ja: filmen genom bara ankarbilderna 118, dockans film gjord om med hennes foton som
  referensbilder 141 (Kling 4, `/v1/video_to_video`), Act Two med dockan som den som spelar 25, och det målade rummet
  661 (`original/malat-rum/`). En ny film där dockan styr (141) görs först när handbytet och handens storlek är rättade i
  dockan. Hans prov 2026-11-30, "en video från vila genom alla steg, men bara dela till två personer", är förberett i
  `original/tva-givar/`: dockan är filmad från vilan med kort till plats 4 och 6 och tillbaka till vilan (8,2 s, fylld till 9), och
  båda filmerna är gjorda på hans ja 2026-11-30 och ligger i provet: film 10, Kling 4 i 720p med ankarbilder bara för första
  given (136 krediter), och film 11, Hailuo 3 Lite, modellen molnsessionen använde, med dockans film och två bilder av henne
  som referens (72). Hans dom 2026-11-30: film 10 (Kling 4) 5/5 "för Camila och de två givar hon ger", film 11 Inte bra; en
  oberoende granskare ser på dem. Metoden står nu i `filmen/METODEN.md`. På hans ja samma dag är film 12 lagd: första
  kortet till alla sju platser i en film på 21 s, Kling 4 i 1080p (475 krediter; `original/alla-platser/`). Den är levererad och
  ligger i provet som film 12 och väntar på hans dom. En oberoende granskare (inte hans ord) säger Nja om film 10 och 12 och
  Inte bra om film 11: film 12 håller lika bra i sjunde given som i första, och alla sju korten ligger kvar, men varje
  handbyte har en till fyra felritade rutor (fler i Frasses givar till plats 3 och 7), händerna är 10–20 % större än dockans,
  korten landar upp till 2 cm från dockans platser, och filmen slutar 4 cm från där den började (ingen sista bild). Saldot är 3 244.
- **Prov:** `handbytet-som-filmen-20261129` väntar på hans dom (dockans närbilder före och efter; agentens läsning,
  ingen domare; filmen jämförs i Spegla). `ny-dealer-fri-korning-20261129` har hans Bra (2026-11-29) med tre anteckningar och
  svar: han vill skapa och ta bort avatarer och följa stegen som en tidslinje (Nästa steg, Avatarer), och nästa fria körning
  görs med en person som aldrig har använts. Hans eget Bra har också `livebordet-klonat-20261127`, `danilo-frasse-kroppar-20261127`, tre av bilderna i
  `skon-med-liggande-kort-20261127` (två har hans anteckning utan dom; svaren står under dem) och, sedan 2026-11-29,
  `platserna-20261129`, `scenens-bord-mot-plattan-20261129` (två anteckningar med svar), `hela-filmen-indelad-20261127`
  och `visning-for-chefen-20261127`. `kortplatserna-en-regel-20261129`: Bra på given till plats 5, Inte bra på de två
  bilderna av alla platser, "bra nog att kunna testa": plats 1:s rad ska falla åt samma håll som de andras ("inte
  bakvänt"), plats 2:s kort 5–7 kanske en aning tätare mot spelaren, och dealerns första kort kanske ovänt (inte
  prio). Rättas när handbytet är inne (Nästa steg, Handbytet väntar på hans dom).
- **Frågor:** de fyra öppna i `DOMAR.md` (två ark som bara hans öga avgör; kortet vänds sedan 2026-11-29 åt andra
  hållet, med framsidan mot tummen, efter spårningen: säg nej om det är fel håll); om rutor ur filmen får skickas till den hyrda maskinen hos RunPod (inte brådskande);
  och ett namn som står kvar i Git-historien (skrivs om på hans ord, eller så görs repot privat).

**Beslut tagna i hans ställe 2026-11-29.** Han sa: "Har du smartare åsikter så ska det i detta skede ha större
företräde." Säg nej till enskilda rader, så ändras de tillbaka.

1. Reglerna är fyra; allt annat är råd, och agenten bestämmer själv och säger det efteråt.
2. `DOMAR.md` är en rad per sak. Vad dealern gör avgörs av filmen, hur det ska se ut av hans ord.
3. Där filmen visar annat än hans äldre ord gäller filmen: vändningen är ett halvt varv (inte cirka 100°), kortet
   läggs plant, vänstern drar nästa kort tidigt, pekning är sällsynt, och takten och blicken mellan ankarena är källans.
4. Dockan satt tills han sa hur det är. Han bekräftade 2026-11-29 att dealrarna står, så dockan ställs upp (Nästa steg, Dockan och editorn).
5. Kortplatsernas ramar syns aldrig i en inspelning eller film, och stolen tas ur dockans film.
6. Grunddockans hand blir källornas medel (cirka 18,7 cm), inte en medelmans, när dockan byggs om.
7. Ingen betald jämförelse med en persons egen riggade figur; ansiktet döms i den film som ändå ska göras.
8. Ett betalt anrop läggs inte av sig självt: kostnaden sägs och hans ja i chatten väntas in.
9. En tagning per klipp, och en ny bara av det som föll (förr två).
10. En oberoende blick räcker före hans dom; den betalda externa granskaren är ett val, inte ett krav.
11. "Två källor i dag, fler ur mer film" i stället för "bara två dealrar".
12. Kortplanen, klippbanken, filmregistret med bankens domar och den äldre dealerns träd är borta ur repot: inget
    läste dem längre, och registren var tomma. Hans egen kortplan från före platsbytet ligger i arkivet.
13. De ersatta arken under `../live-bj/rutor/` är raderade (på hans order), och ritade om under de nya namnen.
14. Modellerna av Kenjis och Amaras dockor är raderade.
15. Sju gamla prov utan hans dom är raderade: `lyftet-troget-filmen`, `livebordet-i-spelet`, `studion-i-roten`,
    `biblioteket`, `scen-ratt-film`, `studion-mindre-text` och `kartan-over-schemat` (alla `-20261127`).
16. Hans 27 anteckningar om sju raderade prov är borta ur registret; det bestående i dem står i `DOMAR.md`.
17. Inget rensar media av sig självt: verktyget för det är borta, liksom den äldre dealerns träd och tal. Den som
    gör något raderar själv det underkända. Scenens filer kräver nu ett andra klick (skon och lådan från Meshy är
    raderade, och deras plats i kartan är borta),
    det ett kort i Beslut nämner raderas inte förrän kortet är borta, och inget raderas ur en mapp kartan inte känner.
18. Nätkopians kod (`cloud/`, publiceringsverktygen, boten och Önskemål) är borta; kopian hos Vercel står kvar tills
    han säger till.
19. Meshy-vägen (från foton till en riggad figur), de fyra proven på en färdig figur, måtten ur en figur och
    vägväljaren är borta: det finns en väg, `ny_dealer.py`. Avatarer visar personerna med sina bilder, och delen
    Föremål och material gick med vägarna (modellerna visas i Biblioteket).
20. Ett filmregister i klartext ska ersätta de fyra tomma, som nu är borta; det är inte skrivet än.
21. Mapparnas egna regler i `standarddocka/` (nu `dockan/`) och `live-bj/` är borta; det som gällde står i mappens README.
22. Första mappflytten: `standarden/` har måtten, kamerorna, `matt.ts`, `MATT.md` och testerna som håller dem;
    `dockan/` har kroppen, rörelserna, schemat, editorn och verktygen; `DOMAR.md` ligger i `domen/` och filmens
    efterarbete i `filmen/efterarbete/`, så att inget flyttas två gånger. Paketen (three.js, sharp) installeras i
    repots rot, och `npm test` där kör alla tester. Docklabbets egen server är borta (ingen sida läste den), och
    bordets två plattor har en egen mapp skild från inspelningarna. Editorn heter Dockans editor och nås på
    `/dockan/editor/`; en egen genväg till `standarddocka\STARTA editorn.cmd` pekas om till `dockan\STARTA editorn.cmd`.
23. Scenen är skuren fri från den äldre dealern: valen V6-duken, rummen Kuliss och V6-plåt, de ritade korten över
    filmens kort, filmens gröna nyckel, skärpan som följde kortet och hyllan vid dealern är borta. Hans sparade
    utseende `casino` står orört och läses utan linsen, brickan och korten; rum, skimmer, oskärpa och duk är hans.
    Prövat bild mot bild: 46 av 48 bilder av scenen är lika i varje bildpunkt före och efter; de två som skiljer är
    hyllan (borttagen) och spelhallen (som rör sig av sig själv). Bilderna ligger i arkivet
    (`underlag-stadningen-20261129/scenen-fore-efter/`), och den förra dealerns rum och duk (`room.png`, `table.png`)
    i `casino-arkiv-paow-och-forra/scenen-forra-dealern/`.
24. Studions sidor utan den äldre dealerns klippbank: Granska är proven; knapparna för bankens tagningar (Primär,
    Godkänd, Variant, Underkänd), hans klick i Beställ för att godkänna en beställning, dealerväljaren och knappen
    "Öppna spelet" är borta. Beställ visar de betalda anropen ur liggaren och lägger ingenting; ett betalt anrop går
    på hans ja i chatten.
25. Beställningskön är borta också i servern: ordrarna med utkast och godkännande, protokollet, Material (bildernas
    roller och hans Godkänn och Underkänn av en bild), bankens domar (Primär, Godkänd, Variant, Underkänd,
    arkiverad), dockans filmer för beställningarna med styrbilderna, den äldre dealerns efterarbete och verktyget som
    lagade en film. Ett betalt anrop är en anropsfil som läggs och hämtas med `filmen/runway-api.ts`.
26. Priserna står på ett ställe, pristabellen i `filmen/fullmakt.json`, och klienten vägrar ett anrop som säger
    mindre än tabellen eller vars modell saknar rad där. Tabellen har rader för det som används (GPT Image 2.6 i två
    format, Kling 4, Aleph 2, WAN 3); ett annat anrop kräver att raden skrivs in först. Saldot står inte längre i
    filen: klienten frågar Runway, och Beställ visar det nyaste liggaren känner. Hans tak är orörda.
27. Mappen `blackjack-dealer` är tömd i en flytt till `filmen/`, `scenen/`, `domen/`, `studion/` och `lagret/`, och
    `STATUS.md` står i roten. Servern står i repots rot och lämnar bara ut det som är nämnt adress för adress;
    3D-sidan nås på `/scenen/`, och `/scene3d.html` leder dit. Verktygens eget på datorn ligger i `.runtime/` i roten.
    Runways nyckel läses ur `filmen/.env.local` (och rotens), och han flyttar filen själv. Registren har svenska namn
    (`rum.json`, `material.json`, `anteckningar.json`, `beslut.json`, `fullmakt.json`), scenens moduler också.
    Python-miljön för mätverktygen ligger i `live-bj/python/`. Låset för Blender och headless Chrome heter
    `slask/studion/gpu-och-headless.lock`. `docs/SYSTEM.md` är upplöst i mapparnas README. En anropsfil räknar sina
    filer från repots rot: de som är gjorda före flytten görs om (gratis) innan de läggs. En rad i `DOMAR.md` är
    ändrad: vägen till `STATUS.md`. Skon och lådan från Meshy raderas (inget visar dem).
28. Mappen `avatar-auto-pipeline` är tömd i en flytt: vägen från bilder till en persondocka ligger i `personen/`
    (`python personen/ny_dealer.py <person>`, bilderna i `personen/bilder/`, körningarna i `personen/korningar/`), och
    bygget i Blender av dockan, bordet och stolen i `dockan/bygge/` (modellerna i `dockan/bygge/modeller/`).
    `ny_dealer.py` är kvar som ett skript: steg 5–7 flyttades inte till `filmen/` (stegen delar sina namn, mappar och
    hjälpare med steg 1–4, så en delning hade gett två filer som måste läsas ihop); de anropar `filmen/` som förut.
    Skriptet som beställde stolen hos Meshy är borta, och med det mappens egen Python-miljö och nyckelmall.
    Bordets modell är byggd om på nya platsen (samma bild i editorn, bildpunkt för bildpunkt).
29. Meshy-resterna är borta på hans ord 2026-11-29 ("Ta bort meshyobjekten och annat ... och samtidigt inte lämna
    rester"): stolens råfil och kvittot, skriptet som byggde stolen ur råfilen, Cursors koppling till Meshy
    (`.cursor/mcp.json`), Meshys nyckelfil och hela mappen `avatar-auto-pipeline`; mappen `blackjack-dealer` tog han
    bort själv. Stolens färdiga modell står kvar, eftersom dockan sitter på den i editorn; den går inte att göra om
    och går när stolen tas ur dockans film. Skon och lådan från Meshy raderades tidigare samma dag (de finns kvar i
    hans konto hos Meshy). Källornas egna dockor (Danilos och Frasses) sparas som referens och erbjuds inte längre som skräp.
    En körnings två undermappar heter `matt-ur-bilder` och `dockfilm`, utan den gamla kedjans nummer.

30. Kortplatserna (2026-11-29): raderna går åt samma håll vid alla platser (åt spelarens höger och in mot dealern) och
    speglas inte på dealerns högra sida, för så ligger korten i filmen också vid plats 7 (fem andra kort och ett
    tredje); bara plats 5:s och 6:s första kort är speglade. Plats 7:s egna mätta kort står kvar (1 cm från spegelbilden
    av plats 1). Dealerns kort ligger bredvid varandra med kort 2 vid hans vänster och kort 3–7 vid hans höger (de få
    landningar som finns ligger där); hans första korts vridning är de tio rena rundornas (0,5°, förr 4,8°). Kort 3–7
    har bara givens andra halva, från en källa, så att samlingen växer med 3,3 MB och inte 16. Bordets platta och
    scenen ritar ram bara för kort 1 och 2.

## Kända brister

- `lyft-kolla` är inte grön för någon docka (3 av 99 rörelser gröna; spärrarnas rutor 4 466, förr 4 821): armen in i
  bålen, fingrar i kortet, kortet utan stöd i några rutor, och ryck i tummen och kortet där det tas och läggs.
- Händerna: vänstern är en klo vid skon, tummen är tunn och spetsig, och handens mått är en medelmans.
- Kortets väg i handen är en modell efter två spårade givar, inte en mätning ruta för ruta: i luften är spårningen
  osäker eller inskjuten, och åt vilket håll kortet vänds vilar på ett tiotal sådana rutor.
- Danilos huvud är kalibrerat mot ansiktsnätet, Frasses räknat från vilan. De nya lyften har MediaPipes djup; SAM
  har bara läst 70 nyckelrutor.
- Scenen har ingen dealer: filmlagret väntar på en utskuren film, och efterarbetet skriver ingen än.
- Beställ visar varje anrops egen beskrivning som den skrevs när anropet lades, med filnamn och verktygsnamn i.
- Scenen ritar ännu kortplatsernas ramar (filtens tryck, nyckeln `marks`), fast de inte finns på filmens bord.
- **Kortplatserna för kort 3–7 är ur regeln, inte mätta,** och med sju kort på alla platser ligger raderna trångt:
  efter tre eller fyra kort går raden rakt in i stället för snett, och vid plats 1 och 7 ligger de sista korten tätt.
  Var dealerns kort 3–7 ska ligga vilar på en handfull landningar. Givarna till kort 3–7 är riktade om 5–24 cm, och
  till plats 1:s senare kort lutar bålen mer än till det första (axlarna 12–16 cm från ankaret mot 10). På vägen hem
  från plats 1:s sjätte och sjunde kort går tumspetsen en ruta 7 mm in över skons främre hörn.
- Repot har två bord: Dockans (modellen ur Blender, `standardbord_live.glb`) och Scenens eget, ritat i kod
  (`scenen/bord.ts`) ur samma mått men med mugghållare och utan ramen bakom dealerns kant. Dockans är standarden (hans
  ord 2026-11-30); Scenen ska visa det i stället för sitt eget, men inte nu.
- Scenens bord saknar hyllan bakom dealerns kant vid hans höger (`LIVE.shelf`, mätt; i filmen står en klar ask i den).
- Fullmaktens dagstak räknar bara den här utcheckningens liggare.
- Kopian hos Vercel visar ännu den äldre dealern, och ingen kod i repot kan göra om den; den tas ned på hans ord.
