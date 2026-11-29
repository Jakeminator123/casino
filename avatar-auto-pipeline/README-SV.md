# Avatar Auto-Pipeline

Kartan och kommandona: standardscenen och dockorna i Blender, en ny dealer ur bilder (`ny_dealer.py`), och den äldre
Version 1 från foton hos Meshy (`auto_avatar.py`, ingen förlaga för nytt arbete). Reglerna står i `AGENTS.md`,
dockorna, skelettet och lederna i `new_docka.md`, och varje väg del för del i `VAGAR.md`.

## Mappar

```
avatar-auto-pipeline/
  vagar.json                 vägarna att bygga en docka, del för del (källan; ändras för hand)
  vagar.py, VAGAR.md         vagar.py kontrollerar vagar.json mot koden och skriver VAGAR.md
  scen/                      standardscenen
    standard.yaml            alla mått, skrivna ur blackjack-dealers kod av gen_standard.py (las_spelet.ts läser den)
    bygg_bord.py             livebordet, korten, skon och lådan för använda kort
    bygg_docka.py            dockorna med MPFB: grunddockan och personerna i personer/
    bygg_stol.py             stolen, skalad till måtten; meshy_stol.py beställer råfilen (betalt)
    qc_render.py             kontrollbilder genom de fasta kamerorna
  verktyg/                   bryggan mot blackjack-dealers docka, inspektion, kontrollbilder, mat_figur.py
  gemensamt/                 delad kod (riggverktyg.py: dealer3d ↔ Blender; standardmatt.py, blenderstudio.py: Version 1)
  metod/                     grundfunktioner för mesh och GLB
  ny_dealer.py               en ny dealer ur bilder, en rad
  personer/<namn>.json       en persons mått ur bilderna, bara tal (i Git)
  steg/01 … 08               Version 1, ett skript per steg; 09, 12, 13, 14 prov (nedan); 15 en persons mått ur bilderna
  STARTA avatar.cmd, Auto avatar.cmd, starta_avatar.ps1, auto_avatar.py   startar Version 1
  input/<namn>/, output/<namn>/   bilderna av en person; allt en körning skapar
  assets/, qc/               det som byggs och laddas ned, och kontrollbilderna (inte i Git)
  .env, .venv/               nycklar (kopiera från .env.example) och Python-miljön (requirements.txt)
```

Tillfälligt arbete ligger i `../slask/avatar-auto-pipeline/<uppgift>/` (byggrapporter i `bygge/`); verktygen skapar
mapparna själva.

## Standardscenen och dockorna

Kräver Blender 5.3 (`blender` i PATH, `BLENDER_EXE` eller sin vanliga installationsmapp), tillägget MPFB 2 för dockorna
och Node 24 för måtten. Allt körs från den här mappen, alltid i en egen Blender utan fönster (`-b`).

```text
.\.venv\Scripts\python.exe scen/gen_standard.py                                                     måtten ur koden
blender -b --factory-startup --python-exit-code 1 --python scen/bygg_bord.py                       livebordet (standardbord_live.*)
blender -b --factory-startup --python-exit-code 1 --python scen/bygg_bord.py -- --med-bricka       samma bord med vår markerbricka
blender -b --python-exit-code 1 --python scen/bygg_docka.py -- --kon <docka>                       en docka (MPFB, därför utan --factory-startup)
blender -b --factory-startup --python-exit-code 1 --python scen/bygg_stol.py                       stolen
```

- Ändras ett mått i blackjack-dealers kod körs `gen_standard.py` om och det som beror på det byggs om.
- `--kon` tar `grund` eller en person i `personer/`; utan `--kon` säger skriptet vilka dockor som finns. `--namn N`
  skriver `standarddocka_<docka>_N.*` i stället för de modeller som används. `--kon man` bygger grunden bara som
  jämförelse för `verktyg/mat_figur.py`.
- Grunddockans kropp är medelvärdet av de två dealrarnas, mätta ur filmen till `../live-bj/data/kroppar.json` (hur står
  i `../live-bj/README.md`). `--matt <fil> --namn N` bygger en provdocka med måtten i filen över dockans egna, och
  dockan som används står kvar.
- En docka efter en persons figur ur Version 1: `verktyg/mat_figur.py` mäter figuren och mannen på samma sätt, det
  som skiljer mer än mätningens osäkerhet skrivs av som en nyckel i `MATT` i `bygg_docka.py`, och `--kon <nyckeln>`
  bygger dockan.

Det som byggs hamnar i `assets/` och går inte in i Git. Tre saker där kan inte göras om med ett kommando och måste
finnas på datorn innan bordet och stolen byggs (licenserna i `assets/bord/LICENSER.md`):

| Filer | Varifrån |
| --- | --- |
| `assets/bord/texturer/` (filt, trä, läder) | Poly Haven, CC0. Adresserna står i `assets/bord/texturer/kallor.json`. |
| `assets/bord/kort/` (52 kort, baksidan, kortatlasen) | Wikimedia Commons, CC0. Adresserna står i `assets/bord/kort/kallor.json`. |
| `assets/meshy/stol_meshy_ra.glb` | Meshy, betald (kvittot i `assets/meshy/meshy-logg.json`). |

## Kontroll

Bilder genom de fasta kamerorna (`film` är livebordets kamera), och en textdump av en modell som en agent kan läsa:

```text
blender -b --factory-startup --python-exit-code 1 --python scen/qc_render.py -- --bord assets/bord/standardbord_live.blend --kameror topp film --ut qc --tagg bord
blender -b --factory-startup --python-exit-code 1 --python scen/qc_render.py -- --bord assets/bord/standardbord_live.blend --docka assets/docka/standarddocka_grund.blend --extra assets/stol/dealerstol.blend --action sitt_vila --bildruta 1 --kameror film hel --tagg docka_grund
blender -b --python-exit-code 1 --python verktyg/inspektera.py -- assets/docka/standarddocka_grund.glb
```

`verktyg/qc_kort_matt.py` (kortens verkliga mått i scenen; se filens huvud) och `verktyg/qc_ansikte.py` (ansiktets
uttryck) körs med vanlig Python, Pillow och numpy.

## Rörelser

Rörelseschemat står i `../standarddocka/rorelsekatalog.json`, och rörelserna själva (lyfta ur filmen) i
`../blackjack-dealer/dealer3d/data/`. Bryggan för en rörelse till en Blender-Action på dockans skelett och tillbaka:

```text
blender -b assets/docka/standarddocka_grund.blend --python-exit-code 1 --python verktyg/dealer3d_till_blender.py -- --in <rörelse.json> [--namn NAMN] [--spara fil.blend] [--naturlig-hand]
```

## En ny dealer ur bilder

Gratis och lokalt. Personens tre bilder i `input/<person>/` (`1-portratt`, `2-helfigur`, `3-halvfigur`):

```text
..\blackjack-dealer\tools\python\.venv\Scripts\python.exe -I ny_dealer.py <person> [--namn <docka>] [--utseende "<på engelska>"] [--prov <provmapp>] [--aleph] [--ankarklipp]
```

Stegen (`--steg 1-7`; `--lage` säger bara vad som finns och vad som saknas): 1 måtten ur bilderna (steg 15) till
`personer/<person>.json`; 2 dockan, grunddockan skalad efter personen; 3 dockan skriven i
`../blackjack-dealer/dealer3d/src/persondockor.ts`; 4 grunddockans hela samling på dockan och kontrollen; 5 givens
dockfilm genom livebordets kamera och rutorna ur den; 6 anropen hos Runway, färdiga men inte lagda, med kostnaden; 7
efterarbetet när klippen ligger (med `--ankarklipp`). Hela gången står i skillen `ny-dealer` och i skriptets huvud, och
mätningens fel i `steg/15-matt-ur-bilder/personmatt.py`.

## Proven (steg 09, 12, 13 och 14)

Fyra steg på prov som för över delar mellan en dealer ur Version 1 och dockan. Hur och varför står i varje skripts
huvud. Steg 09, 12 och 14 använder MediaPipe-miljön i `../blackjack-dealer/tools/python/.venv`, och det som renderar
körs under låset `../slask/blackjack-dealer/gpu-och-headless.lock`.

- **09, ett ansikte som rör sig** (gratis, `steg/09-ansikte/ansikte.py`): en färdig dealer-GLB får standarddockans 30
  ansiktsformer, ögonleder och käkleden `jaw`, med hans eget huvud kvar.
- **12, en ny yta på vår docka** (betalt, 10 Meshy-krediter; `--dry-run` är gratis): Meshy målar personens utseende på
  en kopia av dockans yta, och bilden läggs på dockan själv, så att skelettet och ansiktsformerna står orörda.

  ```text
  .venv\Scripts\python.exe -I steg/12-ny-yta/meshy_ny_yta.py assets/docka/standarddocka_grund.glb output/<namn>/12-ny-yta --vy <fram.png> --vy <bak.png> [--dry-run]
  ```

- **13, dockans huvud i personens form** (gratis).

  ```text
  blender -b --python-exit-code 1 --python steg/13-form-ur-figur/form.py -- assets/docka/standarddocka_<docka>.blend assets/docka/standarddocka_<namn>.glb assets/docka/standarddocka_<docka>_form.glb
  ```

- **14, dockans händer i personens ärm** (gratis, `steg/14-dockans-hander/dockans_hander.py`; huden först med
  `hudbilder.py`, eller betalt med `meshy_kopia.py`, 10 Meshy-krediter).

## Version 1

Nycklarna i `.env` (mall `.env.example`), 1–8 foton av samma person i `input\<namn>\`, sedan `STARTA avatar.cmd` eller
`.\starta_avatar.ps1 -Name <namn>`. `auto_avatar.py --name <namn> --dry-run` är en gratis kontroll, och `--from-step N`
och `--only-step N` börjar om vid ett steg. En körning kostar cirka 95 Meshy-krediter och OpenAI-bilder; kvittona i
stegmappen gör att en omstart inte betalar två gånger. Den riggade dealern blir
`output/<namn>/06-dealer-export/<namn>-dealer-apose.glb`.
