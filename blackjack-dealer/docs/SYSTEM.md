# System: kontrakten koden bygger på

Format, register och gränssnitt som flera delar delar. Bara det som gäller; varför står i commitmeddelandena. Slå upp
rubriken du behöver.

## Format och koordinater

| Vad | Värde | Källa |
| --- | --- | --- |
| Standardens bild (dockfilm, stillbild, efterarbete) | 1728 × 972 | `bild` i `../standarden/standard.ts` (`LIVE_CAMERA.film` i `../standarden/table-live.ts`) |
| Klippbankens och kortplanens bild (den äldre dealerns) | 1764 × 1174 och 1762 × 1174 | `FILM` i `src/plan-lens.ts`, `planToFilm` i `src/card-plan.ts` |
| Bildfrekvens | dockans rörelser och editorns filmer 30/s; Kling 24/s; banken behåller varje films takt | `fps` i rörelsen; `Part.fps` i `src/scene3d-film.ts` |
| Bordskanten | dealerkantens mitt (`LIVE.edge`), i bilden den rad där kameran ser den | `setupCamera` i `src/scene3d-geometry.ts` |
| Grönt | ingen fast färg: efterarbetet mäter det gröna i varje ruta; scenen nycklar ingenting | `../filmen/efterarbete/lagg-pa-bord.ts` |

Bildpixlar räknas från övre vänstra hörnet med y nedåt; normaliserad bildrymd har `u` åt höger och `v` uppåt i `[0,1]`.
Originalmätningar och referenshashar bevaras; en adapter konverterar vid en uttrycklig systemgräns. Rutor räknas från
0, ark och filnamn från 1.

## Standarden: livebordet

Ett riktigt livebord mätt på film i `../live-bj/` och kopierat hit, så att inget läser `../live-bj/` när det körs.
Måtten står i `../standarden/table-live.ts` (`LIVE`, `LIVE_CAMERA`), kortet och vektorerna i `../standarden/space.ts`, och `STANDARD` i
`../standarden/standard.ts` är det som allt som spelar in, redigerar och visar läser; den kopierar inga mått. Varje tal
säger hur säkert det är (mätt, skattat, slutlett, antaget). Talen står utskrivna i `../standarden/MATT.md`, och
`../standarden/tester/standard.test.ts` håller dem.

| Del | Vad | Källa |
| --- | --- | --- |
| Världen | livebordets linsvärld i meter: x mot bildens höger (dealerns vänster), y upp med filten på 0, z mot spelarna, kameran rakt över origo | `../standarden/table-live.ts` |
| Kameran | brännvidd, lutning nedåt, rullning och höjd över filten, mätta ur korten på filten; bilden 1728 × 972 | `LIVE_CAMERA`, `liveFrame`, `liveSee`, `liveOnFelt` |
| Bordet | en halvcirkel med rak kant mot dealern; rullen runt bågen och längs kanten mot dealern, och hyllan bakom kanten vid dealerns höger | `LIVE.felt`, `LIVE.rail`, `LIVE.shelf`; `STANDARD.bord` |
| Kortet | ett verkligt kort, 63 × 88 mm, 0,3 mm tjockt, hörn 3,5 mm | `CARD` i `../standarden/space.ts` |
| Kortplatserna | där korten först låg stilla, i meter med sin vinkel; plats 1 närmast skon (dealerns vänster, bildens höger) och medurs till plats 7 | `LIVE.cards`; `STANDARD.kortplatser()`, `liveCardHeading` |
| Insatserna | de mätta insatsmärkena, och våra ringar kring dem | `LIVE.betMarks`; `BET` i `../standarden/standard.ts` |
| Skon, lådan och den lösa biten | en klar sko, en klar låda för använda kort vid dealerns höger och en lös klar bit framför skon; ingen markerbricka | `LIVE.shoe`, `liveShoePose`, `liveShoeCard`; `LIVE.box`, `liveBox`; `LIVE.clearPiece` |
| Dealern | hur de två källorna sitter (axlarna, axelbredden, ögonens höjd), en per källa (`danilo`, `frasse`) | `LIVE.dealer` |
| Dockan | grunddockan, och persondockorna som är den skalad efter en person | `GRUND` och `LIVE_DOLLS` i `../dockan/kropp/doll.ts`; `STANDARD.dockor` |

**Vem följer den:** dockans rörelser och editorn i `../dockan/`, inspelningen och varje film, bordet i
Blender (`../avatar-auto-pipeline/scen/standard.yaml`, skriven ur måtten av `scen/gen_standard.py`) och 3D-scenen
(`src/scene3d-geometry.ts`, `-table.ts` och `-props.ts`).

Två lager: **standarden** är de fasta måtten ovan, som dockan, inspelningen, scenens grund och varje film utgår
från; **utseendet** (rum, duk och filtfärg, bordets storlek, ljuset, kamerans flytt) läggs ovanpå och
sparas under ett namn i studions Scenen (`data/scene-presets/`, `tools/scene-preset-store.ts`). `basgrund` följer med
studion och skrivs aldrig över, `casino` är hans sparade och tas aldrig bort.

Lagren, sist vinner: scenens grund (`DEFAULTS` i `src/scene3d-view.ts`) → utseendets nycklar (`effective` i
`studio/lib/scene-presets.ts`) → adressens nycklar. Ett utseende sparar bara det som skiljer sig från grunden
(`savedState`), med reglagen och gränserna i `studio/lib/scene-keys.ts`. Det ändrar aldrig standardens mått och har
ingen egen kamera: scenens kamera är alltid livebordets, i verkliga meter. En nyckel som har gått (`RETIRED_KEYS`) läses
förbi utan ett ord, och ett val som har gått (`RETIRED_VALUES`) läses som det som står i dess ställe, så att ett sparat
utseende och en gammal adress håller.

## 3D-scenen

Fristående TypeScript-moduler som webbläsaren läser direkt (typavskalade av servern), three.js 0.180.0 via
importkartan, ingen bundler; studions Scenen visar `/scene3d.html` i en ram. En ny modul under `src/` skrivs först in
i `SCRIPTS` i `tools/lab-routes.ts`, sedan omstart, sist importen (`tools/lab-modules.test.ts`).

- **Lagren**, bakifrån: rummet (`data/scene-rooms.json`), bordet och rekvisitan, filmlagret och ljuset. Ljuset kommer
  ur rummet, inga målade sken. Filmlagret (`src/scene3d-film.ts`) projicerar en redan utskuren film från filmkameran
  på en upprätt yta vid dealerkanten och på filten; efterarbetet skriver ingen sådan film än, så bordet står utan dealer.
- **Läget** är `SceneState` (`scene.set({...})`, samma ord i adressen), förvalen i `DEFAULTS` i `src/scene3d-view.ts`.
  Varje nyckel står som data i `studio/lib/scene-keys.ts`, märkt D (utseendet) eller U (utvecklarens kalibrering).
- **Gränssnittet** är `createScene`; rekvisita läggs med `addProp` och byggs vid dealerkanten. 3D-sidan lägger sitt
  läge och scenens grund på `window.scene3d`, som Scenen läser när den sparar.
- **Filmkameran** är livebordets (`setupCamera`); filmens bildmått och rullning hör till kameran (`FilmCamera`).
- **Rummets vy** (`ROOM_VIEW` i `src/scene3d-room.ts`) är ett utseende med egna tal, inte en andra kamera för bordet:
  filmen mäter ingenting bakom dealrarna, och rummens bilder är valda för en nästan vågrät vy (2,5° nedåt, där bordets
  kamera lutar 18°). Den vrids, flyttas och zoomas med scenens vy.
- **Föremålen:** skon, lådan och korten i dem ritas ur måtten (`liveProps`). Jakobs äldre modeller från Meshy står
  med SHA-256 i `data/props.json`; originalen ligger inte i repot.

## Ritade kort

Kortet är ett verkligt kort (`CARD` i `../standarden/space.ts`), med rygg och framsidor ur kortatlasen i
`../avatar-auto-pipeline/assets/bord/kort/`. I dockans film är kortet ett spårkort (gul rygg, röd med vit kant med
`--rygg rod`; vit framsida med turkos ram och märke), så att filmmodellen ser det och efterarbetet hittar det.
Efterarbetet byter det mot vårt eget kort ur dockans tal genom livebordets kamera, med valören
(`../filmen/efterarbete/lagg-pa-bord.ts --docka`, `--valor H7`).

## Den äldre dealerns flöde

Kvar eftersom något ännu läser det, och på väg bort (`STATUS.md`).

- **Kortplanen** `placements/default.json`: Jakobs plan, i bankens bild (`src/plan-lens.ts`, `validatePlan` i
  `src/placement-model.ts`), med plats 1 vid skon. Den skrivs bara av honom (`tools/placement-store.ts`, `If-Match`).
  Kortplatserna vid livebordet är de mätta (`LIVE.cards`), inte planens.
- **Klippbanken** (`data/clip-jobs.json` och filmregistret, utan dealer): rundor räknas av `resolveRound` i
  `src/clip-graph.ts` ur klipp som kanter mellan ankare (`IDLE>READY`, `READY>P4.C1`; `@<klipp-id>` låser en tagning).
  Banken spelar bara tagningar med dom (`judgedBank` i `src/game-director.ts`). Inget skriver en dom i banken längre.

## Register

- **Filmregistret** är ensam källa för en films klassning och Jakobs beslut: en post per film och tagning i
  `data/motions.jsonl`, läst och skriven bara genom `tools/register-store.ts`, med arbetskopian i SQLite under
  `.runtime/register/`. En skrivning mot äldre revision nekas (409). En film som tas bort tar sina poster med sig;
  domen står kvar i `data/motions-removed.jsonl`, och `sweep --dry` visar poster vars film saknas. Okänt är
  `null`/`UNKNOWN`. Original ligger i `assets/motions/<klipp>/source.mp4`; en rättad version har egen hash och pekar på
  originalet.
- **Låset mellan processerna** (`tools/write-lock.ts`): hans ord i Prov (`data/proof-notes.json`) skrivs bara
  under det, och en radering eller ett svep i taget går under raderingens; liggaren över betalda anrop och
  filmregistret har sina egna lås.
- **Lagret:** kartan `../lager.ts` räknar varje ställe ur sin egen mapp, och filerna som nämner en sak säger var den
  används (`PEKARE`). Media raderas bara med `tools/lager-remove.ts`, aldrig av sig självt: frågan säger följden och
  om den kräver ett andra klick, filerna flyttas först åt sidan (`.runtime/raderas/`, `tools/set-aside.ts`),
  mappens märke skrivs sist i ett steg, och sedan raderas de. Ingen radering rättar ett register i dag: ett register
  som nämner det raderade kräver det andra klicket. Kvittot står i `.runtime/cleanup/`.

## Det betalda anropet

Till Runway går exakt det anropsfilen säger: text, modell, längd och format, bilderna och ibland en referensfilm.
Anropet är en fil `{name, what, endpoint, body, expectCredits}`, där en fil i `body` skrivs `"$file:<sökväg>"`;
`../avatar-auto-pipeline/ny_dealer.py` skriver dem för en persons film. `node tools/runway-api.ts place <anrop.json>`
lägger anropet och `collect <namn> <fil>` hämtar det levererade.

- **Liggaren** `.runtime/runway-api/ledger.json` har anropet innan det skickas, och ett namn tas en enda gång. Ett
  anrop utan svar är OSÄKERT och skickas aldrig igen; ett som vägras före sändningen skriver inget.
- **Reglerna** står i `data/order-policy.json` och räknas av `tools/order-policy.ts`: strömbrytaren, taket per anrop,
  saldots golv, fullmakten (en agent själv högst `askAbove` och inom `perDayCredits` per dygn, räknat ur liggaren;
  större på hans ja med `--jakob`) och pristabellen. Ett anrop som säger mindre än tabellens pris, eller vars modell
  saknar rad där, vägras. `ny_dealer.py` prissätter sina anrop ur samma rader.
- **Beställ** i studion visar liggaren (`GET /api/anrop`, `tools/paid-calls.ts`): anropen med pris och dag, senast
  kända saldo och agenternas dag, med samma räkning som klienten. Vägen läser bara, och varken task-id, anropets
  innehåll eller hans ord lämnar servern.

## Dockan

Grunddockan (`grund`, `GRUND` i `../dockan/kropp/doll.ts`) är den enda dockan: ett skelett, en kropp och hela
rörelsesamlingen, vid livebordet. Danilo och Frasse är källorna, de riktiga dealrarna i filmen. En persondocka är
grunddockan skalad efter en person (`../dockan/kropp/persondockor.ts`, skriven av `../avatar-auto-pipeline/ny_dealer.py`)
och får hela samlingen (`../dockan/verktyg/lyft-till-docka.ts --docka <namn>`). Alla har samma skelett, med de bennamn
`../dockan/kropp/figure-model.ts` letar efter; måtten står i `LIVE_DOLLS` och mäts på modellen med
`../dockan/verktyg/docka-matt.ts`.

- **Rörelserna** är lyfta ur filmen av livebordet: `../dockan/verktyg/lyft-till-docka.ts --alla` lägger lyften i
  `../live-bj/data/lyft/` på grunddockan och varje persondocka, i livebordets linsvärld, med källan sist i namnet
  (`danilo` eller `frasse`). I `../dockan/rorelser/`: `lyft-grund-p<n>-<källa>.json` och `-p<n>c2-<källa>.json` är hela
  given till plats n, kort 1 och 2, delad i `-till-bytet-<källa>` (A2.3 till handbytet A2M) och `-bytet-p<n>-<källa>`
  (till kortplatsen och hem till A2.3); `-vantan-<källa>-<n>` är en väntan i vilan. Vårt eget, utan källa:
  `-till-skon` och `-hem` (mellan vilan och skon) och ankarena `ankare-vila-grund.json` (A1), `ankare-skon-grund.json`
  (A2.3) och `ankare-byte-grund-<källa>.json` (A2M). `samling-grund.json` säger förvald källa per kortplats och väntan.
  En persondockas filer heter likadant med hennes namn i stället för `grund`. Det råa lyftet är sanningen om var
  händerna är; det som är vårt eget står i verktygets huvud och i rörelsens `made`. Filerna skrivs aldrig för hand.
  Kontrollen är `../dockan/verktyg/lyft-kolla.ts` och testet `../dockan/tester/lyft-till-docka.test.ts`.
- **Formatet**, per ruta: armarna `R` och `L` (axel `s`, armbåge `e`, handled `w`, `k`, 21 punkter `p` per hand),
  huvudet `h`, blicken `g`, huvudets eget mål `hv`, minen `a` och kortet `card` (mitt `c`, långsida `l`, framsidans
  normal `n`); rörelsen bär `fps`, `frameCount`, `hip`, `ankare` och i `made.times` händelsernas rutor.
- **Editorn** (`../dockan/editor/`) spelar rörelserna som de är och filmar dem genom livebordets kamera eller en
  plats kamera (`../dockan/verktyg/titta.ts`); inspelningarna ligger i `../dockan/inspelningar/`.

## Ordlista och gräns mot Scout

Orden Jakob ser står i studions ordlista (`studio/lib/words.ts`); sidornas ord rättas efter den.

| Ord | Betydelse |
| --- | --- |
| Ankare | En ställning som klipp börjar och slutar i (rörelseschemat `../dockan/rorelsekatalog.json`). |
| A1, A2.1, A2.2, A2.3, A2M, A3PnCm | Vila (`IDLE`); nyp i skons fönster (`READY`, `PINCH`); handen över kortet, släp (`READY-B`, `DRAG`); båda händerna vid skon (`READY-C`); handbytet, kortet på kant mellan händerna; där kortet har landat, plats n, kort m. Alltid A och numret, aldrig en bokstav efter. |
| `LH`, `RH` | Dealerns anatomiska vänster och höger. |
| `BACK`, `EDGE`, `FRONT` | Observerad kortsida mot kameran; `CLOSED`/`OPEN` är bara etiketter. |
| `TAKE`, `PASS`, `TURN`, `LAND`, `RELEASE` | Ta kortet, handbyte, vända, landning, släpp: olika händelser och rutor. |

Spelet ingår inte, och ingen spelmotor skrivs här. Görs ett tal igen: Scoutgamings renderer har ett avsiktligt lås som
vi inte går förbi, och munnen görs av en egen körare ur öppen källkod, aldrig med en köpt läppmodell.

Görans material (Jakobs fristående blackjack-studio) används inte, utom möbler, panoramarummen och Poly Havens texturer
(CC0). En fil som hämtas från en läsreferens registreras i `data/manifest.json` med hash och ursprung.
