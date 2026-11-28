// A hard deletion that cannot end half done (tools/media-thin.ts removeOnWord hard, tools/lager-remove.ts). Every file that
// is to go is first moved out of its place into a holding folder, blackjack-dealer/.runtime/raderas/<when>-<pid>-<n>/, its
// path from the root kept inside it. A rename fails on a file another program holds exactly as a deletion would, so a held
// file stops the deletion before anything else has changed: what was moved goes back. Only then are the registers changed,
// and in that same step the caller writes the folder's mark (MARK); only then is the folder deleted.
// A folder left behind is cleared by the next deletion (sweep): with the mark (its deletion failed) it is deleted; without
// it, once its process has died (it stopped before the registers let go), its files go back where they lay.
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';

/** Where the holding folders lie, from blackjack-dealer. */
export const HOLD = '.runtime/raderas';
/** The file the caller writes in the same step as its registers: they have let the files go. */
const MARK = 'registren-har-slappt', WHO = 'vem.json', FILES = 'filer';
export const MARK_TEXT = 'Registren har släppt filerna: mappen raderas.\n';

export type Aside = {
  /** The holding folder, and the mark to write with the registers. */
  dir: string; mark: string;
  /** The files that were moved, from the root, with their size. */
  files: {rel: string; bytes: number}[];
  /** Moves every file back where it lay; the files that could not go back are named, with why (they stay in the folder). */
  back(): Left[];
  /** Deletes the folder (after the registers let go). */
  drop(): void;
};

/** A file that could not go back to its place, and why. */
export type Left = {rel: string; why: string};
const message = (error: unknown) => error instanceof Error ? error.message : String(error);
/** The files left, in words. */
export const leftWords = (left: readonly Left[]) => left.map(l => `${l.rel} (${l.why})`).join(', ');
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === 'EPERM'; } };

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
 * Moves files (paths from root, each a plain file or a link) into a new holding folder under base. All or none: one that
 * cannot go stops it, and the ones already moved go back; the error says it, and names any that could not go back.
 */
export function setAside(root: string, base: string, files: readonly string[]): Aside {
  const dir = path.join(base, `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${randomUUID().slice(0, 8)}`);
  mkdirSync(path.join(dir, FILES), {recursive: true});
  writeFileSync(path.join(dir, WHO), JSON.stringify({pid: process.pid, root}) + '\n');
  const moved: {rel: string; bytes: number}[] = [];
  const back = () => moveBack(dir, root, moved.map(m => m.rel));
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
  return {dir, mark: path.join(dir, MARK), files: moved, back, drop: () => rmSync(dir, {recursive: true, force: true})};
}
/** Where a file of a holding folder lies, from root (for a receipt). */
export const heldAt = (aside: Pick<Aside, 'dir'>, root: string, rel: string) => path.relative(root, path.join(aside.dir, FILES, rel)).replace(/\\/g, '/');

/** Clears the holding folders a deletion left behind (see the head of this file); a deletion under way is left alone. */
export function sweep(base: string): void {
  let names: string[] = [];
  try { names = readdirSync(base); } catch { return; }
  for (const name of names) {
    const dir = path.join(base, name);
    try {
      if (existsSync(path.join(dir, MARK))) { rmSync(dir, {recursive: true, force: true}); continue; }
      const who = JSON.parse(readFileSync(path.join(dir, WHO), 'utf8')) as {pid: number; root: string};
      if (alive(who.pid)) continue;
      const rels: string[] = [];
      const walk = (rel: string) => { for (const e of readdirSync(path.join(dir, FILES, rel), {withFileTypes: true})) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(r); else rels.push(r); } };
      walk('');
      moveBack(dir, who.root, rels);
    } catch { /* a folder that says nothing is left as it is */ }
  }
}
