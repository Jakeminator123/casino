"""Mät handen vid en känd kroppshandled i ett kort filmfönster. Bara tal lämnar processen.

python -I live-bj/verktyg/mat_handled.py <film> <rorelse-0127.25.json> R 8215 8265 <ut.json>
"""
import argparse
import json
import math
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision


def knogplan(p):
    a, b = p[5] - p[0], p[17] - p[0]
    return float(a[0] * b[1] - a[1] * b[0])


def mat_hand(bild, led, andra, modell):
    h, w = bild.shape[:2]
    svar = []
    for andel in (0.15, 0.18, 0.20, 0.22, 0.24, 0.26, 0.28):
        sida = round(andel * w)
        x = max(0, min(w - sida, round(led[0] - sida / 2)))
        y = max(0, min(h - sida, round(led[1] - sida / 2)))
        rgb = cv2.cvtColor(bild[y:y+sida, x:x+sida], cv2.COLOR_BGR2RGB)
        hand = modell.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
        for i, punkter in enumerate(hand.hand_landmarks):
            p = np.array([(x + q.x * sida, y + q.y * sida) for q in punkter])
            av = float(np.linalg.norm(p[0] - led))
            if av > 0.02 * w or av >= np.linalg.norm(p[0] - andra):
                continue
            area = knogplan(p)
            svar.append((av, area, p, hand.hand_world_landmarks[i], sida))
    if not svar:
        return None
    basta = min(svar, key=lambda a: a[0])
    av, area, p, world, sida = basta
    # Samma sida och samma handled ska återfinnas i minst två utsnitt.
    samstammiga = {s for _, tri, q, _, s in svar if tri * area > 0 and math.dist(q[0], p[0]) < 0.012 * w}
    if len(samstammiga) < 2:
        return None
    return {'bildPx': p.round(1).tolist(), 'avstandPx': round(av, 1), 'utsnitt': sorted(samstammiga),
            'world': [[round(q.x, 5), round(q.y, 5), round(q.z, 5)] for q in world]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('film', type=Path)
    parser.add_argument('kropp', type=Path)
    parser.add_argument('hand', choices=('L', 'R'))
    parser.add_argument('forsta', type=int)
    parser.add_argument('sista', type=int)
    parser.add_argument('ut', type=Path)
    args = parser.parse_args()
    live = Path(__file__).resolve().parents[1]
    crop = json.loads((live / 'data/kalla.json').read_text(encoding='utf-8'))['crop']
    cap = cv2.VideoCapture(str(args.film))
    opts = vision.HandLandmarkerOptions(base_options=BaseOptions(
        model_asset_path=str(live / 'python/models/hand_landmarker.task'), delegate=BaseOptions.Delegate.CPU),
        running_mode=vision.RunningMode.IMAGE, num_hands=2, min_hand_detection_confidence=0.3,
        min_hand_presence_confidence=0.3)
    rutor = []
    with vision.HandLandmarker.create_from_options(opts) as modell:
        for ruta in json.loads(args.kropp.read_text(encoding='utf-8'))['frames']:
            if not args.forsta <= ruta['f'] <= args.sista:
                continue
            cap.set(cv2.CAP_PROP_POS_FRAMES, ruta['f'])
            ok, bild = cap.read()
            if not ok:
                raise ValueError(f"Filmruta {ruta['f']} kunde inte läsas")
            x, y, w, h = [crop[i] for i in ('x', 'y', 'width', 'height')]
            led = ruta['pose']['image'][16 if args.hand == 'R' else 15][:2]
            andra = ruta['pose']['image'][15 if args.hand == 'R' else 16][:2]
            matning = mat_hand(bild[y:y+h, x:x+w], led, andra, modell)
            rutor.append({'f': ruta['f'], 't': ruta['t'], 'kroppshandledPx': led, 'hand': matning})
    cap.release()
    if not rutor:
        raise ValueError('Inga uppmätta kroppsrutor i intervallet')
    args.ut.parent.mkdir(parents=True, exist_ok=True)
    args.ut.write_text(json.dumps({'sida': args.hand, 'rutor': rutor}, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
