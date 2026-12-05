// Skyddar: hans pengar i de anrop personen/ny_dealer.py --ankarklipp skriver (steg 6), och att ankarbilderna tas ur
// personens bibliotek innan något beställs (Jakob 2026-12-03). Korten är ett lager i dockans tagning: ankarbilderna har inga
// liggande kort utom det som just har landat, och referensfilmerna är i filmmodellens 24 bilder/s. Given ensam skrivs med
// fyra ankarbilder och tre klipp; sekvensen från vilan till vilan (--fran-vilan) med fyra ankarbilder och fyra klipp, där
// vilan igen är samma bild som vilan i början och det sista klippet går från kortet hem till vilan; ett steg över 3 s ger ett
// längre klipp som kostar därefter; en omgång i en annan fart (--fart) beställer inte ankarbilderna en gång till; filmen
// genom bara ankarbilderna (--bara-ankarbilder) är ett enda anrop utan referensfilm; filmen med alla stadier (--en-film) ett
// enda anrop med hela tagningen som referensfilm, prissatt efter dess längd; med flera givar (--plats 4,6) har den första
// givens ankarbilder som mellanbilder och vilan med det sista kortet som sista bild, i den upplösning som väljs
// (--upplosning); och en film med den andra källans givar (--kalla frasse) beställer bara de ankarbilder där dockan står
// annorlunda. En bild ur biblioteket tas när dockans ruta är samma som den bilden gjordes efter, hans Bra först, aldrig
// en han har sagt Inte bra om eller en med en annan grundmin; och --till-biblioteket sparar omgångens egna, lagda och
// hämtade bilder där. Varje anrop säger priset som filmen/fullmakt.ts räknar ur pristabellen, och ankarbildernas anrop ligger
// först i ordningen. Två olika anrop (samma film i 720p och 1080p, samma giv i två prov) får aldrig samma namn i liggaren
// eller samma fil, och samma anrop skrivet igen har samma namn.
// Kör steg 6 i en tillfällig mapp mot en omgång skriven här (steg 5 behöver editorn och Chrome); ingenting frågas av
// Runway. Utan Python hoppas testerna över och säger det; jämförelsen av dockans rutor behöver OpenCV.
//   node --test personen/tester/ankarklipp-anrop.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {crc32, deflateSync} from 'node:zlib';
import {priceOf, type Policy} from '../../filmen/fullmakt.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const has = (code: string) => spawnSync(PYTHON, ['-c', code], {stdio: 'ignore', timeout: 60000}).status === 0;
// (the script's f-strings need Python 3.12; comparing the doll's frames needs OpenCV, which the measuring environment has)
const hasPython = has('import sys; sys.exit(sys.version_info < (3, 12))'), hasCv = hasPython && has('import cv2, numpy');
const PRICES = (JSON.parse(readFileSync(path.join(CASINO, 'filmen/fullmakt.json'), 'utf8')) as Policy).prices;
const PROV = 'provet', ROUND = `domen/prov/${PROV}/original`;
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/** A one-colour PNG, 8 x 8: what a frame of the doll is to the comparison between two frames. */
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
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json', 'standarden/table-live.ts', 'standarden/space.ts', 'dockan/rorelsekatalog.json']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  // (the register's writer, as --till-biblioteket runs it: the repo's own, writing in this folder)
  put('lagret/filmregister.ts', `import {kommando} from ${JSON.stringify(pathToFileURL(path.join(CASINO, 'lagret/filmregister.ts')).href)};\nprocess.exitCode = await kommando(process.argv.slice(2), process.cwd());\n`);
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}, utseende: 'a woman with short red hair, wearing a grey shirt'}));
  put('dockan/rorelser/samling-vera.json', JSON.stringify({forval: {p4: 'lyft-vera-p4-danilo', 'till-skon': 'lyft-vera-till-skon', hem: 'lyft-vera-hem'}}));
  // (the body proof's answer as steg 4–5 saved it, with no hard faults: steg 6 reads it, and writes no call without one)
  put('personen/korningar/vera-holm/kropp-prov.json', JSON.stringify({harda: [], summa: {}, utanforGranserna: []}));
  const go = (...flags: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--ankarklipp', '--steg', '6', '--prov', PROV, ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
  const run = (...flags: string[]) => { const r = go(...flags); assert.equal(r.status, 0, r.stderr || r.stdout); return r; };
  const json = (rel: string) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  /** The calls of a round as steg 6 wrote them, by file name, and its kostnad.json. */
  const calls = (round: string) => { const dir = path.join(root, round, 'anrop'), all: Record<string, Call> = {};
    for (const f of readdirSync(dir)) if (f !== 'kostnad.json') all[f.replace(/\.json$/, '')] = json(`${round}/anrop/${f}`);
    return {all, cost: json(`${round}/anrop/kostnad.json`) as Cost}; };
  return {root, put, go, run, json, calls, done: () => rmSync(root, {recursive: true, force: true})};
}
type Call = {name: string; what: string; endpoint: string; expectCredits: number; inputSeconds?: number; ut: string;
  body: {model: string; promptText: string; duration?: number; promptImage?: {uri: string; position: string}[]; referenceVideos?: unknown[]; referenceImages?: {uri: string}[]}};
type Found = {tagen: string | null; provade: {id: string; fann: string}[]};
type Cost = {krediter: Record<string, number>; ordning: string[]; anrop: {ordning: number; fil: string; namn: string; sort: string; vad: string; krediter: number; ut: string}[]; laggs_forst?: string[];
  ankarbilder: Record<string, {bild: string; kbild: string; ur: string; gjord: boolean; bestalld_i?: string; samma_som?: string; bibliotek?: string}>; bibliotek: Record<string, Found | string>};

const TOM = {paFilten: [], iHanden: 0, iSlasken: 0}, HAND = {...TOM, iHanden: 1}, KORT = (p: number) => ({...TOM, paFilten: [`P${p}.C1`]});
type Anchor = [name: string, frame: number, out: string, schema: string, bord: object];
const GIV = [['skon-till-bytet', 'A2.3', 'A2M'], ['bytet-till-platsen', 'A2M', 'A3P4C1'], ['handen-hem', 'A3P4C1', 'A2.3 med kortet']];
const REST = [['vilan-till-skon', 'A1', 'A2.3'], GIV[0], GIV[1], ['platsen-till-vilan', 'A3P4C1', 'A1 igen']];
/** The doll's frame for an anchor: one grey per frame, and rest again the same as rest at the start (the same pose). */
const grey = (name: string, frame: number) => 40 + (name === 'A1 igen' ? 0 : frame) % 200;
/**
 * A round as steg 5 leaves it (dockans-rutor.json with the cards as a layer, the motion and the doll's frames): the deal
 * alone, or the sequence from rest to rest; `slow` is the doll's speed, `seconds` the reference film's length per step,
 * `only` a film through the anchor pictures alone, `one` a single film with the doll's whole take as its reference film,
 * that many seconds long. The reference films are in 24 frames per second.
 */
function round(t: ReturnType<typeof sandbox>, dir: string, o: {rest?: boolean; slow?: number; seconds?: number[]; only?: boolean; one?: number} = {}) {
  const off = o.rest ? 25 : 0, n = o.rest ? 150 : 82, k = 1 / (o.slow ?? 1);
  const anchors: Anchor[] = [...(o.rest ? [['A1', 0, 'a1.png', 'A1', TOM]] as Anchor[] : []), ['A2.3', off, 'start.png', 'A2.3', TOM], ['A2M', off + 29, 'a2m.png', 'A2M', HAND],
    ['A3P4C1', off + 43, 'a3p4c1.png', 'A3P4C1', KORT(4)], ...(o.rest ? [['A1 igen', n - 1, 'a1-igen.png', 'A1', TOM]] as Anchor[] : [['A2.3 med kortet', n - 1, 'sista.png', 'A2.3', KORT(4)]] as Anchor[])];
  const at = Object.fromEntries(anchors.map(([name, frame]) => [name, frame]));
  for (const [name, frame] of anchors) t.put(`${dir}/docka-ruta-${String(frame * k).padStart(2, '0')}.png`, png(grey(name, frame)));
  t.put(`${dir}/rorelse.json`, JSON.stringify({frameCount: n, frames: Array.from({length: n}, () => ({card: {c: [0, 0.05, -1], l: [0, 0, 1], n: [0, 0.6, 0.8]}}))}));
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p4-danilo', rutor: (n - 1) * k + 1, fps: 30, rygg: 'rod', kortlager: true, tider: {meet: off + 29, ligger: off + 43},
    ...(o.rest ? {sekvens: {rorelser: ['lyft-vera-till-skon', 'lyft-vera-p4-danilo', 'lyft-vera-hem'], borjar: [0, 25, 106]}} : {}),
    ...(k !== 1 ? {fart: o.slow, rorelsens_rutor: n} : {}), ...(o.only ? {bara_ankarbilder: true} : {}),
    ...(o.one ? {en_film: {ref: 'dockfilm.mp4', ref_fps: 24, ref_rutor: o.one * 24, ref_s: o.one, stilla_fore: 0, stilla_efter: o.one * 24 - Math.round(((n - 1) * k) * 0.8) - 1}} : {}),
    bilder: anchors.map(([ankare, ruta, ut, schema, bord]) => ({ankare, schema, bord, ruta, ut, fil: `docka-ruta-${String(ruta * k).padStart(2, '0')}.png`, text: `Pose ${ankare}.`, kortet: 'The card.'})),
    steg: (o.rest ? REST : GIV).map(([namn, fran, till], i) => { const s = o.seconds?.[i] ?? 3, L = Math.round((at[till] - at[fran]) * k * 0.8) + 1;
      return {nr: i + 1, namn, fran, till, dockrutor: [at[fran], at[till]], gor: `Step ${namn}.`,
        ...(o.only || o.one ? {} : {...(k !== 1 ? {filmrutor: [at[fran] * k, at[till] * k]} : {}), rutor_i_steget: L, ref: `ref-${i + 1}-${namn}.mp4`, ref_fps: 24, ref_rutor: s * 24, ref_s: s, stilla_fore: 5, stilla_efter: s * 24 - L - 5}),
        ...(namn.includes('vilan') ? {huvud: 'He looks up.', kortet: namn === 'platsen-till-vilan' ? 'The card he has just laid lies face up at seat 4, untouched, until his right hand has come back from it to rest in front of him.' : 'No card is drawn.'} : {})}; })}));
}
/**
 * A round with several deals in one film, as steg 5 leaves it (--plats 4,6 --fran-vilan --en-film): each deal is 81 frames
 * after the 25 to the shoe, the way home 38, directly from the last place to rest so that the tail carries the last card
 * home; the anchors are the first deal's, and the last one is rest with the last card. `seconds` is the reference film's
 * length, the doll's whole take filled to whole seconds.
 */
function deals(t: ReturnType<typeof sandbox>, dir: string, seats: number[], seconds: number) {
  const starts = seats.map((_, i) => 25 + 81 * i), home = 25 + 81 * seats.length, n = home + 38, a3 = `A3P${seats[0]}C1`, last = `A3P${seats.at(-1)}C1`;
  const anchors: Anchor[] = [['A1', 0, 'a1.png', 'A1', TOM], ['A2.3', 25, 'start.png', 'A2.3', TOM], ['A2M', 54, 'a2m.png', 'A2M', HAND], [a3, 68, `${a3.toLowerCase()}.png`, a3, KORT(seats[0])],
    ['A1 med kortet', n - 1, 'a1-kort.png', 'A1', KORT(seats.at(-1)!)]];
  for (const [name, frame] of anchors) t.put(`${dir}/docka-ruta-${String(frame).padStart(2, '0')}.png`, png(grey(name, frame)));
  const card = {c: [0, 0.05, -1], l: [0, 0, 1], n: [0, 0.6, 0.8]};
  t.put(`${dir}/rorelse.json`, JSON.stringify({frameCount: n, frames: Array.from({length: n}, () => ({card}))}));
  const steps = [['vilan-till-skon', 'A1', 'A2.3', 0, 25], ['forsta-given', 'A2.3', 'A2.3', 25, 106], ['de-andra-givarna', 'A2.3', last, 106, home], ['platsen-till-vilan', last, 'A1 med kortet', home, n - 1]] as [string, string, string, number, number][];
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: `lyft-vera-p${seats[0]}-danilo`, rutor: n, fps: 30, rygg: 'rod', kortlager: true, tider: {meet: 54, ligger: 68},
    sekvens: {rorelser: ['lyft-vera-till-skon', ...seats.map(s => `lyft-vera-p${s}-danilo`), `lyft-vera-hem-till-vilan-p${seats.at(-1)}-danilo`], borjar: [0, ...starts, home],
      givar: seats.map((plats, i) => ({plats, rorelse: `lyft-vera-p${plats}-danilo`, rutor: [starts[i], starts[i] + 81], tider: {meet: starts[i] + 29, ligger: starts[i] + 43}})),
      lagda: seats.slice(0, -1).map((plats, i) => ({ruta: starts[i] + 82, plats, kort: card}))},
    en_film: {ref: 'ref-hela.mp4', ref_fps: 24, ref_rutor: seconds * 24, ref_s: seconds, stilla_fore: Math.floor((seconds * 24 - n) / 2), stilla_efter: Math.ceil((seconds * 24 - n) / 2)},
    bilder: anchors.map(([ankare, ruta, ut, schema, bord]) => ({ankare, schema, bord, ruta, ut, fil: `docka-ruta-${String(ruta).padStart(2, '0')}.png`, text: `Pose ${ankare}.`, kortet: 'The card.'})),
    steg: steps.map(([namn, fran, till, r0, r1], i) => ({nr: i + 1, namn, fran, till, dockrutor: [r0, r1], gor: `Step ${namn}.`}))}));
}
const FRAMES = (seat: number) => [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['middle', `k-a3p${seat}c1.png`], ['last', 'k-a1-kort.png']];
const REST_FRAMES = [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['middle', 'k-a3p4c1.png'], ['last', 'k-a1.png']];
/** Every call says the price the client holds it to (filmen/fullmakt.ts priceOf): a call that says less is refused when it is placed. */
function priced(all: Record<string, Call>) {
  for (const [file, call] of Object.entries(all)) {
    const p = priceOf(call.body, PRICES, call.inputSeconds);
    assert.ok('credits' in p, `${file}: the price table has a row for it`);
    assert.equal(call.expectCredits, p.credits, `${file}: says the table's price`);
  }
}
const pictures = (c: Cost) => c.anrop.filter(x => x.sort === 'ankarbild').length;
const base = (u: string | undefined) => path.basename(u ?? '');

test('the deal alone: four anchor pictures and three clips of 3 s, the landing an edit of A2.3 with only its card, the end at the shoe an edit of the landing', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run();
    const {all, cost} = t.calls(ROUND);
    assert.deepEqual(Object.keys(all).sort(), ['a23', 'a23-kort', 'a2m', 'a3', 'klipp-1', 'klipp-2', 'klipp-3']);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a3', 'a2m', 'a23-kort', 'klipp-1', 'klipp-2', 'klipp-3']);
    assert.deepEqual(['a23', 'a3', 'a2m', 'a23-kort'].map(x => all[x].expectCredits), [10, 8, 8, 8]);
    // (the face is made in A2.3, with the base expression said in one place; the discard box stays as it is, and empty)
    assert.match(all.a23.body.promptText, /a woman with short red hair, wearing a grey shirt, a calm, neutral expression\./);
    assert.match(all.a23.body.promptText, /The clear discard box at the left end of the table stays exactly as it is, and empty/);
    assert.deepEqual(all.a3.body.referenceImages?.map(r => base(r.uri)), ['start.png', 'docka-ruta-43.png']);
    assert.match(all.a3.body.promptText, /The card she has just laid lies face up at seat 4 under her hand.+It is the only card on the table/);
    assert.deepEqual(all['a23-kort'].body.referenceImages?.map(r => base(r.uri)), ['a3p4c1.png', 'docka-ruta-81.png'], 'the end at the shoe keeps the landed card at the same pixels');
    assert.match(all['a23-kort'].body.promptText, /The card stays exactly as it is in the first image, at the same pixels/);
    for (const x of ['klipp-1', 'klipp-2', 'klipp-3']) {
      assert.deepEqual([all[x].expectCredits, all[x].inputSeconds, all[x].body.duration, all[x].body.referenceVideos?.length], [85, 3, 3, 1], x);
      assert.deepEqual(all[x].body.promptImage?.map(p => p.position), ['first', 'last']);
      assert.match(all[x].body.promptText, /Her head stays bowed toward the table as in the frames and her eyes follow the card; she does not look up at the camera\. The card keeps its size all the way/);
      assert.match(all[x].what, /24 bilder\/s/);
      assert.doesNotMatch(all[x].body.promptText, /slow/);
    }
    // (each name ends with the call's own mark, and each clip is saved under it: skydd.py anropets_kannetecken)
    assert.match(all['klipp-1'].name, /^vera-ny-dealer-klipp-1-skon-till-bytet-[0-9a-f]{10}$/);
    assert.equal(all['klipp-1'].ut, `${ROUND}/ut/klipp-1-${all['klipp-1'].name.slice(-10)}.mp4`);
    assert.match(all.a23.name, /^vera-ny-dealer-a23-[0-9a-f]{10}$/); assert.equal(all.a23.ut, `${ROUND}/ut/start.png`, 'an anchor picture keeps its one file per anchor');
    assert.deepEqual([cost.krediter.ankarbilder, cost.krediter.klipp, cost.krediter.A_alla], [34, 255, 289]);
    // (the clip's frames in the delivered clip, counted in the reference film's 24 frames per second)
    assert.deepEqual((cost as Cost & {klippen: {levererat: {steget_i_klippet: number[]}}[]}).klippen[0].levererat.steget_i_klippet, [5, 5 + Math.round(29 * 0.8)]);
  } finally { t.done(); }
});

test('from rest to rest: four anchor pictures and four clips, rest again is rest, the last clip goes from the card home over the shoe, and a step over 3 s costs its length', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true, seconds: [3, 3, 3, 4]}); t.run();
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a3', 'a2m', 'a1', 'klipp-1', 'klipp-2', 'klipp-3', 'klipp-4'], 'no picture with a card lying on the table but the landed one');
    assert.deepEqual(cost.anrop.map(x => [x.ordning, x.sort, x.krediter]), [[1, 'ankarbild', 10], [2, 'ankarbild', 8], [3, 'ankarbild', 8], [4, 'ankarbild', 9],
      [5, 'klipp', 85], [6, 'klipp', 85], [7, 'klipp', 85], [8, 'klipp', 113]]);
    for (const x of cost.anrop) assert.deepEqual([x.namn, x.vad, x.ut], [all[path.basename(x.fil, '.json')].name, all[path.basename(x.fil, '.json')].what, all[path.basename(x.fil, '.json')].ut]);
    // Rest is an edit of A2.3 with the doll's frame as the pose and the portrait for the face; rest again is the same picture.
    assert.deepEqual(all.a1.body.referenceImages?.map(r => base(r.uri)), ['start.png', 'docka-ruta-00.png', '1-portratt.jpg']);
    assert.match(all.a1.body.promptText, /with a calm, neutral expression/);
    assert.equal(cost.ankarbilder['A1 igen'].samma_som, 'A1');
    assert.deepEqual(all.a3.body.referenceImages?.map(r => base(r.uri)), ['start.png', 'docka-ruta-68.png']);
    assert.match(all.a3.body.promptText, /ready at the card shoe; no card lies on the table\. /);
    assert.deepEqual(all['klipp-1'].body.promptImage?.map(p => base(p.uri)), ['k-a1.png', 'k-start.png']);
    assert.deepEqual(all['klipp-4'].body.promptImage?.map(p => base(p.uri)), ['k-a3p4c1.png', 'k-a1.png']);
    assert.match(all['klipp-1'].body.promptText, /Step vilan-till-skon\. She holds still at the start and at the end as the reference video does\. She looks up\. No card is drawn\. A red card shows/);
    assert.doesNotMatch(all['klipp-1'].body.promptText, /follow the card|The card keeps its size/);
    assert.match(all['klipp-4'].body.promptText, /The card she has just laid lies face up at seat 4, untouched, until her right hand has come back from it to rest in front of her/);
    assert.match(all['klipp-2'].body.promptText, /Her head stays bowed toward the table/);
    assert.deepEqual([all['klipp-4'].body.duration, all['klipp-4'].inputSeconds, all['klipp-3'].body.duration], [4, 4, 3]);
    assert.equal(cost.krediter.A_alla, 35 + 3 * 85 + 113);
    assert.deepEqual((cost as Cost & {kalla: Kalla}).kalla.ankarbilder, {nya: ['A1', 'A2.3', 'A2M', 'A3P4C1'], ur_biblioteket: [], ur_tidigare_omgang: []});
  } finally { t.done(); }
});

test('a round filmed before the card rule in the take is not written: steg 5 is run again', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true});
    const r = t.json(`${ROUND}/dockans-rutor.json`); delete r.kortlager; t.put(`${ROUND}/dockans-rutor.json`, JSON.stringify(r));
    const svar = t.go();
    assert.notEqual(svar.status, 0);
    assert.match(svar.stderr, /filmad före kortregeln i tagningen och referensfilmen i 24 bilder\/s/);
  } finally { t.done(); }
});

test('a round filmed of the doll as she was is not written once she is rebuilt, and a round of one deal says its own seat: steg 5 is run again', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    // (the round carries the doll it filmed: the model and the motions played, as steg 5 writes them)
    const motions = ['lyft-vera-till-skon', 'lyft-vera-p4-danilo', 'lyft-vera-hem'].map(m => `dockan/rorelser/${m}.json`);
    for (const m of motions) t.put(m, `{"om": "${m}"}`);
    t.put('dockan/bygge/modeller/docka/standarddocka_vera.glb', 'modellen');
    round(t, ROUND, {rest: true, one: 5});
    const r = t.json(`${ROUND}/dockans-rutor.json`);
    r.dockan = Object.fromEntries(['dockan/bygge/modeller/docka/standarddocka_vera.glb', ...motions].map(f => [f, sha(readFileSync(path.join(t.root, f)))]));
    t.put(`${ROUND}/dockans-rutor.json`, JSON.stringify(r));
    t.run();
    // (without --ankarklipp nothing of the round is touched: its calls stay)
    const before = readdirSync(path.join(t.root, ROUND, 'anrop')).sort();
    const utan = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--steg', '6', '--prov', PROV], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.notEqual(utan.status, 0);
    assert.match(utan.stderr, /är gjord med --ankarklipp/);
    assert.deepEqual(readdirSync(path.join(t.root, ROUND, 'anrop')).sort(), before);
    // (another seat than the round's is refused, and said)
    const plats = t.go('--plats', '6');
    assert.notEqual(plats.status, 0);
    assert.match(plats.stderr, /en giv till plats 4, inte med --plats 6/);
    // (a motion built again after the round was filmed: the reference film and the anchor frames show another doll)
    t.put(motions[1], '{"om": "en mindre hand"}');
    const svar = t.go();
    assert.notEqual(svar.status, 0);
    assert.match(svar.stderr, /dockan har ändrats sedan omgången .* filmades \(lyft-vera-p4-danilo\.json\): kör steg 5 igen/);
  } finally { t.done(); }
});

test('a round at half speed orders no anchor picture again: it takes them from the round at full speed, ordered or made', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    round(t, `${ROUND}/halv`, {rest: true, slow: 0.5}); t.run('--omgang', 'halv');
    const {all, cost} = t.calls(`${ROUND}/halv`);
    priced(all);
    assert.deepEqual(Object.keys(all).sort(), ['klipp-1', 'klipp-2', 'klipp-3', 'klipp-4'], 'no picture is ordered twice');
    assert.deepEqual([pictures(cost), cost.krediter.ankarbilder, cost.krediter.A_alla], [0, 0, 4 * 85]);
    assert.deepEqual(cost.laggs_forst, ['a23', 'a3', 'a2m', 'a1'].map(x => `${ROUND}/anrop/${x}.json`), 'the pictures\' calls in the first round are placed first, in their own order');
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
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, base(p.uri)]), REST_FRAMES);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio'], 'only the fields Runway documents for kling_4 image_to_video');
    for (const [namn] of REST) assert.match(film.body.promptText, new RegExp(`Step ${namn}\\.`));
    assert.match(film.body.promptText, /until her right hand has come back from it to rest in front of her; from then on no card lies on the table, as the frames show it, and she ends at rest with no card on the table/);
    assert.deepEqual([cost.krediter.A_alla, cost.anrop.map(x => x.sort), cost.laggs_forst?.length], [118, ['film'], 4]);
  } finally { t.done(); }
});

test('one film with every stage is one call: the whole take of the doll as the reference film, priced by its length, and the anchor pictures as first, middle and last', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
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
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, base(p.uri)]), REST_FRAMES);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio', 'referenceVideos'], 'only the fields Runway documents for kling_4 image_to_video');
    assert.match(film.body.promptText, /The woman in the first frame makes exactly the movement of the reference video, in its timing, moment by moment/);
    assert.match(film.body.promptText, /The middle frames show her at three moments of that same movement, in order: she is in each of them/);
    assert.match(film.body.promptText, /from then on no card lies on the table, exactly as in the reference video, and she ends at rest with no card on the table/);
    assert.doesNotMatch(film.body.promptText, /slow/);
    for (const [namn] of REST) assert.match(film.body.promptText, new RegExp(`Step ${namn}\\.`));
    assert.deepEqual([cost.krediter.A_alla, cost.anrop.map(x => x.sort), cost.laggs_forst?.length], [141, ['film'], 4]);
    // At half speed the doll's take is twice as long, and so are the film and its price.
    round(t, `${ROUND}/en-halv`, {rest: true, slow: 0.5, one: 10}); t.run('--omgang', 'en-halv');
    const slow = t.calls(`${ROUND}/en-halv`).all;
    priced(slow);
    assert.deepEqual([Object.keys(slow), slow.film.body.duration, slow.film.inputSeconds, slow.film.expectCredits], [['film'], 10, 10, 282]);
    assert.match(slow.film.body.promptText, /The whole movement is slow, exactly as slow and even as in the reference video/);
  } finally { t.done(); }
});

test('two deals in one film: the first deal\'s anchor pictures as middle pictures, rest with the last card as the last, the doll\'s whole take as the reference film, in the resolution chosen', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    deals(t, `${ROUND}/tva`, [4, 6], 9); t.run('--omgang', 'tva', '--upplosning', '720p');
    const {all, cost} = t.calls(`${ROUND}/tva`);
    priced(all);
    // The first deal is the one already made for the same person and camera: only the last picture is new, and it is ordered before the film.
    assert.deepEqual(Object.keys(all).sort(), ['a1-kort', 'film']);
    assert.deepEqual([cost.ordning, cost.anrop.map(x => [x.sort, x.krediter]), cost.laggs_forst?.length], [['a1-kort', 'film'], [['ankarbild', 8], ['film', 170]], 4]);
    const last = all['a1-kort'], film = all.film;
    assert.deepEqual(last.body.referenceImages?.map(r => base(r.uri)), ['a1.png', 'docka-ruta-224.png'], 'rest with the last card is an edit of rest, the doll\'s last frame as the pose');
    assert.match(last.body.promptText, /Add one playing card lying flat on the table, face up, exactly where the card lies in the second image/);
    assert.match(last.what, /det sista kortet liggande på plats 6/);
    assert.equal(last.ut, `${ROUND}/tva/ut/a1-kort.png`);
    assert.deepEqual([film.endpoint, film.body.model, film.body.duration, film.inputSeconds, film.expectCredits], ['/v1/image_to_video', 'kling_4', 9, 9, 170]);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, base(p.uri)]), FRAMES(4));
    assert.equal(film.body.promptImage?.at(-1)?.uri, `$file:${ROUND}/tva/ut/k-a1-kort.png`);
    assert.equal(film.body.promptImage?.[0].uri, `$file:${ROUND}/ut/k-a1.png`, 'the pictures of the first deal come from the round that has them');
    assert.deepEqual(film.body.referenceVideos, [{uri: `$file:${ROUND}/tva/ref-hela.mp4`}]);
    assert.deepEqual(Object.keys(film.body).sort(), ['duration', 'model', 'promptImage', 'promptText', 'ratio', 'referenceVideos'], 'only the fields Runway documents for kling_4 image_to_video');
    assert.equal((film.body as {ratio?: string}).ratio, 'auto_720p');
    assert.match(film.body.promptText, /ends exactly as the last frame shows her: upright at rest with both hands flat on the felt in front of her, about a shoulder width apart, and the last card she dealt lying face up at its place/);
    assert.match(film.body.promptText, /The middle frames show her at three moments of the first part of that movement, until the first card lies on the table/);
    assert.match(film.body.promptText, /In order: Step vilan-till-skon\. Step forsta-given\. Step de-andra-givarna\. Step platsen-till-vilan\. She looks straight into the camera/);
    assert.match(film.body.promptText, /Exactly two cards are dealt, one after the other\. Each card lies face up where it was laid, untouched, until her right hand has come back from it to rest in front of her before the next card/);
    assert.deepEqual([(cost as Cost & {filmen_i: unknown}).filmen_i, (cost as Cost & {givar: unknown}).givar, cost.krediter.A_alla], [{'720p': 170, '1080p': 254}, [4, 6], 178]);
    // 1080p is the default, as before, and the seats may be said again; other seats than the round was filmed with are refused.
    t.run('--omgang', 'tva', '--plats', '4,6', '--fran-vilan', '--en-film');
    const full = t.calls(`${ROUND}/tva`).all;
    priced(full);
    assert.deepEqual([full.film.expectCredits, (full.film.body as {ratio?: string}).ratio, full.film.body.duration], [254, 'auto_1080p', 9]);
    const other = t.go('--omgang', 'tva', '--plats', '4,5', '--fran-vilan', '--en-film');
    assert.match(`${other.stdout}${other.stderr}`, /omgången är filmad med givar till plats 4, 6, inte med --plats 4,5/);
    const clips = t.go('--plats', '4,6');
    assert.match(`${clips.stdout}${clips.stderr}`, /en enda film med flera givar: den görs med --ankarklipp --fran-vilan --en-film/);
  } finally { t.done(); }
});

test('the first card to all seven seats is one film of 21 s: the anchor pictures first, then the film at the table\'s price in either resolution', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    deals(t, ROUND, [1, 2, 3, 4, 5, 6, 7], 21); t.run();
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a23', 'a3', 'a2m', 'a1', 'a1-kort', 'film']);
    assert.deepEqual(cost.anrop.map(x => [x.ordning, x.sort, x.krediter]), [[1, 'ankarbild', 10], [2, 'ankarbild', 8], [3, 'ankarbild', 8], [4, 'ankarbild', 9], [5, 'ankarbild', 8], [6, 'film', 593]]);
    const film = all.film;
    assert.deepEqual([film.body.duration, film.inputSeconds, film.expectCredits, film.body.referenceVideos?.length, (film.body as {ratio?: string}).ratio], [21, 21, 593, 1, 'auto_1080p']);
    assert.deepEqual(film.body.promptImage?.map(p => [p.position, base(p.uri)]), FRAMES(1));
    assert.match(film.body.promptText, /the last card she dealt lying face up at its place.+Exactly seven cards are dealt/);
    assert.match(all['a1-kort'].body.promptText, /Add one playing card/);
    assert.match(all.a3.what, /Ankarbilden A3P1C1/);
    assert.deepEqual([cost.krediter.ankarbilder, cost.krediter.A_alla, (cost as Cost & {filmen_i: unknown}).filmen_i], [43, 636, {'720p': 395, '1080p': 593}]);
    t.run('--upplosning', '720p');
    const small = t.calls(ROUND).all;
    priced(small);
    assert.deepEqual([small.film.expectCredits, (small.film.body as {ratio?: string}).ratio], [395, 'auto_720p']);
    // The same film in 720p is another call: another name in the ledger and another file, so neither is refused as the
    // other or saved over it. The anchor pictures are the same calls and keep their names.
    assert.match(film.name, /^vera-ny-dealer-film-[0-9a-f]{10}$/); assert.equal(film.ut, `${ROUND}/ut/film-${film.name.slice(-10)}.mp4`);
    assert.notEqual(small.film.name, film.name); assert.notEqual(small.film.ut, film.ut);
    for (const x of ['a23', 'a3', 'a2m', 'a1', 'a1-kort']) assert.equal(small[x].name, all[x].name, x);
    // Written again as it was, every call has the name it had: one already placed is refused by the ledger, never placed twice.
    t.run();
    const again = t.calls(ROUND).all;
    assert.deepEqual(Object.fromEntries(Object.entries(again).map(([k, c]) => [k, [c.name, c.ut]])), Object.fromEntries(Object.entries(all).map(([k, c]) => [k, [c.name, c.ut]])));
  } finally { t.done(); }
});

test('the same deal in two proofs gets names of its own in the ledger, and a new frame of the doll gives its picture a new name', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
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

test('a call already in the ledger under its name from before the mark keeps that name and its file, so it is never placed twice', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run();
    const first = t.calls(ROUND).all;
    // The ledger as filmen/runway-api.ts writes it: the call's name and body, and the files it sent with their sha256.
    const old = (c: Call) => c.name.replace(/-[0-9a-f]{10}$/, '');
    const sent = (c: Call) => Object.fromEntries((JSON.stringify(c.body).match(/\$file:[^"]+/g) ?? []).map(u => u.slice(6)).filter(f => existsSync(path.join(t.root, f)))
      .map(f => [f, {sha256: sha(readFileSync(path.join(t.root, f))), bytes: 1}]));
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

test('the person\'s pictures that are sent are the ones the measuring read: a note beside them is never sent, and a missing one is said by name', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    // (a note whose name holds the picture's word sorts before the picture itself; the measuring reads the last picture by name)
    t.put('personen/bilder/vera-holm/3-halvfigur-anteckning.txt', 'hennes egna ord');
    t.put('personen/bilder/vera-holm/1-portratt-gammal.jpg');
    round(t, ROUND); t.run();
    const {all} = t.calls(ROUND);
    assert.deepEqual(all.a23.body.referenceImages?.map(r => r.uri).slice(1), ['personen/bilder/vera-holm/1-portratt.jpg', 'personen/bilder/vera-holm/3-halvfigur.jpg', 'personen/bilder/vera-holm/2-helfigur.jpg'].map(f => `$file:${f}`));
    rmSync(path.join(t.root, 'personen/bilder/vera-holm/3-halvfigur.jpg'));
    const r = t.go();
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /steg 6: halvfiguren \(3-halvfigur\) finns inte i personen\/bilder\/vera-holm\//);
    assert.doesNotMatch(r.stderr, /StopIteration|Traceback/);
  } finally { t.done(); }
});

test('the clips of one deal in 720p cost the table\'s price for that resolution', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.run('--upplosning', '720p');
    const {all, cost} = t.calls(ROUND);
    priced(all);
    for (const x of ['klipp-1', 'klipp-2', 'klipp-3']) assert.deepEqual([all[x].expectCredits, (all[x].body as {ratio?: string}).ratio, all[x].body.duration], [57, 'auto_720p', 3], x);
    assert.equal(cost.krediter.A_alla, 34 + 3 * 57);
  } finally { t.done(); }
});

test('a film with Frasse\'s gives (--kalla frasse) takes rest and the shoe from the round with Danilo\'s and orders the handover, the landing and the last card anew, and kostnad.json says which', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    // (the first round is the standard give, Danilo's: every anchor picture is ordered there, and made)
    deals(t, ROUND, [3, 4, 6], 12); t.run('--plats', '3,4,6', '--fran-vilan', '--en-film');
    const first = t.calls(ROUND).cost as Cost & {kalla: Kalla};
    assert.deepEqual([first.kalla.given, first.kalla.standard, first.kalla.variant], ['danilo', 'danilo', false]);
    assert.deepEqual(first.kalla.ankarbilder.ur_tidigare_omgang, [], 'the first round makes them all');
    assert.deepEqual(first.kalla.per_kalla, ['A2M', 'A3P3C1']);
    for (const f of ['a1.png', 'start.png', 'a2m.png', 'a3p3c1.png', 'a1-kort.png']) { t.put(`${ROUND}/ut/${f}`); t.put(`${ROUND}/ut/k-${f}`); }
    // (the round with Frasse's gives: the doll stands the same at rest and at the shoe; the handover, the landing and where the last card lies are his own)
    const dir = `${ROUND}/frasse`; deals(t, dir, [3, 4, 6], 12);
    const rutor = t.json(`${dir}/dockans-rutor.json`);
    const frasse = (x: string) => x.replace(/-danilo$/, '-frasse');
    t.put(`${dir}/dockans-rutor.json`, JSON.stringify({...rutor, giv: frasse(rutor.giv), kalla: 'frasse', sekvens: {...rutor.sekvens, rorelser: rutor.sekvens.rorelser.map(frasse), givar: rutor.sekvens.givar.map((g: {rorelse: string}) => ({...g, rorelse: frasse(g.rorelse)}))}}));
    for (const [ankare, g] of [['A2M', 200], ['A3P3C1', 210], ['A1 med kortet', 230]] as [string, number][]) t.put(`${dir}/${rutor.bilder.find((b: {ankare: string}) => b.ankare === ankare).fil}`, png(g));
    t.run('--plats', '3,4,6', '--fran-vilan', '--en-film', '--omgang', 'frasse', '--kalla', 'frasse');
    const {all, cost} = t.calls(dir), k = (cost as Cost & {kalla: Kalla}).kalla;
    priced(all);
    assert.deepEqual([k.given, k.standard, k.variant], ['frasse', 'danilo', true]);
    assert.deepEqual(k.ankarbilder, {nya: ['A2M', 'A3P3C1', 'A1 med kortet'], ur_biblioteket: [], ur_tidigare_omgang: ['A1', 'A2.3']}, 'what must be made anew when the source changes');
    assert.match(k.om, /Frasses giv \(en variant till Danilos, standardgiven\)/); assert.match(k.om, /handbytet \(A2M\) är ett per källa/);
    assert.deepEqual(cost.anrop.filter(x => x.sort === 'ankarbild').map(x => path.basename(x.fil)), ['a3.json', 'a2m.json', 'a1-kort.json'], 'only those three pictures are ordered');
    assert.deepEqual([cost.ankarbilder.A1.gjord, cost.ankarbilder['A2.3'].gjord, cost.ankarbilder.A2M.gjord], [true, true, false]);
    // (the film reads rest and the shoe from the first round and the others from this one)
    assert.deepEqual(all.film.body.promptImage?.map(p => p.uri), [`$file:${ROUND}/ut/k-a1.png`, `$file:${ROUND}/ut/k-start.png`, ...['a2m', 'a3p3c1', 'a1-kort'].map(x => `$file:${dir}/ut/k-${x}.png`)]);
    assert.match(all.film.what, /lyft-vera-p3-frasse, lyft-vera-p4-frasse, lyft-vera-p6-frasse/);
    // (a round filmed with one source is not written as the other's)
    const wrong = t.go('--plats', '3,4,6', '--fran-vilan', '--en-film', '--omgang', 'frasse', '--kalla', 'danilo');
    assert.notEqual(wrong.status, 0); assert.match(wrong.stderr, /omgången är filmad med Frasses giv, inte med --kalla danilo/);
  } finally { t.done(); }
});
type Kalla = {given: string; standard: string; variant: boolean; om: string; per_kalla: string[]; ankarbilder: {nya: string[]; ur_biblioteket: string[]; ur_tidigare_omgang: string[]}};

/** An anchor picture in the person's library for camera 4, with the doll's frame it was made from (grey) beside it. */
function inLibrary(t: ReturnType<typeof sandbox>, rad: {id: string; ankare: string; bord: object; docka?: number; min?: string; omdome?: number[]}) {
  const dir = 'filmen/bibliotek/vera-holm/plats4', bild = png(120 + rad.id.length);
  t.put(`${dir}/${rad.id}.png`, bild);
  if (rad.docka !== undefined) t.put(`${dir}/${rad.id}.docka.png`, png(rad.docka));
  return {slag: 'ankarbild', id: rad.id, ankare: rad.ankare, fil: `${dir}/${rad.id}.png`, sha256: sha(bild), order: `vera-${rad.id}`, krediter: 8, bord: rad.bord,
    ...(rad.docka !== undefined ? {docka: `${dir}/${rad.id}.docka.png`} : {}), ...(rad.min ? {min: rad.min} : {}), ...(rad.omdome ? {omdome: rad.omdome} : {})};
}

test('the anchor pictures come from the person\'s library first: his Bra before a later one, never one he said Inte bra about, one with another base expression, or one made from another frame of the doll', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true});
    t.put('domen/anteckningar.json', JSON.stringify({notes: [{id: 1, choice: 'bra', at: '2026-12-02T23:00:00Z'}, {id: 2, choice: 'inte-bra', at: '2026-12-02T23:00:00Z'}]}));
    const rader = [
      inLibrary(t, {id: 'bra-a23', ankare: 'A2.3', bord: TOM, docka: grey('A2.3', 25), omdome: [1]}),
      inLibrary(t, {id: 'senare-a23', ankare: 'A2.3', bord: TOM, docka: grey('A2.3', 25)}),
      inLibrary(t, {id: 'annan-a2m', ankare: 'A2M', bord: HAND, docka: 200}),
      inLibrary(t, {id: 'inte-bra-a3', ankare: 'A3P4C1', bord: KORT(4), docka: grey('A3P4C1', 68), omdome: [2]}),
      inLibrary(t, {id: 'med-kort-a23', ankare: 'A2.3', bord: KORT(4), docka: grey('A2.3', 25)}),
      inLibrary(t, {id: 'vanlig-a1', ankare: 'A1', bord: TOM, docka: grey('A1', 0), min: 'vanlig'}),
      inLibrary(t, {id: 'utan-docka-a1', ankare: 'A1', bord: TOM}),
    ];
    t.put('filmen/bibliotek/vera-holm/plats4.json', JSON.stringify({rader}));
    t.run();
    const {all, cost} = t.calls(ROUND);
    priced(all);
    assert.deepEqual(cost.ordning, ['a3', 'a2m', 'a1', 'klipp-1', 'klipp-2', 'klipp-3', 'klipp-4'], 'only the pictures the library does not have are ordered');
    const lib = 'filmen/bibliotek/vera-holm/plats4/bra-a23.png';
    assert.deepEqual([cost.ankarbilder['A2.3'].ur, cost.ankarbilder['A2.3'].bibliotek, cost.ankarbilder['A2.3'].bild], ['biblioteket', 'bra-a23', lib]);
    assert.equal(all.a3.body.referenceImages?.[0].uri, `$file:${lib}`, 'a new picture is an edit of the library\'s');
    assert.deepEqual(all['klipp-1'].body.promptImage?.map(p => p.uri), [`$file:${ROUND}/ut/k-a1.png`, `$file:${ROUND}/ut/k-bra-a23.png`]);
    assert.ok(existsSync(path.join(t.root, ROUND, 'ut/k-bra-a23.png')), 'the library\'s picture is scaled for Kling in the round');
    const fann = cost.bibliotek as Record<string, Found>;
    assert.equal(fann['A2.3'].tagen, 'bra-a23');
    assert.match(fann.A2M.provade.find(x => x.id === 'annan-a2m')!.fann, /inte samma ställning/);
    assert.match(fann.A1.provade.find(x => x.id === 'utan-docka-a1')!.fann, /går inte att pröva mot dockan/);
    assert.equal(fann.A1.provade.some(x => x.id === 'vanlig-a1'), false, 'another base expression is never tried');
    assert.equal(fann.A3P4C1.provade.length, 0, 'one he said Inte bra about is never tried');
    assert.equal(cost.bibliotek.grundmin, 'allvarlig');
  } finally { t.done(); }
});

test('--till-biblioteket saves the round\'s own pictures that are placed and fetched in the person\'s library, with the doll\'s frame beside them, and the next order takes them from there', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND, {rest: true}); t.run();
    const {all} = t.calls(ROUND);
    // (A2.3 and A2M are placed and fetched; A3P4C1 is fetched but not in the ledger; A1 is placed but not fetched)
    for (const [x, f] of [['a23', 'start.png'], ['a2m', 'a2m.png'], ['a3', 'a3p4c1.png']]) { t.put(`${ROUND}/ut/${f}`, png(90 + f.length)); t.put(`${ROUND}/ut/k-${f}`, png(90)); void x; }
    t.put('.runtime/runway-api/ledger.json', JSON.stringify({orders: ['a23', 'a2m', 'a1'].map(x => ({name: all[x].name, body: all[x].body}))}));
    const svar = t.run('--till-biblioteket', '--fran-vilan');
    assert.match(svar.stdout, /A3P4C1: .*står inte i liggaren/);
    assert.match(svar.stdout, /A1: inte hämtad än/);
    const reg = t.json('filmen/bibliotek/vera-holm/plats4.json') as {rader: {id: string; ankare: string; fil: string; sha256: string; order: string; krediter: number; bord: object; docka: string; min: string}[]};
    assert.deepEqual(reg.rader.map(r => [r.ankare, r.order, r.krediter, r.min]), [['A2.3', all.a23.name, 10, 'allvarlig'], ['A2M', all.a2m.name, 8, 'allvarlig']]);
    const a23 = reg.rader[0];
    assert.equal(a23.id, all.a23.name.replace(/^vera-/, ''));
    assert.deepEqual([a23.fil, a23.docka], [`filmen/bibliotek/vera-holm/plats4/${a23.id}.png`, `filmen/bibliotek/vera-holm/plats4/${a23.id}.docka.png`]);
    assert.equal(a23.sha256, sha(readFileSync(path.join(t.root, a23.fil))));
    assert.deepEqual(readFileSync(path.join(t.root, a23.docka)), png(grey('A2.3', 25)), 'the doll\'s frame the picture was made from');
    assert.deepEqual(a23.bord, TOM);
    // The next order takes them from the library, and orders only what is missing.
    round(t, `${ROUND}/nasta`, {rest: true}); t.run('--omgang', 'nasta', '--fran-vilan');
    const next = t.calls(`${ROUND}/nasta`).cost;
    assert.deepEqual((next as Cost & {kalla: Kalla}).kalla.ankarbilder.ur_biblioteket, ['A2.3', 'A2M']);
    assert.deepEqual(next.anrop.filter(x => x.sort === 'ankarbild').map(x => path.basename(x.fil)), [], 'A3P4C1 and A1 are already ordered in the first round, and taken from there');
  } finally { t.done(); }
});

// The script's own take, asked without the editor: the arguments spela_in gives titta.ts for the recording in 30 and in 24.
const TAKE = (flags: string[]) => `
import contextlib, io, json, runpy, sys
sys.argv = ['personen/ny_dealer.py', 'vera-holm', '--lage', '--ankarklipp', '--fran-vilan', *${JSON.stringify(flags)}]
with contextlib.redirect_stdout(io.StringIO()):
    g = runpy.run_path('personen/ny_dealer.py')
tagna = []
class Svar:
    returncode, stdout = 0, 'dockan/inspelningar/tagningen.mp4'
def kor(cmd, cwd=None, fanga=False):
    tagna.append([str(c) for c in cmd])
    return Svar()
g['spela_in'].__globals__['kor'] = kor
g['spela_in'](); g['spela_in'](24)
print(json.dumps(tagna))
`;
test('the take has the small motions of film 16\'s take, all five with a fixed seed, in the recording in 30 and in 24 alike, and --utan-liv turns them off', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    const take = (...flags: string[]) => { t.put('tagning.py', TAKE(flags)); const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'tagning.py'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
      assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout) as string[][]; };
    const after = (cmd: string[], flag: string) => cmd.includes(flag) ? cmd[cmd.indexOf(flag) + 1] : undefined;
    const [i30, i24] = take();
    for (const cmd of [i30, i24]) {
      assert.deepEqual([after(cmd, '--liv'), after(cmd, '--fro'), after(cmd, '--adress'), after(cmd, '--sekvens')], ['andning,huvud,hand,kropp,blinkning', '1', 'kortlager=1 slask=1', 'till-skon,p4,hem']);
    }
    assert.deepEqual([after(i30, '--bildtakt'), after(i24, '--bildtakt')], [undefined, '24'], 'the same take, in 30 and in 24');
    const [u30, u24] = take('--utan-liv');
    for (const cmd of [u30, u24]) assert.deepEqual([after(cmd, '--liv'), cmd.includes('--fro')], ['av', false]);
  } finally { t.done(); }
});
