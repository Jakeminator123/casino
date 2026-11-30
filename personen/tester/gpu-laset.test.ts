// Skyddar: låset för grafikkortet och headless Chrome när personen/ny_dealer.py bygger dockan i Blender (steg 2). Det är samma
// lås som studion/verktyg/se-sidor.ts och dockan/verktyg/titta.ts tar: ett för alla arbetskopior, i huvudkopians slask
// (slask/studion/gpu-och-headless.lock, eller där DEALER_SLASK säger), hållet med puls medan Blender säger hur långt det har
// kommit, övertaget efter 20 minuter utan puls, och aldrig borttaget när en annan körning har tagit över det: då stannar
// steg 2 och stänger Blender. Blender är här ett litet skript som svarar som det riktiga och säger vad det såg av låset;
// repot är en tillfällig huvudkopia med en arbetskopia (git worktree), skrivna för hand. Utan Python hoppas testerna över.
//   node --test personen/tester/gpu-laset.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {lockFor} from '../../studion/verktyg/se-sidor.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = spawnSync(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))'], {stdio: 'ignore', timeout: 60000}).status === 0;
const skip = !hasPython && 'Python 3.12 saknas';

/** Blender as steg 2 runs it, small: it says what it saw of the lock, makes the lock look silent for 25 minutes, says a line
 *  (the work going forward), and sees whether the lock got its pulse; with FALSK_TA_OVER another run takes the lock over first. */
const FAKE = `import json, os, sys, time
from pathlib import Path
las, rapport = Path(os.environ['FALSK_LAS']), {}
rapport['fanns'] = las.exists()
rapport['rad'] = las.read_text(encoding='utf-8').strip() if las.exists() else None
if las.exists():
    gammal = time.time() - 25 * 60
    os.utime(las, (gammal, gammal))
if os.environ.get('FALSK_TA_OVER'):
    las.write_text('en annan körning tog över låset\\n', encoding='utf-8')
    Path(os.environ['FALSK_RAPPORT']).write_text(json.dumps(rapport), encoding='utf-8')
    print('Blender: läser bygg_docka.py', flush=True)
    time.sleep(0.5)
    sys.exit(0)
print('Blender: läser bygg_docka.py', flush=True)
slut = time.time() + 10
while time.time() < slut and las.exists() and time.time() - las.stat().st_mtime > 60:
    time.sleep(0.05)
rapport['pulsad'] = las.exists() and time.time() - las.stat().st_mtime < 60
kon = sys.argv[sys.argv.index('--kon') + 1]
modell = Path('dockan/bygge/modeller/docka') / f'standarddocka_{kon}.glb'
modell.parent.mkdir(parents=True, exist_ok=True)
modell.write_text('x', encoding='utf-8')
print('Blender: klar', flush=True)
Path(os.environ['FALSK_RAPPORT']).write_text(json.dumps(rapport), encoding='utf-8')
`;

/** A main checkout and a worktree of it, as git worktree leaves them, with the command and Vera Holm in the worktree, and Blender as a small script. */
function sandbox() {
  const top = mkdtempSync(path.join(tmpdir(), 'casino-gpu-')), main = path.join(top, 'huvud'), wt = path.join(top, 'wt');
  const put = (file: string, data = 'x') => { mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, data); };
  put(path.join(main, '.git/worktrees/wt/commondir'), '../..\n');
  put(path.join(main, '.git/HEAD'), 'ref: refs/heads/main\n');
  put(path.join(wt, '.git'), `gitdir: ${path.join(main, '.git/worktrees/wt')}\n`);
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json']) {
    if (existsSync(path.join(CASINO, f))) { mkdirSync(path.dirname(path.join(wt, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(wt, f)); }
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(path.join(wt, 'personen/bilder/vera-holm', f));
  put(path.join(wt, 'personen/personer/vera-holm.json'), JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}}));
  const fake = path.join(top, 'blender', 'falsk_blender.py'); put(fake, FAKE);
  let blender: string;
  if (process.platform === 'win32') { blender = path.join(top, 'blender', 'blender.cmd'); put(blender, `@echo off\r\n"${PYTHON}" -X utf8 -I "${fake}" %*\r\n`); }
  else { blender = path.join(top, 'blender', 'blender'); put(blender, `#!/bin/sh\nexec "${PYTHON}" -X utf8 -I "${fake}" "$@"\n`); chmodSync(blender, 0o755); }
  const lock = lockFor(wt, {}), report = path.join(top, 'rapport.json');
  const run = (extra: Record<string, string> = {}) => {
    const env: NodeJS.ProcessEnv = {...process.env, BLENDER_EXE: blender, FALSK_LAS: lock, FALSK_RAPPORT: report, ...extra};
    delete env.DEALER_SLASK;
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--steg', '2'], {cwd: wt, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    return {status: r.status, said: `${r.stdout}${r.stderr}`};
  };
  const seen = () => JSON.parse(readFileSync(report, 'utf8')) as {fanns: boolean; rad: string | null; pulsad?: boolean};
  return {top, main, wt, lock, run, seen, done: () => rmSync(top, {recursive: true, force: true})};
}

test('the lock is the file se-sidor.ts takes: the main checkout\'s slask for the main checkout and for a worktree, and where DEALER_SLASK moves it', {skip}, () => {
  const t = sandbox();
  try {
    const plain = path.join(t.top, 'annat'), slask = path.join(t.top, 'slasken');
    mkdirSync(plain);
    writeFileSync(path.join(t.wt, 'fraga.py'), ['import json, sys', 'from pathlib import Path', "sys.path.insert(0, str(Path('personen').resolve()))", 'from skydd import gpu_laset',
      'miljo = json.loads(sys.argv[1])', 'print(json.dumps([str(gpu_laset(Path(p), miljo)) for p in sys.argv[2:]]))'].join('\n'));
    for (const env of [{}, {DEALER_SLASK: slask}]) {
      const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'fraga.py', JSON.stringify(env), t.main, t.wt, plain], {cwd: t.wt, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
      assert.equal(r.status, 0, r.stderr);
      assert.deepEqual((JSON.parse(r.stdout) as string[]).map(p => path.resolve(p)), [t.main, t.wt, plain].map(p => path.resolve(lockFor(p, env))), JSON.stringify(env));
    }
    assert.equal(path.resolve(lockFor(t.wt, {})), path.resolve(t.main, 'slask/studion/gpu-och-headless.lock'), 'a worktree\'s lock lies in the main checkout');
  } finally { t.done(); }
});

test('steg 2 holds the lock in the main checkout\'s slask while Blender works, gives it its pulse as Blender goes forward, and lets it go after', {skip}, () => {
  const t = sandbox();
  try {
    const r = t.run();
    assert.equal(r.status, 0, r.said);
    const seen = t.seen();
    assert.ok(seen.fanns, `Blender saw the lock at ${t.lock}`);
    assert.match(seen.rad ?? '', /^ny_dealer\.py vera-holm \(Blender, bygg_docka\.py --kon vera\)/);
    assert.equal(seen.pulsad, true, 'the lock got its pulse when Blender said a line, after looking silent for 25 minutes');
    assert.equal(existsSync(t.lock), false, 'the lock is let go');
    assert.equal(existsSync(path.join(t.wt, 'slask/studion/gpu-och-headless.lock')), false, 'no lock of its own in the worktree');
    assert.ok(existsSync(path.join(t.wt, 'dockan/bygge/modeller/docka/standarddocka_vera.glb')));
  } finally { t.done(); }
});

test('a lock with no pulse for 20 minutes is taken over; a run whose lock was taken over stops Blender and leaves the other run\'s lock', {skip}, () => {
  const t = sandbox();
  try {
    mkdirSync(path.dirname(t.lock), {recursive: true});
    writeFileSync(t.lock, 'titta.ts, plats 4, en körning som hängde\n');
    const old = new Date(Date.now() - 21 * 60 * 1000); utimesSync(t.lock, old, old);
    const r = t.run();
    assert.equal(r.status, 0, r.said);
    assert.match(t.seen().rad ?? '', /^ny_dealer\.py vera-holm/, 'the silent lock was taken over');
    assert.equal(existsSync(t.lock), false);
    // Another run takes the lock over while Blender works: the next pulse finds it gone, and steg 2 stops.
    const over = t.run({FALSK_TA_OVER: '1'});
    spawnSync(PYTHON, ['-c', 'import time; time.sleep(1)'], {stdio: 'ignore'});   // (Blender's own process ends on its own)
    assert.notEqual(over.status, 0, over.said);
    assert.match(over.said, /låset för grafikkortet togs över av en annan körning/);
    assert.equal(readFileSync(t.lock, 'utf8').trim(), 'en annan körning tog över låset', 'the other run\'s lock stays');
  } finally { t.done(); }
});
