// The persons of the studio's page Avatarer: everyone who has pictures in personen/bilder/<person>/ or
// measures in personen/personer/<person>.json, with her pictures, the measures taken out of them, whether her persondocka
// exists, and how far a new dealer of her has come. The
// same facts, read from the same files, as `python personen/ny_dealer.py <person> --lage` prints (ny_dealer.py
// lage(), with its defaults: seat 4, no --prov, no --omgang). Reads only; nothing here starts a step.
import {existsSync, readdirSync, readFileSync, realpathSync, statSync} from 'node:fs';
import path from 'node:path';

const PE = 'personen', DK = 'dockan';
/** A person's folder in personen/bilder/, as the server takes it from an address. */
export const PERSON = /^[a-z0-9][a-z0-9-]*$/;
/** The three pictures of a person, in the order they are shown; a file is one of them when its name holds the word
 * (personen/matt-ur-bilder/matt_ur_bilder.py picks them the same way). */
export const PICTURES = ['portratt', 'helfigur', 'halvfigur'] as const;
export type Picture = typeof PICTURES[number];
const IMAGE = /\.(?:jpe?g|png|webp)$/i;
/** The body measures the page shows, as personen/personer/<person>.json has them under `kroppen` (meters). */
export const MEASURES = ['langd', 'sw', 'ua', 'fa', 'ht', 'huvud_h', 'huvud_b'] as const;
export type Measure = typeof MEASURES[number];
/** The steps of a new dealer, in the order ny_dealer.py --lage lists them. */
export const STEPS = ['matt', 'ritning', 'docka', 'system', 'samling', 'giv', 'dockfilm', 'rutor', 'anrop'] as const;
export type Step = typeof STEPS[number];

export type Person = {
  /** The folder in personen/bilder/. */
  name: string;
  /** The file of each picture that exists. */
  pictures: Partial<Record<Picture, string>>;
  /** The measures out of the pictures, in meters; null when she is not measured. */
  measures: Partial<Record<Measure, number>> | null;
  /** Her doll's name (from her measure file, else her first name), whether dockan knows it and whether its model is built. */
  doll: {name: string; registered: boolean; built: boolean};
  /** What exists of each step. */
  steps: Record<Step, boolean>;
  /** The motions her doll plays. */
  motions: number;
  /** The paid calls as prepared: what they cost together, how many have their result in place and what is left to place. */
  calls: {credits: number; placed: number; of: number; left: number} | null;
};

const json = (file: string): unknown => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };
const record = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {});
const names = (dir: string): string[] => { try { return readdirSync(dir).sort(); } catch { return []; } };
const isFile = (file: string) => { try { return statSync(file).isFile(); } catch { return false; } };

/** The file of each of a person's three pictures that lies in her folder. */
export function picturesOf(casino: string, name: string): Partial<Record<Picture, string>> {
  const found: Partial<Record<Picture, string>> = {};
  for (const file of names(path.join(casino, PE, 'bilder', name))) {
    if (!IMAGE.test(file)) continue;
    const stem = file.replace(/\.[^.]+$/, '').toLowerCase();
    for (const kind of PICTURES) if (stem.includes(kind)) found[kind] = file;
  }
  return found;
}

/** The dolls dockan knows (dockan/kropp/persondockor.ts, one row per doll, as ny_dealer.py reads them); the 3D scene's list of dealers names them by it too (studion/server/klipp-routes.ts). */
export function registered(casino: string): Set<string> {
  let text = ''; try { text = readFileSync(path.join(casino, DK, 'kropp', 'persondockor.ts'), 'utf8'); } catch {}
  return new Set([...text.matchAll(/^  ([a-z][a-z0-9]*): \{.*\},$/gm)].map(m => m[1]));
}

/** The prepared paid calls of a run: the latest take of each clip counts, and a call is placed when its result lies where it says. */
function calls(casino: string, dir: string): Person['calls'] {
  const credits = Number(record(record(json(path.join(dir, 'kostnad.json'))).krediter).A_alla);
  if (!Number.isFinite(credits)) return null;
  const latest = new Map<string, {take: number; call: Record<string, unknown>}>();
  for (const file of names(dir)) {
    if (!file.endsWith('.json') || file === 'kostnad.json') continue;
    const clip = /^(klipp-\d+)(?:-t(\d+))?\.json$/.exec(file), key = clip ? clip[1] : file, take = clip ? Number(clip[2] ?? 1) : 1;
    if (!latest.has(key) || take > latest.get(key)!.take) latest.set(key, {take, call: record(json(path.join(dir, file)))});
  }
  const saved = [...latest.values()].map(x => x.call).filter(c => typeof c.ut === 'string' && c.ut);
  const waiting = saved.filter(c => !existsSync(path.join(casino, c.ut as string)));
  return {credits, placed: saved.length - waiting.length, of: saved.length, left: waiting.reduce((sum, c) => sum + (Number(c.expectCredits) || 0), 0)};
}

/** One person, read from the disk. */
export function person(casino: string, name: string, known: ReadonlySet<string> = registered(casino)): Person {
  const pe = path.join(casino, PE), read = json(path.join(pe, 'personer', `${name}.json`)), file = record(read);
  // Measured: the file is there and can be read. ny_dealer.py stops on one that cannot, so the page does not call it done.
  const measured = !!read && typeof read === 'object' && !Array.isArray(read);
  const own = record(file.docka).namn, doll = typeof own === 'string' && own ? own : name.split(/[^a-z0-9]/)[0];
  // A doll's name is small letters and digits (ny_dealer.py refuses another): with any other name she has no doll, also
  // where the file system would find "Anna" as "anna".
  const named = /^[a-z][a-z0-9]*$/.test(doll);
  const body = record(file.kroppen), measures: Partial<Record<Measure, number>> = {};
  for (const key of MEASURES) { const value = record(body[key]).varde; if (typeof value === 'number' && Number.isFinite(value)) measures[key] = value; }
  const motions = path.join(casino, DK, 'rorelser'), collection = path.join(motions, `samling-${doll}.json`);
  const deal = record(record(json(collection)).forval).p4;
  const run = path.join(pe, 'korningar', name), film = path.join(run, 'dockfilm');
  const built = named && isFile(path.join(casino, DK, 'bygge', 'modeller', 'docka', `standarddocka_${doll}.glb`));
  return {
    name, pictures: picturesOf(casino, name), measures: measured ? measures : null,
    doll: {name: doll, registered: named && known.has(doll), built},
    steps: {
      matt: measured,
      ritning: isFile(path.join(run, 'matt-ur-bilder', 'matning.png')),
      docka: built,
      system: named && known.has(doll),
      samling: named && isFile(collection),
      giv: named && typeof deal === 'string' && isFile(path.join(motions, `${deal}.json`)),
      dockfilm: names(film).some(f => /^dockfilm-.*-nyckel\.mp4$/.test(f)),
      rutor: isFile(path.join(film, 'dockans-rutor.json')),
      anrop: isFile(path.join(film, 'anrop', 'kostnad.json')),
    },
    motions: named ? names(motions).filter(f => f.startsWith(`lyft-${doll}-`) && f.endsWith('.json')).length : 0,
    calls: calls(casino, path.join(film, 'anrop')),
  };
}

/** Everyone who has at least one of the three pictures, and everyone who is measured (the measures are in Git, the
 * pictures only on the computer that has them), by name. */
export function persons(casino: string): Person[] {
  const known = registered(casino), pe = path.join(casino, PE);
  const pictured = names(path.join(pe, 'bilder')).filter(name => PERSON.test(name) && Object.keys(picturesOf(casino, name)).length > 0);
  const measured = names(path.join(pe, 'personer')).filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)).filter(name => PERSON.test(name));
  return [...new Set([...pictured, ...measured])].sort().map(name => person(casino, name, known));
}

/** Where a person's picture lies, or null: only one of her three pictures, and only a file that really lies in her own
 * folder (no link out of it). */
export function pictureFile(casino: string, name: string, kind: string): string | null {
  if (!PERSON.test(name) || !(PICTURES as readonly string[]).includes(kind)) return null;
  const file = picturesOf(casino, name)[kind as Picture];
  if (!file) return null;
  try {
    const folder = realpathSync(path.join(casino, PE, 'bilder', name)), real = realpathSync(path.join(folder, file));
    return path.dirname(real) === folder && statSync(real).isFile() ? real : null;
  } catch { return null; }
}
