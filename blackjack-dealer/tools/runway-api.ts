// The one way to Runway's developer API: the key in .env.local, the developer project's credits (Jakob 2026-11-20,
// "API-nyckeln": when Runway's MCP login is missing in a session). A take of an order approved in Beställ is placed with
// `lagg` and brought in with `hamta`, through the receipt tool as the MCP way does (../.claude/skills/bestalla-film/SKILL.md); a call
// outside Beställ, for a trial, is placed with `place` and fetched with `collect`.
//
// Every paid call stands in ONE ledger (.runtime/runway-api/ledger.json, outside Git) BEFORE it is sent, written under the
// ledger's lock (tools/order-mandate.ts withLedgerLock, which an agent's approval in Beställ takes too). A call with
// requestedAt and no task id is OSÄKER: the call may have gone, and it is never sent again. A refusal before the ledger has
// the call (the uploads, the balance question answered 429 or 5xx, a cap, the floor) sent nothing: it writes nothing in the
// ledger, and lagg takes the take's begin back so that the same approved take can be laid again (sendTake). A call that went but whose answer
// the ledger could not take in keeps the answer beside it (.runtime/runway-api/svar/, where hamta, collect and task find the
// task id, until the next booking takes it in), and lagg puts the task id into the receipt as placed. The caps are
// data/order-policy.json's: maxPerOrder for one call, and for a call outside Beställ the standing mandate (src/order-model.ts
// OrderMandate): at most askAbove on the agent's own word, and within the agents' perDayCredits; a larger one only with
// Jakob's yes (--jakob, his words and the date, kept in the ledger). A take of an approved order was settled by its
// approval. The key is read here and never printed; a signed address is never printed or written; the upload addresses lie
// only in .runtime/runway-api/, beside the ledger. Never `node -e`.
//
//   node tools/runway-api.ts org                         the balance and the tier (free)
//   node tools/runway-api.ts lagg <orderId> [take]       an approved order's take (1): check, begin, the call, then placed or failed (a refusal before the call: the begin is taken back)
//   node tools/runway-api.ts hamta <orderId> [take]      waits for it, then KLAR, tools/order-collect.ts and HÄMTAD
//   node tools/runway-api.ts place <call.json> [--jakob "<his words and date>"]
//                                                        outside Beställ: { name, what, endpoint, body with "$file:<path>", expectCredits }
//   node tools/runway-api.ts collect <name> <outFile>    waits for that call and saves its first output
//   node tools/runway-api.ts task <name>                 a call's state (free), with no address
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical, mandateBudgetOf, mandateRefusal, requestOf, type DirectCall, type Order, type Policy } from '../src/order-model.ts';
import { readLedgerSync, withLedgerLock, writeLedger } from './order-mandate.ts';
import { replaceFileSync } from './write-lock.ts';
import { receipts } from './order-put.ts';

const UPLOADS = '.runtime/runway-api/uploads.json';
const BASE = 'https://api.dev.runwayml.com', VERSION = '2024-11-06';

type Call = { name: string; what: string; endpoint: string; body: unknown; expectCredits: number };
type Entry = Call & {
  files: Record<string, { sha256: string; bytes: number }>; requestedAt: string; order?: { id: string; take: number }; jakob?: string;
  taskId?: string; status?: string; error?: string; failure?: string; cost?: number; balanceBefore?: number; balanceAfter?: number;
  finishedAt?: string; delivery?: { path: string; sha256: string; bytes: number };
};
type Ledger = { about: string; pot: string; orders: Entry[] };

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const now = () => new Date().toISOString();
const readJson = <T>(file: string, otherwise: T): T => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) : otherwise);
/** Writes a file of the client whole: a new file renamed over it, so that a reader never meets half of it. */
const save = (file: string, value: unknown) => replaceFileSync(file, JSON.stringify(value, null, 2) + '\n');
/** The ledger, read whole (tools/order-mandate.ts readLedgerSync waits out the moment of a write). */
const ledger = (root = '.'): Ledger => (readLedgerSync(root) as Ledger | null) ?? {
  about: 'Varje betalt anrop genom API-nyckeln, skrivet före anropet (tools/runway-api.ts). Beloppen rapporteras till huvudagenten.',
  pot: 'Runways utvecklarprojekt (API-nyckeln i .env.local), inte MCP-appens krediter.',
  orders: [],
};
/**
 * Runway's answer to a call the ledger could not take in (its second booking failed, after the call had gone): one file
 * per call beside the ledger, where hamta and collect find the task id, until the next booking takes it into its entry.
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
 * The ledger read, changed and written whole under its lock (tools/order-mandate.ts), so that no process drops another's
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
  process.loadEnvFile('.env.local');
  const k = process.env.RUNWAY_API_KEY ?? process.env.RUNWAYML_API_SECRET;
  if (!k) fail('Ingen RUNWAY_API_KEY i .env.local.');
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

/** A file's hosted address (runway://…), uploaded once per content and kept in .runtime for 20 hours. */
async function upload(file: string): Promise<string> {
  const bytes = readFileSync(file), hash = sha(bytes), known = readJson<Record<string, { uri: string; at: string; file: string }>>(UPLOADS, {});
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
/** The body with every "$file:<path>" uploaded, and the files' hashes. */
async function filled(body: unknown) {
  const files: Entry['files'] = {};
  const fill = async (node: unknown): Promise<unknown> => {
    if (typeof node === 'string' && node.startsWith('$file:')) { const f = node.slice(6), b = readFileSync(f); files[f] = { sha256: sha(b), bytes: b.length }; return upload(f); }
    if (Array.isArray(node)) { const out = []; for (const n of node) out.push(await fill(n)); return out; }
    if (node && typeof node === 'object') { const out: Record<string, unknown> = {}; for (const [k, v] of Object.entries(node)) out[k] = await fill(v); return out; }
    return node;
  };
  return { body: await fill(body), files };
}

/**
 * The policy's caps for one more call of `credits`: refused words, or null. own: the agent decides the call itself (a
 * `place` without Jakob's yes); then the standing mandate holds, counted over the main agent's approvals in Beställ
 * (`orders`) and the ledger's calls of the day. A take of an approved order, or a call on his yes, is held only by the
 * switch and the cap per call.
 */
export function capRefusal(policy: Partial<Pick<Policy, 'enabled' | 'maxPerOrder' | 'mandate' | 'timeZone'>>, calls: readonly DirectCall[], orders: readonly Order[], credits: number, own: boolean, at = new Date()): string | null {
  if (policy.enabled === false) return 'Beställningarna är avstängda (data/order-policy.json, enabled).';
  if (!(credits > 0)) return 'Anropet saknar sitt pris (expectCredits).';
  if (policy.maxPerOrder !== undefined && credits > policy.maxPerOrder) return `Taket per beställning: ${credits} > ${policy.maxPerOrder}.`;
  if (!own) return null;
  const refusal = mandateRefusal(mandateBudgetOf(policy.mandate, orders, calls, at.toISOString(), policy.timeZone), credits);
  return refusal && `${refusal} Med hans ja: place <call.json> --jakob "<hans ord och datum>".`;
}
/** Every order in Beställ, for the agents' day (the main agent's approvals count there). */
const ordersInBestall = (root = '.'): Order[] => { const dir = path.join(root, 'data/orders'); return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => readJson<Order>(path.join(dir, f), null as never)) : []; };

/**
 * The developer API's call for take `n` of an approved order: the receipt tool's exact request (requestOf, as begin prints
 * it) in the API's words. Every picture and film is checked by hash against the order. What goes out follows the order:
 * a first picture always, a last picture where it has one, the reference film where its reference is FINNS (and a
 * revansch's earlier film after it). Problems are words; with any, nothing may be sent.
 */
export function apiCallOf(order: Order, n: number, root = '.'): { call: Call | null; problems: string[] } {
  const problems: string[] = [], must = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
  const { tool, args } = requestOf(order, n) as { tool: string; args: Record<string, any> };
  const id = (order as Order & { id: string }).id, dir = `assets/orders/${id}`;
  const wan = args.model === 'wan3';
  must(order.status === 'GODKÄND', `status ${order.status}`);
  must(tool === 'generate_video', `${tool}: en stillbild läggs genom MCP-vägen (../.claude/skills/bestalla-film/SKILL.md)`);
  must(args.model === 'kling-4' || wan, `modellen ${args.model} har ingen översättning hit`);
  must(args.resolution === '1080p', `upplösningen ${args.resolution}`);
  must(!args.referenceImages, 'ordern har referensbilder');
  if (wan) must(!args.referenceVideos, 'WAN 3 tar ingen referensfilm tillsammans med första och sista bild');
  const known = new Set(['model', 'promptText', 'resolution', 'duration', 'startFrame', 'endFrame', 'referenceVideos', 'confirmRepeat', ...(wan ? ['ratio', 'generateAudio'] : [])]);
  for (const k of Object.keys(args)) must(known.has(k), `okänd parameter ${k}`);
  if (wan) must(args.ratio === 'adaptive' && args.generateAudio === false, 'WAN 3 ska ha ratio adaptive och inget ljud');
  must(sha(args.promptText ?? '') === order.prompt.sha256, 'texten är inte orderns (prompt.sha256)');
  const file = (name: string, want: string | null | undefined) => {
    const p = `${dir}/${name}`;
    if (!existsSync(path.join(root, p))) { problems.push(`${p} saknas`); return; }
    must(sha(readFileSync(path.join(root, p))) === want, `${p} är inte den godkända filen`);
  };
  const first = order.pictures.find((p) => p.goesAs === 'startFrame'), last = order.pictures.find((p) => p.goesAs === 'endFrame');
  must(!!first && args.startFrame?.url === `$file:${first.name}`, 'första bilden');
  if (first) file(first.name, first.sha256);
  if (last) file(last.name, last.sha256);
  const videos: string[] = (args.referenceVideos ?? []).map((v: { url: string }) => v.url.replace(/^\$file:/, ''));
  if (order.reference.status === 'FINNS') file(videos[0] ?? '', order.reference.sha256);
  if (order.revansch) file(videos[videos.length - 1] ?? '', order.revansch.sha256);
  const credits = Number((order as Order & { limits?: { maxCredits?: number } }).limits?.maxCredits ?? order.cost?.worstPerTake);
  const body: Record<string, unknown> = {
    model: wan ? 'wan3' : 'kling_4',
    promptImage: [{ uri: `$file:${dir}/${first?.name}`, position: 'first' }, ...(last ? [{ uri: `$file:${dir}/${last.name}`, position: 'last' }] : [])],
    promptText: args.promptText,
    duration: args.duration,
    ratio: 'auto_1080p',
    ...(wan ? { audio: false } : {}),
    ...(videos.length ? { referenceVideos: videos.map((v) => ({ uri: `$file:${dir}/${v}` })) } : {}),
  };
  const what = `Tagning ${n} av den godkända ordern ${id} (orderSha256 ${order.approval?.orderSha256}): ${order.dealer}, ${order.step?.edge ?? order.step?.key}, ${wan ? 'WAN 3' : 'Kling 4'}, ${args.duration} s, ${last ? 'första och sista bild' : 'bara första bild'}${videos.length ? `, ${videos.length} referensfilm(er)` : ''}.`;
  return { call: problems.length ? null : { name: `${id}-take-${n}`, what, endpoint: '/v1/image_to_video', body, expectCredits: credits }, problems };
}

/** What send needs of Runway: the uploads, the balance and the call itself (a test gives its own, and nothing is paid). */
export type Runway = { filled: typeof filled; balance: () => Promise<number>; post: (endpoint: string, body: unknown) => Promise<{ ok: boolean; status: number; json: any }> };
const RUNWAY: Runway = { filled, balance, post: (endpoint, body) => api('POST', endpoint, body, PAID_TIMEOUT) };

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
 * Sends one call that the ledger has never seen, within the caps; the ledger has it before the call goes. The check and
 * the entry are one step under the ledger's lock, so two calls at once never both fit in what was left of the agents'
 * day, and every later write reads the ledger again and changes only its own entry. A refusal before the call is thrown
 * as NotSent; any other error came after it, and the call may have gone (the entry stays OSÄKER).
 */
export async function send(call: Call, extra: Partial<Entry> = {}, root = '.', runway: Runway = RUNWAY): Promise<Entry> {
  const refusal = (book: Ledger) => book.orders.some((c) => c.name === call.name) ? `${call.name} står redan i liggaren: ett anrop läggs en gång.`
    : capRefusal(readJson(path.join(root, 'data/order-policy.json'), {}), book.orders, ordersInBestall(root), call.expectCredits, !extra.order && !extra.jakob);
  const early = refusal(ledger(root));                                                   // before the uploads, which are free but slow
  if (early) throw new NotSent(early);
  const { body, files } = await runway.filled(call.body).catch((error: Error) => { throw new NotSent(`Filerna gick inte att ladda upp: ${error.message}`); });
  const before = await runway.balance().catch((error: Error) => { throw new NotSent(`Saldot gick inte att fråga om: ${error.message}`); });
  // The floor holds for every paid call (data/order-policy.json), against the pot this call draws from, as it stands now.
  const floor = readJson<{ minBalance?: number }>(path.join(root, 'data/order-policy.json'), {}).minBalance;
  if (typeof floor === 'number' && before - call.expectCredits < floor) throw new NotSent(`Saldot ${before} minus ${call.expectCredits} går under golvet ${floor} (data/order-policy.json minBalance).`);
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
    // It waits beside the ledger (hamta finds it there, and the next booking takes it in), and the error carries it.
    let where = '';
    const keep = (more: Partial<Answer>) => writeFileSync(answerFile(root, call.name), JSON.stringify({ name: call.name, at: now(), ...answer, ...more } satisfies Answer, null, 2) + '\n');
    try { mkdirSync(path.join(root, ANSWERS), { recursive: true }); keep({}); where = ` Svaret står i ${ANSWERS}/, där hamta hittar det, tills liggaren tar in det.`; } catch { /* the error still carries it */ }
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

/**
 * Sends the call of one take that has been begun (tools/order-put.ts begin: requestedAt stands in the receipt). A refusal
 * before anything was sent (NotSent: the files could not be uploaded, the balance could not be asked because Runway
 * answered 429 or 5xx, a cap or the floor said no, the ledger could not take the entry) takes the begin back, so that the
 * take is as it was and the same approved take can be laid again; the error says which of the two it became. The ledger is
 * the witness: a call that stands in it may have gone, and its take is never taken back (order-put.ts notSent). Every
 * other error is passed on as it is: it came after the call.
 */
export async function sendTake(id: string, n: number, call: Call, root = '.', runway: Runway = RUNWAY): Promise<Entry> {
  return send(call, { order: { id, take: n } }, root, runway).catch(async (error: Error) => {
    if (!(error instanceof NotSent)) throw error;
    const back = await receipts(path.resolve(root)).notSent(id, n).then(
      () => 'Inget skickades: tagningen står kvar som godkänd och kan läggas igen.',
      (inTheWay: Error) => `Inget skickades nu, men tagningen kunde inte ställas tillbaka (${inTheWay.message}): den står som OSÄKER.`);
    throw new NotSent(`${error.message} ${back}`);
  });
}

/** Waits for a call's task (25 minutes at most); the task when it has ended, or null. */
async function ended(name: string) {
  for (let round = 0; round < 150; round++) {
    const taskId = taskIdOf('.', name);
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
  return orFail(booked('.', (book) => {
    const take = book.orders.find((c) => c.name === name)!;
    Object.assign(take, more, { finishedAt: now() }, balanceAfter === undefined ? {} : { balanceAfter });
    if (task.status === 'SUCCEEDED') take.status = 'HÄMTAD';
    else { take.status = 'MISSLYCKAD'; take.failure = `${task.failureCode ?? ''} ${task.failure ?? ''}`.trim(); }
    take.cost = task.cost?.credits ?? task.estimatedCost?.credits ?? (take.balanceBefore !== undefined && take.balanceAfter !== undefined && task.status === 'SUCCEEDED' ? take.balanceBefore - take.balanceAfter : take.cost);
    return take;
  }));
}

const put = (args: string[]) => execFileSync(process.execPath, ['tools/order-put.ts', ...args], { encoding: 'utf8' });

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'org') {
    const r = await api('GET', '/v1/organization');
    console.log(JSON.stringify({ status: r.status, creditBalance: r.json.creditBalance, maxMonthlyCreditSpend: r.json.tier?.maxMonthlyCreditSpend ?? null, at: now() }));
  } else if (cmd === 'lagg') {
    const [id, takeArg = '1'] = args, n = Number(takeArg);
    if (!id || !Number.isInteger(n) || n < 1) fail('node tools/runway-api.ts lagg <orderId> [tagning]');
    const order = readJson<Order | null>(`data/orders/${id}.json`, null) ?? fail(`data/orders/${id}.json finns inte.`);
    const { call, problems } = apiCallOf({ ...order, id } as Order, n);
    if (!call) fail(`${id}: ${problems.join('; ')}. Inget är begärt.`);
    const refusal = capRefusal(readJson('data/order-policy.json', {}), ledger().orders, [], call!.expectCredits, false);
    if (refusal) fail(`${refusal} Inget är begärt.`);
    const check = JSON.parse(put(['check', id]));
    if (!check.ok || !check.takes?.some((t: { take: number; mayBegin: boolean }) => t.take === n && t.mayBegin)) fail(`${id} tagning ${n} får inte läggas: ${JSON.stringify(check).slice(0, 600)}`);
    await filled(call!.body);                                                             // the uploads before begin: free, and a failure begins nothing
    const begun = JSON.parse(put(['begin', id, String(n)]));
    if (canonical(begun.request) !== canonical(requestOf(order, n))) {
      // Nothing was sent: the begin is taken back, and the take is as it was.
      const back = await receipts(path.resolve('.')).notSent(id, n).then(() => 'tagningen står kvar som godkänd', (error: Error) => `tagningen kunde inte ställas tillbaka (${error.message}) och står som OSÄKER`);
      fail(`${id}: begin gav ett annat anrop än ordern; inget skickades, och ${back}.`);
    }
    const entry = await sendTake(id, n, call!).catch((error: Error) => {
      if (error instanceof SentNotBooked) {
        // The call went: its task id goes into the receipt (placed) and is printed, although the ledger could not take it.
        if (error.taskId) console.log(put(['placed', id, String(n), error.taskId, String(error.balanceAfter ?? ''), '--via', 'api'].filter(Boolean)).slice(0, 300));
        else put(['failed', id, String(n), (error.answer.error ?? 'okänt fel').slice(0, 280)]);
        console.log(JSON.stringify({ name: call!.name, taskId: error.taskId, status: error.answer.status ?? null, error: error.answer.error ?? null, balanceAfter: error.balanceAfter ?? null }));
        return fail(`${id}: ${error.message}`);
      }
      // A refusal before anything was sent has taken the begin back (sendTake) and says so; any other error came after the call.
      return fail(`${id}: ${error.message}${error instanceof NotSent ? '' : ' Anropet kan ha gått: tagningen står som OSÄKER.'}`);
    });
    if (entry.taskId) console.log(put(['placed', id, String(n), entry.taskId, String(entry.balanceAfter ?? ''), '--via', 'api'].filter(Boolean)).slice(0, 300));
    else console.log(put(['failed', id, String(n), entry.error ?? 'okänt fel']).slice(0, 300));
    console.log(JSON.stringify({ name: entry.name, status: entry.status, error: entry.error ?? null, balanceBefore: entry.balanceBefore, balanceAfter: entry.balanceAfter ?? null }));
  } else if (cmd === 'hamta') {
    const [id, takeArg = '1'] = args, name = `${id}-take-${takeArg}`;
    if (!id) fail('node tools/runway-api.ts hamta <orderId> [tagning]');
    const task = await ended(name);
    if (!task) fail(`${name}: inte klar efter 25 minuter; kör hamta igen.`);
    if (task.status !== 'SUCCEEDED') {
      const take = await settle(name, task);
      console.log(put(['status', id, takeArg, 'MISSLYCKAD', '--note', take.failure || task.status]).slice(0, 300));
      fail(`${name} föll hos Runway: ${take.failure || task.status}`);
    }
    const url = (task.output as string[])[0];
    put(['status', id, takeArg, 'KLAR']);
    // The signed address goes straight to the project's collector as an argument: never to a shell, a log or a file.
    const out = execFileSync(process.execPath, ['tools/order-collect.ts', id, takeArg, '--url', url], { encoding: 'utf8' });
    const file = `assets/orders/${id}/take-${takeArg}/source.mp4`;
    put(['status', id, takeArg, 'HÄMTAD', '--file', file]);
    const take = await settle(name, task);
    console.log(out.replaceAll(url, '<adressen>').slice(0, 1500));
    console.log(JSON.stringify({ name, status: 'HÄMTAD', file, cost: take.cost ?? null, balanceAfter: take.balanceAfter, next: `node tools/film-after.ts ${id} ${takeArg}` }));
  } else if (cmd === 'place') {
    const [file, flag, words, ...more] = args;
    const jakob = flag === '--jakob' ? words?.trim() : undefined;
    if (!file || (flag !== undefined && (!jakob || jakob.length > 300)) || more.length) fail('node tools/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const call = readJson<Call | null>(file, null) ?? fail('node tools/runway-api.ts place <call.json> [--jakob "<hans ord och datum>"]');
    const entry = await send(call!, jakob ? { jakob } : {}).catch((error: Error) => {
      // The call went although the ledger could not take the answer: its task id is printed (and waits beside the ledger for collect).
      if (error instanceof SentNotBooked) console.log(JSON.stringify({ name: call!.name, taskId: error.taskId, status: error.answer.status ?? null, error: error.answer.error ?? null, balanceAfter: error.balanceAfter ?? null }));
      // Any other error came after the entry was written, and the call may have gone (as lagg says it).
      return fail(error instanceof NotSent || error instanceof SentNotBooked ? error.message : `${error.message} Anropet kan ha gått: OSÄKER.`);
    });
    console.log(JSON.stringify({ name: entry.name, status: entry.status, taskId: entry.taskId ?? null, error: entry.error ?? null, balanceBefore: entry.balanceBefore, balanceAfter: entry.balanceAfter ?? null }));
  } else if (cmd === 'collect') {
    const [name, outFile] = args;
    if (!name || !outFile) fail('node tools/runway-api.ts collect <name> <outFile>');
    const task = await ended(name);
    if (!task) fail(`${name}: inte klar efter 25 minuter; kör collect igen.`);
    if (task.status !== 'SUCCEEDED') { const take = await settle(name, task); fail(`${name} föll hos Runway: ${take.failure || task.status}`); }
    const got = await fetch((task.output as string[])[0]);                               // the signed address: fetched here, never printed or written
    if (!got.ok) fail(`hämtningen: ${got.status}`);
    const bytes = Buffer.from(await got.arrayBuffer());
    mkdirSync(path.dirname(outFile), { recursive: true }); writeFileSync(outFile, bytes);
    const take = await settle(name, task, { delivery: { path: outFile, sha256: sha(bytes), bytes: bytes.length } });
    console.log(JSON.stringify({ name, status: take.status, cost: take.cost ?? null, balanceAfter: take.balanceAfter, file: outFile, sha256: sha(bytes), bytes: bytes.length }));
  } else if (cmd === 'task') {
    const taskId = taskIdOf('.', args[0]); // the answer beside the ledger first: found although the ledger cannot be read
    if (!taskId) console.log(JSON.stringify({ name: args[0], taskId: null, requestedAt: ledger().orders.find((c) => c.name === args[0])?.requestedAt ?? null }));
    else { const r = await api('GET', `/v1/tasks/${taskId}`), t = r.json; console.log(JSON.stringify({ http: r.status, status: t.status, progress: t.progress ?? null, failure: t.failure ?? null, outputs: Array.isArray(t.output) ? t.output.length : 0 })); }
  } else console.log('org | lagg <orderId> [tagning] | hamta <orderId> [tagning] | place <call.json> [--jakob "<hans ord och datum>"] | collect <name> <outFile> | task <name>');
}
