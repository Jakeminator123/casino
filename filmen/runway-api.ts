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
// sends is a file in the repo ("$file:<path>": never an address, a key file, a hidden folder or anything outside), known
// by its first bytes as a picture or else measured with ffprobe as a film, before anything is uploaded; the price is
// counted from that. The call goes only to Runway's own host (runwayUrl), to an address the price table holds for.
// The caps are filmen/fullmakt.json's (filmen/fullmakt.ts capRefusal, floorRefusal): the switch, the call's price against
// the price table (the list price, times outputCount), maxPerOrder for one call and the floor of the pot (held under the
// ledger's lock against calls that are under way), for everyone; and for a call the agent decides itself the standing
// mandate: at most askAbove, and within the agents' perDayCredits, counted from the ledger. A larger one only with
// Jakob's yes (--jakob, his words and the date, kept in the ledger). The key is read here and never printed; a signed
// address is never printed or written; the upload addresses lie only in .runtime/runway-api/. Never `node -e`.
//
//   node filmen/runway-api.ts org                         the balance and the tier (free)
//   node filmen/runway-api.ts place <call.json> [--jakob "<his words and date>"]
//   node filmen/runway-api.ts collect <name> <outFile>    waits for that call and saves its first output
//   node filmen/runway-api.ts task <name>                 a call's state (free), with no address
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callsOf, capRefusal, endpointProblem, floorRefusal } from './fullmakt.ts';
import { ledgerHome, readLedgerSync, withLedgerLock, writeLedger } from './liggare.ts';
import { replaceFileSync } from '../lagret/write-lock.ts';

/** The repo root, from this file's own place (filmen/): never the folder the command was typed in. */
const CASINO = path.resolve(import.meta.dirname, '..');
/** The addresses of the files this checkout has uploaded, by their content. */
const UPLOADS = '.runtime/runway-api/uploads.json';
/** Where the key is looked for, in this order; a variable that is already set wins. */
const KEY_FILES = ['filmen/.env.local', '.env.local'];
const BASE = 'https://api.dev.runwayml.com', VERSION = '2024-11-06';

/**
 * A call, as a call file says it and callOf has read it. inputSeconds: what the writer says the films it sends are long,
 * together; the client measures them, and what the file says never lowers what was measured.
 */
type Call = { name: string; what: string; endpoint: string; body: Record<string, unknown>; expectCredits: number; inputSeconds?: number };
/** A call in the ledger: the call's own fields (inputSeconds here is the length the price was counted from), and what only this program writes (OWN). */
type Entry = Call & {
  files: Record<string, { sha256: string; bytes: number }>; requestedAt: string; jakob?: string;
  taskId?: string; status?: string; error?: string; failure?: string; cost?: number; balanceBefore?: number; balanceAfter?: number;
  finishedAt?: string; delivery?: { path: string; sha256: string; bytes: number };
};
type Ledger = { about: string; pot: string; orders: Entry[] };

/** A refusal before the call went: nothing was sent, and nothing was paid. */
export class NotSent extends Error {}

/**
 * The fields of a ledger entry that only this program writes: who said yes, when the call went, how Runway answered and
 * what it drew. The agents' day is counted from them (filmen/fullmakt.ts agentSpentOn), so a call file that names one
 * is refused whole: his yes is given with --jakob, and the rest is Runway's answer.
 */
const OWN = ['files', 'requestedAt', 'jakob', 'taskId', 'status', 'error', 'failure', 'cost', 'balanceBefore', 'balanceAfter', 'finishedAt', 'delivery', 'order'] as const;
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
/** The ledger, read whole (filmen/liggare.ts readLedgerSync waits out the moment of a write). */
const ledger = (root = CASINO): Ledger => (readLedgerSync(root) as Ledger | null) ?? {
  about: 'Varje betalt anrop genom API-nyckeln, skrivet före anropet (filmen/runway-api.ts). Beloppen rapporteras till huvudagenten.',
  pot: 'Runways utvecklarprojekt (API-nyckeln i .env.local), inte MCP-appens krediter.',
  orders: [],
};
/**
 * Runway's answer to a call the ledger could not take in (its second booking failed, after the call had gone): one file
 * per call beside the ledger, where collect and task find the task id, until the next booking takes it into its entry.
 */
const ANSWERS = '.runtime/runway-api/svar';
type Answer = { name: string; at: string; taskId?: string; status?: string; error?: string; failure?: string; balanceAfter?: number };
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
  const waiting = answerOf(root, name)?.taskId;
  if (waiting) return waiting;
  try { return ledger(root).orders.find((c) => c.name === name)?.taskId ?? answerOf(root, name)?.taskId ?? null; }
  catch { return answerOf(root, name)?.taskId ?? null; }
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

let headers: Record<string, string> | null = null;
function key() {
  if (headers) return headers;
  for (const file of KEY_FILES) { try { process.loadEnvFile(path.join(CASINO, file)); } catch { /* not there */ } }
  const k = process.env.RUNWAY_API_KEY ?? process.env.RUNWAYML_API_SECRET;
  if (!k) fail(`Runways nyckel saknas: RUNWAY_API_KEY ska stå i filen ${KEY_FILES[0]} (eller i ${KEY_FILES[1]} i repots rot). Utan den går inget att fråga Runway om, och inget har skickats.`);
  headers = { Authorization: `Bearer ${k}`, 'X-Runway-Version': VERSION, 'Content-Type': 'application/json' };
  return headers;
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
async function api(method: string, route: string, body?: unknown, limit = TIMEOUT) {
  const url = runwayUrl(route); // before the key is read
  const res = await fetch(url, { method, headers: key(), body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(limit) });
  const text = await res.text();
  let json: any; try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 500) }; }
  return { ok: res.ok, status: res.status, json };
}
/** The balance, asked through ask (the API; a test gives its own). A refusal (429, 5xx) is an error to catch, never an exit. */
export const balanceVia = (ask: (method: string, route: string) => Promise<{ ok: boolean; status: number; json: any }>) => async (): Promise<number> => {
  const r = await ask('GET', '/v1/organization');
  if (!r.ok || typeof r.json?.creditBalance !== 'number') throw new Error(`organization: ${r.status} ${JSON.stringify(r.json).slice(0, 300)}`);
  return r.json.creditBalance as number;
};
const balance = balanceVia(api);

/**
 * The file a call names with "$file:<path>" (the path from the repo root), as its real place on the disk. A call sends
 * only what lies in the repo and is meant to be seen: a path that leads outside it (.., another disk, a network share, a
 * link), or through a file or folder whose name begins with a dot (.env.local with the key, .git, .runtime with the
 * ledger), is refused before the file is opened, as is one that is no file. The path as written is tried first, then
 * the path the disk really has (a link, or a short name of Windows, never hides where it leads). Throws NotSent.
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
  let real: string;
  try { real = realpathSync.native(written); } catch { return no('finns inte'); }
  within(realpathSync.native(root), real);
  if (!statSync(real).isFile()) no('är ingen fil');
  return real;
}
/** A picture, by its first bytes: PNG, JPEG or WebP, the pictures Runway takes. Anything else a call sends is measured as a film. */
function isPicture(file: string): boolean {
  const head = Buffer.alloc(12), fd = openSync(file, 'r');
  try { readSync(fd, head, 0, 12, 0); } finally { closeSync(fd); }
  return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)
    || (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP');
}

/** A file's hosted address (runway://…), uploaded once per content and kept in .runtime for 20 hours. file: from the repo root (fileOf). */
async function upload(file: string, root: string): Promise<string> {
  const store = path.join(root, UPLOADS);
  const bytes = readFileSync(fileOf(root, file)), hash = sha(bytes), known = readJson<Record<string, { uri: string; at: string; file: string }>>(store, {});
  const hit = known[hash];
  if (hit && Date.now() - Date.parse(hit.at) < 20 * 3600 * 1000) return hit.uri;
  const start = await api('POST', '/v1/uploads', { filename: path.basename(file), type: 'ephemeral' });
  if (!start.ok) fail(`uploads: ${start.status} ${JSON.stringify(start.json).slice(0, 300)}`);
  const form = new FormData();
  for (const [k, v] of Object.entries(start.json.fields as Record<string, string>)) form.append(k, v);
  form.append('file', new Blob([bytes]), path.basename(file));
  const put = await fetch(start.json.uploadUrl, { method: 'POST', body: form });
  if (!put.ok) fail(`uppladdningen av ${file}: ${put.status}`);
  known[hash] = { uri: start.json.runwayUri, at: now(), file };
  save(store, known);
  return start.json.runwayUri;
}
/** The body with every "$file:<path>" uploaded, and the files' hashes. A path is counted from the repo root, and read through fileOf. */
async function filled(body: unknown, root: string) {
  const files: Entry['files'] = {};
  const fill = async (node: unknown): Promise<unknown> => {
    if (typeof node === 'string' && node.startsWith('$file:')) { const f = node.slice(6), b = readFileSync(fileOf(root, f)); files[f] = { sha256: sha(b), bytes: b.length }; return upload(f, root); }
    if (Array.isArray(node)) { const out = []; for (const n of node) out.push(await fill(n)); return out; }
    if (node && typeof node === 'object') { const out: Record<string, unknown> = {}; for (const [k, v] of Object.entries(node)) out[k] = await fill(v); return out; }
    return node;
  };
  return { body: await fill(body), files };
}

/** The policy as it stands (filmen/fullmakt.json), or null when there is none or it cannot be read: then every call is refused (filmen/fullmakt.ts rulesProblem). */
const policyOf = (root: string): unknown => { try { return readJson<unknown>(path.join(root, 'filmen/fullmakt.json'), null); } catch { return null; } };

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
export type Runway = { filled: typeof filled; balance: () => Promise<number>; post: (endpoint: string, body: unknown) => Promise<{ ok: boolean; status: number; json: any }>; filmSeconds: (file: string, root: string) => number | Promise<number> };
const RUNWAY: Runway = { filled, balance, post: (endpoint, body) => api('POST', endpoint, body, PAID_TIMEOUT), filmSeconds };

/** The call went and Runway answered, but the ledger could not take the answer in: the error carries it (and it waits beside the ledger). */
export class SentNotBooked extends Error {
  readonly answer: Partial<Entry>;
  readonly balanceAfter: number | undefined;
  constructor(message: string, answer: Partial<Entry>, balanceAfter: number | undefined) { super(message); this.answer = answer; this.balanceAfter = balanceAfter; }
  get taskId(): string | null { return this.answer.taskId ?? null; }
}

/** An address in a body: something a call would send that is no file on this computer. A ratio ("1280:720") is none. */
const ADDRESS = /^(?:[a-z][a-z0-9+.-]*:\/\/|data:)/i;
/**
 * What a call sends, looked at on this computer before anything is uploaded: the length of the films, together, or
 * undefined when it sends none. Every "$file:<path>" in the body is a file in the repo (fileOf) that is a picture by its
 * first bytes, or else a film that ffprobe measures, whatever it is called and whatever key it stands under. An address
 * (https://, runway://, data:) is refused: its content cannot be seen or measured here, so a call is never priced on
 * what a call file says of it. What the file says of the films' length (inputSeconds) never lowers what was measured.
 * Throws NotSent.
 */
export async function sentOf(call: Call, root: string, runway: Pick<Runway, 'filmSeconds'>): Promise<number | undefined> {
  const named: string[] = [];
  const walk = (node: unknown, where: string): void => {
    if (typeof node === 'string') {
      if (node.startsWith('$file:')) named.push(node.slice(6));
      else if (ADDRESS.test(node)) throw new NotSent(`Anropet skickar en adress (${where}) i stället för en fil: allt ett anrop skickar är filer i repot ("$file:<sökväg från repots rot>"), så att bilden syns och filmen mäts här innan något går. Inget skickades.`);
    } else if (Array.isArray(node)) node.forEach((n, i) => walk(n, `${where}[${i}]`));
    else if (isRecord(node)) for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
  };
  walk(call.body, 'body');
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
const underWay = (book: Ledger, answered: ReadonlySet<string>, asked: number): number =>
  book.orders.filter((c) => !c.error && !answered.has(c.name) && Date.parse(c.requestedAt) > asked - PAID_TIMEOUT - 60_000)
    .reduce((sum, c) => sum + (Number.isFinite(c.expectCredits) ? c.expectCredits : 0), 0);

/**
 * Sends one call that the ledger has never seen, within the caps; the ledger has it before the call goes. raw: a call
 * file's content, read here as a call (callOf); extra: Jakob's yes, the only thing a caller adds. The check and the
 * entry are one step under the ledger's lock, so two calls at once never both fit in what was left of the agents' day or
 * of the pot above its floor, and every later write reads the ledger again and changes only its own entry. A refusal
 * before the call is thrown as NotSent (a ledger or a policy that cannot be read is one: nothing is sent on rules or a
 * day nobody can read); any other error came after it, and the call may have gone (the entry stays OSÄKER).
 */
export async function send(raw: unknown, extra: { jakob?: string } = {}, root = CASINO, runway: Runway = RUNWAY): Promise<Entry> {
  const call = callOf(raw), jakob = typeof extra.jakob === 'string' && extra.jakob.trim() ? extra.jakob.trim() : undefined;
  // What the call sends is looked at first, on this computer: the films' length is part of the price the caps are held against.
  const inputSeconds = await sentOf(call, root, runway);
  const refusal = (book: Ledger) => book.orders.some((c) => c.name === call.name) ? `${call.name} står redan i liggaren: ett anrop läggs en gång.`
    : capRefusal(policyOf(root), callsOf(book), call, !jakob, new Date(), inputSeconds);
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
    const no = refusal(book) ?? floorRefusal(policyOf(root), before, call.expectCredits, underWay(book, answered, asked));
    if (no) throw new NotSent(no);
    // The entry is the call's own fields and the program's: nothing else a call file holds reaches the ledger.
    book.orders.push({ name: call.name, what: call.what, endpoint: call.endpoint, body: call.body, expectCredits: call.expectCredits, ...(inputSeconds === undefined ? {} : { inputSeconds }), ...(jakob ? { jakob } : {}), files, requestedAt: now(), balanceBefore: before });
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
    const keep = (more: Partial<Answer>) => writeFileSync(answerFile(root, call.name), JSON.stringify({ name: call.name, at: now(), ...answer, ...more } satisfies Answer, null, 2) + '\n');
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

/** Waits for a call's task (25 minutes at most); the task when it has ended, or null. */
async function ended(name: string) {
  for (let round = 0; round < 150; round++) {
    const taskId = taskIdOf(CASINO, name);
    if (!taskId) fail(`${name} har inget task-id i liggaren.`);
    const res = await api('GET', `/v1/tasks/${taskId}`);
    if (res.ok && ['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(res.json.status)) return res.json;
    if (round % 6 === 0) console.log(now(), res.ok ? `${res.json.status} ${res.json.progress ?? ''}` : `tasks ${res.status}`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
  return null;
}
/** Writes what the task cost and how it ended into the ledger. */
async function settle(name: string, task: any, more: Partial<Entry> = {}) {
  const balanceAfter = await balance().catch(() => undefined); // the task's end is written although the balance cannot be asked
  return orFail(booked(CASINO, (book) => {
    const entry = book.orders.find((c) => c.name === name)!;
    Object.assign(entry, more, { finishedAt: now() }, balanceAfter === undefined ? {} : { balanceAfter });
    if (task.status === 'SUCCEEDED') entry.status = 'HÄMTAD';
    else { entry.status = 'MISSLYCKAD'; entry.failure = `${task.failureCode ?? ''} ${task.failure ?? ''}`.trim(); }
    entry.cost = task.cost?.credits ?? task.estimatedCost?.credits ?? (entry.balanceBefore !== undefined && entry.balanceAfter !== undefined && task.status === 'SUCCEEDED' ? entry.balanceBefore - entry.balanceAfter : entry.cost);
    return entry;
  }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'org') {
    const r = await api('GET', '/v1/organization');
    console.log(JSON.stringify({ status: r.status, creditBalance: r.json.creditBalance, maxMonthlyCreditSpend: r.json.tier?.maxMonthlyCreditSpend ?? null, at: now() }));
  } else if (cmd === 'place') {
    const [file, flag, words, ...more] = args;
    const jakob = flag === '--jakob' ? words?.trim() : undefined;
    if (!file || (flag !== undefined && (!jakob || jakob.length > 300)) || more.length) fail('node filmen/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const call = readJson<unknown>(file, null) ?? fail('node filmen/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const entry = await send(call, jakob ? { jakob } : {}).catch((error: Error) => {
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
    const task = await ended(name);
    if (!task) fail(`${name}: inte klar efter 25 minuter; kör collect igen.`);
    if (task.status !== 'SUCCEEDED') { const fell = await settle(name, task); fail(`${name} föll hos Runway: ${fell.failure || task.status}`); }
    const got = await fetch((task.output as string[])[0]);                               // the signed address: fetched here, never printed or written
    if (!got.ok) fail(`hämtningen: ${got.status}`);
    const bytes = Buffer.from(await got.arrayBuffer());
    mkdirSync(path.dirname(outFile), { recursive: true }); writeFileSync(outFile, bytes);
    const entry = await settle(name, task, { delivery: { path: outFile, sha256: sha(bytes), bytes: bytes.length } });
    console.log(JSON.stringify({ name, status: entry.status, cost: entry.cost ?? null, balanceAfter: entry.balanceAfter, file: outFile, sha256: sha(bytes), bytes: bytes.length }));
  } else if (cmd === 'task') {
    const taskId = taskIdOf(CASINO, args[0]); // the answer beside the ledger first: found although the ledger cannot be read
    if (!taskId) console.log(JSON.stringify({ name: args[0], taskId: null, requestedAt: ledger().orders.find((c) => c.name === args[0])?.requestedAt ?? null }));
    else { const r = await api('GET', `/v1/tasks/${taskId}`), t = r.json; console.log(JSON.stringify({ http: r.status, status: t.status, progress: t.progress ?? null, failure: t.failure ?? null, outputs: Array.isArray(t.output) ? t.output.length : 0 })); }
  } else console.log('org | place <call.json> [--jakob "<hans ord och datum>"] | collect <name> <outFile> | task <name>');
}
