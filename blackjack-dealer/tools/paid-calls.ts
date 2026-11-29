// Beställ (the studio's page /studio/bestall/): the paid calls as the API key's ledger has them
// (.runtime/runway-api/ledger.json, written only by tools/runway-api.ts under the ledger's lock), with the last balance
// the ledger or the policy knows and the agents' day against the standing mandate (data/order-policy.json). The lab server
// answers GET /api/anrop with servePaidCalls (tools/preview.ts). It only reads: it takes no lock, writes no file and asks
// Runway nothing. A call's task id, its request and Jakob's words never leave the server; a missing ledger is no calls,
// and one that cannot be read says so (readable false) and leaves the agents nothing, as the tools count it.
// Test: tools/paid-calls.test.ts.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dayOf, mandateBudgetOf, type DirectCall, type Order, type Policy } from '../src/order-model.ts';
import { readLedger } from './order-mandate.ts';

/** What a call makes, by the address it was sent to. */
export type PaidKind = 'bild' | 'film' | 'modell' | 'annat';
/**
 * How a call stands. lagd: placed and waits to be collected. hamtad: collected. misslyckad: it fell, at the call or at
 * Runway. osaker: written in the ledger without an answer, so it may have gone (tools/runway-api.ts never sends it again).
 */
export type PaidState = 'lagd' | 'hamtad' | 'misslyckad' | 'osaker';
export type PaidCall = {
  name: string;
  what: string;
  kind: PaidKind;
  model: string | null;
  /** When it was placed, and that moment's calendar day in the policy's time zone ("2026-11-27"). */
  at: string;
  day: string;
  state: PaidState;
  /** What it cost: Runway's own number once the call is collected (settled), until then the price it was placed at; 0 for a call that fell before it was sent. */
  credits: number;
  settled: boolean;
  /** On whose word: Jakob's own yes, an approved order's take, or the agents' standing mandate. */
  on: 'jakob' | 'bestallning' | 'fullmakt';
};
/**
 * The agents' day against the standing mandate, as the tools count it (src/order-model.ts mandateBudgetOf). off: the
 * policy's enabled is not true, so every paid call and approval is refused whatever the day holds. unreadable also
 * when one row of the ledger or one order's file cannot be read: the paying tool then places nothing
 * (tools/runway-api.ts capRefusal, ordersInBestall), so the page never says there is room left.
 */
export type PaidDay = { status: 'active' | 'missing' | 'unreadable' | 'off'; day: string; askAbove: number | null; perDay: number | null; spent: number; left: number };
export type PaidCalls = {
  schemaVersion: 1;
  /** false: the ledger is there and could not be read (a write under way that never ended, a damaged file). */
  readable: boolean;
  /** Newest first. */
  calls: PaidCall[];
  /** The last balance known: after the ledger's newest call, or the policy's reading where that is newer. */
  balance: { credits: number; at: string } | null;
  mandate: PaidDay;
};

type Entry = DirectCall & { name?: unknown; what?: unknown; endpoint?: unknown; body?: unknown; taskId?: unknown; status?: unknown; finishedAt?: unknown; balanceAfter?: unknown };

const KIND: [RegExp, PaidKind][] = [[/image_to_mesh|_to_3d/, 'modell'], [/_to_video/, 'film'], [/_to_image/, 'bild']];
const kindOf = (endpoint: unknown): PaidKind => KIND.find(([re]) => re.test(String(endpoint ?? '')))?.[1] ?? 'annat';
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const amount = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

function stateOf(entry: Entry): PaidState {
  if (entry.status === 'HÄMTAD') return 'hamtad';
  if (entry.status === 'MISSLYCKAD' || entry.error) return 'misslyckad';
  return entry.taskId ? 'lagd' : 'osaker';
}

function callOf(entry: Entry, timeZone: string): PaidCall {
  const cost = amount(entry.cost), unsent = !!entry.error && !entry.taskId;
  const model = (entry.body as { model?: unknown } | null)?.model;
  return {
    name: text(entry.name), what: text(entry.what), kind: kindOf(entry.endpoint), model: typeof model === 'string' ? model : null,
    at: text(entry.requestedAt), day: dayOf(text(entry.requestedAt), timeZone), state: stateOf(entry),
    credits: cost ?? (unsent ? 0 : amount(entry.expectCredits) ?? 0), settled: cost !== null || unsent,
    on: entry.jakob ? 'jakob' : entry.order ? 'bestallning' : 'fullmakt',
  };
}

/** The newest balance a call left behind: its balanceAfter, at the moment it ended (or was placed). */
function ledgerBalance(entries: readonly Entry[]): { credits: number; at: string } | null {
  let newest: { credits: number; at: string } | null = null;
  for (const e of entries) {
    const credits = amount(e.balanceAfter), at = text(e.finishedAt) || text(e.requestedAt);
    if (credits !== null && at && (!newest || Date.parse(at) >= Date.parse(newest.at))) newest = { credits, at };
  }
  return newest;
}

const readJson = async (file: string): Promise<unknown> => { try { return JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, '')); } catch { return null; } };
const isRecord = (v: unknown): boolean => !!v && typeof v === 'object' && !Array.isArray(v);
/**
 * The orders in Beställ's own register (data/orders/), whose approvals by the main agent count in the agents' day; null
 * when one of the files cannot be read, as the paying tool refuses then.
 */
async function orders(root: string): Promise<Order[] | null> {
  const dir = path.join(root, 'data', 'orders');
  const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.json'));
  const read = await Promise.all(names.map((n) => readJson(path.join(dir, n))));
  return read.every(isRecord) ? (read as Order[]) : null;
}

/** Everything Beställ shows, read from the checkout at root; `at` is the moment the agents' day is counted for. */
export async function paidCalls(root: string, at = new Date().toISOString()): Promise<PaidCalls> {
  const policy = (await readJson(path.join(root, 'data', 'order-policy.json'))) as Partial<Policy> | null;
  const timeZone = typeof policy?.timeZone === 'string' ? policy.timeZone : 'Europe/Stockholm';
  let entries: Entry[] | null, whole = true;
  try {
    const book = (await readLedger(root)) as { orders?: unknown } | null;
    const rows = book === null ? [] : Array.isArray(book.orders) ? (book.orders as unknown[]) : null;
    entries = rows && (rows.filter(isRecord) as Entry[]);
    whole = !!rows && rows.every(isRecord);
  } catch { entries = null; whole = false; }
  const placed = await orders(root);
  // The day is counted only from a ledger and orders that are whole: with one row that cannot be read the tool refuses.
  const budget = mandateBudgetOf(policy?.mandate, placed ?? [], whole && placed ? entries : null, at, timeZone);
  const off = policy?.enabled !== true && budget.status === 'active';
  const calls = (entries ?? []).map((e) => callOf(e, timeZone)).sort((a, b) => b.at.localeCompare(a.at));
  const said = policy?.balance, noted = said && amount(said.credits) !== null && text(said.at) ? { credits: said.credits, at: said.at } : null;
  const left = ledgerBalance(entries ?? []);
  return {
    schemaVersion: 1,
    readable: entries !== null,
    calls,
    balance: left && noted ? (Date.parse(left.at) >= Date.parse(noted.at) ? left : noted) : (left ?? noted),
    mandate: { status: off ? 'off' : budget.status, day: dayOf(at, timeZone), askAbove: budget.mandate?.askAbove ?? null, perDay: budget.mandate?.perDayCredits ?? null, spent: budget.spentToday, left: off ? 0 : budget.available },
  };
}

/** GET /api/anrop for the lab server. */
export async function servePaidCalls(req: IncomingMessage, res: ServerResponse, root = process.cwd()): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  const head = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  try {
    const body = JSON.stringify(await paidCalls(root));
    res.writeHead(200, head).end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500, head).end(JSON.stringify({ error: 'De betalda anropen gick inte att läsa.' }));
  }
}
