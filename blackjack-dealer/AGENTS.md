# blackjack-dealer

Rotens [AGENTS.md](../AGENTS.md) gäller; här står bara det som är eget för den här mappen. Läget står i
[STATUS.md](STATUS.md), kartan och kommandona i [README.md](README.md), kontrakten i [docs/SYSTEM.md](docs/SYSTEM.md).

## Arbeta här

- **Servern lämnar ut arbetsträdet,** så en halvfärdig fil syns genast i Jakobs flik: lämna trädet fungerande efter
  varje ändring. Den startas och stoppas med `npm start` och `npm run stop`, aldrig via processnamn eller port. En
  ändring i `tools/` gäller efter `node tools/preview.ts --restart`. En agents egen sida öppnas med `?robot=1`.
- **Studion byggs på plats** med `npm --prefix studio run build`, efter en typkontroll
  (`studio/node_modules/.bin/tsc --noEmit -p studio`; koden utanför studion prövas från repots rot med
  `blackjack-dealer/studio/node_modules/.bin/tsc --noEmit -p tsconfig.json`). Ett bygge och en omstart stör andra chattar: säg det i
  inkorgen först.
- **Kod:** TypeScript (Node 24); undantaget är `tools/python/`. Testerna är gröna utan media på datorn, och de täcker
  inte filmerna, som bedöms med ögat.
- **Betalt:** ett betalt anrop är en anropsfil som läggs med `node tools/runway-api.ts place` (skillen
  `bestalla-film`). Fullmakten, taken och pristabellen står i `data/order-policy.json` och hålls av verktyget. Bara
  huvudagenten lägger anrop; en underagent förbereder dem och säger kostnaden. Signerade adresser från Runway skrivs
  aldrig i repot.
- **Det han ska se** är ett prov i `assets/proofs/<namn>/` (skillen `visa-for-jakob`). En domares dom står i provets
  `proof.json`, i blocket `domare`; `data/proof-notes.json` skrivs bara av hans klick. Den som gör något tar genast
  bort det som blev underkänt eller ersatt, med `node tools/lager-remove.ts`.

## Studion, som han vill ha den

- **Vanlig svenska i studion:** filnamn och verktygsnamn visas inte för honom. Orden för studions delar står i dess
  Ordlista (`studio/lib/words.ts`).
- **Studion visar, den förklarar inte** (2026-11-27: "inte så fruktansvärt mycket text"): en sida leder med saken
  själv, bilden, filmen, dockan eller kartan. En rubrik och högst en rad under; förklaringar står i Ordlistan.
- **En väg för varje sak, färre val** (2026-11-24: "det är för mycket val, för komplicerat i onödan"): det som finns
  dubbelt blir en sak.
