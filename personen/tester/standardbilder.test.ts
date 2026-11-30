// Skyddar: hans pengar och en riktig persons foton i steg 0 av personen/ny_dealer.py, som gör en persons tre standardbilder
// (1-portratt, 2-helfigur, 3-halvfigur) ur hennes egna foton i personen/bilder/<person>/kalla/. Steget skriver tre betalda
// bildanrop med pristabellens pris, med källfotona som referensbilder i porträttet och de färdiga bilderna i de följande,
// förstorar ett för litet foto bredvid och rör aldrig källfotot, säger när kroppen inte är mätt ur ett foto, och lägger
// ingenting. Fotona här är enfärgade rutor gjorda i testet. Utan Python eller FFmpeg hoppas testerna över och säger det.
//   node --test personen/tester/standardbilder.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {crc32, deflateSync} from 'node:zlib';
import {priceOf, type Policy} from '../../filmen/fullmakt.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const runs = (cmd: string, args: string[]) => spawnSync(cmd, args, {stdio: 'ignore', timeout: 60000}).status === 0;
// (the script's f-strings need Python 3.12; a photo's size and colour are read, and a small one enlarged, with FFmpeg)
const can = runs(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))']) && runs('ffprobe', ['-version']) && runs('ffmpeg', ['-version']);
const skip = !can && 'Python 3.12 eller FFmpeg saknas';
const PRICES = (JSON.parse(readFileSync(path.join(CASINO, 'filmen/fullmakt.json'), 'utf8')) as Policy).prices;
const PE = 'personen', WHO = 'nils-ek', PHOTOS = `${PE}/bilder/${WHO}/kalla`, RUN = `${PE}/korningar/${WHO}/foton`;

/** A one-colour PNG: a stand-in for a photo, grey (black and white) or coloured. */
function png(rgb: [number, number, number], w: number, h: number) {
  const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, ...Array.from({length: w}, () => rgb).flat()]), rows = Buffer.concat(Array.from({length: h}, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

type Call = {name: string; what: string; endpoint: string; expectCredits: number; ut: string;
  body: {model: string; ratio: string; quality: string; outputFormat: string; promptText: string; referenceImages: {uri: string; tag: string}[]}};
type Cost = {krediter: {standardbilder: number}; kroppen: string; kroppen_matt_ur_foto: boolean; ordning: string[]; utanfor?: string[];
  kallfoton: {fil: string; bredd: number; hojd: number; svartvitt: boolean; skickas: string; omskalat_till?: number[]}[]; anrop: {fil: string; krediter: number; ut: string; sort: string}[]};

/** A repo in a temporary folder with what steg 0 reads, and a person who has only her own photos: one large black and white, two tiny in colour, and a note. */
function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-standardbilder-'));
  const put = (rel: string, data: string | Buffer = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  put(`${PHOTOS}/1.png`, png([90, 90, 90], 810, 832)); put(`${PHOTOS}/2.png`, png([190, 140, 110], 126, 138)); put(`${PHOTOS}/3.png`, png([180, 130, 100], 140, 128));
  put(`${PHOTOS}/anteckning.txt`);
  const run = (...flags: string[]) => {
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', WHO, ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    return {status: r.status, out: `${r.stdout}${r.stderr}`};
  };
  const json = (rel: string) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  const calls = () => { const all: Record<string, Call> = {};
    for (const f of readdirSync(path.join(root, RUN, 'anrop'))) if (f !== 'kostnad.json') all[f.replace(/\.json$/, '')] = json(`${RUN}/anrop/${f}`);
    return {all, cost: json(`${RUN}/anrop/kostnad.json`) as Cost}; };
  return {root, put, run, calls, done: () => rmSync(root, {recursive: true, force: true})};
}
const refs = (c: Call) => c.body.referenceImages.map(r => r.uri);
const size = (file: string) => spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], {encoding: 'utf8'}).stdout.trim();

test('the price table has a row for the standard pictures\' upright format, with its source', () => {
  const row = PRICES.find(p => p.model === 'gpt_image_2_6_sunburst' && p.ratio === '1440:1920' && p.quality === 'high');
  assert.ok(row && typeof row.source === 'string' && row.source.length > 20, 'a row that says where the price comes from');
  const price = (n: number) => priceOf({model: 'gpt_image_2_6_sunburst', ratio: '1440:1920', quality: 'high', promptText: 'T', referenceImages: Array.from({length: n}, () => ({uri: 'x'}))}, PRICES);
  assert.deepEqual([price(3), price(2)].map(p => 'credits' in p && p.credits), [10, 9], '7 per picture and 1 per reference picture, as Runway drew for the first person');
});

test('photos that show only the face: three calls at the table\'s price, the photos as reference pictures, a small photo enlarged beside, and nothing placed', {skip}, () => {
  const t = sandbox();
  try {
    const before = [1, 2, 3].map(n => readFileSync(path.join(t.root, PHOTOS, `${n}.png`)));
    assert.match(t.run('--lage').out, /standardbilderna: 1-portratt, 2-helfigur, 3-halvfigur är inte gjorda; 3 källfoton i personen\/bilder\/nils-ek\/kalla\/: steg 0 \(--steg 0\) skriver anropen som gör dem, 30 krediter/);
    assert.match(t.run('--steg', '0', '--bara-ansiktet').out, /säg vem fotona visar med --utseende/, 'the text is written about him or her: the command asks who');
    const r = t.run('--steg', '0', '--bara-ansiktet', '--utseende', 'a man');
    assert.equal(r.status, 0, r.out);
    const {all, cost} = t.calls();
    assert.deepEqual(Object.keys(all).sort(), ['1-portratt', '2-helfigur', '3-halvfigur']);
    for (const [file, call] of Object.entries(all)) {
      const p = priceOf(call.body, PRICES);
      assert.ok('credits' in p, `${file}: the price table has a row for it`);
      assert.equal(call.expectCredits, p.credits, `${file}: says the table's price`);
      assert.deepEqual([call.endpoint, call.body.model, call.body.ratio, call.body.quality, call.body.outputFormat], ['/v1/text_to_image', 'gpt_image_2_6_sunburst', '1440:1920', 'high', 'jpeg'], file);
      assert.deepEqual(Object.keys(call.body).sort(), ['model', 'outputFormat', 'promptText', 'quality', 'ratio', 'referenceImages'], 'only the fields Runway documents for the model');
      assert.equal(call.ut, `${PE}/bilder/${WHO}/${file}.jpg`, 'saved where steg 1 reads it');
      assert.doesNotMatch(call.body.promptText, /\b(dealer|woman|she|her)\b/i, 'written about the man the photos show');
    }
    assert.deepEqual(Object.values(all).map(c => c.expectCredits), [10, 9, 9]);
    assert.deepEqual([cost.krediter.standardbilder, cost.ordning, cost.anrop.map(x => x.krediter)], [28, ['1-portratt', '2-helfigur', '3-halvfigur'], [10, 9, 9]]);
    // The portrait out of the photos; the full figure out of the portrait and the largest photo; the half figure out of the two finished pictures.
    assert.deepEqual(refs(all['1-portratt']), [`$file:${PHOTOS}/1.png`, `$file:${RUN}/kalla-2-forstorad.png`, `$file:${RUN}/kalla-3-forstorad.png`]);
    assert.deepEqual(refs(all['2-helfigur']), [`$file:${PE}/bilder/${WHO}/1-portratt.jpg`, `$file:${PHOTOS}/1.png`]);
    assert.deepEqual(refs(all['3-halvfigur']), [`$file:${PE}/bilder/${WHO}/1-portratt.jpg`, `$file:${PE}/bilder/${WHO}/2-helfigur.jpg`]);
    // A photo under 640 pixels is sent enlarged to that side, saved in the run's folder; the photo itself is never touched.
    assert.deepEqual([2, 3].map(n => size(path.join(t.root, RUN, `kalla-${n}-forstorad.png`))), ['640,701', '700,640']);
    assert.deepEqual([1, 2, 3].map(n => readFileSync(path.join(t.root, PHOTOS, `${n}.png`)).equals(before[n - 1])), [true, true, true]);
    assert.deepEqual(readdirSync(path.join(t.root, PHOTOS)).sort(), ['1.png', '2.png', '3.png', 'anteckning.txt']);
    assert.deepEqual(cost.kallfoton.map(x => [x.svartvitt, x.omskalat_till ?? null]), [[true, null], [false, [640, 701]], [false, [700, 640]]]);
    assert.match(cost.utanfor?.join() ?? '', /anteckning\.txt/);
    // The text says what the photos are, and that the body is the model's own.
    const portrait = all['1-portratt'].body.promptText;
    assert.match(portrait, /^The three reference images are photos of the same man, from different angles and in different light\. The first is black and white/);
    assert.match(portrait, /The second and third are small, soft photos, enlarged here; they show his skin tone and hair colour/);
    assert.match(portrait, /Make a new studio portrait photograph of this man in colour\..+Natural colour and natural skin tone\./);
    assert.match(all['2-helfigur'].body.promptText, /He has an ordinary adult build that fits his face, with natural proportions and normal-sized hands\./);
    assert.match(all['2-helfigur'].body.promptText, /both hands open and fully visible/);
    assert.match(all['3-halvfigur'].body.promptText, /both hands are open and fully visible/);
    assert.equal(cost.kroppen_matt_ur_foto, false);
    assert.match(cost.kroppen, /inte mätta ur ett foto/);
    assert.match(r.out, /standardbilderna: 1-portratt, 2-helfigur, 3-halvfigur är inte gjorda; steg 0 har skrivit anropen \(personen\/korningar\/nils-ek\/foton\/anrop\/\): 28 krediter, kvar att lägga 28 krediter .+inte mätt ur ett foto/);
    // Nothing is placed: no ledger, no result.
    assert.equal(existsSync(path.join(t.root, '.runtime')), false, 'no ledger: nothing was asked of Runway');
    for (const call of Object.values(all)) assert.equal(existsSync(path.join(t.root, call.ut)), false);
  } finally { t.done(); }
});

/** Whether a link to a file can be made here (Windows asks for the right to make one). */
const canLink = (() => { const d = mkdtempSync(path.join(tmpdir(), 'lank-')); try { symlinkSync(path.join(d, 'mal'), path.join(d, 'lank'), 'file'); return true; } catch { return false; } finally { rmSync(d, {recursive: true, force: true}); } })();

test('a link that leads nowhere is said, never passed over: among her photos it is not sent and kostnad.json says so; with a standard picture\'s name it stops steg 0', {skip: skip || (!canLink && 'en länk går inte att göra här')}, () => {
  const t = sandbox();
  try {
    symlinkSync(path.join(t.root, 'finns-inte.png'), path.join(t.root, PHOTOS, '4.png'), 'file');
    const r = t.run('--steg', '0', '--utseende', 'a man');
    assert.equal(r.status, 0, r.out);
    const {cost} = t.calls();
    assert.match(cost.utanfor?.join('\n') ?? '', /4\.png: en länk som inte leder till någon fil/);
    assert.deepEqual(cost.kallfoton.map(x => x.fil), [1, 2, 3].map(n => `${PHOTOS}/${n}.png`));
    // A standard picture that is a link leading nowhere: no call is written that would put a picture through it.
    symlinkSync(path.join(t.root, 'finns-inte.jpg'), path.join(t.root, PE, 'bilder', WHO, '2-helfigur.jpg'), 'file');
    const stop = t.run('--steg', '0', '--utseende', 'a man');
    assert.notEqual(stop.status, 0, stop.out);
    assert.match(stop.out, /personen\/bilder\/nils-ek\/2-helfigur\.jpg är en länk som inte leder till någon fil/);
    assert.deepEqual(readdirSync(path.join(t.root, RUN, 'anrop')), [], 'nothing of the run before stays to be placed');
    assert.doesNotMatch(t.run('--lage').out, /Traceback/);
  } finally { t.done(); }
});

test('photos that show the body are all with the full figure, a finished picture is not ordered again, and steg 1 says what is missing', {skip}, () => {
  const t = sandbox();
  try {
    assert.match(t.run('--steg', '1').out, /har ingen av standardbilderna .+kör --steg 0/s);
    const r = t.run('--steg', '0', '--utseende', 'a woman', '--klader', 'a plain grey blouse; plain black trousers; plain black shoes');
    assert.equal(r.status, 0, r.out);
    const first = t.calls();
    assert.deepEqual(Object.values(first.all).map(c => [c.expectCredits, c.body.referenceImages.length]), [[10, 3], [11, 4], [9, 2]]);
    assert.deepEqual([first.cost.krediter.standardbilder, first.cost.kroppen_matt_ur_foto], [30, true]);
    assert.match(first.all['2-helfigur'].body.promptText, /Her build, shoulders and proportions are as the reference photos show them.+She wears a plain grey blouse, tucked into plain black trousers, and plain black shoes\./);
    assert.doesNotMatch(first.all['2-helfigur'].body.promptText, /\b(man|he|his|him)\b/i);
    // The portrait is made: only the two others are written, with the finished portrait as their reference picture.
    t.put(`${PE}/bilder/${WHO}/1-portratt.png`);
    assert.equal(t.run('--steg', '0', '--bara-ansiktet', '--utseende', 'a woman').status, 0);
    const then = t.calls();
    assert.deepEqual([Object.keys(then.all).sort(), then.cost.krediter.standardbilder], [['2-helfigur', '3-halvfigur'], 18]);
    assert.equal(refs(then.all['2-helfigur'])[0], `$file:${PE}/bilder/${WHO}/1-portratt.png`);
    // All three in place: nothing is written, and the state says so.
    t.put(`${PE}/bilder/${WHO}/2-helfigur.jpg`); t.put(`${PE}/bilder/${WHO}/3-halvfigur.jpg`);
    const done = t.run('--steg', '0', '--utseende', 'a woman');
    assert.match(done.out, /standardbilderna finns redan/);
    assert.deepEqual(readdirSync(path.join(t.root, RUN, 'anrop')), []);
    assert.match(t.run('--lage').out, /standardbilderna: alla tre på plats \(1-portratt\.png, 2-helfigur\.jpg, 3-halvfigur\.jpg\)/);
  } finally { t.done(); }
});
