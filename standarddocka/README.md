# standarddocka

Dockans arbetsbänk vid livebordet: editorn där grunddockan (eller en persondocka) spelar rörelserna lyfta ur filmen
av livebordet och filmas, verktygen för agenter, rörelseschemat och Jakobs domar. Mappen lånar och kopierar inte:
måtten kommer ur `../blackjack-dealer/src/standard.ts`, dockan ur `../blackjack-dealer/dealer3d/src/doll.ts` och
modellerna ur `../avatar-auto-pipeline/`. Editorn spelar rörelserna som de är och sparar inget; de görs och rättas i
`../blackjack-dealer/dealer3d/tools/lyft-till-docka.ts` (skillen `granska-rorelse`).

## Mappar

```
standarddocka/
  DOMAR.md             hur Jakob vill att det ska se ut, och vad filmen visar
  rorelsekatalog.json  rörelseschemat: ankarena, stadierna och rörelserna, med vilka som finns och vilka som saknas
                       (studions Karta)
  editor/              editorn i webbläsaren: en docka vid livebordet genom dess kamera, tidslinjen, kamerorna
                       (också från de sju platserna), uttrycken i ansiktet och inspelning av klipp
    server.ts          editorns server (bara den här datorn, port 4320); three.js ur ../blackjack-dealer/node_modules/
    inspelning.ts      inspelningarna: film av bilderna (FFmpeg), en i taget per namn
    dockval.ts         vilken docka, plats och sekvens sidan visar ur adressen; ren kod
    rorelse.ts         en rörelse som den är (`ensam`) eller flera från ankare till ankare (`sekvens`), takt, uttryck
    scen.ts, rum.ts    scenen och rummet: livebordet ur Blender, stolen och ljuset
    armar.ts, kropp.ts underarmarna över bordets kant, och spärren som håller en ställning inom vad en kropp kan
  verktyg/             för agenter, utan fönster (skillen granska-rorelse)
    titta.ts           stillbilder ur valda kameror vid valda tider, eller en inspelning, i headless Chrome under det
                       delade låset
    kropp.ts           var kroppen hoppar: modellens leder mot rörelsens punkter (`--plats <n>` eller `--alla`)
    lagg-pa-bord.ts    lägger en filmad dealer på vårt eget bord: klipper ut ur den gröna filmen, `--egen-sko` lägger
                       vår sko, `--docka` byter spårkortet mot vårt eget kort efter dockans tal
    i-dockans-takt.ts  ger en film som en filmmodell gjort ur dockans stillbilder dockans takt (`--takt`)
  klipp/               editorns inspelningar; går inte in i Git
```

Editorns tester ligger i `../blackjack-dealer/tools/editor-*.test.ts`.

## Köra

- Editorn: `node standarddocka/editor/server.ts --oppna` (Jakob: `STARTA editorn.cmd`), sidan
  `http://127.0.0.1:4320/standarddocka/editor/?docka=grund&plats=4`. Studions sida Dockan visar den.
- Rörelserna görs om ur lyftet med `node dealer3d/tools/lyft-till-docka.ts --alla` och prövas med
  `node dealer3d/tools/lyft-kolla.ts` (från `../blackjack-dealer/`). Filernas namn står i
  `../blackjack-dealer/docs/SYSTEM.md` (Dockan); varifrån varje plats är gjord står i `rorelsekatalog.json` (`kallor`).
- En sekvens spelas med `?sekvens=p4-danilo,p4c2-danilo` eller `titta.ts --sekvens p4-danilo,p4c2-danilo` (namnen
  efter `lyft-grund-`): vägen till skon och hem sätts in där den saknas, och två halvor av en giv från olika källor
  vägras. `?sekvens=1` är kort 1 till alla sju platser.
- Bilder att granska: `node standarddocka/verktyg/titta.ts --ut <mapp> --plats 4 --kamera spel,sida` (grunddockan är
  förvald; `--docka <namn>` för en persondocka, `--giv` för en giv).
