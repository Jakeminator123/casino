// One writer at a time for a register that more than one process writes. The studio's server (studion/server/server.ts) and a
// command-line tool each make their own store, and a queue in one process does not see the other: under this lock the read,
// the revision check and the write are one step for every writer of the checkout, in every process.
// The lock is a write transaction on a small SQLite file under .runtime/locks/ (outside Git; nothing is ever written in it,
// so it stays empty). The operating system holds it and lets it go when the transaction ends or the process dies, so a
// crash leaves no stale lock behind; a lock file with content (or a folder in its place) is damaged, and is made again.
// The wait is asynchronous (the server answers other pages meanwhile); a lock not had within PATIENCE is refused (409) and
// nothing is written. It is fair enough: a process that has just let a lock go waits FAIR before it takes it again, and one
// that waits asks every few milliseconds, so it gets its turn between the rounds of a tool that writes in a row. The lock is
// not re-entrant: work never takes the same lock again.
// Under it: domen/anteckningar.json (domen/verktyg/proof-notes-store.ts, which domen/verktyg/proof-notes.ts uses),
// domen/beslut.json (domen/verktyg/decision-store.ts for his answers, domen/verktyg/beslut.ts for an agent's cards), the
// external judge's ledger and caps (domen/domare/extern-domare.ts), the ledgers of machines hired at RunPod
// (filmen/runpod.ts, shared by the tools that hire there; taken in the main checkout that every working copy shares), the film registers
// (filmen/bibliotek/<person>/<kamera>.json, lagret/filmregister.ts skrivFilmregister), the cutting of clips
// (filmen/klipp.ts: one clip at a time per person and camera), and the deletion's own lock
// (lagret/set-aside.ts DELETION_LOCK: one hard deletion or sweep at a time, lagret/radera.ts). No writer takes two of
// them. The ledger of paid calls to Runway has a lock of its own (filmen/liggare.ts).
import {DatabaseSync} from 'node:sqlite';
import {appendFileSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
import {appendFile, mkdir, readFile, rename, unlink, writeFile} from 'node:fs/promises';
import {createHash, randomUUID} from 'node:crypto';
import path from 'node:path';

/** A refusal with the HTTP status the server answers with (409 someone else wrote first, 428 read before you write, …): what every store and tool throws. */
export class StoreError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }

export const LOCKS = '.runtime/locks';
const PATIENCE = 15_000;
/** ms a process waits before it takes again a lock it has just let go: longer than a waiting process's longest pause. */
const FAIR = 25;
const BUSY = 5; // SQLITE_BUSY: another connection holds the write lock
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
const pause = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
/** A clock that never goes backwards (the wall clock may be set back), in ms. */
const clock = () => performance.now();
/** When this process last let each lock go, by clock. */
const released = new Map<string, number>();
/** The SHA-256 of a text, as a step's log keeps what it wrote. */
export const sha = (text: string) => createHash('sha256').update(text).digest('hex');

// A file another program holds a moment, or that is being renamed over, answers EPERM, EBUSY or EACCES on Windows: a read
// or a rename meeting it is tried again for about a second (AGAIN times, PAUSE apart, the rename with longer pauses) before
// the error is said. It is never taken for an empty or a missing file.
const PASSING = ['EPERM', 'EBUSY', 'EACCES'], AGAIN = 40, PAUSE = 25;
const passing = (error: unknown) => PASSING.includes((error as NodeJS.ErrnoException)?.code ?? '');
/**
 * A file another program held for longer than the waiting, in words for the page (503, the register's name, never a path
 * of this machine): nothing is changed. Any other error is given as it is.
 */
export const heldFor = (error: unknown, name: string): unknown => passing(error)
  ? new StoreError(503, `${name} hålls av ett annat program (${(error as NodeJS.ErrnoException).code}): inget är ändrat. Försök igen om en stund.`) : error;

/** The lock file of register (its path from root, as domen/anteckningar.json). */
export const lockFile = (root: string, register: string) => path.join(root, ...LOCKS.split('/'), `${register.replace(/[\\/]/g, '--')}.sqlite`);
/** A lock file is never written: one with content, or a folder in its place, is damaged. A fresh one is empty, and stays. */
const damaged = (file: string) => { try { const st = statSync(file); return st.isDirectory() || st.size > 0; } catch { return false; } };

/** Runs work while this checkout holds the lock on register (its path from root, as domen/anteckningar.json). */
export async function withLock<T>(root: string, register: string, work: () => Promise<T>): Promise<T> {
  const file = lockFile(root, register);
  mkdirSync(path.dirname(file), {recursive: true});
  const since = clock() - (released.get(file) ?? -Infinity);
  if (since < FAIR) await wait(FAIR - since); // its turn to the one that waits
  let db: DatabaseSync | undefined, mended = false;
  try {
    for (const start = clock(); ;) {
      try { db ??= new DatabaseSync(file, {timeout: 0}); db.exec('BEGIN IMMEDIATE'); break; }
      catch (error) {
        if (db && ((((error as {errcode?: number}).errcode ?? 0) & 0xff) === BUSY)) {
          if (clock() - start > PATIENCE) throw new StoreError(409, `${register} skrivs av någon annan just nu. Försök igen.`);
          await wait(3 + Math.random() * 7);
          continue;
        }
        // Not another writer: a damaged lock file is removed and made again, once, so that no write stays impossible for good.
        db?.close(); db = undefined;
        if (mended || !damaged(file)) throw error;
        rmSync(file, {recursive: true, force: true}); mended = true;
      }
    }
    try { return await work(); } finally { try { db.exec('ROLLBACK'); } finally { released.set(file, clock()); } }
  } finally { db?.close(); }
}

/**
 * Writes text over file through a temporary file renamed into place, only while the file still holds expected (its text as
 * read; null for no file). false, and nothing written, when it changed meanwhile: a hand edit takes no lock. A file another
 * program holds longer than the waiting is refused in words (heldFor, 503, under `name`), and nothing is written; no
 * temporary file is left.
 */
export async function replaceText(file: string, text: string, expected: string | null, name = path.basename(file)): Promise<boolean> {
  await mkdir(path.dirname(file), {recursive: true});
  const temporary = path.join(path.dirname(file), `.${randomUUID()}.tmp`);
  await writeFile(temporary, text, {flag: 'wx'});
  // A reader on Windows can hold the file a moment: the rename is tried again before it gives up (about two seconds), each
  // time only while the file still holds what was read. A file that cannot be read is no changed file: it is waited out too.
  try {
    for (let tries = 0; ; tries++) {
      if ((await readTextOrNull(file)) !== expected) { await unlink(temporary).catch(() => {}); return false; }
      try { await rename(temporary, file); return true; }
      catch (error) {
        if (tries >= 8 || !passing(error)) throw error;
        await wait(Math.min(400, 50 * (tries + 1)));
      }
    }
  } catch (error) {
    await unlink(temporary).catch(() => {}); // (the temporary file is ours: gone or not, the error below is what is said)
    throw heldFor(error, name);
  }
}

/** Appends text to file (a log), tried again while another program holds it (PASSING); the error is thrown when it stays held. */
export async function appendText(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), {recursive: true});
  for (let tries = 0; ; tries++) {
    try { await appendFile(file, text); return; }
    catch (error) { if (tries >= AGAIN || !passing(error)) throw error; await wait(PAUSE); }
  }
}

/** A text as it lies, or null when there is no file. A file held a moment (see PASSING) is read again; any other error is thrown. */
export function textOrNull(file: string): string | null {
  for (let tries = 0; ; tries++) {
    try { return readFileSync(file, 'utf8'); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      if (tries >= AGAIN || !passing(error)) throw error;
      pause(PAUSE);
    }
  }
}
/** textOrNull without blocking the process (the studio's server reads its registers so). */
export async function readTextOrNull(file: string): Promise<string | null> {
  for (let tries = 0; ; tries++) {
    try { return await readFile(file, 'utf8'); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      if (tries >= AGAIN || !passing(error)) throw error;
      await wait(PAUSE);
    }
  }
}
/**
 * Writes text over file through a temporary file renamed into place; the rename is tried again while a reader on Windows
 * holds the file. A write that fails (a full disk) leaves the file as it was, and no temporary file behind.
 */
export function replaceFileSync(file: string, text: string) {
  mkdirSync(path.dirname(file), {recursive: true});
  const temporary = path.join(path.dirname(file), `.${randomUUID()}.tmp`);
  try { writeFileSync(temporary, text, {flag: 'wx'}); }
  catch (error) { try { unlinkSync(temporary); } catch { /* never made */ } throw error; }
  for (let tries = 0; ; tries++) {
    try { renameSync(temporary, file); return; }
    catch (error) {
      if (tries >= 4 || !['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '')) { try { unlinkSync(temporary); } catch { /* gone */ } throw error; }
      pause(50 * (tries + 1));
    }
  }
}

/** One step of texts, all or none. */
export type TextStep = {
  /** Writes text over file (absolute), and keeps what the file held (in the step's log on disk too, when it has one). */
  put(file: string, text: string): void;
  /** Puts back what was written, last first, and gives the error to throw: the first one, or HalfUndone. */
  undo(error: unknown): unknown;
};
/** A step's undo that stopped at a file it could not put back: some of the step's texts stand written. */
export class HalfUndone extends Error {}
/** One line of a step's log: a file, what it held before the step (null: no file), and the hash of what the step wrote. */
export type Logged = {file: string; before: string | null; after: string};
/** Notes in log what file holds, before the step writes text over it, so that a step stopped halfway can be put back. */
export function logPut(log: string, file: string, before: string | null, text: string) {
  appendFileSync(log, JSON.stringify({file, before, after: sha(text)} satisfies Logged) + '\n');
}
/**
 * Texts written as one step: a failure later in the step puts back what was written, last first, and stops at the first
 * one it cannot put back, so that what was written before it stands with it. With a log (a file in a holding
 * folder, lagret/set-aside.ts) each put is noted there first, so that a step stopped by a killed process is put back too.
 */
export function textStep(log?: string): TextStep {
  const done: {file: string; before: string | null}[] = [];
  return {
    put(file, text) { const before = textOrNull(file); if (log) logPut(log, file, before, text); replaceFileSync(file, text); done.push({file, before}); },
    undo(error) {
      for (const d of done.splice(0).reverse()) {
        try { if (d.before === null) rmSync(d.file, {force: true}); else replaceFileSync(d.file, d.before); }
        catch (failed) { return new HalfUndone(`${error instanceof Error ? error.message : String(error)} Och ${d.file} kunde inte läggas tillbaka (${failed instanceof Error ? failed.message : String(failed)}): det som skrevs före den står kvar.`, {cause: error}); }
      }
      // Wholly put back: the log goes, so that its folder counts as one with no step.
      if (log) try { rmSync(log, {force: true}); } catch { /* a log of a step put back whole changes nothing on a replay */ }
      return error;
    },
  };
}
