// Skyddar: hans pengar i de anrop personen/ny_dealer.py --ankarklipp skriver (steg 6). Given ensam skrivs som förut (fyra
// ankarbilder och tre klipp); sekvensen från vilan till vilan (--fran-vilan) ger sex ankarbilder och fem klipp; ett steg
// över 3 s ger ett längre klipp som kostar därefter; en omgång i en annan fart (--fart) beställer inte ankarbilderna en
// gång till; filmen genom bara ankarbilderna (--bara-ankarbilder) är ett enda anrop utan referensfilm; och filmen med alla
// stadier (--en-film) är ett enda anrop med hela dockfilmen som referensfilm, prissatt efter dess längd; med flera givar
// (--plats 4,6) har den första givens ankarbilder som mellanbilder och vilan med alla korten som sista bild, i den
// upplösning som väljs (--upplosning); och en film med den andra källans givar (--kalla frasse) beställer bara de
// ankarbilder som källan har för sig (handbytet, landningen och korten på bordet). Varje anrop
// säger priset som filmen/fullmakt.ts räknar ur pristabellen, och ankarbildernas anrop ligger först i ordningen. Två olika
// anrop (samma film i 720p och 1080p, samma giv i två prov) får aldrig samma namn i liggaren eller samma fil, och samma
// anrop skrivet igen har samma namn.
// Kör steg 6 i en tillfällig mapp mot en omgång skriven här (steg 5 behöver editorn och Chrome); ingenting frågas av
// Runway. Utan Python hoppas testerna över och säger det; jämförelsen av dockans rutor mellan omgångar behöver OpenCV.
//   node --test personen/tester/ankarklipp-anrop.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {crc32, deflateSync} from 'node:zlib';
import {priceOf, type Policy} from '../../filmen/fullmakt.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const has = (code: string) => spawnSync(PYTHON, ['-c', code], {stdio: 'ignore', timeout: 60000}).status === 0;
// (the script's f-strings need Python 3.12; comparing two rounds' frames needs OpenCV, which the measuring environment has)
const hasPython = has('import sys; sys.exit(sys.version_info < (3, 12))'), hasCv = hasPython && has('import cv2, numpy');
const PRICES = (JSON.parse(readFileSync(path.join(CASINO, 'filmen/fullmakt.json'), 'utf8')) as Policy).prices;
const PROV = 'provet', ROUND = `domen/prov/${PROV}/original`;

/** A one-colour PNG, 8 x 8: what a frame of the doll is to the comparison between two rounds. */
function png(grey: number) {
  const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(8, 0); head.writeUInt32BE(8, 4); head.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.concat(Array.from({length: 8}, () => Buffer.from([0, ...Array(24).fill(grey)])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

/** A repo in a temporary folder with what steg 6 reads: the script, the price table, the camera, the person and her doll's collection. */
function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-ankarklipp-'));
  const put = (rel: string, data: string | Buffer = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json', 'standarden/table-live.ts', 'standarden/space.ts']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}, utseende: 'a woman with short red hair, wearing a grey shirt'}));
  put('dockan/rorelser/samling-vera.json', JSON.stringify({forval: {p4: 'lyft-vera-p4-danilo', 'till-skon': 'lyft-vera-till-skon', hem: 'lyft-vera-hem'}}));
  // (the body proof's answer as steg 4–5 saved it, with no hard faults: steg 6 reads it, and writes no call without one)
  put('personen/korningar/vera-holm/kropp-prov.json', JSON.stringify({harda: [], summa: {}, utanforGranserna: []}));
  const run =(...flags: string[]) => {
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV, ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.equal(r.status, 0, r.stderr || r.stdout);
  };
  const json = (rel: string) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  /** The calls of a round as steg 6 wrote them, by file name, and its kostnad.json. */
  const calls = (round: string) => { const dir = path.join(root, round, 'anrop'), all: Record<string, Call> = {};
    for (const f of readdirSync(dir)) if (f !== 'kostnad.json') all[f.replace(/\.json$/, '')] = json(`${round}/anrop/${f}`);
    return {all, cost: json(`${round}/anrop/kostnad.json`) as Cost}; };
  return {root, put, run, calls, done: () => rmSync(root, {recursive: true, force: true})};
}
type Call = {name: string; what: string; endpoint: string; expectCredits: number; inputSeconds?: number; ut: string;
  body: {model: string; promptText: string; duration?: number; promptImage?: {uri: string; position: string}[]; referenceVideos?: unknown[]; referenceImages?: {uri: string}[]}};
type Cost = {krediter: Record<string, number>; ordning: string[]; anrop: {ordning: number; fil: string; namn: string; sort: string; vad: string; krediter: number; ut: string}[]; laggs_forst?: string[];
  ankarbilder: Record<string, {bild: string; gjord: boolean; bestalld_i?: string}>};

const GIV = [['skon-till-bytet', 'A2.3', 'A2M'], ['bytet-till-platsen', 'A2M', 'A3P4C1'], ['handen-hem', 'A3P4C1', 'A2.3 med kortet']];
const REST = [['vilan-till-skon', 'A1', 'A2.3'], ...GIV, ['skon-till-vilan', 'A2.3 med kortet', 'A1 med kortet']];
/**
 * A round as steg 5 leaves it (dockans-rutor.json, the motion and the doll's frames): the deal alone, or the sequence from
 * rest to rest; `slow` is the doll's speed, `seconds` the reference film's length per step, `only` a film through the anchor
 * pictures alone, `one` a single film with the doll's whole film as its reference film, that many seconds long.
 */
function round(t: ReturnType<typeof sandbox>, dir: string, o: {rest?: boolean; slow?: number; seconds?: number[]; only?: boolean; one?: number} = {}) {
  const off = o.rest ? 25 : 0, n = o.rest ? 150 : 82, k = 1 / (o.slow ?? 1);
  const anchors = [...(o.rest ? [['A1', 0, 'a1.png']] : []), ['A2.3', off, 'start.png'], ['A2M', off + 29, 'a2m.png'], ['A3P4C1', off + 43, 'a3p4c1.png'], ['A2.3 med kortet', off + 81, 'sista.png'],
    ...(o.rest ? [['A1 med kortet', n - 1, 'a1-kort.png']] : [])] as [string, number, string][];
  const at = Object.fromEntries(anchors.map(([name, frame]) => [name, frame]));
  for (const [, frame] of anchors) t.put(`${dir}/docka-ruta-${String(frame * k).padStart(2, '0')}.png`, png(40 + frame));
  t.put(`${dir}/rorelse.json`, JSON.stringify({frameCount: n, frames: Array.from({length: n}, () => ({card: {c: [0, 0.05, -1], l: [0, 0, 1], n: [0, 0.6, 0.8]}}))}));
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p4-danilo', rutor: (n - 1) * k + 1, fps: 30, rygg: 'rod', tider: {meet: off + 29, ligger: off + 43},
    ...(o.rest ? {sekvens: {rorelser: ['lyft-vera-till-skon', 'lyft-vera-p4-danilo', 'lyft-vera-hem'], borjar: [0, 25, 106]}} : {}),
    ...(k !== 1 ? {fart: o.slow, rorelsens_rutor: n} : {}), ...(o.only ? {bara_ankarbilder: true} : {}), ...(o.one ? {en_film: {ref: 'dockfilm.mp4', ref_rutor: o.one * 30, ref_s: o.one, stilla_fore: 0, stilla_efter: o.one * 30 - ((n - 1) * k + 1)}} : {}),
    bilder: anchors.map(([ankare, ruta, ut]) => ({ankare, ruta, ut, fil: `docka-ruta-${String(ruta * k).padStart(2, '0')}.png`, text: `Pose ${ankare}.`, kortet: 'The card.'})),
    steg: (o.rest ? REST : GIV).map(([namn, fran, till], i) => { const s = o.seconds?.[i] ?? 3;
      return {nr: i + 1, namn, fran, till, dockrutor: [at[fran], at[till]], gor: `Step ${namn}.`,
        ...(o.only || o.one ? {} : {...(k !== 1 ? {filmrutor: [at[fran] * k, at[till] * k]} : {}), rutor_i_steget: (at[till] - at[fran]) * k + 1, ref: `ref-${i + 1}-${namn}.mp4`, ref_rutor: s * 30, ref_s: s, stilla_fore: 5, stilla_efter: 5}),
        ...(namn.includes('vilan') ? {huvud: 'He looks up.', kortet: 'No card is drawn.'} : {})}; })}));
}
/**
 * A round with several deals in one film, as steg 5 leaves it (--plats 4,6 --fran-vilan --en-film): each deal is 81 frames
 * after the 25 to the shoe, the way home 38; the anchors are the first deal's, and the last one is rest with every card on
 * the table. `seconds` is the reference film's length, the doll's whole film filled to whole seconds.
 */
function deals(t: ReturnType<typeof sandbox>, dir: string, seats: number[], seconds: number) {
  const starts = seats.map((_, i) => 25 + 81 * i), home = 25 + 81 * seats.length, n = home + 38, a3 = `A3P${seats[0]}C1`;
  const anchors = [['A1', 0, 'a1.png'], ['A2.3', 25, 'start.png'], ['A2M', 54, 'a2m.png'], [a3, 68, `${a3.toLowerCase()}.png`], ['A2.3 med kortet', 106, 'sista.png'], ['A1 med korten', n - 1, 'a1-korten.png']] as [string, number, string][];
  for (const [, frame] of anchors) t.put(`${dir}/docka-ruta-${String(frame).padStart(2, '0')}.png`, png(40 + frame));
  const card = {c: [0, 0.05, -1], l: [0, 0, 1], n: [0, 0.6, 0.8]};
  t.put(`${dir}/rorelse.json`, JSON.stringify({frameCount: n, frames: Array.from({length: n}, () => ({card}))}));
  const steps = [['vilan-till-skon', 'A1', 'A2.3', 0, 25], ['forsta-given', 'A2.3', 'A2.3 med kortet', 25, 106], ['de-andra-givarna', 'A2.3 med kortet', 'A2.3 med korten', 106, home], ['skon-till-vilan', 'A2.3 med korten', 'A1 med korten', home, n - 1]] as [string, string, string, number, number][];
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: `lyft-vera-p${seats[0]}-danilo`, rutor: n, fps: 30, rygg: 'rod', tider: {meet: 54, ligger: 68},
    sekvens: {rorelser: ['lyft-vera-till-skon', ...seats.map(s => `lyft-vera-p${s}-danilo`), 'lyft-vera-hem'], borjar: [0, ...starts, home],
      givar: seats.map((plats, i) => ({plats, rorelse: `lyft-vera-p${plats}-danilo`, rutor: [starts[i], starts[i] + 81], tider: {meet: starts[i] + 29, ligger: starts[i] + 43}})),
      lagda: seats.slice(0, -1).map((plats, i) => ({ruta: starts[i] + 82, plats, kort: card}))},
    en_film: {ref: 'ref-hela.mp4', ref_rutor: seconds * 30, ref_s: seconds, stilla_fore: Math.floor((seconds * 30 - n) / 2), stilla_efter: Math.ceil((seconds * 30 - n) / 2)},
    bilder: anchors.map(([ankare, ruta, ut]) => ({ankare, ruta, ut, fil: `docka-ruta-${String(ruta).padStart(2, '0')}.png`, text: `Pose ${ankare}.`, kortet: 'The card.'})),
    steg: steps.map(([namn, fran, till, r0, r1], i) => ({nr: i + 1, namn, fran, till, dockrutor: [r0, r1], gor: `Step ${namn}.`}))}));
}
const FRAMES = (seat: number) => [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['middle', `k-a3p${seat}c1.png`], ['middle', 'k-sista.png'], ['last', 'k-a1-korten.png']];
/** Every call says the price the client holds it to (filmen/fullmakt.ts priceOf): a call that says less is refused when it is placed. */
function priced(all: Record<string, Call>) {
  for (const [file, call] of Object.entries(all)) {
    const p = priceOf(call.body, PRICES, call.inputSeconds);
    assert.ok('credits' in p, `${file}: the price table has a row for it`);
    assert.equal(call.expectCredits, p.credits, `${file}: says the table's price`);
  }
}
const pictures = (c: Cost) => c.anrop.filter(x => x.sort === 'ankarbild').length;

test('the deal alone is written as before: four anchor pictures and three clips of 3 s, the pictures first', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run();
    const {all, cost} = t.calls(ROUND);
    assert.deepEqual(Object.keys(all).sort(), ['a23', 'a23-kort', 'a2m', 'a3', 'klipp-1', 'klipp-2', 'klipp-3']);
    priced(all);
    assert.deepEqual(['a23', 'a23-kort', 'a3', 'a2m'].map(x => all[x].expectCredits), [10, 8, 8, 8]);
    for (const x of ['klipp-1', 'klipp-2', 'klipp-3']) {
      assert.deepEqual([all[x].expectCredits, all[x].inputSeconds, all[x].body.duration, all[x].body.referenceVideos?.length], [85, 3, 3, 1], x);
      assert.deepEqual(all[x].body.promptImage?.map(p => p.position), ['first', 'last']);
      assert.match(all[x].body.promptText, /Her head stays bowed toward the table as in the frames and her eyes follow the card; she does not look up at the camera\. The card keeps its size all the way/);
      assert.doesNotMatch(all[x].body.promptText, /slow/);
    }
    // (each name ends with the call's own mark, and each clip is saved under it: skydd.py anropets_kannetecken)
    assert.match(all['klipp-1'].name, /^vera-ny-dealer-klipp-1-skon-till-bytet-[0-9a-f]{10}$/);
    assert.equal(all['klipp-1'].ut, `${ROUND}/ut/klipp-1-${all['klipp-1'].name.slice(-10)}.mp4`);
    assert.match(all.a23.name, /^vera-ny-dealer-a23-[0-9a-f]{10}$/); assert.equal(all.a23.ut, `${ROUND}/ut/start.png`, 'an anchor picture keeps its one file per anchor');
    assert.deepEqual(cost.ordning, ['a23', 'a23-kort', 'a3', 'a2m', 'klipp-1', 'klipp-2', 'klipp-3']);
    assert.deepEqual([cost.krediter.ankarbilder, cost.krediter.klipp, cost.krediter.A_alla], [34, 255, 289]);
  } finally { t.done(); }
});

test('from rest to rest: six anchor pictures and five clips, the two steps at rest say their own head and cards, and a step over 3 s costs its length', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true, seconds: [3, 3, 3, 3, 4]}); t.run();
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a23-kort', 'a3', 'a2m', 'a1', 'a1-kort', 'klipp-1', 'klipp-2', 'klipp-3', 'klipp-4', 'klipp-5']);
    assert.deepEqual(cost.anrop.map(x => [x.ordning, x.sort, x.krediter]), [[1, 'ankarbild', 10], [2, 'ankarbild', 8], [3, 'ankarbild', 8], [4, 'ankarbild', 8], [5, 'ankarbild', 9], [6, 'ankarbild', 8],
      [7, 'klipp', 85], [8, 'klipp', 85], [9, 'klipp', 85], [10, 'klipp', 85], [11, 'klipp', 113]]);
    for (const x of cost.anrop) assert.deepEqual([x.namn, x.vad, x.ut], [all[path.basename(x.fil, '.json')].name, all[path.basename(x.fil, '.json')].what, all[path.basename(x.fil, '.json')].ut]);
    // Rest is an edit of A2.3 with the doll's frame as the pose and the portrait for the face; rest with the card an edit of rest.
    assert.deepEqual(all.a1.body.referenceImages?.map(r => path.basename(r.uri)), ['start.png', 'docka-ruta-00.png', '1-portratt.jpg']);
    assert.deepEqual(all['a1-kort'].body.referenceImages?.map(r => path.basename(r.uri)), ['a1.png', 'docka-ruta-149.png']);
    assert.deepEqual(all['klipp-1'].body.promptImage?.map(p => path.basename(p.uri)), ['k-a1.png', 'k-start.png']);
    assert.deepEqual(all['klipp-5'].body.promptImage?.map(p => path.basename(p.uri)), ['k-sista.png', 'k-a1-kort.png']);
    assert.match(all['klipp-1'].body.promptText, /Step vilan-till-skon\. She holds still at the start and at the end as the reference video does\. She looks up\. No card is drawn\. A red card shows/);
    assert.doesNotMatch(all['klipp-1'].body.promptText, /follow the card|The card keeps its size/);
    assert.match(all['klipp-2'].body.promptText, /Her head stays bowed toward the table/);
    assert.deepEqual([all['klipp-5'].body.duration, all['klipp-5'].inputSeconds, all['klipp-4'].body.duration], [4, 4, 3]);
    assert.equal(cost.krediter.A_alla, 51 + 4 * 85 + 113);
  } finally { t.done(); }
});

test('with the cards laid on afterwards (--kort-efterat): four anchor pictures and no film, the landing an edit of A2.3 with the card under the hand, and nothing with a card lying on the table', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run('--fran-vilan', '--kort-efterat');
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a3', 'a2m', 'a1']);
    assert.deepEqual(cost.anrop.map(x => x.krediter), [10, 8, 8, 9]);
    assert.equal(cost.krediter.A_alla, 35);
    assert.deepEqual(Object.keys(cost.ankarbilder), ['A1', 'A2.3', 'A2M', 'A3P4C1']);
    assert.deepEqual(all.a3.body.referenceImages?.map(r => path.basename(r.uri)), ['start.png', 'docka-ruta-68.png']);
    assert.match(all.a3.body.promptText, /ready at the card shoe; no card lies on the table\. /);
    assert.match(all.a3.body.promptText, /The card she has laid lies face up at seat 4 under her hand/);
    assert.doesNotMatch(all.a3.body.promptText, /at the same pixels, the same place, size and angle: it does not move/);
    assert.match(all.a3.what, /en ändring av A2\.3, dockans ruta/);
    const wrong = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--fran-vilan', '--kort-efterat', '--en-film', '--steg', '6', '--prov', PROV], {cwd: t.root, encoding: 'utf8'});
    assert.notEqual(wrong.status, 0, '--kort-efterat writes no film of its own');
  } finally { t.done(); }
});

test('a round at half speed orders no anchor picture again: it takes them from the round at full speed, ordered or made', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    round(t, `${ROUND}/halv`, {rest: true, slow: 0.5}); t.run('--omgang', 'halv');
    const {all, cost} = t.calls(`${ROUND}/halv`);
    priced(all);
    assert.deepEqual(Object.keys(all).sort(), ['klipp-1', 'klipp-2', 'klipp-3', 'klipp-4', 'klipp-5'], 'no picture is ordered twice');
    assert.deepEqual([pictures(cost), cost.krediter.ankarbilder, cost.krediter.A_alla], [0, 0, 5 * 85]);
    assert.deepEqual(cost.laggs_forst, ['a23', 'a23-kort', 'a3', 'a2m', 'a1', 'a1-kort'].map(x => `${ROUND}/anrop/${x}.json`), 'the pictures\' calls in the first round are placed first, in their own order');
    assert.deepEqual(all['klipp-1'].body.promptImage?.map(p => p.uri), [`$file:${ROUND}/ut/k-a1.png`, `$file:${ROUND}/ut/k-start.png`]);
    assert.match(all['klipp-1'].name, /^vera-ny-dealer-halv-klipp-1-vilan-till-skon-[0-9a-f]{10}$/);
    assert.match(all['klipp-3'].body.promptText, /The whole movement is slow, exactly as slow and even as in the reference video/);
    assert.equal(cost.ankarbilder.A1.bestalld_i, `${ROUND}/anrop/a1.json`);
    // Once a picture is made it is simply used; a frame of the doll that differs gets a picture of its own.
    for (const f of ['a1.png', 'k-a1.png']) t.put(`${ROUND}/ut/${f}`);
    t.put(`${ROUND}/halv/docka-ruta-108.png`, png(250));
    t.run('--omgang', 'halv');
    const again = t.calls(`${ROUND}/halv`);
    assert.deepEqual([again.cost.ankarbilder.A1.gjord, again.cost.ankarbilder.A1.bestalld_i], [true, undefined]);
    assert.deepEqual(again.cost.anrop.filter(x => x.sort === 'ankarbild').map(x => [path.basename(x.fil), x.krediter]), [['a2m.json', 8]]);
    assert.equal(again.all.a2m.ut, `${ROUND}/halv/ut/a2m.png`);
  } finally { t.done(); }
});

test('the film through the anchor pictures alone is one call: first, middle and last pictures, no reference film, the length of the sequence', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    round(t, `${ROUND}/bara`, {rest: true, only: true}); t.run('--omgang', 'bara');
    const {all, cost} = t.calls(`${ROUND}/bara`);
    priced(all);
    assert.deepEqual(Object.keys(all), ['film']);
    const film = all.film;
    assert.deepEqual([film.endpoint, film.body.model, film.body.duration, film.expectCredits, film.inputSeconds, film.body.referenceVideos], ['/v1/image_to_video', 'kling_4', 5, 118, undefined, undefined]);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, path.basename(p.uri)]), [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['middle', 'k-a3p4c1.png'], ['middle', 'k-sista.png'], ['last', 'k-a1-kort.png']]);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio'], 'only the fields Runway documents for kling_4 image_to_video');
    for (const [namn] of REST) assert.match(film.body.promptText, new RegExp(`Step ${namn}\\.`));
    assert.deepEqual([cost.krediter.A_alla, cost.anrop.map(x => x.sort), cost.laggs_forst?.length], [118, ['film'], 6]);
  } finally { t.done(); }
});

test('one film with every stage is one call: the whole film of the doll as the reference film, priced by its length, and the anchor pictures as first, middle and last', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    round(t, `${ROUND}/en`, {rest: true, one: 5}); t.run('--omgang', 'en');
    const {all, cost} = t.calls(`${ROUND}/en`);
    priced(all);
    assert.deepEqual(Object.keys(all), ['film']);
    const film = all.film;
    assert.deepEqual([film.endpoint, film.body.model, film.body.duration, film.expectCredits, film.inputSeconds], ['/v1/image_to_video', 'kling_4', 5, 141, 5]);
    assert.deepEqual(film.body.referenceVideos, [{uri: `$file:${ROUND}/en/dockfilm.mp4`}]);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, path.basename(p.uri)]), [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['middle', 'k-a3p4c1.png'], ['middle', 'k-sista.png'], ['last', 'k-a1-kort.png']]);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio', 'referenceVideos'], 'only the fields Runway documents for kling_4 image_to_video');
    assert.match(film.body.promptText, /The woman in the first frame makes exactly the movement of the reference video, in its timing, moment by moment/);
    assert.match(film.body.promptText, /The middle frames show her at four moments of that same movement, in order: she is in each of them/);
    assert.doesNotMatch(film.body.promptText, /slow/);
    for (const [namn] of REST) assert.match(film.body.promptText, new RegExp(`Step ${namn}\\.`));
    assert.deepEqual([cost.krediter.A_alla, cost.anrop.map(x => x.sort), cost.laggs_forst?.length], [141, ['film'], 6]);
    // At half speed the doll's film is twice as long, and so are the film and its price.
    round(t, `${ROUND}/en-halv`, {rest: true, slow: 0.5, one: 10}); t.run('--omgang', 'en-halv');
    const slow = t.calls(`${ROUND}/en-halv`).all;
    priced(slow);
    assert.deepEqual([Object.keys(slow), slow.film.body.duration, slow.film.inputSeconds, slow.film.expectCredits], [['film'], 10, 10, 282]);
    assert.match(slow.film.body.promptText, /The whole movement is slow, exactly as slow and even as in the reference video/);
  } finally { t.done(); }
});

test('two deals in one film: the first deal\'s anchor pictures as middle pictures, rest with both cards as the last, the doll\'s whole film as the reference film, in the resolution chosen', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    deals(t, `${ROUND}/tva`, [4, 6], 9); t.run('--omgang', 'tva', '--upplosning', '720p');
    const {all, cost} = t.calls(`${ROUND}/tva`);
    priced(all);
    // The first deal is the one already made for the same person and camera: only the last picture is new, and it is ordered before the film.
    assert.deepEqual(Object.keys(all).sort(), ['a1-korten', 'film']);
    assert.deepEqual([cost.ordning, cost.anrop.map(x => [x.sort, x.krediter]), cost.laggs_forst?.length], [['a1-korten', 'film'], [['ankarbild', 8], ['film', 170]], 5]);
    const last = all['a1-korten'], film = all.film;
    assert.deepEqual(last.body.referenceImages?.map(r => path.basename(r.uri)), ['a1.png', 'docka-ruta-224.png'], 'rest with the cards is an edit of rest, the doll\'s last frame as the pose');
    assert.match(last.body.promptText, /Add exactly two playing cards lying flat on the table, face up, exactly where the two cards lie in the second image/);
    assert.equal(last.ut, `${ROUND}/tva/ut/a1-korten.png`);
    assert.deepEqual([film.endpoint, film.body.model, film.body.duration, film.inputSeconds, film.expectCredits], ['/v1/image_to_video', 'kling_4', 9, 9, 170]);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, path.basename(p.uri)]), FRAMES(4));
    assert.equal(film.body.promptImage?.at(-1)?.uri, `$file:${ROUND}/tva/ut/k-a1-korten.png`);
    assert.equal(film.body.promptImage?.[0].uri, `$file:${ROUND}/ut/k-a1.png`, 'the pictures of the first deal come from the round that has them');
    assert.deepEqual(film.body.referenceVideos, [{uri: `$file:${ROUND}/tva/ref-hela.mp4`}]);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio', 'referenceVideos'], 'only the fields Runway documents for kling_4 image_to_video');
    assert.equal((film.body as {ratio?: string}).ratio, 'auto_720p');
    assert.match(film.body.promptText, /ends exactly as the last frame shows her: upright at rest with both hands flat on the felt in front of her, about a shoulder width apart, and two cards lying face up on the table/);
    assert.match(film.body.promptText, /The middle frames show her at four moments of the first part of that movement, until the first card lies on the table/);
    assert.match(film.body.promptText, /In order: Step vilan-till-skon\. Step forsta-given\. Step de-andra-givarna\. Step skon-till-vilan\. She looks straight into the camera/);
    assert.match(film.body.promptText, /Exactly two cards are dealt, one after the other, and each stays exactly where it was laid/);
    assert.deepEqual([(cost as Cost & {filmen_i: unknown}).filmen_i, (cost as Cost & {givar: unknown}).givar, cost.krediter.A_alla], [{'720p': 170, '1080p': 254}, [4, 6], 178]);
    // 1080p is the default, as before, and the seats may be said again; other seats than the round was filmed with are refused.
    t.run('--omgang', 'tva', '--plats', '4,6', '--fran-vilan', '--en-film');
    const full = t.calls(`${ROUND}/tva`).all;
    priced(full);
    assert.deepEqual([full.film.expectCredits, (full.film.body as {ratio?: string}).ratio, full.film.body.duration], [254, 'auto_1080p', 9]);
    const other = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV, '--omgang', 'tva', '--plats', '4,5', '--fran-vilan', '--en-film'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.match(`${other.stdout}${other.stderr}`, /omgången är filmad med givar till plats 4, 6, inte med --plats 4,5/);
    const clips = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV, '--plats', '4,6'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.match(`${clips.stdout}${clips.stderr}`, /en enda film med flera givar: den görs med --ankarklipp --fran-vilan --en-film/);
  } finally { t.done(); }
});

test('the first card to all seven seats is one film of 21 s: the anchor pictures first, then the film at the table\'s price in either resolution', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    deals(t, ROUND, [1, 2, 3, 4, 5, 6, 7], 21); t.run();
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a23-kort', 'a3', 'a2m', 'a1', 'a1-korten', 'film']);
    assert.deepEqual(cost.anrop.map(x => [x.ordning, x.sort, x.krediter]), [[1, 'ankarbild', 10], [2, 'ankarbild', 8], [3, 'ankarbild', 8], [4, 'ankarbild', 8], [5, 'ankarbild', 9], [6, 'ankarbild', 8], [7, 'film', 593]]);
    const film = all.film;
    assert.deepEqual([film.body.duration, film.inputSeconds, film.expectCredits, film.body.referenceVideos?.length, (film.body as {ratio?: string}).ratio], [21, 21, 593, 1, 'auto_1080p']);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, path.basename(p.uri)]), FRAMES(1));
    assert.match(film.body.promptText, /seven cards lying face up on the table.+Exactly seven cards are dealt/);
    assert.match(all['a1-korten'].body.promptText, /Add exactly seven playing cards/);
    assert.match(all.a3.what, /Ankarbilden A3P1C1/);
    assert.deepEqual([cost.krediter.ankarbilder, cost.krediter.A_alla, (cost as Cost & {filmen_i: unknown}).filmen_i], [51, 644, {'720p': 395, '1080p': 593}]);
    t.run('--upplosning', '720p');
    const small = t.calls(ROUND).all;
    priced(small);
    assert.deepEqual([small.film.expectCredits, (small.film.body as {ratio?: string}).ratio], [395, 'auto_720p']);
    // The same film in 720p is another call: another name in the ledger and another file, so neither is refused as the
    // other or saved over it. The anchor pictures are the same calls and keep their names.
    assert.match(film.name, /^vera-ny-dealer-film-[0-9a-f]{10}$/); assert.equal(film.ut, `${ROUND}/ut/film-${film.name.slice(-10)}.mp4`);
    assert.notEqual(small.film.name, film.name); assert.notEqual(small.film.ut, film.ut);
    for (const x of ['a23', 'a23-kort', 'a3', 'a2m', 'a1', 'a1-korten']) assert.equal(small[x].name, all[x].name, x);
    // Written again as it was, every call has the name it had: one already placed is refused by the ledger, never placed twice.
    t.run();
    const again = t.calls(ROUND).all;
    assert.deepEqual(Object.fromEntries(Object.entries(again).map(([k, c]) => [k, [c.name, c.ut]])), Object.fromEntries(Object.entries(all).map(([k, c]) => [k, [c.name, c.ut]])));
  } finally { t.done(); }
});

test('the same deal in two proofs gets names of its own in the ledger, and a new frame of the doll gives its picture a new name', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run();
    const first = t.calls(ROUND).all;
    const ANNAT = 'domen/prov/annat/original';
    round(t, ANNAT);
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', 'annat'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.equal(r.status, 0, r.stderr);
    const other = t.calls(ANNAT).all;
    for (const x of Object.keys(first)) assert.notEqual(other[x].name, first[x].name, `${x}: the proof without --omgang is another call`);
    // The doll's frame for the handover is filmed anew in the first proof: its picture is another call, the others are not.
    t.put(`${ROUND}/docka-ruta-29.png`, png(200)); t.run();
    const again = t.calls(ROUND).all;
    assert.notEqual(again.a2m.name, first.a2m.name);
    for (const x of ['a23', 'a23-kort', 'a3']) assert.equal(again[x].name, first[x].name, x);
  } finally { t.done(); }
});

test('a call already in the ledger under its name from before the mark keeps that name and its file, so it is never placed twice', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run();
    const first = t.calls(ROUND).all;
    // The ledger as filmen/runway-api.ts writes it: the call's name and body, and the files it sent with their sha256.
    const old = (c: Call) => c.name.replace(/-[0-9a-f]{10}$/, '');
    const sent = (c: Call) => Object.fromEntries((JSON.stringify(c.body).match(/\$file:[^"]+/g) ?? []).map(u => u.slice(6)).filter(f => existsSync(path.join(t.root, f)))
      .map(f => [f, {sha256: createHash('sha256').update(readFileSync(path.join(t.root, f))).digest('hex'), bytes: 1}]));
    t.put('.runtime/runway-api/ledger.json', JSON.stringify({orders: ['a23', 'klipp-1'].map(x => ({name: old(first[x]), what: '', endpoint: first[x].endpoint, body: first[x].body, expectCredits: 1, files: sent(first[x])}))}));
    t.run();
    const again = t.calls(ROUND).all;
    assert.deepEqual([again.a23.name, again['klipp-1'].name, again['klipp-1'].ut], ['vera-ny-dealer-a23', 'vera-ny-dealer-klipp-1-skon-till-bytet', `${ROUND}/ut/klipp-1.mp4`]);
    assert.equal(again.a2m.name, first.a2m.name, 'a call the ledger does not have keeps its mark');
    // The doll's frame for A2.3 filmed anew under the same path: another call, with a mark of its own.
    t.put(`${ROUND}/docka-ruta-00.png`, png(222)); t.run();
    const ny = t.calls(ROUND).all.a23.name;
    assert.match(ny, /^vera-ny-dealer-a23-[0-9a-f]{10}$/); assert.notEqual(ny, first.a23.name);
  } finally { t.done(); }
});

test('the person\'s pictures that are sent are the ones the measuring read: a note beside them is never sent, and a missing one is said by name', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    // (a note whose name holds the picture's word sorts before the picture itself; the measuring reads the last picture by name)
    t.put('personen/bilder/vera-holm/3-halvfigur-anteckning.txt', 'hennes egna ord');
    t.put('personen/bilder/vera-holm/1-portratt-gammal.jpg');
    round(t, ROUND); t.run();
    const {all} = t.calls(ROUND);
    assert.deepEqual(all.a23.body.referenceImages?.map(r => r.uri).slice(1), ['personen/bilder/vera-holm/1-portratt.jpg', 'personen/bilder/vera-holm/3-halvfigur.jpg', 'personen/bilder/vera-holm/2-helfigur.jpg'].map(f => `$file:${f}`));
    rmSync(path.join(t.root, 'personen/bilder/vera-holm/3-halvfigur.jpg'));
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /steg 6: halvfiguren \(3-halvfigur\) finns inte i personen\/bilder\/vera-holm\//);
    assert.doesNotMatch(r.stderr, /StopIteration|Traceback/);
  } finally { t.done(); }
});

test('the clips of one deal in 720p cost the table\'s price for that resolution', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run('--upplosning', '720p');
    const {all, cost} = t.calls(ROUND);
    priced(all);
    for (const x of ['klipp-1', 'klipp-2', 'klipp-3']) assert.deepEqual([all[x].expectCredits, (all[x].body as {ratio?: string}).ratio, all[x].body.duration], [57, 'auto_720p', 3], x);
    assert.equal(cost.krediter.A_alla, 34 + 3 * 57);
  } finally { t.done(); }
});

test('a film with Frasse\'s gives (--kalla frasse) takes rest and the shoe from the round with Danilo\'s and orders the handover and the landing anew, and kostnad.json says which', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    // (the first round is the standard give, Danilo's: every anchor picture is ordered there, and made)
    deals(t, ROUND, [3, 4, 6], 12); t.run('--plats', '3,4,6', '--fran-vilan', '--en-film');
    const first = t.calls(ROUND).cost as Cost & {kalla: Kalla};
    assert.deepEqual([first.kalla.given, first.kalla.standard, first.kalla.variant], ['danilo', 'danilo', false]);
    assert.deepEqual(first.kalla.ankarbilder.ur_tidigare_omgang, [], 'the first round makes them all');
    assert.deepEqual(first.kalla.per_kalla, ['A2M', 'A3P3C1']);
    for (const f of ['a1.png', 'start.png', 'a2m.png', 'a3p3c1.png', 'sista.png', 'a1-korten.png']) { t.put(`${ROUND}/ut/${f}`); t.put(`${ROUND}/ut/k-${f}`); }
    // (the round with Frasse's gives: the doll stands the same at rest and at the shoe; the handover, the landing and where the cards lie are his own)
    const dir = `${ROUND}/frasse`; deals(t, dir, [3, 4, 6], 12);
    const rutor = JSON.parse(readFileSync(path.join(t.root, dir, 'dockans-rutor.json'), 'utf8'));
    const frasse = (x: string) => x.replace(/-danilo$/, '-frasse');
    t.put(`${dir}/dockans-rutor.json`, JSON.stringify({...rutor, giv: frasse(rutor.giv), kalla: 'frasse', sekvens: {...rutor.sekvens, rorelser: rutor.sekvens.rorelser.map(frasse), givar: rutor.sekvens.givar.map((g: {rorelse: string}) => ({...g, rorelse: frasse(g.rorelse)}))}}));
    for (const [ankare, grey] of [['A2M', 200], ['A3P3C1', 210], ['A2.3 med kortet', 220], ['A1 med korten', 230]] as [string, number][]) t.put(`${dir}/${rutor.bilder.find((b: {ankare: string}) => b.ankare === ankare).fil}`, png(grey));
    t.run('--plats', '3,4,6', '--fran-vilan', '--en-film', '--omgang', 'frasse', '--kalla', 'frasse');
    const {all, cost} = t.calls(dir), k = (cost as Cost & {kalla: Kalla}).kalla;
    priced(all);
    assert.deepEqual([k.given, k.standard, k.variant], ['frasse', 'danilo', true]);
    assert.deepEqual(k.ankarbilder, {nya: ['A2M', 'A3P3C1', 'A2.3 med kortet', 'A1 med korten'], ur_tidigare_omgang: ['A1', 'A2.3']}, 'what must be made anew when the source changes');
    assert.match(k.om, /Frasses giv \(en variant till Danilos, standardgiven\)/); assert.match(k.om, /handbytet \(A2M\) är ett per källa/);
    assert.deepEqual(cost.anrop.filter(x => x.sort === 'ankarbild').map(x => path.basename(x.fil)), ['a23-kort.json', 'a3.json', 'a2m.json', 'a1-korten.json'], 'only those four pictures are ordered');
    assert.deepEqual([cost.ankarbilder.A1.gjord, cost.ankarbilder['A2.3'].gjord, cost.ankarbilder.A2M.gjord], [true, true, false]);
    // (the film reads rest and the shoe from the first round and the others from this one)
    assert.deepEqual(all.film.body.promptImage?.map(p => p.uri), [`$file:${ROUND}/ut/k-a1.png`, `$file:${ROUND}/ut/k-start.png`, ...['a2m', 'a3p3c1', 'sista', 'a1-korten'].map(x => `$file:${dir}/ut/k-${x}.png`)]);
    assert.match(all.film.what, /lyft-vera-p3-frasse, lyft-vera-p4-frasse, lyft-vera-p6-frasse/);
    // (a round filmed with one source is not written as the other's)
    const wrong = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV, '--plats', '3,4,6', '--fran-vilan', '--en-film', '--omgang', 'frasse', '--kalla', 'danilo'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.notEqual(wrong.status, 0); assert.match(wrong.stderr, /omgången är filmad med Frasses giv, inte med --kalla danilo/);
  } finally { t.done(); }
});
type Kalla = {given: string; standard: string; variant: boolean; om: string; per_kalla: string[]; ankarbilder: {nya: string[]; ur_tidigare_omgang: string[]}};
