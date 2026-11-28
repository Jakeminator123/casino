# blackjack-dealer

Studion som framställer dealrar: grunddockans rörelser mellan fasta ankare, filmade genom livebordets kamera och gjorda
om till film av en person. Rotens [AGENTS.md](../AGENTS.md) gäller; här står bara det som är eget för den här mappen. Läget och det som
väntar på Jakob står i [STATUS.md](STATUS.md), kartan och kommandona i [README.md](README.md), kontrakten och
standardens mått i [docs/SYSTEM.md](docs/SYSTEM.md), och arbetsmomenten som skills i `../.claude/skills/`.

## Det som skyddar Jakob här

- **Fullmakten för filmbeställningar** (`data/order-policy.json`, Jakob 2026-11-25): en agent godkänner själv upp
  till 500 krediter per beställning och högst 2 500 per dygn; större frågar honom först. Taket 2 000 per order står
  mot misstag, och påfyllning gör bara han. Ett betalt anrop i en ny chatt går inte igenom förrän han har sagt ja i
  den chatten, också inom fullmakten. Meshy bara på hans eget ja. RunPod: högst 50 USD per dygn (Jakob 2026-11-28:
  "Vi kan ha tak på 50 USD för RunPod om dagen"); rutor ur filmen av livebordet skickas inte dit utan hans ord
  (`../live-bj/README.md`).
- **Deploy, uppladdning och databasändring** bara på hans uttryckliga ord, och ett ja gäller den gången. Nätdelen
  vilar sedan 2026-11-25.
- **Domarna är hans.** Domar i Granska och valet av Primär sätts bara av honom. En tagning han har godkänt rörs inte;
  en han har underkänt får tas bort, och en ny dom ersätter den gamla (2026-11-28: "Domar kan visst skrivas över").
  Har han lämnat över domen för vissa filmer dömer huvudagenten och en oberoende granskare i hans ställe
  (`node tools/review-put.ts`), märkt som inte hans, och hans beslut ersätter den.
- **Kortplanen är hans.** `placements/default.json` skrivs bara av honom, aldrig av en agent.
- **Original och referenser** till det som används raderas inte, och en referenshash ändras aldrig för att dölja en
  avvikelse.
- **Personer.** Hans foto som förlaga (`private/referenser/`) går bara till bildmodellen. En riktig dealers film
  eller en YouTube-referens mäts bara och går aldrig in i Git, `assets/` eller ett prov. Signerade adresser från
  Runway skrivs aldrig i repot.
- **Gallringen** (`node tools/media-thin.ts`, som servern kör när den startar) tar aldrig det som spelas (en tagning i
  klippbanken, en fil 3D-scenen läser), det som har en roll, original, referenser, det som väntar i Granska eller Beslut, ett provs original, eller något yngre än tre
  dygn. Den raderar utan hans klick, så det den tar går till papperskorgen `.runtime/papperskorg/` och ligger där i 14
  dygn.
- **Radera på riktigt, ett verktyg** (Jakob 2026-11-27: "direkt faktiskt raderar saker på riktigt"):
  `tools/lager-remove.ts`, som rotens `AGENTS.md` beskriver. En agent raderar själv det som är underkänt, ersatt eller
  oanvänt, också betalt (2026-11-28: "Betald media får visst raderas ... det som används och är bra [ska] inte
  raderas"); det som används och är bra bara på hans ord. Hans klick går genom `/api/lager/radera`, och kvittot ligger
  i `.runtime/cleanup/`. Det som spelas, det som har en roll, det betalda och det som väntar på hans dom kräver hans
  andra klick. Aldrig erbjudet: det Git har (också inne i en mapp med media), hans domar och anteckningar,
  Beslut, kortplanen, hans sparade val, liggarna, indata till ett bygge och livebordets film. Ett obesvarat kort i
  Beslut, ett träd (`data/dealer-trees.json`), en munlapp, en beställning som pågår eller ett lås vägrar raderingen.
  Att flytta ut något ur repot till ett arkiv på hans ord är något annat: `node tools/media-thin.ts --ta-bort <id>
  --varfor "<hans ord>" --arkiv <mapp utanför repot>`.

## Riktningen

- **En väg för varje sak, färre val** (2026-11-24): "det är för mycket val, för komplicerat i onödan". Det som finns
  dubbelt blir en sak, också när det tränger undan gamla klipp eller vägar.
- **En standard i botten, utseendet ovanpå** (2026-11-25): livebordets mått (`docs/SYSTEM.md`, Standarden) är det
  dockan, inspelningen och varje beställd film utgår från; bakgrund, duk, ljus och kortens utseende läggs ovanpå i
  3D-scenen och ändrar aldrig måtten.
- **Studion först** (2026-11-11): prov och effekter görs i studion, och bara det han har godkänt där lämnar den.
- **Filmerna först** (2026-11-17): "filmerna är det vi först måste få rätt".
- **Vanlig svenska i studion** (2026-11-25): filnamn och verktygsnamn visas inte för honom. Orden för studions delar
  står i dess Ordlista (`studio/lib/words.ts`).
- **Studion visar, den förklarar inte** (2026-11-27): "Se till att inte så fruktansvärt mycket text och skit finns i
  studion som läggs in av oklara anledningar", "den är så ful". En sida leder med saken själv: bilden, filmen, dockan,
  kartan. En rubrik och högst en rad under; en ruta har ett namn och ett tal eller ett läge, ingen beskrivning.
  Förklaringar står i Ordlistan.
- **Städa hårt** (2026-11-17, 2026-11-25): "det mesta som inte används ska raderas", "Var inte konservativ".

## Arbeta här

- **Var saker står:** läget och det som väntar på honom i `STATUS.md`, där det inaktuella ersätts. Ett prov som väntar
  på hans dom är ett kort i Beslut (`data/decisions.json`); teknik och arbetssätt frågas i chatten.
- **Servern** startas och stoppas med `npm start` och `npm run stop`, aldrig via processnamn eller port. Den lämnar ut
  arbetsträdet, så en halvfärdig fil syns genast i Jakobs flik: lämna trädet fungerande efter varje ändring. En ändring
  i `tools/` gäller efter `node tools/preview.ts --restart`. En agents egen sida öppnas med `?robot=1`.
- **Studion byggs på plats** med `npm --prefix studio run build`, efter en typkontroll
  (`studio/node_modules/.bin/tsc --noEmit -p studio`). Ett bygge och en omstart stör andra chattar: säg det i
  inkorgen först.
- **Kod:** TypeScript (Node 24); undantaget är `tools/python/`. Testerna ska vara gröna utan media på datorn; de
  täcker inte filmerna, som bedöms med ögat.
- **Svar till Jakob** och det han ska döma: skillen `visa-for-jakob`.
