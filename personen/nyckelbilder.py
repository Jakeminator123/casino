"""En film ur bara ankarbilderna, med andra filmmodeller än Kling 4 (Jakob 2026-11-30: "se om alternativa sätt finns till
att skapa dealervideos ... en ankarbild där, när hon kommit till A2.3 men sedan när hon lyfter och vänder om kortet och
sista ... när hon lagt ut kortet"). Gratis och här på datorn: anropen skrivs färdiga med sin kostnad och läggs av den som
får betala (filmen/runway-api.ts place, på Jakobs ja).

    python personen/nyckelbilder.py <person> [--prov <provmapp>] [--omgang <namn>] [--till A3|A2M|A2.3]
                                    [--modell kling_4,gemini_omni_flash_1.2,klingO3_standard,veo3.1_fast] [--upplosning 720p|1080p]

Läser en omgång som personen/ny_dealer.py har gjort med --ankarklipp --fran-vilan (steg 5-6: dockans film, ankarrutorna
och ankarbildernas anrop), till exempel

    python personen/ny_dealer.py camila-herrera --ankarklipp --fran-vilan --plats 2 --rygg rod --prov <provmapp> --steg 5-6

(korten är ett lager i dockans tagning, så ankarbilderna har inga liggande kort utom det som just har landat; steg 6
skriver också klippen, som den här vägen inte använder) och tar ankarna från vilan (A1) fram till --till (förval A3:
kortet ligger på sin plats och handen lämnar det): A1, A2.3 (redo vid skon), A2M (handbytet, där kortet lyfts och vänds)
och A3PnC1. Ankarbilderna är omgångens (anrop/kostnad.json ankarbilder: också de som togs ur personens bibliotek eller
en tidigare omgång), skalade till 1728 x 972 (kbild, k-<namn>.png), och ska vara lagda, hämtade och sedda innan en film
beställs.

Ingen referensfilm: rörelsen och takten är filmmodellens, och dockan ger bara ställningarna i ankarna. Det är skillnaden mot
metoden (filmen/METODEN.md), där dockans film styr rörelsen. Varje --modell ger ett eget försök:

  kling_4                  en film genom alla ankarbilderna: första bild, de mellanliggande som mellanbilder och sista bild
                           (den enda modellen hos Runway som tar mellanbilder), lika lång som dockans väg genom dem i hela
                           sekunder, minst 3 s
  gemini_omni_flash_1.2    ett klipp per steg mellan två ankarbilder, första och sista bild, 3 s
  klingO3_standard         som ovan (720p; klingO3_pro i 1080p), 3 s, utan ljud
  veo3.1_fast              som ovan, 4 s (modellens kortaste), utan ljud; texten högst 1000 tecken

Ett steg i dockan är 0,5-1,5 s, och klippen är minst 3-4 s: texten säger att rörelsen görs i en lugn, jämn takt och att
dealern sedan står still som sista bilden visar. Klippen sätts ihop i ankarna, där de börjar och slutar i samma bild.

Anropen hamnar i omgångens anrop/nyckelbilder/ (<modell>-klipp-<nr>.json eller <modell>-film.json), med kostnad.json
bredvid; filmerna där anropens "ut" säger, i omgångens ut/nyckelbilder/. Priset är pristabellens (filmen/fullmakt.json
prices, listpriset), räknat som filmen/fullmakt.ts priceOf: ett anrop som säger mindre än tabellen skrivs inte.
Kommandot ändrar inget annat i omgången: ny_dealer.py steg 6 tar bara bort filerna direkt i anrop/, inte den här mappen.
"""
import argparse, json, math, os, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skydd import anropets_kannetecken, i_mappen, namnet   # noqa: E402  (namnen och platserna, som i personen/ny_dealer.py)

CASINO = Path(__file__).resolve().parent.parent
PRISFIL = CASINO / 'filmen' / 'fullmakt.json'
rel = lambda p: os.path.relpath(p, CASINO).replace('\\', '/')   # från repots rot: så räknar anropens "$file:"

# Modellerna, ur Runways api.md och guides/pricing.md (lästa 2026-11-30) och projektets modellista (Runway Dev list_models,
# samma dag). film: en enda film genom alla ankarbilderna; annars ett klipp per steg med första och sista bild. ratio per
# upplösning, kortaste och längsta klipp, och fält som alltid skickas (ljudet av: det kostar och hör inte till filmen).
MODELLER = {
    'kling_4': {'film': True, 'ratio': {'720p': 'auto_720p', '1080p': 'auto_1080p'}, 'minst': 3, 'hogst': 30, 'text_hogst': 26000, 'mellan_hogst': 8},
    'gemini_omni_flash_1.2': {'ratio': {'720p': '1280:720', '1080p': '1920:1080'}, 'minst': 3, 'hogst': 15, 'text_hogst': 4000},
    'klingO3_standard': {'ratio': {'720p': '1280:720'}, 'minst': 3, 'hogst': 15, 'text_hogst': 2500, 'falt': {'audio': False}},
    'klingO3_pro': {'ratio': {'1080p': '1920:1080'}, 'minst': 3, 'hogst': 15, 'text_hogst': 2500, 'falt': {'audio': False}},
    'veo3.1_fast': {'ratio': {'720p': '1280:720', '1080p': '1920:1080'}, 'langder': (4, 6, 8), 'text_hogst': 1000, 'kort': True, 'falt': {'audio': False}},
}
FORVAL = 'kling_4,gemini_omni_flash_1.2,klingO3_standard,veo3.1_fast'
ORDNING = ('A1', 'A2.3', 'A2M', 'A3')   # ankarna från vilan till kortet på platsen, i den ordning de kommer

# Orden om personen efter vem bilderna visar: samma regel som personen/ny_dealer.py (_ORD, vem, om_personen).
_ORD = {'kvinna': {'man': 'woman', 'he': 'she', 'him': 'her', 'his': 'her', 'himself': 'herself'},
        'okand': {'man': 'person', 'he': 'the dealer', 'him': 'the dealer', 'his': "the dealer's", 'himself': 'the dealer'}}


def om_personen(text, utseende):
    m_ = re.search(r'\b(woman|man)\b', utseende or '', re.I)
    ord_ = _ORD.get('okand' if not m_ else 'kvinna' if m_.group(1).lower() == 'woman' else 'man')
    if not ord_:
        return text
    return re.sub(r'\b(man|he|him|his|himself)\b',
                  lambda m: (lambda w: w[0].upper() + w[1:] if m.group(0)[0].isupper() else w)(ord_[m.group(0).lower()]), text, flags=re.I)


def pris(kropp):
    """Vad anropet kostar som mest ur pristabellen, som filmen/fullmakt.ts priceOf räknar ett anrop utan film: per sekund
    film, avrundat uppåt, aldrig under radens minsta pris. Raden väljs på modellen och, där raden säger den, ratio."""
    rad = next((p for p in json.loads(PRISFIL.read_text(encoding='utf-8'))['prices'] if p['model'] == kropp['model']
                and p.get('ratio') in (None, kropp.get('ratio')) and p.get('quality') in (None, kropp.get('quality'))), None)
    if rad is None or 'perSecond' not in rad:
        sys.exit(f'pristabellen ({rel(PRISFIL)}, prices) har inget pris per sekund för {kropp["model"]} {kropp.get("ratio") or ""}: skriv in det där med sin källa')
    return max(rad.get('minimum', 0), math.ceil(rad['perSecond'] * kropp['duration'] - 1e-9))


def langd(m, sekunder):
    """Klippets längd i hela sekunder för modellen: dockans tid uppåt, inom modellens gränser (Veo tar bara 4, 6 eller 8)."""
    if 'langder' in m:
        return next((x for x in m['langder'] if x >= sekunder - 1e-9), m['langder'][-1])
    return min(m['hogst'], max(m['minst'], math.ceil(sekunder - 1e-9)))


def main():
    ap = argparse.ArgumentParser(description='En film ur bara ankarbilderna, med andra filmmodeller (se skriptets huvud).')
    ap.add_argument('person', help='personen, som i personen/ny_dealer.py (personen/personer/<person>.json)')
    ap.add_argument('--prov', default=None, help='provmappen ny_dealer.py --prov skrev omgången i (domen/prov/<prov>/original); utan den personens körning (personen/korningar/<person>/dockfilm)')
    ap.add_argument('--omgang', default=None, help='omgången i provet (ny_dealer.py --omgang), förval den första')
    ap.add_argument('--till', choices=['A2.3', 'A2M', 'A3'], default='A3', help='sista ankaret (förval A3: kortet ligger på sin plats)')
    ap.add_argument('--modell', default=FORVAL, help=f'modellerna, med komma emellan (förval {FORVAL})')
    ap.add_argument('--upplosning', choices=['720p', '1080p'], default='720p')
    a = ap.parse_args()
    # (namnen heter som repots andra register, som i ny_dealer.py: ett namn blir aldrig en väg ut ur sin mapp)
    namnet('personen (mappen i personen/bilder/)', a.person)
    namnet('--prov', a.prov)
    namnet('--omgang', a.omgang)

    pfil = CASINO / 'personen' / 'personer' / f'{a.person}.json'
    if not pfil.exists():
        sys.exit(f'{rel(pfil)} finns inte: personen görs med personen/ny_dealer.py')
    person = json.loads(pfil.read_text(encoding='utf-8'))
    utseende, namn = person.get('utseende'), person['docka']['namn']
    # (som ny_dealer.py BAS och UT: provets original, eller personens körning; en omgång i en undermapp), på verklig plats i
    # sin egen mapp (skydd.py i_mappen): en länk ut ur domen/prov/ eller personen/korningar/ stannar innan något skrivs
    UT = (i_mappen(CASINO / 'domen' / 'prov', a.prov, 'original', *filter(None, [a.omgang])) if a.prov else
          i_mappen(CASINO / 'personen' / 'korningar', a.person, 'dockfilm', *filter(None, [a.omgang])))
    rutorfil, kostfil = UT / 'dockans-rutor.json', UT / 'anrop' / 'kostnad.json'
    for f in (rutorfil, kostfil):
        if not f.exists():
            sys.exit(f'{rel(f)} finns inte: kör först python personen/ny_dealer.py {a.person} --ankarklipp --fran-vilan'
                     f'{" --prov " + a.prov if a.prov else ""}{" --omgang " + a.omgang if a.omgang else ""} --steg 5-6')
    R, K = json.loads(rutorfil.read_text(encoding='utf-8')), json.loads(kostfil.read_text(encoding='utf-8'))
    if R.get('lage') != 'ankarklipp' or not R.get('sekvens'):
        sys.exit(f'{rel(rutorfil)}: omgången är inte gjord med --ankarklipp --fran-vilan')
    if len(R['sekvens'].get('givar', [])) > 1:
        sys.exit(f'{rel(rutorfil)}: omgången har flera givar; ankarbilderna här är en givs')
    modeller = [x for x in a.modell.split(',') if x]
    for x in modeller:
        if x not in MODELLER:
            sys.exit(f'--modell: {x} känns inte här (modellerna: {", ".join(MODELLER)})')
        if a.upplosning not in MODELLER[x]['ratio']:
            sys.exit(f'--modell {x} görs bara i {", ".join(MODELLER[x]["ratio"])} (klingO3_standard i 720p, klingO3_pro i 1080p)')

    # Ankarna från vilan till --till, med omgångens bild av var och en (skalad för filmmodellerna, k-<namn>.png).
    av = {('A3' if b['ankare'].startswith('A3') else b['ankare']): b for b in R['bilder']}
    ank = [av[x] for x in ORDNING[:ORDNING.index(a.till) + 1]]
    bilder = K.get('ankarbilder', {})
    def kbild(b):
        x = bilder[b['ankare']]
        if x.get('kbild'):   # (en bild ur personens bibliotek är skalad i omgången, under bildens id: ny_dealer.py k_ur_biblioteket)
            return CASINO / x['kbild']
        f = CASINO / x['bild']
        return f.with_name(f'k-{f.name}')
    saknas = [b['ankare'] for b in ank if b['ankare'] not in bilder]
    if saknas:
        sys.exit(f'{rel(kostfil)}: ingen ankarbild för {", ".join(saknas)}')
    inte_gjorda = [rel(kbild(b)) for b in ank if not kbild(b).exists()]

    # Stegen mellan ankarna, med dockans texter (dockans-rutor.json steg: gor, och vilans huvud och kortet).
    steg = []
    for b0, b1 in zip(ank, ank[1:]):
        s = next((x for x in R['steg'] if x['fran'] == b0['ankare'] and x['till'] == b1['ankare']), None)
        if s is None:
            sys.exit(f'{rel(rutorfil)}: inget steg från {b0["ankare"]} till {b1["ankare"]}')
        steg.append({**s, 'sekunder': (b1['ruta'] - b0['ruta']) / R['fps']})
    plats = re.search(r'A3P(\d)C', ank[-1]['ankare']).group(1) if ank[-1]['ankare'].startswith('A3') else None
    rod = R.get('rygg') == 'rod'
    ryggen = ('its back is plain deep red with a white border all around, like the back of a real playing card but with no pattern' if rod else
              'its back is solid yellow with a thin cyan border and a small magenta mark')
    framsidan = 'its face is plain white with a thin cyan border and a small magenta mark in one corner'
    ett_kort = 'It is the only card outside the shoe: no other card, sheet or object ever appears on the table.'
    # Kortet i ord för varje steg, bara det som syns där (ny_dealer.py kortets_utseende: en beskriven framsida som aldrig
    # syns blev ett stort vitt kort på filten): vägen ur vilan drar inget kort; till handbytet syns ryggen; mot platsen vänds det.
    kortet = {'skon-till-bytet': f'The card is the front card of the shoe: {ryggen}. It keeps its size all the way; it is never lifted high in the air. {ett_kort}',
              'bytet-till-platsen': (f'The card keeps its size all the way; it is never lifted high in the air. I{ryggen[1:]}, and {framsidan}. It ends lying face up '
                                     f'at its place, exactly as the last frame shows it. {ett_kort}')}
    huvud = 'His head stays bowed toward the table as in the frames and his eyes follow the card; he does not look up at the camera.'
    takt = ('He moves like a practised dealer, with soft, relaxed arms and hands, at an even, unhurried pace, and then holds still exactly as the last '
            'frame shows him until the end.')
    slut = ('The clear card shoe stays where it is with its deck in it. The background and the table are plain, even green with no print. '
            'He has exactly two hands, natural hands with five fingers. No text, no music, no speech.')

    utan_ref = lambda t: t.replace(' as the reference video does', '')   # (vilans steg i ny_dealer.py är skrivna för klippen med dockans film)

    def klipptext(s, kort):
        if kort:   # (Veo: högst 1000 tecken, så bara rörelsen, kortet och det nödvändigaste)
            return (f'Locked camera, one continuous shot of the man in the first frame; he ends exactly as the last frame shows him. {s["gor"]} '
                    f'{s.get("kortet") or kortet.get(s["namn"], "")} Even, unhurried pace. Plain green background and table. Two natural hands.')
        return (f'Locked camera, one continuous shot. The man in the first frame makes one movement and ends exactly as the last frame shows him. '
                f'{s["gor"]} {utan_ref(s.get("huvud") or huvud)} {s.get("kortet") or kortet.get(s["namn"], "")} {takt} {slut}')

    vad0 = (f'Ur bara ankarbilderna (personen/nyckelbilder.py): {namn.capitalize()} (personen/personer/{a.person}.json) från vilan '
            f'{"till kortet på plats " + plats if plats else "till " + a.till}, {", ".join(b["ankare"] for b in ank)}, utan dockans film som referensfilm: '
            f'rörelsen och takten är filmmodellens. Omgången {rel(UT)}.')
    D, U = i_mappen(UT, 'anrop', 'nyckelbilder'), UT / 'ut' / 'nyckelbilder'   # (anropen skrivs i D, och de förra tas bort där)
    omg = f'{a.omgang}-' if a.omgang else ''
    anrop = {}
    for x in modeller:
        m = MODELLER[x]
        ratio = m['ratio'][a.upplosning]
        kort_namn = x.replace('_', '').replace('.', '')
        if m.get('film'):
            mellan = ank[1:-1]
            if len(mellan) > m['mellan_hogst']:
                sys.exit(f'{x}: högst {m["mellan_hogst"]} mellanbilder')
            sek = langd(m, (ank[-1]['ruta'] - ank[0]['ruta']) / R['fps'])
            text = ('Locked camera, one continuous shot. The man in the first frame makes one continuous movement and ends exactly as the last frame shows him. '
                    f'The middle frames show him on the way, in order: he passes through each of them in turn, without stopping there. In order: '
                    + ' '.join(s['gor'] for s in steg)
                    + f' He looks up at the start, as the first frame shows him; then his head is bowed toward the table and his eyes follow the card. '
                    + (kortet['bytet-till-platsen'] if 'bytet-till-platsen' in [s['namn'] for s in steg] else '') + f' {takt} {slut}')
            body = {'model': x, 'promptImage': [{'uri': f'$file:{rel(kbild(ank[0]))}', 'position': 'first'},
                                                *({'uri': f'$file:{rel(kbild(b))}', 'position': 'middle'} for b in mellan),
                                                {'uri': f'$file:{rel(kbild(ank[-1]))}', 'position': 'last'}],
                    'promptText': text, 'duration': sek, 'ratio': ratio}
            anrop[f'{x}-film'] = {'name': f'{namn}-nyckel-{omg}{kort_namn}-film', 'endpoint': '/v1/image_to_video', 'ut': rel(U / f'{x}-film.mp4'), 'body': body,
                                  'what': (f'{vad0} {x}, {a.upplosning}, {sek} s: {ank[0]["ankare"]} som första bild, {", ".join(b["ankare"] for b in mellan)} som mellanbilder i ordning '
                                           f'och {ank[-1]["ankare"]} som sista bild; dockans väg genom dem är {(ank[-1]["ruta"] - ank[0]["ruta"]) / R["fps"]:.2f} s.')}
            continue
        for s in steg:
            sek = langd(m, s['sekunder'])
            fran, till = av['A3' if s['fran'].startswith('A3') else s['fran']], av['A3' if s['till'].startswith('A3') else s['till']]
            body = {'model': x, 'promptImage': [{'uri': f'$file:{rel(kbild(fran))}', 'position': 'first'}, {'uri': f'$file:{rel(kbild(till))}', 'position': 'last'}],
                    'promptText': klipptext(s, m.get('kort')), 'duration': sek, 'ratio': ratio, **m.get('falt', {})}
            anrop[f'{x}-klipp-{s["nr"]}'] = {'name': f'{namn}-nyckel-{omg}{kort_namn}-klipp-{s["nr"]}', 'endpoint': '/v1/image_to_video',
                                            'ut': rel(U / f'{x}-klipp-{s["nr"]}.mp4'), 'body': body,
                                            'what': (f'{vad0} {x}, {a.upplosning}, {sek} s, klipp {s["nr"]} ({s["namn"]}): {s["fran"]} som första och {s["till"]} som sista bild; '
                                                     f'steget är {s["sekunder"]:.2f} s i dockan.')}
    D.mkdir(parents=True, exist_ok=True)
    for f in D.glob('*.json'):
        f.unlink()
    for nyckel, k in anrop.items():
        k['body']['promptText'] = om_personen(k['body']['promptText'], utseende)
        hogst = MODELLER[k['body']['model']]['text_hogst']
        if len(k['body']['promptText']) > hogst:
            sys.exit(f'{nyckel}: texten är {len(k["body"]["promptText"])} tecken, och {k["body"]["model"]} tar högst {hogst}')
        k['expectCredits'] = pris(k['body'])
        # (anropets kännetecken sist i namnet och i utfilen, som i personen/ny_dealer.py: samma film i 720p och 1080p, eller
        # till ett annat ankare, får annars samma namn i liggaren och samma fil. Bilderna görs av ankarbildernas anrop och
        # räknas med sin sökväg, så att namnet inte byts när de har hämtats)
        kt = anropets_kannetecken(k['body'], CASINO, lambda sokvag: True)
        k['name'] = f'{k["name"]}-{kt}'; k['ut'] = re.sub(r'\.mp4$', f'-{kt}.mp4', k['ut'])
        (D / f'{nyckel}.json').write_text(json.dumps(k, ensure_ascii=False, indent=2), encoding='utf-8')
    per_modell = {x: sum(k['expectCredits'] for k in anrop.values() if k['body']['model'] == x) for x in modeller}
    (D / 'kostnad.json').write_text(json.dumps({
        'om': ('Runways krediter (0,01 dollar styck), listpriset ur pristabellen i filmen/fullmakt.json: Runway kan dra mindre, aldrig mer. '
               'Ankarbilderna är omgångens (anrop/kostnad.json) och räknas inte här: de läggs först, och var och en ses innan en film beställs. '
               'Ett försök per modell; varje anrop för sig.'),
        'ankarbilder': {b['ankare']: {'bild': rel(kbild(b)), 'finns': kbild(b).exists()} for b in ank},
        'per_modell': per_modell, 'allt': sum(per_modell.values()),
        'anrop': [{'fil': rel(D / f'{n_}.json'), 'namn': k['name'], 'modell': k['body']['model'], 'krediter': k['expectCredits'], 'ut': k['ut']} for n_, k in anrop.items()],
        'lagg': 'node filmen/runway-api.ts place <anrop.json> från repots rot, inom fullmakten själv och annars på Jakobs ja i chatten (rotens regel 1); hämtas med collect <namn> <ut>.'},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'anropen i {rel(D)}: ' + ', '.join(f'{x} {c}' for x, c in per_modell.items()) + f'; allt {sum(per_modell.values())} krediter', flush=True)
    if inte_gjorda:
        print(f'  ankarbilderna är inte gjorda än ({", ".join(inte_gjorda)}): lägg och se dem först (anrop/kostnad.json ordning)', flush=True)


if __name__ == '__main__':
    main()
