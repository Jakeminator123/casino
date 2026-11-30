// Skyddar: personer – publiceringsskyddet för allt som skickas till en tjänst på nätet (lagret/may-leave.ts): en fil får
// lämna datorn bara när den VERKLIGEN ligger under det verktyget får skicka. En länk, en junction, en hård länk eller en
// väg med .. som leder till filmen av riktiga dealrar (live-bj/) eller hans egna foton (private/) vägras innan något läses.
// Allt här är låtsasfiler i en tillfällig mapp; ingen riktig ruta ur filmen öppnas.
// Run: node --test lagret/tester/may-leave.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {linkSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {mayLeave, reallyUnder} from '../may-leave.ts';

/** A made-up repo: a proof, the judge's material, a "frame of the film" and one of "his photos" (all a few bytes of text). */
function repo(t: {after(fn: () => void): void}) {
  const base = mkdtempSync(path.join(tmpdir(), 'may-leave-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  const put = (rel: string, text = 'x') => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, text); return f; };
  put('domen/prov/p/a.png'); put('slask/domen/domare/p/blad-01.png');
  put('live-bj/rutor/ruta.png', 'en riktig dealer'); put('private/foto.jpg', 'hans foto'); put('slask/live-bj/sam/live/t100.png', 'en ruta ur filmen');
  put('.env.local', 'NYCKEL=hemlig'); put('filmen/fullmakt.json', '{}');
  writeFileSync(path.join(base, 'utanfor.png'), 'utanför repot');
  return {base, root, put};
}
const UNDER = ['domen/prov', 'slask'];

test('a file that really lies under what may be sent is let through, by its real path', t => {
  const {root} = repo(t);
  const ok = mayLeave(path.join(root, 'slask/domen/domare/p/blad-01.png'), root, UNDER);
  assert.equal(ok.why, null);
  assert.equal(ok.real, realpathSync.native(path.join(root, 'slask/domen/domare/p/blad-01.png')));
  assert.equal(mayLeave(path.join(root, 'domen/prov/p/a.png'), root, UNDER).why, null);
});

test('the film of real dealers, his photos, a key file and everything outside what the tool names are refused', t => {
  const {root, base} = repo(t);
  assert.match(mayLeave(path.join(root, 'live-bj/rutor/ruta.png'), root, UNDER).why ?? '', /live-bj/);
  assert.match(mayLeave(path.join(root, 'private/foto.jpg'), root, UNDER).why ?? '', /private/);
  // (the frames cut for the measuring lie in slask/live-bj/: under slask, and still never sent)
  assert.match(mayLeave(path.join(root, 'slask/live-bj/sam/live/t100.png'), root, UNDER).why ?? '', /live-bj/);
  assert.match(mayLeave(path.join(root, '.env.local'), root, ['.']).why ?? '', /nyckelfil/);
  assert.match(mayLeave(path.join(root, 'filmen/fullmakt.json'), root, UNDER).why ?? '', /ligger inte under/);
  assert.match(mayLeave(path.join(base, 'utanfor.png'), root, UNDER).why ?? '', /utanför/);
  assert.match(mayLeave(path.join(root, 'slask/finns-inte.png'), root, UNDER).why ?? '', /finns inte/);
  assert.match(mayLeave(path.join(root, 'slask/domen/domare/p'), root, UNDER).why ?? '', /ingen fil/);
});

test('a path with .. in it is judged by where it ends', t => {
  const {root} = repo(t);
  assert.match(mayLeave(path.join(root, 'slask/domen/domare/p/../../../../live-bj/rutor/ruta.png'), root, UNDER).why ?? '', /live-bj/);
  assert.match(mayLeave(`${root}/domen/prov/p/../../../private/foto.jpg`, root, UNDER).why ?? '', /private/);
  assert.equal(mayLeave(path.join(root, 'slask/domen/../domen/domare/p/blad-01.png'), root, UNDER).why, null, 'one that stays inside is let through');
});

test('a junction or a link under slask/ or a proof that leads into live-bj/ or private/ is refused', t => {
  const {root, base} = repo(t);
  // A folder link ('junction' on Windows, which needs no special right; a plain link to a folder elsewhere).
  symlinkSync(path.join(root, 'live-bj/rutor'), path.join(root, 'slask/domen/domare/p/lank'), 'junction');
  symlinkSync(path.join(root, 'private'), path.join(root, 'domen/prov/p/original'), 'junction');
  symlinkSync(base, path.join(root, 'slask/ut'), 'junction');
  assert.match(mayLeave(path.join(root, 'slask/domen/domare/p/lank/ruta.png'), root, UNDER).why ?? '', /live-bj/);
  assert.match(mayLeave(path.join(root, 'domen/prov/p/original/foto.jpg'), root, UNDER).why ?? '', /private/);
  assert.match(mayLeave(path.join(root, 'slask/ut/utanfor.png'), root, UNDER).why ?? '', /utanför/);
  assert.match(reallyUnder(path.join(root, 'slask/domen/domare/p/lank'), root, UNDER).why ?? '', /live-bj/, 'the folder itself too');
  // A link to a single file: Windows gives the right to make one only to some accounts, so it is tried where it can be made.
  let made = true;
  try { symlinkSync(path.join(root, 'live-bj/rutor/ruta.png'), path.join(root, 'slask/domen/domare/p/blad-02.png'), 'file'); } catch { made = false; }
  if (made) assert.match(mayLeave(path.join(root, 'slask/domen/domare/p/blad-02.png'), root, UNDER).why ?? '', /live-bj/);
  else t.diagnostic('a link to a file could not be made on this account: only the junction is tried');
});

test('a hard link is refused: a second name of a file whose first can lie in live-bj/', t => {
  const {root} = repo(t);
  linkSync(path.join(root, 'live-bj/rutor/ruta.png'), path.join(root, 'slask/domen/domare/p/blad-03.png'));
  assert.match(mayLeave(path.join(root, 'slask/domen/domare/p/blad-03.png'), root, UNDER).why ?? '', /hård länk/);
});
