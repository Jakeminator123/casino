"""Levande bakgrund: rummet bakom dealern ur en film där rummet lever, bordet och dealern stilla ovanpå (Jakob
2026-12-03: "om man skulle kunna skapa lite animeringar även för en sån bakgrund som malad-bakgrund-20261203").

    python filmen/efterarbete/levande-bakgrund.py --platta <stilla platta.png> --levande <levande film.mp4>
        --dealer <utskuren.webm> [<fler utskurna> …] --ut <film.mp4>
        [--start 0]            ruta i den levande filmens slinga som filmen börjar i
        [--overgang 6]         rutor där slingans slut tonas in i dess början (0: ingen)
        [--hela-klipp]         klippen läggs efter varandra med alla rutor; utan den delar två klipp skarvrutan (som
                               klippen ur filmen/klipp.ts gör), och nästa klipps första ruta hoppas över
        [--titta <mapp>]       bilder att granska passningen med: masken, rutmönstret och rörelsen
    python filmen/efterarbete/levande-bakgrund.py --platta <…> --levande <…> --ut <film.mp4> [--varv 2]
        bakgrunden ensam, slingan --varv gånger (skarven syns i en sådan film); --dealer utan --levande lägger dealern på
        den stilla plattan, som jämförelse.

Svarar med JSON på sista raden: {rutor, bild, slinga, passning, farg, masken, ut}.

Det som går in:
 - plattan: bordet och rummet stilla i filmens bild, som dealern är lagd på (den målade bakgrunden: den rätade plattan med
   skon, provets platta-malad-med-sko.png);
 - den levande filmen: gjord ur samma bild (före rätningen) som första och sista bild, så att den går i slinga och
   rummet i dess första ruta är plattans rum; att bordet i den står still är inget krav;
 - dealern: utskurna klipp med genomskinlighet (filmen/efterarbete/lagg-pa-bord.ts --utskuren, VP9 med alfa i WebM, färgen
   rak och skuggan en svart, delvis genomskinlig bildpunkt). Ett klipp i en annan storlek skalas till plattans,
   förmultiplicerat så att ingen mörk rand uppstår.

Hur. Den levande filmens rutor läses i plattans storlek och rätas mot plattan: en homografi ur första rutan mot plattan
(ECC på ljuset, i rummet, inte på bordet) och därefter ett jämnt förskjutningsfält (DIS-flödet mellan dem, utjämnat och
vägt med kanterna), samma för varje ruta. Plattan har rätats styckvis mot vårt bord; fältet tar upp det som blev kvar
av det i rummet. Färgen passas med ett mjukt tillägg per färg (plattan mot första rutan, utjämnat). Sedan byts bara det
som lever: där någon ruta skiljer sig från första rutan (en gäst, ett ljus som skimrar), vidgat och mjukt i kanten. Allt
annat är plattan, bit för bit. Bordet byts aldrig: relingens yttre kant i dess höjd, hyllan, skon och lådan och allt under
dem (kortplatser-i-bilden.ts, livebordet genom kameran; den målade relingen är tjockare, därav marginalen), också om
bordet skulle röra sig i filmen. Dealern läggs överst med sin täckning, så att rummet bakom håret och axlarna är det
levande. Slingan: rutor som bara upprepar den förra i slutet tas bort, och de sista --overgang rutorna tonas in i de första
(filmmodellens sista ruta är inte exakt dess första: i Kling 4:s film 2026-12-03 var skarven 1 av 255 där rummet lever
och 0,5 där det är stilla, mot 0,03–0,1 mellan två rutor i slutet, och modellen höll sista bilden i sex rutor). Rummet bakom honom ger ingen ny kantbelysning på honom: den är plattans, ur efterarbetet.

Körs med live-bj/python/.venv (OpenCV och NumPy). Kräver FFmpeg med libvpx-vp9 (FFMPEG och FFPROBE pekar ut det) och
Node för bordets kontur.
"""
import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ROT = next(p for p in Path(__file__).resolve().parents if (p / 'filmen/efterarbete/kortplatser-i-bilden.ts').exists())
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
FARG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
# Filmen att titta på (som provens): H.264 i yuv420p, nästan utan förlust.
KOD = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', *FARG, '-movflags', '+faststart']
LAS = 'lanczos+accurate_rnd+full_chroma_int'

# Gränserna, i bildpunkter vid plattans bredd 1728 (skalas med bredden) och färgsteg av 255.
LEVER = (2.5, 6.0)   # en ruta som skiljer sig så mycket från första rutan (utjämnat) lever: från 0 till helt
MINSTA = 150         # en levande fläck mindre än så (bildpunkter) är filmens brus vid en kant, inte rummet
VIDGA = 24           # så långt utanför det som lever byts rummet också
MJUK = 10            # masken mjukas så mycket (standardavvikelse)
MARGINAL = 16        # bordets skydd utanför relingens kontur: den målade relingen är 9–13 bildpunkter tjockare
UPPREPNING = 0.1     # en sista ruta som skiljer sig mindre än så från den förra är en upprepning
FALT_MAX = 12        # ett förskjutningsfält större än så är fel
FARG_MJUK = 20       # färgen passas så mjukt (standardavvikelse): ljuset och tonen, inte detaljerna
FARG_MAX = 16        # och med högst så många steg per färg (tillagt, inte förstärkt: i det mörka är en kvot bara brus)


def kor(args, indata=None):
    r = subprocess.run(args, input=indata, capture_output=True, stdin=None if indata is not None else subprocess.DEVNULL)
    if r.returncode != 0:
        raise RuntimeError(f'{args[0]} {" ".join(map(str, args[1:]))}: {r.stderr.decode("utf-8", "replace").strip()[-600:]}')
    return r.stdout


def probe(fil):
    """Bredd, höjd, bildtakt (som text) och om filmen har alfa."""
    s = json.loads(kor([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                        'stream=width,height,r_frame_rate,pix_fmt:stream_tags=alpha_mode', '-of', 'json', str(fil)]))['streams'][0]
    # (VP9 med alfa i WebM: strömmen säger yuv420p, alfan står i taggen alpha_mode)
    taggar = {k.lower(): v for k, v in s.get('tags', {}).items()}
    alfa = bool(re.search(r'yuva|rgba|bgra|argb|abgr|gbrap', s.get('pix_fmt', ''))) or str(taggar.get('alpha_mode', '')) == '1'
    return int(s['width']), int(s['height']), s['r_frame_rate'], alfa


def las_bild(fil, w, h):
    """En bild som RGB i flyttal, i storleken w x h."""
    b = kor([FFMPEG, '-v', 'error', '-i', str(fil), '-vf', f'scale={w}:{h}:flags={LAS}', '-frames:v', '1',
             '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.float32)


def rutor(fil, w=None, h=None, alfa=False):
    """Filmens rutor som uint8 (RGB, eller RGBA med alfa ur VP9), skalade till w x h om de anges."""
    fore = ['-c:v', 'libvpx-vp9'] if alfa else []
    vf = ['-vf', f'scale={w}:{h}:flags={LAS}'] if w else []
    if not w:
        w, h = probe(fil)[:2]
    k = 4 if alfa else 3
    p = subprocess.Popen([FFMPEG, '-v', 'error', '-nostdin', *fore, '-i', str(fil), *vf, '-f', 'rawvideo', '-pix_fmt',
                          'rgba' if alfa else 'rgb24', '-'], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL)
    n, antal, klar = w * h * k, 0, False
    try:
        while True:
            b = p.stdout.read(n)
            if len(b) < n:
                break
            antal += 1
            yield np.frombuffer(b, np.uint8).reshape(h, w, k)
        klar = True
    finally:
        if not klar:
            p.kill()
        p.stdout.close()
        if (p.wait() != 0 or not antal) and klar:
            raise RuntimeError(f'{fil} gick inte att läsa.')


def ljus(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def jamna(v, sigma):
    return cv2.GaussianBlur(v, (0, 0), sigma)


# ── Bordet, som aldrig byts ─────────────────────────────────────────────────────

def bordet(w, h, marginal):
    """Bordets skydd (0–1): relingens kontur och det som står på bordet, allt under dem, och marginalen mjukt utanför."""
    r = subprocess.run(['node', str(ROT / 'filmen/efterarbete/kortplatser-i-bilden.ts'), '--bredd', str(w)],
                       capture_output=True, cwd=ROT, stdin=subprocess.DEVNULL)
    if r.returncode != 0:
        raise RuntimeError('Bordets kontur gick inte att läsa: ' + r.stderr.decode('utf-8', 'replace'))
    d = json.loads(r.stdout.decode('utf-8'))
    if d['hojd'] != h:
        raise RuntimeError(f'Plattan är {w} x {h}, inte livebordets bildform ({w} x {d["hojd"]}).')
    p = np.zeros((h, w), np.uint8)
    cv2.fillPoly(p, [np.round(np.array(d['bordet']) * 16).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=4)
    for kontur in d['hinder'].values():
        cv2.fillPoly(p, [cv2.convexHull(np.round(np.array(kontur) * 16).astype(np.int32))], 1, lineType=cv2.LINE_8, shift=4)
    p = np.maximum.accumulate(p, axis=0)   # (och allt under: bordets sida och golvet framför)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * marginal + 1, 2 * marginal + 1))
    p = cv2.dilate(p, k).astype(np.float32)
    return np.maximum(p, jamna(p, marginal / 2))


# ── Passningen av den levande filmen mot plattan ───────────────────────────────

def passa(S, L0, rum):
    """Kartan (map_x, map_y) som tar varje bildpunkt i plattan till den levande filmens ruta: homografin H ur ECC och
    därefter det utjämnade flödet f, så att rutan(H(x + f(x))) ligger på plattan(x)."""
    h, w = rum.shape
    gS, gL = ljus(S), ljus(L0)
    kriterier = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7)
    # (först i halv storlek, sedan i full; masken är rummet, där bilderna är samma målning)
    H = np.eye(3, dtype=np.float32)
    halv = [cv2.resize(v, (w // 2, h // 2), interpolation=cv2.INTER_AREA) for v in (gS, gL)]
    mh = (cv2.resize(rum.astype(np.float32), (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 0.99).astype(np.uint8)
    _, H = cv2.findTransformECC(halv[0], halv[1], H, cv2.MOTION_HOMOGRAPHY, kriterier, mh, 5)
    H[0, 2] *= 2; H[1, 2] *= 2; H[2, 0] /= 2; H[2, 1] /= 2   # (till full storlek: D H D⁻¹ med D = diag(2, 2, 1))
    korr, H = cv2.findTransformECC(gS, gL, H, cv2.MOTION_HOMOGRAPHY, kriterier, (rum > 0.99).astype(np.uint8), 5)
    Lw = cv2.warpPerspective(L0, H, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    # Flödet från plattan till den homografirätade rutan, vägt med kanterna och rummet, utjämnat.
    u8 = lambda v: np.clip(v, 0, 255).astype(np.uint8)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    f = dis.calc(u8(gS), u8(ljus(Lw)), None)
    gx, gy = cv2.Sobel(jamna(gS, 1.5), cv2.CV_32F, 1, 0), cv2.Sobel(jamna(gS, 1.5), cv2.CV_32F, 0, 1)
    vikt = np.sqrt(gx * gx + gy * gy) * rum
    nam = jamna(vikt, 24) + 1e-6
    fx, fy = jamna(f[..., 0] * vikt, 24) / nam, jamna(f[..., 1] * vikt, 24) / nam
    # (där kanterna saknas helt går fältet mot noll, och det tak som gäller hela fältet)
    sakert = np.clip(nam / max(1e-6, float(np.percentile(nam[rum > 0.5], 50))), 0, 1)
    fx, fy = np.clip(fx * sakert, -FALT_MAX, FALT_MAX), np.clip(fy * sakert, -FALT_MAX, FALT_MAX)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    px, py = xx + fx, yy + fy
    den = H[2, 0] * px + H[2, 1] * py + H[2, 2]
    mx = (H[0, 0] * px + H[0, 1] * py + H[0, 2]) / den
    my = (H[1, 0] * px + H[1, 1] * py + H[1, 2]) / den
    hom = {'skala': round(float(np.sqrt(abs(np.linalg.det(H[:2, :2])))), 5), 'flytt': [round(float(H[0, 2]), 2), round(float(H[1, 2]), 2)],
           'korrelation': round(float(korr), 4), 'faltStorst': round(float(np.hypot(fx, fy)[rum > 0.5].max()), 2)}
    return mx.astype(np.float32), my.astype(np.float32), hom


def rata(ruta, mx, my):
    return cv2.remap(ruta, mx, my, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def kvarvarande(S, R, omr, ruta=64):
    """Förskjutningen som är kvar mellan plattan och den rätade rutan, i rutor om ruta x ruta bildpunkter inom omr (där
    det finns kanter att mäta): fasens korrelation på ljuset."""
    h, w = omr.shape
    gS, gR = ljus(S), ljus(R)
    fonster = cv2.createHanningWindow((ruta, ruta), cv2.CV_32F)
    ut = []
    for y in range(0, h - ruta + 1, ruta // 2):
        for x in range(0, w - ruta + 1, ruta // 2):
            if omr[y:y + ruta, x:x + ruta].mean() < 0.5:
                continue
            a, b = gS[y:y + ruta, x:x + ruta], gR[y:y + ruta, x:x + ruta]
            if a.std() < 4:
                continue
            (dx, dy), svar = cv2.phaseCorrelate(a, b, fonster)
            if svar > 0.2:
                ut.append(float(np.hypot(dx, dy)))
    ut.sort()
    return {'rutor': len(ut), 'median': round(ut[len(ut) // 2], 2) if ut else None, 'storst': round(ut[-1], 2) if ut else None}


# ── Slingan ─────────────────────────────────────────────────────────────────────

def slinga(F, overgang):
    """Rutorna i slingans ordning: upprepningar sist bort, och de sista overgang rutorna tonade in i de första, så att
    slingan går runt utan hopp (längden blir antal − overgang)."""
    n = len(F)
    while n > 2 and float(np.abs(F[n - 1].astype(np.float32) - F[n - 2]).mean()) < UPPREPNING:
        n -= 1
    hopp = float(np.abs(F[n - 1].astype(np.float32) - F[0]).mean())
    K = max(0, min(overgang, n // 3))
    ut = list(F[:n - K])
    for i in range(K):
        v = (i + 0.5) / K
        ut[i] = np.clip(np.rint(F[i].astype(np.float32) * v + F[n - K + i].astype(np.float32) * (1 - v)), 0, 255).astype(np.uint8)
    steg = [float(np.abs(ut[(i + 1) % len(ut)].astype(np.float32) - ut[i]).mean()) for i in range(len(ut))]
    return ut, {'rutor': len(ut), 'bortUpprepning': len(F) - n, 'overgang': K, 'hoppUtan': round(hopp, 3),
                'skarvEfter': round(steg[-1], 3), 'stegMedian': round(float(np.median(steg)), 3), 'stegStorst': round(max(steg), 3)}


# ── Masken: det som lever ───────────────────────────────────────────────────────

def lever(F, skydd, skala):
    """Masken (0–1) där rummet byts: där någon ruta skiljer sig från första rutan, utom bordet."""
    y0 = jamna(ljus(F[0].astype(np.float32)), 1.5)
    D = np.zeros(y0.shape, np.float32)
    for r in F[1:]:
        np.maximum(D, np.abs(jamna(ljus(r.astype(np.float32)), 1.5) - y0), out=D)
    D *= (1 - skydd) > 0.5
    b = (np.clip((D - LEVER[0]) / (LEVER[1] - LEVER[0]), 0, 1) > 0.5).astype(np.uint8)
    n, etik, stat, _ = cv2.connectedComponentsWithStats(b, connectivity=8)
    stora = np.zeros(n, np.uint8)
    stora[1:] = stat[1:, cv2.CC_STAT_AREA] >= MINSTA * skala * skala
    b = stora[etik]
    r = max(1, round(VIDGA * skala))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    b = cv2.morphologyEx(cv2.dilate(b, k), cv2.MORPH_CLOSE, k).astype(np.float32)
    M = np.clip(jamna(b, MJUK * skala) * 1.2, 0, 1) * (1 - skydd)
    return M, D


# ── Dealern ─────────────────────────────────────────────────────────────────────

def formultiplicera(r, w, h):
    """En utskuren ruta (RGBA, rak färg) som (färg gånger täckning, täckning) i storleken w x h. Skalningen görs på den
    förmultiplicerade färgen: den raka färgen är svart där han inte täcker, och skalad rak gav den en mörk rand."""
    a = r[..., 3:4].astype(np.float32) / 255
    c = r[..., :3].astype(np.float32) * a
    if r.shape[:2] != (h, w):
        metod = cv2.INTER_AREA if r.shape[1] > w else cv2.INTER_CUBIC
        a = np.clip(cv2.resize(a, (w, h), interpolation=metod), 0, 1)[..., None]
        c = np.minimum(np.clip(cv2.resize(c, (w, h), interpolation=metod), 0, 255), a * 255)
    return c, a


def lagg(c, a, bakgrund):
    """Dealern över bakgrunden, som efterarbetet lägger honom på plattan (i sRGB)."""
    return c + bakgrund * (1 - a)


def dealern(filer, w, h, hela):
    """Dealerns rutor förmultiplicerade i plattans storlek, klippen efter varandra."""
    for i, fil in enumerate(filer):
        if not probe(fil)[3]:
            raise RuntimeError(f'{fil} har ingen genomskinlighet: dealern ska vara utskuren (lagg-pa-bord.ts --utskuren).')
        for k, r in enumerate(rutor(fil, alfa=True)):
            if k == 0 and i > 0 and not hela:
                continue
            yield formultiplicera(r, w, h)


class Kodare:
    def __init__(self, ut, w, h, takt):
        Path(ut).parent.mkdir(parents=True, exist_ok=True)
        self.ut = ut
        self.p = subprocess.Popen([FFMPEG, '-v', 'error', '-nostdin', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}',
                                   '-r', takt, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', *KOD, '-y', str(ut)],
                                  stdin=subprocess.PIPE)

    def skriv(self, rgb):
        self.p.stdin.write(np.clip(np.rint(rgb), 0, 255).astype(np.uint8).tobytes())

    def stang(self):
        self.p.stdin.close()
        if self.p.wait() != 0:
            raise RuntimeError(f'{self.ut} gick inte att koda.')

    def avbryt(self):
        """Ingen halv film blir kvar."""
        self.p.kill()
        self.p.wait()
        Path(self.ut).unlink(missing_ok=True)


def titta(mapp, S, L, M, D, skydd):
    """Bilder att granska med: masken över plattan (rött där rummet byts, blått bordets skydd), rutmönstret (plattan och
    den rätade första rutan i rutor om 48 bildpunkter: en söm i mönstret är ett fel i passningen) och rörelsen."""
    mapp = Path(mapp)
    mapp.mkdir(parents=True, exist_ok=True)
    o = S * 0.6
    o[..., 0] += 100 * M
    o[..., 2] += 90 * np.clip(skydd, 0, 1) * (1 - M)
    h, w = M.shape
    yy, xx = np.mgrid[0:h, 0:w]
    rut = (((yy // 48) + (xx // 48)) % 2 == 0)[..., None]
    for namn, bild in [('masken.png', o), ('rutmonster.png', np.where(rut, S, L)), ('rorelsen.png', np.repeat(np.clip(D * 20, 0, 255)[..., None], 3, 2))]:
        cv2.imwrite(str(mapp / namn), cv2.cvtColor(np.clip(bild, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))


def gor(platta, ut, levande=None, dealer=(), start=0, overgang=6, varv=1, hela=False, titta_mapp=None, skydd_pa=True):
    """Filmen: dealern (om han anges) över plattan, där rummet lever om en levande film anges. Svarar med talen."""
    w, h = probe(platta)[:2]
    S = las_bild(platta, w, h)
    skala = w / 1728
    svar = {'bild': [w, h], 'ut': str(ut)}
    if levande:
        lw, lh, takt, _ = probe(levande)
        if abs(lw / lh - w / h) > 0.01:
            raise RuntimeError(f'{levande} är {lw} x {lh}, inte plattans bildform ({w} x {h}).')
        skydd = bordet(w, h, round(MARGINAL * skala)) if skydd_pa else np.zeros((h, w), np.float32)
        rum = np.clip(1 - skydd, 0, 1)
        F = list(rutor(levande, w, h))
        mx, my, hom = passa(S, F[0].astype(np.float32), rum)
        # Färgen: plattan mot den rätade första rutan, mjukt per färg, i rummet.
        L0 = rata(F[0], mx, my).astype(np.float32)
        nam = jamna(rum, FARG_MJUK * skala) + 1e-6
        O = np.stack([(jamna(S[..., c] * rum, FARG_MJUK * skala) - jamna(L0[..., c] * rum, FARG_MJUK * skala)) / nam for c in range(3)], -1)
        O = np.clip(O, -FARG_MAX, FARG_MAX).astype(np.float32)
        R0 = np.clip(L0 + O, 0, 255)
        F = [np.clip(np.rint(rata(r, mx, my).astype(np.float32) + O), 0, 255).astype(np.uint8) for r in F]
        M, D = lever(F, skydd, skala)
        Lp, slingtal = slinga(F, overgang)
        del F
        # (passningen mäts där rummet byts och i dess mjuka kant: där plattan och filmen blandas)
        omr = (jamna((M > 0.02).astype(np.float32), 8) > 0.01) & (rum > 0.5)
        svar['passning'] = {**hom, 'kvar': kvarvarande(S, R0, omr)}
        svar['farg'] = {'tillagt': [[round(float(O[..., c][omr].min()), 2), round(float(O[..., c][omr].max()), 2)] for c in range(3)] if omr.any() else None,
                        'skillnadForstaRutan': round(float(np.abs(R0 - S).mean(axis=2)[omr].mean()), 2) if omr.any() else None}
        ys, xs = np.nonzero(M > 0.02)
        svar['masken'] = {'andel': round(float(M.mean()), 4), 'ruta': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None,
                          'motBordet': round(float((M * (skydd >= 0.999)).max()), 4)}
        svar['slinga'] = slingtal
        if titta_mapp:
            titta(titta_mapp, S, R0, M, D, skydd)
        M3, SM = M[..., None], S * (1 - M[..., None])
        bakgrund = lambda t: SM + Lp[(start + t) % len(Lp)].astype(np.float32) * M3
    else:
        takt = None
        bakgrund = lambda t: S
    if not dealer and not levande:
        raise RuntimeError('Ingen dealer och ingen levande film: inget att göra.')
    if dealer and levande and probe(dealer[0])[2] != takt:
        raise RuntimeError(f'Dealern går i {probe(dealer[0])[2]} rutor/s och den levande filmen i {takt}: gör om en av dem i samma takt.')
    kod, antal = Kodare(ut, w, h, probe(dealer[0])[2] if dealer else takt), 0
    try:
        if dealer:
            for c, a in dealern(dealer, w, h, hela):
                kod.skriv(lagg(c, a, bakgrund(antal)))
                antal += 1
        else:
            for t in range(varv * len(Lp)):
                kod.skriv(bakgrund(t))
                antal += 1
    except BaseException:
        kod.avbryt()
        raise
    kod.stang()
    svar['rutor'] = antal
    return svar


def main():
    ap = argparse.ArgumentParser(description='Levande bakgrund under den utskurna dealern.')
    ap.add_argument('--platta', required=True)
    ap.add_argument('--levande')
    ap.add_argument('--dealer', nargs='+', default=[])
    ap.add_argument('--ut', required=True)
    ap.add_argument('--start', type=int, default=0)
    ap.add_argument('--overgang', type=int, default=6)
    ap.add_argument('--varv', type=int, default=1)
    ap.add_argument('--hela-klipp', action='store_true')
    ap.add_argument('--titta')
    a = ap.parse_args()
    svar = gor(a.platta, a.ut, a.levande, a.dealer, a.start, a.overgang, a.varv, a.hela_klipp, a.titta)
    print(json.dumps(svar, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except RuntimeError as e:
        print(str(e), file=sys.stderr)
        sys.exit(1)
