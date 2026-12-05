# Dockans bygge i Blender

Skripten som bygger dockorna och livebordet i Blender, och måttfilen de läser. Det som byggs läser dockans
editor (`../editor/`) och filmens efterarbete (`../../filmen/efterarbete/`). Kommandona skrivs från repots rot.

```
dockan/bygge/
  standard.yaml          måtten som Blender har dem, skrivna ur standardens kod (../../standarden/) av gen_standard.py
  gen_standard.py        skriver standard.yaml; las_standarden.ts (Node) läser måtten ur koden åt den
  bygg_docka.py          dockorna med MPFB: grunddockan, och en persondocka per fil i ../../personen/personer/
  bygg_bord.py           livebordet, korten, skon och lådan för använda kort; kortplatsernas ramar för kort 1 och 2
  qc_render.py           kontrollbilder genom de fasta kamerorna
  inspektera.py          en modell som text, som en agent kan läsa
  qc_kort_matt.py        kortens verkliga mått i scenen
  _bpy_hjalp.py  standard.py  riggverktyg.py  sokvagar.py     delad kod: Blenders hjälpare, måttens läsare, skelettet, mapparna
  modeller/              i Git (ett bygge som ändrar en modell committar den); utanför: byggets rapport docka/<modell>.json och Blenders .blend1
    docka/               standarddocka_<namn>.glb och .blend: grunddockan, persondockorna, och källornas egna dockor (referens)
    bord/                standardbord_live.glb och .blend; kort/ och texturer/ som bygget läser; LICENSER.md
    stol/                dealerstol.glb och .blend: dealerns stol i editorn (byggs inte om, se nedan)
  qc/                    kontrollbilderna (inte i Git)
```

Tillfälligt arbete ligger i `slask/dockan/bygge/` (byggrapporterna och måttens dump); skripten skapar mappen själva.

## Två regler

- **Skelettet är ett.** Bennamnen är de som `../kropp/figure-model.ts` letar efter. En docka byter kropp, ansikte, hud
  och kläder, aldrig skelett eller bennamn, så att varje rörelse går på varje docka.
- **Allt som ändrar scenen eller en docka är ett skript.** En ändring gjord för hand i Blender försvinner vid nästa
  bygge. `standard.yaml` skrivs av `gen_standard.py` ur måtten i koden, aldrig för hand.

## Bygga

Kräver Blender 5.3 (`blender` i PATH, `BLENDER_EXE` eller sin vanliga installationsmapp), tillägget MPFB 2 för dockorna
(`blender --online-mode --command extension install --sync --enable mpfb`, eller från en fil)
och Node 24 för måtten. Blender körs alltid i en egen process utan fönster (`-b`), en i taget under låset
`slask/studion/gpu-och-headless.lock` i huvudkopian: ett lås för alla arbetskopior (`git worktree`), eftersom grafikkortet
är ett hur många kopior av repot det än finns (`studion/verktyg/se-sidor.ts` `lockFor`; headless Chrome tar samma lås).
Den som håller låset ger det puls medan arbetet går (`pulseLock`), och ett lås utan puls i 20 minuter tas över. Rör
aldrig ett Blender-fönster som redan är öppet.

```text
python dockan/bygge/gen_standard.py                                                                måtten ur koden
blender -b --factory-startup --python-exit-code 1 --python dockan/bygge/bygg_bord.py               livebordet (standardbord_live.*)
blender -b --factory-startup --python-exit-code 1 --python dockan/bygge/bygg_bord.py -- --med-bricka      samma bord med vår markerbricka
blender -b --factory-startup --python-exit-code 1 --python dockan/bygge/bygg_bord.py -- --namn N       ett bord på prov (standardbord_N.*)
blender -b --python-exit-code 1 --python dockan/bygge/bygg_docka.py -- --kon <docka>               en docka (MPFB, därför utan --factory-startup)
```

- **Vilken Python:** `gen_standard.py` går med vilken Python 3 som helst (bara standardbiblioteket; Node läser måtten).
  Byggskripten körs av Blenders egen Python. `qc_kort_matt.py` steg 2 behöver Pillow, som finns i mätningens miljö
  (`../../live-bj/python/README.md`). Mappen har ingen egen miljö och ingen nyckel.
- Ändras ett mått i `../../standarden/` körs `gen_standard.py` om och det som beror på det byggs om.
- `--kon` tar `grund` eller en person i `../../personen/personer/`; utan `--kon` säger skriptet vilka dockor som
  finns. `--namn N` skriver `standarddocka_<docka>_N.*` i stället för de modeller som används; editorn visar en sådan
  med `?modell=<docka>_N`. Bordets `--namn N` skriver `standardbord_N.*`, som editorn visar med `?bord=N` och
  `titta.ts` med `--bord N`; ta bort det med `node lagret/radera.ts dockan/bygge/modeller/bord/standardbord_N` när det är prövat.
- **Skon** ser ut som den målade sko Jakob valde som standard (2026-12-03): tjock klar akryl med en ljus kant på varje
  skivas utsida och en svagare på dess insida, och en lek av vita kort med fina skarvar (`bygg_bord.py` sko). Plasten är
  tjockare inåt, så skons mått och plats är desamma. Byggs bordet om ändras skon i dockans kommande inspelningar, och
  plattorna i `../../filmen/efterarbete/plattor/` görs om (receptet överst i `lagg-pa-bord.ts`).
- Grunddockans kropp är medelvärdet av de två källornas, mätta ur filmen till `../../live-bj/data/kroppar.json` (hur
  står i `../../live-bj/README.md`). `--matt <fil> --namn N` bygger en provdocka med måtten i filen över dockans egna,
  och dockan som används står kvar.
- **Handens storlek** är en av tre (`bygg_docka.py` `HANDEN`, Jakob 2026-12-03): stor, mellan och liten, 18,9, 17,8 och
  16,6 cm på huden från handleden till långfingrets topp. Grunddockan har sin i `MATT`, en person i `docka.handen` i sin
  fil (annars grundens). Alla dockor är byggda med stor tills greppen är mätta per storlek (`../README.md`). Ändras
  storleken byggs modellen om, mäts (`../verktyg/docka-matt.ts`: en persons hand i `../kropp/persondockor.ts`;
  grunddockans är den gemensamma handen `../kropp/doll.ts` `KROPPENS_HAND` så länge hon är stor) och rörelserna görs om.
- **Källornas egna dockor** (`standarddocka_danilo`, `standarddocka_frasse`) byggdes efter var sin källas kropp innan
  grunddockan fanns. Bygget gör dem inte längre; de sparas som referens och går inte att göra om.
- **Stolen** (`modeller/stol/dealerstol.*`) gjordes av en modell från Meshy. Råfilen och skriptet som byggde stolen
  är borta sedan 2026-11-29 (Jakob: "Ta bort meshyobjekten"), så stolen går inte att göra om; den står kvar tills
  stolen tas ur dockans film (`STATUS.md`, Nästa steg).

Två saker i `modeller/` kan inte göras om med ett kommando och måste finnas på datorn innan bordet byggs
(licenserna i `modeller/bord/LICENSER.md`):

| Filer | Varifrån |
| --- | --- |
| `modeller/bord/texturer/` (filt, trä, läder) | Poly Haven, CC0. Adresserna står i `modeller/bord/texturer/kallor.json`. |
| `modeller/bord/kort/` (52 kort, baksidan, kortatlasen) | Wikimedia Commons, CC0. Adresserna står i `modeller/bord/kort/kallor.json`. |

## Dockan som den byggs

- **Koordinaterna** i Blender och i `standard.yaml` är meter, Z upp, högerhänt. Origo är golvet rakt under
  dealerkantens mitt, +X dealerns vänster (bildens höger från spelarna), +Y bakåt mot dealerns rygg (spelarna står på
  −Y) och filten ligger på Z 0,95. Från livebordets linsvärld (three.js, Y upp): `X = x`, `Y = −(z + 1,5375)`,
  `Z = y + 0,95`. Varje tal i `standard.yaml` säger sin källa i koden, och koden vinner.
- **Ett skelett för alla dockor:** MPFB 2 (CC0) med Mixamos bennamn utan prefix och `neck` med litet n; 81 ben, varav
  71 formar huden. Dockans kod (`../kropp/figure-model.ts`) kräver `Hips`, `Right-/LeftArm`, `ForeArm`, `Hand`,
  `UpLeg`, `Leg`, `Foot`, `neck` och `Head`, och bygget kräver också `headfront` (`KRAVDA_BEN` i `riggverktyg.py`).
  Utöver dem: två vridben i varje underarm (`ForeArmTwist1/2`, som tar rullningen så att huden inte nyper vid
  armbågen), tre leder per finger, 16 ansiktsben under `Head` (käken `jaw`, ögonen `eye.L/R`) och IK-kontroller som
  står avslagna.
- **Kroppen:** grunden är MPFB:s man på 1,75 m flyttad till medlet i ANSUR II (`MATT` i `bygg_docka.py`).
  Grunddockan har medelvärdet av de två källornas kroppar ur filmen, och det filmen inte visar (händerna, höften,
  benen och bålens längd) är mannens. En persondocka är grunddockan med de mått som skiljer mer än mätningens
  osäkerhet (`../../personen/personer/<person>.json`).
- **Ansiktet:** 30 former med ARKits namn (`ARKIT_KARTA` i `bygg_docka.py`; blicken styrs av ögonbenen), och ögon,
  bryn, läppar och mun som hörnfärger på dockans enda material (`ANSIKTE`). Dockan är naken: kläder blir egna mesh på
  samma skelett.
- **Licenser:** MPFB 2.0.18 med kropp och former CC0; kortens framsidor (Wikimedia Commons) och texturerna (Poly Haven)
  CC0, med adresserna i `kallor.json` och detaljerna i `modeller/bord/LICENSER.md`; stolen under Meshys villkor för den
  betalda uppgiften (det som görs på en betald plan äger han själv och får publicera).
- Blenders vila `sta_vila` använder handleds- och axellägena i A1 och den byggda dockans egen fot på golvet.
- **Känt:** Knogarna sitter för långt ut i
  handen (långfingrets knoge 107 mm från handleden, mot en människas 86–95); sargen, benen, stolen och kamerorna
  utöver `film` är antagna.

## Kontroll

Bilder genom de fasta kamerorna (`film` är livebordets kamera), och en textdump av en modell som en agent kan läsa:

```text
blender -b --factory-startup --python-exit-code 1 --python dockan/bygge/qc_render.py -- --kameror topp film --tagg bord
blender -b --factory-startup --python-exit-code 1 --python dockan/bygge/qc_render.py -- --docka dockan/bygge/modeller/docka/standarddocka_grund.blend --action sta_vila --bildruta 1 --kameror film hel --tagg docka_grund
blender -b --python-exit-code 1 --python dockan/bygge/inspektera.py -- dockan/bygge/modeller/docka/standarddocka_grund.glb
```

Bilderna hamnar i `qc/` (`--ut` väljer en annan mapp, `--bord` ett annat bord än `modeller/bord/standardbord_live.blend`).
En dockas egna mått ur modellen: `node dockan/verktyg/docka-matt.ts --fil dockan/bygge/modeller/docka/<modell>.glb`.
`qc_kort_matt.py` (kortens verkliga mått i scenen) säger sina två steg i filens huvud.
