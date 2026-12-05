# studion

Jakobs arbetsyta i webbläsaren och ingången till hela repot: sidorna, servern som lämnar ut dem, och verktygen som
ser på dem. Reglerna för arbete här står i [AGENTS.md](AGENTS.md), läget i [../STATUS.md](../STATUS.md).

```
studion/
  sidor/      studion själv (Next.js, React, Tailwind): app/, components/, lib/, scripts/; byggs till sidor/out/
    components/val/ValRad.tsx    en rad med tre val, Förval, Variant och Bort, för en sak i en sekvens (vet inget om var saken kommer
                                 ifrån); reglerna i lib/valrad.ts
    lib/klippval.ts              Karta, Klippen (components/schemat/Klippval.tsx): ordningen, hur en sekvens skrivs, vad som skiljer
                                 två tagningar, läsningen och valet
  server/     servern på http://127.0.0.1:4319
    server.ts          startar, stoppar och svarar; står i repots rot, så en adress är filens väg i repot
    adresser.ts        varje adress som lämnas ut och filen bakom den, en och en (inget lämnas ut för att det ligger i en mapp),
                       och vilka sidor som får skriva (fromStudio: studions egna, också utvecklingsserverns)
    studio-files.ts    den byggda studion under /studio/, och hur en fil skickas: hel eller i det byte-intervall en spelare ber om
    node-version.ts    vilken Node studion går på (rotens package.json engines), prövad av start.ts och servern
    flik-sidan.ts      flikens modul i webbläsaren; tab-registry.ts är serverns bok över öppna flikar
    casino-routes.ts   dockans editor (startas härifrån), måtten och personerna (läsningen står i ../personen/personer.ts)
    lager-routes.ts    Biblioteket: kartan och raderingen ur ../lagret/
    schema-routes.ts   Karta: rörelseschemat mot filerna på disken
    klipp-routes.ts    Scenens dealrar: de utskurna sekvenserna under ../filmen/klipp/, vem de är och deras klipp; och
                       kontrollplattans: registrets klipp med sin utskurna fil, och vägväljaren (../filmen/vagvaljare.ts)
    spel-routes.ts     Spelet: ett blackjackbord i minnet (../spelmotorn/), stegets händelser ordnade till en väg genom
                       ankarena (../filmen/spelordnare.ts) och en persons klipp för vägen; GET och POST /api/spel
    film-routes.ts     Karta: en persons klipp per sekvens ur filmregistret, och hans val av förval och varianter
    tackning-routes.ts Karta: hur mycket av spelet en dealer har på film, räknat nerifrån och upp (GET /api/tackning,
                       /api/tackning/<person>/<kamera>; ../filmen/spelsteg.ts)
    spegla-routes.ts   Spegla: livefilmen strömmad där den ligger, bara på den här datorn; spegla-filma.ts gör om
                       dockans inspelningar, en i taget, och säger varför en föll
    slask.ts           var studions slask ligger (slask/studion)
  verktyg/    se-sidor.ts (sidor i headless Chrome, under låset slask/studion/gpu-och-headless.lock i huvudkopians
              slask: ett lås för alla arbetskopior, som den som arbetar håller med sin puls; --port 4331 eller
              4321 tittar på en arbetskopias server eller utvecklingsläge i stället för hans)
  tester/     adresserna (också det som ska vägras, och de utskurna klippen och kontrollplattans vägar: klipp.test.ts), servern som en webbläsare möter den (byte-intervall, ändelser,
              hjärtslaget, vilka som får skriva), vägarna, filmspelaren, Scenens förval, Bibliotekets små bilder,
              Node-versionen, städningen
```

## Köra

Kommandona körs från repots rot, på Node `>=24.22.3 <25` (rotens `package.json` och sidornas säger samma; Volta väljer
24.22.3 i repot). Paketen (three.js, sharp) står i rotens `package.json` (`npm ci` i roten), studions egna i `sidor/`
(`npm --prefix studion/sidor ci`).

| Kommando | Gör |
| --- | --- |
| `npm start` (`node start.ts`) | startar servern utan fönster och visar studion i en flik; bygger studion om den saknas |
| `npm run status`, `npm run stop` | frågar och stoppar servern |
| `node studion/server/server.ts --open "<sida>"` | visar en sida i den nyaste öppna fliken; `--ensure` startar utan att röra en flik, `--restart` byter server |
| `node studion/server/server.ts --port 4331` | en server på en annan port, för att pröva i en arbetskopia medan hans egen går |
| `npm --prefix studion/sidor run build` | typkontrollerar och bygger sedan studion till `studion/sidor/out/`; vid typfel byggs inget |
| `npm --prefix studion/sidor run types` | bara typkontrollen (skriver Nexts typer för sidorna först, så den går också före första bygget; väntar på ett bygge i samma mapp) |
| `npm --prefix studion/sidor run dev` | studions sidor i utvecklingsläge på `127.0.0.1:4321`; allt annat skickas vidare till servern på 4319, och Beslut, hans ord, utseendena och Biblioteket skriver därifrån som från studion. I en arbetskopia visar det kopians sidor med huvudkopians prov, anrop och mått (Dockan startas inte därifrån) |
| `npm test` | alla tester i repot, offline och utan media |
| `npm run check`, `npm run hooks:install` | kontrollen före push, och dess installation |
| `npm run stada` | raderar studions del av slasken som inte har ändrats på tre dygn, utom `granska/` (`-- --torr` listar bara) |

Utan media på datorn visar studion inga filmer.

## Adresserna

`/studio/…` är den byggda studion, `/api/…` vägarna, `/scenen/` 3D-sidan med sina moduler (`/scenen/<modul>.js`),
`/scenen/media/…` scenens bilder, `/domen/prov/<namn>/<fil>` ett provs filer, `/filmen/klipp/<vem>/<kamera>/<fil>` de
utskurna klippen som scenen spelar (bara en spellista och dess `.webm` och `.mp4`; listan över dem är `/api/klipp`,
`server/klipp-routes.ts`, och kontrollplattans `/api/klipp/rader` och `/api/klipp/vag`), `/standarden/<fil>.js` de tre
måttfilerna och `/vendor/…` three.js. Allt annat svarar 404: nycklarna, liggaren, fullmakten, hans anteckningar och
Beslut. Testet `tester/scenens-adresser.test.ts` håller listan över det som ska vägras. En ny modul under `scenen/`
skrivs först in i `SCRIPTS` i `server/adresser.ts`, sedan startas servern om, sist görs importen.

## Sidorna

Menyn följer kedjan (`sidor/components/shell/Rail.tsx`); i foten står Beslut och Ordlista (`sidor/lib/words.ts`).

- **Start**: det som väntar på hans ord, som proven själva (samma kort som i Granska) och korten i Beslut; kedjan med
  verkstaden för varje steg på en rad; de senaste proven han redan har svarat på. Verkstäderna själva står i menyn.
- **Avatarer** (`GET /api/personer`): personerna med sina tre bilder, måtten ur bilderna och hur långt en ny dealer
  har kommit, samma som `python personen/ny_dealer.py <person> --lage` säger. Startar ingen körning.
- **Dockan**: editorn ur `../dockan/` i en ram, med sin egen server som studion startar; ord i adressen går vidare
  (`/studio/dockan/?plats=5`, `?giv=lyft-grund-p4-frasse`, `?sekvens=1`).
- **Karta** (`GET /api/schema`) öppnar Bordet. Välj kort var för sig på dealerns plats och plats 1–7 och spela insamlingen. Under bordet går varje rörelse för vald plats och kort att öppna. Fliken Schemat visar rörelseschemat ur `../dockan/rorelsekatalog.json`, med det som saknas i rött
  (`node studion/server/schema-routes.ts` skriver ut där katalogen och filerna inte säger samma sak).
  Rörelsens ruta spelar den senaste inspelningen från kamera 4 för vald docka, variant och kortuppställning. Tagningens rörelsemärke visar vilken version som spelas.
  På Bordet går det också att spela den filmade insamlingen när de valda korten stämmer med inspelningen. `node studion/verktyg/rorelsetrad.ts ../casino-rorelsetrad-viktor.html --docka viktor` skriver Viktors klickbara rörelseträd bredvid repot.
  Rundan (`GET /api/rundprov`) visar spelarnas tur, en runda där alla spelare spricker och omedelbar dealerblackjack. Välj kortantal per hand, klicka på ett stadium och stanna vid dess ankare. **Spela stegets inspelning** öppnar klippet för samma rörelse, klippt vid stegets slut. För insamlingen matchas även korten på bordet. Hela sekvensen och samma ögonblick går att öppna i Dockan. Digitala insatser och en hand per plats.
  Varje stegs `fore` och `efter` och varje inre handbytes `kortlage` kommer från den visade dockrutan. De anger kortens platser, händer, ryggar och slask. En oklar gräns har `sakert: false` och `friVaxling: false`. Samma lägen följer med i `rundfilm.json`.
  `node studion/verktyg/prova-rundkort.ts viktor` spelar alla 216 kortkombinationer med dealern, plats 1 och plats 5, och därefter ett fullsatt bord med 56 kort.
  Fliken Klippen (`?vy=klipp`) visar en persons klipp per sekvens ur filmregistret (`GET /api/filmregister` listar registren,
  `GET /api/filmregister/<person>/<kamera>` ger ett, `server/film-routes.ts`). Där han inte har valt något förval spelas ett
  automatiskt (`../lagret/filmregister.ts` `sekvenser`, med de klipp vars utskurna fil finns i dagens version); klippet som
  spelas är märkt "förval (ditt)" eller "förval (automatiskt)". Överst står bara sekvenserna där det automatiska är osäkert
  (två tagningar lika bra efter reglerna), och de står kvar där när han väljer tills sidan läses om; de avgjorda och de med ett
  klipp står hopfällda under. Per klipp filmen (utan de liggande korten när den filen finns, så som klippet spelas), om det är gjort före
  dagens rörelse och raden Förval, Variant, Bort. En rörelse är en sekvens vad som än låg på bordet när den filmades; bredvid
  namnet står bara det filmen själv visar ("lägger dealerns kort 3"), bordet före där korten är kvar i filmen (insamlingen),
  källan där Danilos och Frasses väg till handbytet är två sekvenser, och filmens klass när registret har flera. En tagning heter efter
  det som skiljer den från sekvensens andra: rörelsen som Dockan och Rundan namnger den, med källan (Danilo, Frasse eller egen),
  och filmen den är skuren ur och var i den under; är alla samma rörelse är filmen namnet. Vägen ger per klipp rörelsen och dess
  namn, originalet i ord och, när ingen skuren fil finns, varför (`saknas`: efterarbetet har inget verktyg än, eller klippet är
  inte skuret), som rutan säger. Ett klick på filmen visar den stort i en slinga, med sekvensens andra tagningar ett steg bort
  (← →) och samma tre val. Valet sparas med `POST` till
  samma adress (`{id, val: "forval" | "variant" | "bort" | null, flik}`), bara från en flik som servern själv håller öppen; en agents
  sida och ett anrop utan sida får nejet i ord på raden, och inget skrivs.
- **Beställ** (`GET /api/anrop`, `../filmen/betalda-anrop.ts`): de betalda anropen ur liggaren, dag för dag med de
  äldre dagarna ihopfällda; beskrivningen utan filnamn och anropets namn när musen står på raden. Sidan läser bara.
- **Granska** (`GET /api/proofs`) öppnar kön **Att bedöma**. Talet i menyn räknar prov med något kvar att besvara. I `proof.json` anger `takes` vilka filer som väntar på Jakob. Övriga filer är jämförelseunderlag. En tom lista gör hela provet till underlag. Äldre prov utan lista behåller sin tidigare bedömning. En filfråga kan stå efter första meningen i dess `labels`. Bildrutor i kapitel använder filmens egen bildtakt från `fpsByFile` eller `film.fps`.
- **Mått** (`GET /api/matt`): `../standarden/MATT.md`:s tal, lästa ur koden varje gång.
- **Scenen**: 3D-sidan (`../scenen/`) i en ram; ett utseende sparas under ett namn (`/api/scene-presets`), och
  `?forval=<namn>` väljer. Dealern och sekvensen väljs i 3D-sidans egen grupp Dealer (`/api/klipp`); `?dealer=<vem>&sekvens=<namn>`
  går vidare till 3D-sidan, och den dealer som är vald står kvar när ett annat utseende väljs. Under Dealer står
  Kontrollplattan (`../scenen/kontrollplatta.ts`): en väg knappas in genom dealerns ankare och spelas med en persons
  klipp, med klass, version, förval och varianter per steg. `GET /api/klipp/rader` ger registren, och med
  `?dealer=<person>&kamera=<kamera>` schemats stadier och ankare och varje klipprad med sina ankare, sitt val, sin klass
  och den utskurna fil vars nyckel säger radens rutor (högsta versionen, och om den är gjord som i dag).
  `GET /api/klipp/vag?dealer=&kamera=&ankare=A1,A2.3,…[&klipp=<index>:<id>,…][&klass=<klass>]` kör vägväljaren
  (`../filmen/vagvaljare.ts`) på servern och ger stegens klipp, delarna som spelar vägen, skarvarnas ord och det som
  saknas. Svaren räknas om när registret, schemat, klippens mapp eller en rörelsefil har ändrats. Båda läser bara.
- **Spelet** (`GET` och `POST /api/spel`, `server/spel-routes.ts`): ett blackjackbord. Spelmotorn delar ut och räknar; för
  varje drag svarar servern med det spelet ropade (GIV P4, SPELARENS TUR P6), vägen genom ankarena och personens klipp för
  varje sträcka. Sidan (`sidor/components/spelet/SpelView.tsx`) spelar klippen i tur och ordning och sedan slingan i ankaret
  där dealern väntar, och visar steg utan klipp i rött. Bilden ritas på sidan, ruta för ruta (`sidor/lib/spelbild.ts`):
  bordet ensamt (`/api/spel/platta`), de liggande korten på sina kortplatser, kortet som delas ut och dealerns utskurna film
  ovanpå. Ett klipp med kortlager (`../filmen/kortlager.ts`) har ett hål där filmens eget kort låg och kortets hörn för
  varje ruta, så samma film spelas vilket kort spelet än ger; ett klipp utan visar filmens eget spårkort tills klippet är
  slut. Ett kort läggs på bordet när stegets klipp har spelats. `?stanna=<del>:<ruta>` stannar filmen på en ruta. Delning
  erbjuds inte: schemat har ingen kortplats för en andra hand. Bordet finns så länge servern går; inget skrivs till disk.
  **Utseendet är Scenens:** bakom bilden står 3D-sidan med ett sparat utseende (valt i sidhuvudet eller med `?forval=<namn>`,
  och ihågkommet i webbläsaren), alltid i grundvyn (filmens egen ruta: ingen zoom, vridning, flytt eller gungning, vad
  utseendet än säger) och utan reglage, ritad i 1280 × 720 och skalad till rutan. Bordet, rummet och ljuset byts alltså i
  Scenen, och spelet spelas i dem. **Stor bild** fyller hela fönstret med bilden och lägger dragen över dess nederkant (och skärmens egen helskärm där
  webbläsaren ger den; Esc eller Liten bild går tillbaka).
  **I väntan** byts ankarets grundklipp av med klippen han har valt som varianter för samma slinga (Karta, Klippen):
  grundklippet, sedan nästa variant, grundklippet igen, listan runt (`slinga.varianter`); han ställer inte in hur ofta.
  Mellan rundorna väntar dealern i vilan A1, där varianterna finns, inte i insatsvilan A1S.
- **Spegla** (`GET /api/spegla`): livefilmens bordsbild och vår vy av samma giv på varandra i takt. Dockans
  inspelningar görs om från kamera 4. Spegla kontrollerar rörelsemärket i filmens tagning och skriver varje ny version under ett eget filnamn (`server/spegla-filma.ts`). En giv vars inspelning
  görs just nu säger det, och sidan frågar igen tills den finns; en vars inspelning föll eller inte passar säger varför.
- **Biblioteket** (`GET /api/lager`): allt som lagras i repot ur `../lagret/karta.ts`, med små bilder i
  `.runtime/miniatyrer/` (en som inte gick att göra visas som en bruten bild, med skälet när musen står på den), och
  raderingen.
