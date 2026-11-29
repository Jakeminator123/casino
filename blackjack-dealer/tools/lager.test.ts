// Skyddar: publiceringsskyddet och hans data – kartan över allt som lagras (../../lager.ts) har varje mapp som .gitignore
// håller tillbaka som media eller producerat, så att en ny mapp inte kan komma till utan att synas; och raderingen på hans
// klick (tools/lager-remove.ts) håller sina spärrar: det som används, det som har en roll och det som väntar på hans dom
// kräver hans andra klick, ett kort i Beslut vägrar, hans anteckningar, kortplanen, hans val och livebordets film erbjuds
// aldrig, ingen sökväg går utanför kartan, och live-bj:s film lämnas aldrig ut. Raderat är borta från disken, ingen korg.
// Det Git har erbjuds aldrig, inte heller som en del av en enhet; indata till ett bygge är inte gratis att göra om; kvittot
// säger vem som raderade; en beställning vars film har kommit pågår inte; hans ord räknas på ett sätt (hisWord). En vägrad
// radering ändrar inget, inte heller registren; en fil som hålls stoppar raderingen innan något register rörs, och filerna
// som redan flyttats åt sidan kommer tillbaka; ett register som inte går att skriva flyttar tillbaka filerna, och hans dom
// står alltid på exakt ett ställe; vägarnas pekare tas bort i båda formerna av en lista, och sägs bara då.
// Behöver ingen media: "filmerna" är några byte text i en tillfällig mapp.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import fs, {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {CASINO, PLATSER, UTANFOR, karta, namnFor, osakerSokvag, platsFor, saknas, visasInte} from '../../lager.ts';
import {bestallningPagar, fraga, radera, utanPekare} from './lager-remove.ts';
import {utan} from './lager-routes.ts';
import {motionRegister} from './register-store.ts';
import {HOLD, MARK_TEXT, setAside, sweep, waiting} from './set-aside.ts';
import {textStep} from './write-lock.ts';

const VEM = 'en agent på kommandoraden (lager.test)';
const sandbox = () => {
  const root = mkdtempSync(path.join(tmpdir(), 'lager-')), old = Date.now() - 10 * 86_400_000;
  const put = (rel: string, text: string) => { const abs = path.join(root, rel); mkdirSync(path.dirname(abs), {recursive: true}); writeFileSync(abs, text); utimesSync(abs, old / 1000, old / 1000); return rel; };
  for (const d of ['src', 'data/orders', 'placements']) mkdirSync(path.join(root, 'blackjack-dealer', d), {recursive: true});
  put('blackjack-dealer/data/clip-jobs.json', '{}');
  return {root, put, there: (rel: string) => existsSync(path.join(root, rel)), done: () => rmSync(root, {recursive: true, force: true})};
};

test('every folder .gitignore holds back as media or produced is in the map, or said why not', () => {
  const lines = readFileSync(path.join(CASINO, '.gitignore'), 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => /^\/\S+(?:\/|\/\*)$/.test(l));
  assert.ok(lines.length >= 12, 'the root .gitignore is read');
  const known = new Set([...PLATSER.map(p => p.ignore), ...UTANFOR.map(u => u.ignore)]);
  const missing = lines.filter(l => !known.has(l));
  assert.deepEqual(missing, [], `lager.ts PLATSER (or UTANFOR, with the reason) lacks: ${missing.join(', ')}`);
  for (const p of PLATSER) {
    assert.ok(!p.mapp.includes('..') && !path.isAbsolute(p.mapp) && !/^[A-Za-z]:/.test(p.mapp), `${p.id}: from the repo's root, no machine's path`);
    assert.ok(p.radera === 'aldrig' ? !!p.aldrig : !p.git, `${p.id}: what Git has is never offered, and "never" says why`);
  }
  for (const p of PLATSER.filter(p => p.mapp.startsWith('live-bj/'))) assert.equal(p.visas, 'aldrig', `${p.id}: film of real dealers is never shown`);
});

test('no path leaves the map, and live-bj\'s film and his photo are never handed out', () => {
  for (const bad of ['../x', 'blackjack-dealer/assets/../data/proof-notes.json', 'blackjack-dealer\\assets\\x', '/etc/passwd', 'C:/x', 'slask/./x', 'a//b', ''])
    assert.ok(osakerSokvag(bad), bad);
  assert.equal(platsFor('blackjack-dealer/data/proof-notes.json'), null, 'his notes are not in the map');
  assert.equal(platsFor('blackjack-dealer/placements/default.json'), null, 'the card plan is not in the map');
  assert.equal(platsFor('blackjack-dealer/data/scene-presets/casino.json'), null, 'his saved looks are not in the map');
  assert.equal(platsFor('slask/blackjack-dealer/granska/x/a.mp4')?.plats.id, 'vantar', 'the most precise place first');
  assert.equal(platsFor('blackjack-dealer/.runtime/papperskorg/2026-11-25')?.plats.id, 'papperskorgen');
  for (const p of ['live-bj/video/film.mp4', 'live-bj/rutor/r-0001.png', 'live-bj/matt/x.png', 'blackjack-dealer/private/referenser/jakob.jpg', 'avatar-auto-pipeline/input/anna/1-portratt.jpg', 'blackjack-dealer/assets/tracking/x/a.png', 'blackjack-dealer/.env.png'])
    assert.ok(visasInte(p), `${p} is never shown`);
  for (const p of ['avatar-auto-pipeline/assets/docka/standarddocka_man.glb', 'standarddocka/klipp/a.mp4', 'blackjack-dealer/assets/proofs/x/a.png'])
    assert.equal(visasInte(p), null, `${p} is shown as a miniature`);
});

test('his click: the guarded asks for a second click, a card in Beslut refuses, his data is never offered; what goes is gone from the disk', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'lager-')), old = Date.now() - 10 * 86_400_000;
  const put = (rel: string, text: string) => { const abs = path.join(root, rel); mkdirSync(path.dirname(abs), {recursive: true}); writeFileSync(abs, text); utimesSync(abs, old / 1000, old / 1000); return rel; };
  const there = (rel: string) => existsSync(path.join(root, rel));
  try {
    const bj = 'blackjack-dealer';
    for (const d of ['src', 'data/orders', 'placements']) mkdirSync(path.join(root, bj, d), {recursive: true});
    put(`${bj}/data/clip-jobs.json`, '{}');
    // The scene's code loads a room: the bank says it is in use (use 'spelas'; the game itself is gone).
    put(`${bj}/src/scene3d-rum.ts`, "export const ROOM = 'assets/scene/rooms/hall.jpg';\n");
    const room = put(`${bj}/assets/scene/rooms/hall.jpg`, 'a room');
    // An anchor with a role in Material.
    const anchor = put(`${bj}/assets/anchors/vila-a/anchor.png`, 'an anchor');
    put(`${bj}/data/media-roles.json`, JSON.stringify({schemaVersion: 1, dealers: {paow: {entries: [{id: 'vila-a', role: 'ankare-1', state: 'gäller', path: 'assets/anchors/vila-a/anchor.png'}]}}}, null, 2));
    // Two proofs: one a card in Beslut asks about, one he judged Inte bra with its originals waiting in the slask.
    put(`${bj}/assets/proofs/med-kort/a.png`, 'a still'); put(`${bj}/assets/proofs/med-kort/proof.json`, '{"title":"Med kort"}');
    put(`${bj}/assets/proofs/gammalt-prov/b.mp4`, 'a paid film'); put(`${bj}/assets/proofs/gammalt-prov/proof.json`, '{"title":"Gammalt"}');
    const waiting = put('slask/blackjack-dealer/granska/gammalt-prov/c.mp4', 'waiting in the slask');
    put(`${bj}/data/decisions.json`, JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', proof: 'med-kort', question: 'Bra?'}]}));
    const notes = put(`${bj}/data/proof-notes.json`, JSON.stringify({schemaVersion: 1, notes: [{id: 1, proof: 'gammalt-prov', file: 'b.mp4', choice: 'inte-bra', text: 'Nej'}]}));
    const notesText = readFileSync(path.join(root, notes), 'utf8');
    // A doll the ways point at, a check picture, live-bj's film, his card plan and his saved look.
    const doll = [put('avatar-auto-pipeline/assets/docka/standarddocka_x.glb', 'a doll'), put('avatar-auto-pipeline/assets/docka/standarddocka_x.blend', 'its source')];
    put('avatar-auto-pipeline/vagar.json', '{\n "prov": [\n  {\n   "id": "x",\n   "var": ["../blackjack-dealer/assets/proofs/gammalt-prov/", "assets/docka/standarddocka_x.glb"],\n   "sa": "standarddocka_x i ord"\n  }\n ]\n}\n');
    const check = put('avatar-auto-pipeline/qc/bord_topp.png', 'a check picture');
    const film = put('live-bj/video/livebordet.mp4', 'a real dealer');
    const plan = put(`${bj}/placements/default.json`, '{"his": "plan"}'), look = put(`${bj}/data/scene-presets/casino.json`, '{}'), ledger = put(`${bj}/.runtime/runway-api/liggare.jsonl`, '{}');
    const lock = put('slask/blackjack-dealer/gpu-och-headless.lock', 'en körning');

    // Never offered: his card plan, his saved look, the ledgers, live-bj's film, a run's lock; no path out of the map.
    for (const id of [plan, look, film, lock, `${bj}/.runtime/runway-api`, 'avatar-auto-pipeline/qc/../../blackjack-dealer/data', `${bj}/data/proof-notes.json`]) {
      const r = await radera(root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is refused`);
    }
    assert.equal((await fraga(root, film)).niva, 'aldrig');
    for (const p of [plan, look, film, ledger, lock]) assert.ok(there(p), `${p} stays`);

    // What is in use asks for his second click, and goes with it; the question says what reads it today.
    const playing = await fraga(root, `${bj}/assets/scene/rooms/hall.jpg`);
    assert.equal(playing.niva, 'skyddad'); assert.match(playing.orsaker.map(o => o.text).join(' '), /3D-scenen laddar den \(src\/scene3d-rum\.ts\): den saknas i vyn Scenen\./);
    assert.match((await radera(root, room, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(room));
    assert.equal((await radera(root, room, {andra: true, vem: VEM})).vagrat, null); assert.ok(!there(room));

    // A role in Material: two clicks, and the role leaves the register in the same step.
    const role = await fraga(root, `${bj}/assets/anchors/vila-a`);
    assert.equal(role.niva, 'skyddad'); assert.match(role.orsaker.map(o => o.text).join(' '), /Har rollen ankare 1 i Material/);
    assert.equal((await radera(root, `${bj}/assets/anchors/vila-a`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!there(anchor)); assert.deepEqual(JSON.parse(readFileSync(path.join(root, bj, 'data/media-roles.json'), 'utf8')).dealers.paow.entries, []);

    // A card in Beslut refuses even after two clicks.
    const card = await radera(root, `${bj}/assets/proofs/med-kort`, {andra: true, vem: VEM});
    assert.match(card.vagrat ?? '', /Beslut/); assert.ok(there(`${bj}/assets/proofs/med-kort/a.png`));

    // A proof he judged Inte bra whose originals wait in the slask: two clicks; both go; his notes stay; no trash anywhere.
    const proof = await fraga(root, `${bj}/assets/proofs/gammalt-prov`);
    assert.equal(proof.niva, 'skyddad'); assert.match(proof.orsaker.map(o => o.text).join(' '), /original/);
    const gone = await radera(root, `${bj}/assets/proofs/gammalt-prov`, {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.raderat], [null, [`${bj}/assets/proofs/gammalt-prov`, 'slask/blackjack-dealer/granska/gammalt-prov']]);
    assert.ok(!there(`${bj}/assets/proofs/gammalt-prov`) && !there(waiting));
    assert.equal(readFileSync(path.join(root, notes), 'utf8'), notesText, 'his notes are never touched');
    assert.ok(!existsSync(path.join(root, bj, '.runtime/papperskorg')), 'no trash: gone from the disk');

    // A doll: its files go together, and the ways stop pointing at it (the rest of the file stays as it was).
    const dollAsk = await fraga(root, 'avatar-auto-pipeline/assets/docka/standarddocka_x');
    assert.ok(dollAsk.rattas.some(t => /vägar/.test(t)));
    assert.equal((await radera(root, 'avatar-auto-pipeline/assets/docka/standarddocka_x', {andra: true, vem: VEM})).vagrat, null);
    for (const d of doll) assert.ok(!there(d));
    const ways = readFileSync(path.join(root, 'avatar-auto-pipeline/vagar.json'), 'utf8');
    assert.match(ways, /"var": \[\],/); assert.match(ways, /"sa": "standarddocka_x i ord"/);

    // What can be made again for free goes with one click.
    const free = await fraga(root, check);
    assert.equal(free.niva, 'fri');
    assert.equal((await radera(root, check, {vem: VEM})).vagrat, null); assert.ok(!there(check));
    const receipts = readdirSync(path.join(root, bj, '.runtime/cleanup'));
    assert.ok(receipts.length >= 1, 'a receipt says what went');
    for (const r of receipts) assert.match(readFileSync(path.join(root, bj, '.runtime/cleanup', r), 'utf8'), /En agent på kommandoraden \(lager\.test\) raderade/, `${r} says who it was`);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('what Git has is never offered, also inside a unit; a build\'s input is never offered as free to make again', async () => {
  const t = sandbox();
  try {
    const ap = 'avatar-auto-pipeline';
    const lic = t.put(`${ap}/assets/bord/LICENSER.md`, 'licenserna'), table = t.put(`${ap}/assets/bord/standardbord.glb`, 'a table');
    const cards = [t.put(`${ap}/assets/bord/kort/kallor.json`, '{}'), t.put(`${ap}/assets/bord/kort/ess.png`, 'a card')];
    const log = t.put(`${ap}/assets/meshy/meshy-logg.json`, '{}'), chair = t.put(`${ap}/assets/meshy/stol.glb`, 'a chair');
    const note = t.put(`${ap}/output/anna/02-steg/noter.json`, '{}'), pic = t.put(`${ap}/output/anna/02-steg/bild.png`, 'a step');
    const git = (...a: string[]) => execFileSync('git', a, {cwd: t.root, stdio: 'ignore'});
    git('init', '-q'); git('add', lic, cards[0], log, note);
    const k = await karta(t.root);
    const ids = k.platser.flatMap(p => p.enheter.map(e => e.id));
    for (const g of [lic, log, cards[0]]) assert.ok(!ids.includes(g), `${g} (Git has it) is no unit`);
    assert.ok(ids.includes(table) && ids.includes(chair), 'the media beside it is');
    const step = k.platser.flatMap(p => p.enheter).find(e => e.id === `${ap}/output/anna/02-steg`);
    assert.equal(step?.git, 1, 'a unit says what in it Git has');
    for (const id of [lic, log, `${ap}/assets/bord/kort`, cards[1]]) {
      const r = await radera(t.root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is never removed`);
    }
    assert.equal((await fraga(t.root, `${ap}/assets/bord/kort`)).niva, 'aldrig', 'the cards a build reads are its input');
    assert.equal((await radera(t.root, `${ap}/output/anna/02-steg`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!t.there(pic) && t.there(note), 'the step goes, what Git has in it stays');
    for (const g of [lic, log, ...cards, table]) assert.ok(t.there(g), `${g} stays`);
  } finally { t.done(); }
});

test('a refused deletion changes nothing: the files, the role in Material and the ways stay byte for byte', async () => {
  const t = sandbox();
  try {
    const bj = 'blackjack-dealer', png = '\x89PNG\r\n\x1a\n en syntetisk bild';
    const git = (...a: string[]) => execFileSync('git', a, {cwd: t.root, stdio: 'ignore'});
    // Two anchors with a role in Material and a pointer in the ways: one has a README Git has, a card in Beslut names the other.
    const files = [t.put(`${bj}/assets/anchors/vila-b/anchor.png`, png), t.put(`${bj}/assets/anchors/vila-b/README.md`, 'om ankaret'), t.put(`${bj}/assets/anchors/vila-c/anchor.png`, png)];
    t.put(`${bj}/data/media-roles.json`, JSON.stringify({schemaVersion: 1, dealers: {paow: {entries: [
      {id: 'vila-b', role: 'ankare-1', state: 'gäller', path: 'assets/anchors/vila-b/anchor.png'},
      {id: 'vila-c', role: 'ankare-2.1', state: 'kandidat', path: 'assets/anchors/vila-c/anchor.png'}]}}}, null, 2) + '\n');
    t.put(`${bj}/data/decisions.json`, JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', question: 'Ska assets/anchors/vila-c/anchor.png gälla?', answer: {choice: 'ja'}}]}));
    t.put('avatar-auto-pipeline/vagar.json', '{\n "prov": [\n  {\n   "id": "b",\n   "var": [\n    "../blackjack-dealer/assets/anchors/vila-b/",\n    "../blackjack-dealer/assets/anchors/vila-c/"\n   ]\n  }\n ]\n}\n');
    git('init', '-q'); git('add', files[1]);
    const registers = [`${bj}/data/media-roles.json`, `${bj}/data/decisions.json`, 'avatar-auto-pipeline/vagar.json'];
    const bytes = () => registers.map(f => readFileSync(path.join(t.root, f)));
    const before = bytes();
    for (const [unit, why] of [['vila-b', /Git har en fil i den/], ['vila-c', /Beslut/]] as const) {
      const id = `${bj}/assets/anchors/${unit}`;
      assert.equal((await fraga(t.root, id)).niva, 'vagras', `${unit}: the question already says no`);
      const r = await radera(t.root, id, {andra: true, vem: VEM});
      assert.match(r.vagrat ?? '', why, unit);
      assert.deepEqual([r.raderat, r.rattat], [[], []], `${unit}: nothing deleted, nothing said to be fixed`);
    }
    assert.deepEqual(bytes(), before, 'every register as it was, byte for byte');
    for (const f of files) assert.ok(t.there(f), `${f} stays`);
  } finally { t.done(); }
});

/** Two films in the bank, each with generation.json beside source.mp4, his verdict, a job and a role in Material. */
function bank() {
  const t = sandbox(), bj = 'blackjack-dealer', ids = ['giv-a', 'giv-b'];
  const post = (id: string) => ({id, dealer: 'paow', source: {path: `assets/motions/${id}/source.mp4`}, review: {decision: 'REJECTED', userReview: 'Jakob 2026-11-20: för stel', userAccepted: false}});
  t.put(`${bj}/data/motions.jsonl`, ids.map(id => JSON.stringify(post(id)) + '\n').join(''));
  t.put(`${bj}/data/clip-jobs.json`, JSON.stringify({jobs: ids.map(id => ({id})), derived: [], edits: []}, null, 2) + '\n');
  t.put(`${bj}/data/media-roles.json`, JSON.stringify({schemaVersion: 1, dealers: {paow: {entries: ids.map(id => ({id: `paow-film-${id}`, role: 'film', state: 'kandidat', path: `assets/motions/${id}/source.mp4`}))}}}, null, 2) + '\n');
  const files = ids.flatMap(id => [t.put(`${bj}/assets/motions/${id}/generation.json`, '{"modell": "en film"}'), t.put(`${bj}/assets/motions/${id}/source.mp4`, 'a film')]);
  const registers = ['data/motions.jsonl', 'data/motions-removed.jsonl', 'data/clip-jobs.json', 'data/media-roles.json'].map(f => `${bj}/${f}`);
  const list = (rel: string) => existsSync(path.join(t.root, bj, rel)) ? readdirSync(path.join(t.root, bj, rel)) : [];
  return {t, bj, files, film: (id: string) => `${bj}/assets/motions/${id}`,
    state: () => registers.map(f => t.there(f) ? readFileSync(path.join(t.root, f), 'utf8') : null),
    receipts: () => list('.runtime/cleanup'),
    /** The holding folders, and everything else in their place (a folder's lock beside it): empty when nothing is aside. */
    aside: () => list('.runtime/raderas').filter(n => !n.includes('.agare.sqlite')), leftAside: () => list('.runtime/raderas')};
}
/**
 * A file another program holds, as Windows treats it: renameSync and unlinkSync refuse what fails picks while work runs
 * (an unlink is asked with to ''); meanwhile runs at the first refusal.
 */
async function heldWhile<T>(fails: (from: string, to: string) => boolean, work: () => Promise<T>, meanwhile?: () => void): Promise<T> {
  const rename = fs.renameSync, unlink = fs.unlinkSync, slash = (p: fs.PathLike) => String(p).replace(/\\/g, '/');
  let first = true;
  const refuse = (what: string, p: fs.PathLike) => { if (first) { first = false; meanwhile?.(); } throw Object.assign(new Error(`EBUSY: resource busy or locked, ${what} '${p}'`), {code: 'EBUSY'}); };
  fs.renameSync = ((from: fs.PathLike, to: fs.PathLike) => fails(slash(from), slash(to)) ? refuse('rename', from) : rename(from, to)) as typeof fs.renameSync;
  fs.unlinkSync = ((p: fs.PathLike) => fails(slash(p), '') ? refuse('unlink', p) : unlink(p)) as typeof fs.unlinkSync;
  syncBuiltinESMExports();
  try { return await work(); } finally { fs.renameSync = rename; fs.unlinkSync = unlink; syncBuiltinESMExports(); }
}

test('a held film is left whole: the file moved beside it comes back, every register byte for byte, no receipt, nothing set aside', async () => {
  const b = bank();
  try {
    const before = b.state();
    // A link in a film's folder: refused in the question already, nothing touched.
    mkdirSync(path.join(b.t.root, 'annat'));
    symlinkSync(path.join(b.t.root, 'annat'), path.join(b.t.root, b.film('giv-b'), 'lank'), 'junction');
    assert.equal((await fraga(b.t.root, b.film('giv-b'))).niva, 'vagras');
    assert.match((await radera(b.t.root, b.film('giv-b'), {andra: true, vem: VEM})).vagrat ?? '', /länk/);
    // A film another program holds (ffmpeg, a player): generation.json has gone aside before it, and comes back.
    await heldWhile(from => from.endsWith(`${b.film('giv-a')}/source.mp4`), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside');
    for (const f of b.files) assert.equal(readFileSync(path.join(b.t.root, f), 'utf8'), f.endsWith('.mp4') ? 'a film' : '{"modell": "en film"}', `${f} is whole in its place`);
  } finally { b.t.done(); }
});

test('another process writes a post while a deletion fails: his verdict stays in exactly one place', async () => {
  const b = bank();
  try {
    // The other writer: a node process of its own that puts a post through the register, at the moment the film is held.
    const script = path.join(b.t.root, 'skrivaren.mjs');
    writeFileSync(script, "const [store, root] = process.argv.slice(2);\nconst {motionRegister} = await import(store);\nmotionRegister(root).put('annan-film', {id: 'annan-film', dealer: 'paow'});\n");
    const other = () => execFileSync(process.execPath, [script, new URL('./register-store.ts', import.meta.url).href, path.join(b.t.root, b.bj)], {stdio: 'ignore'});
    await heldWhile(from => from.endsWith(`${b.film('giv-a')}/source.mp4`), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /EBUSY/), other);
    const posts = readFileSync(path.join(b.t.root, b.bj, 'data/motions.jsonl'), 'utf8'), rows = b.t.there(`${b.bj}/data/motions-removed.jsonl`) ? readFileSync(path.join(b.t.root, b.bj, 'data/motions-removed.jsonl'), 'utf8') : '';
    assert.match(posts, /"id":"annan-film"/, 'the other process wrote its post');
    assert.match(posts.split('\n').find(l => l.includes('"id":"giv-a"')) ?? '', /för stel/, 'his verdict is in the film\'s post');
    assert.doesNotMatch(rows, /giv-a/, 'and not also in a row of the removed');
    assert.ok(b.t.there(`${b.film('giv-a')}/source.mp4`) && b.t.there(`${b.film('giv-a')}/generation.json`));
  } finally { b.t.done(); }
});

test('a register step that fails moves the files back, and leaves no verdict half moved', async () => {
  const b = bank();
  try {
    const before = b.state();
    // The register cannot take its new text (data/motions.jsonl held): the step writes the verdict's row first, and puts it back.
    await heldWhile((from, to) => from.endsWith('.tmp') && to.endsWith(`${b.bj}/data/motions.jsonl`), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte: no row of the removed for a post that stays');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back in its place`);
    // And without the hold the same deletion goes through: posts, row, job, role and files in one go.
    const gone = await radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM});
    assert.equal(gone.vagrat, null);
    assert.ok(!b.t.there(`${b.film('giv-a')}/source.mp4`) && b.t.there(`${b.film('giv-b')}/source.mp4`));
    assert.match(readFileSync(path.join(b.t.root, b.bj, 'data/motions-removed.jsonl'), 'utf8'), /giv-a.*för stel/, 'his verdict is kept as a row');
    assert.doesNotMatch(readFileSync(path.join(b.t.root, b.bj, 'data/motions.jsonl'), 'utf8'), /giv-a/);
    assert.deepEqual([b.receipts().length, b.leftAside()], [1, []], 'one receipt, nothing left aside');
  } finally { b.t.done(); }
});

test('a holding folder that cannot be deleted: the receipt says where the files lie, and the next deletion takes them', async () => {
  const b = bank();
  try {
    const rm = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    try { assert.equal((await radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM})).vagrat, null); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    const receipt = JSON.parse(readFileSync(path.join(b.t.root, b.bj, '.runtime/cleanup', b.receipts()[0]), 'utf8'));
    assert.deepEqual(receipt.posts, ['giv-a'], 'out of the register');
    assert.ok(receipt.done.every((d: {action: string; to: string}) => d.action === 'flyttad' && d.to.startsWith('.runtime/raderas/')) && /nästa radering/.test(receipt.error), 'the receipt says the files lie aside');
    assert.equal(b.aside().length, 1);
    await radera(b.t.root, b.film('giv-b'), {andra: true, vem: VEM});
    assert.deepEqual(b.leftAside(), [], 'the next deletion took the leftover');
  } finally { b.t.done(); }
});

/** Where a deletion of giv-a in a process of its own is killed: the second file into the folder aside, or the step's third text (data/clip-jobs.json), after the verdict's row is written and the posts are out. */
const STOPS = {aside: (from: string) => from.endsWith('/giv-a/source.mp4'), step: (from: string, to: string) => from.endsWith('.tmp') && to.endsWith('data/clip-jobs.json')};
/** Deletes giv-a of the bank in a node process of its own, killed at the first rename `at` picks. */
function killedAt(b: ReturnType<typeof bank>, at: (from: string, to: string) => boolean) {
  const script = path.join(b.t.root, 'radera.mjs');
  writeFileSync(script, [
    "import fs from 'node:fs';", "import {syncBuiltinESMExports} from 'node:module';",
    'const [remove, root, film] = process.argv.slice(2);',
    `const at = ${at.toString()};`,
    "const rename = fs.renameSync; fs.renameSync = (from, to) => { if (at(String(from).replace(/\\\\/g, '/'), String(to).replace(/\\\\/g, '/'))) process.kill(process.pid, 'SIGKILL'); return rename(from, to); };",
    'syncBuiltinESMExports();',
    "const {radera} = await import(remove);", "await radera(root, film, {andra: true, vem: 'en dödad process (lager.test)'});",
  ].join('\n'));
  spawnSync(process.execPath, [script, new URL('./lager-remove.ts', import.meta.url).href, b.t.root, b.film('giv-a')], {stdio: 'ignore'});
}
/** Where his verdict on a film stands: in its post (data/motions.jsonl), as a row of the removed, or both. */
const verdictOf = (b: ReturnType<typeof bank>, id: string) => ['data/motions.jsonl', 'data/motions-removed.jsonl'].filter(f => b.t.there(`${b.bj}/${f}`) && readFileSync(path.join(b.t.root, b.bj, f), 'utf8').split('\n').some(l => l.includes(`"id":"${id}"`) && l.includes('för stel')));

test('a deletion whose process is killed, while the files go aside or between two writes of the register step, is put right by the next sweep', async () => {
  for (const [stop, at] of Object.entries(STOPS)) {
    const b = bank();
    try {
      const before = b.state();
      killedAt(b, at);
      assert.equal(b.aside().length, 1, `${stop}: the killed process left its folder aside: ${b.leftAside().join(', ')}`);
      if (stop === 'step') assert.notDeepEqual(b.state(), before, 'and the step had written some of the register');
      await sweep(path.join(b.t.root, b.bj));
      assert.deepEqual(b.state(), before, `${stop}: every register as it was, byte for byte`);
      for (const f of b.files) assert.ok(b.t.there(f), `${stop}: ${f} is back in its place`);
      assert.deepEqual([b.receipts(), b.leftAside()], [[], []], `${stop}: no receipt, nothing left aside`);
    } finally { b.t.done(); }
  }
});

test('a register somebody wrote after the stop: the sweep puts nothing back, moves nothing back, and says so; his verdict stays in one place', async () => {
  const b = bank();
  try {
    const base = path.join(b.t.root, b.bj, HOLD);
    killedAt(b, STOPS.step); // the verdict's row is written, and data/motions.jsonl is without the post
    assert.deepEqual(verdictOf(b, 'giv-a'), ['data/motions-removed.jsonl']);
    // Before any sweep Jakob judges the other film in the studio: data/motions.jsonl gets a third text.
    motionRegister(path.join(b.t.root, b.bj)).patch('giv-b', post => ({...post, review: {decision: 'ACCEPTED', userReview: 'Jakob 2026-11-28: bra', userAccepted: true}}));
    const after = b.state(), [held] = b.aside();
    const notes = await sweep(path.join(b.t.root, b.bj));
    assert.equal(notes.length, 1, 'one folder waits for a decision');
    assert.deepEqual(waiting(path.join(b.t.root, b.bj)), notes, 'kept where the studio reads it (GET /api/lager)');
    assert.ok(notes[0].text.includes(held) && notes[0].text.includes('motions.jsonl') && /Inget har lagts tillbaka/.test(notes[0].text), `named plainly: ${notes[0].text}`);
    assert.ok(notes[0].text.includes('assets/motions/giv-a'), 'it names the film held in the folder');
    assert.match(notes[0].text, /Skriv inte tillbaka loggens hela texter/, 'and its advice never writes over what came later');
    assert.deepEqual(b.state(), after, 'nothing was put back');
    assert.deepEqual(verdictOf(b, 'giv-a'), ['data/motions-removed.jsonl'], 'his verdict in exactly one place');
    assert.ok(!b.t.there(`${b.film('giv-a')}/source.mp4`) && b.aside().length === 1 && existsSync(path.join(base, held, 'steg.jsonl')), 'the files and the log stay aside');
    // The next deletion that sweeps says it in its answer, too.
    const r = await radera(b.t.root, b.film('giv-b'), {andra: true, vem: VEM});
    assert.ok(r.vantar?.some(v => v.beslut && v.text.includes(held)), 'the deletion that swept names the folder, as one that waits for a decision');
    // Once the folder is put right by hand, the studio no longer shows it.
    rmSync(path.join(base, held), {recursive: true, force: true});
    assert.deepEqual(waiting(path.join(b.t.root, b.bj)), [], 'a solved folder is no longer named');
  } finally { b.t.done(); }
});

test('another process writes the register while the sweep runs: his verdict stays in exactly one place, and the film is never back without its post', async () => {
  for (let round = 0; round < 6; round++) {
    const b = bank();
    try {
      killedAt(b, STOPS.step);
      // The other writer: a node process of its own that puts posts through the register as fast as it can.
      const script = path.join(b.t.root, 'skriver.mjs');
      writeFileSync(script, [
        'const [store, root] = process.argv.slice(2);', 'const {motionRegister} = await import(store);', 'const register = motionRegister(root);',
        "process.stdout.write('klar\\n');", "for (let i = 0; i < 15; i++) register.put(`annan-${i}`, {id: `annan-${i}`, dealer: 'paow'});",
      ].join('\n'));
      const writer = spawn(process.execPath, [script, new URL('./register-store.ts', import.meta.url).href, path.join(b.t.root, b.bj)], {stdio: ['ignore', 'pipe', 'inherit']});
      const exited = new Promise<number | null>(done => writer.on('exit', done));
      await new Promise<void>(ready => writer.stdout.on('data', d => { if (String(d).includes('klar')) ready(); }));
      await new Promise(done => setTimeout(done, round * 15)); // the sweep a little later each round
      const notes = await sweep(path.join(b.t.root, b.bj));
      assert.equal(await exited, 0, `round ${round}: the writer wrote every post`);
      assert.equal(verdictOf(b, 'giv-a').length, 1, `round ${round}: his verdict in exactly one place (${verdictOf(b, 'giv-a').join(', ') || 'none'})`);
      if (b.t.there(`${b.film('giv-a')}/source.mp4`)) assert.deepEqual(verdictOf(b, 'giv-a'), ['data/motions.jsonl'], `round ${round}: the film is back with its post`);
      else assert.ok(notes.length === 1 && b.aside().length === 1, `round ${round}: the film waits aside, and the sweep says so`);
    } finally { b.t.done(); }
  }
});

test('a sweep that can put a stopped step back only halfway moves no file back and keeps the log; the next one finishes it', async () => {
  const b = bank();
  try {
    const base = path.join(b.t.root, b.bj, HOLD), before = b.state();
    killedAt(b, STOPS.step);
    const after = b.state();
    // data/motions.jsonl cannot take its text back this time (a reader holds it): the replay stops there.
    const notes = await heldWhile((from, to) => from.endsWith('.tmp') && to.endsWith('data/motions.jsonl'), () => sweep(path.join(b.t.root, b.bj)));
    assert.ok(notes.length === 1 && /delvis/.test(notes[0].text), `said: ${notes[0].text}`);
    assert.deepEqual(b.state(), after, 'what the step wrote before the file stands');
    assert.deepEqual(verdictOf(b, 'giv-a'), ['data/motions-removed.jsonl'], 'his verdict in exactly one place');
    assert.ok(!b.t.there(`${b.film('giv-a')}/source.mp4`) && existsSync(path.join(base, b.aside()[0], 'steg.jsonl')), 'no file moved back, the log kept');
    assert.deepEqual(await sweep(path.join(b.t.root, b.bj)), [], 'the next sweep finishes');
    assert.deepEqual(waiting(path.join(b.t.root, b.bj)), [], 'and nothing waits any longer where the studio reads it');
    assert.deepEqual(b.state(), before);
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('a step put back whole leaves no log: a file that could not move back afterwards is simply moved back by the next sweep', async () => {
  const b = bank();
  try {
    const before = b.state();
    motionRegister(path.join(b.t.root, b.bj)).list();
    const exec = DatabaseSync.prototype.exec;
    let armed = true;
    DatabaseSync.prototype.exec = function (this: DatabaseSync, sql: string) { if (sql === 'COMMIT' && armed) { armed = false; throw new Error('COMMIT gick inte'); } return exec.call(this, sql); };
    // The commit fails and the texts are put back whole; source.mp4 then cannot leave the folder aside for its place.
    try { await heldWhile(from => from.includes('.runtime/raderas/') && from.endsWith('/giv-a/source.mp4'), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /COMMIT gick inte/)); }
    finally { DatabaseSync.prototype.exec = exec; }
    const [held] = b.aside();
    assert.ok(held && !existsSync(path.join(b.t.root, b.bj, HOLD, held, 'steg.jsonl')), 'the folder holds the file, and no log');
    assert.deepEqual(b.state(), before);
    assert.deepEqual(await sweep(path.join(b.t.root, b.bj)), [], 'a folder with no step: nothing waits');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('a commit that fails, and an undo that cannot put a text back: the files come back only once the registers are whole', async () => {
  const b = bank();
  try {
    const before = b.state();
    motionRegister(path.join(b.t.root, b.bj)).list(); // the register's own database made, so that the next commit is the step's
    // The commit fails after every text of the step is written: they are all put back, and then the files.
    const exec = DatabaseSync.prototype.exec;
    let armed = true;
    DatabaseSync.prototype.exec = function (this: DatabaseSync, sql: string) { if (sql === 'COMMIT' && armed) { armed = false; throw new Error('COMMIT gick inte'); } return exec.call(this, sql); };
    try { await assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /COMMIT gick inte/); }
    finally { DatabaseSync.prototype.exec = exec; }
    assert.deepEqual(b.state(), before, 'every register as it was after the failed commit');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back`);
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []]);
    // The job file cannot take its text, and the undo cannot put data/motions.jsonl back: the files stay aside, the receipt
    // says why without saying that the register is as before, and the next sweep puts the texts back from the step's log.
    let motions = 0;
    await heldWhile((from, to) => from.endsWith('.tmp') && (to.endsWith('data/clip-jobs.json') || (to.endsWith('data/motions.jsonl') && ++motions > 1)), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /kunde inte läggas tillbaka/));
    const receipt = JSON.parse(readFileSync(path.join(b.t.root, b.bj, '.runtime/cleanup', b.receipts()[0]), 'utf8'));
    assert.match(receipt.error, /ligger åt sidan/); assert.doesNotMatch(receipt.error, /Registret är som förut/);
    assert.ok(!b.t.there(`${b.film('giv-a')}/source.mp4`) && b.aside().length === 1, 'the files wait aside');
    await sweep(path.join(b.t.root, b.bj));
    assert.deepEqual(b.state(), before, 'the sweep put every register back from the log');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back after the sweep`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('after the registers let go nothing is moved back: the originals in the slask stay gone, and the receipt says what failed', async () => {
  const t = sandbox();
  try {
    const bj = 'blackjack-dealer';
    t.put(`${bj}/assets/proofs/prov-x/a.png`, 'a still'); t.put(`${bj}/assets/proofs/prov-x/proof.json`, '{"title":"Prov X"}');
    const original = t.put('slask/blackjack-dealer/granska/prov-x/b.mp4', 'a paid original');
    // The deletion's own holding folder for the slask goes after the bank's: the second deletion of a holding folder fails.
    const rm = fs.rmSync;
    let folders = 0;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive && ++folders === 2) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    let r;
    try { r = await radera(t.root, `${bj}/assets/proofs/prov-x`, {andra: true, vem: VEM}); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    assert.equal(r.vagrat, null);
    assert.match(r.fel ?? '', /nästa radering/, 'the answer says what failed');
    assert.ok(!t.there(original) && !t.there(`${bj}/assets/proofs/prov-x/a.png`), 'nothing came back');
    const kvitton = readdirSync(path.join(t.root, bj, '.runtime/cleanup'));
    assert.match(readFileSync(path.join(t.root, bj, '.runtime/cleanup', kvitton[0]), 'utf8'), /nästa radering/, 'and so does the receipt');
    await sweep(path.join(t.root, bj));
    assert.deepEqual(readdirSync(path.join(t.root, bj, HOLD)), [], 'the sweep took the leftover');
    assert.ok(!t.there(original), 'and still nothing came back');
  } finally { t.done(); }
});

test('a finished deletion\'s leftover folder is deleted although another folder waits; one whose mark a living step wrote is kept', async () => {
  const b = bank();
  try {
    const root = path.join(b.t.root, b.bj), base = path.join(root, HOLD);
    // A folder that waits for a decision (the reviewer's case), and a finished deletion's leftover: marked, its owner gone.
    killedAt(b, STOPS.step);
    motionRegister(root).patch('giv-b', post => ({...post, review: {decision: 'ACCEPTED', userReview: 'Jakob 2026-11-28: bra', userAccepted: true}}));
    const done = setAside(b.t.root, base, [b.t.put(`${b.bj}/assets/scene/rooms/gammal.jpg`, 'a room that went')]);
    writeFileSync(done.mark, MARK_TEXT); done.release();
    assert.equal((await sweep(root)).length, 1, 'the waiting folder is named');
    assert.ok(!existsSync(done.dir), 'the finished deletion\'s leftover is deleted all the same');
    assert.equal(b.aside().length, 1, 'and the waiting folder stays');
    // A living deletion's step has marked another folder (as removeOnWord's step marks radera's folder for the slask): kept.
    const living = setAside(b.t.root, base, [b.t.put(`${b.bj}/assets/scene/rooms/a.jpg`, 'a')]), other = setAside(b.t.root, base, [b.t.put(`${b.bj}/assets/scene/rooms/b.jpg`, 'b')]);
    textStep(living.log).put(other.mark, MARK_TEXT); other.release();
    await sweep(root);
    assert.ok(existsSync(other.dir), 'its mark belongs to a step that is not done: kept');
    // Once that step's owner is gone, its step is put back (the mark goes), and both folders' files come back.
    living.release();
    await sweep(root);
    assert.ok(b.t.there(`${b.bj}/assets/scene/rooms/a.jpg`) && b.t.there(`${b.bj}/assets/scene/rooms/b.jpg`));
  } finally { b.t.done(); }
});

test('a folder aside whose owner is gone is put right although its process id lives on in another process', async () => {
  const t = sandbox();
  try {
    const file = t.put('blackjack-dealer/assets/scene/rooms/hall.jpg', 'a room'), base = path.join(t.root, 'blackjack-dealer', HOLD);
    // Moved aside by an "owner" whose id is this living process, which then lets the folder go as a dead one would.
    const aside = setAside(t.root, base, [file]);
    aside.release();
    assert.ok(!t.there(file));
    await sweep(path.join(t.root, 'blackjack-dealer'));
    assert.ok(t.there(file), 'the lock, not the process id, tells that the owner is gone: the file is back');
    assert.deepEqual(readdirSync(base), []);
  } finally { t.done(); }
});

test('the ways stop pointing at what goes, a list `var` on one line or one pointer per line; said only when it changed', async () => {
  const t = sandbox();
  try {
    const ap = 'avatar-auto-pipeline', doll = `${ap}/assets/docka/standarddocka_y`, other = `${ap}/assets/docka/standarddocka_z`;
    for (const d of [doll, other]) { t.put(`${d}.glb`, 'a doll'); t.put(`${d}.blend`, 'its source'); }
    const ways = '{\n "prov": [\n  {\n   "id": "y",\n   "var": [\n    "assets/docka/standarddocka_y.glb",\n    "assets/docka/standarddocka_w.glb"\n   ],\n   "sa": "standarddocka_z i ord"\n  },\n  {\n   "id": "y2",\n   "var": [\n    "assets/docka/standarddocka_y.glb"\n   ],\n   "sa": "x"\n  }\n ]\n}\n';
    t.put(`${ap}/vagar.json`, ways);
    assert.deepEqual((await fraga(t.root, doll)).rattas, ['Avatarernas vägar slutar peka på den.']);
    const gone = await radera(t.root, doll, {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.rattat], [null, ['Avatarernas vägar pekar inte längre på den.']]);
    const after = readFileSync(path.join(t.root, `${ap}/vagar.json`), 'utf8');
    assert.equal(after, ways.replace('    "assets/docka/standarddocka_y.glb",\n', '').replace('"var": [\n    "assets/docka/standarddocka_y.glb"\n   ]', '"var": []'), 'each line kept as it stood');
    // A doll the ways only name in their words: nothing is said to be fixed, and the file stays as it was.
    const named = await radera(t.root, other, {andra: true, vem: VEM});
    assert.deepEqual([named.vagrat, named.rattat], [null, []]);
    assert.equal(readFileSync(path.join(t.root, `${ap}/vagar.json`), 'utf8'), after);
    // The rewrite itself: one line stays one line, line ends stay, and a ] or a quote inside a pointer does not end the list.
    const a = (x: unknown) => x === 'a';
    assert.equal(utanPekare('{"var": ["a", "x]y", "z\\"]"], "sa": "a"}', a), '{"var": ["x]y", "z\\"]"], "sa": "a"}');
    assert.equal(utanPekare('{\r\n "var": [\r\n  "a",\r\n  "b"\r\n ]\r\n}\r\n', a), '{\r\n "var": [\r\n  "b"\r\n ]\r\n}\r\n');
  } finally { t.done(); }
});

test('an order whose film has come is not under way; his word counts one way; a date and a note are no pointer', async () => {
  const t = sandbox();
  try {
    const bj = 'blackjack-dealer';
    t.put(`${bj}/data/orders/levererad.json`, JSON.stringify({id: 'levererad', status: 'GODKÄND'}));
    t.put(`${bj}/data/orders/utkast.json`, JSON.stringify({id: 'utkast', status: 'UTKAST'}));
    assert.equal(bestallningPagar(t.root, 'levererad', () => true), false, 'approved, no receipt here, but its film came');
    assert.equal(bestallningPagar(t.root, 'levererad', () => false), true, 'approved and nothing came: not placed yet');
    assert.equal(bestallningPagar(t.root, 'utkast', () => true), true, 'a draft is under way');
    // Originals in the slask bearing a proof's name wait only while he has not said his word on that proof.
    t.put(`${bj}/assets/proofs/domt/a.png`, 'a still'); t.put('slask/blackjack-dealer/granska/domt/a.mp4', 'an original');
    t.put('slask/blackjack-dealer/granska/utan/b.mp4', 'another'); t.put(`${bj}/assets/proofs/utan/b.png`, 'a still');
    t.put('slask/standarddocka/granska/inget-prov/c.mp4', 'no proof shows it');
    t.put(`${bj}/data/decisions.json`, JSON.stringify({decisions: [{id: 'k', proof: 'domt', answer: {choice: 'bra'}}]}));
    const k = await karta(t.root), unit = (id: string) => k.platser.flatMap(p => p.enheter).find(e => e.id === id);
    assert.equal(unit('slask/blackjack-dealer/granska/domt')?.dom, 'domt', 'an answered card is his word');
    assert.equal(unit(`${bj}/assets/proofs/domt`)?.dom, 'domt');
    assert.equal(unit('slask/blackjack-dealer/granska/utan')?.dom, 'utan');
    assert.equal(unit('slask/standarddocka/granska/inget-prov')?.utanProv, true);
    assert.equal(k.totalt.vantar, 3, 'what waits: the proof utan, its originals and the folder no proof shows');
    assert.deepEqual(namnFor(`${bj}/.runtime/papperskorg/2026-11-26`), [], 'a date names nothing');
    t.put(`${bj}/data/manifest.json`, JSON.stringify({files: [{source: 'runs/a/scene-assets/x.png', path: 'assets/finns-inte.png'}]}));
    assert.deepEqual(saknas(t.root).map(s => s.sokvag), [`${bj}/assets/finns-inte.png`], 'a path inside a longer one is no pointer');
  } finally { t.done(); }
});

test('a removal takes the unit out of the last map without counting it again', async () => {
  const t = sandbox();
  try {
    t.put('standarddocka/klipp/a.mp4', 'a recording'); t.put('standarddocka/klipp/b.mp4', 'another one');
    const k = await karta(t.root), fore = k.totalt.bytes, plats = k.platser.find(p => p.id === 'inspelningar')!;
    utan(k, 'standarddocka/klipp/a.mp4');
    assert.deepEqual([k.totalt.bytes, plats.enheter.map(e => e.id)], [fore - 'a recording'.length, ['standarddocka/klipp/b.mp4']]);
  } finally { t.done(); }
});
