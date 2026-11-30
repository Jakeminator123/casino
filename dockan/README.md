# dockan

Grunddockan och allt hon gör: kroppen i kod, rörelserna lyfta ur filmen av livebordet, rörelseschemat, editorn där hon
(eller en persondocka) spelar och filmas, och verktygen för agenter. Mappen lånar och kopierar inte: måtten kommer ur
`../standarden/` och lyften ur `../live-bj/data/lyft/`. Modellerna byggs i Blender av `bygge/` och ligger i
`bygge/modeller/` (inte i Git; `bygge/README.md`). Editorn spelar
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
    dockval.ts         vilken docka, plats, sekvens och källa för given sidan visar ur adressen; ren kod
    rorelse.ts         en rörelse som den är (`ensam`) eller flera från ankare till ankare (`sekvens`), takt, uttryck
    scen.ts, rum.ts    scenen och rummet: livebordet ur Blender, stolen och ljuset
    armar.ts           underarmarnas luft över bordets kant, mätt på dockan som visas (ändrar ingenting), och kroppens mått
    kroppens-granser.ts  spärren som håller en ställning inom vad en kropp kan
  kropp/               dockans kropp i kod: doll.ts (grunddockans och persondockornas mått), persondockor.ts (skrivs av
                       ../personen/ny_dealer.py), figure-model.ts (modellen i scenen), body.ts, hand-pose.ts,
                       hand-rule.ts, handstallningar.ts (handbytets handställningar, satta för hand), lyft.ts (armens
                       räckvidd, bordet under armen och armbågens jämna väg), svans.ts (svansarna efter ett kort
                       och mönstret som väljer mellan dem), fingertopp.ts, sitter.ts
  bygge/               bygget i Blender av dockorna, livebordet och stolen, och måttfilen det läser (bygge/README.md);
                       modellerna i bygge/modeller/ går inte in i Git
  rorelser/            rörelsefilerna (lyft-*, ankare-*, samling-*): tal per ruta, skrivna bara av
                       verktyg/lyft-till-docka.ts och dolda för sökningen (.ignore); läs dem med sökväg
  verktyg/             för agenter, utan fönster (skillen granska-rorelse)
    lyft-till-docka.ts gör rörelserna ur lyften: grunddockans samling och varje persondockas
    lyft-kolla.ts      kontrollen av rörelserna, ruta för ruta, och skarvarna mellan dem
    stallning.ts       en handställning i tal: lederna, topparna och hur långt varje fingertopp är från kortet
    docka-matt.ts      mäter en dockas modell (modell.ts läser GLB-filen utan three.js)
    titta.ts           stillbilder ur valda kameror vid valda tider, eller en inspelning, i headless Chrome under det
                       delade låset
    kropp-kolla.ts     var kroppen hoppar: modellens leder mot rörelsens punkter (`--plats <n>` eller `--alla`)
    kropp-prov.ts      kroppsprovet: håller rörelserna för en annan kropp? Hela samlingen på påhittade kroppar i
                       ytterkanterna av en vuxens mått, eller en docka som finns (`--docka <namn>`), i vanliga ord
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
  `node dockan/verktyg/lyft-kolla.ts`. Filernas namn står under Rörelserna nedan; varifrån varje plats är gjord står
  i `rorelsekatalog.json` (`kallor`).
- En sekvens spelas med `?sekvens=till-skon,p4,p6,hem` eller `titta.ts --sekvens till-skon,p4,p6,hem` (namnen
  efter `lyft-grund-`; ett tredje kort till plats 4: `till-bytet-danilo,bytet-p4c3-danilo`): vägen till skon och hem sätts in där den saknas, och två halvor av en giv från olika källor
  vägras. `?sekvens=1` är kort 1 till alla sju platser. Ett kort namn (`p4`, `p4c2`) är standardgiven, Danilos;
  Frasses variant väljs med knapparna Givens källa på sidan, `?kalla=frasse` eller `titta.ts --kalla frasse`, och ett
  namn som säger sin källa (`p4-frasse`) står som det är.
- Bilder att granska: `node dockan/verktyg/titta.ts --ut <mapp> --plats 4 --kamera spel,sida` (grunddockan är
  förvald; `--docka <namn>` för en persondocka, `--giv` för en giv).
- Kroppsprovet: `node dockan/verktyg/kropp-prov.ts --docka viktor` prövar en dockas rörelser mot hennes kropp, och
  utan `--docka` görs samlingen för elva påhittade kroppar (kort och lång bål, smala och breda axlar, korta och långa
  armar, litet och stort huvud, liten och stor kropp) i `slask/dockan/kropp-prov/`, en till flera minuter per kropp.
  Hårda fel är en armbåge som hoppar och en hand som inte når; `../personen/ny_dealer.py` steg 4 stannar på dem.
- Testerna: `npm test` i repots rot kör dem med standardens och studions; bara dockans:
  `node --test dockan/tester/*.test.ts`.

## Dockan och rörelserna

Grunddockan (`grund`, `GRUND` i `kropp/doll.ts`) är den enda dockan: ett skelett, en kropp och hela
rörelsesamlingen, vid livebordet. Danilo och Frasse är källorna, de riktiga dealrarna i filmen. En persondocka är
grunddockan skalad efter en person (`kropp/persondockor.ts`, skriven av `../personen/ny_dealer.py`) och
får hela samlingen (`verktyg/lyft-till-docka.ts --docka <namn>`). Alla har samma skelett, med de bennamn
`kropp/figure-model.ts` letar efter; måtten står i `LIVE_DOLLS` och mäts på modellen med `verktyg/docka-matt.ts`.

- **Standardgiven är Danilos** (Jakob 2026-11-30: "Danilos giv [är] standard för den giv som ges idag"): grunddockans
  giv bygger på hans. Hans giv är förvalet för varje kortplats (`samling-<docka>.json`, `standard` och `forval`;
  `STANDARDGIV` i `verktyg/lyft-till-docka.ts`), utom första kortet till plats 7: hans giv dit vänder kortet genom ett
  kort som ligger på plats 6, så där är Frasses egen giv förvalet tills den är rättad (`INTE_STANDARD`). Bara valet
  byttes 2026-11-30: ingen rörelse, och radens senare kort har kvar sin källa. Till plats 1, 2 och 4 är det hans
  egen giv dit i filmen; till plats 3, 5, 6 och 7 har filmen ingen ren giv av honom till första kortet, så där är det hans
  giv till en grannplats riktad om (10–22 cm; `rorelsekatalog.json` `kallor`). Frasses giv är en variant till samma
  platser (`lyft-<docka>-p<n>-frasse`), med sitt eget handbyte: de två källornas halvor blandas aldrig i en giv.
- **Armbågen** står inte i lyftet som dockan kan ha den: den väljs i bygget för hela rörelsen på en gång
  (`armbagensVag`), så nära filmens armbåge i bilden som kroppen tillåter: underarmen över filten och rullen längs
  kanten med modellens tjocklek (`doll.ts` `forearmSkin`), armen utanför bålen, handen högst 40–50 grader från
  underarmen och armbågen där axeln når. Varje ruta följer den förra, från ankare till ankare, för vilken kropp som
  helst. Händerna, handlederna och kortet står efter armbågen som den räknades till 2026-11-30 (`armbageVinkelForr`),
  så att grundsekvenserna är tal för tal som de var utom i armbågen. Editorn ändrar inget;
  `window.editor.state().armar` och `granskaGrund()` säger vad den mäter på huden.
- **Rörelserna** är lyfta ur filmen av livebordet: `verktyg/lyft-till-docka.ts --alla` lägger lyften i
  `../live-bj/data/lyft/` på grunddockan och varje persondocka, i livebordets linsvärld, med källan sist i namnet
  (`danilo` eller `frasse`). I `rorelser/`: `lyft-grund-p<n>-<källa>.json` och `-p<n>c2-<källa>.json` är hela given
  till plats n, kort 1 och 2, delad i `-till-bytet-<källa>` (A2.3 till handbytet A2M) och `-bytet-p<n>-<källa>` (till
  kortplatsen och hem till A2.3); kort 3–7 (standardens regel) har bara den andra halvan, `-bytet-p<n>c<m>-<källa>`,
  från en källa per kort, och spelas efter den källans första halva (`samling-grund.json` `rader`, fältet `spelas`); `-vantan-<källa>-<n>` är en väntan i vilan. Vårt eget, utan källa: `-till-skon` och
  `-hem` (mellan vilan och skon) och ankarena `ankare-vila-grund.json` (A1), `ankare-skon-grund.json` (A2.3) och
  `ankare-byte-grund-<källa>.json` (A2M). `samling-grund.json` säger standardgiven, varianterna per kortplats och förvald väntan. En
  persondockas filer heter likadant med hennes namn i stället för `grund`. Det råa lyftet är sanningen om var
  händerna är; det som är vårt eget står i verktygets huvud och i rörelsens `made`. Filerna skrivs aldrig för hand.
  Kontrollen är `verktyg/lyft-kolla.ts` och testet `tester/lyft-till-docka.test.ts`.
- **Svansarna** (Jakob 2026-11-30, om handens sväng hem efter varje kort: den "ska kunna finnas, men om den ska finnas
  så ska den varieras med andra"). Från rutan där högern lämnar kortet (givens `made.times.vila`, schemats A3PnCm) har
  varje giv till kort 1 och 2 två svansar som egna filer bredvid given, som står orörd: `-hem-till-skon-p<n>[c2]-<källa>`
  är källans vridning hem till A2.3 (handen följer underarmen och vrids högst 6° per ruta mot grundens upp till 17,
  näven hålls till sista fjärdedelen, och allt utom högerarmen är givens egna rutor i handens takt), och
  `-hem-till-bytet-p<n>[c2]-<källa>` går direkt till källans handbyte A2M (högern står kvar vid kortet som källan och
  går sedan dit, i lyftets egna rutor där lyftet har vägen och högst 8° per ruta; vänstern, kortet, huvudet och blicken
  är källans första halva). I den är kortet nästa kort, och det givna står i fältet `lagt`; nästa del måste vara
  `bytet-p<m>` från samma källa. En persons docka har svansarna i grunddockans takt, ruta för ruta. Vilken som spelas säger mönstret i `kropp/svans.ts`, som samlingen bär i fältet `svansar`: direkt när nästa
  kort följer från samma källa, källans vridning före en paus, grunden bara där den väljs, aldrig slump utan frö.
  Editorn spelar en svans ensam (`?giv=`), ännu inte en giv följd av en svans i en sekvens. `lyft-kolla.ts` säger
  handens vridning per ruta. Kort 3–7 har ingen svans än. Kontraktet håller `tester/svansar.test.ts`.
- **Händerna i en giv är satta för hand** (Jakob 2026-11-30): handbytet är samma få ögonblick i varje giv, och vart och
  ett är en ställning med namn i `kropp/handstallningar.ts`: fingrarnas och tummens leder i grader, handens lutning mot
  filten och var kortet sitter i handen. Vänstern: `vidSkon`, `drar`, `skjuter`, `lamnar`, `slapper`, `hem`. Högern:
  `vantar`, `tar` (kortet mellan pekfingrets och tummens toppar), `bar` (en lös näve med kortet under fingrarna),
  `vander` (på kant mellan tummen och pekfingret), `faller` och `lagger` (plant under tummen). Rörelsen går mellan dem
  i lyftets takt (`GANGEN`), handledernas väg är lyftets, och det en källa gör annorlunda står i `KALLANS`. En
  ställning justeras genom att ändra talen, se den med `node dockan/verktyg/stallning.ts R tar` (utan namn: alla, med
  fel mot lederna och kortet) och göra om rörelserna; alla givar och alla dockor följer med.
- **Kortet i händerna** följer spårningen av kort och händer (`../live-bj/data/spar/`): plant under vänsterns fingrar
  till högern, rest bara i bytet, och sedan i högerns hand, fäst i handens kontaktpunkter (pekfingrets topp medan det
  fälls in och vänds upp, tummens dyna på kant, den bortre långsidan på filten medan det faller). Kortets vinkel kring
  handflatans normal är givens; är den större än ställningarna håller för vrids handen mot platsen. En giv tar det
  sista mötet mellan händerna före landningen; ett lyft kan ha slutet av kortet före.
- **Formatet**, per ruta: armarna `R` och `L` (axel `s`, armbåge `e`, handled `w`, `k`, 21 punkter `p` per hand),
  huvudet `h`, blicken `g`, huvudets eget mål `hv`, minen `a` och kortet `card` (mitt `c`, långsida `l`, framsidans
  normal `n`, och där en hand böjer det `b`: pilhöjden i meter tvärs kortet och längs det, mitten ut åt framsidan
  positivt, som det buktar i högerns grepp; utan `b` är kortet plant); rörelsen bär `fps`, `frameCount`, `hip`, `ankare` och i `made.times`
  händelsernas rutor.
- **Editorn** (`editor/`) spelar rörelserna som de är och filmar dem genom livebordets kamera eller en plats kamera
  (`verktyg/titta.ts`); inspelningarna ligger i `inspelningar/`.

| Ord | Betydelse |
| --- | --- |
| Ankare | En ställning som klipp börjar och slutar i (rörelseschemat `rorelsekatalog.json`). |
| A1, A2.3, A2M, A3PnCm | Vila; högern vilar och vänstern är vid skon; handbytet, kortet på kant mellan händerna; där kortet har landat, plats n, kort m. A2.1 (nyp) och A2.2 (släp) var den förra dealerns lägen vid skon. Alltid A och numret, aldrig en bokstav efter. |
| `LH`, `RH` | Dealerns anatomiska vänster och höger. |
| `BACK`, `EDGE`, `FRONT` | Observerad kortsida mot kameran; `CLOSED`/`OPEN` är bara etiketter. |
| `TAKE`, `PASS`, `TURN`, `LAND`, `RELEASE` | Ta kortet, handbyte, vända, landning, släpp: olika händelser och rutor. |
