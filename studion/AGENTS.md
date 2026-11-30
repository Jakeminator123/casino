# studion

Rotens [AGENTS.md](../AGENTS.md) gäller; här står bara det som är eget för den här mappen. Kartan och kommandona
står i [README.md](README.md), läget i [../STATUS.md](../STATUS.md).

## Arbeta här

- **Servern lämnar ut arbetsträdet,** så en halvfärdig fil syns genast i Jakobs flik: lämna trädet fungerande efter
  varje ändring. Den startas och stoppas med `npm start` och `npm run stop` från repots rot, aldrig via processnamn
  eller port. En ändring i `studion/server/`, eller i kod servern läser in när den startar (måtten i `standarden/`, schemat), gäller
  efter `node studion/server/server.ts --restart`: utan omstart visar Karta och Mått det gamla medan Dockan, som läser
  filerna själv, visar det nya. En agents egen
  sida öppnas med `?robot=1`.
- **Servern står i repots rot, bredvid nycklarna och liggaren.** Den lämnar bara ut det som står adress för adress i
  `server/adresser.ts`; en ny adress skrivs in där, aldrig som "allt under en mapp", och det som ska vägras står i
  `tester/scenens-adresser.test.ts`.
- **Studion byggs på plats** med `npm --prefix studion/sidor run build`, som typkontrollerar först och inte bygger vid
  fel. Kontrollen ensam är `npm --prefix studion/sidor run types` (Nexts typer för sidorna skrivs först med `next typegen`,
  så den går också före första bygget, och den väntar på ett bygge i samma mapp: bygglåset, `sidor/scripts/lock.mjs`);
  koden utanför sidorna prövas från repots rot med
  `studion/sidor/node_modules/.bin/tsc --noEmit -p tsconfig.json`. Ett bygge och en omstart stör andra chattar: säg
  det i inkorgen först. I en arbetskopia där `studion/sidor/node_modules` är en länk till huvudkopians går
  typkontrollen, men Nexts bygge hittar inte paketen genom länken: bygg i huvudkopian.
- **Kod:** TypeScript, på den Node som rotens `package.json` säger (`engines`; `start.ts` och servern prövar den med
  `server/node-version.ts`). Testerna är gröna utan media på datorn, och de täcker inte filmerna, som bedöms med ögat.

## Studion, som han vill ha den

- **Vanlig svenska i studion:** filnamn och verktygsnamn visas inte för honom. Orden för studions delar står i dess
  Ordlista (`sidor/lib/words.ts`).
- **Studion visar, den förklarar inte** (2026-11-27: "inte så fruktansvärt mycket text"): en sida leder med saken
  själv, bilden, filmen, dockan eller kartan. En rubrik och högst en rad under; förklaringar står i Ordlistan.
- **En väg för varje sak, färre val** (2026-11-24: "det är för mycket val, för komplicerat i onödan"): det som finns
  dubbelt blir en sak.
