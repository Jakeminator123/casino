// Whose studio it is: the bank can hold the takes of several dealers (src/clip-graph.ts dealersOf) and every view shows one
// dealer's, the one chosen in the rail (Jakob 2026-11-13: "but where can I review everything?"). The choice is in the address
// (?dealer=<id>, the word the view Material uses) and remembered in this browser (a paused dealer only from a click on the
// switch: keepsChoice); the address wins when it names a dealer, then a take the address names (a link to another dealer's
// take opens that dealer's studio), then the remembered choice, then the first dealer of data/dealers.json who is not paused,
// else the bank's first, else no dealer (the standard doll's entry: the studio without a dealer). No dealer is named in the
// code. The default's addresses carry no word; every other dealer's do. Names and the pause are data/dealers.json's.
// Pure: no DOM, no network. The provider is lib/bank.ts.
import { buildGraph, resolveRound, type BankData, type Graph, type Step } from "../../src/clip-graph.ts";
import { awaitingJakob } from "./verdict.ts";

/** The address's word for the dealer, shared with the view Material. */
export const DEALER_PARAM = "dealer";
/** The address's words that name a take: Granska's, Karta's and Scen's tagning, Jämför's a and b. */
export const TAKE_PARAMS = ["tagning", "a", "b"] as const;
/**
 * Where the browser remembers the choice (localStorage). The keys before, "studio.dealer" (to 2026-11-13: it kept a dealer the
 * visitor had only been given) and "studio.dealer.2" (to 2026-11-18: it kept a paused dealer an old link had named), are left
 * unread: no browser stays on a paused dealer without a click on that dealer.
 */
export const DEALER_MEMORY = "studio.dealer.3";

/**
 * The studio without a dealer: the dolls' own motions (dockan/kropp/doll.ts), with no films, trees, pictures or voice of their
 * own, and nothing ordered for them. It is what every view shows when no dealer is chosen or there is none (Karta opens the
 * schema, and Beställ leaves out the production of a dealer's films). It is the studio's, not data/dealers.json's (the dealers films are
 * ordered for, each with her anchors), and not in the online copy (no doll lab). Which doll is chosen in Dockan, not here.
 */
export const STANDARD_DOLL = "standarddocka";
export const STANDARD_DOLL_NAME = "Standarddockan";
/** Whether a dealer's word is the standard doll's entry rather than a dealer. */
export const isStandardDoll = (id: string | null | undefined): boolean => id === STANDARD_DOLL;

const ID = /^[a-z0-9]+$/;
/** A dealer's id as the bank writes it (a–z, 0–9), or null. */
export const dealerId = (value: unknown): string | null => (typeof value === "string" && ID.test(value) ? value : null);
/** A dealer's name when data/dealers.json does not give one: the id with a capital (the standard doll's entry its own). */
export const nameOf = (id: string): string => (isStandardDoll(id) ? STANDARD_DOLL_NAME : id.charAt(0).toUpperCase() + id.slice(1));

// ── Who there is ────────────────────────────────────────────────────────────
/** The dealers the bank holds takes of, in the order their first take comes. */
export function bankDealers(owners: Readonly<Record<string, string>>): string[] {
  const out: string[] = [];
  for (const id of Object.values(owners)) if (dealerId(id) && !out.includes(id)) out.push(id);
  return out;
}

/**
 * The dealer a visitor meets when nothing chooses (no word in the address, no take named, nothing remembered): the first
 * dealer of data/dealers.json who is not paused, else the bank's first dealer, else none (STANDARD_DOLL, the studio without a
 * dealer). `known` limits it to the dealers there are (null while the bank is read).
 */
export function defaultDealer(register: DealerRegister | null, bank: readonly string[], known: readonly string[] | null = null): string {
  const there = (id: string) => !known || known.includes(id);
  const listed = Object.entries(register ?? {}).find(([id, note]) => !note.paused && there(id))?.[0];
  return listed ?? bank.find((id) => there(id) && !register?.[id]?.paused) ?? STANDARD_DOLL;
}

export type DealerNote = { name: string; paused: string | null };
export type DealerRegister = Record<string, DealerNote>;

/** data/dealers.json as the switch needs it: each dealer's name and, when paused, the words why. Anything else is left out. */
export function readDealerRegister(value: unknown): DealerRegister {
  const list = (value as { dealers?: unknown } | null)?.dealers;
  const out: DealerRegister = {};
  if (!Array.isArray(list)) return out;
  for (const item of list as { id?: unknown; name?: unknown; paused?: unknown }[]) {
    const id = dealerId(item?.id);
    if (!id) continue;
    const name = typeof item.name === "string" && item.name.trim() ? item.name.trim() : nameOf(id);
    out[id] = { name, paused: typeof item.paused === "string" && item.paused.trim() ? item.paused.trim() : null };
  }
  return out;
}

/** Each dealer's graph, built once per answer of the bank (the provider keeps them, so a switch builds nothing). */
export function dealerGraphs(bank: BankData, ids: readonly string[], build: (bank: BankData, dealer: string) => Graph = (b, dealer) => buildGraph(b, { dealer })): Record<string, Graph> {
  return Object.fromEntries(ids.map((id) => [id, build(bank, id)]));
}

/**
 * One entry in the switch: name, pause, how many takes the bank holds and how many of them wait for Jakob's word; `doll`
 * for the standard doll's entry (STANDARD_DOLL), which is no dealer.
 */
export type DealerEntry = { id: string; name: string; paused: string | null; takes: number; waiting: number; doll?: true };

/** The switch's entries: the standard doll's first where it is offered (`doll`), then the dealers in the bank's order, a paused dealer after the others (Jakob 2026-11-18). */
export function dealerEntries(ids: readonly string[], graphs: Readonly<Record<string, Graph>>, register: DealerRegister | null, doll = false): DealerEntry[] {
  const order = [...ids].filter((id) => !isStandardDoll(id)).sort((a, b) => Number(!!register?.[a]?.paused) - Number(!!register?.[b]?.paused));
  const dealers = order.map((id) => {
    const graph = graphs[id];
    const note = register?.[id];
    return { id, name: note?.name ?? nameOf(id), paused: note?.paused ?? null, takes: graph ? Object.keys(graph.takes).length : 0, waiting: graph ? awaitingJakob(graph).length : 0 };
  });
  return doll ? [{ id: STANDARD_DOLL, name: STANDARD_DOLL_NAME, paused: null, takes: 0, waiting: 0, doll: true }, ...dealers] : dealers;
}

// ── Which one ───────────────────────────────────────────────────────────────
/** What the address says about the dealer: its own word (null without one) and the takes it names. */
export type DealerAddress = { dealer: string | null; takes: string[] };

export function readDealerAddress(params: { get(name: string): string | null }): DealerAddress {
  const takes = TAKE_PARAMS.map((key) => params.get(key)?.trim() ?? "").filter(Boolean);
  return { dealer: params.get(DEALER_PARAM)?.trim() || null, takes };
}

export type Chosen = { id: string; from: "address" | "take" | "memory" | "default" };

/**
 * The dealer every view shows: the address's own word, else the dealer of a take the address names, else the remembered
 * choice, else `fallback` (defaultDealer). A word counts only for a dealer there is (known: the bank's and the register's);
 * while the bank is read (known null) any well-formed word is taken as it stands. owners: whose each take is (dealersOf).
 */
export function chooseDealer(input: { address: DealerAddress | null; remembered: string | null; known: readonly string[] | null; owners: Readonly<Record<string, string>>; fallback: string }): Chosen {
  const ok = (id: string | null | undefined): id is string => !!dealerId(id) && (!input.known || input.known.includes(id!));
  const asked = input.address?.dealer;
  if (ok(asked)) return { id: asked, from: "address" };
  const owner = input.address?.takes.map((t) => input.owners[t]).find(ok);
  if (owner) return { id: owner, from: "take" };
  if (ok(input.remembered)) return { id: input.remembered, from: "memory" };
  return { id: input.fallback, from: "default" };
}

/**
 * Whether a choice is remembered without a click: one the address made (its word, or a take it names) for a dealer who is not
 * paused. A paused dealer the address names is shown and not kept, so one old link (/material/?dealer=<paused>) does not
 * make every later address open on that dealer (Jakob 2026-11-18); only a click on the switch keeps one (bank.ts setDealer).
 * Nothing is kept while the pause is unknown (the register not yet read; the online copy has none).
 */
export function keepsChoice(chosen: Chosen, register: DealerRegister | null): boolean {
  if (chosen.from !== "address" && chosen.from !== "take") return false;
  return !!register && !register[chosen.id]?.paused;
}

/**
 * The dealer a view with its own list of dealers shows (Material: data/media-roles.json's): the address's word when it names
 * one of the view's dealers (a link into Material with ?dealer= keeps working, also for a dealer the bank has no take of), else
 * the studio's dealer (useBank().dealer, the rail's switch), else the view's first. An unknown word changes nothing.
 */
export function viewDealer(ids: readonly string[], studio: string, asked: string | null | undefined): string {
  const word = dealerId(asked?.trim());
  if (word && ids.includes(word)) return word;
  return ids.includes(studio) || !ids.length ? studio : ids[0];
}

// ── The address ─────────────────────────────────────────────────────────────
/**
 * A query ("?a=1&b=2", "a=1" or "") with the dealer's word set to `dealer`, or taken out for null: "?…" or "". The other
 * words are kept exactly as written (no new encoding), so that a view that compares its address with what it wrote still can.
 */
export function withDealer(search: string, dealer: string | null): string {
  const pairs = search
    .replace(/^\?/, "")
    .split("&")
    .filter((pair) => pair && pair.split("=")[0] !== DEALER_PARAM);
  if (dealer) pairs.push(`${DEALER_PARAM}=${encodeURIComponent(dealer)}`);
  return pairs.length ? `?${pairs.join("&")}` : "";
}

/** The same query without the dealer's word: for a view that writes its whole address and compares it with what it wrote. */
export const withoutDealer = (search: string): string => withDealer(search, null);

/** An address of the studio ("/karta/", "/granska/?vy=alla") that keeps the dealer: the studio without a dealer carries no word. */
export function dealerHref(href: string, dealer: string): string {
  if (isStandardDoll(dealer)) return href;
  const at = href.indexOf("?");
  const path = at < 0 ? href : href.slice(0, at);
  return `${path}${withDealer(at < 0 ? "" : href.slice(at), dealer)}`;
}

/**
 * The word the address should carry for `dealer`, or null for none: the default (`fallback`, defaultDealer) needs none (every
 * address without one is that dealer's when nothing else is remembered), except where the address names a take of another
 * dealer's (it would then decide).
 */
export function addressWord(dealer: string, address: DealerAddress, owners: Readonly<Record<string, string>>, fallback: string): string | null {
  if (dealer !== fallback) return dealer;
  return address.takes.some((t) => owners[t] && owners[t] !== dealer) ? dealer : null;
}

/** A round's steps for this dealer: a step locked to another dealer's take (a round copied from that dealer's studio) plays this dealer's film. */
export function ownSteps(steps: readonly Step[], dealer: string, owners: Readonly<Record<string, string>>): Step[] {
  return steps.map((s) => (s.take && owners[s.take] && owners[s.take] !== dealer ? { from: s.from, to: s.to } : s));
}

/**
 * The ready round Scen opens on when the chosen card's own round cannot be read: the first one that plays without a gap,
 * else the one that plays the most of its steps (fewer gaps first, then the earlier). Rounds without steps are passed over.
 */
export function openingRound<R extends { steps: Step[] }>(graph: Graph, rounds: readonly R[], owners: Readonly<Record<string, string>>): R | null {
  let best: { round: R; played: number; gaps: number } | null = null;
  for (const round of rounds) {
    if (!round.steps.length) continue;
    const segments = resolveRound(graph, ownSteps(round.steps, graph.dealer, owners), { holeCardDown: true });
    const played = segments.filter((s) => s.take && !s.gap).length;
    const gaps = segments.length - played;
    if (!gaps) return round;
    if (!best || played > best.played || (played === best.played && gaps < best.gaps)) best = { round, played, gaps };
  }
  return best?.round ?? null;
}
