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
  nycklar.ts         registret över scenens nycklar: reglagen och gränserna, märkta D (utseendet) eller U (kalibrering),
                     och sidans egna ord i adressen (dealer, sekvens)
  utseenden.ts       reglerna för ett sparat utseende; spara-utseende.ts är lagret som skriver dem (/api/scene-presets)
  utseenden/         basgrund.json (följer med, skrivs aldrig över), casino.json (hans) och det han sparar
  rum.json           registret över rummen: varje bild med SHA-256 och varifrån den kom; material.json bordets kartor
  media/             bilderna och filmerna (rooms/, thumbs/, materials/, panorama-*.jpg); i Git
  tester/            utseenden.test.ts (utseendena och adressen), bordet.test.ts (filten, golvet och kortplatserna),
                     filmlagret.test.ts (var filmen landar, rutorna, skarvarna och spellistan)
```

Fristående TypeScript-moduler som webbläsaren läser direkt (typavskalade av servern), three.js 0.180.0 via
importkartan, ingen bundler. En adress är filens väg här: `/scenen/bord.js` är `bord.ts`, och sidan läser `rum.json`
och `media/…` räknat från sin egen mapp. En ny modul skrivs först in i `SCRIPTS` i
`../studion/server/adresser.ts`, sedan startas servern om, sist görs importen
(`../studion/tester/scenens-adresser.test.ts` håller det); bara de tretton modulerna, sidan, `rum.json` och media lämnas ut.

- **Lagren**, bakifrån: rummet (`rum.json`), bordet och rekvisitan, filmlagret och ljuset. Bordet, skon och lådan lyses
  av grundljuset (`STANDARD.ljus` i `../standarden/standard.ts`, `baseLamps` i `ljus.ts`): dockstudions lampor, som dealern
  i filmen är lyst av, vid dockfilmens exponering; reglaget Grundljus av ger scenens eget varma ljus. Reflexerna kommer ur
  rummet, inga målade sken. Filmlagret (`film.ts`) projicerar en redan utskuren film från filmkameran på en upprätt yta vid
  dealerkanten och på filten. Utan vald dealer står bordet utan dealer.
- **Dealern** väljs i gruppen Dealer, först i panelen: vem (en person eller en docka) och vilken sekvens. Det som finns
  är de utskurna sekvenserna på datorn, `../filmen/klipp/<vem>/<kamera>/<namn>.spellista.json` med sina klipp bredvid
  (utanför Git), och bara de vars `efterarbete` är `utskuren`; de gröna snitten i samma mappar visas inte. Servern listar
  dem (`GET /api/klipp`, `../studion/server/klipp-routes.ts`) och lämnar ut spellistan och dess filmer, bara `.webm` och
  `.mp4`. Namnen är som man säger dem: en person vid förnamn (Viktor), en docka som Grunddockan eller Viktors docka. Bara
  sekvenser från scenens kamera (`plats4`, livebordets) erbjuds. Adressen kan välja: `/scenen/?dealer=viktor-berg&sekvens=<namn>`
  (`PAGE_WORDS` i `nycklar.ts`). Raden överst säger vad som syns ("Kort 1 till plats 4 · GIV A2M>A3P4C1"), och ett klipp
  som saknas, inte går att spela, har en annan bildform än kameran eller är gjort före dagens rörelse, och vad en
  spellista saknar.
- **Klippen spelas som en film** (`createPlayers` i `film.ts`): varje klipp i sin egen takt (spellistans `fps`), de två
  närmast efter det som syns laddade och väntande på sin första ruta, och skarven görs i den bild scenen ritar (`tick`).
  Där ett klipp börjar i det ankare det förra slutar i hoppas dess första ruta över, så att ankaret syns en gång
  (`skarvar` i `spellista.ts`). En film landar efter sin andel av bilden, så en film på 1280 × 720 av kamerans bild står
  där en på 1728 × 972 står (`placeFilmCamera`).
- **Läget** är `SceneState` (`scene.set({...})`, samma ord i adressen), förvalen i `DEFAULTS` i `scen.ts`. Varje nyckel
  står som data i `nycklar.ts`.
- **Gränssnittet** är `createScene`; rekvisita läggs med `addProp` och byggs vid dealerkanten. 3D-sidan lägger sitt
  läge och scenens grund på `window.scene3d`, som Scenen läser när den sparar.
- **Filmkameran** är livebordets (`setupCamera` i `geometri.ts`); filmens bildmått och rullning hör till kameran
  (`FilmCamera`).
- **Rummets vy** (`ROOM_VIEW` i `rum.ts`) är ett utseende med egna tal, inte en andra kamera för bordet: filmen mäter
  ingenting bakom dealrarna, och rummens bilder är valda för en nästan vågrät vy (2,5° nedåt, där bordets kamera lutar
  18°). Den vrids, flyttas och zoomas med scenens vy.
- **Föremålen:** skon, lådan och korten i dem ritas ur måtten (`liveProps`).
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
(CC0).
