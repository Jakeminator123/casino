# avatar-auto-pipeline

Rotens `AGENTS.md` gäller; här står bara det som är eget för mappen. Kartan och kommandona står i `README-SV.md`.

- **Skelettet är ett.** Bennamnen är de som `../blackjack-dealer/dealer3d/src/figure-model.ts` letar efter. En docka
  byter kropp, ansikte, hud och kläder, aldrig skelett eller bennamn, så att varje rörelse går på varje docka.
- **Allt som ändrar scenen eller en docka är ett skript.** En ändring gjord för hand i Blender försvinner vid nästa
  bygge. `scen/standard.yaml` skrivs av `python scen/gen_standard.py` ur måtten i koden, aldrig för hand.
- **Personerna i `input/` är framställda, inga riktiga människor.** Ett foto av en riktig person går in där bara på
  Jakobs ord.
- **Ett betalt jobb sparar sitt kvitto,** så att en omstart inte betalar två gånger: radera aldrig ett kvitto för att
  börja om.
