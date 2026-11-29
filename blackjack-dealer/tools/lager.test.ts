// Skyddar: publiceringsskyddet och hans data – kartan över allt som lagras (../../lager.ts) har varje mapp som .gitignore
// håller tillbaka som media eller producerat, så att en ny mapp inte kan komma till utan att synas; och raderingen på hans
// klick (tools/lager-remove.ts), det enda sättet att radera, håller sina spärrar: det som inte går att göra om gratis, det
// koden laddar eller ett register nämner, det betalda och det som väntar på hans dom kräver hans andra klick; det ett kort
// i Beslut nämner, en beställning som pågår och en enhet med en länk i vägras; hans anteckningar, hans val, liggarna över
// betalda anrop, indata till ett bygge och livebordets film erbjuds aldrig; ingen sökväg går utanför kartan, och live-bj:s
// film lämnas aldrig ut. Raderat är borta från disken. Det Git har erbjuds aldrig, inte heller som en del av en enhet; ur en
// beställning går bara filmerna och bilderna, kvittona står kvar; kvittot säger vem som raderade; hans ord räknas på ett
// sätt (hisWord). En vägrad radering ändrar inget, inte heller registren; en fil som hålls stoppar raderingen innan något
// register rörs, och filerna som redan flyttats åt sidan kommer tillbaka; ett register som inte går att skriva flyttar
// tillbaka filerna; en radering som stoppades mitt i rättas av nästa svep, som aldrig skriver över det någon annan skrev
// efter stoppet; vägarnas pekare tas bort i båda formerna av en lista, och sägs bara då.
// Behöver ingen media: "filmerna" är några byte text i en tillfällig mapp.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import fs, {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {CASINO, PLATSER, UTANFOR, karta, namnFor, osakerSokvag, platsFor, saknas, visasInte} from '../../lager.ts';
import {bestallningPagar, fraga, namner, radera, utanPekare} from './lager-remove.ts';
import {utan} from './lager-routes.ts';
import {HOLD, MARK_TEXT, setAside, sweep, waiting} from './set-aside.ts';
import {textStep} from './write-lock.ts';

const VEM = 'en agent på kommandoraden (lager.test)';
const BJ = 'blackjack-dealer', AP = 'avatar-auto-pipeline';
const sandbox = () => {
  const root = mkdtempSync(path.join(tmpdir(), 'lager-')), old = Date.now() - 10 * 86_400_000;
  const put = (rel: string, text: string) => { const abs = path.join(root, rel); mkdirSync(path.dirname(abs), {recursive: true}); writeFileSync(abs, text); utimesSync(abs, old / 1000, old / 1000); return rel; };
  for (const d of ['src', 'data']) mkdirSync(path.join(root, BJ, d), {recursive: true});
  return {root, put, there: (rel: string) => existsSync(path.join(root, rel)), text: (rel: string) => readFileSync(path.join(root, rel), 'utf8'), done: () => rmSync(root, {recursive: true, force: true})};
};
const ord = (f: {orsaker: {text: string}[]}) => f.orsaker.map(o => o.text).join(' ');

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
  assert.equal(platsFor('blackjack-dealer/.runtime/runway-api/liggare.jsonl')?.plats.radera, 'aldrig', 'the ledgers lie in a place that is never offered');
  for (const p of ['live-bj/video/film.mp4', 'live-bj/rutor/r-0001.png', 'live-bj/matt/x.png', 'blackjack-dealer/private/referenser/jakob.jpg', 'avatar-auto-pipeline/input/anna/1-portratt.jpg', 'blackjack-dealer/.env.png'])
    assert.ok(visasInte(p), `${p} is never shown`);
  for (const p of ['avatar-auto-pipeline/assets/docka/standarddocka_man.glb', 'dockan/inspelningar/a.mp4', 'blackjack-dealer/assets/proofs/x/a.png', 'blackjack-dealer/assets/scene/rooms/hall.jpg'])
    assert.equal(visasInte(p), null, `${p} is shown as a miniature`);
});

test('his click: the guarded asks for a second click, a card in Beslut refuses, his data is never offered; what goes is gone from the disk', async () => {
  const t = sandbox(), {root, put, there} = t;
  try {
    // The scene's code loads a room; another room only lies there (paid, and nothing names it).
    put(`${BJ}/src/scene3d-room.ts`, "export const ROOM = 'assets/scene/rooms/hall.jpg';\n");
    const room = put(`${BJ}/assets/scene/rooms/hall.jpg`, 'a room'), loose = put(`${BJ}/assets/scene/rooms/gammal.jpg`, 'an old room');
    // One of the doll's films for the orders, with a guidance picture that was paid for, and its row in the register.
    const styr = [put(`${BJ}/assets/references/docka/giv-x/film.mp4`, 'the doll'), put(`${BJ}/assets/references/docka/giv-x/styrbild-anna.png`, 'a paid picture')];
    put(`${BJ}/data/rendered-references.json`, JSON.stringify({schemaVersion: 1, films: [{id: 'giv-x', path: 'assets/references/docka/giv-x/film.mp4'}, {id: 'annan', path: 'assets/references/docka/annan/film.mp4'}]}, null, 2) + '\n');
    // Two proofs: one a card in Beslut asks about, one he judged Inte bra with its originals waiting in the slask; and one he has said nothing about.
    put(`${BJ}/assets/proofs/med-kort/a.png`, 'a still'); put(`${BJ}/assets/proofs/med-kort/proof.json`, '{"title":"Med kort"}');
    put(`${BJ}/assets/proofs/gammalt-prov/b.mp4`, 'a paid film'); put(`${BJ}/assets/proofs/gammalt-prov/proof.json`, '{"title":"Gammalt"}');
    put(`${BJ}/assets/proofs/nytt-prov/c.png`, 'a still'); put(`${BJ}/assets/proofs/nytt-prov/proof.json`, '{"title":"Nytt"}');
    put(`${BJ}/assets/proofs/inte-bra/d.png`, 'a still'); put(`${BJ}/assets/proofs/bra-prov/e.png`, 'a still');
    const waiting = put('slask/blackjack-dealer/granska/gammalt-prov/c.mp4', 'waiting in the slask');
    put(`${BJ}/data/decisions.json`, JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', proof: 'med-kort', question: 'Bra?'}]}));
    const notes = put(`${BJ}/data/proof-notes.json`, JSON.stringify({schemaVersion: 1, notes: [{id: 1, proof: 'gammalt-prov', file: 'b.mp4', choice: 'inte-bra', text: 'Nej'}, {id: 2, proof: 'inte-bra', file: 'd.png', choice: 'inte-bra', text: 'Nej'}, {id: 3, proof: 'bra-prov', file: 'e.png', choice: 'bra', text: 'Ja'}]}));
    const notesText = t.text(notes);
    // A doll the ways point at, a check picture, live-bj's film, his card plan and his saved look.
    const doll = [put('avatar-auto-pipeline/assets/docka/standarddocka_x.glb', 'a doll'), put('avatar-auto-pipeline/assets/docka/standarddocka_x.blend', 'its source')];
    put('avatar-auto-pipeline/vagar.json', '{\n "prov": [\n  {\n   "id": "x",\n   "var": ["../blackjack-dealer/assets/proofs/gammalt-prov/", "assets/docka/standarddocka_x.glb"],\n   "sa": "standarddocka_x i ord"\n  }\n ]\n}\n');
    const check = put('avatar-auto-pipeline/qc/bord_topp.png', 'a check picture');
    const film = put('live-bj/video/livebordet.mp4', 'a real dealer');
    const plan = put(`${BJ}/placements/default.json`, '{"his": "plan"}'), look = put(`${BJ}/data/scene-presets/casino.json`, '{}'), ledger = put(`${BJ}/.runtime/runway-api/liggare.jsonl`, '{}');
    const lock = put('slask/blackjack-dealer/gpu-och-headless.lock', 'en körning');

    // Never offered: his card plan, his saved look, the ledgers, live-bj's film, a run's lock; no path out of the map.
    for (const id of [plan, look, film, lock, ledger, `${BJ}/.runtime/runway-api`, 'avatar-auto-pipeline/qc/../../blackjack-dealer/data', `${BJ}/data/proof-notes.json`, `${BJ}/data/decisions.json`]) {
      const r = await radera(root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is refused`);
    }
    for (const id of [film, ledger]) assert.equal(fraga(root, id).niva, 'aldrig', id);
    for (const p of [plan, look, film, ledger, lock]) assert.ok(there(p), `${p} stays`);

    // What the scene's code loads asks for his second click, and goes with it; the question says what reads it.
    const loaded = fraga(root, room);
    assert.equal(loaded.niva, 'skyddad'); assert.match(ord(loaded), /3D-scenen laddar den: den saknas där/);
    assert.match((await radera(root, room, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(room));
    assert.equal((await radera(root, room, {andra: true, vem: VEM})).vagrat, null); assert.ok(!there(room));
    // Paid media that nothing names asks for it too: it cannot be made again.
    const paid = fraga(root, loose);
    assert.equal(paid.niva, 'skyddad'); assert.match(ord(paid), /Går inte att göra om gratis/);
    assert.match((await radera(root, loose, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(loose));

    // The doll's film with a paid guidance picture: two clicks, and its row leaves the register in the same step.
    const film2 = fraga(root, `${BJ}/assets/references/docka/giv-x`);
    assert.equal(film2.niva, 'skyddad'); assert.match(ord(film2), /Styrbilden är betald/); assert.deepEqual(film2.rattas, ['Raden om den i dockans filmer för beställningarna tas bort.']);
    assert.match((await radera(root, `${BJ}/assets/references/docka/giv-x`, {vem: VEM})).vagrat ?? '', /andra klick/);
    assert.equal((await radera(root, `${BJ}/assets/references/docka/giv-x`, {andra: true, vem: VEM})).vagrat, null);
    for (const f of styr) assert.ok(!there(f));
    assert.deepEqual(JSON.parse(t.text(`${BJ}/data/rendered-references.json`)).films.map((f: {id: string}) => f.id), ['annan'], 'only its own row went');

    // A card in Beslut refuses even after two clicks.
    const card = await radera(root, `${BJ}/assets/proofs/med-kort`, {andra: true, vem: VEM});
    assert.match(card.vagrat ?? '', /Beslut/); assert.ok(there(`${BJ}/assets/proofs/med-kort/a.png`));

    // A proof that waits for his verdict, and one where he said Bra: two clicks. One he judged Inte bra: one.
    const waits = fraga(root, `${BJ}/assets/proofs/nytt-prov`);
    assert.equal(waits.niva, 'skyddad'); assert.match(ord(waits), /Det väntar på din dom/);
    assert.match((await radera(root, `${BJ}/assets/proofs/nytt-prov`, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(`${BJ}/assets/proofs/nytt-prov/c.png`));
    const good = fraga(root, `${BJ}/assets/proofs/bra-prov`);
    assert.equal(good.niva, 'skyddad'); assert.match(ord(good), /Du har sagt Bra om en sak i provet/);
    const bad = fraga(root, `${BJ}/assets/proofs/inte-bra`);
    assert.equal(bad.niva, 'fri'); assert.match(ord(bad), /Du har dömt det Inte bra/);
    // The question about a proof names neither the game, a role, a tree nor a mouth patch.
    for (const f of [waits, good, bad]) assert.doesNotMatch(`${f.platsNamn} ${ord(f)} ${f.vagras ?? ''}`, /spel|roll|träd|munlapp|bank/i);

    // A proof he judged Inte bra whose originals wait in the slask: two clicks; both go; his notes stay; nothing is kept aside.
    const proof = fraga(root, `${BJ}/assets/proofs/gammalt-prov`);
    assert.equal(proof.niva, 'skyddad'); assert.match(ord(proof), /original/);
    const gone = await radera(root, `${BJ}/assets/proofs/gammalt-prov`, {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.raderat], [null, [`${BJ}/assets/proofs/gammalt-prov`, 'slask/blackjack-dealer/granska/gammalt-prov']]);
    assert.ok(!there(`${BJ}/assets/proofs/gammalt-prov`) && !there(waiting));
    assert.equal(t.text(notes), notesText, 'his notes are never touched');
    assert.deepEqual(readdirSync(path.join(root, BJ, HOLD)), [], 'nothing is kept aside: gone from the disk');

    // A doll: its files go together, and the ways stop pointing at it (the rest of the file stays as it was).
    const dollAsk = fraga(root, 'avatar-auto-pipeline/assets/docka/standarddocka_x');
    assert.ok(dollAsk.rattas.some(x => /vägar/.test(x)));
    assert.equal((await radera(root, 'avatar-auto-pipeline/assets/docka/standarddocka_x', {andra: true, vem: VEM})).vagrat, null);
    for (const d of doll) assert.ok(!there(d));
    const ways = t.text('avatar-auto-pipeline/vagar.json');
    assert.match(ways, /"var": \[\],/); assert.match(ways, /"sa": "standarddocka_x i ord"/);

    // What can be made again for free goes with one click.
    const free = fraga(root, check);
    assert.equal(free.niva, 'fri');
    assert.equal((await radera(root, check, {vem: VEM})).vagrat, null); assert.ok(!there(check));
    const receipts = readdirSync(path.join(root, BJ, '.runtime/cleanup'));
    assert.equal(receipts.length, 5, 'one receipt for each thing that went');
    for (const r of receipts) assert.match(t.text(`${BJ}/.runtime/cleanup/${r}`), /En agent på kommandoraden \(lager\.test\) raderade/, `${r} says who it was`);
    assert.ok(receipts.some(r => JSON.parse(t.text(`${BJ}/.runtime/cleanup/${r}`)).filer.some((f: {fil: string; bytes: number}) => f.fil === waiting && f.bytes === 'waiting in the slask'.length)), 'and names each file that went, with its size');
  } finally { t.done(); }
});

test('the scene: each file is a thing of its own, named by what points at it; a folder the map does not know is never offered', async () => {
  const t = sandbox();
  try {
    t.put(`${BJ}/data/scene-rooms.json`, JSON.stringify({rooms: [{id: 'monaco', file: 'assets/scene/rooms/monaco.jpg'}]}));
    t.put(`${BJ}/data/scene-materials.json`, JSON.stringify({maps: [{file: 'wood_table-diffuse.webp'}]}));
    const files = ['rooms/monaco.jpg', 'rooms/okand.jpg', 'thumbs/room-monaco.jpg', 'thumbs/room-okand.jpg', 'materials/wood_table-diffuse.webp', 'panorama-la.jpg'].map(f => t.put(`${BJ}/assets/scene/${f}`, 'a picture'));
    const scene = karta(t.root).platser.find(p => p.id === 'scenen')!;
    assert.deepEqual(scene.enheter.map(e => e.id).sort(), [...files].sort(), 'one unit per file, also one level down');
    const unit = (f: string) => scene.enheter.find(e => e.id === `${BJ}/assets/scene/${f}`)!;
    assert.deepEqual([unit('rooms/monaco.jpg').namn, unit('thumbs/room-monaco.jpg').namn, unit('materials/wood_table-diffuse.webp').namn, unit('panorama-la.jpg').namn], ['Rum: Monaco', 'Miniatyr: Room monaco', 'Material: Wood table diffuse', 'Panorama la']);
    assert.deepEqual(unit('rooms/monaco.jpg').anvands.map(a => a.text), ['Scenens rumsregister nämner den'], 'a short name is a pointer when the whole path stands there');
    assert.deepEqual(unit('thumbs/room-monaco.jpg').anvands.map(a => a.text), ['Scenens rumsregister nämner den'], 'the miniature of a room in the register');
    assert.deepEqual(unit('materials/wood_table-diffuse.webp').anvands.map(a => a.text), ['Scenens materialregister nämner den']);
    for (const f of ['rooms/okand.jpg', 'thumbs/room-okand.jpg', 'panorama-la.jpg']) assert.deepEqual(unit(f).anvands, [], `${f}: nothing points at it`);
    assert.equal(karta(t.root).totalt.utanPekare, 3);
    // A folder of the scene is no thing: its files are deleted one at a time.
    assert.equal(fraga(t.root, `${BJ}/assets/scene/rooms`).niva, 'vagras');
    assert.equal(fraga(t.root, `${BJ}/assets/scene`).niva, 'vagras');
    // The last file of a folder one level down takes the emptied folder with it; the scene's own folder always stays.
    for (const f of ['materials/wood_table-diffuse.webp', 'panorama-la.jpg']) assert.equal((await radera(t.root, `${BJ}/assets/scene/${f}`, {andra: true, vem: VEM})).vagrat, null, f);
    assert.ok(!t.there(`${BJ}/assets/scene/materials`) && t.there(`${BJ}/assets/scene/rooms/monaco.jpg`) && t.there(`${BJ}/assets/scene`));
    // A folder the map does not know is shown, and nothing in it is ever offered: no register is known to be put right.
    const film = t.put(`${BJ}/assets/motions/film-1/source.mp4`, 'a film of the older bank'), other = t.put(`${AP}/assets/nytt/x.glb`, 'a model');
    assert.deepEqual(karta(t.root).platser.filter(p => p.okand).map(p => [p.mapp, p.radera, p.files]).sort(), [[`${AP}/assets/nytt`, 'aldrig', 1], [`${BJ}/assets/motions`, 'aldrig', 1]]);
    for (const id of [film, `${BJ}/assets/motions/film-1`, `${BJ}/assets/motions`, other]) {
      assert.equal(fraga(t.root, id).niva, 'aldrig', id);
      assert.match((await radera(t.root, id, {andra: true, vem: VEM})).vagrat ?? '', /Kartan känner inte mappen/);
    }
    assert.ok(t.there(film) && t.there(other));
  } finally { t.done(); }
});

test('what Git has is never offered, also inside a unit; a build\'s input is never offered as free to make again', async () => {
  const t = sandbox();
  try {
    const lic = t.put(`${AP}/assets/bord/LICENSER.md`, 'licenserna'), table = t.put(`${AP}/assets/bord/standardbord.glb`, 'a table');
    const cards = [t.put(`${AP}/assets/bord/kort/kallor.json`, '{}'), t.put(`${AP}/assets/bord/kort/ess.png`, 'a card')];
    const log = t.put(`${AP}/assets/meshy/meshy-logg.json`, '{}'), chair = t.put(`${AP}/assets/meshy/stol.glb`, 'a chair');
    const note = t.put(`${AP}/output/anna/02-steg/noter.json`, '{}'), pic = t.put(`${AP}/output/anna/02-steg/bild.png`, 'a step');
    // A proof with a text Git has, and one whose originals in the slask hold a file Git has.
    const readme = t.put(`${BJ}/assets/proofs/med-text/LASMIG.md`, 'om provet'), still = t.put(`${BJ}/assets/proofs/med-text/a.png`, 'a still');
    const kept = t.put('slask/dockan/granska/med-text/noter.md', 'noter'), original = t.put('slask/dockan/granska/med-text/a.mp4', 'an original');
    t.put(`${BJ}/data/proof-notes.json`, JSON.stringify({notes: [{id: 1, proof: 'med-text', file: 'a.png', choice: 'inte-bra'}]}));
    const git = (...a: string[]) => execFileSync('git', a, {cwd: t.root, stdio: 'ignore'});
    git('init', '-q'); git('add', '-f', lic, cards[0], log, note, readme, kept);
    const k = karta(t.root);
    const ids = k.platser.flatMap(p => p.enheter.map(e => e.id));
    for (const g of [lic, log, cards[0]]) assert.ok(!ids.includes(g), `${g} (Git has it) is no unit`);
    assert.ok(ids.includes(table) && ids.includes(chair), 'the media beside it is');
    const step = k.platser.flatMap(p => p.enheter).find(e => e.id === `${AP}/output/anna/02-steg`);
    assert.equal(step?.git, 1, 'a unit says what in it Git has');
    for (const id of [lic, log, `${AP}/assets/bord/kort`, cards[1], readme]) {
      const r = await radera(t.root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is never removed`);
    }
    assert.equal(fraga(t.root, `${AP}/assets/bord/kort`).niva, 'aldrig', 'the cards a build reads are its input');
    assert.equal((await radera(t.root, `${AP}/output/anna/02-steg`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!t.there(pic) && t.there(note), 'the step goes, what Git has in it stays');
    // The proof goes with its originals, and what Git has stays in both, said in the question.
    assert.match(ord(fraga(t.root, `${BJ}/assets/proofs/med-text`)), /En fil i den har Git: de står kvar/);
    assert.equal((await radera(t.root, `${BJ}/assets/proofs/med-text`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!t.there(still) && !t.there(original) && t.there(readme) && t.there(kept), 'the proof and its originals go, what Git has in them stays');
    for (const g of [lic, log, ...cards, table]) assert.ok(t.there(g), `${g} stays`);
  } finally { t.done(); }
});

test('an order: only its films and pictures go and the receipts of the paid calls stay; one under way, and what a draft names, is refused', async () => {
  const t = sandbox();
  try {
    const order = `${BJ}/assets/orders/klar-01`;
    const receipts = [t.put(`${order}/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'INFÖRD'}]})), t.put(`${order}/take-1/task.json`, '{"credits": 40}')];
    const media = [t.put(`${order}/take-1/source.mp4`, 'a paid film'), t.put(`${order}/reference.png`, 'a picture')];
    t.put(`${BJ}/data/orders/klar-01.json`, JSON.stringify({id: 'klar-01', status: 'GODKÄND'}));
    t.put(`${BJ}/data/orders/pagar-01.json`, JSON.stringify({id: 'pagar-01', status: 'GODKÄND'}));
    t.put(`${BJ}/assets/orders/pagar-01/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'LAGD'}]})); t.put(`${BJ}/assets/orders/pagar-01/reference.png`, 'a picture');
    const room = t.put(`${BJ}/assets/scene/rooms/hall.jpg`, 'a room');
    t.put(`${BJ}/data/orders/utkast-01.json`, JSON.stringify({id: 'utkast-01', status: 'UTKAST', pictures: [{path: 'assets/scene/rooms/hall.jpg'}]}));
    const ask = fraga(t.root, order);
    assert.equal(ask.niva, 'skyddad'); assert.match(ord(ask), /Betald, går inte att göra om\. Kvittona står kvar\./);
    const gone = await radera(t.root, order, {andra: true, vem: VEM});
    assert.equal(gone.vagrat, null); assert.equal(gone.bytes, 'a paid film'.length + 'a picture'.length);
    for (const f of media) assert.ok(!t.there(f), `${f} is gone`);
    for (const f of receipts) assert.ok(t.there(f), `${f} stays`);
    assert.match(fraga(t.root, order).vagras ?? '', /kvittona över de betalda anropen står kvar/, 'what is left of it is never offered');
    assert.match((await radera(t.root, `${BJ}/assets/orders/pagar-01`, {andra: true, vem: VEM})).vagrat ?? '', /Beställningen pågår/);
    assert.match((await radera(t.root, room, {andra: true, vem: VEM})).vagrat ?? '', /En beställning som pågår använder det/);
    assert.ok(t.there(room) && t.there(`${BJ}/assets/orders/pagar-01/reference.png`));
    // An order whose film has come is not under way; a draft is.
    assert.equal(bestallningPagar(t.root, 'klar-01', () => true), false, 'approved, and its film came');
    assert.equal(bestallningPagar(t.root, 'utkast-01', () => true), true, 'a draft is under way');
    t.put(`${BJ}/data/orders/ny-01.json`, JSON.stringify({id: 'ny-01', status: 'GODKÄND'}));
    assert.equal(bestallningPagar(t.root, 'ny-01', () => false), true, 'approved and nothing came: not placed yet');
    assert.equal(bestallningPagar(t.root, 'ny-01', () => true), false);
  } finally { t.done(); }
});

/**
 * Two of the doll's films for the orders, each a film with its record beside it, a row in the register of the doll's films
 * and a pointer in the ways: a deletion of one rewrites both registers in one step (the films' register first).
 */
function films() {
  const t = sandbox(), ids = ['giv-a', 'giv-b'], REFS = `${BJ}/data/rendered-references.json`, WAYS = `${AP}/vagar.json`;
  t.put(REFS, JSON.stringify({schemaVersion: 1, films: ids.map(id => ({id, edge: 'READY>P4.C1', path: `assets/references/docka/${id}/film.mp4`}))}, null, 2) + '\n');
  t.put(WAYS, `{\n "prov": [\n  {\n   "id": "dockans-filmer",\n   "var": [\n${ids.map(id => `    "../blackjack-dealer/assets/references/docka/${id}/"`).join(',\n')}\n   ]\n  }\n ]\n}\n`);
  const files = ids.flatMap(id => [t.put(`${BJ}/assets/references/docka/${id}/film.json`, '{"modell": "en film"}'), t.put(`${BJ}/assets/references/docka/${id}/film.mp4`, 'a film')]);
  const list = (rel: string) => existsSync(path.join(t.root, BJ, rel)) ? readdirSync(path.join(t.root, BJ, rel)) : [];
  return {t, files, REFS, WAYS, film: (id: string) => `${BJ}/assets/references/docka/${id}`,
    state: () => [REFS, WAYS].map(f => t.text(f)),
    rows: () => (JSON.parse(t.text(REFS)).films as {id: string}[]).map(f => f.id),
    receipts: () => list('.runtime/cleanup'), receipt: () => JSON.parse(t.text(`${BJ}/.runtime/cleanup/${list('.runtime/cleanup')[0]}`)) as {raderat: string[]; filer: {fil: string}[]; error?: string},
    /** The holding folders, and everything else in their place (a folder's lock beside it): empty when nothing is aside. */
    aside: () => list('.runtime/raderas').filter(n => !n.includes('.agare.sqlite')), leftAside: () => list('.runtime/raderas')};
}
/** A register's text on its way into place: the temporary file renamed over the file named. */
const TMP = (to: string, file: string) => to.endsWith(file);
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

test('a refused deletion changes nothing: the files, the row about the doll\'s film and the ways stay byte for byte', async () => {
  const b = films();
  try {
    // A card in Beslut names one film by its path (answered or not); the other has a link in its folder.
    b.t.put(`${BJ}/data/decisions.json`, JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', question: 'Ska assets/references/docka/giv-a/film.mp4 gälla?', answer: {choice: 'ja'}}]}));
    mkdirSync(path.join(b.t.root, 'annat')); writeFileSync(path.join(b.t.root, 'annat/kvar.txt'), 'reached through a link');
    symlinkSync(path.join(b.t.root, 'annat'), path.join(b.t.root, b.film('giv-b'), 'lank'), 'junction');
    const before = b.state();
    for (const [unit, why] of [['giv-a', /Beslut/], ['giv-b', /länk/]] as const) {
      assert.equal(fraga(b.t.root, b.film(unit)).niva, 'vagras', `${unit}: the question already says no`);
      const r = await radera(b.t.root, b.film(unit), {andra: true, vem: VEM});
      assert.match(r.vagrat ?? '', why, unit);
      assert.deepEqual([r.raderat, r.rattat], [[], []], `${unit}: nothing deleted, nothing said to be fixed`);
    }
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} stays`);
    assert.ok(b.t.there('annat/kvar.txt'), 'and nothing was reached through the link');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing set aside');
    // A place that is itself reached through a link: nothing under it is deleted, whatever his word on it is.
    b.t.put('ute/proofs/x-prov/a.png', 'a still outside'); b.t.put(`${BJ}/data/proof-notes.json`, JSON.stringify({notes: [{id: 1, proof: 'x-prov', file: 'a.png', choice: 'inte-bra'}]}));
    symlinkSync(path.join(b.t.root, 'ute/proofs'), path.join(b.t.root, BJ, 'assets/proofs'), 'junction');
    assert.equal(fraga(b.t.root, `${BJ}/assets/proofs/x-prov`).niva, 'vagras');
    assert.match((await radera(b.t.root, `${BJ}/assets/proofs/x-prov`, {andra: true, vem: VEM})).vagrat ?? '', /länk/);
    assert.ok(b.t.there('ute/proofs/x-prov/a.png'), 'what lies outside stays');
    // A card that names a thing as a key counts as well.
    b.t.put(`${BJ}/data/decisions.json`, JSON.stringify({decisions: [{id: 'k', answer: {val: {'giv-a': 'ja'}}}]}));
    assert.match(fraga(b.t.root, b.film('giv-a')).vagras ?? '', /Beslut/);
    // A card that names a thing by its name alone refuses too, in any place of the map; a plain short word does not.
    assert.ok(namner(['Ska giv-a gälla?'], [b.film('giv-a')]) && namner(['Se ../blackjack-dealer/assets/references/docka/giv-a/film.mp4.'], [b.film('giv-a')]));
    assert.ok(!namner(['Ska giv-a-2 gälla, eller film?'], [b.film('giv-a'), `${b.film('giv-a')}/film`]), 'not inside a longer name, and not a plain word');
  } finally { b.t.done(); }
});

test('a held film is left whole: the file moved beside it comes back, every register byte for byte, no receipt, nothing set aside', async () => {
  const b = films();
  try {
    const before = b.state();
    // A film another program holds (ffmpeg, a player): its record has gone aside before it, and comes back.
    await heldWhile(from => from.endsWith(`${b.film('giv-a')}/film.mp4`), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside');
    for (const f of b.files) assert.equal(b.t.text(f), f.endsWith('.mp4') ? 'a film' : '{"modell": "en film"}', `${f} is whole in its place`);
  } finally { b.t.done(); }
});

test('a register step that fails moves the files back, and leaves no register half written', async () => {
  const b = films();
  try {
    const before = b.state();
    // The ways cannot take their new text (the file is held): the step has written the films' register first, and puts it back.
    await heldWhile((from, to) => from.endsWith('.tmp') && TMP(to, b.WAYS), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte: the row is back');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back in its place`);
    // And without the hold the same deletion goes through: the row, the pointer and the files in one go.
    const gone = await radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.rattat], [null, ['Raden om den i dockans filmer för beställningarna är borttagen.', 'Avatarernas vägar pekar inte längre på den.']]);
    assert.ok(!b.t.there(`${b.film('giv-a')}/film.mp4`) && b.t.there(`${b.film('giv-b')}/film.mp4`));
    assert.deepEqual(b.rows(), ['giv-b']); assert.doesNotMatch(b.t.text(b.WAYS), /giv-a/); assert.match(b.t.text(b.WAYS), /giv-b/);
    assert.deepEqual([b.receipts().length, b.leftAside()], [1, []], 'one receipt, nothing left aside');
  } finally { b.t.done(); }
});

test('a holding folder that cannot be deleted: the receipt says where the files lie, and the next deletion takes them', async () => {
  const b = films();
  try {
    const rm = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    let r;
    try { r = await radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    assert.deepEqual([r.vagrat, r.kvarAtSidan], [null, true]);
    assert.deepEqual(b.rows(), ['giv-b'], 'out of the register');
    const receipt = b.receipt(), [held] = b.aside();
    assert.ok(/nästa radering tar bort dem/.test(receipt.error ?? '') && receipt.error!.includes(`${BJ}/.runtime/raderas/${held}`), 'the receipt says where the files lie');
    assert.deepEqual(receipt.filer.map(f => f.fil), b.files.filter(f => f.includes('giv-a')), 'and which files they are');
    assert.equal(b.aside().length, 1);
    await radera(b.t.root, b.film('giv-b'), {andra: true, vem: VEM});
    assert.deepEqual(b.leftAside(), [], 'the next deletion took the leftover');
  } finally { b.t.done(); }
});

/** Where a deletion of giv-a in a process of its own is killed: the second file into the folder aside, or the step's second text (the ways), after the films' register is written without the row. */
const STOPS = {aside: (from: string) => from.endsWith('/giv-a/film.mp4'), step: (from: string, to: string) => from.endsWith('.tmp') && to.endsWith('avatar-auto-pipeline/vagar.json')};
/** Deletes giv-a in a node process of its own, killed at the first rename `at` picks. */
function killedAt(b: ReturnType<typeof films>, at: (from: string, to: string) => boolean) {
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
/** Somebody else writes the register of the doll's films (a row of its own), as tools/doll-reference-put.ts does. */
const otherWrites = (b: ReturnType<typeof films>, id = 'annan-film') => { const reg = JSON.parse(b.t.text(b.REFS)); reg.films.push({id, edge: 'READY>P1.C1', path: `assets/references/docka/${id}/film.mp4`}); writeFileSync(path.join(b.t.root, b.REFS), JSON.stringify(reg, null, 2) + '\n'); };

test('a deletion whose process is killed, while the files go aside or between two writes of the register step, is put right by the next sweep', async () => {
  for (const [stop, at] of Object.entries(STOPS)) {
    const b = films();
    try {
      const before = b.state();
      killedAt(b, at);
      assert.equal(b.aside().length, 1, `${stop}: the killed process left its folder aside: ${b.leftAside().join(', ')}`);
      if (stop === 'step') assert.deepEqual([b.rows(), b.state()[1]], [['giv-b'], before[1]], 'and the step had written the first register, not the second');
      assert.deepEqual(await sweep(path.join(b.t.root, BJ)), [], `${stop}: nothing waits`);
      assert.deepEqual(b.state(), before, `${stop}: every register as it was, byte for byte`);
      for (const f of b.files) assert.ok(b.t.there(f), `${stop}: ${f} is back in its place`);
      assert.deepEqual([b.receipts(), b.leftAside()], [[], []], `${stop}: no receipt, nothing left aside`);
    } finally { b.t.done(); }
  }
});

test('a register somebody wrote after the stop: the sweep puts nothing back, moves nothing back, and says so', async () => {
  const b = films();
  try {
    const base = path.join(b.t.root, BJ, HOLD);
    killedAt(b, STOPS.step); // the films' register is written without the row, the ways still point
    // Before any sweep another tool adds a film to the register: it gets a third text.
    otherWrites(b);
    const after = b.state(), [held] = b.aside();
    const notes = await sweep(path.join(b.t.root, BJ));
    assert.equal(notes.length, 1, 'one folder waits for a decision');
    assert.ok(notes[0].beslut);
    assert.deepEqual(waiting(path.join(b.t.root, BJ)), notes, 'kept where the studio reads it (GET /api/lager)');
    assert.ok(notes[0].text.includes(held) && notes[0].text.includes('rendered-references.json') && /Inget har lagts tillbaka/.test(notes[0].text), `named plainly: ${notes[0].text}`);
    assert.ok(notes[0].text.includes('assets/references/docka/giv-a'), 'it names the film held in the folder');
    assert.match(notes[0].text, /Skriv inte tillbaka loggens hela texter/, 'and its advice never writes over what came later');
    assert.deepEqual(b.state(), after, 'nothing was put back: what the other wrote stands');
    assert.ok(!b.t.there(`${b.film('giv-a')}/film.mp4`) && b.aside().length === 1 && existsSync(path.join(base, held, 'steg.jsonl')), 'the files and the log stay aside');
    // The next deletion that sweeps says it in its answer, too.
    const r = await radera(b.t.root, b.film('giv-b'), {andra: true, vem: VEM});
    assert.equal(r.vagrat, null);
    assert.ok(r.vantar?.some(v => v.beslut && v.text.includes(held)), 'the deletion that swept names the folder, as one that waits for a decision');
    assert.deepEqual(b.rows(), ['annan-film'], 'and took only its own row');
    // Once the folder is put right by hand, the studio no longer shows it.
    rmSync(path.join(base, held), {recursive: true, force: true});
    assert.deepEqual(waiting(path.join(b.t.root, BJ)), [], 'a solved folder is no longer named');
  } finally { b.t.done(); }
});

test('another process writes the register while the sweep runs: none of its rows is lost, and the film is never back without its row', async () => {
  for (let round = 0; round < 6; round++) {
    const b = films();
    try {
      killedAt(b, STOPS.step);
      // The other writer: a node process of its own that adds rows under the register's lock, as fast as it can.
      const script = path.join(b.t.root, 'skriver.mjs');
      writeFileSync(script, [
        "import {readFileSync, writeFileSync} from 'node:fs';", "import path from 'node:path';",
        'const [lock, root] = process.argv.slice(2);', 'const {withLock} = await import(lock);', "const file = path.join(root, 'data/rendered-references.json');",
        "process.stdout.write('klar\\n');",
        "for (let i = 0; i < 15; i++) await withLock(root, 'data/rendered-references.json', async () => { const reg = JSON.parse(readFileSync(file, 'utf8')); reg.films.push({id: `annan-${i}`}); writeFileSync(file, JSON.stringify(reg, null, 2) + '\\n'); });",
      ].join('\n'));
      const writer = spawn(process.execPath, [script, new URL('./write-lock.ts', import.meta.url).href, path.join(b.t.root, BJ)], {stdio: ['ignore', 'pipe', 'inherit']});
      const exited = new Promise<number | null>(done => writer.on('exit', done));
      await new Promise<void>(ready => writer.stdout.on('data', d => { if (String(d).includes('klar')) ready(); }));
      await new Promise(done => setTimeout(done, round * 15)); // the sweep a little later each round
      const notes = await sweep(path.join(b.t.root, BJ));
      assert.equal(await exited, 0, `round ${round}: the writer wrote every row`);
      const rows = b.rows();
      assert.equal(rows.filter(id => id.startsWith('annan-')).length, 15, `round ${round}: none of the other writer's rows is lost (${rows.join(', ')})`);
      if (b.t.there(`${b.film('giv-a')}/film.mp4`)) assert.ok(rows.includes('giv-a') && !notes.length, `round ${round}: the film is back with its row`);
      else assert.ok(!rows.includes('giv-a') && notes.length === 1 && b.aside().length === 1, `round ${round}: the film waits aside, and the sweep says so`);
    } finally { b.t.done(); }
  }
});

test('a sweep that can put a stopped step back only halfway moves no file back and keeps the log; the next one finishes it', async () => {
  const b = films();
  try {
    const base = path.join(b.t.root, BJ, HOLD), before = b.state();
    killedAt(b, STOPS.step);
    const after = b.state();
    // The films' register cannot take its text back this time (a reader holds it): the replay stops there.
    const notes = await heldWhile((from, to) => from.endsWith('.tmp') && TMP(to, 'data/rendered-references.json'), () => sweep(path.join(b.t.root, BJ)));
    assert.ok(notes.length === 1 && !notes[0].beslut && /delvis/.test(notes[0].text), `said: ${notes[0]?.text}`);
    assert.deepEqual(b.state(), after, 'what the step wrote stands');
    assert.ok(!b.t.there(`${b.film('giv-a')}/film.mp4`) && existsSync(path.join(base, b.aside()[0], 'steg.jsonl')), 'no file moved back, the log kept');
    assert.deepEqual(await sweep(path.join(b.t.root, BJ)), [], 'the next sweep finishes');
    assert.deepEqual(waiting(path.join(b.t.root, BJ)), [], 'and nothing waits any longer where the studio reads it');
    assert.deepEqual(b.state(), before);
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('a step put back whole leaves no log: a file that could not move back afterwards is said in a receipt, and simply moved back by the next sweep', async () => {
  const b = films();
  try {
    const before = b.state();
    // The ways cannot take their text, the films' register is put back whole; the film then cannot leave the folder aside for its place.
    await heldWhile((from, to) => (from.endsWith('.tmp') && TMP(to, b.WAYS)) || (from.includes('.runtime/raderas/') && from.endsWith('/giv-a/film.mp4')),
      () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /kom inte tillbaka/));
    const [held] = b.aside();
    assert.ok(held && !existsSync(path.join(b.t.root, BJ, HOLD, held, 'steg.jsonl')), 'the folder holds the file, and no log');
    assert.deepEqual(b.state(), before, 'every register as it was');
    assert.ok(b.t.there(`${b.film('giv-a')}/film.json`) && !b.t.there(`${b.film('giv-a')}/film.mp4`), 'the other file is back, the held one is not');
    const receipt = b.receipt();
    assert.ok(/Registren är som förut/.test(receipt.error ?? '') && receipt.error!.includes(held) && !receipt.raderat.length, 'the receipt says that nothing was deleted and where the file lies');
    assert.deepEqual(await sweep(path.join(b.t.root, BJ)), [], 'a folder with no step: nothing waits');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('an undo that cannot put a text back: the files stay aside, the receipt says why, and they come back only once the registers are whole', async () => {
  const b = films();
  try {
    const before = b.state();
    // The ways cannot take their text, and the undo cannot put the films' register back: the files stay aside, the receipt
    // says why without saying that the registers are as before, and the next sweep puts the texts back from the step's log.
    let first = 0;
    await heldWhile((from, to) => from.endsWith('.tmp') && (TMP(to, b.WAYS) || (TMP(to, 'data/rendered-references.json') && ++first > 1)), () => assert.rejects(radera(b.t.root, b.film('giv-a'), {andra: true, vem: VEM}), /kunde inte läggas tillbaka/));
    assert.deepEqual(b.rows(), ['giv-b'], 'the first register stands written');
    const receipt = b.receipt();
    assert.match(receipt.error ?? '', /ligger åt sidan/); assert.doesNotMatch(receipt.error ?? '', /är som förut/); assert.deepEqual(receipt.raderat, []);
    assert.ok(!b.t.there(`${b.film('giv-a')}/film.mp4`) && b.aside().length === 1, 'the files wait aside');
    assert.deepEqual(await sweep(path.join(b.t.root, BJ)), []);
    assert.deepEqual(b.state(), before, 'the sweep put every register back from the log');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} is back after the sweep`);
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('after the registers let go nothing is moved back: the proof and its originals in the slask stay gone, and the receipt says what failed', async () => {
  const t = sandbox();
  try {
    t.put(`${BJ}/assets/proofs/prov-x/a.png`, 'a still'); t.put(`${BJ}/assets/proofs/prov-x/proof.json`, '{"title":"Prov X"}');
    const original = t.put('slask/blackjack-dealer/granska/prov-x/b.mp4', 'a paid original');
    // The folder aside, with the proof and its originals in it, cannot be deleted.
    const rm = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    let r;
    try { r = await radera(t.root, `${BJ}/assets/proofs/prov-x`, {andra: true, vem: VEM}); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    assert.equal(r.vagrat, null);
    assert.match(r.fel ?? '', /nästa radering/, 'the answer says what failed');
    assert.ok(!t.there(original) && !t.there(`${BJ}/assets/proofs/prov-x/a.png`), 'nothing came back');
    const kvitton = readdirSync(path.join(t.root, BJ, '.runtime/cleanup'));
    assert.match(t.text(`${BJ}/.runtime/cleanup/${kvitton[0]}`), /nästa radering/, 'and so does the receipt');
    await sweep(path.join(t.root, BJ));
    assert.deepEqual(readdirSync(path.join(t.root, BJ, HOLD)), [], 'the sweep took the leftover');
    assert.ok(!t.there(original), 'and still nothing came back');
  } finally { t.done(); }
});

test('a finished deletion\'s leftover folder is deleted although another folder waits; one whose mark a living step wrote is kept', async () => {
  const b = films();
  try {
    const root = path.join(b.t.root, BJ), base = path.join(root, HOLD);
    // A folder that waits for a decision, and a finished deletion's leftover: marked, its owner gone.
    killedAt(b, STOPS.step);
    otherWrites(b);
    const done = setAside(b.t.root, base, [b.t.put(`${BJ}/assets/scene/rooms/gammal.jpg`, 'a room that went')]);
    writeFileSync(done.mark, MARK_TEXT); done.release();
    assert.equal((await sweep(root)).length, 1, 'the waiting folder is named');
    assert.ok(!existsSync(done.dir), 'the finished deletion\'s leftover is deleted all the same');
    assert.equal(b.aside().length, 1, 'and the waiting folder stays');
    // A living deletion's step has marked another folder: kept.
    const living = setAside(b.t.root, base, [b.t.put(`${BJ}/assets/scene/rooms/a.jpg`, 'a')]), other = setAside(b.t.root, base, [b.t.put(`${BJ}/assets/scene/rooms/b.jpg`, 'b')]);
    textStep(living.log).put(other.mark, MARK_TEXT); other.release();
    await sweep(root);
    assert.ok(existsSync(other.dir), 'its mark belongs to a step that is not done: kept');
    // Once that step's owner is gone, its step is put back (the mark goes), and both folders' files come back.
    living.release();
    await sweep(root);
    assert.ok(b.t.there(`${BJ}/assets/scene/rooms/a.jpg`) && b.t.there(`${BJ}/assets/scene/rooms/b.jpg`));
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
    const doll = `${AP}/assets/docka/standarddocka_y`, other = `${AP}/assets/docka/standarddocka_z`;
    for (const d of [doll, other]) { t.put(`${d}.glb`, 'a doll'); t.put(`${d}.blend`, 'its source'); }
    const ways = '{\n "prov": [\n  {\n   "id": "y",\n   "var": [\n    "assets/docka/standarddocka_y.glb",\n    "assets/docka/standarddocka_w.glb"\n   ],\n   "sa": "standarddocka_z i ord"\n  },\n  {\n   "id": "y2",\n   "var": [\n    "assets/docka/standarddocka_y.glb"\n   ],\n   "sa": "x"\n  }\n ]\n}\n';
    t.put(`${AP}/vagar.json`, ways);
    assert.deepEqual(fraga(t.root, doll).rattas, ['Avatarernas vägar slutar peka på den.']);
    const gone = await radera(t.root, doll, {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.rattat], [null, ['Avatarernas vägar pekar inte längre på den.']]);
    const after = t.text(`${AP}/vagar.json`);
    assert.equal(after, ways.replace('    "assets/docka/standarddocka_y.glb",\n', '').replace('"var": [\n    "assets/docka/standarddocka_y.glb"\n   ]', '"var": []'), 'each line kept as it stood');
    // A doll the ways only name in their words: nothing is said to be fixed, and the file stays as it was.
    const named = await radera(t.root, other, {andra: true, vem: VEM});
    assert.deepEqual([named.vagrat, named.rattat], [null, []]);
    assert.equal(t.text(`${AP}/vagar.json`), after);
    // The rewrite itself: one line stays one line, line ends stay, and a ] or a quote inside a pointer does not end the list.
    const a = (x: unknown) => x === 'a';
    assert.equal(utanPekare('{"var": ["a", "x]y", "z\\"]"], "sa": "a"}', a), '{"var": ["x]y", "z\\"]"], "sa": "a"}');
    assert.equal(utanPekare('{\r\n "var": [\r\n  "a",\r\n  "b"\r\n ]\r\n}\r\n', a), '{\r\n "var": [\r\n  "b"\r\n ]\r\n}\r\n');
  } finally { t.done(); }
});

test('his word counts one way; a date and a note are no pointer', () => {
  const t = sandbox();
  try {
    // Originals in the slask bearing a proof's name wait only while he has not said his word on that proof.
    t.put(`${BJ}/assets/proofs/domt/a.png`, 'a still'); t.put('slask/blackjack-dealer/granska/domt/a.mp4', 'an original');
    t.put('slask/blackjack-dealer/granska/utan/b.mp4', 'another'); t.put(`${BJ}/assets/proofs/utan/b.png`, 'a still'); t.put(`${BJ}/assets/proofs/utan/proof.json`, '{"title": "Provet utan hans ord"}');
    t.put('slask/dockan/granska/inget-prov/c.mp4', 'no proof shows it');
    t.put(`${BJ}/data/decisions.json`, JSON.stringify({decisions: [{id: 'k', proof: 'domt', answer: {choice: 'bra'}}]}));
    const k = karta(t.root), unit = (id: string) => k.platser.flatMap(p => p.enheter).find(e => e.id === id);
    assert.equal(unit('slask/blackjack-dealer/granska/domt')?.dom, 'domt', 'an answered card is his word');
    assert.equal(unit(`${BJ}/assets/proofs/domt`)?.dom, 'domt');
    assert.equal(unit('slask/blackjack-dealer/granska/utan')?.dom, 'utan');
    assert.deepEqual([unit(`${BJ}/assets/proofs/utan`)?.dom, unit(`${BJ}/assets/proofs/utan`)?.namn], ['utan', 'Provet utan hans ord'], 'a proof is named by its description');
    assert.deepEqual(unit(`${BJ}/assets/proofs/utan`)?.anvands.map(a => a.text), ['Granska visar det'], 'and Granska shows every proof');
    assert.equal(unit('slask/dockan/granska/inget-prov')?.utanProv, true);
    assert.equal(k.totalt.vantar, 3, 'what waits: the proof utan, its originals and the folder no proof shows');
    // Originals that wait, and a person's pictures, ask for his second click.
    const person = t.put(`${AP}/input/anna/1-portratt.jpg`, 'a person');
    for (const id of ['slask/blackjack-dealer/granska/utan', 'slask/dockan/granska/inget-prov', path.posix.dirname(person)]) assert.equal(fraga(t.root, id).niva, 'skyddad', id);
    assert.deepEqual(namnFor('slask/dockan/2026-11-26'), [], 'a date names nothing');
    t.put(`${BJ}/data/manifest.json`, JSON.stringify({files: [{source: 'runs/a/scene-assets/x.png', path: 'assets/finns-inte.png'}]}));
    assert.deepEqual(saknas(t.root).map(s => s.sokvag), [`${BJ}/assets/finns-inte.png`], 'a path inside a longer one is no pointer');
  } finally { t.done(); }
});

test('a removal takes the unit out of the last map without counting it again', () => {
  const t = sandbox();
  try {
    t.put('dockan/inspelningar/a.mp4', 'a recording'); t.put('dockan/inspelningar/b.mp4', 'another one');
    const k = karta(t.root), fore = k.totalt.bytes, plats = k.platser.find(p => p.id === 'inspelningar')!;
    utan(k, 'dockan/inspelningar/a.mp4');
    assert.deepEqual([k.totalt.bytes, plats.enheter.map(e => e.id)], [fore - 'a recording'.length, ['dockan/inspelningar/b.mp4']]);
  } finally { t.done(); }
});
