// Skyddar: att den levande bakgrunden (filmen/efterarbete/levande-bakgrund.py) bara byter det som lever i rummet och
// aldrig bordet, att den levande filmen passas mot plattan, att slingan går runt utan hopp, och att dealern läggs över
// med sin täckning utan mörk rand när han skalas. På påhittade bilder; kärnans funktioner laddas utan att någon film
// avkodas. Bordets kontur läses ur kortplatser-i-bilden.ts (Node). Utan Python med OpenCV (live-bj/python/.venv) hoppas
// testet över och säger det.
//   node --test filmen/tester/levande-bakgrund.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasCv = spawnSync(PYTHON, ['-c', 'import cv2, numpy'], {stdio: 'ignore', timeout: 60000}).status === 0;
const TOOL = path.join(CASINO, 'filmen/efterarbete/levande-bakgrund.py');
const skip = !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)';

/** Kör Python-koden med verktyget laddat som `lb` och läser det den skriver sist som JSON. */
function python(kod: string) {
  const forspel = [
    'import importlib.util, json, sys',
    `spec = importlib.util.spec_from_file_location('lb', ${JSON.stringify(TOOL)})`,
    'lb = importlib.util.module_from_spec(spec); spec.loader.exec_module(lb)',
    'import numpy as np, cv2',
  ].join('\n');
  const r = spawnSync(PYTHON, ['-X', 'utf8', '-c', `${forspel}\n${kod}`], {encoding: 'utf8', timeout: 180000, cwd: CASINO});
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').at(-1)!);
}

test('only what lives in the room is replaced, never the table, and the table is the live table through the camera', {skip}, () => {
  const r = python(String.raw`
H, W, T = 240, 320, 20
rng = np.random.default_rng(3)
bas = np.clip(cv2.GaussianBlur(rng.uniform(0, 255, (H, W, 3)).astype(np.float32), (0, 0), 3) * 1.5 - 60, 0, 255)
skydd = np.zeros((H, W), np.float32); skydd[150:] = 1            # bordet: allt under rad 150
F = []
for t in range(T):
    r = bas + rng.normal(0, 0.6, bas.shape)                       # filmens brus i det stilla
    x = 40 + 8 * t
    r[30:90, x:x + 20] = 230                                     # en gäst som går förbi i rummet
    r[170:200, 100 + t:140 + t] = 20                             # bordet rör sig i filmen: får aldrig synas
    F.append(np.clip(r, 0, 255).astype(np.uint8))
M, D = lb.lever(F, skydd, 1.0)
B = lb.bordet(1728, 972, 16)
print(json.dumps({'gast': float(M[40:80, 100:200].min()), 'langtBort': float(M[5:20, 290:315].max()),
                  'bordet': float(M[150:].max()), 'kant': float(M[140:150].max()),
                  'skyddFilten': float(B[700, 860]), 'skyddRelingen': float(B[545, 860]), 'skyddSkon': float(B[490, 1400]),
                  'skyddRummet': float(B[300, 860]), 'skyddOvanRelingen': float(B[470, 860])}))
`);
  assert.equal(r.gast, 1, 'där gästen går byts rummet helt');
  assert.equal(r.langtBort, 0, 'långt från det som lever står plattan kvar');
  assert.equal(r.bordet, 0, 'bordet byts aldrig, också där det rör sig i filmen');
  assert.ok(r.kant < 1, 'och masken går mjukt ned mot bordet');
  assert.equal(r.skyddFilten, 1, 'filten är bord');
  assert.equal(r.skyddRelingen, 1, 'relingen längs dealerns kant är bord');
  assert.equal(r.skyddSkon, 1, 'skon är bord');
  assert.equal(r.skyddRummet, 0, 'rummet bakom bordet är inte bord');
  assert.ok(r.skyddOvanRelingen < 0.05, `en bit ovanför relingens marginal är rummet (${r.skyddOvanRelingen})`);
});

test('the living film is fitted to the plate: a shifted and scaled frame lands within a fraction of a pixel', {skip}, () => {
  const r = python(String.raw`
H, W = 360, 640
rng = np.random.default_rng(7)
S = np.clip(cv2.GaussianBlur(rng.uniform(0, 255, (H, W, 3)).astype(np.float32), (0, 0), 2.5) * 2 - 128, 0, 255)
A = np.array([[1.004, 0.002, 3.4], [-0.002, 1.004, -2.2]], np.float32)   # filmens ruta: plattan flyttad och skalad
L0 = cv2.warpAffine(S, A, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)   # plattans punkt x syns i A x
rum = np.ones((H, W), np.float32); rum[300:] = 0
mx, my, hom = lb.passa(S, L0, rum)
R = lb.rata(L0, mx, my)
yy, xx = np.mgrid[0:H, 0:W]
fx, fy = A[0, 0] * xx + A[0, 1] * yy + A[0, 2], A[1, 0] * xx + A[1, 1] * yy + A[1, 2]   # var plattans punkt ligger i rutan
inne = (slice(30, 270), slice(30, 610))
print(json.dumps({'fel': float(np.hypot(mx - fx, my - fy)[inne].max()), 'bild': float(np.abs(R - S)[inne].mean()),
                  'kvar': lb.kvarvarande(S, R, rum > 0.5)['storst']}))
`);
  assert.ok(r.fel < 0.3, `kartan tar plattans punkt till rutans (största fel ${r.fel.toFixed(2)} bildpunkter)`);
  assert.ok(r.bild < 2, `den rätade rutan ligger på plattan (medelskillnad ${r.bild.toFixed(2)} steg)`);
  assert.ok(r.kvar < 0.5, `och kontrollen mäter det, inom sin egen osäkerhet (${r.kvar})`);
});

test('the loop drops the repeated last frames and goes round without a jump', {skip}, () => {
  const r = python(String.raw`
H, W, n = 40, 60, 50
rng = np.random.default_rng(1)
bas = rng.uniform(40, 200, (H, W, 3)).astype(np.float32)
# (filmmodellens rutor driver sakta bort från första bilden, som Kling 4:s: skarven blir ett hopp som är flera vanliga steg)
F = [np.clip(bas + 0.04 * t + rng.normal(0, 0.3, bas.shape), 0, 255).astype(np.float32) for t in range(n)]
F = [f.astype(np.uint8) for f in F]
F += [F[-1].copy() for _ in range(4)]                                                                    # filmmodellen håller sista bilden
ut, tal = lb.slinga(F, 6)
steg = [float(np.abs(ut[(i + 1) % len(ut)].astype(np.float32) - ut[i]).mean()) for i in range(len(ut))]
print(json.dumps({**tal, 'storstaSteg': max(steg), 'median': float(np.median(steg))}))
`);
  assert.equal(r.bortUpprepning, 4, 'de upprepade sista rutorna tas bort');
  assert.equal(r.rutor, 50 - 6, 'slingan blir övergången kortare');
  assert.ok(r.hoppUtan > 4 * r.median, `utan övergången hade skarven hoppat (${r.hoppUtan.toFixed(2)} mot vanliga ${r.median.toFixed(2)})`);
  assert.ok(r.storstaSteg < 2 * r.median, `ingen ruta i slingan, inte heller skarven, hoppar (största steg ${r.storstaSteg.toFixed(2)}, median ${r.median.toFixed(2)})`);
});

test('the dealer is laid over with his coverage, and scaling him leaves no dark rim', {skip}, () => {
  const r = python(String.raw`
h, w = 90, 160
r = np.zeros((h, w, 4), np.uint8)
yy, xx = np.mgrid[0:h, 0:w]
a = np.clip((60 - np.hypot(xx - 80, yy - 45)) / 6, 0, 1)                 # en mjuk rund kant
r[..., 3] = np.round(a * 255); r[..., :3] = np.where(a[..., None] > 0, 250, 0)   # rak färg, svart där han inte täcker
ut = {}
for namn, (W, H) in {'samma': (160, 90), 'storre': (288, 162), 'mindre': (96, 54)}.items():
    c, al = lb.formultiplicera(r, W, H)
    B = np.full((H, W, 3), 250, np.float32)
    ut[namn] = float(lb.lagg(c, al, B).min())
c, al = lb.formultiplicera(r, 160, 90)
B = np.full((90, 160, 3), 30, np.float32)
o = lb.lagg(c, al, B)
ut['inne'] = float(o[45, 80, 0]); ut['ute'] = float(o[2, 2, 0]); ut['halv'] = float(o[45, 80 + 57, 0])
print(json.dumps(ut))
`);
  for (const k of ['samma', 'storre', 'mindre']) assert.ok(r[k] >= 249, `över en bakgrund i hans färg syns ingen rand (${k}: minst ${r[k]})`);
  assert.ok(Math.abs(r.inne - 250) < 0.5 && Math.abs(r.ute - 30) < 0.5, 'där han täcker är det han, där han inte täcker bakgrunden');
  assert.ok(r.halv > 30 && r.halv < 250, `i kanten blandas de (${r.halv})`);
});
