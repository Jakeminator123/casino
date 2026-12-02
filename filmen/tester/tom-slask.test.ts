// Skyddar: att efterarbetet tom-slask (filmen/efterarbete/tom-slask.py) tömmer lådan och bara den. På påhittade rutor av en
// låda där filmen har ritat en grå platta (korten som inte ska finnas där än), med en hand framför, en armskugga över och
// till sist en bunt som faller i lådan: plattan blir den tomma lådan, också i skuggan (i samma skugga), handen och bunten
// står kvar bit för bit, inget utanför lådan ändras, och från rutan där bunten har fallit tonas lappen bort. Och
// tidslinjen: vilka rutor i originalet som lappas (luckor fylls, ensamma rutor tas bort), och vilka rader som ska ha tom låda.
// Kärnans rena funktioner laddas utan att någon film avkodas. Utan Python med OpenCV (live-bj/python/.venv) hoppas testet
// över och säger det.
//   node --test filmen/tester/tom-slask.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {FEL_PROV} from './efterarbete-prov.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasCv = spawnSync(PYTHON, ['-c', 'import cv2, numpy'], {stdio: 'ignore', timeout: 60000}).status === 0;
const TOOL = path.join(CASINO, 'filmen/efterarbete/tom-slask.py');

/** Kör Python-koden med verktyget laddat som `ts` (och utan-liggande-kort som `ulk`) och läser det den skriver som JSON. */
function python(kod: string) {
  const forspel = [
    'import importlib.util, json, sys',
    `spec = importlib.util.spec_from_file_location('ts', ${JSON.stringify(TOOL)})`,
    'ts = importlib.util.module_from_spec(spec); spec.loader.exec_module(ts); ulk = ts.ulk',
    'import numpy as np, cv2',
  ].join('\n');
  const r = spawnSync(PYTHON, ['-X', 'utf8', '-c', `${forspel}\n${kod}`], {encoding: 'utf8', timeout: 120000});
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').at(-1)!);
}

test('the box is emptied where it should be, in a shadow too, and a hand in front, the falling bunch and everything outside the box stay as they were', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const r = python(String.raw`
H, W, T = 80, 60, 30
rng = np.random.default_rng(5)
yy, xx = np.mgrid[0:H, 0:W]
omr = (xx >= 15) & (xx < 45) & (yy >= 10) & (yy < 70)
mjuk = (cv2.GaussianBlur(omr.astype(np.float32), (0, 0), 1.5) * ulk.vidga(omr, 2)).astype(np.float32)
nedre = omr & (yy >= 50)
tom = np.zeros((H, W, 3), np.float32); tom[:] = (2, 172, 50)
kant = omr & ~((xx >= 17) & (xx < 43) & (yy >= 12) & (yy < 68))
tom[kant] = (185, 205, 195)                       # lådans glaskanter
stilla = tom.copy(); stilla[nedre & ~kant] = (200, 200, 205)   # den grå plattan i lådans botten
hand = lambda t: (5 <= t <= 7) & (xx >= 20) & (xx < 36) & (yy >= 14) & (yy < 40)
bunt = (xx >= 18) & (xx < 42) & (yy >= 55) & (yy < 70)
rutor = []
for t in range(T):
    I = stilla + rng.normal(0, 1.0, stilla.shape)
    if 10 <= t <= 12: I = np.where(omr[..., None], I * 0.6, I)
    I = np.where(hand(t)[..., None], np.array([205, 150, 120], np.float32), I)
    if t >= 20: I = np.where(bunt[..., None], np.array([240, 240, 240], np.float32), I)
    rutor.append(np.clip(I, 0, 255).astype(np.float32))
I = np.stack(rutor)
ut, alfor, fall = ts.lappa_rutor(I, tom, stilla, np.ones(T, np.float32), True, omr, nedre, mjuk)
fri = [t for t in list(range(0, 5)) + [8, 9] + list(range(13, 20))]
fel_tom = max(float(np.abs(ut[t][nedre & ~kant] - tom[nedre & ~kant]).mean()) for t in fri)
fel_skugga = max(float(np.abs(ut[t][nedre & ~kant] - tom[nedre & ~kant] * 0.6).mean()) for t in (10, 11, 12))
inre = lambda t: hand(t) & ~ulk.vidga(~hand(t), 3)
hand_rord = max(float(np.abs(ut[t][inre(t)] - I[t][inre(t)]).max()) for t in (5, 6, 7))
utanfor = max(float(alfor[t][~ulk.vidga(omr, 3)].max()) for t in range(T))
efter = max(float(np.abs(ut[t] - I[t]).max()) for t in range(20 + ts.TONA, T))
bunt_rord = max(float(np.abs(ut[t][bunt & ~ulk.vidga(~bunt, 3)] - I[t][bunt & ~ulk.vidga(~bunt, 3)]).max()) for t in range(20, T))
gra = [0.3] * 10 + [0.9] * 3 + [0.3] + [0.9] * 10 + [0.3] * 8 + [0.95] + [0.3] * 3
print(json.dumps({'tom': fel_tom, 'skugga': fel_skugga, 'hand': hand_rord, 'utanfor': utanfor, 'fall': fall, 'efter': efter,
                  'bunt': bunt_rord, 'tidslinje': ts.tidslinje(gra, 0.3).astype(int).tolist(),
                  'rader': [list(ts.tom_tid(r)) for r in ({'fore': {'iSlasken': 0}, 'efter': {'iSlasken': 0}},
                                                          {'fore': {'iSlasken': 0}, 'efter': {'iSlasken': 7}},
                                                          {'fore': {'iSlasken': 7}, 'efter': {'iSlasken': 7}}, {})]}))
`);
  assert.ok(r.tom < 3, `plattan är den tomma lådan (medelfel ${r.tom.toFixed(2)} steg)`);
  assert.ok(r.skugga < 6, `i armskuggan är den tomma lådan i samma skugga (medelfel ${r.skugga.toFixed(2)})`);
  assert.ok(r.hand < 0.5, `handen framför lådan står kvar (största ändring ${r.hand.toFixed(2)})`);
  assert.equal(r.utanfor, 0, 'utanför lådan ändras ingenting');
  assert.equal(r.fall, 20, 'bunten har fallit i ruta 20');
  assert.equal(r.efter, 0, 'när lappen har tonats bort är rutorna som de var');
  assert.ok(r.bunt < 0.5, `bunten som faller i lådan står kvar (största ändring ${r.bunt.toFixed(2)})`);
  assert.deepEqual(r.tidslinje, [...Array(10).fill(0), ...Array(14).fill(1), ...Array(12).fill(0)],
    'en lucka på en ruta mellan kort fylls, en ensam ruta med kort långt från de andra lappas inte');
  assert.deepEqual(r.rader, [[true, false], [true, true], [false, false], [false, false]],
    'tom låda före och efter; tom före och kort efter är släppet; kort före rörs inte; utan kortlägen rörs inget');
});

test('gor leaves no file and fails when a film cannot be read to its end or has other frames than the row, and answers only for a finished file', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const r = python(String.raw`${FEL_PROV}
ok = prov(ts.gor, film(5), film(10), rad({'iSlasken': 7}))
print(json.dumps({'ok': ok, 'kort': prov(ts.gor, film(3), film(10), rad({'iSlasken': 7})),
                  'skrap': prov(ts.gor, skrap(), film(10), rad({'iSlasken': 7})),
                  'original': prov(ts.gor, film(5), film(4), rad({'iSlasken': 7})),
                  'lamna': lamna_prov(), 'cli': cli(${JSON.stringify(TOOL)})}))
`);
  assert.equal(r.ok.fel, null, `en hel körning går igenom (${r.ok.fel})`);
  assert.equal(r.ok.svar.rutor, 5, 'svaret säger radens rutor');
  assert.deepEqual([r.ok.finns, r.ok.rutor, r.ok.halv], [true, 5, false], 'utfilen finns under sitt namn med radens rutor när svaret ges, och ingen tillfällig fil');
  for (const [namn, fall] of [['ett klipp med färre rutor än raden', r.kort], ['ett klipp som inte går att läsa', r.skrap], ['ett original som tar slut före radens sista ruta', r.original]] as const)
    assert.deepEqual([!!fall.fel, fall.finns, fall.halv], [true, false, false], `${namn}: fel och ingen fil (${fall.fel})`);
  assert.deepEqual(r.lamna, [true, false, false], 'en färdig fil med fel antal rutor lämnas inte, och den tillfälliga tas bort');
  assert.deepEqual(r.cli, [true, false], 'kommandot slutar med en annan kod än 0 och lämnar ingen fil');
});
