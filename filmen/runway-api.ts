// The one way to Runway's developer API: the key in filmen/.env.local (or the repo root's .env.local), the developer
// project's credits. Everything is counted from the repo root, found from this file's own place: the ledger, the mandate
// file and a call file's "$file:<path>" are the same wherever the command is typed. A paid call is a call
// file ({ name, what, endpoint, body with "$file:<path>", expectCredits }; personen/ny_dealer.py writes them),
// placed with `place` and fetched with `collect` (.claude/skills/bestalla-film/SKILL.md).
//
// Every paid call stands in ONE ledger (.runtime/runway-api/ledger.json in the main checkout, outside Git; a working copy
// made with git worktree counts against the same one, filmen/liggare.ts ledgerHome) BEFORE it is sent, written under the
// ledger's lock (filmen/liggare.ts withLedgerLock). A call with requestedAt and no task id is OSÄKER: the call may
// have gone, and it is never sent again; so is one Runway answered without saying whether it went (5xx, or 200 with no
// task id), and both count in the agents' day. A refusal before the ledger has the call (NotSent: the call file, a cap,
// the price, the floor, a file that may not be sent or cannot be measured, the uploads, the balance question answered 429
// or 5xx) sent nothing and writes nothing in the ledger, so the same call can be placed again. A call that went but whose
// answer the ledger could not take in keeps the answer beside it (.runtime/runway-api/svar/, where collect and task find
// the task id, until the next booking takes it in).
//
// Nothing a call file says is taken on trust (callOf, sentOf). The ledger entry is built here from the call's own six
// fields; what only this program writes (jakob, error, cost, taskId …) cannot be set in a call file. Everything a call
// sends is a file that really lies in a proof or a person's folders (fileOf, SENDABLE; never an address, a key file, a
// hidden folder, the film of real dealers under live-bj/, his photos under private/, or anything outside, however the
// path or a link names it), known by its first bytes as a picture or else measured with ffprobe as a film, before
// anything is uploaded; the price is counted from that. The call goes only to Runway's own host (runwayUrl), to an
// address the price table holds for. Nothing Runway answers is taken on trust either: an upload without its runway://
// address, a delivery that is no https address, or an answer that is no task is an error in words, never a crash or a
// call with a picture missing.
// The caps are filmen/fullmakt.json's (filmen/fullmakt.ts capRefusal, floorRefusal), the main checkout's as the ledger
// is (a working copy's own copy of the file is not read): the switch, the call's price against the price table (the
// list price, times outputCount), maxPerOrder for one call and the floor of the pot (held under the ledger's lock
// against calls that are under way), for everyone; and for a call the agent decides itself the standing mandate: at
// most askAbove, and within the agents' perDayCredits, counted from the ledger at no less than the price each call was
// placed at. A larger one only with Jakob's yes (--jakob, his words and the date, kept in the ledger). The key is read
// here and never printed; a signed address is never printed or written; the upload addresses lie only in
// .runtime/runway-api/. Never `node -e`.
//
//   node filmen/runway-api.ts org                         the balance and the tier (free)
//   node filmen/runway-api.ts preview <call.json>        checks local files, price and the ledger offline
//   node filmen/runway-api.ts place <call.json> [--jakob "<his words and date>"]
//   node filmen/runway-api.ts collect <name> <outFile>    waits for that call and saves its output (several: <outFile>, <name>-2.<ext> …)
//   node filmen/runway-api.ts task <name>                 a call's state (free), with no address
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { BODY_FIELDS, callsOf, capRefusal, endpointProblem, floorRefusal, isAddress, priceOf, type Policy } from './fullmakt.ts';
import { ledgerHome, readLedgerSync, withLedgerLock, writeLedger } from './liggare.ts';
import { replaceFileSync } from '../lagret/write-lock.ts';
import { mayLeave } from '../lagret/may-leave.ts';

/** The repo root, from this file's own place (filmen/): never the folder the command was typed in. */
const CASINO = path.resolve(import.meta.dirname, '..');
/** The addresses of the files this checkout has uploaded, by their content. */
type Profile = 'casino' | 'scoutgaming';
const SCOUT_KEY = 'filmen/.env.scoutgaming';
/** Where the key is looked for, in this order; a variable that is already set wins. */
const KEY_FILES = ['filmen/.env.local', '.env.local'];
/** The second key's name in the key files: the key of the other developer project at Runway (Scoutgaming). */
const SECOND_KEY = 'RUNWAY_API_KEY_ANDRA';
const BASE = 'https://api.dev.runwayml.com', VERSION = '2024-11-06';

/**
 * A call, as a call file says it and callOf has read it. inputSeconds: what the writer says the films it sends are long,
 * together; the client measures them, and what the file says never lowers what was measured.
 */
type Call = { name: string; what: string; endpoint: string; body: Record<string, unknown>; expectCredits: number; inputSeconds?: number };
/** A call in the ledger: the call's own fields (inputSeconds here is the length the price was counted from), and what only this program writes (OWN). */
type Entry = Call & {
  files: Record<string, { sha256: string; bytes: number }>; requestedAt: string; profile?: Profile; jakob?: string;
  taskId?: string; status?: string; error?: string; failure?: string; cost?: number; balanceBefore?: number; balanceAfter?: number;
  finishedAt?: string; delivery?: Delivered; deliveries?: Delivered[];
};
/** A delivery saved on this computer. delivery is the first output; deliveries every one, when a call asked for several (outputCount). */
type Delivered = { path: string; sha256: string; bytes: number };
type Ledger = { about: string; pot: string; orders: Entry[] };

/** A refusal before the call went: nothing was sent, and nothing was paid. */
export class NotSent extends Error {}

/**
 * The fields of a ledger entry that only this program writes: who said yes, when the call went, how Runway answered and
 * what it drew. The agents' day is counted from them (filmen/fullmakt.ts agentSpentOn), so a call file that names one
 * is refused whole: his yes is given with --jakob, and the rest is Runway's answer.
 */
const OWN = ['profile', 'files', 'requestedAt', 'jakob', 'taskId', 'status', 'error', 'failure', 'cost', 'balanceBefore', 'balanceAfter', 'finishedAt', 'delivery', 'deliveries', 'order'] as const;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/**
 * A call file's content read as a call: its six own fields and nothing else. Whatever else the file holds is the
 * writer's own notes (personen/ny_dealer.py writes ut and efter) and stays in the file. Throws NotSent for a file that
 * is no call, that names a field of the program's, or whose address is none the price table holds for.
 */
export function callOf(raw: unknown): Call {
  const no = (words: string): never => { throw new NotSent(`${words} Inget skickades.`); };
  if (!isRecord(raw)) return no('Anropsfilen ska vara { name, what, endpoint, body, expectCredits }: den här är inget anrop.');
  const set = OWN.filter((field) => field in raw);
  if (set.length) no(`Anropsfilen sätter ${set.join(', ')}: det skriver bara programmet i liggaren, aldrig en anropsfil.${set.includes('jakob') ? ' Hans ja ges med place <call.json> --jakob "<hans ord och datum>".' : ''}`);
  const { name, what, endpoint, body, expectCredits, inputSeconds } = raw;
  if (!(typeof name === 'string' && name.trim() !== '' && name.length <= 200 && typeof what === 'string' && typeof endpoint === 'string' && isRecord(body) && typeof expectCredits === 'number'))
    return no('Anropsfilen ska vara { name, what, endpoint, body, expectCredits }: name, what och endpoint är text, body anropets innehåll och expectCredits ett tal.');
  const address = endpointProblem(endpoint);
  if (address) no(`Anropets ${address}`);
  if (inputSeconds !== undefined && !(typeof inputSeconds === 'number' && Number.isFinite(inputSeconds) && inputSeconds > 0)) no('inputSeconds i anropsfilen ska vara filmernas längd i sekunder, ett tal över noll.');
  return { name, what, endpoint, body, expectCredits, ...(inputSeconds === undefined ? {} : { inputSeconds: inputSeconds as number }) };
}

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const now = () => new Date().toISOString();
const readJson = <T>(file: string, otherwise: T): T => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) : otherwise);
/** Writes a file of the client whole: a new file renamed over it, so that a reader never meets half of it. */
const save = (file: string, value: unknown) => replaceFileSync(file, JSON.stringify(value, null, 2) + '\n');
/**
 * The ledger, read whole (filmen/liggare.ts readLedgerSync waits out the moment of a write); a new one when there is
 * none. Throws when what is there is no ledger ({ orders: [ … ] }, every row a call's record): nothing is read into it,
 * written over it or sent on it.
 */
const ledger = (root = CASINO): Ledger => {
  const book = readLedgerSync(root);
  if (book === null) return {
    about: 'Varje betalt anrop genom API-nyckeln, skrivet före anropet (filmen/runway-api.ts). Beloppen rapporteras till huvudagenten.',
    pot: 'Runways utvecklarprojekt. Profilen på varje anrop anger vilket saldo det belastar.',
    orders: [],
  };
  if (!isRecord(book) || !Array.isArray(book.orders) || !book.orders.every(isRecord)) throw new Error('filen är ingen liggare: { "orders": [ … ] } med ett anrop per rad');
  return book as Ledger;
};
/**
 * Runway's answer to a call the ledger could not take in (its second booking failed, after the call had gone): one file
 * per call beside the ledger, where collect and task find the task id, until the next booking takes it into its entry.
 */
const ANSWERS = '.runtime/runway-api/svar';
type Answer = { name: string; profile?: Profile; at: string; taskId?: string; status?: string; error?: string; failure?: string; balanceAfter?: number };
/** The folder of the answers, beside the ledger (in the main checkout, as the ledger is: filmen/liggare.ts ledgerHome). */
const answers = (root: string) => path.join(ledgerHome(root), ANSWERS);
const answerFile = (root: string, name: string) => path.join(answers(root), `${sha(name).slice(0, 16)}.json`);
const answerOf = (root: string, name: string): Answer | null => { try { return JSON.parse(readFileSync(answerFile(root, name), 'utf8')) as Answer; } catch { return null; } };
/** Takes the answers that wait beside the ledger into their entries; the files to remove once the ledger is written. */
function takeIn(root: string, book: Ledger): string[] {
  let names: string[] = [], dir: string;
  try { dir = answers(root); names = readdirSync(dir).filter((n) => n.endsWith('.json')); } catch { return []; }
  const taken: string[] = [];
  for (const n of names) {
    const file = path.join(dir, n);
    let a: Answer;
    try { a = JSON.parse(readFileSync(file, 'utf8')) as Answer; } catch { continue; }
    const entry = book.orders.find((c) => c.name === a.name);
    if (!entry) continue;
    if (!entry.taskId && !entry.error && !entry.failure) for (const key of ['taskId', 'status', 'error', 'failure', 'balanceAfter'] as const) if (a[key] !== undefined) Object.assign(entry, { [key]: a[key] });
    taken.push(file);
  }
  return taken;
}
/**
 * A call's task id: in the answer that waits beside the ledger, read first (it is there while the ledger cannot take it,
 * and another process's booking may be taking it in), else in its ledger entry. A ledger that cannot be read is no answer.
 */
export function taskIdOf(root: string, name: string): string | null {
  const id = (v: unknown) => (typeof v === 'string' && v ? v : null);
  const waiting = id(answerOf(root, name)?.taskId);
  if (waiting) return waiting;
  try { return id(ledger(root).orders.find((c) => c.name === name)?.taskId) ?? id(answerOf(root, name)?.taskId); }
  catch { return id(answerOf(root, name)?.taskId); }
}
/**
 * The ledger read, changed and written whole under its lock (filmen/liggare.ts), so that no process drops another's
 * call; the answers that wait beside it are taken in on the way.
 */
const booked = <T>(root: string, change: (book: Ledger) => T): Promise<T> =>
  withLedgerLock(root, () => {
    const book = ledger(root), waiting = takeIn(root, book), out = change(book);
    writeLedger(root, book);
    for (const file of waiting) rmSync(file, { force: true });
    return out;
  });
const fail = (words: string): never => { console.error(`[RÖD] ${words}`); process.exit(1); };
const orFail = <T>(work: Promise<T>): Promise<T> => work.catch((error: Error) => fail(error.message));
/** The ledger, or the command ends in words: a ledger nobody can read is never taken as empty. */
const readable = (root = CASINO): Ledger => { try { return ledger(root); } catch (error) { return fail(`Liggaren går inte att läsa (${(error as Error).message}). Inget har frågats eller ändrats.`); } };

function authHeaders(profile: Profile, root: string) {
  let k: string | undefined;
  if (profile === 'scoutgaming') {
    // A named profile never inherits a key already loaded for another developer project: its key is the second key by
    // its own name (SECOND_KEY, in the key files beside the first, where Jakob put it 2026-12-03), or its own file.
    // Read without loading anything into the process's environment.
    const read = (file: string): Record<string, string | undefined> => { try { return parseEnv(readFileSync(file, 'utf8')); } catch { return {}; } };
    const home = ledgerHome(root), own = read(path.join(home, SCOUT_KEY));
    k = own.RUNWAY_API_KEY?.trim() || own.RUNWAYML_API_SECRET?.trim();
    for (const file of KEY_FILES) k ||= read(path.join(home, file))[SECOND_KEY]?.trim();
    if (!k) throw new NotSent(`Scoutgamings nyckel saknas: ${SECOND_KEY} i ${KEY_FILES.join(' eller ')}, eller RUNWAY_API_KEY i ${SCOUT_KEY}. Inget skickades.`);
  } else {
    for (const file of KEY_FILES) { try { process.loadEnvFile(path.join(root, file)); } catch { /* not there */ } }
    k = process.env.RUNWAY_API_KEY ?? process.env.RUNWAYML_API_SECRET;
    if (!k) throw new NotSent(`Runways nyckel saknas i ${KEY_FILES.join(' eller ')}. Inget skickades.`);
  }
  return { Authorization: `Bearer ${k}`, 'X-Runway-Version': VERSION, 'Content-Type': 'application/json' };
}
/**
 * How long a question to Runway may take before it is given up (a question that hangs never holds a paid answer back), and
 * how long the paid call itself may take: as long as Node's own limit was, so that a late answer still brings its task id.
 */
const TIMEOUT = 60_000, PAID_TIMEOUT = 300_000;
/**
 * The address of a route at Runway, always on Runway's own host: the key goes with every question, so a route that
 * would lead anywhere else ("@annan.test/…" makes Runway's host a user name at another) is an error, whoever wrote it.
 */
export function runwayUrl(route: string): string {
  const url = route.startsWith('/') && !route.startsWith('//') ? new URL(BASE + route) : null;
  if (!url || url.origin !== BASE || url.username || url.password) throw new Error(`${JSON.stringify(route).slice(0, 80)} är ingen adress hos Runway (${BASE}): nyckeln skickas aldrig någon annanstans.`);
  return url.href;
}
/** A question to Runway with the key. A redirect is an error: the key and a paid call go to the address asked, nowhere else. */
function apiFor(profile: Profile, root: string) {
  let headers: ReturnType<typeof authHeaders> | undefined;
  return async (method: string, route: string, body?: unknown, limit = TIMEOUT) => {
    const url = runwayUrl(route);
    headers ??= authHeaders(profile, root);
    const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(limit), redirect: 'error' });
    const text = await res.text();
    let json: any; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 500) }; }
    return { ok: res.ok, status: res.status, json };
  };
}
/** The balance, asked through ask (the API; a test gives its own). A refusal (429, 5xx), or an answer with no balance in it, is an error to catch, never an exit. */
export const balanceVia = (ask: (method: string, route: string) => Promise<{ ok: boolean; status: number; json: any }>) => async (): Promise<number> => {
  const r = await ask('GET', '/v1/organization');
  if (!r.ok || !Number.isFinite(r.json?.creditBalance)) throw new Error(`organization: ${r.status} ${String(JSON.stringify(r.json)).slice(0, 300)}`);
  return r.json.creditBalance as number;
};
/** An answer of Runway's as a record (a task, an upload, the organization), or an empty one when it is none (null, a list, a text): never a crash on what it lacks. */
const recordOf = (json: unknown): Record<string, any> => (isRecord(json) ? json : {});
type Ask = ReturnType<typeof apiFor>;

/**
 * The folders a call sends from, from the repo root: a proof's folder (domen/prov/<prov>/original/, where
 * personen/ny_dealer.py and nyckelbilder.py write the doll's film and frames and the anchor pictures), a person's
 * pictures (personen/bilder/<person>/: the standard pictures and the person's own photos, sent on Jakob's yes as the
 * ground for a new dealer) and a person's runs (personen/korningar/<person>/). Nothing else in the repo is sent.
 */
export const SENDABLE = ['domen/prov', 'personen/bilder', 'personen/korningar'] as const;
/**
 * The file a call names with "$file:<path>" (the path from the repo root), as its real place on the disk: read THAT. A
 * call sends only a file that really lies under SENDABLE (lagret/may-leave.ts mayLeave, the same check as for the
 * external judge): never the film of real dealers or anything cut from it (a folder live-bj anywhere in the real path),
 * his photos (private/), a key file, a file with a second name on the disk (a hard link), or anything outside, however
 * the path or a link, a junction or `..` names it. A path that leads outside the repo, or through a file or folder whose
 * name begins with a dot (.env.local with the key, .git, .runtime with the ledger), is refused before the disk is asked,
 * and the real path once more. Throws NotSent.
 */
export function fileOf(root: string, file: string): string {
  const no = (why: string): never => { throw new NotSent(`Filen ${file} ${why}. Inget skickades.`); };
  const within = (base: string, target: string) => {
    const rel = path.relative(base, target);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) no('ligger utanför repot: ett anrop skickar bara filer i repot, skrivna som "$file:<sökväg från repots rot>"');
    if (rel.split(/[\\/]/).some((part) => part.startsWith('.'))) no('ligger i en mapp eller har ett namn som börjar med punkt (som .env.local med nyckeln, .git och .runtime): sådant skickas aldrig');
  };
  const written = path.resolve(root, file);
  within(path.resolve(root), written);
  const leave = mayLeave(written, root, SENDABLE);
  if (leave.why !== null) return no(leave.why);
  within(realpathSync.native(root), leave.real);
  return leave.real;
}
/** A picture, by its first bytes: PNG, JPEG or WebP, the pictures Runway takes. Anything else a call sends is measured as a film. */
function isPicture(file: string): boolean {
  const head = Buffer.alloc(12), fd = openSync(file, 'r');
  try { readSync(fd, head, 0, 12, 0); } finally { closeSync(fd); }
  return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)
    || (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP');
}

/** Runway's own address of an uploaded file: what a call names it by. Anything else would send another picture, or none. */
const RUNWAY_URI = /^runway:\/\/\S+$/;
/**
 * A file's hosted address (runway://…), uploaded once per content and kept in .runtime for 20 hours. file: from the repo
 * root (fileOf). Runway's answer is not taken on trust: the file goes only to an https address, with the fields as
 * text, and the call names it only by a runway:// address; any other answer is an error (send: nothing is sent).
 */
async function upload(file: string, root: string, profile: Profile, api: Ask): Promise<string> {
  const store = path.join(root, '.runtime/runway-api', profile === 'casino' ? 'uploads.json' : 'uploads-scoutgaming.json');
  let known: Record<string, { uri?: unknown; at?: unknown; file?: unknown }>;
  try { known = readJson(store, {}); } catch { known = {}; } // a store nobody can read is no address: the file is uploaded again
  if (!isRecord(known)) known = {};
  const bytes = readFileSync(fileOf(root, file)), hash = sha(bytes), hit = known[hash];
  if (isRecord(hit) && typeof hit.uri === 'string' && RUNWAY_URI.test(hit.uri) && Date.now() - Date.parse(String(hit.at)) < 20 * 3600 * 1000) return hit.uri;
  const start = await api('POST', '/v1/uploads', { filename: path.basename(file), type: 'ephemeral' });
  if (!start.ok) throw new Error(`uploads: ${start.status} ${String(JSON.stringify(start.json)).slice(0, 300)}`);
  const answer = recordOf(start.json), fields = answer.fields, to = typeof answer.uploadUrl === 'string' ? URL.parse(answer.uploadUrl) : null, uri = answer.runwayUri;
  if (!(to && to.protocol === 'https:' && !to.username && !to.password && isRecord(fields) && Object.values(fields).every((v) => typeof v === 'string') && typeof uri === 'string' && RUNWAY_URI.test(uri)))
    throw new Error(`Runway svarade på uppladdningen av ${file} utan en https-adress att ladda upp till, fälten som text och en runway://-adress till filen: inget laddades upp`);
  const form = new FormData();
  for (const [k, v] of Object.entries(fields as Record<string, string>)) form.append(k, v);
  form.append('file', new Blob([bytes]), path.basename(file));
  const put = await fetch(to, { method: 'POST', body: form, signal: AbortSignal.timeout(PAID_TIMEOUT) });
  if (!put.ok) throw new Error(`uppladdningen av ${file}: ${put.status}`);
  known[hash] = { uri, at: now(), file };
  save(store, known);
  return uri;
}
/** The body with every "$file:<path>" uploaded, and the files' hashes. A path is counted from the repo root, and read through fileOf. */
async function filled(body: unknown, root: string, profile: Profile, api: Ask) {
  const files: Entry['files'] = {};
  const fill = async (node: unknown): Promise<unknown> => {
    if (typeof node === 'string' && node.startsWith('$file:')) { const f = node.slice(6), b = readFileSync(fileOf(root, f)); files[f] = { sha256: sha(b), bytes: b.length }; return upload(f, root, profile, api); }
    if (Array.isArray(node)) { const out = []; for (const n of node) out.push(await fill(n)); return out; }
    if (node && typeof node === 'object') { const out: Record<string, unknown> = {}; for (const [k, v] of Object.entries(node)) out[k] = await fill(v); return out; }
    return node;
  };
  return { body: await fill(body), files };
}

/**
 * The policy as it stands (filmen/fullmakt.json) in the checkout that holds the ledger (filmen/liggare.ts ledgerHome:
 * the main checkout, also for a working copy made with git worktree), or null when there is none or it cannot be read:
 * then every call is refused (filmen/fullmakt.ts rulesProblem). One day, one set of rules: a working copy's own copy of
 * the file, changed on its branch, never moves a cap or a price.
 */
const policyOf = (root: string): unknown => { try { return readJson<unknown>(path.join(ledgerHome(root), 'filmen/fullmakt.json'), null); } catch { return null; } };
/**
 * The account a command uses when it names none (no --profil): filmen/fullmakt.json's profile, casino when the file
 * does not say (Jakob 2026-12-03, about his second key: "för ni ska använda denna nu istället"). Only he changes it,
 * with the caps in the same file. A value that is neither account sends nothing. A call already placed keeps the account
 * it was placed on (orderProfile), whatever this says later.
 */
export function standardProfile(root = CASINO): Profile {
  const policy = policyOf(root), value = isRecord(policy) ? policy.profile : undefined;
  if (value === undefined || value === 'casino') return 'casino';
  if (value === 'scoutgaming') return 'scoutgaming';
  throw new NotSent('profile i filmen/fullmakt.json ska vara casino eller scoutgaming. Inget skickades.');
}

/** A film file's length in seconds, as ffprobe reads it (to the millisecond); file: from the repo root, as in "$file:". Throws where it cannot be measured. */
export function filmSeconds(file: string, root = CASINO): number {
  let out: string;
  try { out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path.resolve(root, file)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); }
  catch (error) { throw new Error((error as NodeJS.ErrnoException).code === 'ENOENT' ? 'ffprobe (FFmpeg) finns inte på den här datorn' : `ffprobe kunde inte läsa filen: ${String((error as { stderr?: unknown }).stderr ?? (error as Error).message).trim().slice(0, 200)}`); }
  const seconds = Number(out.trim());
  if (!(Number.isFinite(seconds) && seconds > 0)) throw new Error('ffprobe gav ingen längd');
  return Math.round(seconds * 1000) / 1000;
}

/** What send needs of the outside: the uploads, the balance, the call itself and a film file's length (a test gives its own, and nothing is paid). file: as the call names it, from the repo root. */
export type Runway = { profile?: Profile; filled: (body: unknown, root: string) => ReturnType<typeof filled>; balance: () => Promise<number>; post: (endpoint: string, body: unknown) => Promise<{ ok: boolean; status: number; json: any }>; filmSeconds: (file: string, root: string) => number | Promise<number> };
function runwayFor(profile: Profile, root = CASINO) {
  const api = apiFor(profile, root);
  return { profile, api, balance: balanceVia(api), filmSeconds,
    filled: (body: unknown, checkout: string) => filled(body, checkout, profile, api),
    post: (endpoint: string, body: unknown) => api('POST', endpoint, body, PAID_TIMEOUT) };
}

/** The call went and Runway answered, but the ledger could not take the answer in: the error carries it (and it waits beside the ledger). */
export class SentNotBooked extends Error {
  readonly answer: Partial<Entry>;
  readonly balanceAfter: number | undefined;
  constructor(message: string, answer: Partial<Entry>, balanceAfter: number | undefined) { super(message); this.answer = answer; this.balanceAfter = balanceAfter; }
  get taskId(): string | null { return this.answer.taskId ?? null; }
}

/**
 * What a call sends, looked at on this computer before anything is uploaded: the length of the films, together, or
 * undefined when it sends none. Every "$file:<path>" in the body is a file that may be sent (fileOf) and is a picture by
 * its first bytes, or else a film that ffprobe measures, whatever it is called and whatever key it stands under. An
 * address (https://, runway://, data:, with blank space around it too) is refused wherever it stands, and in the fields
 * that carry pictures and films (filmen/fullmakt.ts BODY_FIELDS media) every address-like text is: there only files go
 * ("$file:"), beside words such as a position or a tag. What is sent at an address cannot be seen or measured here, so a
 * call is never priced on what a call file says of it. What the file says of the films' length (inputSeconds) never
 * lowers what was measured. Throws NotSent.
 */
export async function sentOf(call: Call, root: string, runway: Pick<Runway, 'filmSeconds'>): Promise<number | undefined> {
  const named: string[] = [];
  const walk = (node: unknown, where: string, media: boolean, key: string | null): void => {
    if (typeof node === 'string') {
      if (node.startsWith('$file:')) named.push(node.slice(6));
      else if (isAddress(node) || (media && (key === null || key === 'uri')))
        throw new NotSent(`Anropet skickar en adress eller annan text (${where}) i stället för en fil: allt ett anrop skickar är filer i repot ("$file:<sökväg från repots rot>"), så att bilden syns och filmen mäts här innan något går. Inget skickades.`);
    } else if (Array.isArray(node)) node.forEach((n, i) => walk(n, `${where}[${i}]`, media, null));
    else if (isRecord(node)) for (const [k, v] of Object.entries(node)) {
      // (a field that carries media holds files itself, as videoUri does, or in a list or under uri)
      const carries = where === 'body' && Object.hasOwn(BODY_FIELDS, k) && BODY_FIELDS[k] === 'media';
      walk(v, `${where}.${k}`, media || carries, carries ? null : k);
    }
  };
  walk(call.body, 'body', false, null);
  let films = 0, measured = 0;
  for (const file of named) {
    if (isPicture(fileOf(root, file))) continue;
    const unmeasured = (why: string) => new NotSent(`Filen ${file} är varken en bild (PNG, JPEG eller WebP) eller en film som går att mäta${why}, så anropet går inte att prissätta. Inget skickades.`);
    const seconds = await Promise.resolve().then(() => runway.filmSeconds(file, root)).catch((error: Error) => { throw unmeasured(` (${error.message})`); });
    if (!(Number.isFinite(seconds) && seconds > 0)) throw unmeasured('');
    films++; measured += seconds;
  }
  return films ? Math.max(measured, call.inputSeconds ?? 0) : undefined;
}

/**
 * What calls that are under way may still draw from the pot beyond the balance as it was asked at `asked`: every call
 * the ledger has that had no answer when the balance was asked (answered: the names that had one, whose draw the
 * balance already shows) and that Runway has not refused since. A call older than the longest a paid call may take is
 * not under way any more: whatever it drew is in the balance.
 */
const underWay = (book: Ledger, answered: ReadonlySet<string>, asked: number, profile: Profile): number =>
  book.orders.filter((c) => (c.profile ?? 'casino') === profile && !c.error && !answered.has(c.name) && Date.parse(c.requestedAt) > asked - PAID_TIMEOUT - 60_000)
    .reduce((sum, c) => sum + (Number.isFinite(c.expectCredits) ? c.expectCredits : 0), 0);

/**
 * Sends one call that the ledger has never seen, within the caps; the ledger has it before the call goes. raw: a call
 * file's content, read here as a call (callOf); extra: Jakob's yes, the only thing a caller adds. The check and the
 * entry are one step under the ledger's lock, so two calls at once never both fit in what was left of the agents' day or
 * of the pot above its floor, and every later write reads the ledger again and changes only its own entry. A refusal
 * before the call is thrown as NotSent (a ledger or a policy that cannot be read is one: nothing is sent on rules or a
 * day nobody can read); any other error came after it, and the call may have gone (the entry stays OSÄKER).
 */
/** Local price and name checks shared by the preview and both checks around a paid send. */
function localRefusal(book: Ledger, policy: unknown, call: Call, own: boolean, inputSeconds: number | undefined): string | null {
  return book.orders.some(c => c.name === call.name) ? `${call.name} står redan i liggaren: ett anrop läggs en gång.`
    : capRefusal(policy, callsOf(book), call, own, new Date(), inputSeconds);
}

/** Reads the policy, local media and ledger. No upload, balance lookup or ledger entry. */
export async function preview(raw: unknown, root = CASINO, measure = filmSeconds) {
  const call = callOf(raw), inputSeconds = await sentOf(call, root, {filmSeconds: measure});
  const policy = policyOf(root), book = ledger(root), problem = localRefusal(book, policy, call, false, inputSeconds);
  if (problem) throw new NotSent(problem);
  const price = priceOf(call.body, (policy as Policy).prices, inputSeconds);
  if (!('credits' in price)) throw new NotSent('Pristabellen saknar pris för anropet.');
  return {name: call.name, model: call.body.model, endpoint: call.endpoint, inputSeconds: inputSeconds ?? null,
    outputSeconds: call.body.duration ?? null, priceCredits: price.credits, expectCredits: call.expectCredits,
    basis: price.basis, mandateProblem: localRefusal(book, policy, call, true, inputSeconds)};
}

export async function send(raw: unknown, extra: { jakob?: string } = {}, root = CASINO, runway: Runway = runwayFor('casino', root)): Promise<Entry> {
  const call = callOf(raw), jakob = typeof extra.jakob === 'string' && extra.jakob.trim() ? extra.jakob.trim() : undefined;
  // What the call sends is looked at first, on this computer: the films' length is part of the price the caps are held against.
  const inputSeconds = await sentOf(call, root, runway);
  const refusal = (book: Ledger) => localRefusal(book, policyOf(root), call, !jakob, inputSeconds);
  const unread = (error: unknown) => new NotSent(`Liggaren går inte att läsa (${(error as Error).message}): inget skickades.`);
  // Before the uploads, which are free but slow. A ledger that cannot be read refuses here: nothing has been sent.
  let early: string | null;
  try { early = refusal(ledger(root)); } catch (error) { throw unread(error); }
  if (early) throw new NotSent(early);
  const { body, files } = await runway.filled(call.body, root).catch((error: Error) => { throw error instanceof NotSent ? error : new NotSent(`Filerna gick inte att ladda upp: ${error.message}`); });
  // The calls that have their answer now: what they drew is in the balance that is asked next. Every other call is under way.
  let answered: Set<string>;
  try { answered = new Set(ledger(root).orders.filter((c) => c.taskId || c.error || c.failure).map((c) => c.name)); } catch (error) { throw unread(error); }
  const asked = Date.now();
  const before = await runway.balance().catch((error: Error) => { throw new NotSent(`Saldot gick inte att fråga om: ${error.message}`); });
  // The floor holds for every paid call (filmen/fullmakt.json), against the pot this call draws from: here as it was
  // asked, and under the ledger's lock once more with what the calls under way may still draw from it.
  const floor = floorRefusal(policyOf(root), before, call.expectCredits);
  if (floor) throw new NotSent(floor);
  await booked(root, (book) => {
    const no = refusal(book) ?? floorRefusal(policyOf(root), before, call.expectCredits, underWay(book, answered, asked, runway.profile ?? 'casino'));
    if (no) throw new NotSent(no);
    // The entry is the call's own fields and the program's: nothing else a call file holds reaches the ledger.
    book.orders.push({ name: call.name, what: call.what, endpoint: call.endpoint, body: call.body, expectCredits: call.expectCredits, ...(inputSeconds === undefined ? {} : { inputSeconds }), ...(jakob ? { jakob } : {}), files, requestedAt: now(), ...(runway.profile === 'scoutgaming' ? { profile: runway.profile } : {}), balanceBefore: before });
  }).catch((error: Error) => { throw error instanceof NotSent ? error : new NotSent(error.message); });
  const res = await runway.post(call.endpoint, body);
  // Runway's own no (4xx) made nothing and drew nothing. Any other answer without a task id (5xx from a gateway, 200 with
  // no id) does not say whether the task was made: the call is OSÄKER, counts in the agents' day and is never sent again.
  const words = `${res.status} ${JSON.stringify(res.json ?? null).slice(0, 900)}`;
  const answer: Partial<Entry> = res.ok && typeof res.json?.id === 'string' && res.json.id ? { taskId: res.json.id, status: 'LAGD' }
    : res.status >= 400 && res.status < 500 ? { error: words, status: 'MISSLYCKAD' } : { status: 'OSÄKER', failure: words };
  // The call has gone and is paid: its answer is written before anything else is asked of Runway, and is never lost.
  let entry: Entry;
  try { entry = await booked(root, (book) => Object.assign(book.orders.find((c) => c.name === call.name)!, answer)); }
  catch (error) {
    // It waits beside the ledger (collect finds it there, and the next booking takes it in), and the error carries it.
    let where = '';
    const keep = (more: Partial<Answer>) => writeFileSync(answerFile(root, call.name), JSON.stringify({ name: call.name, profile: runway.profile ?? 'casino', at: now(), ...answer, ...more } satisfies Answer, null, 2) + '\n');
    try { mkdirSync(answers(root), { recursive: true }); keep({}); where = ` Svaret står i ${ANSWERS}/, där collect hittar det, tills liggaren tar in det.`; } catch { /* the error still carries it */ }
    const balanceAfter = await runway.balance().catch(() => undefined);
    if (where && balanceAfter !== undefined) try { keep({ balanceAfter }); } catch { /* the answer is kept without it */ }
    const said = answer.taskId ? `med task ${answer.taskId}` : `utan task (${answer.error ?? answer.failure})`;
    throw new SentNotBooked(`Anropet gick och Runway svarade ${said}, saldot efter ${balanceAfter ?? 'okänt'}, men liggaren kunde inte ta in svaret: ${(error as Error).message}.${where}`, answer, balanceAfter);
  }
  // Then the balance, quietly: a question that fails (429, 5xx, a timeout) leaves the entry as it is.
  const balanceAfter = await runway.balance().catch(() => undefined);
  if (balanceAfter === undefined) return entry;
  return booked(root, (book) => Object.assign(book.orders.find((c) => c.name === call.name)!, { balanceAfter })).catch(() => entry);
}

/** A task's route at Runway: the id as one piece of the path, whatever it holds. */
const taskRoute = (taskId: string) => `/v1/tasks/${encodeURIComponent(taskId)}`;
/** What went wrong with a question that got no answer, in words that never carry the address asked (a signed address stays unprinted). */
const noAnswer = (error: unknown) => { const e = error as { name?: unknown; cause?: { code?: unknown } } | null; return [e?.name ?? 'fel', e?.cause?.code].filter(Boolean).map(String).join(' '); };
/**
 * The task id a command asks Runway about (the answer beside the ledger first), or the command ends in words: a ledger
 * nobody can read is said so before anything is asked, never taken as a call without a task.
 */
function taskIdFor(name: string): string {
  const id = taskIdOf(CASINO, name);
  if (id) return id;
  readable();
  return fail(`${name} har inget task-id i liggaren.`);
}
/** Waits for a call's task (25 minutes at most); the task when it has ended, or null. A question that gets no answer is asked again. */
async function ended(name: string, api: Ask) {
  const taskId = taskIdFor(name);
  for (let round = 0; round < 150; round++) {
    const res = await api('GET', taskRoute(taskId)).catch((error: unknown) => {
      if (error instanceof NotSent) return fail(error.message);
      return { ok: false, status: noAnswer(error), json: null };
    });
    const task = recordOf(res.json);
    if (res.ok && ['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(task.status)) return task;
    if (round % 6 === 0) console.log(now(), res.ok ? `${String(task.status)} ${task.progress ?? ''}` : `tasks ${res.status}`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
  return null;
}
/**
 * What Runway itself says a task drew, in whole credits, or undefined. Never the balance before the call minus the
 * balance at the collect: up to 25 minutes apart, that counts the other calls that went meanwhile and goes too low, or
 * below zero, when the pot was filled. Never an estimate either. Without Runway's own number the ledger has no cost,
 * and the agents' day counts the call at the price it was placed at (filmen/fullmakt.ts agentSpentOn), which is never
 * under the table's list price.
 */
export function drawnOf(task: unknown): number | undefined {
  const said = isRecord(task) && isRecord(task.cost) ? task.cost.credits : undefined;
  return typeof said === 'number' && Number.isSafeInteger(said) && said >= 0 ? said : undefined;
}
/** Writes how the task ended, and what Runway says it drew (drawnOf), into the ledger, with the newest balance. */
async function settle(name: string, balance: Runway['balance'], task: Record<string, unknown>, how: { status: 'HÄMTAD' } | { status: 'MISSLYCKAD'; failure: string }, more: Partial<Entry> = {}) {
  const balanceAfter = await balance().catch(() => undefined); // the task's end is written although the balance cannot be asked
  return orFail(booked(CASINO, (book) => {
    const entry = book.orders.find((c) => c.name === name);
    if (!entry) throw new Error(`${name} står inte i liggaren, så hur uppdraget slutade går inte att skriva in`);
    Object.assign(entry, more, how, { finishedAt: now() }, balanceAfter === undefined ? {} : { balanceAfter });
    const drawn = drawnOf(task);
    if (drawn !== undefined) entry.cost = drawn;
    return entry;
  }));
}
/**
 * The deliveries' addresses: every output of the task (a call with outputCount pays for each), or null when one of them
 * is no https address (a local address, a file on this computer, a number) or there is none: then nothing is fetched.
 */
function deliveriesOf(task: Record<string, unknown>): URL[] | null {
  const urls = (Array.isArray(task.output) ? task.output : []).map((o) => (typeof o === 'string' ? URL.parse(o) : null));
  return urls.length && urls.every((u) => u && u.protocol === 'https:' && !u.username && !u.password) ? (urls as URL[]) : null;
}
/** Where output i (from 0) is saved: the first at outFile, the others beside it as <name>-2.<ext>, <name>-3.<ext> … */
const outFileOf = (outFile: string, i: number) => (i === 0 ? outFile : path.join(path.dirname(outFile), `${path.parse(outFile).name}-${i + 1}${path.extname(outFile)}`));

/** Read the order through its own account, including an answer still waiting to be booked. Old entries use casino. */
export function orderProfile(root: string, name: string, requested?: Profile): Profile {
  const waiting = answerOf(root, name);
  const entry = waiting ?? ledger(root).orders.find(c => c.name === name);
  if (!entry) return requested ?? 'casino';
  const recorded = entry.profile ?? 'casino';
  if (recorded !== 'casino' && recorded !== 'scoutgaming') throw new NotSent('Okänd profil i anropets kvitto.');
  if (requested && requested !== recorded) throw new NotSent(`${name} hör till profilen ${recorded}.`);
  return recorded;
}

if (import.meta.main) { // (the command itself, however its path was typed or linked: a comparison of paths missed a junction)
  const argv = process.argv.slice(2);
  let profile: Profile | undefined;
  if (argv[0] === '--profil') {
    const value = argv.splice(0, 2)[1];
    if (value !== 'casino' && value !== 'scoutgaming') fail('Välj --profil casino eller --profil scoutgaming före kommandot.');
    profile = value as Profile;
  }
  if (argv.some(arg => arg === '--profil' || arg.startsWith('--profil='))) fail('Ange --profil en gång före kommandot.');
  const [cmd, ...args] = argv;
  if ((cmd === 'collect' || cmd === 'task') && args[0]) {
    try { profile = orderProfile(CASINO, args[0], profile); }
    catch (error) { fail(error instanceof NotSent ? error.message : `Liggaren går inte att läsa (${(error as Error).message}). Inget har frågats eller ändrats.`); }
  }
  // (the account: the one named with --profil, the placed call's own for task and collect, otherwise the file's)
  if (!profile) { try { profile = standardProfile(); } catch (error) { fail((error as Error).message); } }
  const runway = runwayFor(profile ?? 'casino'), api = runway.api;
  if (cmd === 'org') {
    if (args.length) fail('node filmen/runway-api.ts [--profil scoutgaming] org');
    const r = await api('GET', '/v1/organization').catch((error: unknown) => fail(error instanceof NotSent ? error.message : `Runway svarade inte (${noAnswer(error)}).`));
    const o = recordOf(r.json);
    console.log(JSON.stringify({ status: r.status, creditBalance: o.creditBalance ?? null, maxMonthlyCreditSpend: isRecord(o.tier) ? o.tier.maxMonthlyCreditSpend ?? null : null, at: now() }));
  } else if (cmd === 'preview') {
    if (args.length !== 1) fail('node filmen/runway-api.ts preview <anrop.json>');
    try { console.log(JSON.stringify(await preview(readJson<unknown>(args[0], null)))); }
    catch (error) { fail((error as Error).message); }
  } else if (cmd === 'place') {
    const [file, flag, words, ...more] = args;
    const jakob = flag === '--jakob' ? words?.trim() : undefined;
    if (!file || (flag !== undefined && (!jakob || jakob.length > 300)) || more.length) fail('node filmen/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    let read: unknown;
    try { read = readJson<unknown>(file, null); } catch { fail(`${file} är ingen JSON: inget skickades.`); }
    const call = read ?? fail('node filmen/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const entry = await send(call, jakob ? { jakob } : {}, CASINO, runway).catch((error: Error) => {
      // The call went although the ledger could not take the answer: its task id is printed (and waits beside the ledger for collect).
      if (error instanceof SentNotBooked) console.log(JSON.stringify({ name: (call as { name?: unknown }).name ?? null, taskId: error.taskId, status: error.answer.status ?? null, error: error.answer.error ?? error.answer.failure ?? null, balanceAfter: error.balanceAfter ?? null }));
      // Any other error came after the entry was written, and the call may have gone.
      return fail(error instanceof NotSent || error instanceof SentNotBooked ? error.message : `${error.message} Anropet kan ha gått: OSÄKER.`);
    });
    console.log(JSON.stringify({ name: entry.name, status: entry.status, taskId: entry.taskId ?? null, error: entry.error ?? entry.failure ?? null, balanceBefore: entry.balanceBefore, balanceAfter: entry.balanceAfter ?? null }));
    if (entry.status === 'OSÄKER') fail(`${entry.name}: Runway svarade ${entry.failure?.slice(0, 120)} utan att säga om anropet gick. Det är OSÄKERT: det räknas som lagt och läggs aldrig igen. Se efter hos Runway om det drog något.`);
  } else if (cmd === 'collect') {
    const [name, outFile] = args;
    if (!name || !outFile) fail('node filmen/runway-api.ts collect <name> <outFile>');
    const task = (await ended(name, api)) ?? fail(`${name}: inte klar efter 25 minuter; kör collect igen.`);
    if (task.status !== 'SUCCEEDED') {
      const fell = await settle(name, runway.balance, task, { status: 'MISSLYCKAD', failure: `${task.failureCode ?? ''} ${task.failure ?? ''}`.trim().slice(0, 500) || String(task.status) });
      fail(`${name} föll hos Runway: ${fell.failure}`);
    }
    // The signed addresses: fetched here, never printed or written.
    const addresses = deliveriesOf(task);
    if (!addresses) {
      // Runway says it is done and gives nothing to fetch: written as ended (it may have been paid, and counts), never fetched.
      const why = 'Runway sade att uppdraget var klart men gav ingen fil att hämta (output utan en https-adress)';
      await settle(name, runway.balance, task, { status: 'MISSLYCKAD', failure: why });
      fail(`${name}: ${why}. Det står så i liggaren och räknas som lagt; se efter hos Runway.`);
    }
    // Every output is paid for, and each is fetched. One that cannot be fetched leaves the entry as it was, for another
    // collect (the addresses hold for a while).
    const saved: Delivered[] = [];
    for (const [i, address] of addresses!.entries()) {
      const file = outFileOf(outFile, i);
      const got = await fetch(address, { signal: AbortSignal.timeout(PAID_TIMEOUT) }).catch((error: unknown) => fail(`${name}: hämtningen fick inget svar (${noAnswer(error)}); kör collect igen.`));
      if (!got.ok) fail(`${name}: hämtningen svarade ${got.status}; kör collect igen.`);
      const bytes = await got.arrayBuffer().then((b) => Buffer.from(b), (error: unknown) => fail(`${name}: hämtningen bröts (${noAnswer(error)}); kör collect igen.`));
      try { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, bytes); }
      catch (error) { fail(`${name}: ${file} gick inte att skriva (${(error as NodeJS.ErrnoException).code ?? (error as Error).message}); kör collect igen.`); }
      saved.push({ path: file, sha256: sha(bytes), bytes: bytes.length });
    }
    const entry = await settle(name, runway.balance, task, { status: 'HÄMTAD' }, { delivery: saved[0], ...(saved.length > 1 ? { deliveries: saved } : {}) });
    console.log(JSON.stringify({ name, status: entry.status, cost: entry.cost ?? null, balanceAfter: entry.balanceAfter ?? null, file: saved[0].path, sha256: saved[0].sha256, bytes: saved[0].bytes, ...(saved.length > 1 ? { others: saved.slice(1).map((s) => s.path) } : {}) }));
  } else if (cmd === 'task') {
    const name = args[0] ?? fail('node filmen/runway-api.ts task <name>');
    const taskId = taskIdOf(CASINO, name); // the answer beside the ledger first: found although the ledger cannot be read
    if (!taskId) console.log(JSON.stringify({ name, taskId: null, requestedAt: readable().orders.find((c) => c.name === name)?.requestedAt ?? null }));
    else {
      const r = await api('GET', taskRoute(taskId)).catch((error: unknown) => fail(error instanceof NotSent ? error.message : `Runway svarade inte (${noAnswer(error)}).`)), t = recordOf(r.json);
      console.log(JSON.stringify({ http: r.status, status: t.status ?? null, progress: t.progress ?? null, failure: t.failure ?? null, outputs: Array.isArray(t.output) ? t.output.length : 0 }));
    }
  } else console.log('org | place <call.json> [--jakob "<hans ord och datum>"] | collect <name> <outFile> | task <name> | preview <call.json>\nVälj konto med --profil casino|scoutgaming före kommandot.');
}
