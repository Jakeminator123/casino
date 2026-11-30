// Skyddar: personer – rutor ur filmen av livebordet (riktiga dealrar) skrivs bara inne i live-bj/rutor/, aldrig i
// slasken där ett prov eller den externa domaren kan ta dem. Var en film ligger avgörs av dess verkliga plats på disken
// (domen/domare/underlag.ts plan och kortet-mot-dockan.ts, med lagret/may-leave.ts): en junction, en länk eller en hård
// länk från slask/ till filmen, och en --ut som är skriven inne i live-bj/rutor/ men leder ut därifrån, vägras innan
// något läses. Allt här är låtsasfiler i en tillfällig mapp: ingen riktig film öppnas, ingen Python och ingen FFmpeg startas.
// Run: node --test domen/tester/underlag.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {linkSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {plan} from '../domare/underlag.ts';

type T = {after(fn: () => void): void};
/** A made-up repo: a proof with a film and a picture, and "the live film" (a line of text) with the frames' folder. */
function repo(t: T) {
  const base = mkdtempSync(path.join(tmpdir(), 'underlag-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  const put = (rel: string, text = 'x') => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, text); return f; };
  put('domen/prov/p/a.mp4', 'dockans film'); put('domen/prov/p/b.png', 'en bild');
  const live = put('live-bj/video/kalla.mp4', 'filmen av livebordet');
  mkdirSync(path.join(root, 'live-bj/rutor'), {recursive: true}); mkdirSync(path.join(root, 'slask'), {recursive: true});
  return {base, root, put, live, at: (rel: string) => path.join(root, rel)};
}
const refused = (p: ReturnType<typeof plan>, pattern: RegExp, why: string) => { assert.ok(p.why !== null, `${why}: refused`); assert.match(p.why!, pattern, why); };

test('a proof of our own is read at its real paths, and its material goes to the slask', t => {
  const {root, at} = repo(t);
  const p = plan(at('domen/prov/p'), {}, root);
  assert.equal(p.why, null);
  if (p.why !== null) return;
  assert.equal(p.proofName, 'p');
  assert.equal(p.out, at('slask/domen/domare/p'));
  assert.deepEqual(p.sources.map(s => s.real), ['a.mp4', 'b.png'].map(n => realpathSync.native(at(`domen/prov/p/${n}`))));
});

test('the live film is refused without --ut in live-bj/rutor/, also through a junction, a hard link or a proof folder', t => {
  const {root, at, live, put} = repo(t);
  refused(plan(live, {}, root), /live-bj.*live-bj\/rutor/, 'the film where it lies');
  symlinkSync(at('live-bj/video'), at('slask/j'), 'junction');
  refused(plan(at('slask/j/kalla.mp4'), {}, root), /live-bj/, 'through a junction in the slask (the written path never names live-bj)');
  mkdirSync(at('slask/h'), {recursive: true}); linkSync(live, at('slask/h/film.mp4'));
  refused(plan(at('slask/h/film.mp4'), {}, root), /hård länk/, 'a hard link: a second name of the film');
  put('slask/x/granska/q/prov/a.png', 'en bild'); linkSync(live, at('slask/x/granska/q/prov/b.mp4'));
  refused(plan(at('slask/x/granska/q/prov'), {}, root), /b\.mp4.*hård länk/, 'a proof folder with the film in it');
  refused(plan(at('slask/j/kalla.mp4'), {ut: at('slask/domen/domare/kalla')}, root), /live-bj\/rutor/, 'and an --ut in the slask');
});

test('the live film is read with an --ut that really lies inside live-bj/rutor/, never one that leads out of it', t => {
  const {root, at, live} = repo(t);
  const p = plan(at('live-bj/video/kalla.mp4'), {ut: at('live-bj/rutor/domaren/kalla')}, root);
  assert.equal(p.why, null);
  if (p.why === null) assert.deepEqual(p.sources.map(s => s.real), [realpathSync.native(live)]);
  // Written inside live-bj/rutor/, but a junction there leads to the slask.
  mkdirSync(at('slask/ut'), {recursive: true}); symlinkSync(at('slask/ut'), at('live-bj/rutor/ut'), 'junction');
  refused(plan(live, {ut: at('live-bj/rutor/ut/kalla')}, root), /live-bj\/rutor/, 'an --ut whose real place is the slask');
});

test('a file outside the repo cannot show where it is from: it is refused like the live film', t => {
  const {root, base} = repo(t);
  const outside = path.join(base, 'utanfor.mp4'); writeFileSync(outside, 'en film någon annanstans');
  refused(plan(outside, {}, root), /utanför repot.*annan utcheckning/, 'outside the repo');
});

test('the card warning (kortet-mot-dockan.ts) measures only films that really lie in the repo, before it reads anything', t => {
  // The tool itself, run on films in a temporary folder: a junction there leads to them, and their written paths never
  // name live-bj. (FFprobe is named as a program that does not exist: nothing is read whatever the tool decides.)
  const {base} = repo(t), dir = path.join(base, 'filmer');
  mkdirSync(dir); for (const n of ['film.mp4', 'docka.mp4']) writeFileSync(path.join(dir, n), 'ingen film');
  writeFileSync(path.join(dir, 'rorelse.json'), JSON.stringify({fps: 30, frameCount: 0, frames: []}));
  symlinkSync(dir, path.join(base, 'lank'), 'junction');
  const tool = fileURLToPath(new URL('../domare/kortet-mot-dockan.ts', import.meta.url)), at = (n: string) => path.join(base, 'lank', n);
  const r = spawnSync(process.execPath, [tool, at('film.mp4'), '--docka', at('docka.mp4'), '--rorelse', at('rorelse.json'), '--ut', path.join(base, 'ut')],
    {encoding: 'utf8', windowsHide: true, env: {...process.env, FFPROBE: path.join(base, 'finns-inte.exe'), FFMPEG: path.join(base, 'finns-inte.exe')}});
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /film\.mp4 ligger utanför repot/);
});
