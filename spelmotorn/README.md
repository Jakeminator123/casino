# spelmotorn

Blackjackspelets regler, sko, kort och saldo, som en fristående mapp: den läser ingenting annat i repot och behöver bara
Node. Ett test håller det (`tester/rng.test.ts`: varje import är en av mappens egna filer eller Nodes).

Motorn är Scoutgamings regelkärna, samma som går på Render under namnet `croupier-v3`. Den togs in 2026-12-03 genom
den typade kopian i Jakobs repo `dealer` (`game/`), eftersom tjänsten på Render bara tar emot signerad trafik från
Scoutgamings webbplats och hör ihop med riktiga konton och en plånbok i en databas. Var varje fil kommer ifrån, och
vad som skiljer den från Scouts original, står i [`ursprung.json`](ursprung.json).

```
spelmotorn/
  round.ts          handens regler: given, valen (kort, stanna, dubbla, dela), dealerns spel och uppgörelsen
  core.ts           kärnan kring rundan: skon, blandningen med kvitto, kommandona och vad som får synas utåt
  rng.ts, random-port.ts, shoe-proof.ts, shoe-rules.ts, shoe-source.ts
                    slumpen och skon: säker slump, en fröad sko (samma frö ger samma kort) och en uppställd sko för prov
  presentation.ts   ett stegs händelser i den ordning de ska spelas: kort, vändning, tur, uppgörelse
  seats.ts          gränsen mot bordet: Scouts box 0–6 blir casinos plats 7–1 (plats 1 närmast skon)
  session.ts        ett bord i minnet: saldot, kommandona start, act, insurance och collect, och svaret efter varje
  tester/           motorns egna tester (71), på uppställda och fröade skor
```

## Det som är eget för casino

- **Platserna är casinos:** plats 1 närmast skon, sedan runt till 7 vid dealerns höger. Öppningsgiven går plats 1 till 7,
  och spelet börjar på plats 1.
- **Dealerns första kort är öppet och det andra dolt** (D.C1 och D.C2), som vid livebordet och i rörelseschemat. Det är
  Scouts egen ordning; kopian i `dealer` hade den omvänd.
- Reglerna är Scouts: åtta kortlekar, dealern stannar på 17, blackjack betalar 3:2, försäkring 2:1, dubbling på två
  kort, delning upp till fyra händer, sidospelen Perfect Pairs och 21+3.

## Köra

```
node --test spelmotorn/tester/*.test.ts
```

Ett bord: `createSession()` i `session.ts` ger `state()` och `command(…)`. Varje kommando svarar med läget (`view`),
saldot, de tillåtna valen och stegets händelser (`events`). Det dolda kortets valör finns aldrig i ett svar före
vändningen.

## Vem som läser motorn

- `studion/server/spel-routes.ts` håller ett bord i minnet för studions flik Spelet.
- `filmen/spelordnare.ts` gör händelserna till det dealern gör, skrivet som rörelseschemat skriver det. Den läser bara
  händelsernas form; motorn vet ingenting om ankare, klipp eller film.
