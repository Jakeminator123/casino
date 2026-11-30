// Skyddar: publiceringsskyddet och hans data – kartan över allt som lagras (lagret/karta.ts) har varje mapp som .gitignore
// håller tillbaka som media eller producerat, så att en ny mapp inte kan komma till utan att synas; och raderingen på hans
// klick (lagret/radera.ts), det enda sättet att radera, håller sina spärrar: det som inte går att göra om gratis, det
// koden laddar eller ett register nämner, det betalda och det som väntar på hans dom kräver hans andra klick; det ett kort
// i Beslut nämner och en enhet med en länk i vägras; hans anteckningar, hans val, liggarna över betalda anrop, indata
// till ett bygge och livebordets film erbjuds aldrig; ingen sökväg går utanför kartan, och live-bj:s film lämnas aldrig
// ut. Raderat är borta från disken. Det Git har erbjuds aldrig, inte heller som en del av en enhet; kvittot säger vem som
// raderade; hans ord räknas på ett sätt (hisWord). En vägrad radering ändrar inget, inte heller registren; en fil som
// hålls stoppar raderingen, och filerna som redan flyttats åt sidan kommer tillbaka; ett märke som inte går att skriva
// flyttar tillbaka filerna; en radering som stoppades mitt i rättas av nästa svep, som aldrig skriver över det någon
// annan skrev efter stoppet, varken en text eller en fil som har fått en ny på sin plats (det sägs som något som väntar
// på hans beslut). Varje radering som lämnade något ändrat har sitt eget kvitto, också den som föll; ett kort i Beslut
// som nämner en fil med dess korta namn vägrar; och bara ett klick från en flik servern själv håller öppen står som hans.
// Behöver ingen media: "filmerna" är några byte text i en tillfällig mapp.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import fs, {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync} from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {CASINO, PLATSER, UTANFOR, karta, namnFor, osakerSokvag, platsFor, saknas, visasInte} from '../karta.ts';
import {AGENT, AGENTS_SIDA, JAKOB, STUDIONS_KLICK, fraga, namner, radera, vemAv} from '../radera.ts';
import {klickAv, utan} from '../../studion/server/lager-routes.ts';
import {tabRegistry} from '../../studion/server/tab-registry.ts';
import {DELETION_LOCK, HOLD, MARK_TEXT, WAITING, setAside, sweep, waiting} from '../set-aside.ts';
import {HalfUndone, textStep, withLock} from '../write-lock.ts';

const VEM = 'en agent på kommandoraden (lager.test)';
const MO = 'dockan/bygge/modeller', PE = 'personen';
const sandbox = () => {
  const root = mkdtempSync(path.join(tmpdir(), 'lager-')), old = Date.now() - 10 * 86_400_000;
  const put = (rel: string, text: string) => { const abs = path.join(root, rel); mkdirSync(path.dirname(abs), {recursive: true}); writeFileSync(abs, text); utimesSync(abs, old / 1000, old / 1000); return rel; };
  for (const d of ['scenen', 'domen']) mkdirSync(path.join(root, d), {recursive: true});
  return {root, put, there: (rel: string) => existsSync(path.join(root, rel)), text: (rel: string) => readFileSync(path.join(root, rel), 'utf8'), done: () => rmSync(root, {recursive: true, force: true})};
};
const ord = (f: {orsaker: {text: string}[]}) => f.orsaker.map(o => o.text).join(' ');

test('every folder .gitignore holds back as media or produced is in the map, or said why not', () => {
  const lines = readFileSync(path.join(CASINO, '.gitignore'), 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => /^\/\S+(?:\/|\/\*)$/.test(l));
  assert.ok(lines.length >= 12, 'the root .gitignore is read');
  const known = new Set([...PLATSER.map(p => p.ignore), ...UTANFOR.map(u => u.ignore)]);
  const missing = lines.filter(l => !known.has(l));
  assert.deepEqual(missing, [], `lagret/karta.ts PLATSER (or UTANFOR, with the reason) lacks: ${missing.join(', ')}`);
  for (const p of PLATSER) {
    assert.ok(!p.mapp.includes('..') && !path.isAbsolute(p.mapp) && !/^[A-Za-z]:/.test(p.mapp), `${p.id}: from the repo's root, no machine's path`);
    assert.ok(p.radera === 'aldrig' ? !!p.aldrig : !p.git, `${p.id}: what Git has is never offered, and "never" says why`);
  }
  for (const p of PLATSER.filter(p => p.mapp.startsWith('live-bj/'))) assert.equal(p.visas, 'aldrig', `${p.id}: film of real dealers is never shown`);
});

test('no path leaves the map, and live-bj\'s film and his photo are never handed out', () => {
  for (const bad of ['../x', 'domen/prov/../anteckningar.json', 'domen\\prov\\x', '/etc/passwd', 'C:/x', 'slask/./x', 'a//b', ''])
    assert.ok(osakerSokvag(bad), bad);
  assert.equal(platsFor('domen/anteckningar.json'), null, 'his notes are not in the map');
  assert.equal(platsFor('scenen/utseenden/casino.json'), null, 'his saved looks are not in the map');
  assert.equal(platsFor('slask/studion/granska/x/a.mp4')?.plats.id, 'vantar', 'the most precise place first');
  assert.equal(platsFor('.runtime/runway-api/liggare.jsonl')?.plats.radera, 'aldrig', 'the ledgers lie in a place that is never offered');
  for (const p of ['live-bj/video/film.mp4', 'live-bj/rutor/r-0001.png', 'live-bj/matt/x.png', 'private/referenser/jakob.jpg', 'personen/bilder/anna/1-portratt.jpg', 'scenen/media/.env.png'])
    assert.ok(visasInte(p), `${p} is never shown`);
  for (const p of ['dockan/bygge/modeller/docka/standarddocka_man.glb', 'dockan/inspelningar/a.mp4', 'domen/prov/x/a.png', 'scenen/media/rooms/hall.jpg'])
    assert.equal(visasInte(p), null, `${p} is shown as a miniature`);
});

test('his click: the guarded asks for a second click, a card in Beslut refuses, his data is never offered; what goes is gone from the disk', async () => {
  const t = sandbox(), {root, put, there} = t;
  try {
    // The scene's code loads a room; another room only lies there (paid, and nothing names it).
    put(`scenen/rum.ts`, "export const ROOM = 'media/rooms/hall.jpg';\n");
    const room = put(`scenen/media/rooms/hall.jpg`, 'a room'), loose = put(`scenen/media/rooms/gammal.jpg`, 'an old room');
    // Two proofs: one a card in Beslut asks about, one he judged Inte bra with its originals waiting in the slask; and one he has said nothing about.
    put(`domen/prov/med-kort/a.png`, 'a still'); put(`domen/prov/med-kort/proof.json`, '{"title":"Med kort"}');
    put(`domen/prov/gammalt-prov/b.mp4`, 'a paid film'); put(`domen/prov/gammalt-prov/proof.json`, '{"title":"Gammalt"}');
    put(`domen/prov/nytt-prov/c.png`, 'a still'); put(`domen/prov/nytt-prov/proof.json`, '{"title":"Nytt"}');
    put(`domen/prov/inte-bra/d.png`, 'a still'); put(`domen/prov/bra-prov/e.png`, 'a still');
    for (const id of ['delvis', 'bara-text', 'aterta', 'bra-och-fallt']) { put(`domen/prov/${id}/f.png`, 'a still'); put(`domen/prov/${id}/g.png`, 'a still'); }
    const waiting = put('slask/studion/granska/gammalt-prov/c.mp4', 'waiting in the slask');
    put(`domen/beslut.json`, JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', proof: 'med-kort', question: 'Bra?'}]}));
    const notes = put(`domen/anteckningar.json`, JSON.stringify({schemaVersion: 1, notes: [{id: 1, proof: 'gammalt-prov', file: 'b.mp4', choice: 'inte-bra', text: 'Nej'}, {id: 2, proof: 'inte-bra', file: null, choice: 'inte-bra', text: 'Nej'}, {id: 3, proof: 'bra-prov', file: 'e.png', choice: 'bra', text: 'Ja'},
      {id: 4, proof: 'delvis', file: 'f.png', choice: 'inte-bra', text: ''}, {id: 5, proof: 'bara-text', file: null, choice: null, text: 'osäker'},
      {id: 6, proof: 'aterta', file: 'f.png', choice: null, text: 'tog tillbaka mitt Bra'}, {id: 7, proof: 'bra-och-fallt', file: null, choice: 'inte-bra', text: ''}, {id: 8, proof: 'bra-och-fallt', file: 'g.png', choice: 'bra', text: ''}]}));
    const notesText = t.text(notes);
    // A doll, a check picture, live-bj's film and his saved look.
    const doll = [put('dockan/bygge/modeller/docka/standarddocka_x.glb', 'a doll'), put('dockan/bygge/modeller/docka/standarddocka_x.blend', 'its source')];
    const check = put('dockan/bygge/qc/bord_topp.png', 'a check picture');
    const film = put('live-bj/video/livebordet.mp4', 'a real dealer');
    const look = put(`scenen/utseenden/casino.json`, '{}'), ledger = put(`.runtime/runway-api/liggare.jsonl`, '{}');
    const lock = put('slask/studion/gpu-och-headless.lock', 'en körning');

    // Never offered: his saved look, the ledgers, live-bj's film, a run's lock; no path out of the map.
    for (const id of [look, film, lock, ledger, `.runtime/runway-api`, 'dockan/bygge/qc/../../domen', `domen/anteckningar.json`, `domen/beslut.json`]) {
      const r = await radera(root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is refused`);
    }
    for (const id of [film, ledger]) assert.equal(fraga(root, id).niva, 'aldrig', id);
    for (const p of [look, film, ledger, lock]) assert.ok(there(p), `${p} stays`);

    // What the scene's code loads asks for his second click, and goes with it; the question says what reads it.
    const loaded = fraga(root, room);
    assert.equal(loaded.niva, 'skyddad'); assert.match(ord(loaded), /3D-scenen laddar den: den saknas där/);
    assert.match((await radera(root, room, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(room));
    assert.equal((await radera(root, room, {andra: true, vem: VEM})).vagrat, null); assert.ok(!there(room));
    // Paid media that nothing names asks for it too: it cannot be made again.
    const paid = fraga(root, loose);
    assert.equal(paid.niva, 'skyddad'); assert.match(ord(paid), /Går inte att göra om gratis/);
    assert.match((await radera(root, loose, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(loose));

    // A card in Beslut refuses even after two clicks.
    const card = await radera(root, `domen/prov/med-kort`, {andra: true, vem: VEM});
    assert.match(card.vagrat ?? '', /Beslut/); assert.ok(there(`domen/prov/med-kort/a.png`));

    // A proof that waits for his verdict, and one where he said Bra: two clicks. One he judged Inte bra: one.
    const waits = fraga(root, `domen/prov/nytt-prov`);
    assert.equal(waits.niva, 'skyddad'); assert.match(ord(waits), /Det väntar på dig/);
    assert.match((await radera(root, `domen/prov/nytt-prov`, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(`domen/prov/nytt-prov/c.png`));
    const good = fraga(root, `domen/prov/bra-prov`);
    assert.equal(good.niva, 'skyddad'); assert.match(ord(good), /Du har sagt Bra om en sak i provet/);
    const bad = fraga(root, `domen/prov/inte-bra`);
    assert.equal(bad.niva, 'fri'); assert.match(ord(bad), /Du har dömt det Inte bra/);
    // One click only for a proof he judged Inte bra as a whole. Inte bra on one file leaves the rest unjudged; a note without
    // a choice, or a choice he took back with its text left, is no verdict; and a Bra on a file outweighs the whole's Inte bra.
    const part = fraga(root, `domen/prov/delvis`), text = fraga(root, `domen/prov/bara-text`), back = fraga(root, `domen/prov/aterta`), both = fraga(root, `domen/prov/bra-och-fallt`);
    assert.deepEqual([part.niva, text.niva, back.niva, both.niva], ['skyddad', 'skyddad', 'skyddad', 'skyddad']);
    assert.match(ord(part), /en del av det Inte bra, inte hela provet/); assert.match(ord(text), /skrivit om det men inte dömt det/); assert.match(ord(back), /skrivit om det men inte dömt det/); assert.match(ord(both), /Du har sagt Bra om en sak/);
    assert.match((await radera(root, `domen/prov/delvis`, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(`domen/prov/delvis/g.png`), 'the file he never judged stays after one click');
    assert.match((await radera(root, `domen/prov/bara-text`, {vem: VEM})).vagrat ?? '', /andra klick/); assert.ok(there(`domen/prov/bara-text/f.png`));
    // The question about a proof names neither the game, a role, a tree nor a mouth patch.
    for (const f of [waits, good, bad]) assert.doesNotMatch(`${f.platsNamn} ${ord(f)} ${f.vagras ?? ''}`, /spel|roll|träd|munlapp|bank/i);

    // A proof he judged Inte bra whose originals wait in the slask: two clicks; both go; his notes stay; nothing is kept aside.
    const proof = fraga(root, `domen/prov/gammalt-prov`);
    assert.equal(proof.niva, 'skyddad'); assert.match(ord(proof), /original/);
    const gone = await radera(root, `domen/prov/gammalt-prov`, {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.raderat], [null, [`domen/prov/gammalt-prov`, 'slask/studion/granska/gammalt-prov']]);
    assert.ok(!there(`domen/prov/gammalt-prov`) && !there(waiting));
    assert.equal(t.text(notes), notesText, 'his notes are never touched');
    assert.deepEqual(readdirSync(path.join(root, HOLD)), [], 'nothing is kept aside: gone from the disk');

    // A doll: its files go together.
    assert.equal(fraga(root, 'dockan/bygge/modeller/docka/standarddocka_x').niva, 'skyddad');
    assert.equal((await radera(root, 'dockan/bygge/modeller/docka/standarddocka_x', {andra: true, vem: VEM})).vagrat, null);
    for (const d of doll) assert.ok(!there(d));

    // What can be made again for free goes with one click.
    const free = fraga(root, check);
    assert.equal(free.niva, 'fri');
    assert.equal((await radera(root, check, {vem: VEM})).vagrat, null); assert.ok(!there(check));
    const receipts = readdirSync(path.join(root, '.runtime/cleanup'));
    assert.equal(receipts.length, 4, 'one receipt for each thing that went');
    for (const r of receipts) assert.match(t.text(`.runtime/cleanup/${r}`), /En agent på kommandoraden \(lager\.test\) raderade/, `${r} says who it was`);
    assert.ok(receipts.some(r => JSON.parse(t.text(`.runtime/cleanup/${r}`)).filer.some((f: {fil: string; bytes: number}) => f.fil === waiting && f.bytes === 'waiting in the slask'.length)), 'and names each file that went, with its size');
  } finally { t.done(); }
});

test('the scene: each file is a thing of its own, named by what points at it; a folder the map does not know is never offered', async () => {
  const t = sandbox();
  try {
    t.put(`scenen/rum.json`, JSON.stringify({rooms: [{id: 'monaco', file: 'media/rooms/monaco.jpg'}]}));
    t.put(`scenen/material.json`, JSON.stringify({maps: [{file: 'wood_table-diffuse.webp'}]}));
    const files = ['rooms/monaco.jpg', 'rooms/okand.jpg', 'thumbs/room-monaco.jpg', 'thumbs/room-okand.jpg', 'materials/wood_table-diffuse.webp', 'panorama-la.jpg'].map(f => t.put(`scenen/media/${f}`, 'a picture'));
    const scene = karta(t.root).platser.find(p => p.id === 'scenen')!;
    assert.deepEqual(scene.enheter.map(e => e.id).sort(), [...files].sort(), 'one unit per file, also one level down');
    const unit = (f: string) => scene.enheter.find(e => e.id === `scenen/media/${f}`)!;
    assert.deepEqual([unit('rooms/monaco.jpg').namn, unit('thumbs/room-monaco.jpg').namn, unit('materials/wood_table-diffuse.webp').namn, unit('panorama-la.jpg').namn], ['Rum: Monaco', 'Miniatyr: Room monaco', 'Material: Wood table diffuse', 'Panorama la']);
    assert.deepEqual(unit('rooms/monaco.jpg').anvands.map(a => a.text), ['Scenens rumsregister nämner den'], 'a short name is a pointer when the whole path stands there');
    assert.deepEqual(unit('thumbs/room-monaco.jpg').anvands.map(a => a.text), ['Scenens rumsregister nämner den'], 'the miniature of a room in the register');
    assert.deepEqual(unit('materials/wood_table-diffuse.webp').anvands.map(a => a.text), ['Scenens materialregister nämner den']);
    for (const f of ['rooms/okand.jpg', 'thumbs/room-okand.jpg', 'panorama-la.jpg']) assert.deepEqual(unit(f).anvands, [], `${f}: nothing points at it`);
    assert.equal(karta(t.root).totalt.utanPekare, 3);
    // A folder of the scene is no thing: its files are deleted one at a time.
    assert.equal(fraga(t.root, `scenen/media/rooms`).niva, 'vagras');
    assert.equal(fraga(t.root, `scenen/media`).niva, 'vagras');
    // The last file of a folder one level down takes the emptied folder with it; the scene's own folder always stays.
    for (const f of ['materials/wood_table-diffuse.webp', 'panorama-la.jpg']) assert.equal((await radera(t.root, `scenen/media/${f}`, {andra: true, vem: VEM})).vagrat, null, f);
    assert.ok(!t.there(`scenen/media/materials`) && t.there(`scenen/media/rooms/monaco.jpg`) && t.there(`scenen/media`));
    // A folder the map does not know is shown, and nothing in it is ever offered: no register is known to be put right.
    const film = t.put(`${MO}/gammalt/film-1/source.mp4`, 'a film from before'), other = t.put(`${MO}/nytt/x.glb`, 'a model'), paid = t.put(`${MO}/orders/klar-01/take-1/source.mp4`, 'a paid film');
    assert.deepEqual(karta(t.root).platser.filter(p => p.okand).map(p => [p.mapp, p.radera, p.files]).sort(), [[`${MO}/gammalt`, 'aldrig', 1], [`${MO}/nytt`, 'aldrig', 1], [`${MO}/orders`, 'aldrig', 1]]);
    for (const id of [film, `${MO}/gammalt/film-1`, `${MO}/gammalt`, other, paid, `${MO}/orders/klar-01`]) {
      assert.equal(fraga(t.root, id).niva, 'aldrig', id);
      assert.match((await radera(t.root, id, {andra: true, vem: VEM})).vagrat ?? '', /Kartan känner inte mappen/);
    }
    assert.ok(t.there(film) && t.there(other) && t.there(paid));
  } finally { t.done(); }
});

test('the two sources\' own dolls are kept as reference: named as that, guarded, and never counted as what nothing points at', () => {
  const t = sandbox();
  try {
    for (const n of ['danilo', 'frasse', 'gammal']) { t.put(`${MO}/docka/standarddocka_${n}.glb`, 'a doll'); t.put(`${MO}/docka/standarddocka_${n}.blend`, 'its source'); }
    const k = karta(t.root), unit = (n: string) => k.platser.flatMap(p => p.enheter).find(e => e.id === `${MO}/docka/standarddocka_${n}`)!;
    for (const n of ['danilo', 'frasse']) {
      assert.match(unit(n).namn, /källans egen docka, referens/);
      assert.deepEqual(unit(n).anvands.map(a => a.ord), ['Referens']);
      const f = fraga(t.root, unit(n).id);
      assert.equal(f.niva, 'skyddad'); assert.match(ord(f), /Källornas egna dockor, referens/);
    }
    assert.deepEqual(unit('gammal').anvands, [], 'another doll that nothing reads is still what nothing points at');
    assert.equal(k.totalt.utanPekare, 1, 'only that one is offered as waste');
  } finally { t.done(); }
});

test('what Git has is never offered, also inside a unit; a build\'s input is never offered as free to make again', async () => {
  const t = sandbox();
  try {
    const lic = t.put(`${MO}/bord/LICENSER.md`, 'licenserna'), table = t.put(`${MO}/bord/standardbord.glb`, 'a table');
    const cards = [t.put(`${MO}/bord/kort/kallor.json`, '{}'), t.put(`${MO}/bord/kort/ess.png`, 'a card')];
    const log = t.put(`${MO}/stol/LASMIG.md`, 'om stolen'), chair = t.put(`${MO}/stol/dealerstol.glb`, 'a chair');
    const note = t.put(`${PE}/korningar/anna/02-steg/noter.json`, '{}'), pic = t.put(`${PE}/korningar/anna/02-steg/bild.png`, 'a step');
    // A proof with a text Git has, and one whose originals in the slask hold a file Git has.
    const readme = t.put(`domen/prov/med-text/LASMIG.md`, 'om provet'), still = t.put(`domen/prov/med-text/a.png`, 'a still');
    const kept = t.put('slask/dockan/granska/med-text/noter.md', 'noter'), original = t.put('slask/dockan/granska/med-text/a.mp4', 'an original');
    t.put(`domen/anteckningar.json`, JSON.stringify({notes: [{id: 1, proof: 'med-text', file: 'a.png', choice: 'inte-bra'}]}));
    const git = (...a: string[]) => execFileSync('git', a, {cwd: t.root, stdio: 'ignore', windowsHide: true});
    git('init', '-q'); git('add', '-f', lic, cards[0], log, note, readme, kept);
    const k = karta(t.root);
    const ids = k.platser.flatMap(p => p.enheter.map(e => e.id));
    for (const g of [lic, log, cards[0]]) assert.ok(!ids.includes(g), `${g} (Git has it) is no unit`);
    assert.ok(ids.includes(table) && ids.includes(chair), 'the media beside it is');
    const step = k.platser.flatMap(p => p.enheter).find(e => e.id === `${PE}/korningar/anna/02-steg`);
    assert.equal(step?.git, 1, 'a unit says what in it Git has');
    for (const id of [lic, log, `${MO}/bord/kort`, cards[1], readme]) {
      const r = await radera(t.root, id, {andra: true, vem: VEM});
      assert.ok(r.vagrat && !r.raderat.length, `${id} is never removed`);
    }
    assert.equal(fraga(t.root, `${MO}/bord/kort`).niva, 'aldrig', 'the cards a build reads are its input');
    assert.equal((await radera(t.root, `${PE}/korningar/anna/02-steg`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!t.there(pic) && t.there(note), 'the step goes, what Git has in it stays');
    // The proof goes with its originals, and what Git has stays in both, said in the question.
    assert.match(ord(fraga(t.root, `domen/prov/med-text`)), /En fil i den har Git: de står kvar/);
    assert.equal((await radera(t.root, `domen/prov/med-text`, {andra: true, vem: VEM})).vagrat, null);
    assert.ok(!t.there(still) && !t.there(original) && t.there(readme) && t.there(kept), 'the proof and its originals go, what Git has in them stays');
    for (const g of [lic, log, ...cards, table]) assert.ok(t.there(g), `${g} stays`);
  } finally { t.done(); }
});

test('an error from git stops every deletion and the map: what Git has is never taken for nothing, whether git is missing or fails', async () => {
  for (const how of ['git saknas i PATH', 'git svarar med ett fel'] as const) {
    const t = sandbox(), env = {PATH: process.env.PATH, GIT_DIR: process.env.GIT_DIR};
    try {
      const lic = t.put(`${MO}/bord/LICENSER.md`, 'licenserna'), table = t.put(`${MO}/bord/standardbord.glb`, 'a table');
      const note = t.put(`${PE}/korningar/anna/02-steg/noter.json`, '{}'), pic = t.put(`${PE}/korningar/anna/02-steg/bild.png`, 'a step');
      const git = (...a: string[]) => execFileSync('git', a, {cwd: t.root, stdio: 'ignore', windowsHide: true});
      git('init', '-q'); git('add', '-f', lic, note);
      // (the granskare's case: git not in PATH, so that it cannot even start; and a git that starts and fails, here for a
      // Git folder it cannot open, as a moved main checkout or "dubious ownership" do)
      if (how === 'git saknas i PATH') process.env.PATH = ''; else process.env.GIT_DIR = path.join(t.root, 'inget-git-har');
      for (const id of [lic, `${PE}/korningar/anna/02-steg`]) {
        const f = fraga(t.root, id);
        assert.equal(f.niva, 'vagras', `${how}: ${id} is refused`); assert.match(f.vagras ?? '', /Git svarar inte/, `${how}: and says why`);
        const r = await radera(t.root, id, {andra: true, vem: VEM});
        assert.deepEqual(r.raderat, [], `${how}: ${id} is not deleted`); assert.match(r.vagrat ?? '', /Git svarar inte/);
      }
      assert.throws(() => karta(t.root), /Git svarar inte/, `${how}: the map says it cannot tell what Git has`);
      for (const f of [lic, table, note, pic]) assert.ok(t.there(f), `${how}: ${f} stays`);
    } finally {
      process.env.PATH = env.PATH;
      if (env.GIT_DIR === undefined) delete process.env.GIT_DIR; else process.env.GIT_DIR = env.GIT_DIR;
      t.done();
    }
  }
});

/** The files fails picks cannot be read while work runs, as Windows answers for a file another program holds (EBUSY). times: how many reads fail before the file can be read again (forever when left out). */
async function unreadable<T>(fails: (file: string) => boolean, work: () => Promise<T>, times = Infinity): Promise<T> {
  const read = fs.readFileSync, failed = new Map<string, number>();
  fs.readFileSync = ((file: fs.PathOrFileDescriptor, o?: unknown) => {
    const p = String(file).replace(/\\/g, '/'), n = failed.get(p) ?? 0;
    if (typeof file === 'string' && fails(p) && n < times) { failed.set(p, n + 1); throw Object.assign(new Error(`EBUSY: resource busy or locked, open '${p}'`), {code: 'EBUSY'}); }
    return read(file, o as never);
  }) as typeof fs.readFileSync;
  syncBuiltinESMExports();
  try { return await work(); } finally { fs.readFileSync = read; syncBuiltinESMExports(); }
}

test('a register or a code file that cannot be read stops the deletion: a card in Beslut and the code that loads a doll are never taken for none', async () => {
  const t = sandbox();
  try {
    const still = t.put('domen/prov/med-kort/a.png', 'a still');
    t.put('domen/beslut.json', JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', proof: 'med-kort', question: 'Bra?', answer: null}]}));
    t.put('dockan/kropp/doll.ts', "export const GRUND = 'standarddocka_grund';\n");
    const doll = t.put(`${MO}/docka/standarddocka_grund.glb`, 'the base doll');
    const held = (p: string) => p.endsWith('domen/beslut.json') || p.endsWith('dockan/kropp/doll.ts');
    // Read as they lie: the card refuses, and the code's doll asks for the second click.
    assert.equal(fraga(t.root, 'domen/prov/med-kort').niva, 'vagras');
    assert.equal(fraga(t.root, doll).niva, 'skyddad');
    // Held a moment (as while the studio renames an answer into Beslut): read again, and the same answers.
    await unreadable(held, async () => {
      assert.equal(fraga(t.root, 'domen/prov/med-kort').niva, 'vagras', 'the card still refuses');
      assert.equal(fraga(t.root, doll).niva, 'skyddad', 'the doll still asks for the second click');
    }, 3);
    // Held for longer than a read waits: nothing goes, not the proof with two clicks nor the doll with one, and the answer says why.
    await unreadable(held, async () => {
      for (const [id, andra] of [['domen/prov/med-kort', true], [doll, false]] as const) {
        const r = await radera(t.root, id, {andra, vem: VEM});
        assert.deepEqual(r.raderat, [], `${id} is not deleted`); assert.match(r.vagrat ?? '', /går inte att läsa/, `${id}: and the answer says why`);
      }
      assert.throws(() => karta(t.root), /går inte att läsa/, 'the map says it too');
    });
    assert.ok(t.there(still) && t.there(doll));
  } finally { t.done(); }
});

test('what the scene\'s registers name and is not here is said: its rooms and its material maps', () => {
  const t = sandbox();
  try {
    t.put('scenen/rum.json', JSON.stringify({rooms: [{id: 'monaco', file: 'media/rooms/monaco.jpg'}, {id: 'borta', file: 'media/rooms/borta.jpg'}]}));
    // (as scenen/material.json is written: the photographed maps, and the generated ones one level down; a map's source
    // picture is said to be on no computer, and is no pointer)
    t.put('scenen/material.json', JSON.stringify({maps: [{file: 'wood_table-diffuse.webp'}, {file: 'wood_table-rough.webp'}], generated: {maps: [{file: 'runway_felt-diffuse.webp', source: 'runway-hemvy-filt.png'}]}}));
    t.put('scenen/media/rooms/monaco.jpg', 'a room'); t.put('scenen/media/materials/wood_table-diffuse.webp', 'a map');
    assert.deepEqual(saknas(t.root).map(s => `${s.register}: ${s.sokvag}`).sort(),
      ['scenen/material.json: scenen/media/materials/runway_felt-diffuse.webp', 'scenen/material.json: scenen/media/materials/wood_table-rough.webp', 'scenen/rum.json: scenen/media/rooms/borta.jpg']);
    assert.equal(karta(t.root).saknas.length, 3, 'and the map says it');
  } finally { t.done(); }
});

/** readdirSync refuses the folders fails picks while work runs, as a folder another program or the system's rights keep closed (EACCES). */
async function unlistable<T>(fails: (dir: string) => boolean, work: () => Promise<T>): Promise<T> {
  const list = fs.readdirSync;
  fs.readdirSync = ((dir: fs.PathLike, o?: unknown) => {
    if (fails(String(dir).replace(/\\/g, '/'))) throw Object.assign(new Error(`EACCES: permission denied, scandir '${String(dir)}'`), {code: 'EACCES'});
    return list(dir, o as never);
  }) as typeof fs.readdirSync;
  syncBuiltinESMExports();
  try { return await work(); } finally { fs.readdirSync = list; syncBuiltinESMExports(); }
}

test('what a deletion cannot read is never taken for nothing: the scene\'s room register, and the slask where a proof\'s originals lie', async () => {
  const t = sandbox();
  try {
    // A room register that is no JSON: which thumbnails the rooms name is not known, so none is offered.
    t.put('scenen/rum.json', '{"rooms": [{"id": "monaco"'); const thumb = t.put('scenen/media/thumbs/room-monaco.webp', 'a thumbnail');
    const f = fraga(t.root, thumb);
    assert.equal(f.niva, 'vagras'); assert.match(f.vagras ?? '', /scenen\/rum\.json går inte att läsa/);
    t.put('scenen/rum.json', JSON.stringify({rooms: [{id: 'monaco'}]}));
    // A proof his word let go, whose originals wait in the slask: a slask that cannot be listed stops it, with the original kept.
    const proof = t.put('domen/prov/fallt/a.png', 'a still'), original = t.put('slask/dockan/granska/fallt/a.mp4', 'its original');
    t.put('domen/anteckningar.json', JSON.stringify({notes: [{id: 1, proof: 'fallt', file: null, choice: 'inte-bra'}]}));
    const r = await unlistable(d => d.endsWith('/slask'), () => radera(t.root, 'domen/prov/fallt', {andra: true, vem: VEM}));
    assert.deepEqual(r.raderat, []); assert.match(r.vagrat ?? '', /slask\/ går inte att läsa \(EACCES\)/);
    assert.ok(t.there(proof) && t.there(original));
    // A recording that Spegla shows asks for the second click; with the motions' folder unreadable, which lift it is of is not known: refused.
    t.put('dockan/rorelser/lyft-grund-p1-danilo.json', '{}'); const film = t.put('dockan/inspelningar/live-lyft-grund-p1-danilo-liv.mp4', 'a recording');
    assert.equal(fraga(t.root, film).niva, 'skyddad');
    await unlistable(d => d.endsWith('/dockan/rorelser'), async () => {
      const g = fraga(t.root, film);
      assert.equal(g.niva, 'vagras'); assert.match(g.vagras ?? '', /dockan\/rorelser går inte att läsa/);
    });
    assert.ok(t.there(film));
  } finally { t.done(); }
});

test('a folder aside is never left unnamed: a damaged lock is made again, and one that does not say its checkout waits for a decision', async () => {
  const t = sandbox();
  try {
    const base = path.join(t.root, HOLD);
    // A dead owner's folder whose lock file is damaged (it has content: a lock file is never written).
    const a = t.put('scenen/media/rooms/a.jpg', 'a room'), first = setAside(t.root, base, [a]);
    first.release(); writeFileSync(`${first.dir}.agare.sqlite`, 'inte ett lås');
    // A dead owner's folder whose note of its root is gone, with a file in it; and one stopped before it moved any.
    const b = t.put('scenen/media/rooms/b.jpg', 'b room'), second = setAside(t.root, base, [b]);
    second.release(); rmSync(path.join(second.dir, 'vem.json'));
    const third = setAside(t.root, base, []); third.release(); rmSync(path.join(third.dir, 'vem.json'));
    const notes = await sweep(t.root);
    assert.ok(t.there(a), 'the damaged lock is made again, and its file comes back');
    assert.ok(!existsSync(third.dir), 'the empty folder goes');
    assert.deepEqual(notes.map(n => [n.dir, n.beslut]), [[second.dir, true]], 'the one that does not say its checkout waits for a decision');
    assert.match(notes[0].text, /säger inte vilken utcheckning.*vem\.json saknas/);
    assert.ok(!t.there(b) && existsSync(path.join(second.dir, 'filer', b)), 'its file stays aside: nothing is moved from here');
    assert.deepEqual(waiting(t.root).map(w => w.dir), [second.dir], 'and the studio shows it');
    // A list of what waits that cannot be read is said where the studio shows it, never shown as nothing.
    writeFileSync(path.join(t.root, WAITING), '{"vantar": [');
    assert.match(waiting(t.root)[0]?.text ?? '', /går inte att läsa/);
  } finally { t.done(); }
});

test('a move aside that fails and whose receipt cannot be written says both: the file aside, and the receipt that is missing', async () => {
  const b = units();
  try {
    mkdirSync(path.join(b.t.root, '.runtime'), {recursive: true}); writeFileSync(path.join(b.t.root, '.runtime/cleanup'), 'ingen mapp');
    await heldWhile(from => from.endsWith('/giv-a/film.mp4') || (from.includes('.runtime/raderas/') && from.endsWith('/giv-a/film.json')),
      () => assert.rejects(radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}), /kom inte tillbaka.*Kvittot kunde inte skrivas/));
    rmSync(path.join(b.t.root, '.runtime/cleanup'));
    assert.deepEqual(await sweep(b.t.root), [], 'the next sweep puts the record back');
    assert.ok(b.whole('giv-a'));
  } finally { b.t.done(); }
});

/**
 * A person's run with its steps, each a film with its record beside it: a deletion takes one step as one thing, its files
 * aside first and the folder's mark last. His own registers (Beslut and his notes) lie beside, and no deletion writes
 * them. REG stands in for a register that a deletion's step writes before its mark: none does today, so the tests that
 * need a step of two texts make the step themselves (stoppedInStep), through the same lagret/set-aside.ts and
 * lagret/write-lock.ts a deletion uses.
 */
function units(ids = ['giv-a', 'giv-b']) {
  const t = sandbox(), RUN = `${PE}/korningar/anna`, REG = `domen/ett-register.json`, HIS = [`domen/beslut.json`, `domen/anteckningar.json`];
  t.put(HIS[0], JSON.stringify({schemaVersion: 1, decisions: []}, null, 2) + '\n'); t.put(HIS[1], JSON.stringify({schemaVersion: 1, notes: [{id: 1, proof: 'ett-prov', file: null, choice: 'bra', text: 'Ja'}]}, null, 2) + '\n');
  t.put(REG, JSON.stringify({schemaVersion: 1, films: ids.map(id => ({id, path: `korningar/anna/${id}/film.mp4`}))}, null, 2) + '\n');
  const files = ids.flatMap(id => [t.put(`${RUN}/${id}/film.json`, '{"modell": "en film"}'), t.put(`${RUN}/${id}/film.mp4`, 'a film')]);
  const list = (rel: string) => existsSync(path.join(t.root, rel)) ? readdirSync(path.join(t.root, rel)) : [];
  return {t, files, REG, HIS, unit: (id: string) => `${RUN}/${id}`, of: (id: string) => files.filter(f => f.includes(`/${id}/`)),
    /** Every register beside the files, his own first: what a deletion that did not go must leave byte for byte. */
    state: () => [...HIS, REG].map(f => t.text(f)),
    rows: () => (JSON.parse(t.text(REG)).films as {id: string}[]).map(f => f.id),
    whole: (id: string) => files.filter(f => f.includes(`/${id}/`)).every(f => t.there(f) && t.text(f) === (f.endsWith('.mp4') ? 'a film' : '{"modell": "en film"}')),
    receipts: () => list('.runtime/cleanup').sort(), receipt: () => JSON.parse(t.text(`.runtime/cleanup/${list('.runtime/cleanup')[0]}`)) as {at: string; raderat: string[]; filer: {fil: string}[]; atSidan?: {mapp: string; filer: string[]}; tillbaka?: string[]; error?: string},
    /** The holding folders, and everything else in their place (a folder's lock beside it): empty when nothing is aside. */
    aside: () => list('.runtime/raderas').filter(n => !n.includes('.agare.sqlite')), leftAside: () => list('.runtime/raderas'),
    held: (name: string, file: string) => existsSync(path.join(t.root, HOLD, name, file))};
}
/** A text on its way into place: the temporary file renamed over the file named. MARK: the mark a step writes last. */
const TMP = (to: string, file: string) => to.endsWith(file), MARK = '/registren-har-slappt', LOG = 'steg.jsonl';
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

test('a refused deletion changes nothing: the files and every register stay byte for byte', async () => {
  const b = units();
  try {
    // A card in Beslut names one step by its path (answered or not); the other has a link in its folder.
    b.t.put(b.HIS[0], JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', question: 'Ska korningar/anna/giv-a/film.mp4 gälla?', answer: {choice: 'ja'}}]}));
    mkdirSync(path.join(b.t.root, 'annat')); writeFileSync(path.join(b.t.root, 'annat/kvar.txt'), 'reached through a link');
    symlinkSync(path.join(b.t.root, 'annat'), path.join(b.t.root, b.unit('giv-b'), 'lank'), 'junction');
    const before = b.state();
    for (const [unit, why] of [['giv-a', /Beslut/], ['giv-b', /länk/]] as const) {
      assert.equal(fraga(b.t.root, b.unit(unit)).niva, 'vagras', `${unit}: the question already says no`);
      const r = await radera(b.t.root, b.unit(unit), {andra: true, vem: VEM});
      assert.match(r.vagrat ?? '', why, unit);
      assert.deepEqual(r.raderat, [], `${unit}: nothing deleted`);
    }
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    for (const f of b.files) assert.ok(b.t.there(f), `${f} stays`);
    assert.ok(b.t.there('annat/kvar.txt'), 'and nothing was reached through the link');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing set aside');
    // A place that is itself reached through a link: nothing under it is deleted, whatever his word on it is.
    b.t.put('ute/proofs/x-prov/a.png', 'a still outside'); b.t.put(b.HIS[1], JSON.stringify({notes: [{id: 1, proof: 'x-prov', file: null, choice: 'inte-bra'}]}));
    mkdirSync(path.join(b.t.root, 'domen'), {recursive: true});
    symlinkSync(path.join(b.t.root, 'ute/proofs'), path.join(b.t.root, 'domen/prov'), 'junction');
    assert.equal(fraga(b.t.root, `domen/prov/x-prov`).niva, 'vagras');
    assert.match((await radera(b.t.root, `domen/prov/x-prov`, {andra: true, vem: VEM})).vagrat ?? '', /länk/);
    assert.ok(b.t.there('ute/proofs/x-prov/a.png'), 'what lies outside stays');
    // A card that names a thing as a key counts as well.
    b.t.put(b.HIS[0], JSON.stringify({decisions: [{id: 'k', answer: {val: {'giv-a': 'ja'}}}]}));
    assert.match(fraga(b.t.root, b.unit('giv-a')).vagras ?? '', /Beslut/);
    // A card that names a thing by its name alone refuses too, in any place of the map; a plain short word does not.
    assert.ok(namner(['Ska giv-a gälla?'], [b.unit('giv-a')]) && namner(['Se ../personen/korningar/anna/giv-a/film.mp4.'], [b.unit('giv-a')]));
    assert.ok(!namner(['Ska giv-a-2 gälla, eller film?'], [b.unit('giv-a'), `${b.unit('giv-a')}/film`]), 'not inside a longer name, and not a plain word');
  } finally { b.t.done(); }
});

test('a held film is left whole: the file moved beside it comes back, every register byte for byte, no receipt, nothing set aside', async () => {
  const b = units();
  try {
    const before = b.state();
    // A film another program holds (ffmpeg, a player): its record has gone aside before it, and comes back.
    await heldWhile(from => from.endsWith(`${b.unit('giv-a')}/film.mp4`), () => assert.rejects(radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside');
    assert.ok(b.whole('giv-a') && b.whole('giv-b'), 'every file is whole in its place');
  } finally { b.t.done(); }
});

test('a mark that cannot be written moves the files back, and leaves neither a mark, a log nor a folder aside', async () => {
  const b = units();
  try {
    const before = b.state();
    // The mark is the step's last text (today its only one): the folder is held, so the mark cannot be written.
    await heldWhile((from, to) => from.endsWith('.tmp') && TMP(to, MARK), () => assert.rejects(radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}), /EBUSY/));
    assert.deepEqual(b.state(), before, 'every register as it was, byte for byte');
    assert.deepEqual([b.receipts(), b.leftAside()], [[], []], 'no receipt, and nothing left aside: no mark, no log');
    assert.ok(b.whole('giv-a') && b.whole('giv-b'), 'every file is back in its place');
    // And without the hold the same deletion goes through: the files in one go.
    const gone = await radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM});
    assert.deepEqual([gone.vagrat, gone.raderat, gone.bytes], [null, [b.unit('giv-a')], 'a film'.length + '{"modell": "en film"}'.length]);
    assert.ok(!b.t.there(b.unit('giv-a')) && b.whole('giv-b'));
    assert.deepEqual(b.state(), before, 'and a deletion writes no register');
    assert.deepEqual([b.receipts().length, b.leftAside()], [1, []], 'one receipt, nothing left aside');
  } finally { b.t.done(); }
});

test('a holding folder that cannot be deleted: the receipt says where the files lie, and the next deletion takes them', async () => {
  const b = units();
  try {
    const rm = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    let r;
    try { r = await radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    assert.deepEqual([r.vagrat, r.kvarAtSidan], [null, true]);
    assert.ok(!b.of('giv-a').some(f => b.t.there(f)), 'out of its place');
    const receipt = b.receipt(), [held] = b.aside();
    assert.ok(b.held(held, 'registren-har-slappt'), 'the folder aside has its mark');
    assert.ok(/nästa radering tar bort dem/.test(receipt.error ?? '') && receipt.error!.includes(`.runtime/raderas/${held}`), 'the receipt says where the files lie');
    assert.deepEqual(receipt.filer.map(f => f.fil), b.of('giv-a'), 'and which files they are');
    assert.equal(b.aside().length, 1);
    await radera(b.t.root, b.unit('giv-b'), {andra: true, vem: VEM});
    assert.deepEqual(b.leftAside(), [], 'the next deletion took the leftover');
    assert.ok(!b.of('giv-a').some(f => b.t.there(f)), 'and the files it held stay gone');
  } finally { b.t.done(); }
});

/** Where a deletion of giv-a in a process of its own is killed: the second file into the folder aside, or the mark on its way into place (its line stands in the step's log, the mark is not written). */
const STOPS = {aside: (from: string) => from.endsWith('/giv-a/film.mp4'), step: (from: string, to: string) => from.endsWith('.tmp') && to.endsWith('/registren-har-slappt')};
/** Deletes giv-a in a node process of its own, killed at the first rename `at` picks. */
function killedAt(b: ReturnType<typeof units>, at: (from: string, to: string) => boolean) {
  const script = path.join(b.t.root, 'radera.mjs');
  writeFileSync(script, [
    "import fs from 'node:fs';", "import {syncBuiltinESMExports} from 'node:module';",
    'const [remove, root, film] = process.argv.slice(2);',
    `const at = ${at.toString()};`,
    "const rename = fs.renameSync; fs.renameSync = (from, to) => { if (at(String(from).replace(/\\\\/g, '/'), String(to).replace(/\\\\/g, '/'))) process.kill(process.pid, 'SIGKILL'); return rename(from, to); };",
    'syncBuiltinESMExports();',
    "const {radera} = await import(remove);", "await radera(root, film, {andra: true, vem: 'en dödad process (lager.test)'});",
  ].join('\n'));
  spawnSync(process.execPath, [script, new URL('../radera.ts', import.meta.url).href, b.t.root, b.unit('giv-a')], {stdio: 'ignore', windowsHide: true});
}
/**
 * A deletion of giv-a stopped in a step of two texts, as its dead owner leaves it: the files aside, the register REG
 * written without the row (noted in the step's log first), and the mark never written. No deletion writes a register
 * today, so the step is made here, with the tools a deletion uses.
 */
function stoppedInStep(b: ReturnType<typeof units>) {
  const aside = setAside(b.t.root, path.join(b.t.root, HOLD), b.of('giv-a'));
  const reg = JSON.parse(b.t.text(b.REG)) as {films: {id: string}[]};
  reg.films = reg.films.filter(f => f.id !== 'giv-a');
  const step = textStep(aside.log);
  step.put(path.join(b.t.root, b.REG), JSON.stringify(reg, null, 2) + '\n');
  return {aside, step, name: path.basename(aside.dir)};
}
/** Somebody else writes the register (a row of its own), after the stop. */
const otherWrites = (b: ReturnType<typeof units>, id = 'annan-film') => { const reg = JSON.parse(b.t.text(b.REG)); reg.films.push({id, path: `korningar/anna/${id}/film.mp4`}); writeFileSync(path.join(b.t.root, b.REG), JSON.stringify(reg, null, 2) + '\n'); };

test('a deletion whose process is killed, while the files go aside or as the mark is written, is put right by the next sweep', async () => {
  for (const [stop, at] of Object.entries(STOPS)) {
    const b = units();
    try {
      const before = b.state();
      killedAt(b, at);
      assert.equal(b.aside().length, 1, `${stop}: the killed process left its folder aside: ${b.leftAside().join(', ')}`);
      assert.ok(!b.held(b.aside()[0], 'registren-har-slappt'), `${stop}: without its mark`);
      if (stop === 'step') assert.ok(b.held(b.aside()[0], LOG) && !b.of('giv-a').some(f => b.t.there(f)), 'the step had noted the mark in its log, and every file was aside');
      assert.deepEqual(await sweep(b.t.root), [], `${stop}: nothing waits`);
      assert.deepEqual(b.state(), before, `${stop}: every register as it was, byte for byte`);
      assert.ok(b.whole('giv-a') && b.whole('giv-b'), `${stop}: every file is back in its place`);
      assert.deepEqual([b.receipts(), b.leftAside()], [[], []], `${stop}: no receipt, nothing left aside`);
    } finally { b.t.done(); }
  }
});

test('a register somebody wrote after the stop: the sweep puts nothing back, moves nothing back, and says so', async () => {
  const b = units();
  try {
    const base = path.join(b.t.root, HOLD);
    const {aside, name: held} = stoppedInStep(b); // the register is written without the row, the mark is not
    aside.release();
    // Before any sweep another tool adds a film to the register: it gets a third text.
    otherWrites(b);
    const after = b.state();
    const notes = await sweep(b.t.root);
    assert.equal(notes.length, 1, 'one folder waits for a decision');
    assert.ok(notes[0].beslut);
    assert.deepEqual(waiting(b.t.root), notes, 'kept where the studio reads it (GET /api/lager)');
    assert.ok(notes[0].text.includes(held) && notes[0].text.includes('ett-register.json') && /Inget har lagts tillbaka/.test(notes[0].text), `named plainly: ${notes[0].text}`);
    assert.ok(notes[0].text.includes(b.unit('giv-a')), 'it names the step held in the folder');
    assert.match(notes[0].text, /Skriv inte tillbaka loggens hela texter/, 'and its advice never writes over what came later');
    assert.deepEqual(b.state(), after, 'nothing was put back: what the other wrote stands');
    assert.ok(!b.t.there(`${b.unit('giv-a')}/film.mp4`) && b.aside().length === 1 && existsSync(path.join(base, held, LOG)), 'the files and the log stay aside');
    // The next deletion that sweeps says it in its answer, too, and writes no register itself.
    const r = await radera(b.t.root, b.unit('giv-b'), {andra: true, vem: VEM});
    assert.equal(r.vagrat, null);
    assert.ok(r.vantar?.some(v => v.beslut && v.text.includes(held)), 'the deletion that swept names the folder, as one that waits for a decision');
    assert.deepEqual(b.state(), after, 'and what the other wrote still stands');
    // Once the folder is put right by hand, the studio no longer shows it.
    rmSync(path.join(base, held), {recursive: true, force: true});
    assert.deepEqual(waiting(b.t.root), [], 'a solved folder is no longer named');
  } finally { b.t.done(); }
});

test('another process deletes while the sweep runs: each of its deletions goes through, the stopped one\'s step among them, and nothing is left half or aside', async () => {
  const others = ['c-0', 'c-1', 'c-2', 'c-3', 'c-4', 'c-5'];
  for (let round = 0; round < 4; round++) {
    const b = units(['giv-a', 'giv-b', ...others]);
    try {
      const before = b.state();
      killedAt(b, STOPS.step);
      // The other: a node process of its own that deletes the stopped deletion's step and six more in a row, each under the
      // deletion's lock, each sweeping first. Whichever sweep puts the stopped one's files back, they are back whole
      // before the step is taken again.
      const script = path.join(b.t.root, 'raderar.mjs');
      writeFileSync(script, [
        'const [remove, root, ...units] = process.argv.slice(2);', 'const {radera} = await import(remove);',
        "process.stdout.write('klar\\n');",
        "for (const unit of units) { const r = await radera(root, unit, {andra: true, vem: 'en annan process (lager.test)'}); if (r.vagrat || r.fel) { console.error(r.vagrat ?? r.fel); process.exit(1); } }",
      ].join('\n'));
      const other = spawn(process.execPath, [script, new URL('../radera.ts', import.meta.url).href, b.t.root, ...['giv-a', ...others].map(b.unit)], {stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true});
      const exited = new Promise<number | null>(done => other.on('exit', done));
      await new Promise<void>(ready => other.stdout.on('data', d => { if (String(d).includes('klar')) ready(); }));
      await new Promise(done => setTimeout(done, round * 40)); // the sweep a little later each round
      const notes = await sweep(b.t.root);
      assert.equal(await exited, 0, `round ${round}: the other deleted every step`);
      assert.deepEqual(notes, [], `round ${round}: nothing waits`);
      assert.ok(b.whole('giv-b'), `round ${round}: the untouched step stands`);
      for (const id of ['giv-a', ...others]) assert.ok(!b.t.there(b.unit(id)), `round ${round}: ${id} is gone, every file of it`);
      assert.deepEqual(b.state(), before, `round ${round}: every register as it was`);
      assert.deepEqual([b.receipts().length, b.leftAside()], [others.length + 1, []], `round ${round}: one receipt per deletion, nothing left aside`);
    } finally { b.t.done(); }
  }
});

test('a sweep that can put a stopped step back only halfway moves no file back and keeps the log; the next one finishes it', async () => {
  const b = units();
  try {
    const base = path.join(b.t.root, HOLD), before = b.state();
    const {aside, name: held} = stoppedInStep(b);
    aside.release();
    const after = b.state();
    assert.deepEqual(b.rows(), ['giv-b'], 'the step had written the register');
    // The register cannot take its text back this time (a reader holds it): the replay stops there.
    const notes = await heldWhile((from, to) => from.endsWith('.tmp') && TMP(to, 'domen/ett-register.json'), () => sweep(b.t.root));
    assert.ok(notes.length === 1 && !notes[0].beslut && /delvis/.test(notes[0].text), `said: ${notes[0]?.text}`);
    assert.deepEqual(b.state(), after, 'what the step wrote stands');
    assert.ok(!b.t.there(`${b.unit('giv-a')}/film.mp4`) && existsSync(path.join(base, held, LOG)), 'no file moved back, the log kept');
    assert.deepEqual(await sweep(b.t.root), [], 'the next sweep finishes');
    assert.deepEqual(waiting(b.t.root), [], 'and nothing waits any longer where the studio reads it');
    assert.deepEqual(b.state(), before);
    assert.ok(b.whole('giv-a'), 'the files are back');
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('a step put back whole leaves no log: a file that could not move back afterwards is said in a receipt, and simply moved back by the next sweep', async () => {
  const b = units();
  try {
    const before = b.state();
    // The mark cannot be written, so the step is put back whole; the film then cannot leave the folder aside for its place.
    await heldWhile((from, to) => (from.endsWith('.tmp') && TMP(to, MARK)) || (from.includes('.runtime/raderas/') && from.endsWith('/giv-a/film.mp4')),
      () => assert.rejects(radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}), /kom inte tillbaka/));
    const [held] = b.aside();
    assert.ok(held && !b.held(held, LOG) && !b.held(held, 'registren-har-slappt'), 'the folder holds the file, and no log and no mark');
    assert.deepEqual(b.state(), before, 'every register as it was');
    assert.ok(b.t.there(`${b.unit('giv-a')}/film.json`) && !b.t.there(`${b.unit('giv-a')}/film.mp4`), 'the other file is back, the held one is not');
    const receipt = b.receipt();
    assert.ok(/Inget är raderat/.test(receipt.error ?? '') && receipt.error!.includes(held) && !receipt.raderat.length, 'the receipt says that nothing was deleted and where the file lies');
    assert.deepEqual([receipt.filer, receipt.atSidan, receipt.tillbaka], [[], {mapp: `.runtime/raderas/${held}`, filer: [`${b.unit('giv-a')}/film.mp4`]}, [`${b.unit('giv-a')}/film.json`]], 'no file went: one lies aside, the other came back');
    assert.deepEqual(await sweep(b.t.root), [], 'a folder with no step: nothing waits');
    assert.ok(b.whole('giv-a'), 'the file is back');
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('an undo that cannot put a text back: the files stay aside, the error says why, and they come back only once the registers are whole', async () => {
  const b = units();
  try {
    const before = b.state();
    const {aside, step} = stoppedInStep(b); // the step has written the register without the row
    // The mark cannot be written, and the undo cannot put the register back: the step says which text stands written, the
    // files stay aside, and the next sweep puts the texts back from the step's log before it moves a file.
    const failed = await heldWhile((from, to) => from.endsWith('.tmp') && (TMP(to, MARK) || TMP(to, 'domen/ett-register.json')), async () => {
      try { step.put(aside.mark, MARK_TEXT); return null; } catch (error) { return step.undo(error); }
    });
    aside.release();
    assert.ok(failed instanceof HalfUndone && /kunde inte läggas tillbaka/.test(failed.message) && failed.message.includes('ett-register.json'), String(failed));
    assert.deepEqual(b.rows(), ['giv-b'], 'the register stands written');
    assert.ok(!b.t.there(`${b.unit('giv-a')}/film.mp4`) && b.aside().length === 1 && b.held(b.aside()[0], LOG), 'the files wait aside, with the step\'s log');
    assert.deepEqual(await sweep(b.t.root), []);
    assert.deepEqual(b.state(), before, 'the sweep put every register back from the log');
    assert.ok(b.whole('giv-a'), 'and then the files');
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('after the mark is written nothing is moved back: the proof and its originals in the slask stay gone, and the receipt says what failed', async () => {
  const t = sandbox();
  try {
    t.put(`domen/prov/prov-x/a.png`, 'a still'); t.put(`domen/prov/prov-x/proof.json`, '{"title":"Prov X"}');
    const original = t.put('slask/studion/granska/prov-x/b.mp4', 'a paid original');
    // The folder aside, with the proof and its originals in it, cannot be deleted.
    const rm = fs.rmSync;
    fs.rmSync = ((p: fs.PathLike, o?: fs.RmOptions) => { if (String(p).replace(/\\/g, '/').includes('.runtime/raderas/') && o?.recursive) throw Object.assign(new Error('EBUSY: resource busy or locked, rmdir'), {code: 'EBUSY'}); return rm(p, o); }) as typeof fs.rmSync;
    syncBuiltinESMExports();
    let r;
    try { r = await radera(t.root, `domen/prov/prov-x`, {andra: true, vem: VEM}); }
    finally { fs.rmSync = rm; syncBuiltinESMExports(); }
    assert.equal(r.vagrat, null);
    assert.match(r.fel ?? '', /nästa radering/, 'the answer says what failed');
    assert.ok(!t.there(original) && !t.there(`domen/prov/prov-x/a.png`), 'nothing came back');
    const kvitton = readdirSync(path.join(t.root, '.runtime/cleanup'));
    assert.match(t.text(`.runtime/cleanup/${kvitton[0]}`), /nästa radering/, 'and so does the receipt');
    await sweep(t.root);
    assert.deepEqual(readdirSync(path.join(t.root, HOLD)), [], 'the sweep took the leftover');
    assert.ok(!t.there(original), 'and still nothing came back');
  } finally { t.done(); }
});

test('a finished deletion\'s leftover folder is deleted although another folder waits; one whose mark a living step wrote is kept', async () => {
  const b = units();
  try {
    const root = b.t.root, base = path.join(root, HOLD);
    // A folder that waits for a decision, and a finished deletion's leftover: marked, its owner gone.
    stoppedInStep(b).aside.release();
    otherWrites(b);
    const done = setAside(b.t.root, base, [b.t.put(`scenen/media/rooms/gammal.jpg`, 'a room that went')]);
    writeFileSync(done.mark, MARK_TEXT); done.release();
    assert.equal((await sweep(root)).length, 1, 'the waiting folder is named');
    assert.ok(!existsSync(done.dir), 'the finished deletion\'s leftover is deleted all the same');
    assert.equal(b.aside().length, 1, 'and the waiting folder stays');
    // A living deletion's step has marked another folder: kept.
    const living = setAside(b.t.root, base, [b.t.put(`scenen/media/rooms/a.jpg`, 'a')]), other = setAside(b.t.root, base, [b.t.put(`scenen/media/rooms/b.jpg`, 'b')]);
    textStep(living.log).put(other.mark, MARK_TEXT); other.release();
    await sweep(root);
    assert.ok(existsSync(other.dir), 'its mark belongs to a step that is not done: kept');
    // Once that step's owner is gone, its step is put back (the mark goes), and both folders' files come back.
    living.release();
    await sweep(root);
    assert.ok(b.t.there(`scenen/media/rooms/a.jpg`) && b.t.there(`scenen/media/rooms/b.jpg`));
  } finally { b.t.done(); }
});

test('a folder aside whose owner is gone is put right although its process id lives on in another process', async () => {
  const t = sandbox();
  try {
    const file = t.put('scenen/media/rooms/hall.jpg', 'a room'), base = path.join(t.root, HOLD);
    // Moved aside by an "owner" whose id is this living process, which then lets the folder go as a dead one would.
    const aside = setAside(t.root, base, [file]);
    aside.release();
    assert.ok(!t.there(file));
    await sweep(t.root);
    assert.ok(t.there(file), 'the lock, not the process id, tells that the owner is gone: the file is back');
    assert.deepEqual(readdirSync(base), []);
  } finally { t.done(); }
});

test('a file whose place was taken while it lay aside is never written over: the sweep says it as a thing that waits for his decision, where the studio reads it and in the next deletion\'s answer', async () => {
  const b = units();
  try {
    const root = b.t.root, film = `${b.unit('giv-a')}/film.mp4`;
    killedAt(b, STOPS.step); // every file of giv-a aside, the mark never written
    const [held] = b.aside(), old = path.join(root, HOLD, held, 'filer', film);
    // Before any sweep a new film is made where the old one lay.
    writeFileSync(path.join(root, film), 'a new film');
    const notes = await sweep(root);
    assert.equal(notes.length, 1, 'the folder is named');
    assert.ok(notes[0].beslut, 'as one that waits for a decision');
    assert.ok(notes[0].text.includes(film) && notes[0].text.includes(held) && /något nytt på samma plats/.test(notes[0].text) && /Inget är överskrivet/.test(notes[0].text), `what lies aside, where, and why: ${notes[0].text}`);
    assert.deepEqual([b.t.text(film), readFileSync(old, 'utf8')], ['a new film', 'a film'], 'the new file stands, and the old one lies whole aside');
    assert.ok(b.t.there(`${b.unit('giv-a')}/film.json`), 'the file whose place was free is back');
    assert.deepEqual(waiting(root), notes, 'kept where the studio reads it (GET /api/lager)');
    assert.deepEqual(await sweep(root), notes, 'and said again by every sweep until it is decided');
    const r = await radera(root, b.unit('giv-b'), {andra: true, vem: VEM});
    assert.equal(r.vagrat, null);
    assert.ok(r.vantar?.some(v => v.beslut && v.text.includes(film)), 'the next deletion\'s answer says it too');
    assert.deepEqual([b.t.text(film), readFileSync(old, 'utf8')], ['a new film', 'a film'], 'and still nothing is written over');
    // He decides for the old one: the new file is taken away, and the next sweep puts the old one back.
    rmSync(path.join(root, film));
    assert.deepEqual(await sweep(root), []);
    assert.ok(b.whole('giv-a'), 'the old file is back in its place');
    assert.deepEqual([b.leftAside(), waiting(root)], [[], []], 'nothing is left aside, and nothing waits');
  } finally { b.t.done(); }
});

test('a move aside that fails and cannot put a file back leaves a receipt: nothing deleted, which file lies aside and where, and which came back', async () => {
  const b = units();
  try {
    const before = b.state(), still = b.t.put(`${b.unit('giv-a')}/bild.png`, 'a still'), [record, film] = b.of('giv-a');
    // The film is held, so the move aside stops at it; of the two files already aside, the record cannot come back.
    await heldWhile(from => from.endsWith('/giv-a/film.mp4') || (from.includes('.runtime/raderas/') && from.endsWith('/giv-a/film.json')),
      () => assert.rejects(radera(b.t.root, b.unit('giv-a'), {andra: true, vem: VEM}), /kom inte tillbaka/));
    const [held] = b.aside();
    assert.ok(b.t.there(still) && b.t.there(film) && !b.t.there(record) && b.held(held, `filer/${record}`), 'the record lies aside, the two others in their place');
    assert.equal(b.receipts().length, 1, 'the failed deletion has its receipt');
    const receipt = b.receipt();
    assert.deepEqual([receipt.raderat, receipt.filer], [[], []], 'nothing was deleted, no file went');
    assert.deepEqual(receipt.atSidan, {mapp: `.runtime/raderas/${held}`, filer: [record]}, 'which file lies aside, and where');
    assert.deepEqual(receipt.tillbaka, [still], 'and which came back');
    assert.match(receipt.error ?? '', /EBUSY.*Inget är raderat/, 'with what went wrong');
    assert.deepEqual(b.state(), before, 'every register as it was');
    assert.deepEqual(await sweep(b.t.root), [], 'the next sweep puts the record back');
    assert.ok(b.whole('giv-a') && b.t.there(still));
    assert.deepEqual(b.leftAside(), []);
  } finally { b.t.done(); }
});

test('two deletions in the same millisecond leave a receipt each: no receipt is written over', async () => {
  const b = units();
  try {
    const now = Date.now();
    for (const id of ['giv-a', 'giv-b']) assert.equal((await radera(b.t.root, b.unit(id), {andra: true, now, vem: VEM})).vagrat, null, id);
    const receipts = b.receipts().map(name => ({name, ...JSON.parse(b.t.text(`.runtime/cleanup/${name}`)) as {at: string; raderat: string[]}}));
    assert.deepEqual(receipts.map(r => r.raderat), [[b.unit('giv-a')], [b.unit('giv-b')]], 'one receipt for each, in the order they went');
    assert.deepEqual(receipts.map(r => r.at), [new Date(now).toISOString(), new Date(now).toISOString()], 'both at the same millisecond');
    for (const r of receipts) assert.ok(r.name.startsWith(r.at.replace(/[:.]/g, '-')) && r.name.endsWith('-raderat.json'), `${r.name} is named by its time, so the receipts sort by it`);
  } finally { b.t.done(); }
});

test('a card in Beslut that names a file by its short name alone refuses; a bare short word does not', async () => {
  const t = sandbox();
  try {
    const room = t.put('scenen/media/rooms/a.png', 'a room'), table = t.put('scenen/media/rooms/bord.png', 'a table');
    t.put('domen/beslut.json', JSON.stringify({schemaVersion: 1, decisions: [{id: 'k', question: 'Ska a.png bort? Och hur ska vi göra med bord och banana.png?'}]}));
    const f = fraga(t.root, room);
    assert.equal(f.niva, 'vagras', 'a.png is a file name, short as it is');
    assert.match(f.vagras ?? '', /Beslut/);
    assert.match((await radera(t.root, room, {andra: true, vem: VEM})).vagrat ?? '', /Beslut/);
    assert.ok(t.there(room), 'the file the card asks about stays');
    assert.equal(fraga(t.root, table).niva, 'skyddad', 'the card says "bord", a plain word, and not bord.png: no refusal');
    assert.ok(namner(['Ska a.png bort?'], ['scenen/media/rooms/a.png']) && namner(['x.glb'], ['a/b/x.glb']));
    assert.ok(!namner(['Ska banana.png bort?'], ['scenen/media/rooms/a.png']), 'not inside a longer name');
    assert.ok(!namner(['Ska film bort, eller bord?'], ['a/b/film', 'a/b/bord']), 'a bare short word names nothing');
  } finally { t.done(); }
});

test('who a receipt names: the command line never gives his name, and the studio counts a click as his only from a tab the server itself holds open', () => {
  // The command line: whatever its words, an agent. No flag gives his name, and a name given is kept as the agent's.
  for (const argv of [['x', '--ja'], ['x', '--ja', '--studion'], ['x', '--ja', '--studion', '--vem', JAKOB], ['x', '--ja', '--vem', JAKOB], ['x', '--ja', '--vem', 'jakob'], ['x', '--ja', '--jakob']]) {
    const vem = vemAv(argv, {});
    assert.ok(vem.startsWith(AGENT) && vem !== JAKOB && vem !== AGENTS_SIDA, `${argv.join(' ')}: ${vem}`);
  }
  assert.equal(vemAv(['x', '--ja', '--vem', 'claude-x'], {}), `${AGENT} (claude-x)`);
  // Only the server says whose click it was, to its own child process.
  assert.deepEqual([vemAv(['x', '--ja'], {[STUDIONS_KLICK]: 'jakob'}), vemAv(['x', '--ja'], {[STUDIONS_KLICK]: 'agent'}), vemAv(['x', '--ja'], {[STUDIONS_KLICK]: 'Jakob i studion'})], [JAKOB, AGENTS_SIDA, AGENT]);
  // The server: his click only when the request bears the id of a tab that holds its stream open now. What the request
  // says of itself counts for nothing; a page of an agent (?robot=1, headless Chrome) opens no stream, so it has no tab.
  const tabs = tabRegistry(), tab = {id: '0b7e7a52-1c1f-4a55-9a53-2f6f3f0a9d11', page: '/studio/bibliotek/', send: () => {}};
  assert.equal(klickAv(tab.id, tabs.isOpen), 'agent', 'no tab is open yet');
  tabs.connect(tab);
  assert.equal(klickAv(tab.id, tabs.isOpen), 'jakob', 'an open tab of the studio');
  for (const flik of [undefined, null, '', true, {robot: false}, 'ett-annat-id', [tab.id]]) assert.equal(klickAv(flik, tabs.isOpen), 'agent', `${JSON.stringify(flik)} is no open tab`);
  tabs.disconnect(tab);
  assert.equal(klickAv(tab.id, tabs.isOpen), 'agent', 'a tab that has closed');
});

test('the sweep waits for the deletion\'s lock: while a deletion holds it, the sweep touches nothing aside', async () => {
  const t = sandbox();
  try {
    const file = t.put('scenen/media/rooms/hall.jpg', 'a room');
    setAside(t.root, path.join(t.root, HOLD), [file]).release(); // left aside by an owner that is gone
    let swept: Promise<unknown> = Promise.resolve();
    await withLock(t.root, DELETION_LOCK, async () => {
      swept = sweep(t.root);
      await new Promise(done => setTimeout(done, 250));
      assert.ok(!t.there(file), 'the lock is held: the sweep has not moved the file back');
    });
    assert.deepEqual(await swept, [], 'once the lock is let go the sweep runs');
    assert.ok(t.there(file), 'and the file is back');
  } finally { t.done(); }
});

test('a stopped step is refused whole: a register somebody wrote after the stop keeps the step\'s other register as the step left it', async () => {
  const b = units();
  try {
    const OTHER = 'domen/ett-annat-register.json', film = `${b.unit('giv-a')}/film.mp4`;
    b.t.put(OTHER, '{"films": ["giv-a", "giv-b"]}\n');
    const {aside, step, name: held} = stoppedInStep(b); // the first register is logged and written
    step.put(path.join(b.t.root, OTHER), '{"films": ["giv-b"]}\n'); // then the step's second one; the mark never is
    aside.release();
    otherWrites(b); // somebody writes the first register after the stop
    const after = [...b.state(), b.t.text(OTHER)];
    const notes = await sweep(b.t.root);
    assert.ok(notes.length === 1 && notes[0].beslut && notes[0].text.includes('ett-register.json'), `one folder waits for a decision: ${notes[0]?.text}`);
    assert.deepEqual([...b.state(), b.t.text(OTHER)], after, 'nothing is put back: not the register nobody else wrote, either');
    assert.ok(!b.t.there(film) && b.aside().length === 1 && b.held(held, LOG), 'the files and the log stay aside');
  } finally { b.t.done(); }
});

test('his word counts one way; a date and a note are no pointer', () => {
  const t = sandbox();
  try {
    // Originals in the slask bearing a proof's name wait only while he has not said his word on that proof.
    t.put(`domen/prov/domt/a.png`, 'a still'); t.put('slask/studion/granska/domt/a.mp4', 'an original');
    t.put('slask/studion/granska/utan/b.mp4', 'another'); t.put(`domen/prov/utan/b.png`, 'a still'); t.put(`domen/prov/utan/proof.json`, '{"title": "Provet utan hans ord"}');
    t.put('slask/dockan/granska/inget-prov/c.mp4', 'no proof shows it');
    t.put(`domen/beslut.json`, JSON.stringify({decisions: [{id: 'k', proof: 'domt', answer: {choice: 'bra'}}]}));
    const k = karta(t.root), unit = (id: string) => k.platser.flatMap(p => p.enheter).find(e => e.id === id);
    assert.equal(unit('slask/studion/granska/domt')?.dom, 'domt', 'an answered card is his word');
    assert.equal(unit(`domen/prov/domt`)?.dom, 'domt');
    assert.equal(unit('slask/studion/granska/utan')?.dom, 'utan');
    assert.deepEqual([unit(`domen/prov/utan`)?.dom, unit(`domen/prov/utan`)?.namn], ['utan', 'Provet utan hans ord'], 'a proof is named by its description');
    assert.deepEqual(unit(`domen/prov/utan`)?.anvands.map(a => a.text), ['Granska visar det'], 'and Granska shows every proof');
    assert.equal(unit('slask/dockan/granska/inget-prov')?.utanProv, true);
    assert.equal(k.totalt.vantar, 3, 'what waits: the proof utan, its originals and the folder no proof shows');
    // Originals that wait, and a person's pictures, ask for his second click.
    const person = t.put(`${PE}/bilder/anna/1-portratt.jpg`, 'a person');
    for (const id of ['slask/studion/granska/utan', 'slask/dockan/granska/inget-prov', path.posix.dirname(person)]) assert.equal(fraga(t.root, id).niva, 'skyddad', id);
    assert.deepEqual(namnFor('slask/dockan/2026-11-26'), [], 'a date names nothing');
    t.put(`scenen/rum.json`, JSON.stringify({rooms: [{id: 'x', source: 'runs/a/scene-assets/x.png', file: 'media/finns-inte.png'}]}));
    assert.deepEqual(saknas(t.root).map(s => s.sokvag), ['scenen/media/finns-inte.png'], 'a path inside a longer one is no pointer');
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

test('a folder aside that belongs to another checkout is never put back from here: nothing is moved or written outside this checkout, and the sweep says so', async () => {
  // As when .runtime/ is copied with a checkout, or the checkout's folder has been moved: the folder's note of its root
  // (vem.json) and its step's log name paths of the other checkout.
  const here = sandbox(), other = sandbox();
  try {
    const base = path.join(here.root, HOLD), file = here.put('scenen/media/rooms/hall.jpg', 'a room');
    const aside = setAside(here.root, base, [file]);
    writeFileSync(path.join(aside.dir, 'vem.json'), JSON.stringify({pid: 1, root: other.root}) + '\n');
    aside.release();
    const notes = await sweep(here.root);
    assert.ok(!other.there(file), 'the file is not moved into the other checkout');
    assert.ok(existsSync(path.join(aside.dir, 'filer', file)), 'it stays aside');
    assert.equal(notes.length, 1); assert.equal(notes[0].beslut, true); assert.match(notes[0].text, /annan utcheckning/);
    rmSync(aside.dir, {recursive: true, force: true});
    // A step's log that names a file outside this checkout: its text is not put back there.
    const register = other.put('domen/ett-register.json', 'det stoppade steget skrev detta');
    const second = setAside(here.root, base, [here.put('scenen/media/rooms/sal.jpg', 'another room')]);
    const {createHash} = await import('node:crypto');
    writeFileSync(second.log, JSON.stringify({file: path.join(other.root, register), before: 'texten före steget', after: createHash('sha256').update('det stoppade steget skrev detta').digest('hex')}) + '\n');
    second.release();
    const again = await sweep(here.root);
    assert.equal(other.text(register), 'det stoppade steget skrev detta', 'the other checkout\'s register is not written');
    assert.ok(!here.there('scenen/media/rooms/sal.jpg') && existsSync(path.join(second.dir, 'filer', 'scenen/media/rooms/sal.jpg')), 'and the files stay aside');
    assert.equal(again.length, 1); assert.equal(again[0].beslut, true); assert.match(again[0].text, /utanför den här utcheckningen/);
  } finally { here.done(); other.done(); }
});
