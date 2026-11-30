// Skyddar: personer – det enda den hyrda maskinen hos RunPod får är rutor ur vår egen dockfilm. En lista vars bilder
// leder någon annanstans (.., en junction, en hård länk), som ligger där filmens rutor skärs (slask/live-bj/, live-bj/),
// eller som inte kan visa att den är tagen ur en egen film, vägras innan något läses eller skickas
// (live-bj/verktyg/sam_runpod.ts plans). Allt här är låtsasfiler i en tillfällig mapp; inget anrop görs, ingen nyckel
// läses och ingen riktig ruta ur filmen öppnas.
// Run: node --test live-bj/tester/sam-runpod.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {linkSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Halt, plans} from '../verktyg/sam_runpod.ts';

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
