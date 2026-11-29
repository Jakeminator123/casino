// Skyddar: hans pengar – fullmakten och taken för betalda anrop: en agent lägger själv högst askAbove och inom agenternas dygn, ett större bara på hans ja, avstängt är avstängt, ett anrop som säger mindre än pristabellen eller saknar pris där vägras, och en liggare som inte går att läsa lämnar agenterna ingenting.
// Offline tests for the rules of paid calls (filmen/fullmakt.ts) against filmen/fullmakt.json. No media, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { agentSpentOn, callsOf, capRefusal, dayOf, floorRefusal, mandateBudgetOf, mandateRefusal, priceOf, type Policy, type Price } from '../fullmakt.ts';

const policy = async () => JSON.parse(await readFile(new URL('../fullmakt.json', import.meta.url), 'utf8')) as Policy;
/** While the discount on Kling 4 holds (through 2026-11-30 UTC), and after it. */
const NOW = '2026-11-29T12:00:00Z', LATER = '2026-12-01T00:00:00Z';
const image = (refs: number) => ({ model: 'gpt_image_2_6_sunburst', ratio: '2560:1440', quality: 'high', promptText: 'T', referenceImages: Array.from({ length: refs }, (_, i) => ({ uri: `$file:${i}.png` })) });
const kling = (more: Record<string, unknown> = {}) => ({ model: 'kling_4', ratio: 'auto_1080p', duration: 3, promptImage: [], ...more });

test('the price of a call from the price table, as Runway drew it; no price, no call', async () => {
  const { prices } = await policy();
  const credits = (body: unknown, at = NOW, inputSeconds?: number) => priceOf(body, prices, at, inputSeconds)?.credits ?? null;
  // The anchor pictures: 6 and 1 for each picture sent along (the ledger: 10 with four, 8 with two).
  assert.deepEqual([credits(image(4)), credits(image(2)), credits(image(0))], [10, 8, 6]);
  // Kling 4, 3 s in 1080p without a film sent along: 57 through 2026-11-30 UTC, 71 after.
  assert.deepEqual([credits(kling()), credits(kling(), '2026-11-30T23:59:59Z'), credits(kling(), LATER)], [57, 57, 71]);
  // With a reference film as long as the clip: 68, and 85 after. A longer film sent along costs by its own length, for the
  // one who knows it; without the length the price is the least the call can cost.
  const withFilm = kling({ referenceVideos: [{ uri: '$file:ref.mp4' }] });
  assert.deepEqual([credits(withFilm), credits(withFilm, LATER), credits(withFilm, NOW, 3), credits(withFilm, NOW, 3.2)], [68, 85, 68, 71]);
  assert.deepEqual([priceOf(withFilm, prices, NOW)?.atLeast, priceOf(withFilm, prices, NOW, 3.2)?.atLeast, priceOf(kling(), prices, NOW)?.atLeast], [true, false, false]);
  // A film made over another (no length in the call): priced at the shortest film the model makes, as the least it costs.
  assert.deepEqual([credits({ model: 'kling_4', ratio: 'auto_1080p', videoUri: '$file:in.mp4' }), credits({ model: 'kling_4', ratio: 'auto_1080p', videoUri: '$file:in.mp4' }, NOW, 4)], [68, 91]);
  // Aleph 2: 28 for every whole second of the film made over, at least 56.
  const aleph = { model: 'aleph2', videoUri: '$file:in.mp4' };
  assert.deepEqual([credits(aleph), credits(aleph, NOW, 1.9), credits(aleph, NOW, 3.6), credits(aleph, NOW, 15.8)], [56, 56, 84, 420]);
  assert.equal(priceOf(aleph, prices, NOW)?.atLeast, true);
  assert.equal(credits({ model: 'wan3', ratio: 'auto_1080p', duration: 4 }), 80);
  // No row for the model, the ratio or the quality: no price.
  for (const body of [{ model: 'en-modell-utan-pris' }, { ...image(2), ratio: '1024:1024' }, { ...image(2), quality: 'low' }, { model: 'wan3', ratio: '832:480', duration: 4 }, {}, null])
    assert.equal(credits(body), null, JSON.stringify(body));
  // The arithmetic on fixed rows: rounded up to whole credits, the discount on the rounded price, the minimum last.
  const rows: Price[] = [{ model: 'm', perSecond: 9.4, minimum: 29, source: 's' }, { model: 'd', perSecond: 10.1, discount: { factor: 0.5, through: '2026-11-30' }, source: 's' }, { model: 'f', perCall: 30, source: 's' }];
  assert.deepEqual([priceOf({ model: 'm', duration: 6 }, rows, NOW)?.credits, priceOf({ model: 'm', duration: 2 }, rows, NOW)?.credits], [57, 29], '9,4 × 6 = 56,4; 9,4 × 2 = 18,8 under the minimum');
  assert.deepEqual([priceOf({ model: 'd', duration: 3 }, rows, NOW)?.credits, priceOf({ model: 'd', duration: 3 }, rows, LATER)?.credits], [16, 31], '10,1 × 3 = 30,3 → 31; half of 31 → 16');
  assert.equal(priceOf({ model: 'f' }, rows, NOW)?.credits, 30);
  assert.equal(priceOf({ model: 'm' }, rows, NOW), null, 'a film with no length, by a row with no shortest film');
});

test('the policy: the switch, the price against the table, the cap per call and the floor on the balance', async () => {
  // The limits are Jakob's and move; the arithmetic is tested on fixed ones, with the file's own price table.
  const p = { ...(await policy()), enabled: true, maxPerOrder: 400, minBalance: 2000 };
  const at = new Date(NOW), call = (expectCredits: number, body: unknown = kling()) => ({ expectCredits, body });
  const his = (c: { expectCredits: number; body: unknown }, rules: Partial<Policy> = p) => capRefusal(rules, [], c, false, at);
  assert.equal(his(call(57)), null);
  // Switched off, or with no word that it is on: nothing is placed, his yes or not.
  for (const off of [{ ...p, enabled: false }, { ...p, enabled: undefined }, {}]) assert.match(his(call(57), off as Partial<Policy>)!, /avstängda/);
  // A call that says less than the table is refused, and so is one the table has no price for; more than the table is its own business.
  assert.match(his(call(56))!, /Anropet säger 56 krediter, men pristabellen säger 57/);
  assert.match(his(call(60, kling({ referenceVideos: [{ uri: '$file:ref.mp4' }] })))!, /pristabellen säger minst 68/);
  assert.equal(his(call(60)), null);
  assert.match(his(call(30, { model: 'trellis_2', imageUri: '$file:a.png' }))!, /har inget pris för trellis_2/);
  assert.match(his(call(0))!, /saknar sitt pris/);
  assert.match(his({ expectCredits: Number.NaN, body: kling() })!, /saknar sitt pris/);
  // After the discount the same call file says too little, and is written again.
  assert.match(capRefusal(p, [], call(57), false, new Date(LATER))!, /pristabellen säger 71/);
  // The cap per call holds for everyone, and a policy without one places nothing.
  assert.match(his(call(401, kling({ duration: 20 })))!, /Taket per anrop.*401 > 400/);
  assert.match(his(call(57), { ...p, maxPerOrder: undefined })!, /Taket per anrop saknas/);
  // The floor: the pot as it stands, minus the call.
  assert.equal(floorRefusal(p, 2057, 57), null);
  assert.match(floorRefusal(p, 2056, 57)!, /golvet 2000/);
  // 23:30 UTC on the 12th is the 13th in Stockholm.
  assert.equal(dayOf('2026-11-12T23:30:00Z'), '2026-11-13');
});

// Jakob 2026-11-25: the agents place on their own up to askAbove per call, a larger one is his, and perDayCredits is a
// safety net over what agents place in a day. A call on his own yes is neither counted nor held.
test('the standing mandate: the agent alone up to askAbove, larger only Jakob, and a day of the agents', async () => {
  const mandate = { id: 'test-staende', askAbove: 500, perDayCredits: 1000 };
  const calls = [
    { requestedAt: '2026-11-25T08:00:00Z', expectCredits: 300 },
    { requestedAt: '2026-11-24T22:30:00Z', expectCredits: 100 }, // 23.30 Swedish time: yesterday
    { requestedAt: '2026-11-25T11:00:00Z', expectCredits: 91 },
    { requestedAt: '2026-11-25T11:05:00Z', expectCredits: 91, cost: 80 }, // collected: what Runway drew
    { requestedAt: '2026-11-25T11:10:00Z', expectCredits: 91, error: '400 bad request' }, // fell at the call: nothing
    { requestedAt: '2026-11-25T11:20:00Z', expectCredits: 900, jakob: 'Jakob 2026-11-25: kör' }, // his yes: not counted
  ];
  assert.equal(agentSpentOn(calls, '2026-11-25'), 300 + 91 + 80);
  const at = '2026-11-25T12:00:00Z', budget = mandateBudgetOf(mandate, calls, at);
  assert.deepEqual([budget.status, budget.spentToday, budget.available], ['active', 471, 529]);
  assert.equal(mandateRefusal(budget, 500), null);
  assert.match(mandateRefusal(budget, 501)!, /Jakob avgör/);
  const later = mandateBudgetOf(mandate, [...calls, { requestedAt: '2026-11-25T11:30:00Z', expectCredits: 400 }], at);
  assert.match(mandateRefusal(later, 200)!, /ryms inte i agenternas/, '200 more does not fit in the agents\' 1 000 today (871 used)');
  assert.match(mandateRefusal(budget, Number.NaN)!, /okänd/);
  // The next day starts empty.
  assert.equal(mandateBudgetOf(mandate, calls, '2026-11-25T23:30:00Z').available, 1000);
  // No mandate, or one that cannot be read, leaves the agents nothing.
  assert.equal(mandateBudgetOf(undefined, calls, at).status, 'missing');
  assert.equal(mandateBudgetOf({ id: 'x', startsAt: '2026-11-24T04:50:00Z' }, calls, at).status, 'unreadable');
  assert.match(mandateRefusal(mandateBudgetOf(undefined, calls, at), 10)!, /bara Jakob säger ja/);
  // A ledger that cannot be read leaves the agents nothing: no ledger at all is no calls, but a file that is no ledger, or
  // one with a row that is no call (no price, no moment), counts nothing and refuses.
  assert.deepEqual([callsOf(null), callsOf({ orders: [] }), callsOf({ about: 'x', orders: calls })], [[], [], calls]);
  for (const book of [{}, { orders: 'x' }, [], 'text', { orders: [...calls, null] }, { orders: [{ requestedAt: '2026-11-25T08:00:00Z' }] }, { orders: [{ expectCredits: 10 }] }, { orders: [{ requestedAt: '2026-11-25T08:00:00Z', expectCredits: 10, cost: 'x' }] }])
    assert.equal(callsOf(book), null, JSON.stringify(book));
  const unread = mandateBudgetOf(mandate, callsOf({ orders: [...calls, null] }), at);
  assert.deepEqual([unread.status, unread.available], ['unreadable', 0]);
  assert.match(mandateRefusal(unread, 10)!, /kunde inte läsas/);
  // The whole check for a call: on the agent's own word the mandate holds, on Jakob's yes only the switch, the price and the cap per call.
  const p = { ...(await policy()), enabled: true, maxPerOrder: 2000, mandate };
  const big = { expectCredits: 564, body: { model: 'kling_4', ratio: 'auto_1080p', duration: 30, promptImage: [] } }, small = { expectCredits: 57, body: { model: 'kling_4', ratio: 'auto_1080p', duration: 3, promptImage: [] } };
  const day = new Date(at);
  assert.equal(capRefusal(p, calls, small, true, day), null);
  assert.match(capRefusal(p, calls, big, true, day)!, /mer än de 500 som agenterna får lägga själva: Jakob avgör\. Med hans ja: place <call\.json> --jakob/);
  assert.equal(capRefusal(p, calls, big, false, day), null, 'his yes is his');
  assert.match(capRefusal(p, [...calls, { requestedAt: '2026-11-25T11:30:00Z', expectCredits: 500 }], small, true, day)!, /ryms inte i agenternas/);
  assert.match(capRefusal(p, null, small, true, day)!, /kunde inte läsas/, 'an unreadable ledger: nothing on the agent\'s own word');
  assert.match(capRefusal({ ...p, mandate: undefined }, calls, small, true, day)!, /ingen fullmakt/);
});

test('the policy file holds a standing mandate the agents can read, and a price for every call ny_dealer.py writes', async () => {
  const p = await policy();
  const budget = mandateBudgetOf(p.mandate, [], new Date().toISOString(), p.timeZone);
  assert.equal(budget.status, 'active', 'filmen/fullmakt.json: mandate {id, askAbove, perDayCredits}');
  assert.ok(budget.mandate!.askAbove <= budget.mandate!.perDayCredits);
  assert.equal(p.enabled, true, 'filmen/fullmakt.json: enabled');
  assert.ok(Number.isFinite(p.maxPerOrder) && Number.isFinite(p.minBalance), 'filmen/fullmakt.json: maxPerOrder and minBalance');
  assert.equal('balance' in p, false, 'the balance is asked of Runway, not kept in the file');
  for (const row of p.prices) assert.ok(typeof row.model === 'string' && typeof row.source === 'string' && row.source.length > 20, `${row.model}: a price says where it comes from`);
  // The three kinds of call avatar-auto-pipeline/ny_dealer.py writes (steg_anrop, steg_anrop_ankare).
  for (const body of [image(4), image(2), kling(), kling({ referenceVideos: [{ uri: '$file:ref.mp4' }] }), { model: 'aleph2', videoUri: '$file:in.mp4' }])
    assert.ok(priceOf(body, p.prices, new Date().toISOString()), JSON.stringify(body));
});
