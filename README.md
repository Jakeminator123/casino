# casino

En studio som framställer blackjackdealrar: en docka spelar rörelser som är mätta ur film av riktiga dealrar, filmas,
och blir film av en person. Repot är publikt. Idén, kedjan och varför varje mapp finns står i
[`PROJEKTET.md`](PROJEKTET.md), reglerna för den som arbetar här, människa eller agent (också vad som får gå in i Git),
i [`AGENTS.md`](AGENTS.md).

## Starta

Dubbelklicka på **`STARTA studion.cmd`** här i roten (eller kör `node start.ts`). Studion öppnas på
`http://127.0.0.1:4319/studio/` och är ingången till hela repot: startsidan visar kedjan från bild till film och en
ruta per verkstad. Studion går i bakgrunden utan fönster och startar dockans editor själv första gången den visas (en
som redan går startas inte igen). `node start.ts stoppa` stoppar studion och de verkstäder den har startat,
`node start.ts status` säger om den går. Första gången på en ny dator installeras paketen och studion byggs (några
minuter). Det som inte ligger i Git kommer från en kopia (`node lagret/kopia.ts --fran <mappen på disken>`), och
nyckelfilerna (`.env.local`, `filmen/.env.local`) lägger han själv.

| Mapp | Vad det är | I studion | Ensam |
| --- | --- | --- | --- |
| [`studion/`](studion/README.md) | Studion i webbläsaren: sidorna och servern som lämnar ut dem. | alla sidor | `npm start` |
| [`scenen/`](scenen/README.md) | 3D-scenen: bordet, skon och rummet i 3D, där duk, rum och ljus byts, och de sparade utseendena. | Scenen | `http://127.0.0.1:4319/scenen/` |
| [`standarden/`](standarden/README.md) | Måtten som allt annat läser: livebordet, kortet, kortplatserna och kamerorna, med utskriften `MATT.md`. | Mått | `node standarden/matt.ts` |
| [`dockan/`](dockan/README.md) | Grunddockan: kroppen i kod, de lyfta rörelserna, rörelseschemat och editorn där hon spelar vid livebordet och filmas; och bygget i Blender av dockan, bordet och stolen ([`bygge/`](dockan/bygge/README.md)). | Dockan, Karta | `dockan\STARTA editorn.cmd` |
| [`personen/`](personen/README.md) | Vägen från bilder av en person till en persondocka, hennes rörelser, dockans film och de färdiga anropen. | Avatarer | `python personen/ny_dealer.py <person>` |
| [`filmen/`](filmen/README.md) | Filmens väg: det betalda anropet till Runway, liggaren över anropen, fullmakten och efterarbetet. | Beställ | `node filmen/runway-api.ts` |
| [`spelmotorn/`](spelmotorn/README.md) | Blackjackspelets regler, sko och saldo, fristående: Scoutgamings regelkärna. | Spelet | `node --test spelmotorn/tester/*.test.ts` |
| [`domen/`](domen/README.md) | `DOMAR.md` (hur Jakob vill att det ska se ut), proven som väntar på honom, hans anteckningar och Beslut. | Granska, Beslut | `node domen/verktyg/proof-notes.ts` |
| [`lagret/`](lagret/README.md) | Kartan över allt som lagras, och det enda sättet att radera. | Biblioteket | `node lagret/karta.ts` |
| [`live-bj/`](live-bj/README.md) | Mätningen av källorna, de riktiga dealrarna, ur filmen av livebordet: rörelser, blick, kroppar och kameran; och Python-miljön för mätverktygen. | Mått, Spegla | verktygen i `live-bj/verktyg/` |

Alla mått, vinklar och kortplatser står i [`standarden/MATT.md`](standarden/MATT.md), utskrivna ur koden med
`node standarden/matt.ts`; studions sida Mått visar samma tal, lästa ur koden varje gång
(`node standarden/matt.ts --json`). Allt som lagras utanför Git står i kartan
[`lagret/karta.ts`](lagret/karta.ts): `node lagret/karta.ts` visar hur mycket som ligger var och vad registren pekar på som saknas, och
studions **Biblioteket** (`/studio/bibliotek/`) visar samma karta och raderar på riktigt, med samma verktyg som en
agent (`AGENTS.md`).

Node 24, och för dockans bygge Blender (`dockan/bygge/README.md`); Python-miljön för mätverktygen och för en ny
dealer står i `live-bj/python/`. Paketen (three.js, sharp) står i rotens `package.json` och installeras där med `npm ci`; studions
egna i `studion/sidor/`. Kommandon körs från roten: `npm start`, `npm run stop`, `npm run status`, och `npm test` kör
alla tester. Läget står i [`STATUS.md`](STATUS.md).
