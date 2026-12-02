// Beställ (the studio's page /studio/bestall/): the paid calls as the shared ledger has them
// (.runtime/runway-api/ledger.json, written only by filmen/runway-api.ts under the ledger's lock), with the newest balance
// the ledger knows and the agents' day against the standing mandate (filmen/fullmakt.json). The lab server
// answers GET /api/anrop with servePaidCalls (studion/server/server.ts). It only reads: it takes no lock, writes no file and asks
// Runway nothing. A call's task id, its request and Jakob's words never leave the server; a missing ledger is no calls,
// and one that cannot be read says so (readable false) and leaves the agents nothing, as the tool counts it.
// Test: filmen/tester/betalda-anrop.test.ts.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { callsOf, dayOf, mandateBudgetOf, rulesProblem, type DirectCall, type Policy } from './fullmakt.ts';
import { readLedger } from './liggare.ts';

/** The repo root, from this file's own place (filmen/). */
const CASINO = path.resolve(import.meta.dirname, '..');

/** What a call makes, by the address it was sent to. */
export type PaidKind = 'bild' | 'film' | 'modell' | 'annat';
/**
 * How a call stands. lagd: placed and waits to be collected. hamtad: collected. misslyckad: it fell, at the call or at
 * Runway. osaker: written in the ledger without an answer, so it may have gone (filmen/runway-api.ts never sends it again).
 */
export type PaidState = 'lagd' | 'hamtad' | 'misslyckad' | 'osaker';
/** A missing profile identifies the original Casino account, as in older API responses. */
type Account = { profile?: 'scoutgaming' | 'okant' };
export type PaidCall = Account & {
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
  /** On whose word: Jakob's own yes, or the agents' standing mandate. */
  on: 'jakob' | 'fullmakt';
};
/**
 * The agents' day against the standing mandate, as the paying tool counts it (filmen/fullmakt.ts mandateBudgetOf over
 * callsOf: the ledger alone). off: the policy's switch is off, so every paid call is refused whatever the day holds.
 * unreadable: the rules cannot be read the way the paying tool reads them (filmen/fullmakt.ts rulesProblem: no file,
 * a cap or a floor that is no number, a time zone that is none), or one row of the ledger is no call. The paying tool
 * then places nothing, so the page never says there is room left: left is the day's room only when the status is active.
 */
export type PaidDay = { status: 'active' | 'missing' | 'unreadable' | 'off'; day: string; askAbove: number | null; perDay: number | null; spent: number; left: number };
export type PaidCalls = {
  schemaVersion: 1;
  /** false: the ledger is there and could not be read (a write under way that never ended, a damaged file). */
  readable: boolean;
  /** Newest first. */
  calls: PaidCall[];
  /** The last balance known: the one the ledger's newest call left. */
  balance: (Account & { credits: number; at: string }) | null;
  mandate: PaidDay;
};

type Entry = DirectCall & { name?: unknown; what?: unknown; endpoint?: unknown; body?: unknown; taskId?: unknown; status?: unknown; finishedAt?: unknown; balanceAfter?: unknown; profile?: unknown };

const KIND: [RegExp, PaidKind][] = [[/image_to_mesh|_to_3d/, 'modell'], [/_to_video/, 'film'], [/_to_image/, 'bild']];
const kindOf = (endpoint: unknown): PaidKind => KIND.find(([re]) => re.test(String(endpoint ?? '')))?.[1] ?? 'annat';
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const amount = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

function account(profile: unknown): Account {
  if (profile === undefined || profile === 'casino') return {};
  return { profile: profile === 'scoutgaming' ? 'scoutgaming' : 'okant' };
}

function stateOf(entry: Entry): PaidState {
  if (entry.status === 'HÄMTAD') return 'hamtad';
  if (entry.status === 'MISSLYCKAD' || entry.error) return 'misslyckad';
  return entry.taskId ? 'lagd' : 'osaker';
}

function callOf(entry: Entry, timeZone: string): PaidCall {
  const cost = amount(entry.cost), unsent = !!entry.error && !entry.taskId;
  const model = (entry.body as { model?: unknown } | null)?.model;
  return {
    ...account(entry.profile),
    name: text(entry.name), what: text(entry.what), kind: kindOf(entry.endpoint), model: typeof model === 'string' ? model : null,
    at: text(entry.requestedAt), day: dayOf(text(entry.requestedAt), timeZone), state: stateOf(entry),
    credits: cost ?? (unsent ? 0 : amount(entry.expectCredits) ?? 0), settled: cost !== null || unsent,
    on: entry.jakob ? 'jakob' : 'fullmakt',
  };
}

/** The newest balance a call left behind: its balanceAfter, at the moment it ended (or was placed). */
function ledgerBalance(entries: readonly Entry[]): PaidCalls['balance'] {
  let newest: PaidCalls['balance'] = null;
  for (const e of entries) {
    const credits = amount(e.balanceAfter), at = text(e.finishedAt) || text(e.requestedAt);
    if (credits !== null && at && (!newest || Date.parse(at) >= Date.parse(newest.at))) newest = { credits, at, ...account(e.profile) };
  }
  return newest;
}

const readJson = async (file: string): Promise<unknown> => { try { return JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, '')); } catch { return null; } };
const isRecord = (v: unknown): boolean => !!v && typeof v === 'object' && !Array.isArray(v);

/** Everything Beställ shows, read from the checkout at root; `at` is the moment the agents' day is counted for. */
export async function paidCalls(root: string, at = new Date().toISOString()): Promise<PaidCalls> {
  const policy = await readJson(path.join(root, 'filmen', 'fullmakt.json'));
  // The rules as the paying tool reads them; with a problem it refuses every call, and the page shows no room.
  const rules = rulesProblem(policy) === null ? (policy as Policy) : null;
  const timeZone = rules?.timeZone ?? 'Europe/Stockholm';
  // The rows that can be shown, and the calls the day is counted from: the tool's own reading (callsOf), which is none
  // at all when one row is no call.
  let entries: Entry[] | null, counted: DirectCall[] | null;
  try {
    const book = (await readLedger(root)) as { orders?: unknown } | null;
    const rows = book === null ? [] : Array.isArray(book.orders) ? (book.orders as unknown[]) : null;
    entries = rows && (rows.filter(isRecord) as Entry[]);
    counted = callsOf(book);
  } catch { entries = null; counted = null; }
  const budget = mandateBudgetOf(isRecord(policy) ? (policy as { mandate?: unknown }).mandate : undefined, rules ? counted : null, at, timeZone);
  const status: PaidDay['status'] = !rules ? 'unreadable' : !rules.enabled && budget.status === 'active' ? 'off' : budget.status;
  const calls = (entries ?? []).map((e) => callOf(e, timeZone)).sort((a, b) => b.at.localeCompare(a.at));
  return {
    schemaVersion: 1,
    readable: entries !== null,
    calls,
    balance: ledgerBalance(entries ?? []),
    mandate: { status, day: dayOf(at, timeZone), askAbove: budget.mandate?.askAbove ?? null, perDay: budget.mandate?.perDayCredits ?? null, spent: budget.spentToday, left: status === 'active' ? budget.available : 0 },
  };
}

/** GET /api/anrop for the lab server. */
export async function servePaidCalls(req: IncomingMessage, res: ServerResponse, root = CASINO): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  const head = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  try {
    const body = JSON.stringify(await paidCalls(root));
    res.writeHead(200, head).end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500, head).end(JSON.stringify({ error: 'De betalda anropen gick inte att läsa.' }));
  }
}
