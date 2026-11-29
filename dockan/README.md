# dockan

Grunddockan och allt hon gör: kroppen i kod, rörelserna lyfta ur filmen av livebordet, rörelseschemat, editorn där hon
(eller en persondocka) spelar och filmas, och verktygen för agenter. Mappen lånar och kopierar inte: måtten kommer ur
`../standarden/`, modellerna ur `../avatar-auto-pipeline/assets/` och lyften ur `../live-bj/data/lyft/`. Editorn spelar
rörelserna som de är och sparar inget; de görs och rättas i `verktyg/lyft-till-docka.ts` (skillen `granska-rorelse`).
Hur Jakob vill att det ska se ut står i `../domen/DOMAR.md`.

## Mappar

```
dockan/
  rorelsekatalog.json  rörelseschemat: ankarena, stadierna och rörelserna, med vilka som finns och vilka som saknas
                       (studions Karta)
  STARTA editorn.cmd   Jakobs dubbelklick: startar editorn och öppnar den
  editor/              editorn i webbläsaren: en docka vid livebordet genom dess kamera, tidslinjen, kamerorna
                       (också från de sju platserna, ../standarden/kameror.ts), uttrycken i ansiktet och inspelningen
    server.ts          editorns server (bara den här datorn, port 4320): sidan, dess moduler, rörelserna och modellerna,
                       var och en mot en lista eller ett mönster; three.js ur paketen i repots rot
    inspelning.ts      inspelningarna: film av bilderna (FFmpeg), en i taget per namn, i inspelningar/
    dockval.ts         vilken docka, plats och sekvens sidan visar ur adressen; ren kod
    rorelse.ts         en rörelse som den är (`ensam`) eller flera från ankare till ankare (`sekvens`), takt, uttryck
    scen.ts, rum.ts    scenen och rummet: livebordet ur Blender, stolen och ljuset
    armar.ts           underarmarna över bordets kant
    kroppens-granser.ts  spärren som håller en ställning inom vad en kropp kan
  kropp/               dockans kropp i kod: doll.ts (grunddockans och persondockornas mått), persondockor.ts (skrivs av
                       ny_dealer.py), figure-model.ts (modellen i scenen), body.ts, hand-pose.ts, hand-rule.ts, lyft.ts
                       (armens räckvidd), fingertopp.ts, sitter.ts
  rorelser/            rörelsefilerna (lyft-*, ankare-*, samling-*): tal per ruta, skrivna bara av
                       verktyg/lyft-till-docka.ts och dolda för sökningen (.ignore); läs dem med sökväg
  verktyg/             för agenter, utan fönster (skillen granska-rorelse)
    lyft-till-docka.ts gör rörelserna ur lyften: grunddockans samling och varje persondockas
    lyft-kolla.ts      kontrollen av rörelserna, ruta för ruta, och skarvarna mellan dem
    docka-matt.ts      mäter en dockas modell (modell.ts läser GLB-filen utan three.js)
    titta.ts           stillbilder ur valda kameror vid valda tider, eller en inspelning, i headless Chrome under det
                       delade låset
    kropp-kolla.ts     var kroppen hoppar: modellens leder mot rörelsens punkter (`--plats <n>` eller `--alla`)
  tester/              testerna för kroppen, rörelserna och editorn; editor-adresser.test.ts håller varje adress sidan
                       laddar mot servern
  inspelningar/        editorns inspelningar; går inte in i Git
```

Filmens efterarbete (`lagg-pa-bord.ts`, `i-dockans-takt.ts`) ligger i `../filmen/efterarbete/`.

## Köra

Kommandona körs från repots rot.

- Editorn: `node dockan/editor/server.ts --oppna` (Jakob: `STARTA editorn.cmd`), sidan
  `http://127.0.0.1:4320/dockan/editor/?docka=grund&plats=4`. Studions sida Dockan visar den.
- Rörelserna görs om ur lyftet med `node dockan/verktyg/lyft-till-docka.ts --alla` och prövas med
  `node dockan/verktyg/lyft-kolla.ts`. Filernas namn står i `../blackjack-dealer/docs/SYSTEM.md` (Dockan); varifrån
  varje plats är gjord står i `rorelsekatalog.json` (`kallor`).
- En sekvens spelas med `?sekvens=p4-danilo,p4c2-danilo` eller `titta.ts --sekvens p4-danilo,p4c2-danilo` (namnen
  efter `lyft-grund-`): vägen till skon och hem sätts in där den saknas, och två halvor av en giv från olika källor
  vägras. `?sekvens=1` är kort 1 till alla sju platser.
- Bilder att granska: `node dockan/verktyg/titta.ts --ut <mapp> --plats 4 --kamera spel,sida` (grunddockan är
  förvald; `--docka <namn>` för en persondocka, `--giv` för en giv).
- Testerna: `npm test` i repots rot kör dem med standardens och studions; bara dockans:
  `node --test dockan/tester/*.test.ts`.
