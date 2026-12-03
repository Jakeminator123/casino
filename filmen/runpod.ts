// RunPod for every tool that hires a machine there: the account, the ledgers, the caps, the order, the guard and the
// closing. Two tools hire through here: live-bj/verktyg/sam_runpod.ts (SAM 3D Body on our own doll's film, a card) and
// filmen/klipp-runpod.ts (the clips' heavy after-work, processor cores). What a machine may get is each tool's own; what
// it may cost, how many there are at once and how it ends is decided here, once, for both.
//
// The key: RUNPOD_API_KEY in the key file in the checkout's root (.env.local), read here at run time and never printed,
// logged or written: every line said goes through hide(), which also hides what a tool adds (remember: a run's secret,
// HF_TOKEN). A test points the module at a made-up checkout with useCheckout().
//
// The switch (Jakob 2026-12-03): filmen/fullmakt.json has a block runpod, enabled (false: no tool hires a machine) and
// maxPerHour (the most a machine may cost an hour, whatever a tool's flag says). Only he changes it; book() asks it
// before anything else (mandateOf), and a file or block that cannot be read hires nothing.
//
// Money and time (AGENTS.md rule 1): a run folder's ledger (<ut-mapp>/liggare.json) keeps every machine started for it,
// its price an hour and its minutes, and all its runs together get at most the tool's minutes and dollars (Caps). The
// computer's ledger (MACHINES, in the main checkout that every working copy shares: filmen/liggare.ts ledgerHome) keeps
// every machine of every run folder of every tool: from it the day's cap is counted (DAY_USD in DAY_HOURS), and a machine
// that is not closed in it stops the next run of either tool (one machine at a time; stang closes what a stopped run
// left). From reading the ledgers until the machine's row is written, and for every close, a run holds one lock
// (lagret/write-lock.ts), so that two runs at once can neither both hire nor write over each other's rows; a run that
// waits longer than the lock's patience is refused. A run's machine is destroyed at its deadline (its share of the
// folder's time, sooner where its price would pass what is left of the caps: deadlineFor) by the run itself, by a guard
// process started beside it (vakt, which survives the run's own process), and when anything fails. A machine is closed
// in the ledgers only when it is gone: one that could not be destroyed stays open, its minutes counting. No storage
// volume, nothing done to a machine these tools did not start.
//
//   node filmen/runpod.ts vakt <ut-mapp> <maskin> <tidpunkt ms> <utcheckning>   the guard: started by a run, never by hand
//
// RunPod's REST API v2 (https://docs.runpod.io/api-reference-v2/overview, read 2026-12-02): https://api.runpod.io/v2,
// the key as a bearer token; POST /pods makes a machine (exactly one of gpu or cpu), 201 with the machine; 422 is a body
// that breaks the contract and 402 too little money (stop: no other choice will go), 400, 403 and 409 a choice that
// cannot be placed or used now (try the next), 429 waits out Retry-After, and a 5xx says nothing of whether the machine
// was made (look for it by name before anything else is tried). DELETE /pods/{id} destroys it.
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {parseEnv} from 'node:util';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ledgerHome} from './liggare.ts';
import {StoreError, replaceFileSync, textOrNull, withLock} from '../lagret/write-lock.ts';

const SELF = fileURLToPath(import.meta.url), CASINO = path.resolve(path.dirname(SELF), '..');
const API = 'https://api.runpod.io/v2';

/** A refusal or a stop in words: what the tools print as it is. */
export class Halt extends Error {}
/** The pauses between tries and polls: a test makes them short. */
export const timing = {sleep: (ms: number) => new Promise<void>(r => setTimeout(r, ms))};

// ── The key, and what is never said ──────────────────────────────────────────────

let root = CASINO, runpodKey = '';
const secrets = new Set<string>();
/** The checkout whose key file is read (a test's made-up one; otherwise this module's own). */
export function useCheckout(checkout: string) { root = checkout; runpodKey = ''; }
/** A value that is never said: every line said goes through hide(). */
export function remember(value: string) { if (value.length > 6) secrets.add(value); }
export const hide = (text: string) => [...secrets].reduce((t, v) => t.split(v).join('***'), String(text));
export const say = (text: string) => console.log(hide(text));

/** A value of the key file (RUNPOD_API_KEY, HF_TOKEN), remembered so that it is never said; '' when it is not there. */
export function keyValue(name: string): string {
  const file = path.join(root, '.env.local');
  if (!existsSync(file)) throw new Halt('Nyckelfilen i repots rot saknas.');
  const value = parseEnv(readFileSync(file, 'utf8'))[name] ?? '';
  remember(value);
  return value;
}
function key() {
  if (!runpodKey) runpodKey = keyValue('RUNPOD_API_KEY');
  if (!runpodKey) throw new Halt('RUNPOD_API_KEY saknas i nyckelfilen.');
  return runpodKey;
}

// ── The account ─────────────────────────────────────────────────────────────────

export type Answer = {status: number; ok: boolean; json: any; text: string};
/** One call to RunPod's API with the key. A 429 waits out Retry-After; a call with no answer is tried again, never a create. */
export async function api(method: string, route: string, body?: unknown, timeoutMs = 60000): Promise<Answer> {
  const bearer = key();
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(API + route, {method, headers: {Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json'},
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs)});
      const text = await r.text();
      let json: any = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
      if (r.status === 429 && attempt < 5) { await timing.sleep(1000 * Number(r.headers.get('retry-after') ?? 5)); continue; }
      return {status: r.status, ok: r.ok, json, text: hide(text).slice(0, 400)};
    } catch (e) {
      if (method === 'POST' || attempt >= 4) throw e;   // a create is never sent twice blindly
      await timing.sleep(3000);
    }
  }
}

/** A machine in one line: never its environment, which holds the run's secrets. */
export const brief = (p: any) => `${p.id} "${p.name}" ${p.status} ${p.gpu?.id ?? (p.cpu ? `${p.cpu.id} ${p.cpu.vcpuCount ?? '?'} vCPU` : '-')} ${p.cloud ?? ''} ${p.cost ?? '?'} USD/h${p.createdAt ? ` skapad ${p.createdAt}` : ''}`;

/** Every machine on the account. */
export async function pods(): Promise<any[]> {
  const all: any[] = [];
  let cursor = '';
  for (let page = 0; page < 20; page++) {
    const r = await api('GET', `/pods${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
    if (!r.ok) throw new Halt(`Listan över maskiner: ${r.status} ${r.text}`);
    all.push(...(r.json?.pods ?? []));
    if (!r.json?.pagination?.hasNextPage) break;
    cursor = r.json.pagination.nextCursor;
  }
  return all;
}

export async function balance(): Promise<number | null> {
  const r = await api('GET', '/billing/balance');
  if (!r.ok) { say(`  saldot gick inte att läsa: ${r.status} ${r.text}`); return null; }
  return r.json?.balanceAmount ?? null;
}

/** The balance and the account's machines (none is touched). */
export async function lista() {
  const b = await balance();
  say(`Saldo: ${b ?? '?'} USD`);
  const all = await pods();
  say(`Maskiner på kontot: ${all.length}`);
  for (const p of all) say(`  ${brief(p)}`);
}

/** One way to order a machine: what it is called in the tool's lines, and the body of the create. */
export type Try = {label: string; body: Record<string, unknown>};
/**
 * Orders a machine named name: each try in turn until one is made (the made machine and which try). A create that gets
 * no answer, or a 5xx, may have made the machine: the account is looked at for the name before anything else is tried.
 * Stops at what no other try can mend (a bad key, too little money, a body too large or against the contract).
 */
export async function order(name: string, tries: Try[]): Promise<{pod: any; at: number} | null> {
  const lookFor = async () => { await timing.sleep(10000); return (await pods()).find(p => p.name === name) ?? null; };
  for (let at = 0; at < tries.length; at++) {
    let r: Answer;
    try { r = await api('POST', '/pods', tries[at].body, 120000); }
    catch (e) {   // unknown whether it was made: look before anything else is tried
      const pod = await lookFor();
      if (pod) return {pod, at};
      throw new Halt(`Beställningen av maskinen fick inget svar (${(e as Error).message}), och ingen maskin med namnet finns.`);
    }
    if (r.ok && r.json?.id) return {pod: r.json, at};
    if (r.status >= 500) { const pod = await lookFor(); if (pod) return {pod, at}; }
    say(`  ${tries[at].label} gick inte: ${r.status} ${r.text.slice(0, 200)}`);
    if ([401, 402, 413, 422].includes(r.status)) break;
  }
  return null;
}

/** Destroys a machine a tool started, and makes sure it is gone. */
export async function terminate(id: string): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const r = await api('DELETE', `/pods/${id}`);
      if (r.ok || r.status === 404) {
        const after = await api('GET', `/pods/${id}`);
        if (after.status === 404 || after.json?.status === 'TERMINATED') return true;
      } else say(`  stängningen: ${r.status} ${r.text}`);
    } catch (e) { say(`  stängningen: ${(e as Error).message}`); }
    await timing.sleep(5000);
  }
  return false;
}

// ── The ledgers ───────────────────────────────────────────────────────────────

/** A machine in a ledger. gpu: what it is (a card, or a processor flavor and its vCPUs); perHour: its price an hour in USD. */
export type Entry = {id: string; name: string; gpu: string; cloud: string; perHour: number; created: string; ended?: string; minutes?: number; usd?: number; how?: string};
/** A row of the computer's ledger: a machine, and the run folder whose ledger has it too. */
export type Machine = Entry & {ut: string};
type Ledger<E = Entry> = {about: string; pods: E[]};
/** The computer's ledger, from ledgerHome: every machine of every run folder, tool and working copy. */
export const MACHINES = '.runtime/runpod/maskiner.json';
/** AGENTS.md rule 1: RunPod at most DAY_USD dollars within DAY_HOURS, counted over the computer's ledger. */
export const DAY_USD = 50, DAY_HOURS = 24;
const ABOUT = 'Varje maskin som verktygen hos RunPod (live-bj/verktyg/sam_runpod.ts, filmen/klipp-runpod.ts) har hyrt: pris i timmen, minuter och kostnad (pris gånger tid, skattad).';
const ledgerFile = (out: string) => path.join(out, 'liggare.json');
/** A ledger as it lies, or an empty one where there is none; one that cannot be read or is no ledger stops the run (never read as empty). */
function readBook<E>(file: string, about: string): Ledger<E> {
  const text = textOrNull(file);
  if (text === null) return {about, pods: []};
  let book: Ledger<E>;
  try { book = JSON.parse(text); } catch { throw new Halt(`${file} är ingen giltig JSON: laga eller flytta den först.`); }
  if (!Array.isArray(book?.pods)) throw new Halt(`${file} har ingen lista pods: laga den först.`);
  return book;
}
const readLedger = (out: string) => readBook<Entry>(ledgerFile(out), ABOUT);
const readMachines = (home: string) => readBook<Machine>(path.join(home, MACHINES), `${ABOUT} Alla ut-mappar och arbetskopior på den här datorn: dygnstaket räknas härifrån.`);
// (whole or as it was: a temporary file renamed into place)
const saveLedger = (out: string, book: Ledger) => replaceFileSync(ledgerFile(out), JSON.stringify(book, null, 1) + '\n');
const saveMachines = (home: string, book: Ledger<Machine>) => replaceFileSync(path.join(home, MACHINES), JSON.stringify(book, null, 1) + '\n');
const minutesOf = (e: Entry) => e.minutes ?? (Date.now() - Date.parse(e.created)) / 60000;
const usdOf = (e: Entry) => e.usd ?? e.perHour * minutesOf(e) / 60;
const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code ?? (error instanceof Error ? error.message : String(error));

/**
 * Closes a machine that is gone in both ledgers, under their lock (home: ledgerHome), with the same end, minutes and
 * cost in each; a row already closed stays as it is. The row, or undefined where neither ledger has it.
 */
export async function closeMachine(home: string, out: string, id: string, how: string): Promise<Entry | undefined> {
  return withLock(home, MACHINES, async () => {
    const ended = new Date().toISOString();
    const close = (e: Entry) => {
      e.ended = ended;
      e.minutes = Math.round((Date.parse(ended) - Date.parse(e.created)) / 600) / 100;
      e.usd = Math.round(e.perHour * e.minutes / 60 * 10000) / 10000;
      e.how = how;
    };
    const all = readMachines(home), machine = all.pods.find(p => p.id === id);
    if (machine && !machine.ended) { close(machine); saveMachines(home, all); }
    const book = existsSync(ledgerFile(out)) ? readLedger(out) : null, row = book?.pods.find(p => p.id === id);
    if (book && row && !row.ended) { close(row); saveLedger(out, book); }
    return row ?? machine;
  });
}

/**
 * What a run has used and has left: the run folder's minutes and dollars (its ledger), the day's dollars (the computer's
 * ledger, DAY_HOURS back), and leftUsd, the most this run's machine may cost: the less of the folder's and the day's.
 */
export type Left = {usedMin: number; usedUsd: number; leftMin: number; dayUsd: number; leftUsd: number};
export type Caps = {perHourMax: number; minutesMax: number; usdMax: number};
/**
 * Jakob's switch and hourly ceiling for hired machines (Jakob 2026-12-03: "slås på och av med en eller kanske ett par
 * flaggor"): the block runpod in filmen/fullmakt.json, beside the switch for the paid calls to Runway, and like it read
 * from the checkout that holds the ledgers (home) and changed only by him. enabled false: no tool hires a machine.
 * maxPerHour: the most a machine may cost an hour in USD, whatever a tool's own flag says. A file or a block that cannot
 * be read is never read as a yes. Closing and destroying a machine never asks here.
 */
export type Mandate = {enabled: boolean; maxPerHour: number};
export const MANDATE = 'filmen/fullmakt.json';
export function mandateOf(home: string): Mandate {
  const said = (what: string) => new Halt(`Reglerna för hyrda maskiner (${MANDATE}, runpod) går inte att läsa: ${what}. Ingen maskin hyrs.`);
  const text = textOrNull(path.join(home, MANDATE));
  if (text === null) throw said('filen saknas');
  let policy: {runpod?: {enabled?: unknown; maxPerHour?: unknown}} | null;
  try { policy = JSON.parse(text); } catch { throw said('filen är ingen giltig JSON'); }
  const r = policy?.runpod;
  if (!r || typeof r !== 'object') throw said('blocket runpod saknas');
  if (typeof r.enabled !== 'boolean') throw said('runpod.enabled ska vara true eller false');
  if (!(typeof r.maxPerHour === 'number' && Number.isFinite(r.maxPerHour) && r.maxPerHour > 0)) throw said('runpod.maxPerHour (taket per timme i USD) ska vara ett tal över noll');
  return {enabled: r.enabled, maxPerHour: r.maxPerHour};
}
/** Why no machine may be hired under these caps, in words, or null: the switch is off, or the run asks for a dearer hour than his ceiling. */
export function mandateRefusal(rules: Mandate, caps: Caps): string | null {
  if (!rules.enabled) return `Hyrda maskiner hos RunPod är avstängda (${MANDATE}, runpod.enabled). Bara Jakob slår på dem.`;
  if (caps.perHourMax > rules.maxPerHour) return `Taket per timme (${MANDATE}, runpod.maxPerHour) är ${rules.maxPerHour} USD, och körningen ber om högst ${caps.perHourMax}. Ett högre tak sätter bara Jakob.`;
  return null;
}
/**
 * From the ledgers to a booked machine, as one step under their lock (home: ledgerHome, where the computer's ledger and
 * the lock lie), so that two runs at once can neither both hire nor write over each other's rows: his switch and hourly
 * ceiling are asked first (mandateOf: off, or a dearer hour than his ceiling, and nothing is hired), a machine the
 * computer's ledger has open stops the run (one at a time, whichever tool hired it; stang closes it), the caps are
 * counted, then hire() (the account's list, the choices, the order), and the machine's row is written in both ledgers
 * before the lock goes. hire() gives the row, or null when nothing is hired (a dry run). A row that cannot be written has
 * its machine destroyed again (drop), and the run stops.
 */
export async function book(home: string, out: string, caps: Caps, hire: (left: Left) => Promise<Entry | null>, drop: (entry: Entry) => Promise<boolean> = async () => false): Promise<{entry: Entry | null; left: Left}> {
  return withLock(home, MACHINES, async () => {
    const refused = mandateRefusal(mandateOf(home), caps);
    if (refused) throw new Halt(refused);
    const all = readMachines(home), now = Date.now();
    const open = all.pods.filter(e => !e.ended);
    if (open.length) throw new Halt(`En maskin från verktygen hos RunPod är inte stängd i datorns liggare (${open.map(e => `${e.id}, ut-mappen ${e.ut}`).join('; ')}): stäng den först med stang i det verktyg som hyrde den.`);
    const dayUsd = all.pods.filter(e => now - Date.parse(e.created) < DAY_HOURS * 36e5).reduce((s, e) => s + usdOf(e), 0);
    mkdirSync(out, {recursive: true});
    const ledger = readLedger(out);
    const usedMin = ledger.pods.reduce((s, e) => s + minutesOf(e), 0), usedUsd = ledger.pods.reduce((s, e) => s + usdOf(e), 0);
    const left: Left = {usedMin, usedUsd, leftMin: caps.minutesMax - usedMin, dayUsd, leftUsd: Math.min(caps.usdMax - usedUsd, DAY_USD - dayUsd)};
    if (left.leftMin < 25) throw new Halt('Mindre än 25 minuter kvar av maskintiden: ingen ny maskin.');
    if (DAY_USD - dayUsd <= 0) throw new Halt(`Dygnets tak är nått: ${dayUsd.toFixed(3)} av ${DAY_USD} USD hos RunPod de senaste ${DAY_HOURS} timmarna (AGENTS.md, regel 1).`);
    if (left.leftUsd <= 0) throw new Halt(`Ut-mappens tak är nått: ${usedUsd.toFixed(3)} av ${caps.usdMax} USD.`);
    const entry = await hire(left);
    if (!entry) return {entry, left};
    try {
      all.pods.push({...entry, ut: path.resolve(out)}); saveMachines(home, all);
      ledger.pods.push(entry); saveLedger(out, ledger);
    } catch (error) {
      const gone = await drop(entry);
      throw new Halt(`Maskinen ${entry.id} kunde inte skrivas i liggaren (${code(error)})${gone ? ': den är förstörd igen.' : `, och den gick inte att förstöra: stäng den med stang ${out}, eller på RunPods sida.`}`);
    }
    return {entry, left};
  });
}

/** When a machine booked at began, at perHour, is destroyed: the folder's time, or sooner where its price would pass what is left of the caps; two minutes' margin. */
export const deadlineFor = (began: number, left: Left, perHour: number) => began + (Math.min(left.leftMin, left.leftUsd / perHour * 60) - 2) * 60000;

// ── The end of a machine ────────────────────────────────────────────────────────

/**
 * The close of a run's machine, once however often it is asked for (the run's end, its deadline, a signal): destroyed,
 * then closed in the ledgers. A machine that is not gone stays open in them: its minutes keep counting, and the next run
 * waits for stang (hint: the command that closes it). true when the machine is gone.
 */
export function closer(home: string, out: string, id: string, hint: string): (how: string) => Promise<boolean> {
  let closing: Promise<boolean> | null = null;
  return (how: string) => closing ??= (async () => {
    if (!await terminate(id)) { say(`VARNING: maskin ${id} gick inte att förstöra; kör ${hint}.`); return false; }
    try { const e = await closeMachine(home, out, id, how); say(`Maskin ${id} förstörd efter ${e?.minutes} min: cirka ${e?.usd} USD.`); }
    catch (error) { say(`Maskin ${id} är förstörd, men liggaren kunde inte skrivas (${error instanceof Error ? error.message : String(error)}): kör ${hint}.`); }
    return true;
  })();
}

/** Starts the guard beside a run: a process of its own, which outlives the run's, and destroys the machine at deadline. */
export function startGuard(out: string, id: string, deadline: number): number | undefined {
  const guard = spawn(process.execPath, [SELF, 'vakt', out, id, String(deadline), root], {detached: true, stdio: 'ignore', windowsHide: true});
  guard.unref();
  return guard.pid;
}

/**
 * Beside a run: sleeps until the run's deadline and destroys its machine if it is still there. A machine that is gone
 * (destroyed by the run, by stang or at RunPod) is closed in the ledgers; one the run closed already stays as it is.
 */
export async function vakt(out: string, id: string, deadline: number) {
  const home = ledgerHome(root);
  while (Date.now() < deadline) {
    await timing.sleep(Math.min(30000, Math.max(1000, deadline - Date.now())));
    try {
      const r = await api('GET', `/pods/${id}`);
      if (r.status === 404 || r.json?.status === 'TERMINATED') { await closeMachine(home, out, id, 'borta'); return; }
    } catch { /* the account did not answer: keep watching */ }
  }
  if (await terminate(id)) await closeMachine(home, out, id, 'vakten');
}

/** Destroys every machine of the run folder that is still there (its ledger, and the computer's rows for it), and closes the gone ones in the ledgers. */
export async function stang(out: string) {
  const home = ledgerHome(root), dir = path.resolve(out);
  const rows = [...readLedger(out).pods, ...readMachines(home).pods.filter(m => m.ut === dir)].filter((e, i, all) => all.findIndex(x => x.id === e.id) === i);
  const live = new Map((await pods()).map(p => [p.id, p]));
  for (const e of rows) {
    const p = live.get(e.id);
    if (p && p.status !== 'TERMINATED') {
      say(`Stänger ${brief(p)}`);
      if (!await terminate(e.id)) { say('  gick inte: den står öppen i liggaren, och nästa körning väntar på den'); continue; }
      say('  förstörd');
    }
    await closeMachine(home, out, e.id, 'stang');
  }
  const all = readMachines(home).pods.filter(m => m.ut === dir);
  say(`Liggaren för ${out}: ${all.map(e => `${e.id} ${e.gpu} ${e.ended ? `${e.minutes} min ${e.usd} USD` : 'ÖPPEN'}`).join('; ') || 'tom'}`);
}

/** After a run: what is left on the account from the tool (named prefix…), the balance against before, and what RunPod has billed for the machine. */
export async function afterwards(id: string, prefix: string, before: number | null) {
  try {
    const left = (await pods()).filter(p => String(p.name).startsWith(prefix) && p.status !== 'TERMINATED');
    say(left.length ? `VARNING: kvar från det här verktyget: ${left.map(brief).join('; ')}` : 'Ingen maskin från det här verktyget finns kvar på kontot.');
    const after = await balance();
    say(`Saldo efter: ${after ?? '?'} USD${before != null && after != null ? ` (skillnad ${(before - after).toFixed(4)} USD; saldot kan släpa)` : ''}`);
    const bill = await api('GET', `/billing/pods?podId=${id}&bucketSize=hour&lastN=3`);
    if (bill.ok) say(`Fakturerat för maskinen hittills: ${bill.json?.metadata?.totals?.totalAmount ?? '?'} USD (kan släpa)`);
  } catch (e) { say(`Efterkontrollen: ${(e as Error).message}`); }
}

// (run as the guard; a tool or a test imports the rest without starting anything)
if (import.meta.main) {
  const [command, out, id, deadline, checkout] = process.argv.slice(2);
  try {
    if (command !== 'vakt' || !out || !id || !(Number(deadline) > 0)) throw new Halt('Använd: vakt <ut-mapp> <maskin> <tidpunkt ms> [<utcheckning>] (startas av verktygen, inte för hand).');
    if (checkout) useCheckout(checkout);
    await vakt(out, id, Number(deadline));
    process.exit(0);
  } catch (e) {
    console.error(hide(e instanceof Halt || e instanceof StoreError ? e.message : `${(e as Error).stack ?? e}`));
    process.exit(1);
  }
}
