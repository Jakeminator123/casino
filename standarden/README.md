# standarden

Måttens enda källa: livebordet som det är mätt ur filmen, och det allt annat i repot läser. Ett mått ändras här, aldrig
i en mapp som läser det.

```
standarden/
  table-live.ts   livebordet: kameran, filten, sargen, skon, lådan, kortplatserna, insatsmärkena och källornas stilar
  space.ts        kortet (63 × 88 mm) och vektorerna
  standard.ts     STANDARD: det som allt som spelar in, beställer, redigerar och visar läser; kopierar inga mått
  kameror.ts      kamerorna: livebordets (mätt) och de sex vid spelarnas platser, räknade ur den
  matt.ts         skriver MATT.md ur källorna; `--kolla` säger om den stämmer, `--json` ger samma text som data
  MATT.md         utskriften av alla mått bredvid det som är mätt; ändras aldrig för hand
  tester/         kontrakten som håller standarden mot dem som läser den: standard.test.ts och platserna.test.ts
```

De fyra måttfilerna är rena: de importerar bara varandra och gör ingen I/O, så att webbläsaren läser samma filer som
Node (editorns server och studions server lämnar ut dem under `/standarden/`). `matt.ts` och testerna läser också
dockan (`../dockan/`), mätningen (`../live-bj/data/`), domarna (`../domen/DOMAR.md`) och Blenders utskrift
(`../avatar-auto-pipeline/scen/standard.yaml`).

- Skriv om utskriften efter en ändring: `node standarden/matt.ts` (från repots rot). Kontrollen före push prövar den.
- Testerna: `npm test` i repots rot; bara standardens: `node --test standarden/tester/*.test.ts`.

Hit kommer senare inget mer än det som är ett mått. Blenders utskrift `standard.yaml` hör hemma här när
`avatar-auto-pipeline/` löses upp.
