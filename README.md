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
minuter).

| Mapp | Vad det är | I studion | Ensam |
| --- | --- | --- | --- |
| [`blackjack-dealer/`](blackjack-dealer/README.md) | Studion i webbläsaren, 3D-scenen och filmens väg: beställa, hämta, granska och döma. | Start, Karta, Beställ, Granska, Scenen, Biblioteket, Beslut | `npm start` i mappen |
| [`standarden/`](standarden/README.md) | Måtten som allt annat läser: livebordet, kortet, kortplatserna och kamerorna, med utskriften `MATT.md`. | Mått | `node standarden/matt.ts` |
| [`dockan/`](dockan/README.md) | Grunddockan: kroppen i kod, de lyfta rörelserna, rörelseschemat och editorn där hon spelar vid livebordet och filmas. | Dockan, Karta | `dockan\STARTA editorn.cmd` |
| [`filmen/`](filmen/README.md) | Filmens efterarbete: personen skärs ut och läggs på vårt bord, och kortet ritas ur dockans tal. | | verktygen i `filmen/efterarbete/` |
| [`domen/`](domen/README.md) | `DOMAR.md`: hur Jakob vill att det ska se ut. | | |
| [`avatar-auto-pipeline/`](avatar-auto-pipeline/README-SV.md) | Blender-skripten som bygger dockan, bordet och stolen, och vägen från bilder av en person till en persondocka. | Avatarer | `python ny_dealer.py <person>` i mappen |
| [`live-bj/`](live-bj/README.md) | Mätningen av källorna, de riktiga dealrarna, ur filmen av livebordet: rörelser, blick, kroppar och kameran. | Mått, Spegla | verktygen i `live-bj/verktyg/` |

Alla mått, vinklar och kortplatser står i [`standarden/MATT.md`](standarden/MATT.md), utskrivna ur koden med
`node standarden/matt.ts`; studions sida Mått visar samma tal, lästa ur koden varje gång
(`node standarden/matt.ts --json`). Allt som lagras utanför Git står i kartan
[`lager.ts`](lager.ts): `node lager.ts` visar hur mycket som ligger var och vad registren pekar på som saknas, och
studions **Biblioteket** (`/studio/bibliotek/`) visar samma karta och raderar på riktigt, med samma verktyg som en
agent (`AGENTS.md`).

Node 24 och, för Blender-skripten, Python med miljön i `avatar-auto-pipeline/.venv/`. Paketen (three.js, sharp) står i
rotens `package.json` och installeras där med `npm ci`; studions egna i `blackjack-dealer/studio/`. `npm test` i roten
kör alla tester.
