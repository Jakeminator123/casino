// Skyddar: hans pengar i de anrop personen/nyckelbilder.py skriver, filmen ur bara ankarbilderna med andra filmmodeller.
// Ankarna går från vilan till kortet på platsen (A1, A2.3, A2M, A3PnC1); Kling 4 är en film genom alla med de mellanliggande
// som mellanbilder, de andra ett klipp per steg med första och sista bild, inom modellens längder och textens tak. Varje
// anrop säger priset som filmen/fullmakt.ts räknar ur pristabellen, och ingen referensfilm skickas. Kör verktyget i en
// tillfällig mapp mot en omgång skriven här (steg 5-6 i ny_dealer.py behöver editorn och Chrome); ingenting frågas av Runway.
//   node --test personen/tester/nyckelbilder-anrop.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {priceOf, type Policy} from '../../filmen/fullmakt.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = spawnSync(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))'], {stdio: 'ignore', timeout: 60000}).status === 0;
const PRICES = (JSON.parse(readFileSync(path.join(CASINO, 'filmen/fullmakt.json'), 'utf8')) as Policy).prices;
const ROUND = 'domen/prov/provet/original';
type Call = {name: string; what: string; endpoint: string; expectCredits: number; ut: string;
  body: {model: string; promptText: string; duration: number; ratio: string; audio?: boolean; promptImage: {uri: string; position: string}[]; referenceVideos?: unknown}};

/** A repo in a temporary folder with a round as ny_dealer.py --ankarklipp --fran-vilan --plats 2 leaves it after steg 5-6. */
function sandbox(made = true) {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-nyckelbilder-'));
  const put = (rel: string, data: string = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/nyckelbilder.py', 'personen/skydd.py', 'filmen/fullmakt.json']) { mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f)); }
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera'}, utseende: 'a woman with short red hair, wearing a grey shirt'}));
  // From rest (frame 0) to the shoe (25), the handover (54), the card at seat 2 (68), back at the shoe (106) and at rest (149).
  const anchors = [['A1', 0, 'a1.png'], ['A2.3', 25, 'start.png'], ['A2M', 54, 'a2m.png'], ['A3P2C1', 68, 'a3p2c1.png'], ['A2.3 med kortet', 106, 'sista.png'], ['A1 med kortet', 149, 'a1-kort.png']] as const;
  const steps = [['vilan-till-skon', 'A1', 'A2.3'], ['skon-till-bytet', 'A2.3', 'A2M'], ['bytet-till-platsen', 'A2M', 'A3P2C1'], ['handen-hem', 'A3P2C1', 'A2.3 med kortet'], ['skon-till-vilan', 'A2.3 med kortet', 'A1 med kortet']];
  const at = Object.fromEntries(anchors.map(([n, r]) => [n, r]));
  put(`${ROUND}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p2-danilo', rutor: 150, fps: 30, rygg: 'rod',
    sekvens: {rorelser: ['lyft-vera-till-skon', 'lyft-vera-p2-danilo', 'lyft-vera-hem'], borjar: [0, 25, 106]},
    bilder: anchors.map(([ankare, ruta, ut]) => ({ankare, ruta, ut, fil: `docka-ruta-${ruta}.png`})),
    steg: steps.map(([namn, fran, till], i) => ({nr: i + 1, namn, fran, till, dockrutor: [at[fran], at[till]], gor: `Step ${namn}: his left hand moves.`,
      ...(namn.includes('vilan') ? {huvud: 'He looks up as the reference video does.', kortet: 'No card is drawn.'} : {})}))}));
  put(`${ROUND}/anrop/kostnad.json`, JSON.stringify({ankarbilder: Object.fromEntries(anchors.map(([ankare, , ut]) => [ankare, {bild: `${ROUND}/ut/${ut}`}]))}));
  if (made) for (const [, , ut] of anchors) put(`${ROUND}/ut/k-${ut}`);
  const run = (...flags: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/nyckelbilder.py', 'vera-holm', '--prov', 'provet', ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
  const calls = () => { const dir = path.join(root, ROUND, 'anrop/nyckelbilder'), all: Record<string, Call> = {};
    for (const f of readdirSync(dir)) if (f !== 'kostnad.json') all[f.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    return {all, cost: JSON.parse(readFileSync(path.join(dir, 'kostnad.json'), 'utf8'))}; };
  return {root, run, calls, done: () => rmSync(root, {recursive: true, force: true})};
}

test('from rest to the card at seat 2: Kling 4 as one film through the four pictures, the others as three clips with first and last picture, each at the table\'s price', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    const r = t.run();
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const {all, cost} = t.calls();
    assert.deepEqual(Object.keys(all).sort(), ['gemini_omni_flash_1.2-klipp-1', 'gemini_omni_flash_1.2-klipp-2', 'gemini_omni_flash_1.2-klipp-3', 'klingO3_standard-klipp-1',
      'klingO3_standard-klipp-2', 'klingO3_standard-klipp-3', 'kling_4-film', 'veo3.1_fast-klipp-1', 'veo3.1_fast-klipp-2', 'veo3.1_fast-klipp-3']);
    for (const [file, call] of Object.entries(all)) {
      const p = priceOf(call.body, PRICES);
      assert.ok('credits' in p, `${file}: the price table has a row for it`);
      assert.equal(call.expectCredits, p.credits, `${file}: says the table's price`);
      assert.equal(call.body.referenceVideos, undefined, `${file}: no reference film`);
      assert.match(call.body.promptText, /\bshe\b|\bher\b/i, `${file}: written about her`);
      assert.doesNotMatch(call.body.promptText, /\b(he|his|him)\b/, file);
      assert.doesNotMatch(call.body.promptText, /reference/, `${file}: no word of a reference film that is not sent`);
    }
    const film = all['kling_4-film'];
    assert.deepEqual(film.body.promptImage.map(p => [p.position, path.basename(p.uri)]), [['first', 'k-a1.png'], ['middle', 'k-start.png'], ['middle', 'k-a2m.png'], ['last', 'k-a3p2c1.png']]);
    assert.deepEqual([film.body.duration, film.body.ratio, film.expectCredits], [3, 'auto_720p', 48]);   // (68 frames at 30/s is 2,27 s: 3 s at 15,7)
    assert.deepEqual(all['gemini_omni_flash_1.2-klipp-2'].body.promptImage.map(p => path.basename(p.uri)), ['k-start.png', 'k-a2m.png']);
    assert.deepEqual(['gemini_omni_flash_1.2', 'klingO3_standard', 'veo3.1_fast'].map(m => [all[`${m}-klipp-1`].body.duration, all[`${m}-klipp-1`].expectCredits]), [[3, 24], [3, 39], [4, 60]]);
    for (const k of [1, 2, 3]) {
      assert.ok(all[`veo3.1_fast-klipp-${k}`].body.promptText.length <= 1000, 'Veo takes at most 1000 characters');
      assert.equal(all[`veo3.1_fast-klipp-${k}`].body.audio, false);
    }
    assert.match(all['gemini_omni_flash_1.2-klipp-1'].body.promptText, /She looks up\. No card is drawn\./, 'no word of a reference film that is not sent');
    assert.match(all['gemini_omni_flash_1.2-klipp-3'].body.promptText, /in the air\. Its back is plain deep red with a white border all around, like the back of a real playing card but with no pattern, and its face is plain white/);
    assert.doesNotMatch(all['gemini_omni_flash_1.2-klipp-2'].body.promptText, /face is plain white/, 'the face is not said where only the back is seen');
    assert.equal(new Set(Object.values(all).map(c => c.name)).size, 10, 'every call has its own name in the ledger');
    assert.deepEqual(cost.per_modell, {kling_4: 48, 'gemini_omni_flash_1.2': 72, klingO3_standard: 117, 'veo3.1_fast': 180});
  } finally { t.done(); }
});

test('one model, ending at the handover, in 1080p; a model that has no such resolution, or a round without the pictures\' calls, is refused', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(false);
  try {
    const r = t.run('--modell', 'klingO3_pro', '--till', 'A2M', '--upplosning', '1080p');
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.match(r.stdout, /ankarbilderna är inte gjorda än/);
    const {all} = t.calls();
    assert.deepEqual(Object.keys(all).sort(), ['klingO3_pro-klipp-1', 'klingO3_pro-klipp-2']);
    assert.deepEqual([all['klingO3_pro-klipp-2'].body.ratio, all['klingO3_pro-klipp-2'].expectCredits], ['1920:1080', 51]);
    assert.notEqual(t.run('--modell', 'klingO3_standard', '--upplosning', '1080p').status, 0);
    rmSync(path.join(t.root, ROUND, 'anrop/kostnad.json'));
    assert.notEqual(t.run().status, 0);
  } finally { t.done(); }
});
