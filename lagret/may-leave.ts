// What may leave this computer for a service on the net (the external judge at OpenAI, the hired machine at RunPod, the
// paid calls to Runway in filmen/runway-api.ts): one check for every tool that sends a file, made on the file's REAL
// path, before anything of it is read.
// A path as it is written says little: a link or a junction under slask/ can lead into live-bj/ (the film of real
// dealers and everything cut from it) or private/ (his own photos), and `..` can climb out of a folder. So the path is
// resolved on the disk first (realpath), and the answer is the resolved path, which is the one the caller then reads.
// The rule is a list of what is allowed, not of what is forbidden: the file must really lie under one of the folders
// the tool names (`under`, from the repo root), inside the repo. On top of that, three things never leave whatever a tool
// allows: anything under a folder named live-bj or private (also slask/live-bj/, where the film's frames are cut for
// the measuring), and a key file (.env*). A file with more than one name on the disk (a hard link) is refused too: its
// other name can lie in live-bj/, and no path tells.
// Test: lagret/tester/may-leave.test.ts.
import {realpathSync, statSync} from 'node:fs';
import path from 'node:path';

/** Folder names that never leave, wherever they stand in the real path. */
export const NEVER = ['live-bj', 'private'] as const;
const WHY: Record<string, string> = {'live-bj': 'ligger under live-bj/ (riktiga dealrar)', private: 'ligger under private/ (hans egna foton)'};

/** real: the resolved path, the one to read. rel: the same from the repo's real root, with forward slashes. why: the refusal. */
export type Leave = {real: string; rel: string; why: null} | {real: null; rel: null; why: string};
const no = (why: string): Leave => ({real: null, rel: null, why});
const real = (p: string): string | null => { try { return realpathSync.native(path.resolve(p)); } catch { return null; } };
/** Whether child really lies inside parent (both resolved): path.relative compares without case on Windows. */
const inside = (parent: string, child: string) => { const rel = path.relative(parent, child); return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel); };

/**
 * Where a path really lies, when that is inside the repo (root), under one of the folders `under` (from the root) and
 * under nothing that never leaves; else why not. For a folder (a proof's folder) or a file.
 */
export function reallyUnder(target: string, root: string, under: readonly string[]): Leave {
  const at = real(target), base = real(root);
  if (!at) return no('finns inte');
  if (!base) return no('ligger utanför repot');
  if (!inside(base, at)) return no('ligger utanför repot');
  // (the names of the real path from the repo root, without case: Windows opens LIVE-BJ as live-bj)
  const parts = path.relative(base, at).split(path.sep).map(p => p.toLowerCase());
  const never = NEVER.find(name => parts.includes(name));
  if (never) return no(WHY[never]);
  if (parts.some(p => p.startsWith('.env'))) return no('är en nyckelfil');
  const allowed = under.some(folder => { const f = real(path.join(root, folder)); return !!f && (f === at || inside(f, at)); });
  if (!allowed) return no(`ligger inte under ${under.join(' eller ')}`);
  return {real: at, rel: path.relative(base, at).split(path.sep).join('/'), why: null};
}

/**
 * A file that may be sent: its real path (read THAT, not the path as written), or why it is refused. It must be a plain
 * file with one name on the disk, really lying under one of the folders `under` (reallyUnder).
 */
export function mayLeave(file: string, root: string, under: readonly string[]): Leave {
  const where = reallyUnder(file, root, under);
  if (!where.real) return where;
  let st; try { st = statSync(where.real); } catch { return no('finns inte'); }
  if (!st.isFile()) return no('är ingen fil');
  if (st.nlink > 1) return no('har fler än ett namn på disken (en hård länk): det andra kan ligga där inget får skickas');
  return where;
}
