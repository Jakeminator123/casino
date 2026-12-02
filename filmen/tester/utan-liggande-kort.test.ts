// Skyddar: att efterarbetet som tar bort liggande kort ur Viktors klipp (filmen/efterarbete/utan-liggande-kort.py) tar
// bort rätt kort och bara dem. På påhittade rutor, en filt med korn och ett tryckt streck, där ett vitt kort med turkos ram
// och rosa märke landar, en hand med skugga och en mörk ärm går över det och klippets eget kort till sist landar delvis
// ovanpå: kortet är borta där det syns och filten under är filten (med handens skugga på), handens och ärmens bildpunkter
// är orörda, och det egna kortet står kvar bit för bit. Och registret: vilka kort ett klipp tar bort, vilka det behåller
// (det som landar, det vändningen vänder, det rättningen rättar) och att insamlingen hoppas över.
// Kärnans rena funktioner laddas utan att något klipp avkodas; ingen film behövs. Utan Python med OpenCV
// (live-bj/python/.venv) hoppas testet över och säger det. Och för en rad i filmregistret (gor): vilket original som
// lånar ut sin tomma filt när radens original aldrig visar filten tom.
//   node --test filmen/tester/utan-liggande-kort.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasCv = spawnSync(PYTHON, ['-c', 'import cv2, numpy'], {stdio: 'ignore', timeout: 60000}).status === 0;
const TOOL = path.join(CASINO, 'filmen/efterarbete/utan-liggande-kort.py');

/** Kör Python-koden med verktyget laddat som `v` (utan att main körs) och läser det den skriver som JSON. */
function python(kod: string) {
  const forspel = [
    'import importlib.util, json, sys',
    `spec = importlib.util.spec_from_file_location('v', ${JSON.stringify(TOOL)})`,
    'v = importlib.util.module_from_spec(spec); spec.loader.exec_module(v)',
    'import numpy as np',
  ].join('\n');
  const r = spawnSync(PYTHON, ['-X', 'utf8', '-c', `${forspel}\n${kod}`], {encoding: 'utf8', timeout: 120000});
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').at(-1)!);
}

// Rutorna: 0–9 tom filt (en hand går förbi i 3–5), kortet ligger från ruta 10, handen och dess skugga går över det i
// 13–15, ärmen i 15–16, det egna kortet landar i ruta 20 över det gamla kortets hörn. Klippet är rutorna 12–25.
const SYNTET = String.raw`
H, W, T = 120, 160, 26
rng = np.random.default_rng(7)
korn = rng.normal(0, 6, (H, W, 1)).astype(np.float32)
filt = np.clip(np.array([40, 170, 70], np.float32) + korn * np.array([0.5, 1, 0.6], np.float32), 0, 255)
filt[58:60, :, :] *= 0.8  # ett tryckt streck
yy, xx = np.mgrid[0:H, 0:W]
def kort(x0, y0, x1, y1):
    m = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
    ram = m & ~((xx >= x0 + 2) & (xx < x1 - 2) & (yy >= y0 + 2) & (yy < y1 - 2))
    bild = np.zeros((H, W, 3), np.float32); bild[m] = (238, 242, 242); bild[ram] = (20, 200, 215)
    bild[(xx - x0 - 7) ** 2 + (yy - y0 - 7) ** 2 <= 4] = (220, 60, 200)
    return m, bild
gammal, gammal_bild = kort(40, 30, 84, 62)
egen, egen_bild = kort(70, 50, 114, 82)
hand = lambda t: (xx - (20 + 10 * (t - 12))) ** 2 / 14 ** 2 + (yy - 44) ** 2 / 9 ** 2 <= 1
skugga = lambda t: ((xx - (26 + 10 * (t - 12))) ** 2 / 15 ** 2 + (yy - 52) ** 2 / 10 ** 2 <= 1) & ~hand(t)
arm = lambda t: (yy >= 26) & (yy < 40) & (xx >= 30 + 8 * (t - 15)) & (xx < 60 + 8 * (t - 15))
rutor, framfor = [], []
for t in range(T):
    I = filt + rng.normal(0, 1.5, (H, W, 3)).astype(np.float32)
    if t >= 10: I = np.where(gammal[..., None], gammal_bild + rng.normal(0, 1.5, (H, W, 3)), I)
    if t >= 20: I = np.where(egen[..., None], egen_bild + rng.normal(0, 1.5, (H, W, 3)), I)
    f = np.zeros((H, W), bool)
    if 3 <= t <= 5 or 13 <= t <= 15:
        I = np.where(skugga(t)[..., None], I * 0.65, I)
        I = np.where(hand(t)[..., None], np.array([205, 150, 120], np.float32), I); f |= hand(t)
    if 15 <= t <= 16:
        I = np.where(arm(t)[..., None], np.array([62, 62, 68], np.float32), I); f |= arm(t)
    rutor.append(np.clip(I, 0, 255).round().astype(np.uint8)); framfor.append(f)
rutor = np.stack(rutor)
`;

test('a lying card is removed where it shows, the hand and the sleeve over it stay as they were, and the clip\'s own card stays whole', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const r = python(`${SYNTET}
E, gE = v.tom_filt(rutor[0:10])
S, gS = v.stilla_lage(rutor[10:20])
kv = v.kortvikt(S, E)
omrade = v.vidga(gammal, 12) & gE & gS
fel_filt, fel_skugga, rorda_framfor, rorda_egna, kortfarg_kvar, felt_tid = [], [], 0, 0, [], []
for t in range(12, T):
    I = rutor[t].astype(np.float32)
    skydd = egen if t >= 20 else np.zeros((H, W), bool)
    O, vikt = v.ta_bort_ruta(I, S, E, kv, omrade, skydd)
    synlig = gammal & ~framfor[t] & ~(egen if t >= 20 else np.zeros((H, W), bool))
    if 13 <= t <= 15:
        sk = synlig & skugga(t); synlig = synlig & ~skugga(t)
        fel_skugga.append(float(np.abs(O[sk] - filt[sk] * 0.65).mean()))
    fel_filt.append(float(np.abs(O[synlig] - filt[synlig]).mean()))
    kortfarg_kvar.append(float((v.kortfarg(O)[synlig] > 0).mean()))
    inre = v.vidga(~framfor[t], 1)
    rorda_framfor += int(((vikt > 0) & framfor[t] & ~inre).sum()) + int((O[framfor[t] & ~inre] != I[framfor[t] & ~inre]).any(-1).sum())
    if t >= 20: rorda_egna += int((O[egen] != I[egen]).any(-1).sum())
    if t >= 17: felt_tid.append(O[gammal & ~egen])
print(json.dumps({'filt': max(fel_filt), 'skugga': max(fel_skugga), 'framfor': rorda_framfor, 'egna': rorda_egna,
                  'kortfarg': max(kortfarg_kvar), 'flimmer': float(np.std(np.stack(felt_tid), axis=0).mean()),
                  'andra': int((v.ta_bort_ruta(rutor[12].astype(np.float32), S, E, kv, omrade, np.zeros((H, W), bool))[1][~v.vidga(gammal, 5)] > v.ANDRAD).sum())}))
`);
  assert.ok(r.filt < 4, `där kortet syntes är det filt (medelfel ${r.filt.toFixed(2)} färgsteg)`);
  assert.ok(r.skugga < 5, `handens skugga över kortet faller på filten (medelfel ${r.skugga.toFixed(2)})`);
  assert.ok(r.kortfarg < 0.005, `inget av kortets vitt, turkos eller rosa är kvar (${(r.kortfarg * 100).toFixed(2)} %)`);
  assert.equal(r.framfor, 0, 'handens och ärmens bildpunkter är orörda');
  assert.equal(r.egna, 0, 'klippets eget kort är orört');
  assert.ok(r.flimmer < 2.5, `filten där kortet låg flimrar inte mer än rutans brus (${r.flimmer.toFixed(2)})`);
  assert.equal(r.andra, 0, 'filten mer än fem bildpunkter från kortet (dess mjuka kant och skugga) ändras inte');
});

test('the register says which cards a clip removes and keeps, and the collection is left out', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const r = python(String.raw`
import tempfile, pathlib
rader = [
  {'fil': '01.mp4', 'rorelse': 'lyft-viktor-p1-danilo', 'fore': {'ankare': 'A2.3', 'paFilten': []}, 'efter': {'ankare': 'A3P1C1', 'paFilten': ['P1.C1']}},
  {'fil': '02.mp4', 'rorelse': 'lyft-viktor-hem-till-bytet-p1-danilo', 'fore': {'ankare': 'A3P1C1', 'paFilten': ['P1.C1']}, 'efter': {'ankare': 'bild:ab'}},
  {'fil': '03.mp4', 'rorelse': 'lyft-viktor-bytet-p2-danilo', 'fore': {'ankare': 'bild:ab', 'dockansBordslage': {'paFilten': ['P1.C1']}}, 'efter': {'ankare': 'A3P2C1', 'paFilten': ['P1.C1', 'P2.C1']}},
  {'fil': '04.mp4', 'rorelse': 'lyft-viktor-ratta-p2c1', 'fore': {'ankare': 'A3P2C1', 'paFilten': ['P1.C1', 'P2.C1']}, 'efter': {'ankare': 'A3P2C1', 'paFilten': ['P1.C1', 'P2.C1']}},
  {'klipp': '05.mp4', 'familj': 'VAND-EGET', 'franAnkare': 'A1', 'tillAnkare': 'A1', 'fore': {'ankare': 'A1', 'paFilten': ['D.C1', 'D.C2', 'P1.C1']}, 'efter': {'ankare': 'A1', 'paFilten': ['D.C1', 'D.C2', 'P1.C1']}},
  {'fil': '06.mp4', 'rorelse': 'lyft-viktor-kort-in', 'fore': {'ankare': 'A1', 'paFilten': ['D.C1', 'D.C2', 'P1.C1']}, 'efter': {'ankare': 'upptag-D', 'paFilten': ['P1.C1']}},
]
with tempfile.TemporaryDirectory() as d:
    f = pathlib.Path(d) / 'klipp.json'; f.write_text(json.dumps({'kamera': 'plats4', 'klipp': rader}), encoding='utf-8')
    _, s = v.las_serie(f)
    f.write_text(json.dumps({'kamera': 'plats4', 'klipp': [{'fil': '01.mp4', 'rorelse': 'lyft-viktor-peka-pekfinger-p1', 'fore': {'ankare': 'A1V'}, 'efter': {'ankare': 'A1V'}}]}), encoding='utf-8')
    _, peka = v.las_serie(f)
print(json.dumps([{'gamla': k['gamla'], 'egna': k['egna'], 'utanfor': k['utanfor']} for k in s + peka] + [sorted(v.valda(s, '02-04'))]))
`);
  assert.deepEqual(r.slice(0, 7), [
    {gamla: [], egna: ['P1.C1'], utanfor: false},
    {gamla: ['P1.C1'], egna: [], utanfor: false},
    {gamla: ['P1.C1'], egna: ['P2.C1'], utanfor: false},
    {gamla: ['P1.C1'], egna: ['P2.C1'], utanfor: false},
    {gamla: ['D.C1', 'P1.C1'], egna: ['D.C2'], utanfor: false},
    {gamla: ['D.C1', 'D.C2', 'P1.C1'], egna: [], utanfor: true},
    {gamla: [], egna: [], utanfor: false},
  ], 'en serie utan kortläge (pekningen, markerna) har inget att ta bort');
  assert.deepEqual(r[7], [1, 2, 3], '--klipp 02-04 väljer på filnamnens nummer');
});

test('a row whose original never shows the felt empty borrows it from the same round\'s original, else from the one with the longest empty table', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const r = python(String.raw`
tomt = {'paFilten': []}
def klipp(o, i, a, b, fore, efter, **x):
    return {'slag': 'klipp', 'id': f'{o}/{i}', 'original': o, 'rutor': [a, b], 'fore': {'paFilten': fore}, 'efter': {'paFilten': efter}, **x}
rader = [{'slag': 'original', 'id': o, 'fil': f'{o}.mp4'} for o in ('runda1-1', 'runda1-2', 'insats', 'marker', 'beslut')] + [
  klipp('runda1-1', '01', 0, 25, [], []), klipp('runda1-1', '02', 25, 60, [], ['P1.C1']),
  klipp('runda1-2', '03', 0, 30, ['P1.C1'], ['P1.C1']),
  klipp('insats', '01', 0, 259, [], []), klipp('insats', '02', 259, 290, [], ['P4.C1']),
  klipp('marker', '01', 0, 72, [], []) | {'fore': {'treMarker': 'brickan', 'paFilten': []}},
  klipp('beslut', '01', 0, 32, ['P4.C1'], ['P4.C1'])]
val = lambda i: v.reservens_original(next(x for x in rader if x.get('id') == i), rader, None)[1].stem
print(json.dumps([val('runda1-2/03'), val('beslut/01')]))
`);
  assert.deepEqual(r, ['runda1-1', 'insats'], 'samma runda först; annars originalet med längst tomt bord, aldrig ett med marker');
});
