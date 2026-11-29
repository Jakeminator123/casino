# blackjack-dealer

Studion där blackjackdealrar framställs: grunddockan i `../dockan/` spelar rörelser lyfta ur filmen av ett riktigt
livebord, filmas genom livebordets kamera, och filmen görs om till en person hos Runway. Spelet ingår inte. Måtten
står i `../standarden/`.

Reglerna står i [AGENTS.md](AGENTS.md), läget i [STATUS.md](STATUS.md), kontrakten i [docs/SYSTEM.md](docs/SYSTEM.md)
och arbetsmomenten som skills i `../.claude/skills/`.

## Mapparna

```
AGENTS.md STATUS.md README.md   regler, läge, karta
docs/SYSTEM.md  kontrakten: format, standarden, scenen, korten, register, beställningen, dockan
studio/         studion: Jakobs arbetsyta i webbläsaren (Next.js), byggd till studio/out/
pages/          3D-sidan (scene3d.html), som studions Scenen visar
src/            den delade motorn: 3D-scen, kort, beställningar (måtten läser den ur ../standarden/)
tools/          kommandon, servern (preview.ts), Python-skripten (tools/python/) och testerna (*.test.ts)
data/           registren (nedan)
placements/     Jakobs kortplan
assets/         lokal media, inte i Git
.runtime/       verktygens eget på datorn (databaser, liggare, loggar, papperskorgen), inte i Git
```

Tillfälligt arbete ligger i `../slask/blackjack-dealer/`.

## Köra

Alla `npm`- och `node`-kommandon körs från den här mappen. Node 24.22.3 (Volta; `package.json` kräver `>=24.22.3 <25`).
Paketen (three.js, sharp) står i rotens `package.json`: `npm ci` i repots rot om de saknas, och
`npm --prefix studio ci` för studion.

| Kommando | Gör |
| --- | --- |
| `npm start` | startar servern på `http://127.0.0.1:4319` utan fönster och visar studion i en flik; bygger studion om den saknas (rotens `node start.ts` gör samma sak) |
| `npm run status`, `npm run stop` | frågar och stoppar servern; `node tools/preview.ts --open "<sida>"` visar en sida i den nyaste öppna fliken, `--restart` byter server |
| `npm --prefix studio run build` | bygger studion till `studio/out/` |
| `npm test` | studions och serverns tester, offline och utan media; `npm test` i repots rot kör dem med dockans och standardens |
| `npm run hooks:install`, `npm run check` | installerar kontrollen före push för hela casino-repot; kör den på de commits som ska ut |
| `npm run verify` | jämför registrerade filer med sin hash i `data/manifest.json` (kräver media) |
| `npm run stada` | raderar projektets del av slasken som inte har ändrats på tre timmar, utom `granska/` (`-- --torr` listar bara) |
| `npm run gallra` | plan för vad i `assets/` som är oanvänt; inget körs av sig självt, och verktyget är på väg bort |
| `node ../lager.ts` | kartan över allt som lagras i casino-repot, vad inget pekar på och vad registren pekar på som saknas (`--json`) |
| `node tools/lager-remove.ts <sak> [--ja --vem <namn>]` | frågan före en radering och följden; `--ja` raderar från disken. Samma verktyg som Radera i Biblioteket och Prov |

Serverns adresser står i `tools/lab-routes.ts`, och vägarna till resten av casino-repot (verkstädernas servrar, måtten,
personerna) i `tools/casino-routes.ts`. Utan media på datorn visar studion inga filmer.

## Studion

[Studion](http://127.0.0.1:4319/studio/) är ingången till hela casino-repot. Dockans editor har en egen server, som
studion startar första gången vyn öppnas och visar i en ram (`studio/components/workshop/`). Ramen är Next.js, React
och Tailwind (`studio/app/globals.css`, menyn i `studio/components/shell/Rail.tsx`, byggstenarna i
`studio/components/ui/`) och syns ändrad efter bygget; bildytan i mitten (filmspelaren, editorn, scenen) är annan kod.

Menyn följer kedjan, och i foten står Beslut (det som väntar på Jakobs svar) och Ordlista (`studio/lib/words.ts`):

- **Start** (`studio/components/start/`, `studio/lib/start.ts`): det som väntar på hans dom och kedjan med verkstaden
  för varje steg.
- **Avatarer** (`studio/components/avatars/`, `studio/lib/avatars.ts`, `GET /api/personer` i `tools/personer.ts`):
  personerna med sina tre bilder, måtten ur bilderna och hur långt en ny dealer har kommit, samma som
  `ny_dealer.py --lage` säger. Startar ingen körning.
- **Dockan**: editorn ur `../dockan/` i en ram; ord i adressen går vidare (`/studio/dockan/?plats=5`,
  `?giv=lyft-grund-p4-frasse`, `?sekvens=1`).
- **Karta**: rörelseschemat ur `../dockan/rorelsekatalog.json`, med det som saknas i rött
  (`studio/lib/schemat.ts`; `node tools/schema-routes.ts` skriver ut där katalogen och filerna inte säger samma sak).
- **Beställ** (`studio/components/calls/`, `studio/lib/calls.ts`, `GET /api/anrop` i `tools/paid-calls.ts`): de
  betalda anropen ur liggaren med pris och dag, det som väntar på att hämtas, senast kända saldo och agenternas dag mot
  fullmakten. Sidan läser bara: inget läggs, godkänns eller betalas därifrån.
- **Granska**: proven (`assets/proofs/<mapp>/`, `?prov=<mapp>`); talet i menyn och på Start är proven utan hans ord.
  Ett prov visar den oberoende domarens dom skild från hans egen (`domare` i `proof.json`,
  `studio/components/proofs/DomarePanel.tsx`).
- **Mått**: `../standarden/MATT.md`:s tal, lästa ur koden varje gång (`studio/lib/measures.ts`).
- **Scenen** (`studio/components/scene-editor/`): 3D-sidan (`pages/scene3d.html`, `src/scene3d-ui.ts`) i en ram med
  sina reglage. Ett utseende sparas under ett namn (`/api/scene-presets`, `tools/scene-preset-store.ts`,
  `studio/lib/scene-presets.ts`, nycklarna i `studio/lib/scene-keys.ts`); `?forval=<namn>` i adressen väljer.
- **Spegla** (`studio/lib/spegla.ts`): Youtubefilmens bordsbild och vår vy av samma giv på varandra i takt; vår vy är
  dockans inspelning eller en persons film ur ett prov. `tools/spegla-routes.ts` strömmar filmen där den ligger, bara på
  den här datorn.
- **Biblioteket** (`studio/lib/bibliotek.ts`, `tools/lager-routes.ts`): allt som lagras i casino-repot ur
  `../lager.ts`, per slag, med små bilder i `.runtime/miniatyrer/`. `?slag=`, `?enhet=` och `?fraga=` väljer.

## Var fakta ligger

- `data/motions.jsonl`: filmregistret, en post per film och tagning med Jakobs dom, genom `tools/register-store.ts`
  (`node tools/register.ts get <id>`).
- `data/orders/<id>.json`: beställningarna; `data/order-methods.json` receptet per steg; `data/order-policy.json` taken,
  fullmakten och priserna. Varje betalt anrop genom API-nyckeln står i liggaren `.runtime/runway-api/ledger.json`,
  som Beställ visar.
- `data/decisions.json`: korten i Beslut; bara sidan skriver hans svar (`tools/decision-store.ts`).
- `data/proof-notes.json`: hans ord om proven (`node tools/proof-notes.ts`).
- `data/rendered-references.json`: dockans filmer, med kamera och styrbild per person (`tools/doll-reference-put.ts`).
- `../dockan/rorelser/`: grunddockans rörelsesamling, ankarena och förvalen (`samling-grund.json`), skrivna av
  `../dockan/verktyg/lyft-till-docka.ts` (`docs/SYSTEM.md`, Dockan); persondockorna i `../dockan/kropp/persondockor.ts`.
- `data/scene-presets/<namn>.json`: 3D-scenens sparade utseenden. `basgrund` skrivs aldrig över och `casino` är hans.
  Rummen står i `data/scene-rooms.json` och bordets materialkartor i `data/scene-materials.json`.
- Kvar av den äldre dealerns flöde, på väg bort (`STATUS.md`): `data/clip-jobs.json` (klippbanken),
  `data/dealers.json` och `data/media-roles.json` (tomma på dealrar), `data/dealer-trees.json` (träden),
  `placements/default.json` (kortplanen), `data/speech.json` (talet) och `data/manifest.json` (ursprungsregistret,
  tomt). Studions sidor och 3D-sidan läser inget av det; serverns verktyg gör det ännu, och det de lånar av studions
  kod ligger i filer som ingen sida når (`studio/lib/bank-verdict.ts`, `bank-names.ts`, `primaries.ts`,
  `tree-talk.ts`, `edge-stats.ts`, `ledger.ts`, `media.ts`, `lineage.ts`, `studio/components/material/state.ts`).

Media (`assets/`), `.runtime/`, `.env*` och `private/` är lokala och Git-ignorerade.
