// A hard deletion that cannot end half done (tools/media-thin.ts removeOnWord hard, tools/lager-remove.ts). Every file that
// is to go is first moved out of its place into a holding folder, blackjack-dealer/.runtime/raderas/<when>-<pid>-<n>/, its
// path from the root kept inside it. A rename fails on a file another program holds exactly as a deletion would, so a held
// file stops the deletion before anything else has changed: what was moved goes back. Only then are the registers changed,
// in one step that writes, before each of its texts, the file's name and its text before into the folder's log (LOG), and
// writes the folder's mark (MARK) last; only then is the folder deleted.
// The folder's owner holds a lock on it (<folder>.agare.sqlite beside it, a SQLite write lock the system lets go when the
// process dies), so a living owner is told from a dead one by the lock, not by a process id that may have been reused.
// What a dead owner left is put right by the next deletion and when the studio's server starts (sweep), in this order: an
// unmarked folder's log is put back first, last first, every file that still holds the step's text (a step that was
// stopped halfway, which may also have marked another folder); then the files of every folder still unmarked go back
// where they lay; only then is a marked folder (its registers let go) deleted.
import {DatabaseSync} from 'node:sqlite';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {replaceFileSync, sha, textOrNull, type Logged} from './write-lock.ts';

/** Where the holding folders lie, from blackjack-dealer. */
export const HOLD = '.runtime/raderas';
const MARK = 'registren-har-slappt', WHO = 'vem.json', FILES = 'filer', LOG = 'steg.jsonl', OWNER = '.agare.sqlite';
export const MARK_TEXT = 'Registren har släppt filerna: mappen raderas.\n';

export type Aside = {
  /** The holding folder, the mark to write last in the step, and the log the step writes into. */
  dir: string; mark: string; log: string;
  /** The files that were moved, from the root, with their size. */
  files: {rel: string; bytes: number}[];
  /** Moves every file back where it lay; the files that could not go back are named, with why (they stay in the folder). */
  back(): Left[];
  /** Deletes the folder (after the registers let go). */
  drop(): void;
  /** Lets the folder go as it is, for the next sweep to put right (a step that could not be put back whole). */
  release(): void;
};

/** A file that could not go back to its place, and why. */
export type Left = {rel: string; why: string};
const message = (error: unknown) => error instanceof Error ? error.message : String(error);
/** The files left, in words. */
export const leftWords = (left: readonly Left[]) => left.map(l => `${l.rel} (${l.why})`).join(', ');

// ── The step's log (written by tools/write-lock.ts textStep, logPut) ────────
/**
 * Puts back, last first, every logged file that still holds the step's text; stops at the first one it cannot put back
 * (what was written before it stands with it). true when the step is wholly undone. A last line cut off by the stop is no
 * entry: its text was never written.
 */
function replay(log: string): boolean {
  let text: string | null;
  try { text = textOrNull(log); } catch { return false; }
  const lines = (text ?? '').split('\n').flatMap(l => { try { return l ? [JSON.parse(l) as Logged] : []; } catch { return []; } });
  for (const l of lines.reverse()) {
    try {
      const now = textOrNull(l.file);
      if (now === null || sha(now) !== l.after) continue; // not written yet, or already put back
      if (l.before === null) rmSync(l.file, {force: true}); else replaceFileSync(l.file, l.before);
    } catch { return false; }
  }
  return true;
}

// ── The owner's lock ────────────────────────────────────────────────────────
/** The lock on a holding folder, taken now, or null when another holds it (its owner lives, or another sweep repairs it). */
function claim(dir: string): DatabaseSync | null {
  let db: DatabaseSync | undefined;
  try { db = new DatabaseSync(dir + OWNER, {timeout: 0}); db.exec('BEGIN IMMEDIATE'); return db; }
  catch { db?.close(); return null; }
}
const letGo = (db: DatabaseSync, dir: string, end: boolean) => { try { db.close(); } catch { /* closed */ } if (end) rmSync(dir + OWNER, {force: true}); };

/** Moves each file back from a holding folder to its place under root, where that place is free; the ones left are named. */
function moveBack(dir: string, root: string, rels: readonly string[]): Left[] {
  const left: Left[] = [];
  for (const rel of [...rels].reverse()) {
    const from = path.join(dir, FILES, rel), to = path.join(root, rel);
    try { if (existsSync(to)) throw new Error('platsen är tagen'); mkdirSync(path.dirname(to), {recursive: true}); renameSync(from, to); }
    catch (error) { left.push({rel, why: message(error)}); }
  }
  if (!left.length) rmSync(dir, {recursive: true, force: true});
  return left;
}

/**
 * Moves files (paths from root, each a plain file or a link) into a new holding folder under base, which this process holds
 * until it drops, moves back or lets go of it. All or none: one that cannot go stops it, and the ones already moved go back;
 * the error says it, and names any that could not go back.
 */
export function setAside(root: string, base: string, files: readonly string[]): Aside {
  const dir = path.join(base, `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${randomUUID().slice(0, 8)}`);
  mkdirSync(base, {recursive: true});
  const owner = claim(dir); // before the folder exists, so that no sweep ever sees it without its owner
  if (!owner) throw new Error(`Mappen åt sidan ${dir} kunde inte låsas.`);
  mkdirSync(path.join(dir, FILES), {recursive: true});
  writeFileSync(path.join(dir, WHO), JSON.stringify({pid: process.pid, root}) + '\n');
  const moved: {rel: string; bytes: number}[] = [];
  const back = () => { letGo(owner, dir, false); const left = moveBack(dir, root, moved.map(m => m.rel)); if (!left.length) rmSync(dir + OWNER, {force: true}); return left; };
  try {
    for (const rel of files) {
      const from = path.join(root, rel), to = path.join(dir, FILES, rel), bytes = lstatSync(from).size;
      mkdirSync(path.dirname(to), {recursive: true});
      renameSync(from, to);
      moved.push({rel, bytes});
    }
  } catch (error) {
    const left = back();
    throw left.length ? new Error(`${message(error)} Och ${leftWords(left)} kom inte tillbaka: de ligger i ${dir}.`, {cause: error}) : error;
  }
  return {dir, mark: path.join(dir, MARK), log: path.join(dir, LOG), files: moved, back,
    drop: () => { letGo(owner, dir, false); rmSync(dir, {recursive: true, force: true}); rmSync(dir + OWNER, {force: true}); },
    release: () => letGo(owner, dir, false)};
}
/** Where a file of a holding folder lies, from root (for a receipt). */
export const heldAt = (aside: Pick<Aside, 'dir'>, root: string, rel: string) => path.relative(root, path.join(aside.dir, FILES, rel)).replace(/\\/g, '/');

/** Puts right what deletions whose owner is gone left behind (see the head of this file); a deletion under way is left alone. */
export function sweep(base: string): void {
  let names: string[] = [];
  try { names = readdirSync(base); } catch { return; }
  const held: {dir: string; db: DatabaseSync; root: string | null}[] = [];
  for (const name of names) {
    const dir = path.join(base, name);
    if (name.endsWith(OWNER)) { // a lock whose folder is gone
      if (!existsSync(dir.slice(0, -OWNER.length))) { const db = claim(dir.slice(0, -OWNER.length)); if (db) letGo(db, dir.slice(0, -OWNER.length), true); }
      continue;
    }
    try { if (!lstatSync(dir).isDirectory()) continue; } catch { continue; }
    const db = claim(dir);
    if (!db) continue;
    let root: string | null = null;
    try { root = (JSON.parse(readFileSync(path.join(dir, WHO), 'utf8')) as {root: string}).root; } catch { /* says nothing of its root */ }
    held.push({dir, db, root});
  }
  try {
    // 1. Steps that were stopped halfway: put back before anything else, as one may have marked another folder.
    let whole = true;
    for (const h of held) if (!existsSync(path.join(h.dir, MARK)) && !replay(path.join(h.dir, LOG))) whole = false;
    // 2. Folders the registers never let go: their files back where they lay.
    for (const h of held) {
      if (existsSync(path.join(h.dir, MARK)) || !h.root) continue;
      const rels: string[] = [];
      const walk = (rel: string) => { for (const e of readdirSync(path.join(h.dir, FILES, rel), {withFileTypes: true})) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(r); else rels.push(r); } };
      try { walk(''); moveBack(h.dir, h.root, rels); } catch { /* left for the next sweep */ }
    }
    // 3. Folders the registers let go: deleted, unless a step could not be put back whole this time.
    if (whole) for (const h of held) if (existsSync(path.join(h.dir, MARK))) { try { rmSync(h.dir, {recursive: true, force: true}); } catch { /* the next sweep */ } }
  } finally {
    for (const h of held) letGo(h.db, h.dir, !existsSync(h.dir));
  }
}
