"""Tar bort de liggande kort som inte hör till klippet ur Viktors personklipp från kamera 4, så att klippet börjar på
tom filt och spelet kan lägga korten som ett eget lager (Jakob 2026-12-02: "skulle jag vilja att de försvinner i samma
stund som kortet helt delats ut så att dockan och dess filmer inte har kvar kort när sedan klipparbete tar över med gamla
kort. Vi ska ju sedan lägga på som ett lager av kort ändå").

    python filmen/efterarbete/utan-liggande-kort.py <klipp.json> --ut <ny mapp>     (ta_bort(...) är samma anrop i Python)
        [--klipp 001-017]          bara de klippen (filnamnens nummer, båda med; eller namnens början med komma)
                                   utan: alla utom insamlingen
        [--reserv <klipp.json>]    en annan serie från samma kamera där filten syns tom, för en serie som aldrig visar
                                   filten tom under ett kort (insamlingens serie börjar med sex kort på bordet)
        [--arbetsmapp <mapp>]      där bordets rutor mellanlagras under körningen (förval: systemets temp)

    python filmen/efterarbete/utan-liggande-kort.py gor --klipp <fil> --original <fil> --rad <JSON eller fil> --ut <fil>
        efterarbetet för en rad i filmregistret, som filmen/klipp.ts kör det (gor(klipp, original, rad, ut) i Python):
        klippet från steget före, det levererade originalet, radens JSON och utfilen. Tidslinjen är originalet, och
        registrets andra rader ur samma original säger när korten landar; originalets utsnitt sparas i
        .runtime/utan-liggande-kort/. Svarar med JSON på sista raden: {rutor, bild, efterarbete, status, togsBort, ...}.
        En rad ur insamlingen vägras (slutkod 1).

Körs med live-bj/python/.venv (OpenCV och NumPy, som dela-personfilm.py: att räkna per bildpunkt och ruta över tusentals
rutor behöver dem). Kräver FFmpeg (FFMPEG och FFPROBE pekar ut det) och Node för kortplatserna.

Vad som tas bort och vad som står kvar. Registret (klipp.json) säger för varje klipp vilka kort som ligger på filten när
det börjar (fore.paFilten; där personbilden avviker dockansBordslage, och utan något av dem föregående klipps slut) och
när det slutar. Ett kort hör till filmen från det att det delas ut tills handen har nått nästa ankare (Jakob
2026-12-02: kortet ska ligga kvar "så pass länge att skugga från arm och överlappande händer etc lyckas försvinna"). Klippets
egna kort är därför de som tillkommer under klippet, det liggande kort klippet själv tar i (vändningen, vand-eget, vänder
D.C2; rättningen, ratta-pNcM, rättar sitt kort) och kortet vid ankaret klippet börjar i (startkort: TILLBAKA A3P3C2>A2M
behåller P3.C2 till sista rutan, A3DC1 är D.C1). Alla andra kort som ligger när klippet börjar tas bort ur varje ruta, också
där en skugga går över dem; ett klipp som börjar i A2M, A2.3, A1, A1S eller A1V behåller inget kort från förut. Svaret säger
vilka kort som behölls och varför (behalls: eget eller startankaret). Insamlingen (kort-in, ankarna upptag-…) hoppas över:
hur den ska se ut är inte bestämt.
Skon, den klara biten, lådan och skärkortet rörs aldrig (deras konturer ur livebordet är skyddade), och inget utanför de
liggande korten ändras.

Var korten ligger kommer ur dockans tal (kortplatser-i-bilden.ts: dockans landningar genom livebordets kamera). Filmens
kort ligger några bildpunkter därifrån, så platsen säger bara var det letas, inom LETA bildpunkter: kortet självt är det
som i filmen skiljer det stilla bordet från tom filt.

Hur en bildpunkt avgörs, i varje ruta. Kameran står still, så för varje bildpunkt finns
 - bordets stilla läge S: rutorna i samma ljus (ett Runway-original, eller del av ett där ljuset hoppar, SKARVSTEG) där
   samma kort ligger (fönstret går per bildpunkt mellan landningarna som täcker den), utan hud och ärm och det som rör
   sig, och av resten den ljusaste delen: en skugga gör bara mörkare, och vid dealerns egna kort, där händerna byter
   kort, ligger någon skugga över platsen mer än halva tiden; och
 - den tomma filten E: samma originals rutor innan något kort landade där, bara filtgrönt och den ljusaste delen. Ur E
   tas bara kornet; filtens ljus tas ur S runt korten (filt utan kort inom fyra bildpunkter), utbrett in under dem. Har
   originalet aldrig visat platsen tom tas kornet ur ett tidigare original i serien, annars ur --reserv (ljuset ur
   filten som inget kort täcker). Varifrån står per klipp i utmappens register (filtenUr).
Rutan I visar bordet där I är S gånger en skuggfaktor s (samma färg, en bildpunkts glapp åt alla håll för filmens
darrande kortkanter, och kortets egna färger där bordet har dem inom två bildpunkter). Där tas kortet bort: utbilden
blir filten i rutans ljus, E gånger L, där L är det mörkaste av filten runt kortet i rutan mot E (ringen, också i djup
skugga) och kortets skuggfaktor gånger hur filtens ljus följer kortets där de möts, båda utbredda över kortet; så faller
en handskugga över kortet på filten, också där filmen lät skuggan falla på filten men inte på det vita kortet, och
filten där kortet låg har ljuset runt omkring (ingen ljus ruta i skuggan). Utan filt runt
om får filten ljusets drift i hela rutan (ljusets_drift). Allt annat är något framför bordet, en hand, en ärm, ett kort
i rörelse, och står kvar bit för bit. En mörk ärm över ett vitt kort är grå som en djup skugga, så en skuggfaktor under
SKUGGA_MIN räknas som ärm (på filten skiljer färgen dem, SKUGGA_FILT). Ett område som ser ut som bordet men är helt
omgivet av sådant som är framför (ett ljust veck i ärmen, ett vitt kort i handen över ett vitt kort) står också kvar.
Spårkortets kännetecken (kortspar: ramens turkos och märkets rosa, också blandade i filten och i skugga) och dess rena
vita där bordet har kortet tas alltid bort, också i en djup skugga och intill handen, och i den yttersta bildpunkten av en
hand mot kortet byts kortets andel mot filten. Bara där S skiljer sig från filten (kortet och dess skuggkant) ändras
något, mjukt mot kanten.
Klippets eget kort över äldre kort. Där det ligger sist i klippet (passat på skillnaden mellan bordet före och efter)
skyddas det från den ruta där det börjar glida in på sin plats, och ett kort som klippet själv vänder eller rättar skyddas
där det låg. Ett kort i rörelse (rött eller rosa där bordet inte har det) är framför, med sin vita kant.

Utfilen. Varje klipp avkodas i full färgupplösning (yuv444p; två gånger, en för att mäta och en för att skriva, och
avkodningen ger samma rutor), bara de ändrade bildpunkterna skrivs om och klippet kodas en gång med KODNING, utan förlust
och med de råa rutorna märkta som klippen (FARG). Ett klipp där inget finns att ta bort kopieras bit för bit. Samma
indata ger samma utdata: inget slumpas, och x264 är deterministisk. Efterarbetet heter EFTERARBETE (namn och version, som
filmregistrets klipp säger det). Efteråt avkodas utfilen och jämförs med indata (jamfor): utanför de ändrade bildpunkterna
är den indata (utanfor: medel, största och andelen över 4 steg i Y, U och V; 0 när kodningen är utan förlust), färgmärkningen ska vara
densamma (farg), och kortKvar säger hur många bildpunkter med kortets kännetecken som är kvar där ett borttaget kort låg
(största i en ruta, vilken ruta, summan, och hur många som fanns i indata). Utmappen (kommandot med klipp.json) får klippen
med samma namn och klipp.json, originalregistrets rader med vad som togs bort, vad som skyddades, filtens ursprung och
de talen.
"""
import argparse
import gc
import json
import os
import re
import shutil
import subprocess
import tempfile
import warnings
from pathlib import Path

import cv2
import numpy as np

ROT = next(p for p in Path(__file__).resolve().parents if (p / 'filmen/efterarbete/kortplatser-i-bilden.ts').exists())
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
# Färgen som klippen är märkta med (BT.709 i begränsat omfång): sägs om de råa rutorna som kodaren får, så att FFmpeg
# inte tar dem för BT.601 och räknar om hela bilden till BT.709 (version 1 gjorde det: allt i bilden fick en annan färg,
# filtens grönt 2, 172, 50 blev 13, 196, 51, och märkningen tappade överföring och primärfärger; Jakob 2026-12-02,
# anteckning 342: "varför grönheten är annorlunda").
FARG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
# En kodning för mellanstegens klipp (tom-slask och utan-liggande-kort; bara den utskurna webm-filen spelas i en
# webbläsare): H.264 utan förlust (kvantisering 0) i yuv444p, full färgupplösning, och BT.709 som originalen. Varje
# kodning med förlust i yuv420p blandade luckornas grönt i tyget bredvid (grönt över rött och blått i skjortans skugga 5
# i originalet, 9–17 efter tom-slask och 11–20 efter version 1, uppmätt av utskärningen 2026-12-02); nu får nästa steg
# exakt de bildpunkter som skrevs. Inga scenbyten, och sista rutan en nyckelruta som i dela-personfilm.py, så att skarven
# mot nästa klipp kan visas exakt. Filerna blir flera gånger större; de ligger utanför Git.
KODNING = ['-c:v', 'libx264', '-pix_fmt', 'yuv444p', '-qp', '0', '-preset', 'medium',
           '-x264-params', 'scenecut=0', '-threads', '2', *FARG, '-movflags', '+faststart', '-an']

# Gränserna, i bildpunkter vid 1280 x 720 och färgsteg av 255.
LETA = 12          # hur långt från dockans kort filmens kort får ligga
SKARVSTEG = 1      # bakgrundens skillnad mellan två rutor (medianen) som betyder ett nytt ljus: ett nytt Runway-original
                   # eller ett hopp i ljuset inom ett (annars 0; 16-kortsrundan har fyra: 432, 743, 1128 och 1421)
SKUGGA_MIN = 0.38  # mörkare än så över ett kort är en ärm, inte en skugga (ärmen över det vita kortet: 0,23–0,31)
SKUGGA_FILT = 0.2  # och över filten, där färgen skiljer skuggan (grön) från ärmen (grå)
PROVER = 40        # högst så många rutor i en median
BRUS = 10          # så mycket av rutans eget brus följer med till filten
ANDRAD = 0.02      # en bildpunkt med mindre vikt än så skrivs inte om
# som filmregistrets klipp säger efterarbetet (lagret/filmregister.ts); version 2: färgen orörd utanför korten, kortets
# kännetecken bort också i skugga och vid handen, filten under i rutans eget ljus runt kortet; version 3: den röda ryggen
# bort också under den vilande handen, och filten där kortet låg aldrig ljusare än filten runt om (en ljus ruta i
# handens skugga)
EFTERARBETE = {'namn': 'utan-liggande-kort', 'version': 3}

warnings.filterwarnings('ignore', category=RuntimeWarning)


# ── Registret ────────────────────────────────────────────────────────────────

def kort_ur(lage):
    if not isinstance(lage, dict):
        return None
    if isinstance(lage.get('paFilten'), list):
        return list(lage['paFilten'])
    d = lage.get('dockansBordslage')
    if isinstance(d, dict) and isinstance(d.get('paFilten'), list):
        return list(d['paFilten'])
    return None


def hanterat(rorelse):
    """Det liggande kort klippet självt tar i: vändningen vänder D.C2, rättningen rättar sitt kort."""
    r = (rorelse or '').lower()
    m = re.search(r'ratta-p(\d)c(\d)', r)
    if m:
        return {f'P{m[1]}.C{m[2]}'}
    return {'D.C2'} if 'vand-eget' in r else set()


def startkort(rad):
    """Kortet vid ankaret raden börjar i (det första i skrivningens kedja, eller fore.ankare): A3PnCm är Pn.Cm och A3DCm
    är D.Cm; None vid ett ankare utan kort (A2M, A2.3, A1, A1S, A1V …)."""
    kedja = re.search(r'(\S+(?:>\S+)+)$', rad.get('skrivs') or '')
    ankare = kedja[1].split('>')[0] if kedja else str((rad.get('fore') or {}).get('ankare') or rad.get('franAnkare') or '')
    m = re.fullmatch(r'A3P(\d)C(\d+)', ankare) or re.fullmatch(r'A3(D)C(\d+)', ankare)
    if not m:
        return None
    return f'D.C{m[2]}' if m[1] == 'D' else f'P{m[1]}.C{m[2]}'


def ar_insamling(rad):
    r = (rad.get('rorelse') or rad.get('familj') or '').lower()
    ankare = [str((rad.get('fore') or {}).get('ankare', '')), str((rad.get('efter') or {}).get('ankare', '')),
              str(rad.get('franAnkare', '')), str(rad.get('tillAnkare', ''))]
    return 'kort-in' in r or any(a.startswith('upptag') for a in ankare)


def las_serie(klippfil):
    """En series register (klipp.json bredvid klippen) som rader i spelordning (las_rader)."""
    reg = json.loads(Path(klippfil).read_text(encoding='utf-8-sig'))
    rader = reg.get('klipp')
    if not isinstance(rader, list) or not rader:
        raise ValueError(f'{klippfil} har ingen lista med klipp.')
    return reg, las_rader(rader, reg.get('underlag'))


def las_rader(rader, underlag=None):
    """Raderna i spelordning: vad som ligger före och efter, vad som är eget, vad som tas bort, vad som är utanför. Både en
    series register och filmregistrets klipprader (fältet fil är då radens id)."""
    serie, efter_forra = [], None
    for i, rad in enumerate(rader):
        rorelse = rad.get('rorelse') or rad.get('familj') or ''
        fore = kort_ur(rad.get('fore'))
        if fore is None:
            krav = (rad.get('kravFore') or {}).get('paBordet')
            fore = list(krav) if isinstance(krav, list) else list(efter_forra or [])
        efter = kort_ur(rad.get('efter'))
        if efter is None:
            nasta = kort_ur(rader[i + 1].get('fore')) if i + 1 < len(rader) else None
            krav = (rad.get('lageEfter') or {}).get('paBordet')
            efter = nasta if nasta is not None else (list(krav) if isinstance(krav, list) else list(fore))
        # Ett kort hör till filmen från det att det delas ut tills handen har nått nästa ankare: klippet behåller det det
        # själv lägger eller tar i, och kortet vid ankaret det börjar i (TILLBAKA A3P3C2>A2M behåller P3.C2).
        varfor = {kid: 'eget' for kid in (set(efter) - set(fore)) | (hanterat(rorelse) & set(fore))}
        start = startkort(rad)
        if start in fore and start not in varfor:
            varfor[start] = 'startankaret'
        egna = set(varfor)
        serie.append({
            'nr': i, 'rad': rad, 'fil': rad.get('fil') or rad.get('klipp'), 'rorelse': rorelse,
            'fore': list(fore), 'efter': list(efter), 'egna': sorted(egna), 'gamla': sorted(set(fore) - egna),
            'behalls': dict(sorted(varfor.items())),
            'utanfor': ar_insamling(rad), 'kalla': rad.get('ursprungsfilm') or rad.get('kallfilm') or underlag,
        })
        efter_forra = efter
    return serie


def valda(serie, val):
    """--klipp: '001-017' (filnamnens nummer, båda med) eller namnens början med komma; utan val alla."""
    if not val:
        return {k['nr'] for k in serie}
    m = re.fullmatch(r'(\d+)-(\d+)', val)
    if m:
        lo, hi = int(m[1]), int(m[2])
        return {k['nr'] for k in serie if (n := re.match(r'\d+', k['fil'])) and lo <= int(n[0]) <= hi}
    return {k['nr'] for k in serie if any(k['fil'].startswith(n) for n in val.split(','))}


# ── Bilden: avkodning, färg och kodning ────────────────────────────────────────

def probe(fil, falt):
    r = subprocess.run([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', f'stream={falt}',
                        '-of', 'csv=p=0', str(fil)], capture_output=True, text=True, stdin=subprocess.DEVNULL)
    return r.stdout.strip().split(',')


def avkoda(fil, w, h):
    """Klippets rutor som Y, U och V i full upplösning (yuv444p): ett klipp i yuv444p (KODNING) exakt som det skrevs, ett i
    yuv420p (originalen, snittet) med färgen uppskalad en gång av FFmpeg."""
    p = subprocess.Popen([FFMPEG, '-v', 'error', '-nostdin', '-i', str(fil), '-f', 'rawvideo', '-pix_fmt', 'yuv444p',
                          '-'], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL)
    n, wh = w * h * 3, w * h
    try:
        while True:
            b = p.stdout.read(n)
            if len(b) < n:
                break
            a = np.frombuffer(b, np.uint8)
            yield a[:wh].reshape(h, w), a[wh:2 * wh].reshape(h, w), a[2 * wh:].reshape(h, w)
    finally:
        p.stdout.close()
        if p.wait() != 0:
            raise RuntimeError(f'{fil} gick inte att avkoda.')


# BT.709 i begränsat omfång, som klippen är märkta.
KR, KB = 0.2126, 0.0722
KG = 1 - KR - KB


def rgb_ur(y, u, v, ram):
    """Ett utsnitt (x0, y0, x1, y1) av en ruta i yuv444p (avkoda) som RGB i flyttal 0..255."""
    x0, y0, x1, y1 = ram
    yy = (y[y0:y1, x0:x1].astype(np.float32) - 16) * (255 / 219)
    uu = (u[y0:y1, x0:x1].astype(np.float32) - 128) * (255 / 224)
    vv = (v[y0:y1, x0:x1].astype(np.float32) - 128) * (255 / 224)
    r = yy + 2 * (1 - KR) * vv
    b = yy + 2 * (1 - KB) * uu
    g = (yy - KR * r - KB * b) / KG
    return np.clip(np.stack([r, g, b], -1), 0, 255)


def yuv_ur(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    yy = KR * r + KG * g + KB * b
    return yy * (219 / 255) + 16, (b - yy) / (2 * (1 - KB)) * (224 / 255) + 128, (r - yy) / (2 * (1 - KR)) * (224 / 255) + 128


def skriv_in(y, u, v, ram, ut_rgb, vikt):
    """Lägger in de ändrade bildpunkterna (vikt > ANDRAD) i rutans plan; allt annat står kvar bit för bit."""
    andrad = vikt > ANDRAD
    if not andrad.any():
        return y, u, v, 0
    x0, y0, x1, y1 = ram
    y, u, v = y.copy(), u.copy(), v.copy()
    # (full färgupplösning: varje ändrad bildpunkt får sin egen färg, och ingen oändrad grannes färg blandas in)
    for plan, ny in zip((y, u, v), yuv_ur(ut_rgb)):
        plan[y0:y1, x0:x1] = np.where(andrad, np.clip(np.rint(ny), 0, 255), plan[y0:y1, x0:x1]).astype(np.uint8)
    return y, u, v, int(andrad.sum())


def farg(fil):
    """Filens färgmärkning: omfång, matris, överföring och primärfärger."""
    return probe(fil, 'color_range,color_space,color_transfer,color_primaries')


class Kodare:
    """Kodar råa rutor (yuv444p, märkta som klippen: FARG) med KODNING, utan förlust."""
    def __init__(self, ut, w, h, fps, antal):
        self.ut, self.antal = Path(ut), 0
        self.p = subprocess.Popen([FFMPEG, '-v', 'error', '-nostdin', '-f', 'rawvideo', '-pix_fmt', 'yuv444p', *FARG,
                                   '-s', f'{w}x{h}', '-r', fps, '-i', '-', *KODNING,
                                   '-force_key_frames', f'expr:gte(n,{antal - 1})', '-y', str(ut)], stdin=subprocess.PIPE)

    def skriv(self, y, u, v):
        self.p.stdin.write(y.tobytes() + u.tobytes() + v.tobytes())
        self.antal += 1

    def stang(self):
        self.p.stdin.close()
        if self.p.wait() != 0:
            raise RuntimeError(f'{self.ut} gick inte att koda.')


# ── Kortplatserna ──────────────────────────────────────────────────────────────

def kortplatser(docka, bredd):
    r = subprocess.run(['node', str(ROT / 'filmen/efterarbete/kortplatser-i-bilden.ts'), docka, '--bredd', str(bredd)],
                       capture_output=True, cwd=ROT, stdin=subprocess.DEVNULL)
    if r.returncode != 0:
        raise RuntimeError('Kortplatserna gick inte att läsa: ' + r.stderr.decode('utf-8', 'replace'))
    return json.loads(r.stdout.decode('utf-8'))


def polygon(punkter, form, ram):
    """En fylld kontur i utsnittets bildpunkter."""
    m = np.zeros(form, np.uint8)
    p = np.array([[(x - ram[0]) * 16, (y - ram[1]) * 16] for x, y in punkter], np.int32)
    cv2.fillPoly(m, [cv2.convexHull(p)], 1, lineType=cv2.LINE_8, shift=4)
    return m.astype(bool)


def vidga(m, r):
    if r <= 0:
        return m.copy()
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.dilate(m.astype(np.uint8), k).astype(bool)


def ruta_om(m, kant=0, form=None):
    """Den minsta rutan (y0, y1, x0, x1) runt m, vidgad kant."""
    ys, xs = np.nonzero(m)
    if len(ys) == 0:
        return None
    h, w = form or m.shape
    return max(0, ys.min() - kant), min(h, ys.max() + 1 + kant), max(0, xs.min() - kant), min(w, xs.max() + 1 + kant)


# ── Kärnan ─────────────────────────────────────────────────────────────────────

def lum(a):
    return a[..., 0] * KR + a[..., 1] * KG + a[..., 2] * KB


def ar_hand(p):
    """Det som aldrig är bordet: hud och den mörka ärmen (räknas bort ur medianerna)."""
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    rod_rygg = (r > 110) & (g < 85) & (b < 100) & (r - g > 80)
    # (huden har grönt över blått; den röda ryggens rosa och vita kant har dem lika och räknades annars som hud, fick
    # inget stilla läge och låg kvar som en tunn rand)
    hud = (r > g + 12) & (g > b + 4) & (r - g < 110) & (r > 70) & ~rod_rygg
    mx, mn = p.max(-1), p.min(-1)
    return hud | ((mx < 105) & (mx - mn < 40))


def ar_filt(p):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return (g > r + 25) & (g > b + 25)


def percentil(v, godta, andel):
    """Percentilen `andel` (närmast under) per bildpunkt av de godtagna värdena v (T x H x W), sorterat i ett svep; inf där
    inget godtogs."""
    s = np.sort(np.where(godta, v, np.inf), axis=0)
    n = godta.sum(0)
    i = np.clip(np.floor(andel / 100 * (n - 1)).astype(np.int64), 0, max(0, len(v) - 1))
    return np.where(n > 0, np.take_along_axis(s, i[None], 0)[0], np.inf)


def median(x, godta):
    """Medianen per bildpunkt och färg av de godtagna proverna x (T x H x W x 3), sorterat i ett svep; NaN där inget godtogs."""
    s = np.sort(np.where(godta[..., None], x, np.inf), axis=0)
    n = godta.sum(0)
    lo = np.clip((n - 1) // 2, 0, None)[None, ..., None].repeat(x.shape[-1], -1)
    hi = np.clip(n // 2, 0, None)[None, ..., None].repeat(x.shape[-1], -1)
    m = (np.take_along_axis(s, lo, 0)[0] + np.take_along_axis(s, np.minimum(hi, len(x) - 1), 0)[0]) / 2
    return np.where((n > 0)[..., None], m, np.nan)


def ljusare_delen(x, godta, andel=70):
    """Medianen av de godtagna prover som är minst så ljusa som deras percentil `andel`: en skugga gör bara mörkare, och
    där händerna ofta är (vid dealerns egna kort och vid bytet) ligger deras skugga över mer än halva tiden."""
    l = lum(x)
    return median(x, godta & (l >= percentil(l, godta, andel)[None]))


def stilla_lage(prover):
    """Bordets stilla läge ur prover (T x H x W x 3): utan hud och ärm, utan det som ligger långt från medianen (ett kort
    eller en hand i rörelse), och av resten den ljusaste delen (utan skuggor). Giltig där minst en sjättedel räknades."""
    x = prover.astype(np.float32)
    # (det som har hudens ton men står stilla i nästan alla prover är ingen hand: den röda ryggens rosa och vita kant,
    # som annars aldrig fick något stilla läge och låg kvar som en tunn rand)
    hand = ar_hand(x)
    godta0 = ~hand | ((hand.mean(0) > 0.8) & (lum(x).std(0) < 6))[None]
    med0 = np.nan_to_num(median(x, godta0))
    godta = godta0 & (np.linalg.norm(x - med0[None], axis=-1) < 30 + 0.15 * np.linalg.norm(med0, axis=-1)[None])
    minst = max(3, len(prover) // 6)
    giltig = godta.sum(0) >= minst
    # (en kortkant som filmen flyttar en bildpunkt fram och tillbaka ligger långt från sin median i varje prov: där räknas
    # alla prover utan hud och ärm, så att kanten också får ett stilla läge och tas bort)
    reserv = ~giltig & (godta0.sum(0) >= minst)
    med = np.where(reserv[..., None], np.nan_to_num(ljusare_delen(x, godta0)), np.nan_to_num(ljusare_delen(x, godta)))
    giltig |= reserv
    return np.where(giltig[..., None], med, 0).astype(np.float32), giltig


def tom_filt(prover):
    """Den tomma filten ur prover: bara filtgrönt räknas, och av det den ljusaste delen (skuggorna räknas bort)."""
    x = prover.astype(np.float32)
    godta = ar_filt(x)
    giltig = godta.sum(0) >= 3
    med = ljusare_delen(x, godta)
    return np.where(giltig[..., None], np.nan_to_num(med), 0).astype(np.float32), giltig


def forskjut(a, dy, dx):
    """a flyttad (dy, dx) bildpunkter, kanten upprepad."""
    h, w = a.shape[:2]
    return a[np.clip(np.arange(h) - dy, 0, h - 1)][:, np.clip(np.arange(w) - dx, 0, w - 1)]


SKIFT = [(dy, dx) for dy in (0, -1, 1) for dx in (0, -1, 1)]  # den oförskjutna först


def forbered(S):
    """S flyttad en bildpunkt åt alla håll, med det bakgrund behöver om varje: räknas en gång per klipp."""
    ut = []
    for dy, dx in SKIFT:
        Sf = forskjut(S, dy, dx) if (dy or dx) else S
        ut.append((dy, dx, Sf, np.maximum((Sf * Sf).sum(-1), 1.0), np.linalg.norm(Sf, axis=-1)))
    return ut


def bakgrund(I, S):
    """Hur säkert varje bildpunkt i I visar bordets stilla läge S (0..1), skuggfaktorn s och den förskjutning av S (en
    bildpunkt åt alla håll) som passar bäst. S kan vara förberett (forbered)."""
    F = S if isinstance(S, list) else forbered(S)
    bast_r = np.full(I.shape[:2], np.inf, np.float32)
    bast_s = np.ones(I.shape[:2], np.float32)
    bast_S = F[0][2]
    for dy, dx, Sf, SS, nS in F:
        s = (I * Sf).sum(-1) / SS
        r = np.linalg.norm(I - s[..., None] * Sf, axis=-1) / (8 + 0.03 * s * nS)
        r = r + 0.15 * (abs(dy) + abs(dx))  # den oförskjutna föredras
        b = r < bast_r
        bast_r = np.where(b, r, bast_r)
        bast_s = np.where(b, s, bast_s)
        bast_S = np.where(b[..., None], Sf, bast_S)
    likhet = np.clip(2.0 - bast_r, 0, 1)
    # (på filten skiljer färgen en skugga från ärmen, så där får skuggan vara djupare: SKUGGA_FILT)
    minst = np.where(ar_filt(bast_S), SKUGGA_FILT, SKUGGA_MIN)
    ljus = np.clip((bast_s - (minst - 0.04)) / 0.08, 0, 1) * np.clip((1.4 - bast_s) / 0.1, 0, 1)
    return likhet * ljus, bast_s, bast_S


def slutna(bg, omrade):
    """De delar av bakgrunden som inte når ut till filten utanför omrade (eller till utsnittets kant)."""
    n, etiketter = cv2.connectedComponents(bg.astype(np.uint8), connectivity=4)
    ute = vidga(~omrade, 1) & bg
    ute[[0, -1], :] |= bg[[0, -1], :]
    ute[:, [0, -1]] |= bg[:, [0, -1]]
    nar = np.zeros(n, bool)
    nar[np.unique(etiketter[ute])] = True
    nar[0] = True
    return ~nar[etiketter] & bg


def ljusets_drift(I, S, kortvikt, omrade):
    """Hur rutans ljus har glidit sedan S mättes: per färg på filten (medianen av I/S där filten syns utan något framför)
    och på korten (skuggfaktorns median där de syns). Ett vitt kort följer inte filtens färgglidning, så filten under ett
    borttaget kort får filtens drift och kortets skugga i förhållande till kortets eget ljus. None där för lite syns."""
    bg, s, _ = bakgrund(I, S)
    S = S[0][2] if isinstance(S, list) else S
    filt = omrade & (kortvikt < 0.05) & (bg > 0.9) & ar_filt(S)
    kort = omrade & (kortvikt > 0.7) & (bg > 0.9) & (s > 0.6) & (s < 1.3)
    f = np.median((I[filt] + 1) / (S[filt] + 1), axis=0) if filt.sum() > 200 else None
    k = float(np.median(s[kort])) if kort.sum() > 200 else None
    return f, k


def jamn_drift(varden, standard, grupper):
    """Driften ruta för ruta, där den saknas den närmaste, utjämnad över fem rutor (median) så att den inte darrar; bara
    inom samma original (grupper), eftersom driften räknas mot originalets eget bord."""
    n, ut = len(varden), []
    for i in range(n):
        samma = [j for j in range(n) if grupper[j] == grupper[i]]
        kand = [j for j in samma if varden[j] is not None]
        if not kand:
            ut.append(np.asarray(standard, np.float32))
            continue
        fyll = lambda j: np.asarray(varden[j] if varden[j] is not None else varden[min(kand, key=lambda q: abs(q - j))], np.float32)
        ut.append(np.median(np.stack([fyll(j) for j in samma if abs(j - i) <= 2]), axis=0))
    return ut


def kortspar(p):
    """Spårkortets kännetecken i en bildpunkt, också blandade i filten och i skugga: ramens turkos, märkets rosa och det
    vita blandat med filtens grönt (blått över halva grönt, rött under tre fjärdedelar av grönt och blått minst tio över
    rött), och märkets rosa (rött och blått över grönt). Inget annat i bilden har dem: filten har blått under en tredjedel
    av grönt, huden rött över grönt, ärmen och skuggan är grå och kortryggen röd utan blått."""
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return ((b > 0.5 * g) & (r < 0.75 * g) & (b > r + 10) & (g > 30)) | ((r > g + 30) & (b > g + 20) & (b > 0.6 * r))


RING = 10          # så långt runt ett borttaget kort filten i rutan säger hur filten under ska se ut (bildpunkter)


def ta_bort_ruta(I, S, E, kortvikt, omrade, skydd, filtdrift=1.0, kortljus=1.0):
    """Kärnan för en ruta. I: rutan, S: bordets stilla läge med korten som ska bort, E: tom filt i samma ljus,
    kortvikt: hur mycket S är kort och inte filt (0..1), omrade: där kort får tas bort, skydd: klippets eget kort där det
    ligger (rörs inte), filtdrift och kortljus: ljusets drift sedan S mättes (ljusets_drift), bara där ingen filt syns
    runt kortet. Ger utbilden och vikten per bildpunkt (0: rutan som den är, över ANDRAD: utbildens punkt skrivs)."""
    bg, s, Sj = bakgrund(I, S)
    S = S[0][2] if isinstance(S, list) else S
    likhet = bg
    # Kortets egna färger där bordet har samma färg (ramen och märket inom två bildpunkter): kortet, också där filmens
    # kortkant har flyttat sig mer än en bildpunkt sedan S mättes.
    kfI, kfS = kortfarg(I), kortfarg(S)
    samma = ((kfI == 1) & (kfS == 1)) | ((kfI == 4) & vidga(kfS == 4, 1))
    for c in (2, 3):
        samma |= (kfI == c) & vidga(kfS == c, 2)
    bg = np.where(omrade, np.maximum(bg, samma.astype(np.float32)), 0)
    fot = kortvikt > 0.05  # det borttagna kortets yta i S, med dess mjuka kant och skugga
    framfor = omrade & (bg < 0.5)
    framfor &= cv2.morphologyEx(framfor.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)
    # Ett kort i rörelse: rött eller rosa där bordet inte har det (ryggen på kortet i handen), eller vitt och turkos där
    # bordet inte har det (framsidan), med sin kant tre bildpunkter ut. Kanten över ett äldre vitt kort ser annars ut som bordet.
    rorligt = (((kfI == 3) | (kfI == 4)) & ~vidga((kfS == 3) | (kfS == 4), 2)) | (((kfI == 1) | (kfI == 2)) & ~vidga((kfS == 1) | (kfS == 2), 3))
    rorligt = vidga(rorligt, 3) & omrade
    # Det borttagna kortets kännetecken (kortspar) där bordet har kortet: kortet, också i en skugga som är så djup att den
    # annars räknas som ärmen och intill handen, där kortets kant och märke låg kvar svagt (Jakob 2026-12-02, anteckning 344:
    # "man ser lite av det turkosa och pricken").
    # (och kortets rena vita, utan hudens röda ton, där bordet har kortet: dess kant som filmen har flyttat en bildpunkt; och
    # den röda ryggen, också i handens skugga, där bordet har den: rött med grönt och blått lika, vilket huden och naglarna
    # inte har, de har grönt över blått eller ljust rosa; den låg annars kvar under den vilande handen, beslutsserien)
    vitt_kort = (I.min(-1) > 150) & (I.max(-1) - I.min(-1) < 35)
    r_, g_, b_ = I[..., 0], I[..., 1], I[..., 2]
    rod = (r_ > g_ + 40) & (r_ > b_ + 30) & (g_ < b_ + 12) & (g_ < 0.6 * r_) & vidga(kfS == 4, 2)
    spar = (kortspar(I) | vitt_kort | rod) & vidga(fot, 1) & vidga(kortspar(S) | (kfS > 0), 2) & omrade & ~rorligt & ~skydd
    framfor |= rorligt
    framfor |= slutna(omrade & ~framfor, omrade)
    framfor = (framfor & ~spar) | skydd
    vikt = np.where(omrade & ~skydd & ~framfor, bg * kortvikt, 0).astype(np.float32)
    # skuggfaktorn utjämnad över det som säkert är bordet, så att en blandad kantpunkt får grannarnas
    w = np.where(framfor, 0, likhet).astype(np.float32)
    tack = cv2.blur(w, (5, 5))
    s_sl = np.where(tack > 0.05, cv2.blur((np.clip(s, 0, 1.5) * w).astype(np.float32), (5, 5)) / np.maximum(tack, 1e-3), s)
    # Filten under kortet: E gånger ljuset nu mot när S mättes, L. L tas ur filten runt kortet (ringen, RING bildpunkter ut:
    # filt utan kort och utan något framför, också i skugga), rutan mot E, utbrett in under kortet (normaliserad faltning),
    # så att filten där kortet låg har ljuset runt omkring och aldrig blir en ljusare eller mörkare ruta (en arm som skuggar
    # platsen i varje ruta, beslutsserien). Skuggan inuti kommer ur kortet: dess skuggfaktor mot skuggfaktorn i kortets kant
    # där ringen möter den, utbredd på samma sätt (en hand som skuggar mitt på kortet skuggar filten där, och ett kort som är
    # ljusare än filten runt om ger ingen ljus ruta). Utan ring ljusets drift i hela rutan, som förut.
    # (ringen är det som har filtens gröna ton i rutan, också i en djup skugga, som har en annan ton än S gånger
    # skuggfaktorn och räknas som framför; men inte handens kant mot filten. Under en vilande hand var den annars tom, och
    # filten där kortet låg blev ljusare än skuggan runt om)
    filtton = (g_ > 1.4 * np.maximum(r_, b_) + 4) & (g_ > 12)
    ring = omrade & ~fot & vidga(fot, RING) & filtton & ~vidga(rorligt | skydd | (framfor & ~filtton), 2)
    kort = fot & (kortvikt > 0.6) & ~framfor & (likhet > 0.5)
    if ring.sum() >= 30:
        Lring = (I + 1) / (E + 1)
        L = utjamna(Lring, ring, (2, 5, 12, 30))
        grans = kort & vidga(ring, 3)
        mot = ring & vidga(kort, 3)
        if grans.sum() >= 10 and mot.sum() >= 10:
            # (c: filtens ljus mot kortets skuggfaktor där de möts, bildpunkt mot bildpunkt, utbrett; på kortet blir L
            # skuggfaktorn gånger c, och båda slagen av prov bres ut tillsammans. Det mörkaste av det och filten runt om
            # gäller: filmmodellen lät ibland handens skugga falla på filten men inte på det vita kortet, och kortets ljus
            # gav då en ljus ruta i skuggan, beslutsserien vid plats 4)
            s_vid = utjamna(np.clip(s, 0, 1.5)[..., None], grans, (1.5, 3))[..., 0]
            c = utjamna(Lring / np.maximum(s_vid, 0.2)[..., None], mot, (3, 8, 20, 50))
            prov = np.where(ring[..., None], Lring, np.clip(s, 0, 1.5)[..., None] * c).astype(np.float32)
            L = np.minimum(L, utjamna(prov, ring | kort, (1.0, 4, 10, 30)))
        filt_nu = E * L
    else:
        filt_nu = s_sl[..., None] * E * (np.asarray(filtdrift, np.float32) / max(kortljus, 1e-3))
    # (rutans eget brus följer med där S är filt, kortets skugga och kant; på kortet självt är skillnaden mot S kortets
    # egen (märket, ramen) och låg kvar som en svag prick och rand: där bär E filtens korn)
    ny = filt_nu + (likhet * (kortvikt < 0.5))[..., None] * np.clip(I - s[..., None] * Sj, -BRUS, BRUS)
    # Kortets vita som är kvar i dess kant (ljusare än filten, med filtens grönt i): kortet.
    vitt = (lum(I) > lum(filt_nu) + 12) & (I[..., 2] > 0.38 * I[..., 1]) & (I[..., 0] < 0.75 * I[..., 1])
    vikt = np.where((spar | (vitt & vidga(fot, 1) & omrade & ~framfor)) & ~skydd, 1, vikt).astype(np.float32)
    O = I + vikt[..., None] * (ny - I)
    # Handens kant mot kortet: en bildpunkt där handen (eller ärmen) och kortet är blandade får filten i stället för kortets
    # del. Bildpunkten ses som handens färg (huden och ärmen utanför kortet) blandad med kortets färg i rutans ljus; kortets
    # andel byts mot filten. Bara i den yttersta bildpunkten mot det som tas bort: längre in i en hand som är suddig av farten
    # gick handens färger inte att skilja från kortets (en hand och en ärm intill varandra gav fel färg, och fingrar blev
    # gröna), och personen rörs aldrig. Ren hand (andel under en tiondel kort) rörs inte. Bara över kortets vita framsida:
    # den röda ryggen har nästan hudens ton.
    tas = vikt > 0.5
    kant = framfor & ~skydd & ~rorligt & (kortvikt > 0.3) & vidga((kfS == 1) | (kfS == 2), 2) & ~vidga(kfS == 4, 2) & vidga(tas, 1)
    if kant.any() and tas.sum() >= 10:
        hand = framfor & ~skydd & ~rorligt & (kortvikt < 0.1) & vidga(fot, 20) & ar_hand(I)
        if hand.sum() >= 10:
            Hf = utjamna(I, hand, (2, 5, 10, 20))
            s_n = utjamna(np.where(tas, s_sl, 1)[..., None], tas & (likhet > 0.5), (2, 5, 10))[..., 0]
            C = s_n[..., None] * Sj
            d = Hf - C
            dd = (d * d).sum(-1)
            andel = np.clip(((I - C) * d).sum(-1) / np.maximum(dd, 1), 0, 1)
            # (mjukt: andelen jämnad över grannarna inom kanten, så att det inte blir prickar, och säkerheten efter hur nära
            # linjen mellan handen och kortet bildpunkten ligger: handens egen skugga eller ett annat finger är ingen
            # blandning med kortet)
            ku = kant & (dd > 3600)
            wk = cv2.blur(ku.astype(np.float32), (5, 5))
            andel = np.where(ku, cv2.blur(np.where(ku, andel, 0).astype(np.float32), (5, 5)) / np.maximum(wk, 1e-3), 1)
            fran_linjen = np.linalg.norm(I - C - andel[..., None] * d, axis=-1)
            saker = np.clip(1 - (fran_linjen - 20 - 0.1 * np.sqrt(dd)) / 20, 0, 1)
            del_kort = np.where(ku, (1 - andel) * saker * np.clip((0.95 - andel) / 0.1, 0, 1), 0).astype(np.float32)
            blandad = del_kort > ANDRAD
            O = np.where(blandad[..., None], I + del_kort[..., None] * (ny - C), O)
            vikt = np.where(blandad, np.maximum(vikt, del_kort), vikt).astype(np.float32)
    return np.clip(O, 0, 255), vikt


def utjamna(v, m, sigmor):
    """v utjämnad över bildpunkterna i m (normaliserad faltning), med den minsta skala som räcker på varje ställe."""
    w = m.astype(np.float32)
    ut = np.zeros(v.shape, np.float32)
    fyllt = np.zeros(m.shape, bool)
    for sig in sigmor:
        wb = cv2.GaussianBlur(w, (0, 0), sig)
        vb = np.stack([cv2.GaussianBlur(np.where(m, v[..., c], 0).astype(np.float32), (0, 0), sig) for c in range(v.shape[-1])], -1)
        ny = ~fyllt & (wb > 0.02)
        ut[ny] = (vb / np.maximum(wb, 1e-6)[..., None])[ny]
        fyllt |= ny
    if (~fyllt).any() and m.any():
        ut[~fyllt] = np.median(v[m], axis=0)
    return ut


def lokalt_ljus(S, E, giltig):
    """Filten i bordets ljus där S mättes. Ur E tas bara kornet (E delat med sitt eget utjämnade ljus); ljuset tas ur S,
    där S är filt utan kort inom fyra bildpunkter, utjämnat och utbrett in under korten. En hand som ofta var över platsen
    innan kortet landade (dealerns egna kort ligger där han byter hand) lämnar då ingen mörk fläck i filten, och filten ur
    ett annat original får originalets ljus."""
    ring = giltig & ar_filt(S) & ar_filt(E) & ~vidga(giltig & ~ar_filt(S), 4)
    if ring.sum() < 50:
        return E
    # (kornet är filtens eget, några procent; det som skiljer mer är en skuggkant som låg kvar i E och syntes som en fjäder)
    korn = np.clip((E + 1) / (utjamna(E, giltig & ar_filt(E), (1.5, 6)) + 1), 0.97, 1.03)
    # (filt i S som är tydligt mörkare än filten omkring är en skugga som låg kvar större delen av fönstret: den räknas inte)
    grov = utjamna(S, ring, (20, 60))
    ring &= lum(S) > 0.88 * lum(grov)
    return korn * utjamna(S, ring, (6, 20, 60))


def kortvikt(S, E):
    """Hur mycket bordets stilla läge är kort och inte filt (0..1): skillnaden mot tom filt, vidgad två bildpunkter
    (kortets mjuka kant och skugga) och mjukt mot kanten; bara vid kort, högst tre bildpunkter från det i S som inte är
    filtgrönt. Filt i S byts aldrig mot filt ur en annan tid (där en skugga låg kvar blev det annars en ljus fläck)."""
    kv = np.clip((np.linalg.norm(S - E, axis=-1) - 5) / 8, 0, 1).astype(np.float32)
    kv *= vidga(~ar_filt(S) & (kv > 0), 3)
    return cv2.GaussianBlur(cv2.dilate(kv, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (5, 5), 1.0)


def kortfarg(p):
    """Kortets färger (vitt 1, turkos ram 2, rosa märke 3, röd rygg 4; 0 annat), för måttet på vad som är kvar."""
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    mx, mn = p.max(-1), p.min(-1)
    return np.select([(mn > 150) & (mx - mn < 60), (b > 110) & (g > 110) & (r < g - 40),
                      (r > 120) & (b > g + 30) & (r > g + 50), (r > 110) & (g < 85) & (b < 100) & (r - g > 60)], [1, 2, 3, 4], 0)


def passa_kort(mask0, D, steg=8):
    """Kortets kontur flyttad (högst steg bildpunkter), vriden och skalad så att den bäst täcker skillnaden D."""
    rr = ruta_om(mask0 | D, steg + 6)
    if rr is None:
        return mask0
    y0, y1, x0, x1 = rr
    m0, Dc = mask0[y0:y1, x0:x1], D[y0:y1, x0:x1]
    kontur, _ = cv2.findContours(m0.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not kontur:
        return mask0
    pts = max(kontur, key=cv2.contourArea).reshape(-1, 2).astype(np.float64)
    c0 = pts.mean(0)
    Df = Dc.astype(np.float32)
    bast, bastm = -np.inf, m0
    for vrid in (-4, -2, 0, 2, 4):
        for skala in (0.9, 0.95, 1.0, 1.04):
            c, s_ = np.cos(np.radians(vrid)), np.sin(np.radians(vrid))
            p = pts - c0
            p = np.stack([c * p[:, 0] - s_ * p[:, 1], s_ * p[:, 0] + c * p[:, 1]], 1) * skala + c0
            for dy in range(-steg, steg + 1):
                for dx in range(-steg, steg + 1):
                    m = np.zeros(m0.shape, np.uint8)
                    cv2.fillPoly(m, [np.round((p + [dx, dy] + 0.5) * 16).astype(np.int32)], 1, shift=4)
                    mb = m.astype(bool)
                    ring = vidga(mb, 3) & ~mb
                    poang = Df[mb].sum() - 2 * Df[ring].sum() - 0.3 * (~Dc[mb]).sum()
                    if poang > bast:
                        bast, bastm = poang, mb
    ut = np.zeros_like(mask0)
    ut[y0:y1, x0:x1] = bastm
    return ut


# ── Serien ─────────────────────────────────────────────────────────────────────

def bakgrundsprov(y):
    """Bakgrunden i en ruta, väggen överst och bordets främre del, som en arm bara skymmer en liten del av: där syns ett
    nytt ljus (ett nytt Runway-original, eller ett hopp i ljuset inom ett) som ett steg."""
    h, w = y.shape
    return np.concatenate([y[10:110:2, 10:400:2].ravel(), y[10:110:2, w - 400:w - 10:2].ravel(),
                           y[h * 86 // 100:h - 2:2, w // 8:w * 7 // 8:2].ravel()]).astype(np.float32)


class Serie:
    """En serie klipp ur samma kamera: bordets utsnitt för alla rutor i spelordning, ljusets perioder (original),
    kortplatserna och när varje kort landar. Rutorna läses ur seriens klipp (skarvrutan en gång) eller, för gor, ur det
    levererade originalet, där klippen är radernas rutor."""

    def __init__(self, reg, klipp, platser, arbetsmapp, filer=None, original=None, ram=None):
        self.reg, self.klipp = reg, klipp
        forsta = filer[0] if filer else original
        self.w, self.h = (int(v) for v in probe(forsta, 'width,height')[:2])
        self.fps = probe(forsta, 'r_frame_rate')[0]
        if (self.w, self.h) != (platser['bredd'], platser['hojd']):
            raise ValueError(f'{forsta} är {self.w} x {self.h}, kortplatserna {platser["bredd"]} x {platser["hojd"]}.')
        self.kortid = sorted({kid for k in self.klipp for kid in k['fore'] + k['efter']} & set(platser['kort']))
        if ram is None:
            hor = np.array([p for kid in self.kortid for p in platser['kort'][kid]['horn']] or [[0, 0], [2, 2]])
            marg = LETA + 16
            x0 = max(0, int(hor[:, 0].min() - marg) // 2 * 2)
            x1 = min(self.w, (int(hor[:, 0].max() + marg) + 2) // 2 * 2)
            y0 = max(0, int(hor[:, 1].min() - marg) // 2 * 2)
            y1 = min(self.h, (int(hor[:, 1].max() + marg) + 2) // 2 * 2)
            ram = (x0, y0, x1, y1)
        self.ram = tuple(int(v) for v in ram)
        self.form = (self.ram[3] - self.ram[1], self.ram[2] - self.ram[0])
        self.kortmask = {kid: polygon(platser['kort'][kid]['horn'], self.form, self.ram) for kid in self.kortid}
        self.letmask = {kid: vidga(m, LETA) for kid, m in self.kortmask.items()}
        skydd = np.zeros(self.form, bool)
        for kontur in platser['hinder'].values():
            skydd |= polygon(kontur, self.form, self.ram)
        self.hinder = vidga(skydd, 3)
        self.fil_rutor = Path(arbetsmapp) / ('utsnitt.npy' if filer else 'utsnitt-{}-{}-{}-{}.npy'.format(*self.ram))
        if filer:
            self._las_in(filer)
        else:
            self._las_original(Path(original))
        self._tider()

    def _las_in(self, filer):
        """Avkodar varje klipp en gång till bordets utsnitt och bygger tidslinjen. Ett klipp som börjar med föregående
        klipps sista ruta delar den; ett nytt ljus syns som ett steg i bakgrunden (bakgrundsprov)."""
        tak = sum(int(probe(f, 'nb_frames')[0]) for f in filer)
        self.rutor = np.lib.format.open_memmap(self.fil_rutor, mode='w+', dtype=np.uint8, shape=(tak, *self.form, 3))
        self.spann, skarvar = [], []
        t, sista_y, sista_bak = 0, None, None
        for k, fil in zip(self.klipp, filer):
            start = None
            for i, (y, u, v) in enumerate(avkoda(fil, self.w, self.h)):
                bak = bakgrundsprov(y)
                if i == 0 and sista_y is not None and (np.array_equal(y, sista_y) or np.abs(y.astype(np.int16) - sista_y).mean() < 0.5):
                    start = t - 1  # samma ruta som föregående klipps sista
                    continue
                if start is None:
                    start = t
                if sista_bak is not None and np.median(np.abs(bak - sista_bak)) >= SKARVSTEG:
                    skarvar.append(t)
                self.rutor[t] = rgb_ur(y, u, v, self.ram).round().astype(np.uint8)
                t += 1
                sista_y, sista_bak = y.copy(), bak
            if start is None:
                raise ValueError(f'{fil} har inga rutor.')
            self.spann.append((start, t - 1))
        self.rutor.flush()
        self._perioder(t, skarvar)

    def _las_original(self, original):
        """Avkodar originalet en gång till bordets utsnitt, sparat i arbetsmappen med en nyckel (gor återanvänder det för
        nästa klipp ur samma original), och tar klippen som radernas rutor."""
        meta = self.fil_rutor.with_suffix('.json')
        nyckel = {'original': original.name, 'storlek': original.stat().st_size, 'ram': list(self.ram), 'avkodning': 'yuv444p'}
        try:
            m = json.loads(meta.read_text(encoding='utf-8'))
            if m.get('nyckel') == nyckel and self.fil_rutor.exists():
                self.rutor = np.load(self.fil_rutor, mmap_mode='r')
                self._perioder(m['antal'], m['skarvar'])
                self._spann_ur_rader()
                return
        except (OSError, ValueError):
            pass  # (ingen, eller en som en annan körning skriver just nu: görs här också)
        tak = int(probe(original, 'nb_frames')[0])
        self.fil_rutor.parent.mkdir(parents=True, exist_ok=True)
        # (en egen fil per körning: flera klipp ur samma original kan göras samtidigt)
        tmp = self.fil_rutor.with_name(f'{self.fil_rutor.stem}-halv-{os.getpid()}.npy')
        rutor = np.lib.format.open_memmap(tmp, mode='w+', dtype=np.uint8, shape=(tak, *self.form, 3))
        t, sista_bak, skarvar = 0, None, []
        for y, u, v in avkoda(original, self.w, self.h):
            bak = bakgrundsprov(y)
            if sista_bak is not None and np.median(np.abs(bak - sista_bak)) >= SKARVSTEG:
                skarvar.append(t)
            rutor[t] = rgb_ur(y, u, v, self.ram).round().astype(np.uint8)
            t, sista_bak = t + 1, bak
        rutor.flush()
        del rutor
        gc.collect()
        try:
            os.replace(tmp, self.fil_rutor)
            mtmp = meta.with_name(f'{meta.stem}-halv-{os.getpid()}.json')
            mtmp.write_text(json.dumps({'nyckel': nyckel, 'antal': t, 'skarvar': skarvar}), encoding='utf-8')
            os.replace(mtmp, meta)
            self.rutor = np.load(self.fil_rutor, mmap_mode='r')
        except PermissionError:
            # (en annan körning läser originalets utsnitt just nu, Windows låter det inte bytas: den här körningen läser
            # sin egen fil och tar bort den när den är klar)
            self.rutor = np.load(tmp, mmap_mode='r')
            self.egen_fil = tmp
        self._perioder(t, skarvar)
        self._spann_ur_rader()

    def _spann_ur_rader(self):
        self.spann = [(int(k['rad']['rutor'][0]), min(int(k['rad']['rutor'][1]), self.antal - 1)) for k in self.klipp]

    def _perioder(self, antal, skarvar):
        """Ljusets perioder ur stegen. En period på färre än tre rutor (ett originals första ruta är ofta ankarbilden, i ett
        eget ljus) får inget stilla läge, och alla kort stod då kvar i den rutan: den räknas till perioden efter (eller
        före), och ringen runt korten ger rutans eget ljus."""
        self.antal = antal
        granser = [0, *[g for g in skarvar if 0 < g < antal], antal]
        perioder = [(granser[i], granser[i + 1] - 1) for i in range(len(granser) - 1)]
        i = 0
        while len(perioder) > 1 and i < len(perioder):
            a, b = perioder[i]
            if b - a + 1 < 3:
                if i + 1 < len(perioder):
                    perioder[i:i + 2] = [(a, perioder[i + 1][1])]
                else:
                    perioder[i - 1:i + 1] = [(perioder[i - 1][0], b)]
                continue
            i += 1
        self.original = perioder

    def stang(self):
        self.rutor = None
        gc.collect()
        if getattr(self, 'egen_fil', None):
            Path(self.egen_fil).unlink(missing_ok=True)

    def orig(self, t):
        t = min(max(t, 0), self.antal - 1)
        return next(i for i, (a, b) in enumerate(self.original) if a <= t <= b)

    def _tider(self):
        """När varje kort landar (sista rutan i klippet som lägger det, och klippets första), när ett liggande kort vänds eller
        rättas (klippen som tar i det: andras), och när insamlingen börjar."""
        self.landar, self.borjar, self.andras = {}, {}, {}
        self.slut = self.antal - 1
        for k, (a, b) in zip(self.klipp, self.spann):
            if k['utanfor']:
                self.slut = min(self.slut, a)
            for kid in set(k['efter']) - set(k['fore']):
                if kid not in self.landar:
                    self.landar[kid], self.borjar[kid] = b, a
            for kid in hanterat(k['rorelse']) & set(k['fore']):
                self.andras.setdefault(kid, []).append((a, b))
        for kid in self.klipp[0]['fore']:
            self.landar.setdefault(kid, -1)
            self.borjar.setdefault(kid, -1)

    def prover(self, a, b):
        """Högst PROVER rutor jämnt fördelade i [a, b]."""
        if b < a:
            return []
        if b - a + 1 <= PROVER:
            return list(range(a, b + 1))
        return sorted(set(np.linspace(a, b, PROVER).round().astype(int).tolist()))

    def stapel(self, tider, rr):
        y0, y1, x0, x1 = rr
        return np.stack([self.rutor[t, y0:y1, x0:x1] for t in tider])


def ljusplan(fran, till, mask):
    """Kvoten till/fran per färg som ett plan a + b·x + c·y, passat där mask (robust), som en bild."""
    H, W = mask.shape
    gy, gx = np.mgrid[0:H, 0:W].astype(np.float64)
    ut = np.ones((H, W, 3), np.float32)
    if mask.sum() < 100:
        return ut
    ys, xs = np.nonzero(mask)
    A = np.stack([np.ones(len(xs)), xs / 100.0, ys / 100.0], 1)
    for c in range(3):
        q = (till[ys, xs, c] + 1) / (fran[ys, xs, c] + 1)
        val = np.ones(len(q), bool)
        for _ in range(3):
            koef = np.linalg.lstsq(A[val], q[val], rcond=None)[0]
            fel = np.abs(A @ koef - q)
            val = fel < max(0.02, 2.5 * np.median(fel))
        ut[..., c] = koef[0] + koef[1] * gx / 100.0 + koef[2] * gy / 100.0
    return ut


class Filt:
    """Den tomma filten per original: ur originalets egna rutor innan något kort landade, annars ur ett tidigare
    original i serien eller ur reservserien, med ljuset anpassat till originalets."""

    def __init__(self, serie, reserv=None):
        s = self.s = serie
        self.reserv, self.cache = reserv, {}
        forsta = np.full(s.form, s.antal, np.int64)
        behov = np.zeros(s.form, bool)
        for kid in s.kortid:
            forsta = np.where(s.letmask[kid], np.minimum(forsta, s.borjar.get(kid, s.antal)), forsta)
            behov |= s.letmask[kid]
        self.forsta, self.behov = forsta, behov
        # filt som inget kort täcker: ljusets referens, glest (var fjärde bildpunkt)
        fri = ~vidga(behov, 6) & ~s.hinder
        gles = np.zeros(s.form, bool)
        gles[::4, ::4] = True
        self.fri = fri & gles

    def ljus(self, o):
        """Originalets filt där inget kort ligger (glest), för ljusets anpassning."""
        a, b = self.s.original[o]
        ys, xs = np.nonzero(self.fri)
        prov = np.stack([self.s.rutor[t][ys, xs] for t in self.s.prover(a, b)])[:, None]
        e, g = tom_filt(prov)
        ref = np.zeros((*self.s.form, 3), np.float32)
        ref[ys, xs] = e[0]
        giltig = np.zeros(self.s.form, bool)
        giltig[ys, xs] = g[0]
        return ref, giltig

    def egen(self, o, alla=False):
        """Originalets egen tomma filt: per bildpunkt rutorna i originalet före första landningen där (alla: i hela
        utsnittet, som reserv för ett annat original, annars där seriens kort ligger)."""
        if (o, alla) in self.cache:
            return self.cache[(o, alla)]
        s = self.s
        a, b = s.original[o]
        E = np.zeros((*s.form, 3), np.float32)
        giltig = np.zeros(s.form, bool)
        slut = np.minimum(self.forsta, b + 1)
        behov = np.ones(s.form, bool) if alla else self.behov
        for sl in np.unique(slut[behov]):
            m = behov & (slut == sl)
            tider = s.prover(a, int(sl) - 1)
            if len(tider) < 3:
                continue
            for rr in remsor(m):
                e, g = tom_filt(s.stapel(tider, rr))
                y0, y1, x0, x1 = rr
                mm = m[y0:y1, x0:x1]
                E[y0:y1, x0:x1][mm] = e[mm]
                giltig[y0:y1, x0:x1][mm] = g[mm]
        self.cache[(o, alla)] = (E, giltig, *self.ljus(o))
        return self.cache[(o, alla)]

    def for_original(self, o):
        """Filten för originalet o, ifylld där den saknas, och hur många bildpunkter som kom varifrån."""
        E, giltig, ref, gref = self.egen(o)
        E = E.copy()
        kallor = {'egna rutor': int((giltig & self.behov).sum())}
        saknas = ~giltig & self.behov
        for o2 in range(o - 1, -1, -1):
            if not saknas.any():
                break
            E2, g2, ref2, gref2 = self.egen(o2)
            anv = saknas & g2
            if anv.any():
                E[anv] = (E2 * ljusplan(ref2, ref, gref & gref2))[anv]
                saknas &= ~anv
                kallor[f'original {o2 + 1}'] = int(anv.sum())
        if saknas.any() and self.reserv is not None:
            Er, gr, refr, grefr = self.reserv.filt(self.s.ram, self.fri)
            anv = saknas & gr
            if anv.any():
                E[anv] = (Er * ljusplan(refr, ref, gref & grefr))[anv]
                saknas &= ~anv
                kallor['reservserien'] = int(anv.sum())
        if saknas.any():
            kallor['saknas'] = int(saknas.sum())
        return E, ~saknas, kallor


def remsor(m, hojd=48):
    """Rutan runt m delad i remsor, så att en median över många rutor inte tar för mycket minne."""
    rr = ruta_om(m)
    if rr is None:
        return []
    y0, y1, x0, x1 = rr
    return [(yy, min(y1, yy + hojd), x0, x1) for yy in range(y0, y1, hojd)]


class Reserv:
    """En annan serie från samma kamera, där filten syns tom: dess filt och ljus, ur var tredje ruta."""

    def __init__(self, klippfil):
        self.klippfil = Path(klippfil)
        _, self.klipp = las_serie(klippfil)
        self.cache = {}

    def filt(self, ram, fri):
        if ram in self.cache:
            return self.cache[ram]
        mapp = self.klippfil.parent
        w, h = (int(v) for v in probe(mapp / self.klipp[0]['fil'], 'width,height')[:2])
        alla = []
        for k in self.klipp:
            for i, (y, u, v) in enumerate(avkoda(mapp / k['fil'], w, h)):
                if i % 3 == 0:
                    alla.append(rgb_ur(y, u, v, ram).round().astype(np.uint8))
        idx = sorted(set(np.linspace(0, len(alla) - 1, min(len(alla), PROVER)).round().astype(int).tolist()))
        stapel = np.stack([alla[i] for i in idx])
        del alla
        E = np.zeros(stapel.shape[1:], np.float32)
        g = np.zeros(stapel.shape[1:3], bool)
        for yy in range(0, stapel.shape[1], 48):
            e, gg = tom_filt(stapel[:, yy:yy + 48])
            E[yy:yy + 48], g[yy:yy + 48] = e, gg
        self.cache[ram] = (E, g, np.where(fri[..., None], E, 0), g & fri)
        return self.cache[ram]


class ReservOriginal:
    """Filten ur ett annat original från samma kamera, för gor: originalets egen tomma filt (Filt.egen i dess första ljus)
    i samma utsnitt, ur dess egna rader."""

    def __init__(self, rader, original, platser, arbetsmapp):
        self.rader, self.original, self.platser, self.arbetsmapp = rader, Path(original), platser, Path(arbetsmapp)
        self.cache = {}

    def filt(self, ram, fri):
        if ram in self.cache:
            return self.cache[ram]
        serie = Serie({}, las_rader(self.rader), self.platser, self.arbetsmapp, original=self.original, ram=ram)
        try:
            # (ljusperioden med flest rutor innan första kortet landar: ett originals första ruta är ofta ankarbilden, i
            # ett eget ljus)
            forst = min([t for t in serie.borjar.values() if t >= 0] or [serie.antal])
            o = max(range(len(serie.original)), key=lambda i: min(serie.original[i][1], forst - 1) - serie.original[i][0])
            E, g, ref, gref = Filt(serie).egen(o, alla=True)
        finally:
            serie.stang()
        self.cache[ram] = (E, g, np.where(fri[..., None], ref, 0), gref & fri)
        return self.cache[ram]


class Lagen:
    """Bordets stilla lägen: per bildpunkt medianen över tiden där samma kort ligger. Samma fönster ger samma värden i
    varje klipp, så två klipp som möts i en skarv har samma bord på båda sidor."""

    def __init__(self, serie):
        self.s = serie

    def fonster(self, omrade, t0, kort, o, till_senast=None):
        """Per bildpunkt i omrade: från efter den senaste landningen av ett kort i `kort` som täcker den, till före nästa
        landning som täcker den och som börjar vid t0 eller senare, inom originalet o och före insamlingen."""
        s = self.s
        a, b = s.original[o]
        fran = np.full(s.form, a, np.int64)
        till = np.full(s.form, min(b, s.slut), np.int64)
        for kid in s.kortid:
            m = s.letmask[kid]
            if kid in kort:
                fran = np.where(m, np.maximum(fran, s.landar.get(kid, -1) + 1), fran)
                # (ett kort som vänds eller rättas ser annorlunda ut före och efter: bara den sidan av klippet som tar i det
                # där t0 ligger; vändningen i beslutsserien blandades annars in, och den röda ryggens kant låg kvar)
                for c0, c1 in s.andras.get(kid, []):
                    if c1 < t0:
                        fran = np.where(m, np.maximum(fran, c1 + 1), fran)
                    elif c0 > t0:
                        till = np.where(m, np.minimum(till, c0 - 1), till)
            elif s.borjar.get(kid, -1) >= t0:
                till = np.where(m, np.minimum(till, s.borjar[kid] - 1), till)
        if till_senast is not None:
            till = np.minimum(till, till_senast)
        return fran, till

    def lage(self, omrade, fran, till):
        s = self.s
        S = np.zeros((*s.form, 3), np.float32)
        giltig = np.zeros(s.form, bool)
        par = np.stack([fran, till], -1)[omrade]
        for f, t in (np.unique(par, axis=0) if len(par) else []):
            m = omrade & (fran == f) & (till == t)
            f, t = int(f), int(t)
            o = s.orig(max(f, 0))
            a, b = s.original[o]
            if t - f < 2:
                f, t = max(a, f - 1), min(b, t + 1)
            tider = s.prover(f, t)
            if len(tider) < 3:
                continue
            for rr in remsor(m):
                st, g = stilla_lage(s.stapel(tider, rr))
                y0, y1, x0, x1 = rr
                mm = m[y0:y1, x0:x1]
                S[y0:y1, x0:x1][mm] = st[mm]
                giltig[y0:y1, x0:x1][mm] = g[mm]
        return S, giltig


# ── Ett klipp ──────────────────────────────────────────────────────────────────

def behandla_klipp(s, filt, lagen, k, ut, logg):
    a, b = s.spann[k['nr']]
    gamla = [kid for kid in k['gamla'] if kid in s.kortmask]
    egna = [kid for kid in k['egna'] if kid in s.kortmask]
    rapport = {'togsBort': gamla, 'egnaKort': egna, 'behalls': {kid: k.get('behalls', {}).get(kid, 'eget') for kid in egna}}
    orord = {'utanfor': {'medel': 0, 'storst': 0, 'over4': 0}}  # en kopia bit för bit
    if not gamla:
        shutil.copyfile(k['kallfil'], ut)
        rapport.update(orord, status='oförändrad: inga liggande kort att ta bort')
        return rapport
    omrade = np.zeros(s.form, bool)
    for kid in gamla:
        omrade |= s.letmask[kid]
    omrade &= ~s.hinder
    # Bordet med korten som ligger när klippet börjar och den tomma filten, per original klippet går genom.
    per_o, kallor = {}, {}
    for o in sorted({s.orig(a), s.orig(b)}):
        t0 = max(a, s.original[o][0])
        S, gS = lagen.lage(omrade, *lagen.fonster(omrade, t0, set(k['fore']), o))
        E, gE, kall = filt.for_original(o)
        kallor[f'original {o + 1}'] = kall
        giltig = gS & gE & omrade
        E = lokalt_ljus(S, E, giltig)
        per_o[o] = (S, E, np.where(giltig, kortvikt(S, E), 0).astype(np.float32), giltig)
        if (omrade & ~giltig).sum():
            rapport.setdefault('orordaPunkter', {})[f'original {o + 1}'] = int((omrade & ~giltig).sum())
    rapport['filtenUr'] = kallor
    # Klippets egna kort: där det låg i början (ett kort som klippet vänder eller rättar) och där det ligger sist.
    skydd_start = np.zeros(s.form, bool)
    slut = []  # (kid, skydd, kännetecken, bordet före)
    for kid in egna:
        lm = s.letmask[kid]
        if kid in k['fore']:
            S0, g0 = lagen.lage(lm, *lagen.fonster(lm, a, set(k['fore']), s.orig(a), a))
            E0 = per_o[s.orig(a)][1]
            D = (np.linalg.norm(S0 - E0, axis=-1) > 25) & g0 & lm
            skydd_start |= vidga(passa_kort(s.kortmask[kid], D) if D.sum() > 50 else vidga(s.kortmask[kid], 2), 1)
        if kid in k['efter']:
            fore_o = s.orig(a - 1) if a > 0 else s.orig(a)
            Sf, gf = lagen.lage(lm, *lagen.fonster(lm, a, set(k['fore']), fore_o, a - 1))
            efter = set(k['efter'])
            fr, ti = lagen.fonster(lm, b + 1, efter, s.orig(b + 1))
            if (ti - fr)[lm].max() < 2:  # inget bord efter klippet (insamlingen tar vid): klippets sista rutor
                fr, ti = np.full(s.form, max(a, b - 6)), np.full(s.form, b)
            Se, ge = lagen.lage(lm, fr, ti)
            D = (np.linalg.norm(Se - Sf, axis=-1) > 25) & gf & ge & lm
            if D.sum() > 50:
                kontur = passa_kort(s.kortmask[kid], D)
                slut.append((kid, vidga(kontur, 1), D & kontur, Sf))
            else:
                slut.append((kid, vidga(s.kortmask[kid], 2), None, Sf))
                logg.append(f'{k["fil"]}: {kid} syns inte landa; dockans kort skyddas')
    # Från vilken ruta det egna kortet skyddas: där dess kännetecken (det som skiljer bordet efter från bordet före) för gott
    # skiljer sig från bordet före till minst en sjättedel, alltså redan när kortet börjar glida in på sin plats. Annars
    # syntes kortet i rörelse som det äldre kortet under (vitt på vitt) och slets sönder; det som ännu inte är täckt av det
    # äldre kortet syns i stället kvar de få rutor kortet glider in.
    # Från den rutan till den där kortet ligger still (fyra femtedelar) glider kortet in under handen och ligger ännu inte
    # på sin plats: då skyddas också det konvexa höljet kring platsen och det kortfärgade som är framför inom 20 bildpunkter
    # från den (kortet på väg in; inte handen, så att så lite som möjligt av det äldre kortet hamnar innanför).
    landat, still = {}, {}
    for kid, skydd, kann, Sf in slut:
        landat[kid] = still[kid] = a if kann is None else b + 1
        if kann is not None:
            rr = ruta_om(kann, 2)
            y0, y1, x0, x1 = rr
            for t in range(b, a - 1, -1):
                bg, _, _ = bakgrund(s.rutor[t, y0:y1, x0:x1].astype(np.float32), Sf[y0:y1, x0:x1])
                andel = (bg[kann[y0:y1, x0:x1]] < 0.5).mean()
                if andel < 1 / 6:
                    break
                landat[kid] = t
                if andel >= 0.8 and still[kid] == t + 1:
                    still[kid] = t
    rapport['egetKortSkyddasFranRuta'] = {kid: (t - a if t <= b else None) for kid, t in landat.items()}
    rapport['egetKortLiggerStillFranRuta'] = {kid: (t - a if t <= b else None) for kid, t in still.items()}

    def pa_vag(sk, I, F, omr_c, rr):
        """Höljet kring platsen sk och det kortfärgade som är framför nära den, i rutan I (arbetsrutan rr)."""
        y0, y1, x0, x1 = rr
        nara = vidga(sk, 20)[y0:y1, x0:x1]
        bg, _, _ = bakgrund(I[y0:y1, x0:x1], F)
        Ic = I[y0:y1, x0:x1]
        fram = (((bg < 0.5) & omr_c) | (~ar_filt(Ic) & ~omr_c)) & (kortfarg(Ic) > 0)
        ys, xs = np.nonzero((fram & nara) | sk[y0:y1, x0:x1])
        ut = np.zeros(s.form, bool)
        if len(ys) >= 3:
            m = np.zeros((y1 - y0, x1 - x0), np.uint8)
            cv2.fillPoly(m, [cv2.convexHull(np.stack([xs, ys], 1).astype(np.int32))], 1)
            ut[y0:y1, x0:x1] = m.astype(bool) & nara
        return ut | sk
    # Arbetsrutan: där något kan ändras.
    rr = ruta_om(omrade, 2)
    y0, y1, x0, x1 = rr
    # Det som är detsamma i varje ruta, i arbetsrutan: bordet flyttat åt alla håll, filten, vikten och området.
    arb = {o: (forbered(S[y0:y1, x0:x1]), E[y0:y1, x0:x1], kv[y0:y1, x0:x1], (omrade & giltig)[y0:y1, x0:x1], kortfarg(S))
           for o, (S, E, kv, giltig) in per_o.items()}
    # Ljusets drift ruta för ruta, ur bordets utsnitt, utjämnad över tiden.
    fd, kl = [], []
    for t in range(a, b + 1):
        F, _, kvc, omr, _ = arb[s.orig(t)]
        f, k_ = ljusets_drift(s.rutor[t, y0:y1, x0:x1].astype(np.float32), F, kvc, omr)
        fd.append(f); kl.append(None if k_ is None else [k_])
    grupper = [s.orig(t) for t in range(a, b + 1)]
    fd, kl = jamn_drift(fd, [1, 1, 1], grupper), jamn_drift(kl, [1], grupper)
    rapport['ljusetsDrift'] = {'filt': [round(float(x), 3) for x in np.median(np.stack(fd), 0)], 'kort': round(float(np.median(np.stack(kl))), 3)}
    # Där det borttagna kortets kännetecken mäts efteråt (kortKvar): kortets yta i S med en bildpunkt till, där bordet har
    # kortets färger, utom klippets eget kort.
    kortets = {o: vidga(kv > 0.05, 1) & omrade & vidga(kortspar(S) | (kortfarg(S) > 0), 2) for o, (S, E, kv, giltig) in per_o.items()}
    # Rutorna: avkoda klippet igen, ta bort och koda en gång.
    kodare = Kodare(ut, s.w, s.h, s.fps, b - a + 1)
    masker, andrade = [], 0
    try:
        for i, (y, u, v) in enumerate(avkoda(k['kallfil'], s.w, s.h)):
            t = a + i
            F, Ec, kvc, omr, kfS = arb[s.orig(t)]
            skydd = skydd_start.copy()
            I = rgb_ur(y, u, v, s.ram)
            for kid, sk, _, _ in slut:
                if landat[kid] <= t < still[kid]:
                    skydd |= pa_vag(sk, I, F, omr, (y0, y1, x0, x1))
                elif t >= landat[kid]:
                    skydd |= sk
            O, vikt = I.copy(), np.zeros(s.form, np.float32)
            Oc, vc = ta_bort_ruta(I[y0:y1, x0:x1], F, Ec, kvc, omr, skydd[y0:y1, x0:x1], fd[i], float(kl[i][0]))
            O[y0:y1, x0:x1], vikt[y0:y1, x0:x1] = Oc, vc
            y2, u2, v2, n = skriv_in(y, u, v, s.ram, O, vikt)
            andrade += n
            kodare.skriv(y2, u2, v2)
            masker.append((np.packbits(vikt > ANDRAD), np.packbits(kortets[s.orig(t)] & ~vidga(skydd, 3))))
    finally:
        kodare.stang()
    if kodare.antal != b - a + 1:
        raise RuntimeError(f'{kodare.antal} rutor skrevs, {b - a + 1} väntades.')
    if andrade == 0:
        shutil.copyfile(k['kallfil'], ut)
        rapport.update(orord, status='oförändrad: inget av korten syntes')
        return rapport
    rapport['status'] = 'behandlad'
    rapport.update(jamfor(k['kallfil'], ut, s.w, s.h, s.ram, s.form, masker))
    return rapport


def jamfor(fore, efter, w, h, ram, form, masker):
    """Utfilen mot indata, båda avkodade i yuv444p: utanför de ändrade bildpunkterna skillnaden i Y, U och V (medel,
    största och andelen över 4 steg; kodningen är utan förlust, så den ska vara 0), filernas färgmärkning, och hur många
    bildpunkter med kortets kännetecken (kortspar) som är kvar där ett borttaget kort låg (och fanns där i indata). masker:
    per ruta de ändrade bildpunkterna och var kortet mäts, packade, i ramens form."""
    x0, y0, x1, y1 = ram
    n = form[0] * form[1]
    summa, antal, storst, over4 = 0.0, 0, 0, 0
    kvar, fanns = [], []
    for i, ((ya, ua, va), (yb, ub, vb)) in enumerate(zip(avkoda(fore, w, h), avkoda(efter, w, h))):
        if i >= len(masker):
            break
        andrad = np.zeros((h, w), bool)
        andrad[y0:y1, x0:x1] = np.unpackbits(masker[i][0])[:n].reshape(form).astype(bool)
        ute = ~andrad
        for a_, b_ in ((ya, yb), (ua, ub), (va, vb)):
            d = np.abs(a_.astype(np.int16) - b_)[ute]
            summa += float(d.sum())
            antal += d.size
            storst = max(storst, int(d.max()) if d.size else 0)
            over4 += int((d > 4).sum())
        matt = np.unpackbits(masker[i][1])[:n].reshape(form).astype(bool)
        kvar.append(int((kortspar(rgb_ur(yb, ub, vb, ram)) & matt).sum()))
        fanns.append(int((kortspar(rgb_ur(ya, ua, va, ram)) & matt).sum()))
    i = int(np.argmax(kvar)) if kvar else 0
    return {'utanfor': {'medel': round(summa / max(1, antal), 3), 'storst': storst, 'over4': round(over4 / max(1, antal), 5)},
            'farg': {'fore': ','.join(farg(fore)), 'efter': ','.join(farg(efter))},
            'kortKvar': {'storst': kvar[i] if kvar else 0, 'ruta': i, 'summa': int(sum(kvar)), 'fanns': int(max(fanns, default=0))}}


def ta_bort(register, ut, val=None, reserv=None, docka='viktor', arbetsmapp=None, skriv=print):
    """Tar bort liggande kort ur klippen i serien `register` (klipp.json) och skriver dem i den nya mappen `ut` med
    klipp.json. val: klippen som --klipp väljer dem (None: alla), reserv: en serie med tom filt (--reserv). Samma anrop
    för kommandot och för den som förbereder klipp ur ett register; ger utmappens register."""
    register, ut = Path(register), Path(ut)
    if ut.exists():
        raise FileExistsError(f'{ut} finns redan. Välj en ny mapp.')
    _, rader0 = las_serie(register)
    platser = kortplatser(docka, int(probe(register.parent / rader0[0]['fil'], 'width')[0]))
    ut.parent.mkdir(parents=True, exist_ok=True)
    arbete = Path(tempfile.mkdtemp(prefix='utan-liggande-kort-', dir=arbetsmapp))
    utarbete = Path(tempfile.mkdtemp(prefix=ut.name + '-', dir=ut.parent))
    logg, serie = [], None
    try:
        reg, klipp = las_serie(register)
        for k in klipp:
            k['kallfil'] = register.parent / k['fil']
        serie = Serie(reg, klipp, platser, arbete, filer=[k['kallfil'] for k in klipp])
        filt = Filt(serie, Reserv(reserv) if reserv else None)
        lagen = Lagen(serie)
        valt = valda(serie.klipp, val)
        rader = []
        for k in serie.klipp:
            if k['nr'] not in valt:
                continue
            if k['utanfor']:
                rader.append({**k['rad'], 'utanLiggandeKort': {'status': 'utanför: insamlingen'}})
                skriv(f'{k["fil"]}: utanför (insamlingen)')
                continue
            try:
                rapport = behandla_klipp(serie, filt, lagen, k, utarbete / k['fil'], logg)
            except Exception as e:  # ett klipp som fallerar stoppar inte de andra; det står i registret
                rapport = {'status': f'misslyckades: {e}'}
                logg.append(f'{k["fil"]}: {e!r}')
                (utarbete / k['fil']).unlink(missing_ok=True)
            a, b = serie.spann[k['nr']]
            rapport['rutor'] = b - a + 1
            if rapport['status'] == 'behandlad':
                rapport['efterarbete'] = EFTERARBETE
            kk = rapport.get('kortKvar')
            uf = rapport.get('utanfor')
            skriv(f'{k["fil"]}: {rapport["status"]}' + (f', kortets kännetecken kvar i högst {kk["storst"]} bildpunkter (ruta {kk["ruta"]}; '
                                                       f'{kk["fanns"]} i indata), utanför korten högst {uf["storst"]} steg från indata' if kk else ''))
            rader.append({**k['rad'], 'utanLiggandeKort': rapport})
        meta = {
            'kamera': serie.reg.get('kamera'), 'typ': 'personklipp utan liggande kort', 'efterarbete': EFTERARBETE,
            'kalla': os.path.relpath(register.resolve(), ROT).replace('\\', '/'),
            'verktyg': 'filmen/efterarbete/utan-liggande-kort.py', 'kodning': ' '.join(KODNING),
            'originalen': [list(x) for x in serie.original], 'tidslinje': [list(x) for x in serie.spann],
            'insamlingenUtanfor': sum(1 for k in serie.klipp if k['utanfor'] and k['nr'] in valt),
            'anteckningar': logg, 'klipp': rader,
        }
        (utarbete / 'klipp.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        utarbete.rename(ut)
    finally:
        if serie is not None:
            serie.stang()
        shutil.rmtree(utarbete, ignore_errors=True)
        shutil.rmtree(arbete, ignore_errors=True)
    for rad in logg:
        skriv(rad)
    return meta


RUNTIME = ROT / '.runtime' / 'utan-liggande-kort'


def filmregistret(rad):
    """Filmregistret (filmen/bibliotek/<vem>/<kamera>.json) som har raden, och dess rader."""
    for fil in sorted((ROT / 'filmen' / 'bibliotek').glob('*/*.json')):
        rader = json.loads(fil.read_text(encoding='utf-8')).get('rader', [])
        if any(r.get('slag') == 'klipp' and r.get('id') == rad.get('id') for r in rader):
            return fil, rader
    raise ValueError(f'Raden {rad.get("id")} finns inte i något filmregister under filmen/bibliotek.')


def reservens_original(rad, rader, registerfil):
    """Originalet vars filt används där radens original aldrig visar filten tom: ett annat original i registret som börjar
    med tomt bord, helst ur samma runda (samma namn fram till siffrorna, runda16-1 för runda16-2 och runda56-…), annars
    det som visar bordet tomt längst innan första kortet landar. Ger dess rader och fil, eller None."""
    original = {r['id']: r for r in rader if r.get('slag') == 'original'}
    klipp = {}
    for r in rader:
        if r.get('slag') == 'klipp' and r.get('original') in original:
            klipp.setdefault(r['original'], []).append(r)
    egen = re.match(r'[a-z]+', rad['original'])[0]
    kandidater = []
    for oid, kr in klipp.items():
        kr = sorted(kr, key=lambda r: r['rutor'][0])
        if oid == rad['original'] or kort_ur(kr[0].get('fore')) != [] or any(r.get('treMarker') or (r.get('fore') or {}).get('treMarker') for r in kr):
            continue
        tom = next((r['rutor'][0] for r in kr if set(kort_ur(r.get('efter')) or []) - set(kort_ur(r.get('fore')) or [])), kr[-1]['rutor'][1])
        kandidater.append((re.match(r'[a-z]+', oid)[0] == egen, tom, oid, kr))
    if not kandidater:
        return None
    _, _, oid, kr = max(kandidater, key=lambda x: (x[0], x[1]))
    fil = ROT / original[oid]['fil']
    return kr, fil


def rakna(fil):
    """Filmens rutor, räknade (paketen, som skärningen räknar dem), och bildens storlek; kastar om filen inte går att läsa."""
    r = subprocess.run([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries',
                        'stream=width,height,nb_read_packets', '-of', 'json', str(fil)], capture_output=True, text=True,
                       stdin=subprocess.DEVNULL)
    s = (json.loads(r.stdout or '{}').get('streams') or [{}])[0] if r.returncode == 0 else {}
    if not s.get('nb_read_packets') or not s.get('width'):
        raise RuntimeError(f'{fil} går inte att läsa ({r.stderr.strip()[-200:] or "ingen bildström"}).')
    return int(s['nb_read_packets']), [int(s['width']), int(s['height'])]


def lamna(tmp, ut, rutor):
    """Den färdiga filen till sin plats, bara om den har radens rutor; annars ingen fil alls (inte heller den tillfälliga).
    Ger vad filen blev: [rutor, [bredd, höjd]]."""
    try:
        n, bild = rakna(tmp)
        if n != rutor:
            raise RuntimeError(f'{tmp.name} fick {n} rutor, raden säger {rutor}.')
        os.replace(tmp, ut)
        n, bild = rakna(ut)
        if n != rutor:
            raise RuntimeError(f'{ut.name} har {n} rutor, raden säger {rutor}.')
        return n, bild
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        Path(ut).unlink(missing_ok=True)
        raise


def gor(klipp, original, rad, ut, docka='viktor', skriv=None, rader=None):
    """Efterarbetet för en rad i filmregistret, som filmen/klipp.ts kör det: klipp är filen från steget före (ett rent snitt
    eller förra efterarbetets fil), original det levererade originalet, rad registrets rad, ut filen som skrivs. Bordets
    tidslinje är originalet (sparat per original i .runtime/utan-liggande-kort/), och registrets andra rader ur samma original
    säger när varje kort landar (rader: registrets rader, för ett prov; annars ur filmen/bibliotek/). Ger {rutor, bild:
    [bredd, höjd]} och vad som togs bort, först när den färdiga filen finns under sitt namn med radens rutor. Går klippet
    eller originalet inte att läsa till slutet, slutar FFmpeg med ett fel eller blir rutorna inte radens, kastar det och
    lämnar ingen fil (inte heller en halv eller den tillfälliga)."""
    klipp, original, ut = Path(klipp), Path(original), Path(ut)
    if isinstance(rad, (str, Path)) and Path(str(rad)).suffix == '.json' and Path(str(rad)).exists():
        rad = json.loads(Path(rad).read_text(encoding='utf-8'))
    elif isinstance(rad, str):
        rad = json.loads(rad)
    registerfil, rader = filmregistret(rad) if rader is None else (None, rader)
    syskon = sorted((r for r in rader if r.get('slag') == 'klipp' and r.get('original') == rad['original']), key=lambda r: r['rutor'][0])
    serierader = las_rader(syskon)
    k = next(x for x in serierader if x['rad']['id'] == rad['id'])
    if k['utanfor']:
        raise ValueError(f'{rad["id"]} är insamlingen, som är utanför: hur den ska se ut är inte bestämt.')
    antal = int(rad['rutor'][1]) - int(rad['rutor'][0]) + 1
    n_in, _ = rakna(klipp)
    if n_in != antal:
        raise RuntimeError(f'{klipp.name} har {n_in} rutor, raden säger {antal}.')
    n_org, _ = rakna(original)
    if n_org <= int(rad['rutor'][1]):
        raise RuntimeError(f'{original.name} har {n_org} rutor, raden går till ruta {rad["rutor"][1]}.')
    k['kallfil'] = klipp
    ut.parent.mkdir(parents=True, exist_ok=True)
    tmp = ut.with_name(ut.stem + '.halv' + ut.suffix)
    serie, reserv, logg = None, None, []
    try:
        if not any(kid for kid in k['gamla']):
            # (inget liggande kort att ta bort: klippet som det är, bit för bit)
            shutil.copyfile(klipp, tmp)
            rapport = {'togsBort': [], 'egnaKort': k['egna'], 'behalls': k['behalls'], 'status': 'oförändrad: inga liggande kort att ta bort',
                       'utanfor': {'medel': 0, 'storst': 0, 'over4': 0}}
        else:
            platser = kortplatser(docka, int(probe(original, 'width')[0]))
            arbete = RUNTIME / original.stem
            arbete.mkdir(parents=True, exist_ok=True)
            reserv = reservens_original(rad, rader, registerfil)
            serie = Serie({}, serierader, platser, arbete, original=original)
            if serie.antal != n_org:
                raise RuntimeError(f'{original.name} gick att läsa till ruta {serie.antal}, inte till slutet ({n_org}).')
            rr = None if reserv is None else ReservOriginal(reserv[0], reserv[1], platser, RUNTIME / reserv[1].stem)
            rapport = behandla_klipp(serie, Filt(serie, rr), Lagen(serie), k, tmp, logg)
        n, (w, h) = lamna(tmp, ut, antal)
    finally:
        if serie is not None:
            serie.stang()
        Path(tmp).unlink(missing_ok=True)
    svar = {'rutor': n, 'bild': [w, h], 'efterarbete': EFTERARBETE,
            **{x: rapport[x] for x in ('status', 'togsBort', 'egnaKort', 'behalls', 'kortKvar', 'utanfor', 'farg', 'filtenUr') if x in rapport}}
    if reserv is not None:
        svar['reserv'] = reserv[1].stem
    if logg:
        svar['anteckningar'] = logg
    return svar


def main():
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == 'gor':
        ap = argparse.ArgumentParser(prog='utan-liggande-kort.py gor', description='Efterarbetet för en rad i filmregistret.')
        ap.add_argument('gor')
        ap.add_argument('--klipp', type=Path, required=True)
        ap.add_argument('--original', type=Path, required=True)
        ap.add_argument('--rad', required=True, help='raden som JSON, eller en JSON-fil med den')
        ap.add_argument('--ut', type=Path, required=True)
        ap.add_argument('--docka', default='viktor')
        a = ap.parse_args()
        print(json.dumps(gor(a.klipp, a.original, a.rad, a.ut, a.docka), ensure_ascii=False), flush=True)
        return
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('register', type=Path)
    ap.add_argument('--ut', type=Path, required=True)
    ap.add_argument('--klipp', dest='val')
    ap.add_argument('--reserv', type=Path)
    ap.add_argument('--docka', default='viktor')
    ap.add_argument('--arbetsmapp', type=Path)
    args = ap.parse_args()
    try:
        ta_bort(args.register, args.ut, args.val, args.reserv, args.docka, args.arbetsmapp, lambda t: print(t, flush=True))
    except FileExistsError as e:
        raise SystemExit(str(e))


if __name__ == '__main__':
    main()
