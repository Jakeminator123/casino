# live-bj

En riktig dealers arbete vid ett livebord, mätt ur en film: händerna, kroppen, huvudet, blicken, korten och kameran.
Talen är förlaga för dockans rörelser och kropp och för livebordet i koden.

Filmen är `https://www.youtube.com/watch?v=OKSnPf75PeU` (17 min 20 s, 1920×1080, 60 rutor i sekunden): en
skärminspelning av ett bord med en fast kamera och två dealers efter varandra (bytet sker vid 474–500 s).

**Det som aldrig lämnar datorn:** filmen (`video/`), rutor, ark och filmer ur den (`rutor/`) och måtten per ruta med
bilderna av det tomma bordet (`matt/`). SAM 3D Body läser livefilmens rutor här på processorn; den hyrda maskinen hos
RunPod tar bara rutor ur vår egen dockfilm. Det som skärs ur livefilmen för en körning här ligger i `slask/live-bj/`,
och inget under en mapp som heter `live-bj` skickas någonstans: verktygen som skickar (`verktyg/sam_runpod.ts`,
`../domen/domare/extern-domare.ts`) avgör det på filens verkliga plats på disken (`../lagret/may-leave.ts`), så att
varken en länk, en junction eller `..` leder dit. Personerna i filmen är riktiga människor: det vi tar med oss är
rörelsen i tal, aldrig deras utseende.

**Arbeta här:** läs filmen rakt igenom (att hoppa ruta för ruta tar tio gånger så lång tid; ett verktyg som bara
behöver en remsa av bilden låter `ffmpeg` skära ut den, som `verktyg/faser.py`). Mät bara de rena partierna:
`data/kalla.json` säger vilka sekunder som är orörda av streamarens zoom och överlägg. Ett mått som ska användas ritas
först över filmens rutor (`verktyg/titta.py`) eller som streckfigur bredvid filmen (`verktyg/streck.py`).

## Kartan

| Var | Vad | I Git |
| --- | --- | --- |
| `verktyg/` | Verktygen nedan. Användningen står överst i varje fil. | ja |
| `data/` | Sammanställningarna i tal, var och en skriven av verktyget i Körningen: `kalla.json` (bordsbildens ruta och de rena partierna, som alla verktyg läser), `faser.json`, `monster.json` (en rad på 230 KB, läs den med sin sökväg), `scen.json`, `reling.json`, `givar.json`, `mot-vart-bord.json` (livebordet mot vår kopia av det), `uppsattning.json`, `stil-danilo.json` och `stil-frasse.json`, `rorelser.json`, `segment.json` (ett stycke per rad, läs den med sin sökväg), `lyft/` (de 17 lyft dockans rörelser är byggda på) med `lyft/fler/` (30 lyft som dockans bygge använder: väntorna per ankare, dealerns första kort och de fria fönstren), `sam-prov/`, `kroppar.json`, `spar/` (en giv per fil, en ruta per rad). | ja |
| `tester/` | Det som ska bestå: `node --test live-bj/tester/*.test.ts`. `handtestet.test.ts` (vilken hand som lade varje kort, och lyften i `lyft/fler/`) läser bara `data/`; `sam-runpod.test.ts` håller vad den hyrda maskinen får (låtsasfiler i en tillfällig mapp, inget anrop). | ja |
| `video/` | Filmen, `kalla.mp4`. | nej |
| `matt/` | Måtten per ruta, en fil per rent parti (`rorelse-<start>.json`, `kort-<start>.json`), det tomma bordet (`bord-A.png`, `bord-B.png`) och händerna för en spårad giv (`spar-<giv>-hander.json`). Görs om med `mat.py`, `kort.py`, `scen.py` och `spar.py`. | nej |
| `rutor/` | Ark och filmer att titta på: `oversikt/`, `kontroll/` (måtten ritade över filmen), `segment/`, `spar/<giv>/`, `streck-*.mp4`. | nej |
| `.venv/` | Nedladdaren `yt-dlp`. | nej |

## Körningen

Allt körs från repots rot. `PY` är `live-bj/python/.venv/Scripts/python.exe -I` (miljön och
modellfilerna: `python/README.md`), och `SAMPY` är `../sam-3d-body/.venv/Scripts/python.exe -I`.

**Att göra om allt från filmen**, i den här ordningen: hämta filmen, `ram.py`, `faser.py`, `mat.py` (fem körningar), `scen.py`,
`kort.py` (per parti, sedan `samla`), `scen.py` en gång till med `--givar` så att kortplatserna kommer med, `reling.py`,
`monster.py`, `stil.py`, `rorelser.py`, `uppsattning.py`, `lyft.py giv`, `segment.py dela`, som läser lyften i `lyft/`, och sist
`lyft.py stilla`, `eget` och `fonster`, som läser var händerna är i `segment.json`.
Bara `ram.py`, `faser.py`, `mat.py`, `scen.py` och `kort.py` läser filmen; `matt/` (160 MB) görs om på ungefär en timme,
och de andra läser bara `matt/` och `data/` och tar sekunder. Ändras ett verktyg tidigare i kedjan körs de senare om.
`docka.py` och `overlagg.py` står vid sidan av kedjan.

| Steg | Kommando | Ger |
| --- | --- | --- |
| Hämta filmen | `live-bj/.venv/Scripts/yt-dlp --no-playlist --js-runtimes node -f 299 -o "live-bj/video/kalla.%(ext)s" <adressen>` | `video/kalla.mp4`, utan ljud. Nedladdaren görs med `python -m venv live-bj/.venv` och `pip install yt-dlp`; ingen inloggning. |
| Hitta bordsbilden | `PY live-bj/verktyg/ram.py live-bj/video/kalla.mp4 live-bj/data/kalla.json` | Bildens ruta i skärminspelningen och de 18 partier (876 av 1040 s) där den visas orörd. |
| Läs skyltarna | `PY live-bj/verktyg/faser.py live-bj/video/kalla.mp4 live-bj/data/kalla.json live-bj/data/faser.json` | Vilken skylt som stod när ("Dealing", "Make your decision" ...) och rundorna. 5 minuter. |
| Mät bordet och kameran | `PY live-bj/verktyg/scen.py` (användningen står överst i filen) | `data/scen.json`: kameran ur 29 ensamma kort, filten, skon, lådan, skärkortet, platsernas märken och var korten landar; det tomma bordet i `matt/bord-A.png` och `bord-B.png`. |
| Mät relingen | `PY live-bj/verktyg/reling.py live-bj/data/scen.json live-bj/data/reling.json [--ark live-bj/rutor/kontroll/reling.jpg]` | `data/reling.json`: rullen runt filten och längs kanten mot dealern, och hyllan vid dealerns höger. En minut. |
| Hitta korten | `PY live-bj/verktyg/kort.py` (användningen står överst i filen) | `matt/kort-<start>.json` (varje kort i varannan ruta) och `data/givar.json` (varje kort som landade: när det lämnade skon, när och var det låg still, om det vändes). |
| Mät dealern | `PY live-bj/verktyg/mat.py live-bj/video/kalla.mp4 live-bj/data/kalla.json live-bj/matt --del 0/5` (fem körningar, `0/5` till `4/5`) | Kroppen, båda händerna och ansiktet i varannan ruta. 40 minuter med fem körningar bredvid varandra. |
| Räkna ut mönstret | `PY live-bj/verktyg/monster.py live-bj/data/kalla.json live-bj/data/faser.json live-bj/matt live-bj/data/monster.json` | Varje handrörelse, blinkning, sänkt blick och huvudrörelse, och sammanställningen per dealer. |
| Skriv stilarna | `PY live-bj/verktyg/stil.py live-bj/data live-bj/matt` | `data/stil-danilo.json` och `stil-frasse.json`: vardera dealerns sätt att ge i meter, grader och sekunder, med hur varje tal är mätt. |
| Dela upp i stycken | `PY live-bj/verktyg/rorelser.py live-bj/data live-bj/matt` (`--visa <a> <b>` skriver ut handrörelserna mellan två sekunder) | `data/rorelser.json`: varje stycke med slag, rutor, händer och om det är rent nog att rita efter. Vilken hand som lade ett kort (`hands`) sägs av kortet: handen vid kortet när det lägger sig (`hands_from`, `grips_from_the_card_m`), och `right_straight_from_the_card_before` säger att högern kom rakt från kortet före utan att ligga stilla. |
| Samla uppsättningen | `PY live-bj/verktyg/uppsattning.py live-bj/data live-bj/matt` | `data/uppsattning.json`: kameran, filten, skon, lådan, kortplatserna, hur dealern sitter och var händerna vilar, i linsvärldens meter (x åt bildens höger, y upp med filten på 0, z mot spelaren), varje grupp märkt mätt, skattad, slutledd eller antagen. |
| Lyft givar | `PY live-bj/verktyg/lyft.py giv live-bj/data live-bj/matt live-bj/data/lyft --sam live-bj/data/sam-prov/livebordet-sam.json` (utan `--sam` MediaPipe ensam), sedan `PY live-bj/verktyg/lyft.py huvud live-bj/data live-bj/matt live-bj/data/lyft` för huvudets egna vinklar. Övriga lägen: `prov <dockans mätta film> <dockans egna tal> [--sam <svar>]` mot facit, `kanda <mapp med lyft> live-bj/data/uppsattning.json` mot bordets kända punkter, `rita <lyft> live-bj/data/uppsattning.json <ut.png>` uppifrån och från sidan, `dockhuvud <dockans film genom livebordets kamera> <ut.json>` för `lyft-kolla.ts --ansikte`. | `data/lyft/<källa>-<mitten, vanster eller hoger>-plats-<n>.json` (de tre först lyfta givarna per källa; `vanster` är närmast skon), `<källa>-plats-<n>-kort-<m>.json` för varje annan kortplats med en ren giv där vänstern drar och högern lägger (kortet avgörs av var det landade, `landed`). Ett lyft som redan finns behåller sin egen giv (dockans rörelser är byggda på den): det står kvar som det är, verktyget säger om det nu skulle välja en annan giv, och `--om` lyfter samma giv på nytt, till exempel med nytt djup (prövat 2026-11-30: de 13 givarna blir byte för byte desamma). Tas lyftet bort väljs given om. De fyra `<källa>-vantan-<n>.json` är äldre väntor, valda efter längd; inget läge skriver dem längre. Alla i dockans rörelseformat (per ruta armarna med handens 21 punkter, huvudet, blicken, huvudets vinklar `huvud` och mål `hv`, ansiktets vinklar mot kameran `ansikte`, kortet och minen `a`), i uppsättningens meter. |
| Lyft väntor, dealerns kort och fria fönster | `PY live-bj/verktyg/lyft.py stilla live-bj/data live-bj/matt live-bj/data/lyft/fler --sam live-bj/data/sam-prov/livebordet-sam.json`, `lyft.py eget` med samma mappar, och `lyft.py fonster live-bj/data live-bj/matt live-bj/data/lyft/fler <namn> <från sekund> <till sekund> --sam ...`; sedan `lyft.py huvud live-bj/data live-bj/matt live-bj/data/lyft/fler`. Körs efter `segment.py dela`. | `data/lyft/fler/`: `<källa>-stilla-<ankare>-<n>.json` (väntorna valda efter var händerna är: de två längsta klara stunderna, högst 8 s, där båda händerna ligger stilla i A1, A1S, A1V eller A2.3; fälten `ankare`, `lagen`, `handleder_m`), `<källa>-dealern-kort-1.json` (dealerns första kort, uppvänt, lagt av högern efter handbytet; `to` är `himself`, `fran`, `till` och `hogern` säger var händerna börjar och slutar och om högern kom rakt från kortet före), och fönstren (`kind` är `window`; `fran` och `till` är ankaret och lägena, `rorelser` vad vardera handen gör, `handleder_gar` hur långt handlederna går, och `kort` om kortspåret såg ett kort komma, försvinna eller flyttas under tiden: då är händerna inte tomma): Danilos svep (136,75–138,45 s), till skon (156,45–157,62), hem från skon till väntan A1V (371,55–372,65), hem till vilan efter hans sista kort (465,42–466,55, börjar när kortet just ligger), en kort vila i A1 (466,32–467,62; kortspåret ser ett kort komma i hans rad under tiden, osäkert om det är ett kort eller en dubbelläsning av solfjädern), och de korta varianterna i vilan `<källa>-vila-<n>.json`, 1–2,5 s där en hand rör sig medan båda är i ett viloläge (Danilo fyra, Frasse sex; tiderna står i varje fil). En tom väg från skon till A1 finns inte i filmen: stycket 157,98–159,02, som `segment.json` kallar HEM och ANNAT, är ett kort till plats 4. Handleden hålls i höjd bara där handen ligger stilla (0,04 m på filten, 0,06 vid ett kort, 0,10 vid skon: antaget); däremellan avgör djupet ensamt. Dockans bygge läser alla 30 filer. |
| Mät fyra bordsmoment | `PY live-bj/verktyg/lyft.py handbanor live-bj/data live-bj/matt live-bj/data/handbanor.json --sam live-bj/data/sam-prov/livebordet-sam.json` | `data/handbanor.json` ger båda handledernas tidsserier och hänvisar till hela kroppen i `data/lyft/handmoment/`. Varje synlig hand har 21 punkter. |
| Bygg studions källsegment | `PY live-bj/verktyg/kallbibliotek.py live-bj/data live-bj/matt .runtime/kallrorelser --sam live-bj/data/sam-prov/livebordet-sam.json` | Danilos och Frasses 1 598 segment delar kroppsspår från 19 sammanhängande stycken. Filens tider styr uppspelningen. MediaPipe ger synliga fingrar och SAM tillför djup där det finns nyckelrutor. En saknad hand har en neutral fingerform på dockan. |
| Följ korten i vändning och insamling | `PY live-bj/verktyg/kontaktspor.py live-bj/matt live-bj/video/kalla.mp4 live-bj/data/kortkontakt.json` | Tid, synliga konturer, punkter på filten samt fingrar över kort och slask. Kortets djup under handen och dess släpp inne i slasken rekonstrueras på dockans bord. |
| Dela in per hand | `PY live-bj/verktyg/segment.py dela live-bj/data live-bj/matt` (`--visa <a> <b>`), sedan `segment.py rita live-bj/data <mapp>` och `segment.py blad live-bj/data live-bj/matt live-bj/video/kalla.mp4 live-bj/rutor/segment` | `data/segment.json` (nedan). `rita` ritar tidslinjen ur talen ensamma, för ett prov; `blad` lägger rutor ur filmen bredvid, bara i `rutor/segment/`. Läser `lyft/`, så den körs om efter `lyft.py`. |
| Spåra kortet och händerna i en giv | `PY live-bj/verktyg/spar.py mat <källa>-plats-<n>-kort-<m> <första ruta> <sista ruta>`, sedan `spar.py rita <samma namn>` (filmens rutor, 60 i sekunden; givens sekunder står i `data/rorelser.json`) | `data/spar/<giv>.json`: per ruta kortets hörn i bilden och läge i rummet med hur säkert, båda händernas 21 punkter, vilka fingrar som rör kortet, och givens händelser. `rutor/spar/<giv>/`: ett ark per övergång och `hela-given-langsamt.mp4`. Två till fem minuter per giv. |
| Kroppens mått | `kroppen.py rutor`, `kroppen.py docka`, `SAMPY live-bj/verktyg/sam_runpod.py las ... --yta <yta-mapp>` för dealrarna och för grunddockan, sedan `kroppen.py matt` (hela raderna överst i `verktyg/kroppen.py`) | `data/kroppar.json`: Danilos och Frasses kroppar ur SAM 3D Body i väntorna, kalibrerade mot samma läsning av grunddockan; `passa` är det `../dockan/bygge/bygg_docka.py --kon grund` tar medelvärdet av. Höften, benen och bålens längd är dolda. Rutorna i `rutor/kropp/` raderas när talen är skrivna. |
| Djup ur SAM 3D Body | `PY live-bj/verktyg/sam_runpod.py rutor ...`, sedan `SAMPY live-bj/verktyg/sam_runpod.py las ...` (nedan) | Lederna i meter i nyckelrutorna av de lyfta styckena; rutorna raderas efteråt. Tar timmar. |
| Lägg lyften på dockan | `node dockan/verktyg/lyft-till-docka.ts --alla`, sedan `node dockan/verktyg/lyft-kolla.ts` (båda från repots rot) | Grunddockans samling och varje persons dockas, `../dockan/rorelser/lyft-<docka>-*.json` och ankarena, med källan sist i namnet. Filerna, hur kortet följer händerna och vad kontrollen mäter står överst i `lyft-till-docka.ts`; granskningen i skillen `granska-rorelse`. Görs om när ett lyft eller skon ändras. |
| Mät dockan | `PY live-bj/verktyg/mat.py <dockans film> <dess källfil> <mapp> --steg 1 --ensam`, sedan `PY live-bj/verktyg/docka.py <mapp> <ut.json> [<dockans egna tal per ruta>]` | Dockans film mätt på samma sätt och mot dockans egna tal: hur väl mätningen hittar det som är känt. Källfilen är som `data/kalla.json`, med ett parti för hela filmen. Körs i slasken. |
| Lägg vårt bord över deras | `PY live-bj/verktyg/overlagg.py <stillbild> <vårt bord genom deras kamera, med alfa> <punkter.json> live-bj/data/scen.json <ut.jpg> [live-bj/data/mot-vart-bord.json]` | Vårt bord och vår docka halvgenomskinliga över en stillbild ur filmen, och skillnaderna i tal. Bilden och `punkter.json` ritas av editorn eller en rendering av livebordets Blender-modell, i slasken. |
| Titta på måtten | `PY live-bj/verktyg/titta.py live-bj/video/kalla.mp4 live-bj/data/kalla.json live-bj/matt live-bj/rutor/kontroll/<namn>.jpg <sekund> ...` | Ett ark med måtten ritade över filmens rutor. |
| Streckfigur | `PY live-bj/verktyg/streck.py live-bj/video/kalla.mp4 live-bj/data/kalla.json live-bj/matt live-bj/rutor/streck-<a>-<b>.mp4 <a> <b>` | En film med dealern som streckfigur bredvid bordsbilden; `--bara` ger bara figuren. |

Danilos högra hand i insatssvepet har en riktad kontroll mot kroppens uppmätta handled. Kör `PY live-bj/verktyg/mat_handled.py live-bj/video/kalla.mp4 live-bj/matt/rorelse-0127.25.json R 8215 8265 live-bj/data/handkontroll/danilo-svep-a1s-a23.json`. Verktyget sparar bildpunkter och relativa djup. Flera utsnitt måste ge samma hand vid handleden, annars blir rutan en lucka. När `lyft.py fonster` bygger svepet igen läser det kontrollen.

## Djup ur SAM 3D Body


SAM 3D Body (`facebook/sam-3d-body-dinov3`) läser en persons leder i meter ur en bild, given en ruta kring personen och
kamerans brännvidd och bildmitt (`verktyg/sam_runpod.py las`). Uppsättningen ligger utanför repot i `../sam-3d-body/`
(koden, modellen 2,8 GB och Python-miljön, 4,1 GB i allt). En gång (Python 3.13; `HF_TOKEN` i `.env.local` i roten,
med tillgång till den spärrade modellen hos Hugging Face):

```
py -3.13 -m venv ../sam-3d-body/.venv
../sam-3d-body/.venv/Scripts/python.exe -m pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
../sam-3d-body/.venv/Scripts/python.exe -m pip install roma pytorch-lightning yacs omegaconf timm einops opencv-python-headless braceexpand huggingface_hub ftfy regex scikit-learn submitit termcolor torchmetrics scikit-image pandas
SAMPY live-bj/verktyg/sam_runpod.py installera ../sam-3d-body
```

**Livebordet**, här på datorn: 259 nyckelrutor ur de tio först lyfta styckena; 70 är lästa, Danilos tre givar hela, och
svaret står i `data/sam-prov/livebordet-sam.json`, utan bilder. Fältet `djup` i varje lyft säger om det har SAM:s djup
eller MediaPipes. Att ta upp läsningen där den stoppades (cirka 190 rutor, 1–3 timmar; rutorna i slasken raderas när
svaret är sparat):

```
PY live-bj/verktyg/sam_runpod.py rutor live-bj/video/kalla.mp4 live-bj/data/kalla.json live-bj/matt slask/live-bj/sam/live live-bj/data/scen.json --tider live-bj/data/lyft --var 5 --vantan-gles 2 --tatt 2
mkdir -p slask/live-bj/sam/live-sam && cp live-bj/data/sam-prov/livebordet-sam.json slask/live-bj/sam/live-sam/sam.json
SAMPY live-bj/verktyg/sam_runpod.py las slask/live-bj/sam/live-sam slask/live-bj/sam/live/lista.json --tradar 3
PY live-bj/verktyg/sam_runpod.py spara slask/live-bj/sam/live-sam/sam.json live-bj/data/sam-prov/livebordet-sam.json
PY live-bj/verktyg/lyft.py giv live-bj/data live-bj/matt live-bj/data/lyft --sam live-bj/data/sam-prov/livebordet-sam.json --om
PY live-bj/verktyg/lyft.py kanda live-bj/data/lyft live-bj/data/uppsattning.json --ut live-bj/data/sam-prov/kanda-efter.json
```

`las` går med låg prioritet, tar upp där den slutade och läser givarnas rutor först; en ruta tar 1–2 minuter.
`lyft.py giv --sam` tar SAM:s djup bara i ett stycke som SAM har läst igenom (`sam_covers`).

**Dockans prov**, där facit finns (mätningen och rutorna i slasken, läsningen på en hyrd maskin, betald: bara på Jakobs
ord; `RUNPOD_API_KEY` i `.env.local`). Dockans rutor skärs till `slask/dockan/sam/`, aldrig till `slask/live-bj/`:

```
PY live-bj/verktyg/mat.py <filmen> <källfil> slask/dockan/sam/matt --steg 1 --ensam
PY live-bj/verktyg/sam_runpod.py rutor <filmen> <källfil> slask/dockan/sam/matt slask/dockan/sam/docka spelet --var 1
PY live-bj/verktyg/sam_runpod.py rutor <filmen> <källfil> slask/dockan/sam/matt slask/dockan/sam/docka-som-live spelet --var 1 --som live-bj/data/scen.json
node live-bj/verktyg/sam_runpod.ts kor slask/dockan/sam/korning slask/dockan/sam/docka/lista.json slask/dockan/sam/docka-som-live/lista.json
PY live-bj/verktyg/sam_runpod.py jamfor slask/dockan/sam/korning/docka.json <facit> slask/dockan/sam/matt live-bj/data/sam-prov/jamforelse.json
PY live-bj/verktyg/lyft.py prov slask/dockan/sam/matt <facit> --sam live-bj/data/sam-prov/docka-var5-som-livebordet.json --ut live-bj/data/sam-prov/lyft-prov-med-sam.json
```

`kor` hyr det billigaste NVIDIA-kortet med minst 8 GB för högst 0,35 USD i timmen och förstör maskinen efteråt;
liggaren i ut-mappen håller alla körningar under 90 minuter och 3 USD sammanlagt, och `--torr` gör allt utom att hyra.
Pengarna delar verktyget med `../filmen/klipp-runpod.ts` i `../filmen/runpod.ts`: kontot, beställningen, vakten
och stängningen. Datorns liggare (`.runtime/runpod/maskiner.json` i huvudkopian, som alla arbetskopior delar) har
varje maskin från varje ut-mapp och båda verktygen: dygnstaket 50 USD per 24 timmar (regel 1 i rotens `AGENTS.md`)
räknas därifrån, och en maskin som står öppen där stoppar nästa körning i vilket av dem som helst tills `stang` har
stängt den. Från läsningen av liggarna tills maskinens rad är skriven går en körning under ett lås
(`../lagret/write-lock.ts`), så två körningar samtidigt kan varken hyra två maskiner eller skriva över varandras rader.

**Vad `kor` skickar** (provet `tester/sam-runpod.test.ts`): bara rutorna i en lista som `sam_runpod.py rutor` har skurit
ur en egen film. Listan ska verkligen ligga under `slask/` och inte under en mapp som heter `live-bj` eller `private`;
varje bild är ett filnamn bredvid listan; och listan säger vilken film den är skuren ur (`filmFran`), en film som finns
kvar och verkligen ligger bland våra egna (`dockan/inspelningar/`, `slask/`, `domen/prov/`, `personen/korningar/`). En
lista som faller på något av det vägras hel innan en bild har lästs. Rutor ur filmen av Danilo och Frasse skickas inte:
det väntar på Jakobs ord (`../STATUS.md`), och spärren står kvar tills verktyget ändras på det ordet.

## Hur säker mätningen är

- **Filmen har ungefär 25 egna bilder i sekunden**, inte 60 (varannan till var tredje ruta upprepar den förra). Tider är
  därför säkra på ungefär 0,04 s, och en snabb rörelse är suddig över en hel bild.
- **Kortet i handen (`spar.py`):** säkert där det ligger på filten; där det står är det säkert när ryggen syns som en
  sluten yta, men hur brant avgörs bara på cirka 20 grader när. Vändningen sker dold under högern; där är läget draget
  mellan de rutor där kortet syns (`inskjuten`). Kontakten och när handbytet börjar och slutar är ungefärliga (några
  rutor), eftersom MediaPipe ibland byter eller tappar händerna. Böjen är under upplösningen (cirka 1,5 mm).
- **En kamera ger inget djup.** Handledens fart och väg räknas lagd på ett plan 5 cm över filten (för högt när handen
  lyfts) och tvärs synlinjen (för lågt då); stilfilerna ger båda och deras geometriska medel, som mot dockans facit
  (`docka.py`) hamnade inom en tredjedel. Fartkurvans form och sekunderna är väl mätta. Axlar och huvud läggs på ett
  upprätt plan 20 cm bakom filtens kant och håller på en tiondel när.
- **Lyftet med MediaPipe** (axlarna där bålen antas sitta, armens längder hållna, handleden låst i höjd vid skon och där
  kortet läggs): mot dockans facit 4–11 cm fel per led i median, nästan allt i djupled (sidled och höjd 1–3 cm), och
  farten 0,6–0,9 av den sanna toppfarten. Använd lyften för bålens, axlarnas och huvudets rörelse och för handens väg i
  sidled och höjd; djupet är en skattning. I bilden hamnar handleden 14–40 bildpunkter från dockans sanna.
- **SAM 3D Body** på dockan, med bålen given: 1,7–5,0 cm fel i djupled i median, mot MediaPipe-lyftets 4,5–18 cm
  (`sam-prov/`). Vikten för SAM:s djup är `SAM_KEY` i `lyft.py`; SAM:s överarm och underarm blir för korta (`--sam`
  lägger tillbaka det), och axlarna står kvar på ett plan.
- **Korten på bordet** hittas säkert (ungefär vart åttonde funnet kort är en extra rektangel i en tät solfjäder).
  **Kortet i handen** syns för `kort.py` bara i 23 % av rutorna mellan sko och bord.
- **Handen som den andra handen:** där MediaPipe tar dealerns höger för hans vänster (eller tvärtom) är dess 3D-hand den
  andra handens, speglad i djupet: fingrarna böjs bakåt, och handflatan och handryggen byter plats. `lyft.py` tar inte in
  en sådan hand (`own_hands`): inte en som MediaPipe kallar den andra handen utan att fingrarna tydligt böjs mot
  handflatan, och inte en som den kallar rätt men vars fingrar böjs längre bakåt än en hand kan (15 % av handens längd)
  eller bakåt mellan händer som böjs tydligt mot handflatan. En platt hand som lägger kortet, med fingrarna lite bakåt, är
  dealerns egen och tas in. I stället ritas handen rakt mellan de goda händerna omkring, på sin egen handled
  (`fill_left_out`, högst 10 rutor mellan dem); över en längre lucka står rutan utan hand. 2026-12-03 gällde det omkring
  600 av omkring 11 000 lyfta händer: omkring 350 ritade emellan och 230 i långa luckor, flest i Frasses insatsvila.
  Handens punkter i bilden används som förut.
- **Fingrarna:** handen är 40–55 bildpunkter; måtten säger att greppet lever, inte ledernas vinklar. Höften, midjan och
  armens delar är dolda. Bålens avstånd bakom kanten är skattat (0,07 och 0,16 m), och bålens lutning framåt syns inte
  i lyften.
- **Står eller sitter de?** Inte mätt. Vid dealerbytet, när de står upp, är ögonen 0,15 m högre än när de ger; det och
  stolsryggar vid grannborden ger en hög stol som slutledning, men Jakob säger att de står. Golvet syns aldrig: filten
  cirka 0,95 m (± 0,1) och sitsen 0,67 m över golvet är slutledda ur samma ögonhöjd (`uppsattning.json`, `floor`).
- **Det som inte går att avgöra:** höjden över filten utom i de lyfta givarna; kortets nummer där kortet inte sågs
  landa; händerna när spelets knappar ligger över dem; om ett stopp vid en plats är en rättning eller en pekning; och
  blicken mer noga än åt vilket håll huvudet är vänt och om ögonen är sänkta.
- **Inte kontrollerat i bild:** slagen vid dealerns egna kort, svepen och sträckningarna i `rorelser.json`. I
  `segment.json` är svepet, korten in, dealerns kort, SKON och ANNAT sedda i bild i några fall var; PEKA och RATTA är
  för få.
- **Kända fel i måtten:** partierna 25–35 s och 41–47 s är inzoomade 0,6–2 % utan att `ram.py` ser det; `scen.py` och
  `kort.py` rättar det, `mat.py` inte (1–2 bildpunkter fel vid händerna). Kortlekens längd i skon är läst i två rutor.
- **Så läses talen:** vänster och höger är dealerns egna (skon står vid hans vänster, till höger i bilden), och
  platserna P1–P7 räknas från skon medurs sett uppifrån. Längder står i bildpunkter i bordsbilden (1728×972) och i
  dealerns egen axelbredd i bilden; meter räknas genom kameran i `data/scen.json`. Var en hand är avgörs av punkten
  mellan tummens och pekfingrets toppar, lagd på filten; bara vänsterhanden räknas som vid skon.

## Det som är uppmätt, i korthet

Talen står i `data/` (medianer i `monster.json`, meter och hur säkra de är i `stil-*.json`) och, bredvid koden, i
`../standarden/MATT.md`.

- **Två dealers:** A (404 s mätta) är Danilo (söker kameran, lutar bålen mot skon), B (446 s) Frasse (snabbare,
  stilla bål, blicken på bordet). De är källor, inga dockor, och heter `danilo` och `frasse` i datan; A och B är filmens
  egna nycklar i `monster.json`, `scen.json` och `segment.json`. Ur mätningen tas kroppens mått, hållningen och
  rörelsen, aldrig utseendet.
- **Tekniken:** vänstern hämtar varje kort ur skon och drar det plant över filten in mot mitten; högern tar över och
  lägger det. Mötet ligger 0,11 / 0,14 m åt dealerns vänster och 0,16 / 0,11 m fram från kanten, inte vid skon.
  Handbytet är en verklig inbromsning (handen med kortet ned till 0,09 m/s). Fingrarna tar kortet mitt på ryggen och
  drar det ut under skons front. Det `scen.json` kallar `mouth` är inte skons mynning utan en lös genomskinlig bit som
  ligger plant framför skon. Hur kortet rör sig i bytet och på platsen står i `data/spar/`.
- **Händerna i otakt:** vänstern griper nästa kort när det förra ligger. Frasse går nästan aldrig hem mellan korten,
  Danilo ibland (`segment.json`, `otakt`).
- **Dealerns egna kort** (utredningen 2026-11-30, ur `matt/kort-*.json` och `rorelse-*.json`; båda dealrarna, varje runda):
  det första får han efter spelarnas första kort, med framsidan upp, med handbyte och högern som lägger (till exempel
  67,2–68,3 s och 568,7–570,6 s). Det andra läggs som sista kort i given med ryggen upp, av vänstern ensam rakt från
  skon, utan handbyte och utan vändning, cirka 6,5 cm åt hans vänster om det första (69,80–70,40, 110,17–110,80,
  141,72–142,45; 574,98–576,55, 754,70–755,90, 952,70–953,90). När spelarna är klara drar vänstern det dolda kortet
  till plattan framför skon och tillbaka (cirka 1,1 s) och vänder upp det över långsidan åt sin vänster (0,25–0,4 s;
  160,1–161,9 utan resan, 203,7–205,7, 460,7–462,0; 593,2–595,0, 971,1–973,2). Fler kort ges som det första, vid hans
  höger. Vilken hand som vänder och med vilket grepp är inte mätt: det kräver `spar.py`.
- **Det mätningen läser fel där:** `kort.py` läser blå kortrygg som framsida, det dolda kortets resa till skon läses som
  ett nytt kort ur skon, och `scen.py` (`ERAS`) säger röd rygg för Danilo och blå för Frasse fast kortleken byttes vid
  222–289 s. Därför säger `givar.json` att 41 av 43 kort till dealern landar med framsidan upp, och `segment.json` kallar
  resan TILL-SKON, DRA eller GIV-EGET. Det är inte rättat: framsidan kräver att `kort.py` läser ryggens mönster och inte dess
  färg, resan att ett kort som redan ligger hos dealern följs dit och tillbaka, och `ERAS` att bytet av kortlek läggs in som
  en tid; alla tre kräver en ny läsning av filmen (`kort.py`, `scen.py --givar`). **Handen är rättad i `rorelser.json`
  (2026-11-30):** ett kort till dealern lagt av högern är ett uppvänt kort, ett lagt av vänstern ensam det dolda (eller det
  dolda kortet tillbaka från resan). Vid dealerns egen plats ligger båda händerna 5–13 cm från kortet, så där räcker inte
  "närmaste handen": vänstern har lagt det ensam om dess drag ur skon slutar vid kortet och högern aldrig kom mer än 5 cm
  närmare (i filmen högst 3,8 cm där vänstern lade det och minst 6,9 där högern gjorde det: en smal marginal).
  `segment.json` säger fortfarande GIV-EGET höger för de dolda korten. Kort som vänsterns drag inte hittades för saknas
  i `rorelser.json` (Frasses första kort 568,7–570,6 s).
- **Lyft sedan 2026-11-30, i `data/lyft/fler/`:** väntan medan spelarna väljer, vilan under insatserna, redo vid skon och
  vilan med båda händerna framför sig (bara Danilo; Frasse vilar aldrig så), Danilos svep in i given, hans väg till
  skon och hem till väntan, de korta varianterna i vilan, och dealerns första kort hos båda. I vilan rör händerna sig
  lite: i de klara stunderna går greppet 1–3 cm och kommer tillbaka (fingrarna en gång 7 cm); det enda större är Frasses
  högerhand 14 cm ut och åter medan vänstern går till hans dolda kort inför vändningen (`frasse-vila-1`, 590,85–593,15;
  vänstern slutar på kortet, inte i en vila) och hans båda händer som flyttas 16–18 cm och blir liggande
  (`frasse-vila-2`, 852,98–853,38). Danilos vila framför sig syns sällan: i de långa stunderna (25,4–35,0 och
  41,3–46,6 i de inzoomade partierna, 59,2–63,7, 76,9–82,2 och 146,1–149,9) hittas högerhanden i 0–63 % av rutorna, så
  den enda klara på minst 3 s är 153,02–156,65.
- **Fler exempel ur filmen** (handbanorna för Danilos dolda kort, vändningen, insamlingen och Frasses rättning finns i `data/handbanor.json`): Frasses svep, som går rakt in i första kortet (614,98, 685,73,
  744,60, 811,25, 944,18), det dolda kortet (vänstern ensam: 69,80–70,40; 574,98–576,55), vändningen, och korten in i
  lådan (Danilo 216,983–222,917, Frasse 557,75–563,117). Danilos händer och tolv synliga kort går att följa från filten till lådan. Det äldre Danilo-stycket vid 230,32 har inga synliga startkonturer och Frasses film vid 927,72 har ett bildklipp. Högern direkt från kortet till nästa handbyte ligger i lyften som de är (också i
  båda lyften av dealerns första kort). Sex kortplatser till har en ren giv sedan handen rättades (Danilo plats 6 kort 2;
  Frasse plats 2, 3 och 4 kort 2, plats 5 och 7 kort 1): `lyft.py giv` skriver dem i `lyft/` när den körs, och de går då
  in i dockans bygge. Filmen har ingen pekning på spelaren och inga marker: de byggs på dockans bord.
- **Zoomen:** streamaren zoomar ibland (17 luckor, 164 av 1 040 s, som `ram.py` håller utanför; skärmbilden vid 6:42 är
  förstorad cirka 5 %). Bordet, kortet, kortplatserna och kameran är mätta i de godkända partierna och påverkas inte.
- **Kroppen följer handen:** bålen börjar med handen och flyttar sig 2–5 cm i sidled. När Danilos vänster är vid skon
  är bålen vriden så att axlarna ser 12 % smalare ut, och huvudet vridet 20° dit; Frasse når skon utan att flytta
  bålen, med huvudet 15°. Högern rör sig medan vänstern sträcker sig mot skon i 64 % (Danilo) och 94 % (Frasse) av
  turerna. I vilan är huvudet stilla men aldrig fryst.
- **Blicken och blinkningarna:** Danilo ser upp i kameran när han sträcker sig mot skon, Frasse ser på bordet genom hela
  given; båda ser mest i kameran medan insatserna läggs. Blinkningarna är ojämna, var tionde dubbel.
- **Bordet och kameran:** kameran är räknad ur 29 ensamma kort (0,54 bildpunkters fel per hörn) och kontrollerad mot
  filtens rundade kant (1,8 mm fel över 1234 punkter); korten är pokerkort (63,5 × 88,9 mm).
- **`segment.json`** delar hela filmen per dealer och per hand (höger, vänster, och huvudet med blicken), i filmens
  rutor, med kategorin ur rörelseschemat (`../dockan/rorelsekatalog.json`; reglerna i `verktyg/segment.py`),
  plats och kort där det går att säga (D är dealern), handens läge i början och slutet, och hur säker indelningen är
  (`syns`, `saker`; 84–90 % av styckena är säkra). `lagen`, `bada_stilla` och `overgangar` ger lägena per hand,
  `for_ritade_rorelser` delarna av en giv med handbyte, och `att_lyfta` och `basta` det en hel runda behöver, i ordning,
  med de bästa styckena och bryggorna.

## Kvar att göra

- Fler varianter av det dolda kortet, vändningen och insamlingen kan mätas med samma tids- och handledsformat.
- `segment.py` avgör handen vid dealerns egna kort som `rorelser.py` gör, och läser `lyft/fler/` när den säger vad som är lyft.
- `segment.py` kallar en giv HEM och ANNAT när kortets landning inte knyts till en hand (157,98–159,02, kortet till plats 4
  ligger 159,08): varje TILL-SKON, HEM och ANNAT prövas mot kortspåret innan det lyfts som en tom rörelse (`lyft.py fonster`
  säger det i fältet `kort`).
- SAM:s djup för Frasses givar och väntestyckena: läsningen tas upp där den stoppades (ovan), sedan `lyft.py giv --sam`.
- Låta `ram.py` se inzoomningen (smala kontrollrutor intill bildens kant) och köra om `mat.py` för de två partierna.
