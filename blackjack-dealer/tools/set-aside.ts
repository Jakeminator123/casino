// A hard deletion that cannot end half done (tools/media-thin.ts removeOnWord hard, tools/lager-remove.ts). Every file that
// is to go is first moved out of its place into a holding folder, blackjack-dealer/.runtime/raderas/<when>-<pid>-<n>/, its
// path from the root kept inside it. A rename fails on a file another program holds exactly as a deletion would, so a held
// file stops the deletion before anything else has changed: what was moved goes back. Only then are the registers changed,
// in one step that writes, before each of its texts, the file's name and its text before into the folder's log (LOG), and
// writes the folder's mark (MARK) last; only then is the folder deleted.
// The folder's owner holds a lock on it (<folder>.agare.sqlite beside it, a SQLite write lock the system lets go when the
// process dies), so a living owner is told from a dead one by the lock, not by a process id that may have been reused.
// What a dead owner left is put right by the next deletion and when the studio's server starts (sweep), in this order: an
// unmarked folder's log is put back first, all or nothing (a step that was stopped halfway, which may also have marked
// another folder): if any logged file holds a text that is neither the step's nor its own from before, somebody has
// written since the stop, and nothing is put back; then the files of every folder whose step is wholly put back go back
// where they lay; only then is a marked folder (its registers let go) deleted, unless a step that is not wholly put back
// (one that waits for a decision, or one whose owner lives) wrote its mark.
// A folder that could not be put back keeps its files and its log, and the sweep names it, for a person or an agent.
import {DatabaseSync} from 'node:sqlite';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {ROLES_FILE} from './media-roles.ts';
import {underWriteLock} from './register-store.ts';
import {replaceFileSync, sha, textOrNull, withLock, type Logged} from './write-lock.ts';

/** Where the holding folders lie, from blackjack-dealer. */
export const HOLD = '.runtime/raderas';
/** The register of the doll's films, as its writers lock it (tools/doll-reference-put.ts, tools/lager-remove.ts). */
const REFERENCES_FILE = 'data/rendered-references.json';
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
/** A path as it is compared: resolved, and without case on Windows (as tools/preview.ts sameRoot compares a root). */
const samePath = (p: string) => process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);

// ── The step's log (written by tools/write-lock.ts textStep, logPut) ────────
/** What putting a stopped step back came to: whole, refused (somebody has written since the stop), or stopped halfway. */
type Replayed = {whole: true} | {whole: false; refused: boolean; why: string};
/**
 * Puts a stopped step back, all or nothing. Every logged file is read first: each must hold a text the step left it with
 * (its text from before the step, or one the step wrote). One that holds a third text was written by somebody after the
 * stop: then nothing is put back, and the answer names the file. Otherwise every file that holds the step's text is put
 * back, last first; one that cannot be put back stops it there (what was written before it stands with it, so his verdict
 * is never in neither file), and the log stays for the next sweep. A last line cut off by the stop is no entry: its text
 * was never written.
 */
function replay(log: string): Replayed {
  let text: string | null;
  try { text = textOrNull(log); } catch (error) { return {whole: false, refused: false, why: `stegets logg går inte att läsa (${message(error)})`}; }
  const lines = (text ?? '').split('\n').flatMap(l => { try { return l ? [JSON.parse(l) as Logged] : []; } catch { return []; } });
  for (const file of new Set(lines.map(l => l.file))) {
    const own = lines.filter(l => l.file === file);
    let now: string | null;
    try { now = textOrNull(file); } catch (error) { return {whole: false, refused: false, why: `${file} går inte att läsa (${message(error)})`}; }
    if (own.some(l => l.before === now) || (now !== null && own.some(l => l.after === sha(now!)))) continue;
    return {whole: false, refused: true, why: `${file} har skrivits av någon annan sedan raderingen stoppades`};
  }
  for (const l of [...lines].reverse()) {
    let now: string | null;
    try { now = textOrNull(l.file); } catch (error) { return {whole: false, refused: false, why: `${l.file} går inte att läsa (${message(error)})`}; }
    if (now === l.before && (now === null || sha(now) !== l.after)) continue; // never written, or already put back
    // A file that holds neither of this entry's texts stops it: somebody wrote it after all.
    if (now === null || sha(now) !== l.after) return {whole: false, refused: true, why: `${l.file} har skrivits av någon annan sedan raderingen stoppades`};
    try { if (l.before === null) rmSync(l.file, {force: true}); else replaceFileSync(l.file, l.before); }
    catch (error) { return {whole: false, refused: false, why: `${l.file} kunde inte läggas tillbaka (${message(error)})`}; }
  }
  return {whole: true};
}

// ── The owner's lock ────────────────────────────────────────────────────────
/** The lock on a holding folder, taken now, or null when another holds it (its owner lives, or another sweep repairs it). */
function claim(dir: string): DatabaseSync | null {
  let db: DatabaseSync | undefined;
  try { db = new DatabaseSync(dir + OWNER, {timeout: 0}); db.exec('BEGIN IMMEDIATE'); return db; }
  catch { db?.close(); return null; }
}
const letGo = (db: DatabaseSync, dir: string, end: boolean) => { try { db.close(); } catch { /* closed */ } if (end) rmSync(dir + OWNER, {force: true}); };

/** The files a holding folder holds, by their paths from its root. */
function filesIn(dir: string): string[] {
  const rels: string[] = [];
  const walk = (rel: string) => { for (const e of readdirSync(path.join(dir, FILES, rel), {withFileTypes: true})) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(r); else rels.push(r); } };
  walk('');
  return rels;
}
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

/**
 * Puts right what deletions whose owner is gone left behind under root (blackjack-dealer; see the head of this file); a
 * deletion under way is left alone. The replay rewrites registers other processes write, so it reads and writes under
 * their locks, in the order every writer takes them: the roles in Material, the doll's films, then the register's own
 * write lock (tools/register-store.ts underWriteLock). Call it holding none of them. The answer names, in plain words,
 * every folder the sweep could not put right: one that waits for a person or an agent to decide (beslut), or one the next
 * sweep tries again.
 */
export async function sweep(root: string): Promise<Waiting[]> {
  const base = path.join(root, HOLD);
  let names: string[] = [];
  try { names = readdirSync(base); } catch { /* nothing aside */ }
  const notes = names.length ? await withLock(root, ROLES_FILE, () => withLock(root, REFERENCES_FILE, async () => underWriteLock(root, () => sweepNow(base)))) : [];
  // What waits is kept where the studio reads it (GET /api/lager), as this sweep found it, each note with its folder.
  try { if (notes.length) writeFileSync(path.join(root, WAITING), JSON.stringify({at: new Date().toISOString(), vantar: notes}, null, 2) + '\n'); else rmSync(path.join(root, WAITING), {force: true}); }
  catch { /* said again by the next sweep */ }
  return notes;
}
/** A folder aside the sweep could not put right: in words, and whether it waits for a decision (else the next sweep tries again). */
export type Waiting = {dir: string; text: string; beslut: boolean};
/** Where the last sweep's notes are kept (from blackjack-dealer). */
export const WAITING = '.runtime/raderas-vantar.json';
/** The last sweep's notes whose folder is still there: what the studio shows (GET /api/lager). */
export function waiting(root: string): Waiting[] {
  try {
    const kept = JSON.parse(readFileSync(path.join(root, WAITING), 'utf8')) as {vantar?: unknown};
    return (Array.isArray(kept.vantar) ? kept.vantar as Waiting[] : []).filter(v => typeof v?.dir === 'string' && typeof v.text === 'string' && existsSync(v.dir));
  } catch { return []; }
}
function sweepNow(base: string): Waiting[] {
  let names: string[] = [];
  try { names = readdirSync(base); } catch { return []; }
  const held: {dir: string; db: DatabaseSync; root: string | null}[] = [], notes: Waiting[] = [], living: string[] = [];
  for (const name of names) {
    const dir = path.join(base, name);
    if (name.endsWith(OWNER)) { // a lock whose folder is gone
      if (!existsSync(dir.slice(0, -OWNER.length))) { const db = claim(dir.slice(0, -OWNER.length)); if (db) letGo(db, dir.slice(0, -OWNER.length), true); }
      continue;
    }
    try { if (!lstatSync(dir).isDirectory()) continue; } catch { continue; }
    const db = claim(dir);
    if (!db) { living.push(dir); continue; } // its owner lives: a deletion under way
    let root: string | null = null;
    try { root = (JSON.parse(readFileSync(path.join(dir, WHO), 'utf8')) as {root: string}).root; } catch { /* says nothing of its root */ }
    held.push({dir, db, root});
  }
  try {
    // 1. Steps that were stopped halfway: put back before anything else, as one may have marked another folder. A step that
    // is not put back whole keeps its files aside and its log, and is named for a person or an agent to decide.
    const stuck = new Set<string>();
    for (const h of held) {
      if (existsSync(path.join(h.dir, MARK))) continue;
      const r = replay(path.join(h.dir, LOG));
      if (r.whole) { rmSync(path.join(h.dir, LOG), {force: true}); continue; } // put back whole: a folder with no step, before its files move
      stuck.add(h.dir);
      let what = 'filerna';
      try { what = [...new Set(filesIn(h.dir).map(f => path.posix.dirname(f)))].join(', ') || what; } catch { /* named by the folder */ }
      notes.push(r.refused
        ? {dir: h.dir, beslut: true, text: `Raderingen av ${what} stoppades mitt i registrets steg, och ${r.why}. Inget har lagts tillbaka: filerna ligger kvar åt sidan i ${h.dir}, och stegets logg (${path.join(h.dir, LOG)}) visar vilka register raderingen hann ändra. Skriv inte tillbaka loggens hela texter: de skulle skriva över det som skrevs efter stoppet. En människa eller en agent avgör: rätta för hand bara det raderingen ändrade (raden om domen i data/motions-removed.jsonl, posten i data/motions.jsonl, rollen i Material) och flytta sedan filerna tillbaka, eller låt raderingen gälla och ta bort mappen.`}
        : {dir: h.dir, beslut: false, text: `Raderingen av ${what} stoppades mitt i registrets steg och lades bara delvis tillbaka nu (${r.why}): filerna och loggen ligger kvar åt sidan i ${h.dir}, och nästa svep försöker igen.`});
    }
    // 2. Folders the registers never let go: their files back where they lay.
    for (const h of held) {
      if (existsSync(path.join(h.dir, MARK)) || !h.root || stuck.has(h.dir)) continue;
      try { moveBack(h.dir, h.root, filesIn(h.dir)); } catch { /* left for the next sweep */ }
    }
    // 3. Folders the registers let go: deleted, unless a step that is not wholly put back (one that waits, or one whose
    // owner lives) wrote their mark: putting that step back would take the mark away, and the folder's files back.
    const kept = new Set<string>();
    let unread = false;
    for (const dir of [...stuck, ...living.filter(d => !existsSync(path.join(d, MARK)))]) {
      try { for (const line of (textOrNull(path.join(dir, LOG)) ?? '').split('\n')) { try { if (line) kept.add(samePath((JSON.parse(line) as Logged).file)); } catch { /* cut off: never written */ } } }
      catch { unread = true; }
    }
    if (!unread) for (const h of held) {
      const mark = path.join(h.dir, MARK);
      if (existsSync(mark) && !kept.has(samePath(mark))) { try { rmSync(h.dir, {recursive: true, force: true}); } catch { /* the next sweep */ } }
    }
  } finally {
    for (const h of held) letGo(h.db, h.dir, !existsSync(h.dir));
  }
  return notes;
}
