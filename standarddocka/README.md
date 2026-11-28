# standarddocka

Dockans arbetsbänk vid livebordet: editorn där grunddockan (eller en persondocka) spelar rörelserna lyfta ur filmen
av livebordet och filmas, verktygen för agenter, rörelseschemat och Jakobs domar. Reglerna och var måtten, dockan och
rörelserna kommer ifrån står i `AGENTS.md`.

## Mappar

```
standarddocka/
  AGENTS.md            regler
  DOMAR.md             Jakobs domar om dockan, bordet, vyn, takten och rörelserna: måttet allt prövas mot
  rorelsekatalog.json  rörelseschemat: ankarena, stadierna och rörelserna, med vilka som finns och vilka som saknas;
                       visas i studion under Karta, Schemat
  editor/              editorn i webbläsaren: en docka vid livebordet genom dess kamera, en tidslinje att
                       spela, kameror (också från de sju platserna), uttrycken i ansiktet och inspelning av klipp
    server.ts          editorns egen server (bara den här datorn, port 4320): sidan, modellerna, rörelserna och listan
                       över dem; three.js lånas ur ../blackjack-dealer/node_modules/
    inspelning.ts      serverns inspelningar: film av inspelningens bilder (FFmpeg), en i taget per namn; en som har stått
                       still en minut tas över av nästa med samma namn (testet ../blackjack-dealer/tools/editor-inspelning.test.ts)
    editor.ts          sidan: tidslinjen, kamerorna, uttrycken, Spela in
    inspelning-sidan.ts  sidans del: inspelningen som pågår avbryts när sidan går (samma test)
    dockval.ts         vilken docka sidan visar ur adressen, platsen och hela sekvensen (närmast skon först); ren kod
                       (testet ../blackjack-dealer/tools/editor-dockval.test.ts)
    scen.ts            scenen: dockan i rummet, kortet och kamerorna (livebordets och platsernas)
    rum.ts             rummet: livebordet ur Blender (avatar-auto-pipeline/assets/bord/standardbord_live.glb), stolen
                       under honom och ljuset
    rorelse.ts         rörelsen: en lyft rörelse som den är (`ensam`), flera efter varandra från ankare till ankare med
                       korten kvar (`sekvens`; testet ../blackjack-dealer/tools/editor-sekvens.test.ts), takten och
                       uttrycken i ansiktet (`UTTRYCK`, `medUttryck`)
    armar.ts, kropp.ts regeln att underarmarna går över bordets kant, och spärren som håller en ställning inom vad en
                       kropp kan
  verktyg/             för agenter, utan fönster (skillen granska-rorelse)
    titta.ts           stillbilder ur valda kameror vid valda tider, eller en inspelning; `--docka <docka>`, `--plats`,
                       `--giv`, `--sekvens`; kör editorn i ett headless Chrome under det delade låset
    kropp.ts           modellens leder mot rörelsens punkter, 60 gånger per sekund genom titta.ts: var kroppen hoppar
                       (`--plats <n>` eller `--alla`)
    lagg-pa-bord.ts    lägger en dealer filmad i utseendet nyckel på vårt eget bord: dealern och stolen klipps ut ur
                       den gröna filmen, `--egen-sko` lägger vår sko, och `--docka` tar bort spårkortet och ritar vårt
                       eget kort där filmens kort ligger, efter dockans tal
    i-dockans-takt.ts  ger en film som en filmmodell gjort ur dockans stillbilder dockans takt: parar varje stillbild
                       med filmrutan som liknar den mest och läser filmen rakt mellan dem, med val för rörelseoskärpa;
                       ankarna (`--takt`) läser också lagg-pa-bord.ts
  klipp/               editorns inspelningar; går inte in i Git
```

## Köra

- Editorn: `node standarddocka/editor/server.ts --oppna` (Jakob: `STARTA editorn.cmd`), sidan
  `http://127.0.0.1:4320/standarddocka/editor/?docka=grund&plats=4`. Studions sida Dockan visar den.
- Rörelserna görs om ur lyftet: `node dealer3d/tools/lyft-till-docka.ts --alla` och prövas med
  `node dealer3d/tools/lyft-kolla.ts` (från `../blackjack-dealer/`). Grunddockan har kort 1 och kort 2 till dagens
  plats 1–7 från var källa (`lyft-grund-p<n>-<källa>` och `-p<n>c2-<källa>`; `samling-grund.json` säger förvalet), som
  skon till bytet (`-till-bytet-<källa>`) och bytet till platsen (`-bytet-p<n>-<källa>`) efter varandra; varifrån varje
  plats är gjord står i `rorelsekatalog.json` (GIV-KORT-1 och GIV-KORT-2, `kallor`). En persondocka ärver samlingen.
- En sekvens spelas med `?sekvens=p4-danilo,p4c2-danilo` eller `titta.ts --sekvens p4-danilo,p4c2-danilo` (namnen
  efter `lyft-grund-`): vägen till skon och hem sätts in där den saknas, och två halvor av en giv från olika källor
  vägras. `?sekvens=1` är hela sekvensen, kort 1 till alla sju platser.
- Bilder att granska: `node standarddocka/verktyg/titta.ts --ut <mapp> --plats 4 --kamera spel,sida` (grunddockan är
  förvald; `--docka <namn>` för en persondocka).
