// The rules for paid calls (filmen/fullmakt.json): Jakob's ceilings, the agents' standing mandate, and the one price
// table. Pure: nothing here reads a file, asks Runway or writes. filmen/runway-api.ts refuses a call with capRefusal and
// floorRefusal before anything is sent, filmen/betalda-anrop.ts shows the same day on Beställ (the rules read by
// rulesProblem and the agents' day by mandateBudgetOf over callsOf: one reading and one computation for both), and
// personen/ny_dealer.py prices the calls it writes from the same table (anropets_pris there is priceOf here).
// The worst case counts: the table holds Runway's list prices, and a film made over is counted by every started
// second, so a call may say more than Runway draws in the end, never less. Test: filmen/tester/fullmakt.test.ts.

/**
 * One row of the price table: what a call to `model` costs at most in Runway's credits, as the call names the model
 * (body.model). A row with `ratio` or `quality` holds only for calls that say the same. One of:
 * - perImage, and perReferenceImage for each picture sent with the call;
 * - perCall, a fixed price;
 * - perSecond of the film made (body.duration); with films sent along (filmsOf) withInputFilm holds instead: perSecond
 *   of the film made plus perInputSecond of the longer of the films sent, together, and the film made;
 * - perStartedInputSecond of the film that is made over, every started second of it.
 * The price is rounded up to whole credits; minimum is the least a call costs. That is the price of one output: a call
 * that asks for several (body.outputCount) costs that many times it.
 */
export type Price = {
  model: string; ratio?: string; quality?: string;
  perImage?: number; perReferenceImage?: number;
  perCall?: number;
  perSecond?: number; withInputFilm?: { perSecond: number; perInputSecond: number };
  perStartedInputSecond?: number;
  minimum?: number;
  source: string;
};
/**
 * The standing mandate (Jakob 2026-11-25: "Alla agenter har en rimlig fullmakt för budget och beställningar som inte ska
 * vara hårt satt mer än att 'stora' beställningar ska valideras med mig"). An agent places on its own a call of at most
 * askAbove credits; a larger one only on Jakob's yes. perDayCredits bounds what agents place in one day of the policy's
 * time zone (agentSpentOn); a call on his own yes is never held by it.
 */
export type OrderMandate = { id: string; askAbove: number; perDayCredits: number };
/** The agents' day against the mandate: what they placed today and what is left of perDayCredits. */
export type MandateBudget = { status: 'active' | 'missing' | 'unreadable'; mandate: OrderMandate | null; at: string; spentToday: number; available: number };
/** filmen/fullmakt.json. enabled false stops every paid call; maxPerOrder is the most one call may cost and minBalance the floor of the pot, for everyone. */
export type Policy = { schemaVersion: 1; enabled: boolean; maxPerOrder: number; minBalance: number; mandate?: OrderMandate; timeZone: string; prices: Price[] };

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const length = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const up = (n: number) => Math.ceil(n - 1e-9);
const comma = (n: number) => String(n).replace('.', ',');
/** Credits in Swedish: 6499 → "6 499". */
export const credits = (n: number) => Math.round(n).toLocaleString('sv-SE').replace(/ /g, ' ');

const validZone = (zone: string) => { try { new Intl.DateTimeFormat('sv-SE', { timeZone: zone }); return true; } catch { return false; } };
/**
 * Why the rules cannot be held as they stand, or null. The one reading of the ceilings, for the client that refuses and
 * the page that shows: with a problem nothing is placed, and Beställ shows no room. A missing file, a switch that is no
 * yes or no, a cap or a floor that is no number, a time zone that is none, or no price table is each a problem; a
 * missing mandate is not (then only Jakob says yes: mandateBudgetOf).
 */
export function rulesProblem(policy: unknown): string | null {
  const said = (what: string) => `Reglerna för betalda anrop (filmen/fullmakt.json) går inte att läsa: ${what}. Inget anrop läggs.`;
  if (!isRecord(policy)) return said('filen saknas eller är ingen JSON');
  if (typeof policy.enabled !== 'boolean') return said('enabled ska vara true eller false');
  if (!amount(policy.maxPerOrder)) return said('maxPerOrder (taket per anrop) ska vara ett tal');
  if (!(typeof policy.minBalance === 'number' && Number.isFinite(policy.minBalance))) return said('minBalance (saldots golv) ska vara ett tal');
  if (typeof policy.timeZone !== 'string' || !validZone(policy.timeZone)) return said('timeZone ska vara en tidszon, som Europe/Stockholm');
  if (!Array.isArray(policy.prices)) return said('prices (pristabellen) ska vara en lista');
  return null;
}

/**
 * The addresses of Runway's API a call may go to: the ones where the model the body names (body.model) is what is made
 * and paid for, so that the price table's row for that model is the call's price. At any other address (a saved model
 * router, a workflow, a recipe) something else decides what is run, and the table has no price for it. A new address
 * is written here with the first price row for a model of it.
 */
export const PRICED_ENDPOINTS: readonly string[] = ['/v1/text_to_image', '/v1/image_to_video', '/v1/text_to_video', '/v1/video_to_video', '/v1/character_performance'];
/** Why a call may not go to `endpoint`, or null. */
export function endpointProblem(endpoint: unknown): string | null {
  return typeof endpoint === 'string' && PRICED_ENDPOINTS.includes(endpoint) ? null
    : `endpoint ska vara en av Runways adresser som pristabellen gäller för (${PRICED_ENDPOINTS.join(', ')}), inte ${String(JSON.stringify(endpoint)).slice(0, 80)}: bara där är det modellen i anropet som görs och betalas.`;
}

const FILM_KEYS = new Set(['videoUri', 'promptVideo', 'referenceVideos']), FILM_FILE = /^(?:\$file:|https?:\/\/|runway:\/\/).*\.(?:mp4|mov|webm|mkv|m4v|avi)(?:[?#]|$)/i;
/**
 * The films a call sends along, as its body names them: what stands under videoUri, promptVideo and referenceVideos, and
 * any other file or address in the body that names a film (.mp4, .mov, …). files: the ones that are files on this
 * computer ("$file:<path>", the path); others: how many are not (an address). This is the reading of a body alone, for
 * the one that writes a call; the client (filmen/runway-api.ts sentOf) goes by what the files ARE, measures every film
 * whatever it is called, and sends no address at all.
 */
export function filmsOf(body: unknown): { files: string[]; others: number } {
  const files: string[] = [];
  let others = 0;
  const film = (v: unknown) => { const uri = typeof v === 'string' ? v : isRecord(v) && typeof v.uri === 'string' ? v.uri : null; if (uri === null) return; if (uri.startsWith('$file:')) files.push(uri.slice(6)); else others++; };
  const walk = (node: unknown, key: string | null): void => {
    if (key !== null && FILM_KEYS.has(key)) { for (const v of Array.isArray(node) ? node : [node]) film(v); return; }
    if (typeof node === 'string') { if (FILM_FILE.test(node)) film(node); return; }
    if (Array.isArray(node)) node.forEach((n) => walk(n, null));
    else if (isRecord(node)) for (const [k, v] of Object.entries(node)) walk(v, k);
  };
  walk(body, null);
  return { files, others };
}

/** What a call costs at most by the table, or what is lacking to say it: no row for it, the length of the film made, the length of the films sent, a count of outputs that is a count, or (film) a row that prices the film the call sends. */
export type CallPrice = { credits: number; basis: string } | { lacks: 'row' | 'duration' | 'inputSeconds' | 'outputCount' | 'film' };
/**
 * The price of a call from the table, by what its body says (model, ratio, quality, duration, the pictures and films it
 * sends, and how many outputs it asks for). inputSeconds: the length of the films sent with the call, together (the
 * client measures every file that is a film; ny_dealer.py knows its own). A length that is given means a film is sent,
 * whatever the body calls it. A price that hangs on a length nobody has said is no price: there is no "at least" that a
 * call can be placed on.
 */
export function priceOf(body: unknown, prices: readonly Price[], inputSeconds?: number): CallPrice {
  const b = isRecord(body) ? body : {};
  const row = prices.find((p) => p.model === b.model && (p.ratio === undefined || p.ratio === b.ratio) && (p.quality === undefined || p.quality === b.quality));
  if (!row) return { lacks: 'row' };
  const sent = filmsOf(b), known = length(inputSeconds), film = known || sent.files.length + sent.others > 0;
  // Every output is a run of its own: the price below is for one, and the call costs that many times it.
  const outputs = b.outputCount === undefined ? 1 : b.outputCount;
  if (!(typeof outputs === 'number' && Number.isSafeInteger(outputs) && outputs >= 1)) return { lacks: 'outputCount' };
  // A row for a picture or with a fixed price says nothing of a film sent along: it is no price for a call that sends one.
  if (film && (row.perImage !== undefined || row.perCall !== undefined)) return { lacks: 'film' };
  let price: number, basis: string;
  if (row.perImage !== undefined) {
    const pictures = Array.isArray(b.referenceImages) ? b.referenceImages.length : 0;
    price = up(row.perImage + (row.perReferenceImage ?? 0) * pictures);
    basis = `${comma(row.perImage)} per bild${row.perReferenceImage ? ` + ${comma(row.perReferenceImage)} × ${pictures} referensbilder` : ''}`;
  } else if (row.perCall !== undefined) {
    price = up(row.perCall); basis = `${comma(row.perCall)} per anrop`;
  } else if (row.perStartedInputSecond !== undefined) {
    if (!known) return { lacks: 'inputSeconds' };
    const started = up(inputSeconds);
    price = up(row.perStartedInputSecond * started);
    basis = `${comma(row.perStartedInputSecond)} per påbörjad sekund av filmen som görs om × ${started} (${comma(inputSeconds)} s)`;
  } else if (row.perSecond !== undefined) {
    // The films' length is needed where the row prices them, and where the call names no length of its own: a film made
    // over another is as long as the film it is made from.
    if (film && !known && (row.withInputFilm !== undefined || !length(b.duration))) return { lacks: 'inputSeconds' };
    const out = length(b.duration) ? b.duration : film ? inputSeconds! : undefined;
    if (out === undefined) return { lacks: 'duration' };
    if (film && row.withInputFilm) {
      const along = Math.max(inputSeconds!, out);
      price = up(row.withInputFilm.perSecond * out + row.withInputFilm.perInputSecond * along);
      basis = `${comma(row.withInputFilm.perSecond)} per s × ${comma(out)} s + ${comma(row.withInputFilm.perInputSecond)} per s av det längre av infilm och utfilm × ${comma(along)} s`;
    } else {
      price = up(row.perSecond * out); basis = `${comma(row.perSecond)} per s × ${comma(out)} s`;
    }
  } else return { lacks: 'row' };
  return { credits: Math.max(row.minimum ?? 0, price) * outputs, basis: `${basis}${row.minimum !== undefined ? `, minst ${row.minimum}` : ''}${outputs > 1 ? `, gånger ${outputs} (outputCount)` : ''}` };
}

/** The calendar day of a moment in the policy's time zone: "2026-11-12". */
export function dayOf(iso: string, timeZone = 'Europe/Stockholm'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** A paid call in the API key's ledger (filmen/runway-api.ts), as the agents' day counts it. */
export type DirectCall = { requestedAt: string; expectCredits: number; cost?: number; error?: string; jakob?: string };
const isCall = (row: unknown): row is DirectCall => isRecord(row) && typeof row.requestedAt === 'string' && amount(row.expectCredits) && (row.cost === undefined || amount(row.cost));
/**
 * The calls of the ledger as it was read (filmen/liggare.ts readLedger): none when there is no ledger yet (null);
 * null when it is no ledger or one of its rows is no call, and then the agents are left nothing (mandateBudgetOf).
 */
export function callsOf(book: unknown): DirectCall[] | null {
  if (book === null) return [];
  const rows = isRecord(book) ? book.orders : null;
  return Array.isArray(rows) && rows.every(isCall) ? rows : null;
}
/**
 * What agents placed on a day: every call in the ledger that Runway did not refuse (error: its own no, a 4xx, written
 * by the client and never by a call file), at what Runway drew for it once it is collected and until then at the price
 * it was placed at. A call with no answer, or with an answer that does not say whether it went, counts. A call on
 * Jakob's own yes (jakob: his words from `place --jakob`, never from a call file) is his, not the agents'; every other
 * row counts, also a take of an order from the time there were orders (a row with `order`).
 */
export function agentSpentOn(calls: readonly DirectCall[], day: string, timeZone = 'Europe/Stockholm'): number {
  return calls.filter((c) => !c.error && !c.jakob && dayOf(c.requestedAt, timeZone) === day).reduce((sum, c) => sum + (c.cost ?? c.expectCredits), 0);
}

const MANDATE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const wholeCredits = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
/** The agents' day at `at`, from the ledger alone; calls null (the ledger cannot be read, callsOf) leaves the agents nothing. */
export function mandateBudgetOf(value: unknown, calls: readonly DirectCall[] | null, at: string, timeZone = 'Europe/Stockholm'): MandateBudget {
  const m = isRecord(value) ? (value as Partial<OrderMandate>) : null;
  const mandate = m && typeof m.id === 'string' && MANDATE_ID.test(m.id) && wholeCredits(m.askAbove) && wholeCredits(m.perDayCredits) ? { id: m.id, askAbove: m.askAbove, perDayCredits: m.perDayCredits } : null;
  if (!mandate || !calls) return { status: value == null ? 'missing' : 'unreadable', mandate, at, spentToday: 0, available: 0 };
  const spentToday = agentSpentOn(calls, dayOf(at, timeZone), timeZone);
  return { status: 'active', mandate, at, spentToday, available: Math.max(0, mandate.perDayCredits - spentToday) };
}

/** The mandate in one line. */
export function mandateWords(budget: MandateBudget): string {
  if (budget.status === 'missing') return 'Agenterna har ingen fullmakt (filmen/fullmakt.json, mandate): bara Jakob säger ja till ett anrop.';
  if (budget.status === 'unreadable') return 'Fullmakten eller liggaren över dagens anrop kunde inte läsas: agenterna lägger inget själva, bara på Jakobs ja.';
  const { askAbove, perDayCredits } = budget.mandate!;
  return `Agenterna lägger själva anrop upp till ${credits(askAbove)} krediter; större frågar Jakob. Kvar i dag: ${credits(budget.available)} av ${credits(perDayCredits)}.`;
}

/** Why an agent may not spend `cost` on its own now, or null. A call on Jakob's own yes never asks this. */
export function mandateRefusal(budget: MandateBudget, cost: number): string | null {
  if (budget.status !== 'active') return mandateWords(budget);
  const { askAbove, perDayCredits } = budget.mandate!;
  if (!(Number.isFinite(cost) && cost > 0)) return 'Kostnaden är okänd: en agent lägger inte anropet själv.';
  if (cost > askAbove) return `Anropet kostar ${credits(cost)} krediter, mer än de ${credits(askAbove)} som agenterna får lägga själva: Jakob avgör.`;
  if (cost > budget.available) return `${credits(cost)} krediter ryms inte i agenternas ${credits(perDayCredits)} i dag (${credits(budget.spentToday)} redan använda): Jakob avgör.`;
  return null;
}

/**
 * Why one more call may not be placed, or null: rules that cannot be read (rulesProblem), the switch, the call's own
 * price against the table (a call that says less than the table is refused, and so is one the table has no price for or
 * whose price hangs on a length nobody has said or a count of outputs that is none), and the cap per call, for everyone.
 * inputSeconds: the length of the films the call sends, together, as the client measured them. own: the agent decides the call itself (no yes of Jakob's with
 * it); then the standing mandate holds too, counted over the ledger's calls of the day (calls, from callsOf: null when
 * the ledger cannot be read).
 */
export function capRefusal(policy: unknown, calls: readonly DirectCall[] | null, call: { expectCredits: number; body: unknown }, own: boolean, at = new Date(), inputSeconds?: number): string | null {
  const problem = rulesProblem(policy);
  if (problem) return problem;
  const rules = policy as Policy;
  if (!rules.enabled) return 'De betalda anropen är avstängda (filmen/fullmakt.json, enabled).';
  const said = call.expectCredits;
  if (!(Number.isFinite(said) && said > 0)) return 'Anropet saknar sitt pris (expectCredits).';
  const price = priceOf(call.body, rules.prices, inputSeconds);
  if ('lacks' in price) {
    const b = isRecord(call.body) ? call.body : {};
    if (price.lacks === 'row') return `Pristabellen (filmen/fullmakt.json, prices) har inget pris för ${[b.model, b.ratio, b.quality].filter((x) => typeof x === 'string').join(', ') || 'ett anrop utan modell'}: skriv in priset med sin källa där innan anropet läggs.`;
    if (price.lacks === 'duration') return 'Anropet säger inte hur lång filmen blir (duration), så det går inte att prissätta: inget läggs på ett lägsta pris.';
    if (price.lacks === 'film') return `Anropet skickar en film, men pristabellens rad för ${String(b.model)} prissätter ingen film som skickas med: skriv in priset med sin källa (filmen/fullmakt.json, prices) innan anropet läggs.`;
    if (price.lacks === 'outputCount') return 'outputCount i anropet ska vara ett helt antal, minst 1: priset är per bild eller film gånger antalet, så utan ett antal går anropet inte att prissätta.';
    return 'Anropet skickar en film vars längd inte är känd, så det går inte att prissätta: inget läggs på ett lägsta pris.';
  }
  if (said < price.credits) return `Anropet säger ${credits(said)} krediter, men pristabellen säger ${credits(price.credits)} (${price.basis}): rätta expectCredits.`;
  if (said > rules.maxPerOrder) return `Taket per anrop (filmen/fullmakt.json, maxPerOrder): ${credits(said)} > ${credits(rules.maxPerOrder)}.`;
  if (!own) return null;
  const refusal = mandateRefusal(mandateBudgetOf(rules.mandate, calls, at.toISOString(), rules.timeZone), said);
  return refusal && `${refusal} Med hans ja: place <call.json> --jakob "<hans ord och datum>".`;
}

/**
 * Why the pot may not pay for the call: the rules cannot be read, or its balance as it was asked, minus the call, would
 * go under the floor (minBalance). underWay: what other calls may still draw that the balance does not show yet (calls
 * placed at the same time, filmen/runway-api.ts send). Or null.
 */
export function floorRefusal(policy: unknown, balance: number, cost: number, underWay = 0): string | null {
  const problem = rulesProblem(policy);
  if (problem) return problem;
  const floor = (policy as Policy).minBalance;
  return balance - underWay - cost < floor ? `Saldot ${balance}${underWay > 0 ? ` minus ${underWay} för anrop som är på väg och` : ''} minus ${cost} går under golvet ${floor} (filmen/fullmakt.json minBalance).` : null;
}
