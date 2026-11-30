// The API key's ledger of paid calls: read, written whole and locked. filmen/runway-api.ts is its only writer;
// filmen/betalda-anrop.ts reads it for Beställ. What the calls in it mean for the agents' day is filmen/fullmakt.ts's.
// There is ONE ledger for the repo on this computer, in the main checkout: every working copy made with git worktree
// reads, writes and locks that one (ledgerHome), so the agents' day and a call's name are the same for all of them.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { mkdir, open, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { StoreError, replaceFileSync } from '../lagret/write-lock.ts';

/** The API key's ledger (filmen/runway-api.ts), outside Git: every direct call, written before it is sent. From ledgerHome. */
export const API_LEDGER = '.runtime/runway-api/ledger.json';

const homes = new Map<string, string>();
/**
 * The checkout whose .runtime holds the ledger for the checkout at root: root itself, or, for a working copy made with
 * git worktree, the main checkout it belongs to. Found the way Git finds it (git rev-parse --git-common-dir), read from
 * the files: a working copy's .git is a file that names its own Git folder, whose `commondir` names the shared one, and
 * the main checkout is the folder that one lies in. Nothing is moved: the main checkout's ledger is where it always was.
 * A working copy whose main checkout cannot be found has no ledger, and throws: nothing is placed on a day nobody can count.
 */
export function ledgerHome(root: string): string {
  const known = homes.get(root);
  if (known) return known;
  const lost = (why: string) => new StoreError(409, `Arbetskopian ${root} hör till en huvudkopia som inte går att hitta (${why}), så liggaren över de betalda anropen går inte att nå därifrån.`);
  let home = root, pointer: string | null = null;
  try { if (statSync(path.join(root, '.git')).isFile()) pointer = readFileSync(path.join(root, '.git'), 'utf8'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; } // no .git at all: a folder of its own (a test's)
  if (pointer !== null) {
    const named = /^gitdir:\s*(.+?)\s*$/m.exec(pointer)?.[1];
    if (!named) throw lost('.git säger ingen gitdir');
    const own = path.resolve(root, named);
    let shared: string;
    try { shared = path.resolve(own, readFileSync(path.join(own, 'commondir'), 'utf8').trim()); }
    catch { throw lost(`${path.join(own, 'commondir')} går inte att läsa`); }
    home = path.dirname(shared);
    let there = false;
    try { there = path.basename(shared) === '.git' && statSync(shared).isDirectory(); } catch { /* not there */ }
    if (!there) throw lost(`${shared} är ingen huvudkopias .git`);
  }
  homes.set(root, home);
  return home;
}
/** A file of the ledger's (the ledger, its lock), for the checkout at root. */
const ledgerPath = (root: string, file: string) => path.join(ledgerHome(root), file);

// The ledger is written whole (writeLedger: a new file renamed over it, the rename tried again while a reader on Windows
// holds the file; in place when a reader holds it longer). A reader that meets the moment of the rename (EPERM, EBUSY,
// EACCES on Windows), or a text that does not parse (a write in place, a hand edit under way), waits a moment and reads
// again: about a second, and then refuses rather than taking the ledger as empty.
const AGAIN = 40, PAUSE = 25;
const sleep = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const passing = (error: unknown) => error instanceof SyntaxError || ['EPERM', 'EBUSY', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '');
const parse = (text: string) => JSON.parse(text.replace(/^\uFEFF/, '')) as unknown;
/** The ledger as it stands, or null when there is none. */
export function readLedgerSync(root: string): unknown {
  for (let tries = 0; ; tries++) {
    try { return parse(readFileSync(ledgerPath(root, API_LEDGER), 'utf8')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; if (tries >= AGAIN || !passing(error)) throw error; sleep(PAUSE); }
  }
}
/** A ledger file's text, read whole: the same waiting, without blocking. */
async function readWhole(file: string): Promise<string> {
  for (let tries = 0; ; tries++) {
    try { const text = await readFile(file, 'utf8'); parse(text); return text; }
    catch (error) { if (tries >= AGAIN || !passing(error)) throw error; await new Promise((done) => setTimeout(done, PAUSE)); }
  }
}
/** The ledger as it stands, or null when there is none (the same as readLedgerSync, waiting without blocking). */
export async function readLedger(root: string): Promise<unknown> {
  try { return parse(await readWhole(ledgerPath(root, API_LEDGER))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}
/**
 * Writes the ledger whole; call it under withLedgerLock. When a reader holds the file longer than the rename waits (the
 * studio reads it through fs.promises, which keeps it open over several turns), the text is written in place instead: under
 * the lock no other writer is there, and every reader waits out a text it cannot parse, so none takes half of it. A paid
 * call's answer is never lost to a reader.
 */
export function writeLedger(root: string, value: unknown) {
  const file = ledgerPath(root, API_LEDGER), text = JSON.stringify(value, null, 2) + '\n';
  try { replaceFileSync(file, text); }
  catch (error) { if (!['EPERM', 'EBUSY', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error; writeFileSync(file, text); }
}

/** The lock beside the API key's ledger. */
const LEDGER_LOCK = '.runtime/runway-api/ledger.lock';
const busy = (error: unknown) => ['EEXIST', 'EPERM', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '');
/**
 * The agents' day is read and committed to under one lock, across processes: every write to the API key's ledger
 * (filmen/runway-api.ts). Without it two processes each see the same credits left and both commit, or one ledger write
 * drops another's call. Waits for the other process; a lock left by a process that was stopped stays until someone has
 * looked at the ledger.
 */
export async function withLedgerLock<T>(root: string, action: () => Promise<T> | T, waitMs = 30_000): Promise<T> {
  const lock = ledgerPath(root, LEDGER_LOCK);
  await mkdir(path.dirname(lock), { recursive: true });
  const until = Date.now() + waitMs;
  let handle;
  for (;;) {
    try { handle = await open(lock, 'wx'); break; }
    catch (error) {
      if (!busy(error)) throw error;
      if (Date.now() > until) throw new StoreError(409, `Liggaren för krediterna är låst (${LEDGER_LOCK}) sedan mer än ${Math.round(waitMs / 1000)} s. Pågår inget betalt anrop har en avbruten körning lämnat låset: se efter i ${API_LEDGER} att inget anrop står halvskrivet, och ta sedan bort låset.`);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }
  try { return await action(); }
  finally { await handle.close(); await rm(lock, { force: true }); }
}
