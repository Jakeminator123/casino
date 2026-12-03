// Skyddar: valet av kamera i personen/ny_dealer.py --ankarklipp (--kamera spel|plats1 … plats7), och hans pengar i det
// som följer av det. En omgång har en kamera: den säger den (dockans-rutor.json kamera; utan ordet livebordets), steg 6
// läser den och vägrar ett --kamera som säger emot, steg 5 filmar inte en annan kamera in i en omgång som redan är filmad,
// steg 7 (efterarbetet, som bara känner livebordets kamera) vägrar en omgång genom en annan, och en ankarbild tas aldrig
// ur en omgång genom en annan kamera, också när dockans rutor skulle jämföras lika. Kameran står där standarden ställer
// den (standarden/kameror.ts platsensKamera), och det texterna säger i bildens termer räknas ur den: samma fingertopp på
// samma kort ligger åt vänster i bilden från plats 1 och åt höger från plats 7, samma kort visar framsidan från den ena
// sidan av bordet och ryggen från den andra, och i vilan ser dockan in i livebordets kamera men förbi en annan plats.
// Kör kommandot i en tillfällig mapp mot omgångar skrivna här (steg 5 behöver editorn och Chrome), och skriptets egna
// rena funktioner laddade utan att något steg körs. Ingenting filmas och ingenting frågas av Runway. Utan Python hoppas
// testerna över och säger det; jämförelsen av dockans rutor mellan omgångar behöver OpenCV.
//   node --test personen/tester/kamera.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {crc32, deflateSync} from 'node:zlib';
import {liveFrame} from '../../standarden/table-live.ts';
import {platsensKamera} from '../../standarden/kameror.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const has = (code: string) => spawnSync(PYTHON, ['-c', code], {stdio: 'ignore', timeout: 60000}).status === 0;
const hasPython = has('import sys; sys.exit(sys.version_info < (3, 12))'), hasCv = hasPython && has('import cv2, numpy');
const PROV = 'provet', ROUND = `domen/prov/${PROV}/original`;

/** A one-colour PNG, 8 x 8: what a frame of the doll is to the comparison between two rounds. */
function png(grey: number) {
  const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(8, 0); head.writeUInt32BE(8, 4); head.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.concat(Array.from({length: 8}, () => Buffer.from([0, ...Array(24).fill(grey)])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

/** A repo in a temporary folder with what the command reads: the script, the price table, the standard's cameras, the person and her doll's collection. */
function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-kamera-'));
  const put = (rel: string, data: string | Buffer = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json', 'standarden/table-live.ts', 'standarden/space.ts', 'standarden/kameror.ts']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}, utseende: 'a woman with short red hair, wearing a grey shirt'}));
  put('dockan/rorelser/samling-vera.json', JSON.stringify({forval: {p4: 'lyft-vera-p4-danilo', 'till-skon': 'lyft-vera-till-skon', hem: 'lyft-vera-hem'}}));
  // (the body proof's answer as steg 4–5 saved it, with no hard faults: steg 6 reads it, and writes no call without one)
  put('personen/korningar/vera-holm/kropp-prov.json', JSON.stringify({harda: [], summa: {}, utanforGranserna: []}));
  /** The command as it is run: its exit code and what it said. */
  const run = (...flags: string[]) => { const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--prov', PROV, ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    return {status: r.status, said: `${r.stdout}${r.stderr}`}; };
  /** Steg 6 on a round, which must go through. */
  const calls6 = (...flags: string[]) => { const r = run('--ankarklipp', '--steg', '6', ...flags); assert.equal(r.status, 0, r.said); };
  const json = (rel: string) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  const calls = (round: string) => { const dir = path.join(root, round, 'anrop'), all: Record<string, Call> = {};
    for (const f of readdirSync(dir)) if (f !== 'kostnad.json') all[f.replace(/\.json$/, '')] = json(`${round}/anrop/${f}`);
    return {all, cost: json(`${round}/anrop/kostnad.json`) as Cost}; };
  return {root, put, run, calls6, calls, done: () => rmSync(root, {recursive: true, force: true})};
}
type Call = {name: string; what: string; expectCredits: number; ut: string; efter?: string; body: {promptText: string; promptImage?: {uri: string; position: string}[]}};
type Cost = {krediter: Record<string, number>; ordning: string[]; anrop: {fil: string; sort: string}[]; laggs_forst?: string[]; forra_omgangen: Record<string, string | null> | null; kamera?: {namn: string; om: string}};

const REST = [['vilan-till-skon', 'A1', 'A2.3'], ['skon-till-bytet', 'A2.3', 'A2M'], ['bytet-till-platsen', 'A2M', 'A3P4C1'], ['platsen-till-vilan', 'A3P4C1', 'A1 igen']];
const TOM = {paFilten: [], iHanden: 0, iSlasken: 0};
/**
 * A round as steg 5 leaves it (dockans-rutor.json with the cards as a layer, the motion and the doll's frames), the sequence
 * from rest to rest as four clips, filmed through `camera`: a round through another camera than the live table's says so (kamera), says where the doll
 * looks at rest as that camera sees it (blick_i_vilan), and how much of the card in the shoe's mouth it sees (kortet_syns).
 * The doll's frames are the same pictures whatever the camera, so that a comparison between two rounds would pass, and rest
 * again is the same picture as rest.
 */
function round(t: ReturnType<typeof sandbox>, dir: string, camera?: 'plats1') {
  const n = 150, anchors = [['A1', 0, 'a1.png', 'A1', TOM], ['A2.3', 25, 'start.png', 'A2.3', TOM], ['A2M', 54, 'a2m.png', 'A2M', {...TOM, iHanden: 1}], ['A3P4C1', 68, 'a3p4c1.png', 'A3P4C1', {...TOM, paFilten: ['P4.C1']}],
    ['A1 igen', n - 1, 'a1-igen.png', 'A1', TOM]] as [string, number, string, string, object][];
  const at = Object.fromEntries(anchors.map(([name, frame]) => [name, frame]));
  for (const [name, frame] of anchors) t.put(`${dir}/docka-ruta-${String(frame).padStart(2, '0')}.png`, png(40 + (name === 'A1 igen' ? 0 : frame)));
  t.put(`${dir}/rorelse.json`, JSON.stringify({frameCount: n, frames: Array.from({length: n}, () => ({card: {c: [0, 0.05, -1], l: [0, 0, 1], n: [0, 0.6, 0.8]}}))}));
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p4-danilo', ...(camera ? {kamera: camera, blick_i_vilan: {grader: 50, at: 'left'}} : {}), rutor: n, fps: 30, rygg: 'rod', kortlager: true, tider: {meet: 54, ligger: 68},
    sekvens: {rorelser: ['lyft-vera-till-skon', 'lyft-vera-p4-danilo', 'lyft-vera-hem'], borjar: [0, 25, 106]},
    bilder: anchors.map(([ankare, ruta, ut, schema, bord]) => ({ankare, schema, bord, ruta, ut, fil: `docka-ruta-${String(ruta).padStart(2, '0')}.png`, text: `Pose ${ankare}.`, kortet: 'The card.', kortet_syns: ruta < 54 ? (camera ? 0.07 : -0.63) : 0.5})),
    steg: REST.map(([namn, fran, till], i) => ({nr: i + 1, namn, fran, till, dockrutor: [at[fran], at[till]], gor: `Step ${namn}.`, rutor_i_steget: at[till] - at[fran] + 1, ref: `ref-${i + 1}-${namn}.mp4`, ref_fps: 24, ref_rutor: 72, ref_s: 3, stilla_fore: 5, stilla_efter: 5,
      ...(namn.includes('vilan') ? {huvud: 'She looks up.', kortet: 'No card is drawn.'} : {})}))}));
}
const pictures = (c: Cost) => c.anrop.filter(x => x.sort === 'ankarbild').map(x => path.basename(x.fil, '.json'));
const FOUR = ['a23', 'a3', 'a2m', 'a1'];

test('--kamera takes the live table\'s camera or another seat\'s, and belongs to --ankarklipp', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    for (const k of ['sida', 'plats8', 'plats', 'kameran']) { const r = t.run('--ankarklipp', '--steg', '6', '--kamera', k);
      assert.notEqual(r.status, 0, k); assert.match(r.said, /--kamera tar spel \(livebordets kamera, som också är plats4\) eller en annan plats kamera: plats1, plats2, plats3, plats5, plats6 eller plats7/, k); }
    const alone = t.run('--steg', '6', '--kamera', 'plats1');
    assert.notEqual(alone.status, 0); assert.match(alone.said, /--kamera hör till --ankarklipp/);
  } finally { t.done(); }
});

test('steg 6 reads the round\'s camera, writes the calls for it, and refuses a --kamera that says otherwise', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv): steg 6 jämför dockans rutor med den'}, () => {
  const t = sandbox();
  try {
    // (a round through the live table's camera is written as before, and plats4 is that camera)
    round(t, ROUND); t.calls6();
    const live = t.calls(ROUND);
    assert.match(live.all.a23.body.promptText, /seen from the players' side, from the front and from well above, so that/);
    assert.match(live.all.a23.body.promptText, /with the red deck and the front card showing its red back in its mouth, and the small clear plate on the felt in front of it\./);
    assert.match(live.all.a1.body.promptText, /her face, now seen from the front, is the face in the third image/);
    assert.match(live.all['klipp-2'].body.promptText, /A red card shows in the mouth of the shoe all the time\./);
    assert.match(live.all['klipp-2'].efter ?? '', /steg 7 \(--ankarklipp --steg 7\) klipper ut steget/);
    assert.doesNotMatch(live.all.a23.what, /kamera/); assert.equal(live.cost.kamera, undefined);
    t.calls6('--kamera', 'spel'); t.calls6('--kamera', 'plats4');
    assert.deepEqual(t.calls(ROUND), live, 'saying the round\'s own camera changes nothing');
    const wrong = t.run('--ankarklipp', '--steg', '6', '--kamera', 'plats1');
    assert.notEqual(wrong.status, 0); assert.match(wrong.said, /steg 6: omgången är filmad genom livebordets kamera, inte med --kamera plats1: kör steg 5 med den kameran först \(i en egen omgång, --omgang plats1\)/);
    // (a round through seat 1's camera: the calls say that camera's view, without the command saying it again)
    const dir = `${ROUND}/plats1`; round(t, dir, 'plats1'); t.calls6('--omgang', 'plats1');
    const {all, cost} = t.calls(dir);
    assert.deepEqual(pictures(cost), FOUR);
    for (const x of Object.values(all)) assert.match(x.what, /vid livebordet i nyckelfärgerna, med korten som ett lager i dockans tagning, sedd genom plats 1:s kamera, som/);
    assert.match(all.a23.body.promptText, /seen from the players' side, from about 45 degrees to her left of straight in front and from well above, so that/);
    for (const x of ['a3', 'a2m', 'a1']) assert.match(all[x].body.promptText, /^Edit the first image: a photograph of a casino dealer at a green-screen table, seen from about 45 degrees to her left of straight in front and from well above[,;]/, x);
    // (from the seat by the shoe the camera sees the card in its mouth edge-on: no call says a red back shows there)
    for (const [x, c] of Object.entries(all)) assert.doesNotMatch(c.body.promptText, /red back in its mouth|A red card shows in the mouth/, x);
    assert.match(all.a23.body.promptText, /with its deck of cards in it exactly as the first image shows it, and the small clear plate on the felt at its mouth\./);
    assert.match(all['klipp-2'].body.promptText, /The card shoe keeps its deck in it all the time, as the frames show it\./);
    // (at rest the doll looks at the live table's camera, past this one)
    assert.match(all.a1.body.promptText, /her face, now raised and turned about 50 degrees away from the camera, toward the left of the picture, as the mannequin's head is, is the face in the third image/);
    assert.match(all['klipp-2'].efter ?? '', /efterarbetet \(steg 7\) känner bara livebordets kamera och finns inte för en omgång genom plats 1:s kamera/);
    assert.equal(cost.kamera?.namn, 'plats1'); assert.match(cost.kamera?.om ?? '', /tas bara ur dess bibliotek och ur en tidigare omgång genom samma kamera/);
    t.calls6('--omgang', 'plats1', '--kamera', 'plats1');
    assert.deepEqual(t.calls(dir), {all, cost}, 'saying the round\'s own camera changes nothing');
    for (const k of ['spel', 'plats4', 'plats7']) { const r = t.run('--ankarklipp', '--steg', '6', '--omgang', 'plats1', '--kamera', k);
      assert.notEqual(r.status, 0, k); assert.match(r.said, new RegExp(`steg 6: omgången är filmad genom plats 1:s kamera, inte med --kamera ${k === 'plats4' ? 'spel' : k}:`), k); }
  } finally { t.done(); }
});

test('an anchor picture is never taken from a round through another camera, though the doll\'s frames compare alike', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv): steg 6 jämför dockans rutor med den'}, () => {
  const t = sandbox();
  try {
    // (the round through the live table's camera has every picture made; the round through seat 1's has the same frames of the doll)
    round(t, ROUND); t.calls6();
    for (const f of ['a1.png', 'start.png', 'a2m.png', 'a3p4c1.png']) { t.put(`${ROUND}/ut/${f}`); t.put(`${ROUND}/ut/k-${f}`); }
    const dir = `${ROUND}/plats1`; round(t, dir, 'plats1'); t.calls6('--omgang', 'plats1');
    const {all, cost} = t.calls(dir);
    assert.deepEqual(pictures(cost), FOUR, 'every picture is ordered for the new camera');
    assert.equal(cost.laggs_forst, undefined);
    assert.deepEqual([cost.krediter.ankarbilder, cost.krediter.A_alla], [35, 35 + 4 * 85]);
    for (const c of Object.values(all)) for (const p of c.body.promptImage ?? []) assert.match(p.uri, new RegExp(`^\\$file:${dir}/ut/`), 'the clips read this round\'s own pictures');
    assert.equal(cost.forra_omgangen?.mapp, null);
    assert.match(cost.forra_omgangen?.A1 ?? '', /ingen tidigare omgång genom plats 1:s kamera har en bild av A1/);
  } finally { t.done(); }
});

test('a later round takes its anchor pictures from the round through its own camera, not from the other camera\'s', {skip: !hasCv && 'Python med OpenCV saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); t.calls6();
    round(t, `${ROUND}/plats1`, 'plats1'); t.calls6('--omgang', 'plats1');
    round(t, `${ROUND}/plats1-igen`, 'plats1'); t.calls6('--omgang', 'plats1-igen');
    const again = t.calls(`${ROUND}/plats1-igen`);
    assert.deepEqual(pictures(again.cost), [], 'no picture is ordered twice for the same camera');
    assert.deepEqual(again.cost.laggs_forst, FOUR.map(x => `${ROUND}/plats1/anrop/${x}.json`));
    assert.equal(again.cost.forra_omgangen?.mapp, `${ROUND}/plats1`);
    assert.deepEqual(again.all['klipp-1'].body.promptImage?.map(p => p.uri), [`$file:${ROUND}/plats1/ut/k-a1.png`, `$file:${ROUND}/plats1/ut/k-start.png`]);
    // (and a new round through the live table's camera reads the live table's round, though seat 1's rounds are newer)
    round(t, `${ROUND}/live-igen`); t.calls6('--omgang', 'live-igen');
    const live = t.calls(`${ROUND}/live-igen`);
    assert.deepEqual(pictures(live.cost), []);
    assert.deepEqual(live.cost.laggs_forst, FOUR.map(x => `${ROUND}/anrop/${x}.json`));
    assert.deepEqual(live.all['klipp-1'].body.promptImage?.map(p => p.uri), [`$file:${ROUND}/ut/k-a1.png`, `$file:${ROUND}/ut/k-start.png`]);
  } finally { t.done(); }
});

test('steg 5 does not film another camera into a round already filmed, and steg 7 refuses a round through another camera', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    round(t, ROUND); round(t, `${ROUND}/plats1`, 'plats1');
    const over = t.run('--ankarklipp', '--steg', '5', '--kamera', 'plats1');
    assert.notEqual(over.status, 0);
    assert.match(over.said, new RegExp(`steg 5: omgången i ${ROUND} är filmad genom livebordets kamera, inte genom plats 1:s kamera: en annan kamera filmas i en egen omgång`));
    const back = t.run('--ankarklipp', '--steg', '5-6', '--omgang', 'plats1');
    assert.notEqual(back.status, 0); assert.match(back.said, /är filmad genom plats 1:s kamera, inte genom livebordets kamera/);
    assert.ok(existsSync(path.join(t.root, ROUND, 'docka-ruta-00.png')), 'nothing of the round is touched');
    const after = t.run('--ankarklipp', '--steg', '7', '--omgang', 'plats1');
    assert.notEqual(after.status, 0);
    assert.match(after.said, /steg 7: omgången är filmad genom plats 1:s kamera; efterarbetet \(filmen\/efterarbete\/lagg-pa-bord\.ts\) lägger dealern på vårt bord och ritar kortet som livebordets kamera ser dem, och finns inte för en annan kamera/);
  } finally { t.done(); }
});

// The script's own functions, loaded without any step being run (--lage), and asked what they say through three cameras.
const ASK = `
import contextlib, io, json, runpy, sys
sys.argv = ['personen/ny_dealer.py', 'vera-holm', '--lage', '--ankarklipp', '--fran-vilan']
with contextlib.redirect_stdout(io.StringIO()):
    g = runpy.run_path('personen/ny_dealer.py')
fall = json.load(open('fall.json', encoding='utf-8'))
k = {n: g['kameran'](n) for n in ('spel', 'plats1', 'plats7')}
print(json.dumps({'kameror': k, 'vyn': {n: g['vyn'](k[n]) for n in k},
                  'liggande': {n: g['kortets_lage'](fall['liggande'], k[n])[0] for n in k},
                  'staende': {n: g['kortets_lage'](fall['staende'], k[n])[0] for n in k},
                  'syns': {n: g['kanten_mot'](fall['staende']['card'], k[n]) for n in k},
                  'skon': {n: g['kortet_i_skon'](fall['skon'], k[n]) for n in k},
                  'blick': {n: g['blicken'](fall['vilan'], k[n]) for n in k},
                  'vilan': {n: g['ankarets_text']({'frames': [fall['vilan']]}, {'ankare': 'A1', 'schema': 'A1', 'bord': {'paFilten': []}, 'ruta': 0}, k[n])['text'] for n in k}}))
`;
type V3 = [number, number, number];
type Eye = {namn: string; position: V3; bort: V3; hoger: V3; fran_grader: number};
type Said = {kameror: Record<string, Eye>; vyn: Record<string, string>; liggande: Record<string, string>; staende: Record<string, string>; syns: Record<string, number>; skon: Record<string, string>;
  blick: Record<string, {grader: number; at: string} | null>; vilan: Record<string, string>};
/** A hand as the motions carry it: 21 points, the fingers straight along a line away from the card, and the thumb's tip (4) where it is said. */
const hand = (from: V3, thumb?: V3) => ({p: Array.from({length: 21}, (_, i) => i === 4 && thumb ? thumb : [from[0] + 0.01 * i, from[1], from[2]])});
function ask(): Said {
  const t = sandbox();
  try {
    const away = hand([0.5, 0.1, -1.5]);
    t.put('fall.json', JSON.stringify({
      // a card lying flat in front of the dealer, its long side toward the players, and the right thumb's tip on its edge nearest the players
      liggande: {card: {c: [0, 0.0001, -1.1], l: [0, 0, 1], n: [0, 1, 0]}, R: hand([0.2, 0.05, -1.3], [0, 0.0041, -1.065]), L: away},
      // a card standing on its short edge with its face toward the dealer's left (seat 1's side), and the right thumb's tip on its face
      staende: {card: {c: [0, 0.05, -1.2], l: [0, 1, 0], n: [1, 0, 0]}, R: hand([0.2, 0.02, -1.3], [0.01, 0.05, -1.2]), L: away},
      // the card in the shoe's mouth, as the motions carry it, and the doll at rest: the head, and the point the eyes look at (the live table's camera)
      skon: {c: [0.4577, 0.0287, -1.4394], l: [-0.2674, 0, -0.9636], n: [0.8044, -0.5505, -0.2233]},
      vilan: {h: [0.03, 0.526, -1.656], g: liveFrame().position, card: {c: [0.4577, 0.0287, -1.4394], l: [-0.2674, 0, -0.9636], n: [0.8044, -0.5505, -0.2233]}, R: away, L: away}}));
    t.put('fraga.py', ASK);
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'fraga.py'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  } finally { t.done(); }
}
const said = hasPython ? ask() : null;
const near = (a: number[], b: number[], what: string) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9, `${what}: ${a} mot ${b}`));

test('the camera stands where the standard puts it: seat 1\'s is platsensKamera(1), the live table\'s is liveFrame, and the picture\'s right and far side follow its direction', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const {kameror: k, vyn} = said!;
  assert.deepEqual(k.plats1.position, platsensKamera(1).position);
  assert.deepEqual(k.plats7.position, platsensKamera(7).position);
  assert.deepEqual(k.spel.position, liveFrame().position);
  // (the live table's camera looks along -z with +x at the picture's right: the world's own axes, as the texts were written for)
  assert.deepEqual([k.spel.bort, k.spel.hoger, k.spel.fran_grader], [[0, 0, -1], [1, 0, 0], 0]);
  for (const [name, seat] of [['plats1', 1], ['plats7', 7]] as [string, number][]) {
    const f = platsensKamera(seat).forward, n = Math.hypot(f[0], f[2]), e = k[name];
    near(e.bort, [f[0] / n, 0, f[2] / n], `${name}: the picture's far side is the way the camera looks, laid level`);
    near(e.hoger, [-f[2] / n, 0, f[0] / n], `${name}: the picture's right is square to it`);
  }
  // (seat 1 is at the dealer's left, by the shoe, and seat 7 at his right: the two cameras see him from opposite sides)
  assert.ok(k.plats1.position[0] > 1 && k.plats7.position[0] < -1);
  assert.ok(k.plats1.fran_grader > 40 && k.plats1.fran_grader < 50 && k.plats7.fran_grader < -40 && k.plats7.fran_grader > -50, `${k.plats1.fran_grader}, ${k.plats7.fran_grader}`);
  assert.deepEqual(vyn, {spel: 'from the front', plats1: 'from about 45 degrees to his left of straight in front', plats7: 'from about 45 degrees to his right of straight in front'});
});

test('where the card is in the picture is said as the chosen camera sees it: the same card stands on different sides from the live table\'s camera and from a seat at either side', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const {liggande, staende, syns, skon} = said!;
  // The same thumb on the same card: on the card's lower edge from the front, at its left from seat 1, at its right from seat 7.
  assert.match(liggande.spel, /^The card lies flat on the felt, face up; his right hand is open, the fingers straight, and its thumb tip rests on the lower edge of the card as seen in the picture; no finger points\.$/);
  assert.match(liggande.plats1, /its thumb tip rests on the lower left part of the card as seen in the picture/);
  assert.match(liggande.plats7, /its thumb tip rests on the lower right part of the card as seen in the picture/);
  // The same standing card: edge-on from the front, its face from the seat it is turned toward, its back from the seat opposite;
  // and the thumb on its face is in front of the card from the one side and behind it from the other.
  assert.ok(Math.abs(syns.spel) < 1e-9 && syns.plats1 > 0.7 && syns.plats7 < -0.7, JSON.stringify(syns));
  assert.match(staende.spel, /standing upright on its short edge, almost hidden: its edge is toward the camera, so only a thin line of it shows under the palm/);
  assert.match(staende.plats1, /standing upright on its short edge, its white face toward the camera: .+ holds the card at its middle: the thumb in front of it\./);
  assert.match(staende.plats7, /standing upright on its short edge, its yellow back toward the camera: .+ holds the card at its middle: the thumb behind it\./);
  // What is said from the dealer's own body and from the table is the same from every camera.
  for (const s of Object.values(staende)) assert.match(s, /^The card is held up in his right hand, above its palm, low over the felt, .+: its lowest corner 1 cm above the felt, its highest corner 9 cm above the felt; /);
  // The card in the shoe's mouth shows its back to the live table's camera and to seat 7's; seat 1, beside the shoe, sees it edge-on.
  assert.equal(skon.spel, 'The front card sits in the mouth of the shoe, back up.');
  assert.equal(skon.plats7, skon.spel);
  assert.equal(skon.plats1, 'The front card sits in the mouth of the shoe. Its edge is toward the camera, so only a thin line of it shows, not its back.');
});

test('at rest the doll looks into the live table\'s camera, and past another seat\'s: the texts say which', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const {blick, vilan} = said!;
  assert.deepEqual(blick, {spel: null, plats1: {grader: 50, at: 'left'}, plats7: {grader: 45, at: 'right'}});
  assert.match(vilan.spel, /The head is raised, and the eyes look straight into the camera\.$/);
  assert.match(vilan.plats1, /The head is raised, and the eyes look straight ahead across the table, past the camera toward the left of the picture, not into the camera\.$/);
  assert.match(vilan.plats7, /past the camera toward the right of the picture, not into the camera\.$/);
});
