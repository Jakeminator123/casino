// The one way to Runway's developer API: the key in filmen/.env.local (or the repo root's .env.local), the developer
// project's credits. Everything is counted from the repo root, found from this file's own place: the ledger, the mandate
// file and a call file's "$file:<path>" are the same wherever the command is typed. A paid call is a call
// file ({ name, what, endpoint, body with "$file:<path>", expectCredits }; avatar-auto-pipeline/ny_dealer.py writes them),
// placed with `place` and fetched with `collect` (.claude/skills/bestalla-film/SKILL.md).
//
// Every paid call stands in ONE ledger (.runtime/runway-api/ledger.json, outside Git) BEFORE it is sent, written under the
// ledger's lock (filmen/liggare.ts withLedgerLock). A call with requestedAt and no task id is OSÄKER: the call may
// have gone, and it is never sent again. A refusal before the ledger has the call (NotSent: a cap, the price, the floor, a
// film whose length cannot be known, the uploads, the balance question answered 429 or 5xx) sent nothing and writes nothing
// in the ledger, so the same call can be placed again. A call that went but whose answer the ledger could not take in keeps the answer beside it
// (.runtime/runway-api/svar/, where collect and task find the task id, until the next booking takes it in). The caps are
// filmen/fullmakt.json's (filmen/fullmakt.ts capRefusal, floorRefusal): the switch, the call's price against the price
// table (the list price; a film the call sends is measured here with ffprobe before anything is uploaded, and one that is
// no file on this computer has its length in the call file, inputSeconds), maxPerOrder for one call and the floor of the
// pot, for everyone; and for a call the agent decides itself the
// standing mandate: at most askAbove, and within the agents' perDayCredits, counted from the ledger. A larger one only with
// Jakob's yes (--jakob, his words and the date, kept in the ledger). The key is read here and never printed; a signed
// address is never printed or written; the upload addresses lie only in .runtime/runway-api/, beside the ledger. Never `node -e`.
//
//   node filmen/runway-api.ts org                         the balance and the tier (free)
//   node filmen/runway-api.ts place <call.json> [--jakob "<his words and date>"]
//   node filmen/runway-api.ts collect <name> <outFile>    waits for that call and saves its first output
//   node filmen/runway-api.ts task <name>                 a call's state (free), with no address
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callsOf, capRefusal, filmsOf, floorRefusal } from './fullmakt.ts';
import { readLedgerSync, withLedgerLock, writeLedger } from './liggare.ts';
import { replaceFileSync } from '../lagret/write-lock.ts';

/** The repo root, from this file's own place (filmen/): never the folder the command was typed in. */
const CASINO = path.resolve(import.meta.dirname, '..');
const UPLOADS = path.join(CASINO, '.runtime/runway-api/uploads.json');
/** Where the key is looked for, in this order; a variable that is already set wins. */
const KEY_FILES = ['filmen/.env.local', '.env.local'];
const BASE = 'https://api.dev.runwayml.com', VERSION = '2024-11-06';

/** inputSeconds: the length of the films the call sends, together, where they are no files on this computer (a file is measured). */
type Call = { name: string; what: string; endpoint: string; body: unknown; expectCredits: number; inputSeconds?: number };
type Entry = Call & {
  files: Record<string, { sha256: string; bytes: number }>; requestedAt: string; jakob?: string;
  taskId?: string; status?: string; error?: string; failure?: string; cost?: number; balanceBefore?: number; balanceAfter?: number;
  finishedAt?: string; delivery?: { path: string; sha256: string; bytes: number };
};
type Ledger = { about: string; pot: string; orders: Entry[] };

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
type Answer = { name: string; at: string; taskId?: string; status?: string; error?: string; balanceAfter?: number };
const answerFile = (root: string, name: string) => path.join(root, ANSWERS, `${sha(name).slice(0, 16)}.json`);
const answerOf = (root: string, name: string): Answer | null => { try { return JSON.parse(readFileSync(answerFile(root, name), 'utf8')) as Answer; } catch { return null; } };
/** Takes the answers that wait beside the ledger into their entries; the files to remove once the ledger is written. */
function takeIn(root: string, book: Ledger): string[] {
  let names: string[] = [];
  try { names = readdirSync(path.join(root, ANSWERS)).filter((n) => n.endsWith('.json')); } catch { return []; }
  const taken: string[] = [];
  for (const n of names) {
    const file = path.join(root, ANSWERS, n);
    let a: Answer;
    try { a = JSON.parse(readFileSync(file, 'utf8')) as Answer; } catch { continue; }
    const entry = book.orders.find((c) => c.name === a.name);
    if (!entry) continue;
    if (!entry.taskId && !entry.error) for (const key of ['taskId', 'status', 'error', 'balanceAfter'] as const) if (a[key] !== undefined) Object.assign(entry, { [key]: a[key] });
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
async function api(method: string, route: string, body?: unknown, limit = TIMEOUT) {
  const res = await fetch(BASE + route, { method, headers: key(), body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(limit) });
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

/** A file's hosted address (runway://…), uploaded once per content and kept in .runtime for 20 hours. file: from the repo root. */
async function upload(file: string): Promise<string> {
  const bytes = readFileSync(path.resolve(CASINO, file)), hash = sha(bytes), known = readJson<Record<string, { uri: string; at: string; file: string }>>(UPLOADS, {});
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
  save(UPLOADS, known);
  return start.json.runwayUri;
}
/** The body with every "$file:<path>" uploaded, and the files' hashes. A path is counted from the repo root. */
async function filled(body: unknown) {
  const files: Entry['files'] = {};
  const fill = async (node: unknown): Promise<unknown> => {
    if (typeof node === 'string' && node.startsWith('$file:')) { const f = node.slice(6), b = readFileSync(path.resolve(CASINO, f)); files[f] = { sha256: sha(b), bytes: b.length }; return upload(f); }
    if (Array.isArray(node)) { const out = []; for (const n of node) out.push(await fill(n)); return out; }
    if (node && typeof node === 'object') { const out: Record<string, unknown> = {}; for (const [k, v] of Object.entries(node)) out[k] = await fill(v); return out; }
    return node;
  };
  return { body: await fill(body), files };
}

/** The policy as it stands (filmen/fullmakt.json), or null when there is none or it cannot be read: then every call is refused (filmen/fullmakt.ts rulesProblem). */
const policyOf = (root: string): unknown => { try { return readJson<unknown>(path.join(root, 'filmen/fullmakt.json'), null); } catch { return null; } };

/** A film file's length in seconds, as ffprobe reads it (to the millisecond); file: from the repo root, as in "$file:". Throws where it cannot be measured. */
export function filmSeconds(file: string): number {
  let out: string;
  try { out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path.resolve(CASINO, file)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); }
  catch (error) { throw new Error((error as NodeJS.ErrnoException).code === 'ENOENT' ? 'ffprobe (FFmpeg) finns inte på den här datorn' : `ffprobe kunde inte läsa filen: ${String((error as { stderr?: unknown }).stderr ?? (error as Error).message).trim().slice(0, 200)}`); }
  const seconds = Number(out.trim());
  if (!(Number.isFinite(seconds) && seconds > 0)) throw new Error('ffprobe gav ingen längd');
  return Math.round(seconds * 1000) / 1000;
}

/** What send needs of the outside: the uploads, the balance, the call itself and a film file's length (a test gives its own, and nothing is paid). */
export type Runway = { filled: typeof filled; balance: () => Promise<number>; post: (endpoint: string, body: unknown) => Promise<{ ok: boolean; status: number; json: any }>; filmSeconds: (file: string) => number | Promise<number> };
const RUNWAY: Runway = { filled, balance, post: (endpoint, body) => api('POST', endpoint, body, PAID_TIMEOUT), filmSeconds };

/** A refusal before the call went: nothing was sent, and nothing was paid. */
export class NotSent extends Error {}
/** The call went and Runway answered, but the ledger could not take the answer in: the error carries it (and it waits beside the ledger). */
export class SentNotBooked extends Error {
  readonly answer: Partial<Entry>;
  readonly balanceAfter: number | undefined;
  constructor(message: string, answer: Partial<Entry>, balanceAfter: number | undefined) { super(message); this.answer = answer; this.balanceAfter = balanceAfter; }
  get taskId(): string | null { return this.answer.taskId ?? null; }
}

/**
 * The length of the films a call sends, together, or undefined when it sends none: every film that is a file on this
 * computer is measured, and one that is not (an address) has its length said by the call file (inputSeconds). The larger
 * of what was measured and what the file says counts. Throws NotSent where a length cannot be known: a call is never
 * priced on a film nobody has measured.
 */
async function inputSecondsOf(call: Call, runway: Runway): Promise<number | undefined> {
  const films = filmsOf(call.body), said = call.inputSeconds;
  if (said !== undefined && !(typeof said === 'number' && Number.isFinite(said) && said > 0)) throw new NotSent('inputSeconds i anropsfilen ska vara filmernas längd i sekunder, ett tal över noll. Inget skickades.');
  if (!films.files.length && !films.others) return undefined;
  if (films.others && said === undefined) throw new NotSent('Anropet skickar en film som inte är en fil på den här datorn, så dess längd går inte att mäta: säg den i anropsfilen (inputSeconds, sekunder, bredvid expectCredits). Inget skickades.');
  let measured = 0;
  for (const file of films.files) {
    const seconds = await Promise.resolve().then(() => runway.filmSeconds(file)).catch((error: Error) => { throw new NotSent(`Filmen ${file} gick inte att mäta (${error.message}), så anropet går inte att prissätta. Inget skickades.`); });
    if (!(Number.isFinite(seconds) && seconds > 0)) throw new NotSent(`Filmen ${file} gick inte att mäta, så anropet går inte att prissätta. Inget skickades.`);
    measured += seconds;
  }
  return Math.max(measured, said ?? 0);
}

/**
 * Sends one call that the ledger has never seen, within the caps; the ledger has it before the call goes. The check and
 * the entry are one step under the ledger's lock, so two calls at once never both fit in what was left of the agents'
 * day, and every later write reads the ledger again and changes only its own entry. A refusal before the call is thrown
 * as NotSent (a ledger or a policy that cannot be read is one: nothing is sent on rules or a day nobody can read); any
 * other error came after it, and the call may have gone (the entry stays OSÄKER).
 */
export async function send(call: Call, extra: Partial<Entry> = {}, root = CASINO, runway: Runway = RUNWAY): Promise<Entry> {
  // The films the call sends are measured first, on this computer: their length is part of the price the caps are held against.
  const inputSeconds = await inputSecondsOf(call, runway);
  const refusal = (book: Ledger) => book.orders.some((c) => c.name === call.name) ? `${call.name} står redan i liggaren: ett anrop läggs en gång.`
    : capRefusal(policyOf(root), callsOf(book), call, !extra.jakob, new Date(), inputSeconds);
  // Before the uploads, which are free but slow. A ledger that cannot be read refuses here: nothing has been sent.
  let early: string | null;
  try { early = refusal(ledger(root)); } catch (error) { throw new NotSent(`Liggaren går inte att läsa (${(error as Error).message}): inget skickades.`); }
  if (early) throw new NotSent(early);
  const { body, files } = await runway.filled(call.body).catch((error: Error) => { throw new NotSent(`Filerna gick inte att ladda upp: ${error.message}`); });
  const before = await runway.balance().catch((error: Error) => { throw new NotSent(`Saldot gick inte att fråga om: ${error.message}`); });
  // The floor holds for every paid call (filmen/fullmakt.json), against the pot this call draws from, as it stands now.
  const floor = floorRefusal(policyOf(root), before, call.expectCredits);
  if (floor) throw new NotSent(floor);
  await booked(root, (book) => {
    const no = refusal(book);
    if (no) throw new NotSent(no);
    book.orders.push({ ...call, ...extra, files, requestedAt: now(), balanceBefore: before });
  }).catch((error: Error) => { throw error instanceof NotSent ? error : new NotSent(error.message); });
  const res = await runway.post(call.endpoint, body);
  const answer: Partial<Entry> = res.ok && res.json.id ? { taskId: res.json.id, status: 'LAGD' } : { error: `${res.status} ${JSON.stringify(res.json).slice(0, 900)}`, status: 'MISSLYCKAD' };
  // The call has gone and is paid: its answer is written before anything else is asked of Runway, and is never lost.
  let entry: Entry;
  try { entry = await booked(root, (book) => Object.assign(book.orders.find((c) => c.name === call.name)!, answer)); }
  catch (error) {
    // It waits beside the ledger (collect finds it there, and the next booking takes it in), and the error carries it.
    let where = '';
    const keep = (more: Partial<Answer>) => writeFileSync(answerFile(root, call.name), JSON.stringify({ name: call.name, at: now(), ...answer, ...more } satisfies Answer, null, 2) + '\n');
    try { mkdirSync(path.join(root, ANSWERS), { recursive: true }); keep({}); where = ` Svaret står i ${ANSWERS}/, där collect hittar det, tills liggaren tar in det.`; } catch { /* the error still carries it */ }
    const balanceAfter = await runway.balance().catch(() => undefined);
    if (where && balanceAfter !== undefined) try { keep({ balanceAfter }); } catch { /* the answer is kept without it */ }
    const said = answer.taskId ? `med task ${answer.taskId}` : `utan task (${answer.error})`;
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
    const call = readJson<Call | null>(file, null) ?? fail('node filmen/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const entry = await send(call!, jakob ? { jakob } : {}).catch((error: Error) => {
      // The call went although the ledger could not take the answer: its task id is printed (and waits beside the ledger for collect).
      if (error instanceof SentNotBooked) console.log(JSON.stringify({ name: call!.name, taskId: error.taskId, status: error.answer.status ?? null, error: error.answer.error ?? null, balanceAfter: error.balanceAfter ?? null }));
      // Any other error came after the entry was written, and the call may have gone.
      return fail(error instanceof NotSent || error instanceof SentNotBooked ? error.message : `${error.message} Anropet kan ha gått: OSÄKER.`);
    });
    console.log(JSON.stringify({ name: entry.name, status: entry.status, taskId: entry.taskId ?? null, error: entry.error ?? null, balanceBefore: entry.balanceBefore, balanceAfter: entry.balanceAfter ?? null }));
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
