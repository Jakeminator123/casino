// Skyddar: personer – det enda den hyrda maskinen hos RunPod får är rutor ur vår egen dockfilm. En lista vars bilder
// leder någon annanstans (.., en junction, en hård länk), som ligger där filmens rutor skärs (slask/live-bj/, live-bj/),
// eller som inte kan visa att den är tagen ur en egen film, vägras innan något läses eller skickas
// (live-bj/verktyg/sam_runpod.ts plans). Och pengar – en maskin i taget på datorn, varje hyrd maskin i liggarna, och
// dygnstaket räknat över alla ut-mappar (book, closeMachine). Allt här är låtsasfiler i en tillfällig mapp och ett
// låtsaskonto; inget anrop görs, ingen nyckel läses och ingen riktig ruta ur filmen öppnas.
// Run: node --test live-bj/tester/sam-runpod.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Halt, MACHINES, book, closeMachine, type Entry, type Left, type Machine} from '../../filmen/runpod.ts';
import {plans} from '../verktyg/sam_runpod.ts';

type T = {after(fn: () => void): void};
/** A made-up repo: a doll's film and a list of two frames cut from it, the live film, and a "frame of the live film" in three places. */
function repo(t: T) {
  const base = mkdtempSync(path.join(tmpdir(), 'sam-runpod-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  const put = (rel: string, text = 'x') => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, text); return f; };
  const list = (rel: string, more: Record<string, unknown> = {}) => put(rel, JSON.stringify({film: 'docka.mp4', filmFran: 'dockan/inspelningar/docka.mp4', camera: {focalPx: 1000}, pictures: [{picture: 't0000100.png', t: 0.1, box: [0, 0, 1, 1]}, {picture: 't0000200.png', t: 0.2, box: [0, 0, 1, 1]}], ...more}));
  put('dockan/inspelningar/docka.mp4', 'dockans film');
  put('slask/dockan/sam/docka/t0000100.png', 'dockan 1'); put('slask/dockan/sam/docka/t0000200.png', 'dockan 2');
  put('live-bj/video/kalla.mp4', 'filmen av livebordet');
  put('live-bj/rutor/t0000100.png', 'en riktig dealer'); put('live-bj/rutor/t0000200.png', 'en riktig dealer');
  put('slask/live-bj/sam/live/t0000100.png', 'en riktig dealer'); put('slask/live-bj/sam/live/t0000200.png', 'en riktig dealer');
  put('private/t0000100.png', 'hans foto');
  return {base, root, put, list};
}
const halts = (pattern: RegExp) => (error: unknown) => error instanceof Halt && pattern.test(error.message);

test('a list of frames cut from our own doll\'s film is taken, each picture by its real path', t => {
  const {root, list} = repo(t);
  const [plan] = plans([list('slask/dockan/sam/docka/lista.json')], root);
  assert.equal(plan.name, 'docka'); assert.equal(plan.pictures.length, 2);
  assert.deepEqual(plan.pictures.map(p => p.real), ['t0000100.png', 't0000200.png'].map(n => realpathSync.native(path.join(root, 'slask/dockan/sam/docka', n))));
});

test('a picture named with .. or a folder in it is refused: a list names only files beside itself', t => {
  const {root, list} = repo(t);
  for (const picture of ['../../../../live-bj/rutor/t0000100.png', '..\\..\\..\\..\\live-bj\\rutor\\t0000100.png', 'under/t0000100.png', path.join(root, 'live-bj/rutor/t0000100.png'), '../../../../.env.local'])
    assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {pictures: [{picture, t: 0.1, box: [0, 0, 1, 1]}]})], root), halts(/filnamn/), picture);
});

test('a list that lies among the frames of the live film is refused, whatever it says of itself', t => {
  const {root, list} = repo(t);
  // (as the README's run on the live table writes them: slask/live-bj/sam/live/, here with a list that claims a doll's film)
  assert.throws(() => plans([list('slask/live-bj/sam/live/lista.json')], root), halts(/live-bj/));
  assert.throws(() => plans([list('live-bj/rutor/lista.json')], root), halts(/live-bj/));
  assert.throws(() => plans([list('private/lista.json')], root), halts(/private/));
  assert.throws(() => plans([list('dockan/inspelningar/lista.json')], root), halts(/ligger inte under slask/));
});

test('a list whose folder or pictures lead to the frames of the live film through a junction or a hard link is refused', t => {
  const {root, list, put} = repo(t);
  // The whole folder is a junction to the frames: the list is then really a file among them.
  put('live-bj/rutor/lista.json', JSON.stringify({film: 'docka.mp4', filmFran: 'dockan/inspelningar/docka.mp4', camera: {}, pictures: [{picture: 't0000100.png', t: 0.1, box: []}]}));
  symlinkSync(path.join(root, 'live-bj/rutor'), path.join(root, 'slask/dockan/sam/lank'), 'junction');
  assert.throws(() => plans([path.join(root, 'slask/dockan/sam/lank/lista.json')], root), halts(/live-bj/));
  // One picture is a second name of a frame of the live film.
  linkSync(path.join(root, 'live-bj/rutor/t0000200.png'), path.join(root, 'slask/dockan/sam/docka/t0000300.png'));
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {pictures: [{picture: 't0000300.png', t: 0.3, box: []}]})], root), halts(/hård länk/));
});

test('a list must show the film it is cut from, and that film must be one of our own', t => {
  const {root, list, put} = repo(t);
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {film: 'kalla.mp4'})], root), halts(/livebordets film/));
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {filmFran: undefined})], root), halts(/säger inte vilken film/), 'a list written before the rule');
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {filmFran: 'live-bj/video/kalla.mp4'})], root), halts(/live-bj/));
  // A copy of the live film under another name, where the measuring keeps its work: still among what never leaves.
  put('slask/live-bj/klipp.mp4', 'filmen av livebordet');
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {film: 'klipp.mp4', filmFran: 'slask/live-bj/klipp.mp4'})], root), halts(/live-bj/));
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {filmFran: '../utanfor.mp4'})], root), halts(/utanför|finns inte/));
  assert.throws(() => plans([list('slask/dockan/sam/docka/lista.json', {filmFran: 'dockan/inspelningar/borta.mp4'})], root), halts(/finns inte/));
});

// ── Money: the ledger of hired machines ─────────────────────────────────────────
// (no call to RunPod: a made-up account whose order takes a moment, as RunPod's does)

const CAPS = {perHourMax: 0.35, minutesMax: 90, usdMax: 3};
/** A made-up RunPod account: the machines on it. hire() is kor's order as it reaches the account: the account's list (no second machine of this tool's), then the machine, a moment later. */
function account() {
  const machines: Entry[] = [];
  const hire = async (): Promise<Entry> => {
    if (machines.some(m => !m.ended)) throw new Halt('En maskin från det här verktyget finns redan på kontot.');
    await new Promise(r => setTimeout(r, 150));
    const n = machines.length + 1, entry = {id: `pod-${n}`, name: `casino-sam-prov-${n}`, gpu: 'NVIDIA GeForce RTX 3070', cloud: 'COMMUNITY', perHour: 0.3, created: new Date().toISOString()};
    machines.push(entry);
    return entry;
  };
  return {machines, hire};
}
/** A made-up checkout: its root (the home of the computer's ledger) and a run folder in its slask. */
function home(t: T) {
  const base = mkdtempSync(path.join(tmpdir(), 'sam-runpod-pengar-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  mkdirSync(path.join(root, 'filmen'), {recursive: true});
  // (his switch for hired machines, on: filmen/runpod.ts mandateOf reads it before anything is booked)
  writeFileSync(path.join(root, 'filmen/fullmakt.json'), JSON.stringify({runpod: {enabled: true, maxPerHour: 0.75}}));
  return {root, out: path.join(root, 'slask/dockan/sam/korning'), other: path.join(root, 'slask/dockan/sam/annan')};
}
const read = (file: string) => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).pods : [];
/** The run folder's ledger, and the computer's (every folder's machines, where the day is counted). */
const rows = (out: string): Entry[] => read(path.join(out, 'liggare.json'));
const machines = (root: string): Machine[] => read(path.join(root, MACHINES));
const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
/** A closed machine of some earlier run, h hours ago, that cost usd. */
const earlier = (id: string, h: number, usd: number, ut: string): Machine => ({id, name: `casino-sam-prov-${id}`, gpu: 'RTX', cloud: 'COMMUNITY', perHour: 0.3, created: hoursAgo(h), ended: hoursAgo(h - 0.5), minutes: 30, usd, how: 'klar', ut});
const lay = (root: string, list: Machine[]) => { mkdirSync(path.dirname(path.join(root, MACHINES)), {recursive: true}); writeFileSync(path.join(root, MACHINES), JSON.stringify({about: 'prov', pods: list})); };

test('two runs at once hire one machine, and the ledger keeps a row for every machine hired', async t => {
  const {root, out} = home(t), acc = account();
  const runs = await Promise.allSettled([book(root, out, CAPS, acc.hire), book(root, out, CAPS, acc.hire)]);
  assert.equal(acc.machines.length, 1, 'one machine on the account, not two');
  assert.deepEqual(runs.map(r => r.status).sort(), ['fulfilled', 'rejected'], 'the second run is refused');
  assert.deepEqual(rows(out).map(r => r.id), acc.machines.map(m => m.id), 'and no machine hired is missing from the ledger');
  assert.deepEqual(machines(root).map(r => [r.id, r.ut]), [['pod-1', path.resolve(out)]], 'nor from the computer\'s');
});

test('a machine left open stops a run in any folder until it is closed; two closers at once write one end in both ledgers', async t => {
  const {root, out, other} = home(t), acc = account();
  await book(root, out, CAPS, acc.hire);
  let asked = 0;
  await assert.rejects(book(root, other, CAPS, async () => { asked++; return null; }), halts(/inte stängd.*pod-1/), 'another folder\'s run is refused too');
  assert.equal(asked, 0, 'before the account is asked');
  // The run's own close and its guard's, at the same moment (the machine is gone at RunPod).
  acc.machines[0].ended = new Date().toISOString();
  await Promise.all([closeMachine(root, out, 'pod-1', 'klar'), closeMachine(root, out, 'pod-1', 'vakten')]);
  const [own] = rows(out), [all] = machines(root);
  assert.ok(own.ended && typeof own.usd === 'number', 'closed in the folder\'s ledger');
  assert.deepEqual([all.ended, all.minutes, all.usd, all.how], [own.ended, own.minutes, own.usd, own.how], 'with the same end in the computer\'s');
  const {entry} = await book(root, other, CAPS, acc.hire);
  assert.equal(entry?.id, 'pod-2', 'and the next run hires');
  assert.deepEqual(machines(root).map(m => m.id), ['pod-1', 'pod-2'], 'every machine of the computer in its ledger');
});

test('the day\'s cap is counted over every folder of the computer: 50 USD within 24 hours (AGENTS.md rule 1)', async t => {
  const {root, out} = home(t), elsewhere = path.join(root, 'slask/dockan/sam/forr');
  // Yesterday's 40 USD is out of the day; 48.5 USD two hours ago, in another folder, is in it.
  lay(root, [earlier('gammal', 25, 40, elsewhere), earlier('i-dag', 2, 48.5, elsewhere)]);
  const seen: Left[] = [];
  await book(root, out, CAPS, async left => { seen.push(left); return null; });
  assert.equal(seen[0].dayUsd, 48.5);
  assert.equal(seen[0].leftUsd, 1.5, 'what is left of the day, not of the folder\'s 3 USD');
  // At the cap: refused before the account is asked.
  lay(root, [earlier('i-dag', 2, 48.5, elsewhere), earlier('nyss', 1, 1.5, elsewhere)]);
  await assert.rejects(book(root, out, CAPS, async left => { seen.push(left); return null; }), halts(/Dygnets tak/));
  assert.equal(seen.length, 1, 'no second ask');
});

test('a ledger that cannot be read stops the run: it is never taken for an empty one', async t => {
  const {root, out} = home(t);
  let asked = 0;
  mkdirSync(path.dirname(path.join(root, MACHINES)), {recursive: true}); writeFileSync(path.join(root, MACHINES), '{"pods": [{"id": "pod-1"');
  await assert.rejects(book(root, out, CAPS, async () => { asked++; return null; }), halts(/ingen giltig JSON/));
  lay(root, []); mkdirSync(out, {recursive: true}); writeFileSync(path.join(out, 'liggare.json'), '{"about": "ingen lista"}');
  await assert.rejects(book(root, out, CAPS, async () => { asked++; return null; }), halts(/ingen lista pods/));
  assert.equal(asked, 0, 'and the account is never asked');
});
