"""Tömmer lådan (slasken) i ett klipp där den ska vara tom. Filmmodellen ritade ibland korten i lådan redan innan de
läggs dit: en bunt vita kort med rosa prickar, eller lådans botten som en frostad, grå platta (bilden som filmen slutade i
hade korten i lådan). Registret säger hur många kort som ligger i lådan före och efter varje klipp (iSlasken); där det är
noll står lådan tom, och i klippet som släpper bunten tills bunten faller ned i den.

    python filmen/efterarbete/tom-slask.py gor --klipp <fil> --original <fil> --rad <JSON eller fil> --ut <fil>
        efterarbetet för en rad i filmregistret, som filmen/klipp.ts kör det (gor(klipp, original, rad, ut) i Python):
        klippet från steget före (snittet), det levererade originalet, radens JSON och utfilen. Svarar med JSON på sista
        raden: {rutor, bild, efterarbete, status, lappadeRutor, referens, slapp, utanfor, farg}.

Körs med live-bj/python/.venv (OpenCV och NumPy) och FFmpeg, som utan-liggande-kort.py, vars avkodning, kodning (samma
färgmärkning, FARG) och bildfunktioner används.

Hur. Lådan är livebordets låda genom kameran (kortplatser-i-bilden.ts, hindret lådan upp till sin höjd), fyra bildpunkter
vidare och mjuk i kanten. Den tomma lådan är en ruta ur ett av kamerans original där lådan är tom och klar, utan något
framför: den ruta vars nedre del av lådan är minst vit, med filtens grönt genom glaset (en bunt och den frostade plattan är
grå och vita), helst ur radens eget original, annars ur det original i registret som har den klaraste. Ljuset i den
rutan flyttas till originalets med filten och bakgrunden runt lådan (per färg). I varje ruta där lådan ska vara tom och
dess nedre del är klart vitare än den tomma (KORT) läggs den tomma lådan in, utom där något är framför:
en hand, en ärm eller kort som faller, det som skiljer sig både från lådan med korten som filmen visar den stilla
(medianen över originalets rutor där lådan har kort men ska vara tom) och från den tomma. I klippet som släpper bunten slutar det när bunten har fallit i lådan (det framför
täcker en femtedel av lådans nedre del i åtta rutor i rad), med fyra rutor där den tomma lådan tonas bort. Inget utanför lådan ändras: bara de
bildpunkter som lappas skrivs om, och klippet kodas en gång utan förlust i full färgupplösning (utan-liggande-kort.py KODNING). Ett klipp där inget lappas
kopieras bit för bit. Om en ruta lappas avgörs av originalet och rutans nummer där, så att skarvrutan som två klipp delar
blir samma bild i båda. Lådans poäng och den stilla lådan sparas per original i .runtime/tom-slask/.

Tre engångsskript i proven gjorde samma sak innan (slaskkontroll/tom_slask.py i 16-kortsrundans prov,
03-viktor-beslut-och-insamling-tom-slask.mp4 i beslutsprovet och 05-viktor-insats-och-oppningsgiv-tom-slask.mp4 i
rörelsebibliotekets prov): beslut och insats fick insatsfilmens klara låda, 16-kortsrundan sin egen frostade. Verktyget
ger alla den klara.
"""
import argparse
import importlib.util
import json
import os
import shutil
from pathlib import Path

import cv2
import numpy as np

HAR = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('utan_liggande_kort', HAR / 'utan-liggande-kort.py')
ulk = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ulk)
ROT = ulk.ROT
RUNTIME = ROT / '.runtime' / 'tom-slask'
# som filmregistrets klipp säger efterarbetet; version 2: utan förlust i full färgupplösning (utan-liggande-kort.py KODNING)
EFTERARBETE = {'namn': 'tom-slask', 'version': 2}
KORT = 0.25       # så mycket vitare än den tomma lådans nedre del (andel bildpunkter): kort i lådan
FRAMFOR = 22      # så mycket skiljer något framför lådan från både den stilla och den tomma lådan
TONA = 4           # så många rutor tonas den tomma lådan bort när bunten faller i den
KANT = 4           # lådans område så många bildpunkter utanför livebordets låda
HAND = 0.002       # högst så stor andel av lådan med hudens färg i en ruta som tas som tom låda eller stilla låda


def spara(halv, fil):
    """Byter namn på en sparad fil till sin plats; hålls den av en annan körning just nu (Windows) får den vara."""
    try:
        os.replace(halv, fil)
    except PermissionError:
        Path(halv).unlink(missing_ok=True)


def ladan(w, h, docka='viktor'):
    """Lådans område (mjukt, 0..1), dess nedre del (där korten ligger) och ringen runt den, i ett utsnitt (x0, y0, x1, y1)."""
    platser = ulk.kortplatser(docka, w)
    lada = platser['hinder']['lådan']
    hel = ulk.polygon(lada, (h, w), (0, 0, w, h))
    ys, xs = np.nonzero(hel)
    x0, x1 = max(0, (xs.min() - 24) // 2 * 2), min(w, (xs.max() + 26) // 2 * 2)
    y0, y1 = max(0, (ys.min() - 24) // 2 * 2), min(h, (ys.max() + 26) // 2 * 2)
    ram = (int(x0), int(y0), int(x1), int(y1))
    m = hel[y0:y1, x0:x1]
    omr = ulk.vidga(m, KANT)
    mjuk = cv2.GaussianBlur(omr.astype(np.float32), (0, 0), 1.5) * ulk.vidga(omr, 2)
    yy = np.arange(y1 - y0)[:, None] + y0
    nedre = m & (yy > ys.min() + 0.6 * (ys.max() - ys.min()))
    ring = ulk.vidga(m, 16) & ~ulk.vidga(m, 6)
    return ram, mjuk.astype(np.float32), omr, nedre, ring


def poang(original, ram, nedre, omr):
    """Per ruta i originalet: hur vit lådans nedre del är (andelen ljust utan färg, över 130 och färgerna inom 50: en
    bunt och den frostade plattan är 0,9 och mer, en tom låda 0,2–0,5) och om något med hudens eller ärmens färg är i
    lådan. Sparas i .runtime/tom-slask/ med originalets storlek som nyckel."""
    original = Path(original)
    fil = RUNTIME / f'poang-{original.stem}.json'
    nyckel = {'storlek': original.stat().st_size, 'ram': list(ram), 'matt': 'vitt, hud', 'avkodning': 'yuv444p'}
    try:
        j = json.loads(fil.read_text(encoding='utf-8'))
        if j.get('nyckel') == nyckel:
            return j['gra'], j['hand']
    except (OSError, ValueError):
        pass
    w, h = (int(v) for v in ulk.probe(original, 'width,height')[:2])
    gra, hand = [], []
    for y, u, v in ulk.avkoda(original, w, h):
        p = ulk.rgb_ur(y, u, v, ram)
        gra.append(round(float(((p.min(-1) > 130) & (p.max(-1) - p.min(-1) < 50))[nedre].mean()), 4))
        r, g, b = p[..., 0], p[..., 1], p[..., 2]
        hud = (r > g + 12) & (g > b + 4) & (r - g < 110) & (r > 70)
        hand.append(round(float(hud[omr].mean()), 4))
    RUNTIME.mkdir(parents=True, exist_ok=True)
    halv = fil.with_name(f'{fil.stem}.{os.getpid()}.halv')
    halv.write_text(json.dumps({'nyckel': nyckel, 'gra': gra, 'hand': hand}), encoding='utf-8')
    spara(halv, fil)
    return gra, hand


def tom_tid(r):
    """Ska lådan vara tom i början av raden (iSlasken 0 före), och släpper raden bunten (0 före, fler efter)?"""
    fore = (r.get('fore') or {}).get('iSlasken')
    efter = (r.get('efter') or {}).get('iSlasken')
    return fore == 0, fore == 0 and isinstance(efter, int) and efter > 0


def referens(rad, rader, ram, nedre, omr):
    """Den tomma lådan: (originalets id, fil, rutorna, vithet). Kandidater är rutorna i rader där lådan ska vara tom före
    och efter, utan hud i lådan; den minst vita nedre delen vinner, radens eget original om det är inom 0,05 från det bästa.
    Rutorna är högst 15 ur det originalet inom 0,03 från dess minst vita, så att medianen av dem är lådan utan något som
    går förbi."""
    original = {r['id']: r for r in rader if r.get('slag') == 'original'}
    kand = {}
    for r in rader:
        if r.get('slag') != 'klipp' or r.get('original') not in original:
            continue
        tom, slapper = tom_tid(r)
        if not tom or slapper:
            continue
        oid = r['original']
        fil = ROT / original[oid]['fil']
        if not fil.exists():
            continue
        gra, hand = poang(fil, ram, nedre, omr)
        kand.setdefault(oid, set()).update(t for t in range(r['rutor'][0], min(r['rutor'][1], len(gra) - 1) + 1) if hand[t] <= HAND)
        kand[oid] = {t for t in kand[oid]}
        kand[oid + '#gra'] = gra
    bast = {o: min(kand[o + '#gra'][t] for t in kand[o]) for o in kand if not o.endswith('#gra') and kand[o]}
    if not bast:
        return None
    vinnare = min(bast, key=bast.get)
    if rad['original'] in bast and bast[rad['original']] <= bast[vinnare] + 0.05:
        vinnare = rad['original']
    gra = kand[vinnare + '#gra']
    tider = sorted(t for t in kand[vinnare] if gra[t] <= bast[vinnare] + 0.03)
    tider = [tider[i] for i in np.linspace(0, len(tider) - 1, min(len(tider), 15)).round().astype(int)]
    return vinnare, ROT / original[vinnare]['fil'], tider, bast[vinnare]


def stilla_lada(original, rader, rad, ram, nedre, omr, ref_gra, R, ring):
    """Lådan med korten som filmen visar dem stilla i radens original (medianen av högst 40 rutor där lådan ska vara tom
    men har kort, mer än KORT vitare än den tomma lådan, och ingen hand är i lådan), och hur ljuset i de rutorna skiljer
    sig från den tomma lådans ruta R, per färg som en skillnad på filten och bakgrunden runt lådan (filtens röda är nästan
    noll, och en kvot blev där för stor). Sparas i .runtime/tom-slask/. (None, None) om originalet aldrig visar kort i
    lådan där den ska vara tom."""
    original = Path(original)
    gra, hand = poang(original, ram, nedre, omr)
    tider = []
    for r in rader:
        if r.get('slag') == 'klipp' and r.get('original') == rad['original'] and tom_tid(r)[0] and not tom_tid(r)[1]:
            tider += [t for t in range(r['rutor'][0], min(r['rutor'][1], len(gra) - 1) + 1) if gra[t] > ref_gra + KORT and hand[t] <= HAND]
    tider = sorted(set(tider))
    if len(tider) < 3:
        return None, None
    tider = [tider[i] for i in np.linspace(0, len(tider) - 1, min(len(tider), 40)).round().astype(int)]
    fil = RUNTIME / f'stilla-{original.stem}.npz'
    nyckel = RUNTIME / f'stilla-{original.stem}.json'
    j = {'storlek': original.stat().st_size, 'ram': list(ram), 'tider': tider, 'referens': float(R.sum()), 'avkodning': 'yuv444p'}
    try:
        if json.loads(nyckel.read_text(encoding='utf-8')) == j:
            d = np.load(fil)
            return d['stilla'], d['flytt']
    except (OSError, ValueError, KeyError):
        pass
    w, h = (int(v) for v in ulk.probe(original, 'width,height')[:2])
    valda = set(tider)
    prov = np.stack([ulk.rgb_ur(y, u, v, ram) for t, (y, u, v) in enumerate(ulk.avkoda(original, w, h)) if t in valda])
    S = np.median(prov, axis=0).astype(np.float32)
    gron = ring & ulk.ar_filt(R)
    skillnad = [np.median(p[gron & ulk.ar_filt(p)], axis=0) - np.median(R[gron & ulk.ar_filt(p)], axis=0)
                for p in prov if (gron & ulk.ar_filt(p)).sum() > 100]
    flytt = (np.median(np.stack(skillnad), axis=0) if skillnad else np.zeros(3)).astype(np.float32)
    RUNTIME.mkdir(parents=True, exist_ok=True)
    halv = fil.with_name(f'{fil.stem}.{os.getpid()}.halv.npz')
    np.savez(halv, stilla=S, flytt=flytt)
    spara(halv, fil)
    halv = nyckel.with_name(f'{nyckel.stem}.{os.getpid()}.halv')
    halv.write_text(json.dumps(j), encoding='utf-8')
    spara(halv, nyckel)
    return S, flytt


def tom_lada(fil, tider, w, h, ram):
    """Medianen av rutorna `tider` ur filmen, i utsnittet ram (RGB)."""
    valda = set(tider)
    prov = [ulk.rgb_ur(y, u, v, ram) for i, (y, u, v) in enumerate(ulk.avkoda(fil, w, h)) if i in valda]
    if not prov:
        raise ValueError(f'{fil} har inga rutor {tider}.')
    return np.median(np.stack(prov), axis=0).astype(np.float32)


def tidslinje(gra, ref_gra):
    """Rutorna i originalet där lådan har kort: dess nedre del är KORT vitare än den tomma lådans, med luckor på högst
    sex rutor fyllda och ensamma rutor borttagna, så att lådan inte blinkar."""
    kort = np.asarray(gra) > ref_gra + KORT
    lappa = kort.copy()
    sedan = None  # den senaste rutan med kort
    for t in range(len(kort)):
        if kort[t]:
            if sedan is not None and 1 < t - sedan <= 7:
                lappa[sedan + 1:t] = True
            sedan = t
    return lappa & (np.convolve(lappa.astype(int), np.ones(3, int), 'same') >= 2)


def lappa_rutor(I, Rj, stilla, styrka, slapper, omr, nedre, mjuk):
    """Kärnan: rutorna I (T x H x W x 3, lådans utsnitt), den tomma lådan Rj i rutornas ljus, lådan med korten som filmen
    visar den stilla, hur mycket varje ruta lappas (styrka) och om klippet släpper bunten. Ger utbilderna, vikten per
    bildpunkt (0: rutan som den är) och rutan där bunten har fallit (eller None).
    Framför lådan är det som varken är lådan med korten i någon skugga (bakgrund i utan-liggande-kort.py: samma färg gånger
    en skuggfaktor, en bildpunkt åt alla håll) eller den tomma lådan, och det som är ljusare än båda (något vitt, som bunten
    som faller suddig av farten; en skugga gör bara mörkare). Lådan med korten i en armskugga lappas med den tomma lådan i
    samma skugga (skuggfaktorn, utjämnad)."""
    S_f = ulk.forbered(stilla)
    framfor, skugga = [], []
    for t in range(len(I)):
        bg, s, _ = ulk.bakgrund(I[t], S_f)
        l = ulk.lum(I[t])
        f = ((bg < 0.5) | ((l > ulk.lum(stilla) + 15) & (l > ulk.lum(Rj) + 15))) & (np.abs(I[t] - Rj).max(-1) > FRAMFOR)
        f = ulk.vidga(cv2.morphologyEx(f.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool), 2)
        w_ = (omr & ~f).astype(np.float32)
        tack = cv2.GaussianBlur(w_, (0, 0), 4)
        s_sl = cv2.GaussianBlur((np.clip(s, 0.3, 1.2) * w_).astype(np.float32), (0, 0), 4) / np.maximum(tack, 1e-3)
        framfor.append(f)
        skugga.append(np.where(tack > 0.05, np.clip(s_sl, 0.3, 1.2), 1).astype(np.float32))
    styrka = np.asarray(styrka, np.float32).copy()
    fall = None
    if slapper:
        # (bunten som har fallit är ljusare än lådan med korten och ligger kvar: från den första ruta där det ljusare framför
        # täcker en tjugofemtedel av lådans nedre del och, i medianen av den och de nio efter, en tiondel; en hand som går
        # förbi framför lådan, och dess skugga, gör inget av det. Bunten landade i ruta 481 i beslut och 355 i runda16-3)
        andel = np.array([float(((ulk.lum(I[t]) > ulk.lum(stilla) + 15) & framfor[t])[nedre].mean()) for t in range(len(I))])
        fall = next((t for t in range(1, len(I)) if andel[t] > 0.04 and np.median(andel[t:t + 10]) > 0.1), None)
        if fall is not None:
            for t in range(fall, len(I)):
                styrka[t] *= max(0.0, 1 - (t - fall + 1) / (TONA + 1))
    ut, alfor = [], []
    for t in range(len(I)):
        alfa = (mjuk * styrka[t] * (1 - cv2.GaussianBlur(framfor[t].astype(np.float32), (0, 0), 1.0))).astype(np.float32)
        ut.append(I[t] + alfa[..., None] * (Rj * skugga[t][..., None] - I[t]))
        alfor.append(alfa)
    return ut, alfor, fall


def gor(klipp, original, rad, ut, docka='viktor', rader=None):
    """Efterarbetet tom-slask för en rad i filmregistret: klipp är snittet, original det levererade originalet, rad
    registrets rad, ut filen som skrivs (rader: registrets rader, för ett prov; annars ur filmen/bibliotek/). Ger {rutor,
    bild: [bredd, höjd]} och vad som gjordes, först när den färdiga filen finns under sitt namn med radens rutor. Går klippet
    eller originalet inte att läsa till slutet, slutar FFmpeg med ett fel eller blir rutorna inte radens, kastar det och
    lämnar ingen fil (inte heller en halv eller den tillfälliga). Radens version av efterarbetet läses inte."""
    klipp, original, ut = Path(klipp), Path(original), Path(ut)
    if isinstance(rad, (str, Path)) and Path(str(rad)).suffix == '.json' and Path(str(rad)).exists():
        rad = json.loads(Path(rad).read_text(encoding='utf-8'))
    elif isinstance(rad, str):
        rad = json.loads(rad)
    if rader is None:
        _, rader = ulk.filmregistret(rad)
    a, b = int(rad['rutor'][0]), int(rad['rutor'][1])
    antal = b - a + 1
    n_in, (w, h) = ulk.rakna(klipp)
    if n_in != antal:
        raise RuntimeError(f'{klipp.name} har {n_in} rutor, raden säger {antal}.')
    n_org, _ = ulk.rakna(original)
    if n_org <= b:
        raise RuntimeError(f'{original.name} har {n_org} rutor, raden går till ruta {b}.')
    fps = ulk.probe(klipp, 'r_frame_rate')[0]
    tom, slapper = tom_tid(rad)
    svar = {'efterarbete': EFTERARBETE, 'lappadeRutor': 0}
    ut.parent.mkdir(parents=True, exist_ok=True)
    tmp = ut.with_name(ut.stem + '.halv' + ut.suffix)
    try:
        status = gor_i(klipp, original, rad, rader, tmp, w, h, fps, a, tom, slapper, docka, svar, n_org)
        n, bild = ulk.lamna(tmp, ut, antal)
    finally:
        Path(tmp).unlink(missing_ok=True)
    return {'rutor': n, 'bild': bild, **svar, 'status': status}


def gor_i(klipp, original, rad, rader, tmp, w, h, fps, a, tom, slapper, docka, svar, n_org):
    """gor utan sina prov: skriver tmp (en kopia av klippet, eller klippet med den tomma lådan) och ger status i ord."""
    if not tom:
        shutil.copyfile(klipp, tmp)
        svar['utanfor'] = {'medel': 0, 'storst': 0, 'over4': 0}
        return 'oförändrad: lådan har kort när klippet börjar'
    ram, mjuk, omr, nedre, ring = ladan(w, h, docka)
    ref = referens(rad, rader, ram, nedre, omr)
    if ref is None:
        shutil.copyfile(klipp, tmp)
        svar['utanfor'] = {'medel': 0, 'storst': 0, 'over4': 0}
        return 'oförändrad: ingen tom låda att ta'
    rid, rfil, rtider, rgra = ref
    svar['referens'] = {'original': rid, 'rutor': [rtider[0], rtider[-1]], 'antal': len(rtider), 'vithet': rgra}
    R = tom_lada(rfil, rtider, w, h, ram)
    rutor = [(y.copy(), u.copy(), v.copy()) for y, u, v in ulk.avkoda(klipp, w, h)]
    I = np.stack([ulk.rgb_ur(y, u, v, ram) for y, u, v in rutor])
    # Allt som avgör om en ruta lappas räknas ur originalet och rutans nummer där, inte ur klippet: två klipp i följd delar
    # skarvrutan, och den ska bli samma bild i båda.
    gra, hand = poang(original, ram, nedre, omr)
    if len(gra) != n_org:
        raise RuntimeError(f'{original.name} gick att läsa till ruta {len(gra)}, inte till slutet ({n_org}).')
    stilla, flytt = stilla_lada(original, rader, rad, ram, nedre, omr, rgra, R, ring)
    if stilla is None:
        shutil.copyfile(klipp, tmp)
        svar['utanfor'] = {'medel': 0, 'storst': 0, 'over4': 0}
        return 'oförändrad: lådan är tom i hela originalet'
    Rj = np.clip(R + flytt, 0, 255)
    svar['ljus'] = [round(float(x), 1) for x in flytt]
    lappa = tidslinje(gra, rgra)
    styrka = np.array([float(lappa[a + t]) for t in range(len(I))], np.float32)
    ut_rutor, alfor, fall = lappa_rutor(I, Rj, stilla, styrka, slapper, omr, nedre, mjuk)
    if fall is not None:
        svar['slapp'] = a + fall
    if not any((al > ulk.ANDRAD).any() for al in alfor):
        shutil.copyfile(klipp, tmp)
        svar['utanfor'] = {'medel': 0, 'storst': 0, 'over4': 0}
        return 'oförändrad: lådan är redan tom'
    kodare = ulk.Kodare(tmp, w, h, fps, len(rutor))
    andrade = np.zeros(len(rutor), bool)
    try:
        for t, (y, u, v) in enumerate(rutor):
            y2, u2, v2, n = ulk.skriv_in(y, u, v, ram, ut_rutor[t], alfor[t])
            andrade[t] = n > 0
            kodare.skriv(y2, u2, v2)
    finally:
        kodare.stang()
    if kodare.antal != len(rutor):
        raise RuntimeError(f'{kodare.antal} rutor skrevs, {len(rutor)} väntades.')
    # utanför lådans område ska utfilen vara indata, bildpunkt för bildpunkt (kodningen är utan förlust)
    fore_m = np.zeros((h, w), bool)
    x0, y0, x1, y1 = ram
    fore_m[y0:y1, x0:x1] = mjuk > 0
    summa, antal, storst, over4 = 0.0, 0, 0, 0
    for (ya, ua, va), (yb, ub, vb) in zip(rutor, ulk.avkoda(tmp, w, h)):
        for p, q in ((ya, yb), (ua, ub), (va, vb)):
            d = np.abs(p.astype(np.int16) - q)[~fore_m]
            summa += float(d.sum())
            antal += d.size
            storst = max(storst, int(d.max()))
            over4 += int((d > 4).sum())
    svar['lappadeRutor'] = int(andrade.sum())
    svar['utanfor'] = {'medel': round(summa / max(1, antal), 3), 'storst': storst, 'over4': round(over4 / max(1, antal), 5)}
    svar['farg'] = {'fore': ','.join(ulk.farg(klipp)), 'efter': ','.join(ulk.farg(tmp))}
    return 'behandlad'


def main():
    ap = argparse.ArgumentParser(prog='tom-slask.py gor', description='Efterarbetet tom-slask för en rad i filmregistret.')
    ap.add_argument('gor', choices=['gor'])
    ap.add_argument('--klipp', type=Path, required=True)
    ap.add_argument('--original', type=Path, required=True)
    ap.add_argument('--rad', required=True, help='raden som JSON, eller en JSON-fil med den')
    ap.add_argument('--ut', type=Path, required=True)
    ap.add_argument('--docka', default='viktor')
    a = ap.parse_args()
    print(json.dumps(gor(a.klipp, a.original, a.rad, a.ut, a.docka), ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
