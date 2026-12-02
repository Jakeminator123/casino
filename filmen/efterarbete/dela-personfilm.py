"""Klipp en hämtad personfilm efter dockans kapitel. Kör med filmplanens JSON och en ny utmapp.

Planen anger kamera, dockans fps, klipp (namn, fil, franRuta, tillRuta, fore, efter) och
delar (film, referens, franRuta, tillRuta). Sökvägar utgår från planfilens mapp.
Bildrutorna räknas från noll. Gränsrutan ingår i båda intilliggande klippen.
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import cv2
import numpy as np


def las_film(fil):
    cap = cv2.VideoCapture(str(fil), cv2.CAP_FFMPEG, [cv2.CAP_PROP_N_THREADS, 1])
    if not cap.isOpened():
        raise ValueError(f'Kan inte läsa {fil}')
    return cap


def handens_lagen(fil):
    cap = las_film(fil)
    fps = cap.get(cv2.CAP_PROP_FPS)
    signal = []
    try:
        while True:
            ok, bild = cap.read()
            if not ok:
                break
            h, w = bild.shape[:2]
            bord = bild[round(h * .34):round(h * .90), round(w * .15):round(w * .84)]
            liten = cv2.resize(bord, (64, 35), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
            b, g, r = cv2.split(liten)
            hand = np.clip((.09 - np.minimum(g - b, g - r)) * 6 + .45, 0, 1)
            signal.append((hand * np.linspace(.25, 1.3, 35, dtype=np.float32)[:, None]).ravel())
    finally:
        cap.release()
    if len(signal) < 2 or fps <= 0:
        raise ValueError(f'För få bildrutor i {fil}')
    return np.array(signal), fps


def passa_tider(referens, personfilm):
    """Monoton tidspassning av den rörliga förgrunden mot den gröna filten."""
    ref, ref_fps = handens_lagen(referens)
    film, fps = handens_lagen(personfilm)
    n = len(film)
    if abs(len(ref) / ref_fps - n / fps) > .3:
        raise ValueError(f'Olika speltid för {referens.name} och {personfilm.name}')
    ref = ref[np.minimum(len(ref) - 1, np.rint(np.arange(n) * ref_fps / fps).astype(int))]
    avstand = np.maximum(0, ((ref * ref).sum(1)[:, None] + (film * film).sum(1) - 2 * ref @ film.T) / film.shape[1])
    kostnad = np.full((n, n), np.inf)
    steg = np.zeros((n, n), np.int8)
    kostnad[0, 0] = avstand[0, 0]
    bredd = round(1.5 * fps)
    for i in range(1, n):
        for j in range(max(1, i - bredd), min(n, i + bredd + 1)):
            alternativ = (kostnad[i - 1, j - 1], kostnad[i - 1, j] + .002, kostnad[i, j - 1] + .002)
            riktning = int(np.argmin(alternativ))
            kostnad[i, j] = alternativ[riktning] + avstand[i, j] + .00010 * abs(i - j)
            steg[i, j] = riktning
    i = j = n - 1
    rader = [[] for _ in range(n)]
    while i or j:
        rader[i].append(j)
        riktning = steg[i, j]
        i -= int(riktning != 2)
        j -= int(riktning != 1)
    rader[0].append(0)
    tider = [round(float(np.median(rad))) for rad in rader]
    tider[0], tider[-1] = 0, n - 1
    return tider, fps


def bild(cap, nr):
    cap.set(cv2.CAP_PROP_POS_FRAMES, nr)
    ok, frame = cap.read()
    if not ok:
        raise ValueError(f'Bildruta {nr} saknas')
    return frame


def kortfilm(film, ut, lo, hi, fps):
    antal = hi - lo + 1
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-threads', '2', '-ss', f'{lo/fps:.9f}', '-i', str(film),
                    '-frames:v', str(antal), '-an', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
                    '-qp', '15', '-threads', '2', '-preset', 'fast', '-x264-params', 'aq-mode=0:mbtree=0:scenecut=0:ipratio=1',
                    '-force_key_frames', f'expr:gte(n,{antal-1})', '-movflags', '+faststart', str(ut)], check=True)
    cap = las_film(ut)
    try:
        if round(cap.get(cv2.CAP_PROP_FRAME_COUNT)) != antal:
            raise ValueError(f'{ut.name} fick fel antal rutor')
        return [hashlib.sha256(bild(cap, nr).tobytes()).hexdigest() for nr in (0, antal - 1)]
    finally:
        cap.release()


def dela(planfil, ut):
    if ut.exists():
        raise ValueError(f'{ut} finns redan. Välj en ny mapp.')
    plan = json.loads(planfil.read_text(encoding='utf-8-sig'))
    fps_docka = plan['fps']
    namn = [k['fil'] for k in plan['klipp']]
    if not namn or len(set(namn)) != len(namn) or any(Path(n).name != n or not n.endswith('.mp4') for n in namn):
        raise ValueError('Småklippen behöver olika MP4-filnamn i samma mapp.')
    ut.parent.mkdir(parents=True, exist_ok=True)
    arbetsmapp = Path(tempfile.mkdtemp(prefix=ut.name + '-', dir=ut.parent))
    try:
        register = []
        for delnr, delplan in enumerate(plan['delar'], 1):
            film = planfil.parent / delplan['film']
            tider, fps = passa_tider(planfil.parent / delplan['referens'], film)
            fran, till = delplan['franRuta'], delplan['tillRuta']
            klipp = [k for k in plan['klipp'] if fran <= k['franRuta'] < k['tillRuta'] <= till]
            if not klipp or klipp[0]['franRuta'] != fran or klipp[-1]['tillRuta'] != till or any(
                    a['tillRuta'] != b['franRuta'] for a, b in zip(klipp, klipp[1:])):
                raise ValueError(f'Del {delnr} har en lucka i kapitlen.')
            granser = [0]
            for k in klipp[:-1]:
                ruta = k['tillRuta'] - fran
                if 0 < delplan.get('hoppadRuta', 0) <= ruta:
                    ruta -= 1
                dockruta_vid_filmens_fps = round(ruta * fps / fps_docka)
                granser.append(tider[min(len(tider) - 1, dockruta_vid_filmens_fps)])
            granser.append(len(tider) - 1)
            for k, lo, hi in zip(klipp, granser, granser[1:]):
                if lo >= hi:
                    raise ValueError(f'Tidspassningen behöver ses över vid {k["namn"]}.')
                start, slut = kortfilm(film, arbetsmapp / k['fil'], lo, hi, fps)
                if lo and register[-1]['sistaBildSha256'] != start:
                    raise ValueError(f'Olik gränsbild vid {k["namn"]}')
                post = {falt: k[falt] for falt in ('namn', 'fil', 'rorelse', 'fore', 'efter') if falt in k}
                register.append({
                    **post, 'kallfilm': film.name, 'fps': fps,
                    'personFranRuta': lo, 'personTillRuta': hi,
                    'dockaFranRuta': k['franRuta'], 'dockaTillRuta': k['tillRuta'],
                    'forstaBildSha256': start, 'sistaBildSha256': slut,
                })
        if [k['fil'] for k in register] != namn:
            raise ValueError('Filmstyckenas ordning stämmer inte med kapitlen.')
        metadata = {'kamera': plan['kamera'], 'typ': 'personfilm', 'klipp': register}
        (arbetsmapp / 'klipp.json').write_text(
            json.dumps(metadata, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        arbetsmapp.rename(ut)
    finally:
        if arbetsmapp.exists():
            shutil.rmtree(arbetsmapp)
    return len(register)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plan', type=Path)
    parser.add_argument('ut', type=Path)
    args = parser.parse_args()
    print(f'{dela(args.plan, args.ut)} personklipp i {args.ut}')
