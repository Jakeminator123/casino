// One writer at a time for a register that more than one process writes. The studio's server (tools/preview.ts) and a
// command-line tool each make their own store, and a queue in one process does not see the other: under this lock the read,
// the revision check and the write are one step for every writer of the checkout, in every process.
// The lock is a write transaction on a small SQLite file under .runtime/locks/ (outside Git; nothing is ever written in it).
// The operating system holds it and lets it go when the transaction ends or the process dies, so a crash leaves no stale
// lock behind. The wait is asynchronous (the server answers other pages meanwhile); a lock not had within PATIENCE is
// refused (409) and nothing is written. The lock is not re-entrant: work never takes the same lock again.
// Under it: data/proof-notes.json (tools/proof-notes-store.ts, which tools/proof-notes.ts uses) and data/media-roles.json
// (tools/media-roles.ts, tools/order-bring.ts, tools/lager-remove.ts).
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {mkdir, readFile, rename, unlink, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {StoreError} from './placement-store.ts';

export const LOCKS = '.runtime/locks';
const PATIENCE = 15_000;
const BUSY = 5; // SQLITE_BUSY: another connection holds the write lock
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

/** Runs work while this checkout holds the lock on register (its path from root, as data/media-roles.json). */
export async function withLock<T>(root: string, register: string, work: () => Promise<T>): Promise<T> {
  const file = path.join(root, ...LOCKS.split('/'), `${register.replace(/[\\/]/g, '--')}.sqlite`);
  mkdirSync(path.dirname(file), {recursive: true});
  const db = new DatabaseSync(file, {timeout: 0});
  try {
    for (const start = Date.now(); ;) {
      try { db.exec('BEGIN IMMEDIATE'); break; }
      catch (error) {
        if ((((error as {errcode?: number}).errcode ?? 0) & 0xff) !== BUSY) throw error;
        if (Date.now() - start > PATIENCE) throw new StoreError(409, `${register} skrivs av någon annan just nu. Försök igen.`);
        await wait(5 + Math.random() * 20);
      }
    }
    try { return await work(); } finally { db.exec('ROLLBACK'); }
  } finally { db.close(); }
}

/**
 * Writes text over file through a temporary file renamed into place, only while the file still holds expected (its text as
 * read; null for no file). false, and nothing written, when it changed meanwhile: a hand edit takes no lock.
 */
export async function replaceText(file: string, text: string, expected: string | null): Promise<boolean> {
  await mkdir(path.dirname(file), {recursive: true});
  const temporary = path.join(path.dirname(file), `.${randomUUID()}.tmp`);
  await writeFile(temporary, text, {flag: 'wx'});
  if ((await readFile(file, 'utf8').catch(() => null)) !== expected) { await unlink(temporary).catch(() => {}); return false; }
  // A reader on Windows can hold the file a moment: the rename is tried again before it gives up.
  for (let tries = 0; ; tries++) {
    try { await rename(temporary, file); return true; }
    catch (error) {
      if (tries >= 4 || !['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '')) { await unlink(temporary).catch(() => {}); throw error; }
      await wait(50 * (tries + 1));
    }
  }
}
