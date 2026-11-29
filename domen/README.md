# domen

Allt som har med Jakobs dom att göra: hur han vill att det ska se ut, proven som väntar på honom, hans ord om dem,
korten i Beslut och den oberoende domarens verktyg.

```
domen/
  DOMAR.md             hur han vill att det ska se ut, med hans egna ord. Citaten ändras aldrig av en agent
  prov/                ett prov per mapp (prov/<namn>/, med proof.json och original/); inte i Git
  anteckningar.json    hans ord om proven; skrivs bara av hans klick i studions Granska
  beslut.json          korten i Beslut: det som väntar på hans svar; bara sidan skriver svaret
  verktyg/             registren och lagren bakom dem: proof-notes-register.ts, proof-notes-store.ts,
                       decision-register.ts, decision-store.ts, och huvudagentens verktyg proof-notes.ts
  domare/              underlag.ts och underlag.py (domarens underlag ur en film eller bild), extern-domare.ts
                       (en andra blick från en annan tillverkares modell; ett betalt anrop, på hans ord)
  tester/              registrens regler, lagren och den externa domarens spärrar
```

Kommandona körs från repots rot.

- **Det han ska se är ett prov** i `prov/<namn>/` (skillen `visa-for-jakob`): studions Granska visar det
  (`/studio/granska/?prov=<namn>`). En domares dom står i provets `proof.json`, i blocket `domare`, aldrig som hans.
  Den som gör något tar genast bort det som blev underkänt eller ersatt, med `node lagret/radera.ts`.
- **Hans ord:** läs det han har skrivit om proven med `node domen/verktyg/proof-notes.ts` (`--alla`, `--answer <nr>
  "<text>"`, `--read <nr>`) före ett svar till honom. Korten i Beslut och hans ord om proven skrivs bara av hans
  klick, mot den revision sidan läste, under låset i `../lagret/write-lock.ts`; varje ändring loggas i `.runtime/`.
- **Domaren** (skillen `doma`): `node domen/domare/underlag.ts <film | bild | provmapp>` skriver underlaget i
  `slask/domen/domare/<prov>/`. Python-miljön lånas av mätningen (`../live-bj/python/`).
