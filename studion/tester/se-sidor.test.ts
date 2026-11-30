// Skyddar: hans dator – låset för grafikkortet och headless Chrome (studion/verktyg/se-sidor.ts): en körning i taget,
// också mellan arbetskopiorna av samma repo; en körning som arbetar och ger puls behåller låset hur länge den än går;
// och en körning som har tystnat tappar det efter 20 minuter, levande eller ej, så att en som har hängt sig inte stoppar
// alla andra. Allt här är tillfälliga mappar och en låtsasklocka: inget Chrome startas och det riktiga låset rörs inte.
// Run: node --test studion/tester/se-sidor.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {STALE_MS, lockFor, lockLine, mainCheckout, pulseLock, releaseLock, takeLock} from '../verktyg/se-sidor.ts';

type T = {after(fn: () => void): void};
const MIN = 60_000;
/** A clock the test moves: the real time plus what the test has let pass. */
function clock() { const began = Date.now(); let passed = 0; return {now: () => began + passed, pass: (ms: number) => { passed += ms; }}; }
const folder = (t: T) => { const dir = mkdtempSync(path.join(tmpdir(), 'se-sidor-')); t.after(() => rmSync(dir, {recursive: true, force: true})); return dir; };
/** One try at the lock, without waiting: true when it was taken. */
const tryLock = (file: string, line: string, now: () => number) => takeLock(file, line, {now, maxWaitMs: 0, sleep: async () => {}, say: () => {}});

test('a run that works and gives its pulse keeps the lock past 20 minutes; nobody takes it over while it does', async t => {
  const file = path.join(folder(t), 'slask', 'gpu.lock'), c = clock();
  assert.equal(await tryLock(file, 'a', c.now), true);
  for (let minute = 0; minute < 90; minute += 15) {
    c.pass(15 * MIN);
    assert.equal(pulseLock(file, 'a', c.now), true, `still a's after ${minute + 15} minutes of work`);
    c.pass(6 * MIN); // 21 minutes since the lock was taken, 6 since the last pulse
    assert.equal(await tryLock(file, 'b', c.now), false, 'b waits: a works');
    c.pass(-6 * MIN);
  }
  assert.equal(readFileSync(file, 'utf8').trim(), 'a');
  assert.equal(releaseLock(file, 'a'), true);
  assert.equal(await tryLock(file, 'b', c.now), true, 'released: b takes it at once');
});

test('a run that has gone silent loses the lock after 20 minutes, living or not, and is told so by its next pulse', async t => {
  const file = path.join(folder(t), 'gpu.lock'), c = clock();
  assert.equal(await tryLock(file, 'a', c.now), true);
  c.pass(5 * MIN); assert.equal(pulseLock(file, 'a', c.now), true);
  // a hangs: its process lives, but nothing is done and no pulse comes (as a run of titta.ts did for an hour and a half)
  c.pass(STALE_MS - MIN); assert.equal(await tryLock(file, 'b', c.now), false, '19 minutes of silence: still a\'s');
  c.pass(2 * MIN); assert.equal(await tryLock(file, 'b', c.now), true, '21 minutes of silence: b takes it over');
  assert.equal(pulseLock(file, 'a', c.now), false, 'a wakes up: the lock is no longer its own, and it must stop');
  assert.equal(releaseLock(file, 'a'), false, 'and it does not take b\'s lock away');
  assert.equal(readFileSync(file, 'utf8').trim(), 'b');
  assert.equal(pulseLock(file, 'b', c.now), true);
});

test('every worktree of the same repo has one and the same lock, in the main checkout\'s slask', async t => {
  const base = realpathSync.native(folder(t)), main = path.join(base, 'casino'), git = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=prov', '-c', 'user.email=prov@example.invalid', '-c', 'commit.gpgsign=false', ...args], {cwd, stdio: 'pipe'});
  mkdirSync(main); git(main, 'init', '-q'); writeFileSync(path.join(main, 'a.txt'), 'a'); git(main, 'add', 'a.txt'); git(main, 'commit', '-q', '-m', 'a');
  const one = path.join(base, 'casino-wt-ett'), two = path.join(base, 'casino-wt-tva');
  git(main, 'worktree', 'add', '-q', one, '-b', 'wt/ett'); git(main, 'worktree', 'add', '-q', two, '-b', 'wt/tva');
  for (const checkout of [main, one, two]) assert.equal(mainCheckout(checkout), main, `${path.basename(checkout)} knows the main checkout`);
  const lock = lockFor(main, {});
  assert.equal(lock, path.join(main, 'slask', 'studion', 'gpu-och-headless.lock'));
  assert.equal(lockFor(one, {}), lock); assert.equal(lockFor(two, {}), lock);
  // A run in one worktree holds it: a run in the other, and one in the main checkout, wait.
  const c = clock();
  assert.equal(await tryLock(lockFor(one, {}), lockLine('ett', 'ser på sidor', 3, new Date(c.now()), 1), c.now), true);
  assert.equal(await tryLock(lockFor(two, {}), 'tva', c.now), false);
  assert.equal(await tryLock(lockFor(main, {}), 'huvud', c.now), false);
  assert.ok(existsSync(lock) && !existsSync(path.join(one, 'slask')), 'the lock lies in the main checkout, not in the worktree');
  // A folder that is no checkout at all is its own; DEALER_SLASK, where the slask is moved, moves the lock with it.
  assert.equal(mainCheckout(base), base);
  assert.equal(lockFor(one, {DEALER_SLASK: path.join(base, 'annan-slask')}), path.join(base, 'annan-slask', 'gpu-och-headless.lock'));
});
