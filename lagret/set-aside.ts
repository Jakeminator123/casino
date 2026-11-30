// A hard deletion that cannot end half done (lagret/radera.ts). Every file that is to go is first moved out of its
// place into a holding folder, .runtime/raderas/<when>-<pid>-<n>/, its path from the root kept inside it.
// A rename fails on a file another program holds exactly as a deletion would, so a held file stops the deletion before
// anything else has changed: what was moved goes back. Only then is the folder's mark (MARK) written, as the last text of
// one step that notes, before each of its texts, the file's name and its text before in the folder's log (LOG); only
// then is the folder deleted. Today the mark is the only text of a deletion's step (no deletion puts a register right);
// a register that a deletion must put right is written in the same step, before the mark.
// The folder's owner holds a lock on it (<folder>.agare.sqlite beside it, a SQLite write lock the system lets go when the
// process dies), so a living owner is told from a dead one by the lock, not by a process id that may have been reused.
// What a dead owner left is put right by the next deletion and when the studio's server starts (sweep), in this order: an
// unmarked folder's log is put back first, all or nothing (a step that was stopped halfway, which may also have marked
// another folder): if any logged file holds a text that is neither the step's nor its own from before, somebody has
// written since the stop, and nothing is put back; then the files of every folder whose step is wholly put back go back
// where they lay; only then is a marked folder (its registers let go) deleted, unless a step that is not wholly put back
// (one that waits for a decision, or one whose owner lives) wrote its mark.
// A folder that could not be put back keeps its files and its log, and the sweep names it, for a person or an agent.
// So does a folder whose files could not all move back: a file whose place holds something new is never written over, it
// stays aside, and the sweep says so as a thing that waits for a decision.
// A sweep writes only inside the checkout it runs in. A folder whose note of its root (vem.json) names another checkout
// (.runtime/ copied with a checkout, or the checkout's folder moved since), or does not say (it cannot be read), or whose
// step's log names a file outside this one, is left as it lies and named as a thing that waits for a decision: nothing is
// moved or written to the other place. (One that holds no file yet, stopped before it moved any, is just deleted.)
// Nothing the sweep cannot read is taken for nothing: a damaged lock file is made again, and a lock or a folder that
// cannot be read is named and left for the next sweep, its marks kept as a living owner's.
import {DatabaseSync} from 'node:sqlite';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {replaceFileSync, sha, textOrNull, withLock, type Logged} from './write-lock.ts';

/** Where the holding folders lie, from the repo root. */
export const HOLD = '.runtime/raderas';
/** The lock a hard deletion and a sweep run under (lagret/write-lock.ts withLock): one at a time in a checkout, across processes. */
export const DELETION_LOCK = 'raderingen';
const MARK = 'registren-har-slappt', WHO = 'vem.json', FILES = 'filer', LOG = 'steg.jsonl', OWNER = '.agare.sqlite';
const BUSY = 5; // SQLITE_BUSY: another connection holds the write lock
export const MARK_TEXT = 'Registren har släppt filerna: mappen raderas.\n';

export type Aside = {
  /** The holding folder, the mark to write last in the step, and the log the step writes into. */
  dir: string; mark: string; log: string;
  /** The files that were moved, from the root, with their size. */
  files: {rel: string; bytes: number}[];
  /** Moves every file back where it lay; the files that could not go back are named, with why (they stay in the folder). */
  back(): Left[];
  /** Deletes the folder (after its mark is written). */
  drop(): void;
  /** Lets the folder go as it is, for the next sweep to put right (a step that could not be put back whole). */
  release(): void;
};

/** A file that could not go back to its place, and why. taken: its place holds something new, which is never written over. */
export type Left = {rel: string; why: string; taken?: true};
/**
 * A move aside that failed and could not put every file back (setAside): the folder aside, what is left in it, and what
 * came back to its place. The cause is the error that stopped the move.
 */
export class LeftAside extends Error {
  dir: string; left: Left[]; back: string[];
  constructor(text: string, dir: string, left: Left[], back: string[], cause: unknown) { super(text, {cause}); this.dir = dir; this.left = left; this.back = back; }
}
const message = (error: unknown) => error instanceof Error ? error.message : String(error);
/** The files left, in words. */
export const leftWords = (left: readonly Left[]) => left.map(l => `${l.rel} (${l.why})`).join(', ');
/** A path as it is compared: resolved, and without case on Windows (as studion/server/server.ts sameRoot compares a root). */
const samePath = (p: string) => process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
/** A folder as it really lies (links followed), for telling two checkouts apart; as written when it is not there. */
const realRoot = (p: string) => { try { return samePath(realpathSync.native(p)); } catch { return samePath(p); } };
/** Whether file lies inside the checkout root (by the paths as written: a step logs the paths it wrote under its own root). */
const within = (root: string, file: string) => { const rel = path.relative(samePath(root), samePath(file)); return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel); };

// ── The step's log (written by lagret/write-lock.ts textStep, logPut) ────────
/** What putting a stopped step back came to: whole, refused (somebody has written since the stop), or stopped halfway. */
type Replayed = {whole: true} | {whole: false; refused: boolean; why: string};
/**
 * Puts a stopped step back, all or nothing. Every logged file is read first: each must hold a text the step left it with
 * (its text from before the step, or one the step wrote). One that holds a third text was written by somebody after the
 * stop: then nothing is put back, and the answer names the file. That is the one check that refuses, made before any text
 * is put back, so that a refusal never leaves a step half put back. Otherwise every entry whose text stands is put back,
 * last first (an entry whose text does not stand was never written, or is already put back); one that cannot be put back
 * stops it there (what was written before it stands with it), and the log stays for the next sweep. A last line cut off by
 * the stop is no entry: its text was never written.
 */
function replay(log: string, root: string): Replayed {
  let text: string | null;
  try { text = textOrNull(log); } catch (error) { return {whole: false, refused: false, why: `stegets logg går inte att läsa (${message(error)})`}; }
  const lines = (text ?? '').split('\n').flatMap(l => { try { return l ? [JSON.parse(l) as Logged] : []; } catch { return []; } });
  // A step writes its registers inside its own checkout: a log that names a file anywhere else is not this checkout's to put back.
  const outside = lines.find(l => typeof l.file !== 'string' || !within(root, l.file));
  if (outside) return {whole: false, refused: true, why: `stegets logg nämner ${outside.file}, som ligger utanför den här utcheckningen`};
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
    if (now === null || sha(now) !== l.after) continue; // never written, or already put back
    try { if (l.before === null) rmSync(l.file, {force: true}); else replaceFileSync(l.file, l.before); }
    catch (error) { return {whole: false, refused: false, why: `${l.file} kunde inte läggas tillbaka (${message(error)})`}; }
  }
  return {whole: true};
}

// ── The owner's lock ────────────────────────────────────────────────────────
/**
 * The lock on a holding folder, taken now, or null when another holds it (its owner lives, or another sweep repairs it).
 * A lock file is never written, so one with content (or a folder in its place) is damaged: nobody can hold it, and it is
 * made again, once (as lagret/write-lock.ts withLock does). Any other error is thrown: it is never taken for a living
 * owner, which would leave the folder aside for good, unnamed.
 */
function claim(dir: string): DatabaseSync | null {
  for (let mended = false; ; mended = true) {
    let db: DatabaseSync | undefined;
    try { db = new DatabaseSync(dir + OWNER, {timeout: 0}); db.exec('BEGIN IMMEDIATE'); return db; }
    catch (error) {
      try { db?.close(); } catch { /* not open */ }
      if (((((error as {errcode?: number}).errcode ?? 0) & 0xff) === BUSY)) return null;
      let damaged = false;
      try { const st = statSync(dir + OWNER); damaged = st.isDirectory() || st.size > 0; } catch { /* not there */ }
      if (mended || !damaged) throw new Error(`Låset på mappen åt sidan ${dir} går inte att ta (${message(error)}).`, {cause: error});
      rmSync(dir + OWNER, {recursive: true, force: true});
    }
  }
}
const letGo = (db: DatabaseSync, dir: string, end: boolean) => { try { db.close(); } catch { /* closed */ } if (end) rmSync(dir + OWNER, {force: true}); };

/** The files a holding folder holds, by their paths from its root. */
function filesIn(dir: string): string[] {
  const rels: string[] = [];
  const walk = (rel: string) => { for (const e of readdirSync(path.join(dir, FILES, rel), {withFileTypes: true})) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(r); else rels.push(r); } };
  walk('');
  return rels;
}
/** Whether a file's place under root holds something else now: its own path, or a path on the way to it that is no folder. */
function taken(root: string, rel: string): boolean {
  const parts = rel.split('/');
  return parts.some((_, i) => { try { const st = lstatSync(path.join(root, ...parts.slice(0, i + 1))); return i === parts.length - 1 || !st.isDirectory(); } catch { return false; } });
}
/**
 * Moves each file back from a holding folder to its place under root, where that place is free; the ones left are named.
 * A place that holds something new is never written over: that file stays in the folder, named as taken.
 */
function moveBack(dir: string, root: string, rels: readonly string[]): Left[] {
  const left: Left[] = [];
  for (const rel of [...rels].reverse()) {
    const from = path.join(dir, FILES, rel), to = path.join(root, rel);
    if (taken(root, rel)) { left.push({rel, why: 'platsen är tagen', taken: true}); continue; }
    try { mkdirSync(path.dirname(to), {recursive: true}); renameSync(from, to); }
    catch (error) { left.push({rel, why: message(error)}); }
  }
  if (!left.length) rmSync(dir, {recursive: true, force: true});
  return left;
}

/**
 * Moves files (paths from root, each a plain file or a link) into a new holding folder under base, which this process holds
 * until it drops, moves back or lets go of it. All or none: one that cannot go stops it, and the ones already moved go back;
 * the error says it, and when any could not go back it is a LeftAside, which names them and the ones that did.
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
    const all = moved.map(m => m.rel), left = back();
    throw left.length ? new LeftAside(`${message(error)} Och ${leftWords(left)} kom inte tillbaka: de ligger i ${dir}.`, dir, left, all.filter(rel => !left.some(l => l.rel === rel)), error) : error;
  }
  return {dir, mark: path.join(dir, MARK), log: path.join(dir, LOG), files: moved, back,
    drop: () => { letGo(owner, dir, false); rmSync(dir, {recursive: true, force: true}); rmSync(dir + OWNER, {force: true}); },
    release: () => letGo(owner, dir, false)};
}

/**
 * Puts right what deletions whose owner is gone left behind under root (the repo root; see the head of this file); a
 * deletion under way is left alone. It runs under the deletion's lock (DELETION_LOCK), so that a sweep and a deletion
 * never work in the holding folders at once. Call it not holding it. The answer names, in plain words, every folder the
 * sweep could not put right: one that waits for a person or an agent to decide (beslut), or one the next sweep tries
 * again.
 */
export async function sweep(root: string): Promise<Waiting[]> {
  const base = path.join(root, HOLD);
  let names: string[] = [];
  // (no holding folder: nothing aside; one that cannot be read is thrown, never taken for nothing aside)
  try { names = readdirSync(base); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  const notes = names.length ? await withLock(root, DELETION_LOCK, async () => sweepNow(base, root)) : [];
  // What waits is kept where the studio reads it (GET /api/lager), as this sweep found it, each note with its folder.
  try { if (notes.length) writeFileSync(path.join(root, WAITING), JSON.stringify({at: new Date().toISOString(), vantar: notes}, null, 2) + '\n'); else rmSync(path.join(root, WAITING), {force: true}); }
  catch { /* said again by the next sweep */ }
  return notes;
}
/** A folder aside the sweep could not put right: in words, and whether it waits for a decision (else the next sweep tries again). */
export type Waiting = {dir: string; text: string; beslut: boolean};
/** Where the last sweep's notes are kept (from the repo root). */
export const WAITING = '.runtime/raderas-vantar.json';
/** The last sweep's notes whose folder is still there: what the studio shows (GET /api/lager). */
export function waiting(root: string): Waiting[] {
  let kept: {vantar?: unknown};
  try {
    const text = textOrNull(path.join(root, WAITING));
    if (text === null) return [];
    kept = JSON.parse(text);
  } catch (error) {
    // (a list that cannot be read is said where the studio shows it, never shown as nothing waiting)
    const hold = path.join(root, HOLD);
    return existsSync(hold) ? [{dir: hold, beslut: false, text: `Listan över raderingar åt sidan som väntar (${WAITING}) går inte att läsa (${(error as NodeJS.ErrnoException).code ?? message(error)}): nästa radering, eller studion när den startar, gör den igen.`}] : [];
  }
  return (Array.isArray(kept?.vantar) ? kept.vantar as Waiting[] : []).filter(v => typeof v?.dir === 'string' && typeof v.text === 'string' && existsSync(v.dir));
}
/**
 * What the sweep says of a folder whose files could not all move back, in his words: what lies aside, where, and why.
 * A file whose place holds something new waits for a decision (which of the two is to stand); any other is tried again.
 */
function leftNote(dir: string, left: readonly Left[]): Waiting {
  const count = (n: number) => n === 1 ? 'en fil' : `${n} filer`, where = path.join(dir, FILES);
  const names = (list: readonly Left[]) => list.slice(0, 5).map(l => l.rel).join(', ') + (list.length > 5 ? ` och ${list.length - 5} till` : '');
  const held = left.filter(l => l.taken), other = left.filter(l => !l.taken);
  const again = other.length ? `${count(other.length).replace(/^e/, 'E')} kunde inte läggas tillbaka nu (${leftWords(other.slice(0, 5))}): nästa radering försöker igen.` : '';
  if (!held.length) return {dir, beslut: false, text: `En radering stoppades innan den var klar. ${again} Det som inte kom tillbaka ligger kvar åt sidan i ${where}.`};
  return {dir, beslut: true, text: `En radering stoppades innan den var klar, och ${count(held.length)} kunde inte läggas tillbaka: det ligger något nytt på samma plats (${names(held)}). Inget är överskrivet: det gamla ligger kvar åt sidan i ${where}. Du avgör vilket som gäller: tas det nya bort lägger nästa radering tillbaka det gamla, och tas mappen åt sidan bort gäller det nya.${again ? ` ${again}` : ''}`};
}
function sweepNow(base: string, here: string): Waiting[] {
  let names: string[] = [];
  try { names = readdirSync(base); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []; throw error; }
  const held: {dir: string; db: DatabaseSync; root: string | null; whoWhy: string | null}[] = [], notes: Waiting[] = [], living: string[] = [];
  for (const name of names) {
    const dir = path.join(base, name);
    if (name.endsWith(OWNER)) { // a lock whose folder is gone
      const of = dir.slice(0, -OWNER.length);
      if (!existsSync(of)) {
        try { const db = claim(of); if (db) letGo(db, of, true); }
        catch (error) { notes.push({dir, beslut: false, text: `Ett lås vars mapp åt sidan är borta (${dir}) går inte att ta bort nu (${message(error)}): nästa svep försöker igen.`}); }
      }
      continue;
    }
    try { if (!lstatSync(dir).isDirectory()) continue; } catch { continue; }
    let db: DatabaseSync | null;
    try { db = claim(dir); }
    catch (error) {
      // Not known to be dead: its marks are kept as a living one's, and it is named.
      living.push(dir);
      notes.push({dir, beslut: false, text: `En radering åt sidan (${dir}) går inte att pröva nu: ${message(error)} Den lämnas som den ligger, och nästa svep försöker igen.`});
      continue;
    }
    if (!db) { living.push(dir); continue; } // its owner lives: a deletion under way
    // Which checkout it belongs to (vem.json): a folder that does not say is never put back from here, and is named below.
    let root: string | null = null, whoWhy: string | null = null;
    try { root = (JSON.parse(readFileSync(path.join(dir, WHO), 'utf8')) as {root?: unknown}).root as string; if (typeof root !== 'string') { root = null; whoWhy = `${WHO} säger ingen rot`; } }
    catch (error) { whoWhy = (error as NodeJS.ErrnoException).code === 'ENOENT' ? `${WHO} saknas` : `${WHO} går inte att läsa (${(error as NodeJS.ErrnoException).code ?? message(error)})`; }
    held.push({dir, db, root, whoWhy});
  }
  try {
    // 1. Steps that were stopped halfway: put back before anything else, as one may have marked another folder. A step that
    // is not put back whole keeps its files aside and its log, and is named for a person or an agent to decide.
    const stuck = new Set<string>();
    for (const h of held) {
      if (existsSync(path.join(h.dir, MARK))) continue;
      // Another checkout's folder: neither its step nor its files are put back from here.
      if (h.root && realRoot(h.root) !== realRoot(here)) {
        stuck.add(h.dir);
        notes.push({dir: h.dir, beslut: true, text: `En radering stoppades innan den var klar, och mappen åt sidan (${h.dir}) hör till en annan utcheckning (${h.root}) än den här: inget flyttas eller skrivs dit härifrån. Du avgör: flytta filerna i ${path.join(h.dir, FILES)} för hand dit de hör, eller ta bort mappen om raderingen ska gälla.`});
        continue;
      }
      const r = replay(path.join(h.dir, LOG), here);
      if (r.whole) { rmSync(path.join(h.dir, LOG), {force: true}); continue; } // put back whole: a folder with no step, before its files move
      stuck.add(h.dir);
      let what = 'filerna';
      try { what = [...new Set(filesIn(h.dir).map(f => path.posix.dirname(f)))].join(', ') || what; } catch { /* named by the folder */ }
      notes.push(r.refused
        ? {dir: h.dir, beslut: true, text: `Raderingen av ${what} stoppades mitt i sitt steg, och ${r.why}. Inget har lagts tillbaka: filerna ligger kvar åt sidan i ${h.dir}, och stegets logg (${path.join(h.dir, LOG)}) visar vilka filer raderingen hann skriva. Skriv inte tillbaka loggens hela texter: de skulle skriva över det som skrevs efter stoppet. En människa eller en agent avgör: lägg för hand tillbaka bara det raderingen själv ändrade i de filerna och flytta sedan filerna tillbaka, eller låt raderingen gälla och ta bort mappen.`}
        : {dir: h.dir, beslut: false, text: `Raderingen av ${what} stoppades mitt i sitt steg och lades bara delvis tillbaka nu (${r.why}): filerna och loggen ligger kvar åt sidan i ${h.dir}, och nästa svep försöker igen.`});
    }
    // 2. Folders whose mark was never written: their files back where they lay. What could not go back stays aside and
    // is said: a place that holds something new waits for a decision, anything else for the next sweep.
    for (const h of held) {
      if (existsSync(path.join(h.dir, MARK)) || stuck.has(h.dir)) continue;
      if (!h.root) {
        // (stopped before it moved anything, it holds no file, and goes; one that holds files waits for a decision)
        let files: string[] | null = null;
        try { files = filesIn(h.dir); } catch { /* named below */ }
        if (files && !files.length) { try { rmSync(h.dir, {recursive: true, force: true}); continue; } catch { /* named below */ } }
        notes.push({dir: h.dir, beslut: true, text: `En radering stoppades innan den var klar, och mappen åt sidan (${h.dir}) säger inte vilken utcheckning den hör till (${h.whoWhy}): inget flyttas tillbaka härifrån. Du avgör: flytta filerna i ${path.join(h.dir, FILES)} för hand dit de hör, eller ta bort mappen om raderingen ska gälla.`});
        continue;
      }
      let left: Left[];
      try { left = moveBack(h.dir, h.root, filesIn(h.dir)); } catch (error) { left = [{rel: 'filerna', why: message(error)}]; }
      if (left.length) notes.push(leftNote(h.dir, left));
    }
    // 3. Folders with their mark: deleted, unless a step that is not wholly put back (one that waits, or one whose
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
