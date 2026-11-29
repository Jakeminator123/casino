// The rules for paid calls (data/order-policy.json): Jakob's ceilings, the agents' standing mandate, and the one price
// table. Pure: nothing here reads a file, asks Runway or writes. tools/runway-api.ts refuses a call with capRefusal and
// floorRefusal before anything is sent, tools/paid-calls.ts shows the same day on Beställ (agents' day: mandateBudgetOf
// over callsOf, the one computation), and avatar-auto-pipeline/ny_dealer.py prices the calls it writes from the same
// table (pris() there is priceOf here, with the input film's length known). Test: tools/order-policy.test.ts.

/**
 * One row of the price table: what a call to `model` costs in Runway's credits, as the call names the model (body.model).
 * A row with `ratio` or `quality` holds only for calls that say the same. One of:
 * - perImage, and perReferenceImage for each picture sent with the call;
 * - perCall, a fixed price;
 * - perSecond of the film made (body.duration); with a film sent along (referenceVideos, videoUri) withInputFilm holds
 *   instead: perSecond of the film made plus perInputSecond of the longer of the film sent and the film made;
 * - perWholeInputSecond of the film that is made over, every whole second of it.
 * The price is rounded up to whole credits; a discount (the price times factor, rounded up again) holds through the UTC
 * day `through`; minimum is the least a call costs. minSeconds: the shortest film the model makes, which a call that names
 * no length is priced at.
 */
export type Price = {
  model: string; ratio?: string; quality?: string;
  perImage?: number; perReferenceImage?: number;
  perCall?: number;
  perSecond?: number; withInputFilm?: { perSecond: number; perInputSecond: number }; minSeconds?: number;
  perWholeInputSecond?: number;
  minimum?: number;
  discount?: { factor: number; through: string };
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
/** data/order-policy.json. enabled false stops every paid call; maxPerOrder is the most one call may cost and minBalance the floor of the pot, for everyone. */
export type Policy = { schemaVersion: 1; enabled: boolean; maxPerOrder: number; minBalance: number; mandate?: OrderMandate; timeZone: string; prices: Price[] };

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const up = (n: number) => Math.ceil(n - 1e-9);
const comma = (n: number) => String(n).replace('.', ',');
/** Credits in Swedish: 6499 → "6 499". */
export const credits = (n: number) => Math.round(n).toLocaleString('sv-SE').replace(/ /g, ' ');

/** What a call costs by the table. atLeast: the call sends a film whose length the call does not say, so this is the least it can cost. */
export type CallPrice = { credits: number; atLeast: boolean; basis: string };
/**
 * The price of a call from the table, by what its body says (model, ratio, quality, duration, the pictures and films it
 * sends), at the moment `at`; null when the table has no row for it. inputSeconds: the length of the film sent with the
 * call, for the one who knows it (ny_dealer.py); without it the film counts as no longer than the film made, and a film
 * made over as the model's minimum, which is the least the call can cost.
 */
export function priceOf(body: unknown, prices: readonly Price[], at: string, inputSeconds?: number): CallPrice | null {
  const b = isRecord(body) ? body : {};
  const row = prices.find((p) => p.model === b.model && (p.ratio === undefined || p.ratio === b.ratio) && (p.quality === undefined || p.quality === b.quality));
  if (!row) return null;
  const known = inputSeconds !== undefined && inputSeconds > 0;
  let list: number, basis: string, atLeast = false;
  if (row.perImage !== undefined) {
    const sent = Array.isArray(b.referenceImages) ? b.referenceImages.length : 0;
    list = up(row.perImage + (row.perReferenceImage ?? 0) * sent);
    basis = `${comma(row.perImage)} per bild${row.perReferenceImage ? ` + ${comma(row.perReferenceImage)} × ${sent} referensbilder` : ''}`;
  } else if (row.perCall !== undefined) {
    list = up(row.perCall); basis = `${comma(row.perCall)} per anrop`;
  } else if (row.perWholeInputSecond !== undefined) {
    const whole = known ? Math.floor(inputSeconds) : 0;
    list = up(row.perWholeInputSecond * whole); atLeast = !known;
    basis = `${comma(row.perWholeInputSecond)} per hel sekund av filmen som görs om${known ? ` × ${whole}` : ''}`;
  } else if (row.perSecond !== undefined) {
    const film = (Array.isArray(b.referenceVideos) && b.referenceVideos.length > 0) || typeof b.videoUri === 'string';
    const said = typeof b.duration === 'number' && b.duration > 0 ? b.duration : undefined;
    const out = said ?? (film && known ? inputSeconds : row.minSeconds);
    if (out === undefined) return null;
    if (film && row.withInputFilm) {
      const along = known ? Math.max(inputSeconds, out) : out;
      list = up(row.withInputFilm.perSecond * out + row.withInputFilm.perInputSecond * along); atLeast = !known;
      basis = `${comma(row.withInputFilm.perSecond)} per s × ${comma(out)} s + ${comma(row.withInputFilm.perInputSecond)} per s av det längre av infilm och utfilm × ${comma(along)} s`;
    } else {
      list = up(row.perSecond * out); atLeast = said === undefined && !(film && known);
      basis = `${comma(row.perSecond)} per s × ${comma(out)} s`;
    }
  } else return null;
  // The discount holds through its last UTC day; a moment that is no moment gets none.
  const moment = new Date(at), day = Number.isNaN(moment.getTime()) ? null : moment.toISOString().slice(0, 10);
  const discounted = !!row.discount && day !== null && day <= row.discount.through;
  const price = Math.max(row.minimum ?? 0, discounted ? up(list * row.discount!.factor) : list);
  return { credits: price, atLeast, basis: `${basis}${discounted ? `, × ${comma(row.discount!.factor)} till och med ${row.discount!.through}` : ''}${row.minimum !== undefined ? `, minst ${row.minimum}` : ''}` };
}

/** The calendar day of a moment in the policy's time zone: "2026-11-12". */
export function dayOf(iso: string, timeZone = 'Europe/Stockholm'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** A paid call in the API key's ledger (tools/runway-api.ts), as the agents' day counts it. */
export type DirectCall = { requestedAt: string; expectCredits: number; cost?: number; error?: string; jakob?: string };
const isCall = (row: unknown): row is DirectCall => isRecord(row) && typeof row.requestedAt === 'string' && amount(row.expectCredits) && (row.cost === undefined || amount(row.cost));
/**
 * The calls of the ledger as it was read (tools/order-mandate.ts readLedger): none when there is no ledger yet (null);
 * null when it is no ledger or one of its rows is no call, and then the agents are left nothing (mandateBudgetOf).
 */
export function callsOf(book: unknown): DirectCall[] | null {
  if (book === null) return [];
  const rows = isRecord(book) ? book.orders : null;
  return Array.isArray(rows) && rows.every(isCall) ? rows : null;
}
/**
 * What agents placed on a day: every call in the ledger that did not answer with an error, at what Runway drew for it
 * once it is collected and until then at the price it was placed at. A call on Jakob's own yes is his, not the agents'.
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
  if (budget.status === 'missing') return 'Agenterna har ingen fullmakt (data/order-policy.json, mandate): bara Jakob säger ja till ett anrop.';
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
 * Why one more call may not be placed, or null: the switch, the call's own price against the table (a call that says less
 * than the table is refused, and so is one the table has no price for), and the cap per call, for everyone. own: the agent
 * decides the call itself (no yes of Jakob's with it); then the standing mandate holds too, counted over the ledger's calls
 * of the day (calls, from callsOf: null when the ledger cannot be read).
 */
export function capRefusal(policy: Partial<Policy>, calls: readonly DirectCall[] | null, call: { expectCredits: number; body: unknown }, own: boolean, at = new Date()): string | null {
  if (policy.enabled !== true) return 'De betalda anropen är avstängda (data/order-policy.json, enabled).';
  const said = call.expectCredits;
  if (!(Number.isFinite(said) && said > 0)) return 'Anropet saknar sitt pris (expectCredits).';
  const price = priceOf(call.body, Array.isArray(policy.prices) ? policy.prices : [], at.toISOString());
  const b = isRecord(call.body) ? call.body : {};
  if (!price) return `Pristabellen (data/order-policy.json, prices) har inget pris för ${[b.model, b.ratio, b.quality].filter((x) => typeof x === 'string').join(', ') || 'ett anrop utan modell'}: skriv in priset med sin källa där innan anropet läggs.`;
  if (said < price.credits) return `Anropet säger ${credits(said)} krediter, men pristabellen säger ${price.atLeast ? 'minst ' : ''}${credits(price.credits)} (${price.basis}): rätta expectCredits.`;
  if (typeof policy.maxPerOrder !== 'number') return 'Taket per anrop saknas (data/order-policy.json, maxPerOrder).';
  if (said > policy.maxPerOrder) return `Taket per anrop (data/order-policy.json, maxPerOrder): ${credits(said)} > ${credits(policy.maxPerOrder)}.`;
  if (!own) return null;
  const refusal = mandateRefusal(mandateBudgetOf(policy.mandate, calls, at.toISOString(), policy.timeZone), said);
  return refusal && `${refusal} Med hans ja: place <call.json> --jakob "<hans ord och datum>".`;
}

/** Why the pot may not pay for the call: its balance now, minus the call, would go under the floor (minBalance). Or null. */
export function floorRefusal(policy: Partial<Policy>, balance: number, cost: number): string | null {
  const floor = policy.minBalance;
  return typeof floor === 'number' && balance - cost < floor ? `Saldot ${balance} minus ${cost} går under golvet ${floor} (data/order-policy.json minBalance).` : null;
}
