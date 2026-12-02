# domen

Allt som har med Jakobs dom att göra: hur han vill att det ska se ut, proven som väntar på honom, hans ord om dem,
korten i Beslut och den oberoende domarens verktyg.

```
domen/
  DOMAR.md             hur han vill att det ska se ut, med hans egna ord. Citaten ändras aldrig av en agent
  prov/                ett prov per mapp (prov/<namn>/, med proof.json och original/); inte i Git
  anteckningar.json    hans ord om proven från chatten eller studions Granska
  beslut.json          korten i Beslut: det som väntar på hans svar; bara sidan skriver svaret
  verktyg/             registren och lagren bakom dem: proof-notes-register.ts, proof-notes-store.ts,
                       decision-register.ts, decision-store.ts, och agentens verktyg proof-notes.ts (hans ord) och
                       beslut.ts (korten)
  domare/              underlag.ts och underlag.py (domarens underlag ur en film eller bild), kortet-mot-dockan.ts
                       med räkningen kortmatt.ts (varnar där en levererad films kort skiljer sig från dockans),
                       extern-domare.ts (en andra blick från en annan tillverkares modell; ett betalt anrop, på
                       hans ord: bara filer som verkligen ligger i provets mapp eller dess underlag skickas,
                       ../lagret/may-leave.ts, och taken prövas och bokas under ../lagret/write-lock.ts)
    rapporter/         sparade externa klippgranskningar med filernas kontrollsummor och uppföljning i Studion
  tester/              registrens regler, lagren, den externa domarens spärrar, var underlagets rutor får skrivas och
                       kortvarningens räkning
```

Kommandona körs från repots rot.

- **Det han ska se är ett prov** i `prov/<namn>/` (skillen `visa-for-jakob`): studions Granska visar det
  (`/studio/granska/?prov=<namn>`). Jakob svarar normalt i chatten och kan också svara direkt vid filen. En separat fråga med egna svarsalternativ får ett kort i Beslut.
  När en underkänd tagning har ersatts används `node lagret/radera.ts` för att ta bort den gamla.
- **Hans ord:** läs det han har skrivit om proven med `node domen/verktyg/proof-notes.ts` (`--alla`, `--answer <nr>
  "<text>"`, `--read <nr>`) före ett svar till honom. Spara hans egna ord från chatten med
  `--chatt <prov> <fil eller -> "Citat"`. Ett uttryckligt val kan läggas till med `--val bra` eller `--val inte-bra`.
  Chatten och Granska använder samma register och skrivlås. Hans svar i Beslut sparas vid hans klick.
- **Korten i Beslut** läggs och tas ut med `node domen/verktyg/beslut.ts` (utan val: korten; `lagg <kort.json>
  [--forst]`: ett kort, utan svar; `ut <id>`: tar ut det och säger vad han svarade, till commit-texten). Verktyget skriver
  under samma lås som sidan, så ett svar han ger samtidigt tappas aldrig, och registret prövas helt innan det skrivs.
  Ändra aldrig `beslut.json` för hand: en handredigering tar inget lås och kan skriva över hans svar.
- **Domaren** (skillen `doma`): `node domen/domare/underlag.ts <film | bild | provmapp>` skriver underlaget i
  `slask/domen/domare/<prov>/`. Python-miljön lånas av mätningen (`../live-bj/python/`). En fil som inte verkligen
  ligger i repot utanför `live-bj/` och `private/`, med ett enda namn på disken (`../lagret/may-leave.ts`), läses bara
  med `--ut` som verkligen ligger inne i `live-bj/rutor/` (testet `tester/underlag.test.ts`).
- För en extra granskning med OpenAI visar `node domen/domare/extern-domare.ts <provmapp> --torr` bildurvalet och kostnaden lokalt. Den görs på Jakobs begäran, och det betalda anropet ryms i taket på 5 USD per tolv timmar (rotens regel 1). Sparade omdömen går att öppna under **Granskarens ord** i Granska.
- **Kortet i en levererad film** (skillen `granska-film`): `node domen/domare/kortet-mot-dockan.ts <film.mp4> --docka
  <dockfilm.mp4> --rorelse <rorelse.json>` jämför filmens kort med dockans i samma ögonblick och skriver `kortet.json`
  och blad med de varnade rutorna i `slask/domen/domare/<provet>/kortet/`. En varning säger var granskaren ska
  titta; den är ingen dom.
