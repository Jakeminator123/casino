# Avatar Auto-Pipeline

Kartan och kommandona: standardscenen och dockorna i Blender, en ny dealer ur bilder (`ny_dealer.py`), och den äldre
Version 1 från foton hos Meshy (`auto_avatar.py`, ingen förlaga för nytt arbete). Reglerna står i `AGENTS.md`.

## Mappar

```
avatar-auto-pipeline/
  scen/                      standardscenen
    standard.yaml            alla mått, skrivna ur blackjack-dealers kod av gen_standard.py (las_spelet.ts läser den)
    bygg_bord.py             livebordet, korten, skon och lådan för använda kort
    bygg_docka.py            dockorna med MPFB: grunddockan och personerna i personer/
    bygg_stol.py             stolen, skalad till måtten; meshy_stol.py beställer råfilen (betalt)
    qc_render.py             kontrollbilder genom de fasta kamerorna
  verktyg/                   en modell som text (inspektera.py) och kortens mått i scenen (qc_kort_matt.py)
  gemensamt/                 delad kod (riggverktyg.py: dockans skelett ställs; standardmatt.py, blenderstudio.py: Version 1)
  metod/                     grundfunktioner för mesh och GLB
  ny_dealer.py               en ny dealer ur bilder, en rad
  personer/<namn>.json       en persons mått ur bilderna, bara tal (i Git)
  steg/01 … 08               Version 1, ett skript per steg; 15 en persons mått ur bilderna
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
  skriver `standarddocka_<docka>_N.*` i stället för de modeller som används.
- Grunddockans kropp är medelvärdet av de två dealrarnas, mätta ur filmen till `../live-bj/data/kroppar.json` (hur står
  i `../live-bj/README.md`). `--matt <fil> --namn N` bygger en provdocka med måtten i filen över dockans egna, och
  dockan som används står kvar.

Det som byggs hamnar i `assets/` och går inte in i Git. Tre saker där kan inte göras om med ett kommando och måste
finnas på datorn innan bordet och stolen byggs (licenserna i `assets/bord/LICENSER.md`):

| Filer | Varifrån |
| --- | --- |
| `assets/bord/texturer/` (filt, trä, läder) | Poly Haven, CC0. Adresserna står i `assets/bord/texturer/kallor.json`. |
| `assets/bord/kort/` (52 kort, baksidan, kortatlasen) | Wikimedia Commons, CC0. Adresserna står i `assets/bord/kort/kallor.json`. |
| `assets/meshy/stol_meshy_ra.glb` | Meshy, betald (kvittot i `assets/meshy/meshy-logg.json`). |

## Dockan som den byggs

- **Koordinaterna** i Blender och i `scen/standard.yaml` är meter, Z upp, högerhänt. Origo är golvet rakt under
  dealerkantens mitt, +X dealerns vänster (bildens höger från spelarna), +Y bakåt mot dealerns rygg (spelarna står på
  −Y) och filten ligger på Z 0,95. Från livebordets linsvärld (three.js, Y upp): `X = x`, `Y = −(z + 1,5375)`,
  `Z = y + 0,95`. Varje tal i `standard.yaml` säger sin källa i koden, och koden vinner.
- **Ett skelett för alla dockor:** MPFB 2 (CC0) med Mixamos bennamn utan prefix och `neck` med litet n; 81 ben, varav
  71 formar huden. Dockans kod (`../dockan/kropp/figure-model.ts`) kräver `Hips`, `Right-/LeftArm`, `ForeArm`, `Hand`,
  `UpLeg`, `Leg`, `Foot`, `neck` och `Head`, och bygget kräver också `headfront` (`KRAVDA_BEN` i
  `gemensamt/riggverktyg.py`). Utöver dem: två vridben i varje underarm (`ForeArmTwist1/2`, som tar rullningen så att
  huden inte nyper vid armbågen), tre leder per finger, 16 ansiktsben under `Head` (käken `jaw`, ögonen `eye.L/R`) och
  IK-kontroller som står avslagna.
- **Kroppen:** grunden är MPFB:s man på 1,75 m flyttad till medlet i ANSUR II (`MATT` i `scen/bygg_docka.py`).
  Grunddockan har medelvärdet av de två dealrarnas kroppar ur filmen, och det filmen inte visar (händerna, höften,
  benen och bålens längd) är mannens. En persons docka är grunddockan med de mått som skiljer mer än mätningens
  osäkerhet (`personer/<person>.json`).
- **Ansiktet:** 30 former med ARKits namn (`ARKIT_KARTA` i `bygg_docka.py`; blicken styrs av ögonbenen), och ögon,
  bryn, läppar och mun som hörnfärger på dockans enda material (`ANSIKTE`). Dockan är naken: kläder blir egna mesh på
  samma skelett.
- **Licenser:** MPFB 2.0.18 med kropp och former CC0; kortens framsidor (Wikimedia Commons) och texturerna (Poly Haven)
  CC0, med adresserna i `kallor.json` och detaljerna i `assets/bord/LICENSER.md`; stolen under Meshys villkor för den
  betalda uppgiften.
- **Känt:** Blenders vila `sitt_vila` står inte på dockans plats i `standard.yaml`; knogarna sitter för långt ut i
  handen (långfingrets knoge 107 mm från handleden, mot en människas 86–95); sargen, benen, stolen och kamerorna
  utöver `film` är antagna.

## Kontroll

Bilder genom de fasta kamerorna (`film` är livebordets kamera), och en textdump av en modell som en agent kan läsa:

```text
blender -b --factory-startup --python-exit-code 1 --python scen/qc_render.py -- --bord assets/bord/standardbord_live.blend --kameror topp film --ut qc --tagg bord
blender -b --factory-startup --python-exit-code 1 --python scen/qc_render.py -- --bord assets/bord/standardbord_live.blend --docka assets/docka/standarddocka_grund.blend --extra assets/stol/dealerstol.blend --action sitt_vila --bildruta 1 --kameror film hel --tagg docka_grund
blender -b --python-exit-code 1 --python verktyg/inspektera.py -- assets/docka/standarddocka_grund.glb
```

`verktyg/qc_kort_matt.py` (kortens verkliga mått i scenen; se filens huvud) körs med vanlig Python och Pillow.

## En ny dealer ur bilder

Gratis och lokalt. Personens tre bilder i `input/<person>/` (`1-portratt`, `2-helfigur`, `3-halvfigur`):

```text
..\blackjack-dealer\tools\python\.venv\Scripts\python.exe -I ny_dealer.py <person> [--namn <docka>] [--utseende "<på engelska>"] [--prov <provmapp>] [--aleph] [--ankarklipp]
```

Stegen (`--steg 1-7`; `--lage` säger bara vad som finns och vad som saknas): 1 måtten ur bilderna (steg 15) till
`personer/<person>.json`; 2 dockan, grunddockan skalad efter personen; 3 dockan skriven i
`../dockan/kropp/persondockor.ts`; 4 grunddockans hela samling på dockan och kontrollen; 5 givens
dockfilm genom livebordets kamera och rutorna ur den; 6 anropen hos Runway, färdiga men inte lagda, med kostnaden; 7
efterarbetet när klippen ligger (med `--ankarklipp`). Hela gången står i skillen `ny-dealer` och i skriptets huvud, och
mätningens fel i `steg/15-matt-ur-bilder/personmatt.py`.

## Version 1

Nycklarna i `.env` (mall `.env.example`), 1–8 foton av samma person i `input\<namn>\`, sedan `STARTA avatar.cmd` eller
`.\starta_avatar.ps1 -Name <namn>`. `auto_avatar.py --name <namn> --dry-run` är en gratis kontroll, och `--from-step N`
och `--only-step N` börjar om vid ett steg. En körning kostar cirka 95 Meshy-krediter och OpenAI-bilder; kvittona i
stegmappen gör att en omstart inte betalar två gånger. Den riggade dealern blir
`output/<namn>/06-dealer-export/<namn>-dealer-apose.glb`.
