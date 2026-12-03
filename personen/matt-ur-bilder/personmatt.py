"""Grunddockans mått för måtten ur bilderna utan Blender: MATT ur dockan/bygge/bygg_docka.py (raderna från `MATT = {` till `PASS_TGT`,
som bara är tal, ordböcker och grunddockans medel ur live-bj/data/kroppar.json). bygg_docka.py går bara att köra i
Blender, så det läses här som text, som live-bj/verktyg/lyft.py läser det. Och när ett sparat svar ur SAM 3D Body duger
(sam_svaret, SAM_VERSION). Bara standardbiblioteket.
"""
import json
from pathlib import Path

ROT = Path(__file__).resolve().parents[1]          # personen
CASINO = ROT.parent
BYGGET = CASINO / 'dockan' / 'bygge' / 'bygg_docka.py'
GRUND = 'grund'   # en persons docka är grunddockan skalad efter personen (Jakob 2026-11-28), och spelar hennes rörelser
# Måtten en person får ta ur sina bilder i stället för grundens (bygg_docka.py PASS_TGT har dem): axellederna, armarna,
# bålen och huvudet. Midjan, höften och benen syns inte vid bordet och är grundens. Handen mäts inte ur bilderna: SAM:s
# hand är för kort för att vara samma mått som dockans (handleden till långfingrets topp 0,14 m, med fingrarnas leder 0,16,
# där en man har 0,19), och ingen docka har ännu mätts på båda sätten; SAM:s och MediaPipes hand står i personfilen som
# data. Handens storlek är en av tre (bygg_docka.py HANDEN): en kvinnas liten, annars grundens (ny_dealer.py steg 1
# skriver docka.handen ur utseendet i ord).
PASSAS = ('sw', 'ua', 'fa', 'ht', 'huvud_h', 'huvud_b')
# Mätningen mot ett facit (2026-11-27): en framställd persons bilder mätta med matt_ur_bilder.py mot samma person mätt på en
# 3D-figur av henne bredvid mannen. Felet per mått är en undre gräns för osäkerheten: ett mått som skiljer
# sig från grundens mindre än så tas inte ur bilderna. SAM gav två personers axlar nästan lika (0,373 och 0,368 m) fast
# den andra var den större: axelbredden är SAM:s minst säkra mått.
KALIBRERING = {'fel': {'sw': 0.022, 'ua': 0.008, 'fa': 0.006, 'ht': 0.024, 'huvud_h': 0.005, 'huvud_b': 0.005}}
# Mannens huvud som det mättes på hans egen modell (hjässan till hakan, huden på Head, 2 x headRadius i
# dockan/verktyg/docka-matt.ts; modellen byggs inte längre): en grund med huvud_b None har mannens bredd i samma förhållande
# som höjden.
MANNENS_HUVUD_H = 0.2262


def las_matt() -> dict:
    text = BYGGET.read_text(encoding='utf-8')
    block = text[text.index('\nMATT = {') + 1:text.index('\nPASS_TGT = {')]
    # (bara tal: ordböcker, en comprehension över MATT och grunddockans medel, som läser live-bj/data/kroppar.json från
    # repots rot, CASINO; ett och samma rum för blockets namn och dess funktioner)
    rum: dict = {'CASINO': CASINO, 'json': json}
    exec(compile(block, 'bygg_docka.py (MATT)', 'exec'), rum)
    return rum['MATT']


def grundens_matt(grund: str) -> dict:
    """Grundens mått i meter, de som går att jämföra med en persons: det som står i dess passa, och för det som står None
    det bygget ger (huvudets bredd ur höjden som mannens)."""
    M = las_matt()
    if grund not in M:
        raise SystemExit(f'{grund} finns inte i dockan/bygge/bygg_docka.py MATT')
    p = dict(M[grund].get('passa', {}))
    man = M['man']['passa']
    for k, v in man.items():
        p.setdefault(k, v)
    if p.get('huvud_b') is None:
        p['huvud_b'] = man['huvud_b'] * p.get('huvud_h', MANNENS_HUVUD_H) / MANNENS_HUVUD_H
    p.setdefault('huvud_h', MANNENS_HUVUD_H)
    p.setdefault('sw', 0.3753)   # mannens axelleder som de mättes på hans modell (MPFB:s egna)
    return {k: v for k, v in p.items() if isinstance(v, (int, float))}


# Namnen en persons docka aldrig får: mannen och grunddockan, och de riktiga dealrarna i filmen, källorna (Danilo och Frasse,
# standarden/table-live.ts LIVE.dealer.styles), också när de inte längre är dockor; och varje annan nyckel i MATT.
RESERVERADE = ('man', GRUND, 'danilo', 'frasse')
# Formen ett dockans namn ska ha: små bokstäver och siffror, först en bokstav (filnamnen standarddocka_<namn>.glb,
# lyft-<namn>-*.json och samling-<namn>.json bygger på det).
NAMNFORM = r'[a-z][a-z0-9]*'


def dockans_namn(fil: Path) -> str | None:
    """Dockans namn i en persons fil (docka.namn), eller None när hon ännu inte har någon docka. En fil som inte går att läsa,
    eller vars docka eller namn har fel form, stoppar (SystemExit) och säger varför: den tolkas aldrig som en person utan
    docka, eftersom hennes dockas namn då kunde ges en annan person och två dockor få samma namn."""
    try:
        p = json.loads(fil.read_text(encoding='utf-8'))
    except (OSError, ValueError) as fel:
        varfor = f'{type(fel).__name__}: {fel}'
    else:
        d = p.get('docka') if isinstance(p, dict) else None
        if not isinstance(p, dict):
            varfor = 'filen är inget JSON-objekt'
        elif d is None or (isinstance(d, dict) and d.get('namn') is None):
            return None
        elif not isinstance(d, dict):
            varfor = 'docka är inget objekt'
        elif not isinstance(d['namn'], str):
            varfor = 'docka.namn är ingen text'
        else:
            return d['namn']
    raise SystemExit(f'personen/personer/{fil.name} går inte att läsa ({varfor}), och dockans namn prövas mot varje persons fil: '
                     'rätta den (personen/matt-ur-bilder/matt_ur_bilder.py skriver den) eller ta bort den, och kör igen')


def namnet_upptaget(namn: str, person: str, andra: dict | None = None) -> str | None:
    """Varför dockans namn `namn` inte går att ge personen `person` (mappen i personen/bilder/), i vanliga ord; None när det är ledigt
    eller redan hennes eget. Prövas innan något skrivs (ny_dealer.py före steg 1, matt_ur_bilder.py före personfilen): mot
    RESERVERADE, MATT i dockan/bygge/bygg_docka.py, varje annan persons fil i personen/personer/ och `andra` (dockans namn -> personen, som
    dockan/kropp/persondockor.ts har dem), utan hänsyn till stora och små bokstäver (Grund är grunddockans
    namn). En annan persons fil som inte går att läsa stoppar (dockans_namn)."""
    n = namn.lower()
    vems = {GRUND: 'grunddockans namn', 'man': 'mannens namn', 'danilo': 'namnet på en av de riktiga dealrarna i filmen', 'frasse': 'namnet på en av de riktiga dealrarna i filmen'}
    if n in RESERVERADE or n in {k.lower() for k in las_matt()}:
        return f'dockan kan inte heta {namn}: det är {vems.get(n, "namnet på en docka i dockan/bygge/bygg_docka.py")}'
    for f in sorted((ROT / 'personer').glob('*.json')):
        if f.stem == person:
            continue
        hennes = dockans_namn(f)
        if hennes is not None and hennes.lower() == n:
            return f'dockan {namn} hör redan till {f.stem} (personen/personer/{f.name})'
    annan = {str(k).lower(): v for k, v in (andra or {}).items()}.get(n)
    if annan and annan != person:
        return f'dockan {namn} finns redan och hör till {annan} (dockan/kropp/persondockor.ts)'
    return None


# SAM-läsningens version (matt_ur_bilder.py och sam_bild.py): ett sparat svar ur SAM 3D Body gäller bilden det är läst ur
# och den här versionen. Höj talet när rutan kring personen, sam_bild.py eller det svaret läses som ändras: då läses varje
# bild om nästa gång måtten mäts.
SAM_VERSION = 1


def sam_svaret(arb, sort: str, sha256: str, version: int = SAM_VERSION) -> dict | None:
    """Det sparade SAM-svaret för personens bild av sorten (helfigur, halvfigur) i mätningens arbete arb (<sort>.json, som
    sam_bild.py skriver det, med ytan <sort>.yta.npy bredvid), om det duger: läst ur en bild med just det innehållet (bildens
    sha256, kalla_sha256 i svaret) och med just den versionen av läsningen (version). Annars None, och bilden läses om: ett
    nytt foto under samma namn ger aldrig det förra fotots mått. Ett svar från före stämpeln, ett som inte går att läsa och
    ett utan sin yta duger inte."""
    try:
        svar = json.loads((Path(arb) / f'{sort}.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    duger = (isinstance(svar, dict) and svar.get('kalla_sha256') == sha256 and svar.get('version') == version
             and (Path(arb) / f'{sort}.yta.npy').is_file())
    return svar if duger else None
