// Skyddar: hans pengar – fullmakten och taken för betalda anrop: en agent lägger själv högst askAbove och inom agenternas dygn, där varje anrop räknas till minst priset det lades för, ett större bara på hans ja, avstängt är avstängt, taken hålls mot listpriset och varje påbörjad sekund, ett anrop som säger mindre än pristabellen, saknar pris där, har ett fält tabellen inte känner eller skickar en film vars längd ingen har sagt vägras, och en liggare som inte går att läsa lämnar agenterna ingenting.
// Offline tests for the rules of paid calls (filmen/fullmakt.ts) against filmen/fullmakt.json. No media, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { agentSpentOn, callsOf, capRefusal, dayOf, filmsOf, floorRefusal, mandateBudgetOf, mandateRefusal, priceOf, rulesProblem, type Policy, type Price } from '../fullmakt.ts';

const policy = async () => JSON.parse(await readFile(new URL('../fullmakt.json', import.meta.url), 'utf8')) as Policy;
const NOW = '2026-11-29T12:00:00Z';
const image = (refs: number) => ({ model: 'gpt_image_2_6_sunburst', ratio: '2560:1440', quality: 'high', promptText: 'T', referenceImages: Array.from({ length: refs }, (_, i) => ({ uri: `$file:${i}.png` })) });
const kling = (more: Record<string, unknown> = {}) => ({ model: 'kling_4', ratio: 'auto_1080p', duration: 3, promptImage: [], ...more });
const withFilm = kling({ referenceVideos: [{ uri: '$file:ref.mp4' }] }), aleph = { model: 'aleph2', videoUri: '$file:in.mp4' };
/** The price in credits, or the word for what is lacking to say it. */
const priced = (prices: readonly Price[]) => (body: unknown, inputSeconds?: number) => { const p = priceOf(body, prices, inputSeconds); return 'lacks' in p ? p.lacks : p.credits; };

test('the price of a call from the price table, as Runway drew it; no price, no call', async () => {
  const credits = priced((await policy()).prices);
  // The anchor pictures: 6 and 1 for each picture sent along (the ledger: 10 with four, 8 with two).
  assert.deepEqual([credits(image(4)), credits(image(2)), credits(image(0))], [10, 8, 6]);
  // Kling 4, 3 s in 1080p: 71 without a film sent along, and with a reference film as long as the clip 85. A longer
  // reference film costs by its own length.
  assert.deepEqual([credits(kling()), credits(withFilm, 3), credits(withFilm, 3.2), credits(withFilm, 20)], [71, 85, 88, 325]);
  // The sequence from rest to rest (ny_dealer.py --fran-vilan, --fart, --bara-ankarbilder): the picture of rest with the
  // portrait as a third picture, a clip that follows a reference film over 3 s (both whole seconds), and the film of
  // 5 s through the anchor pictures alone, where the middle pictures cost nothing more.
  assert.deepEqual([credits(image(3)), credits(kling({ duration: 4, referenceVideos: [{ uri: '$file:ref.mp4' }] }), 4), credits(kling({ duration: 5, promptImage: Array.from({ length: 6 }, () => ({ uri: '$file:k.png' })) }))], [9, 113, 118]);
  // A film made over another names no length of its own: it is as long as the film it is made from.
  assert.equal(credits({ model: 'kling_4', ratio: 'auto_1080p', videoUri: '$file:in.mp4' }, 4), 113);
  assert.equal(credits({ model: 'wan3', ratio: 'auto_1080p', duration: 4 }), 80);
  // The painted room (domen/prov/camila-fran-vilan-20261129, original/malat-rum): a picture of Nano Banana 2.1 in 2K is 6
  // whatever pictures are sent with it, and a clip of MiniMax H3 Max 8 per second (5 s, its shortest: 40). No other size
  // of the picture has a price. Hailuo 3 Lite, which Runway's price list is silent on: with a reference film what the
  // ledger showed (9 s with a film of 9 s drew 72), and without one an assumed ceiling of 5 per second.
  const painted = { model: 'nano_banana_2.1', ratio: '2752:1536', promptText: 'T' };
  assert.deepEqual([credits(painted), credits({ ...painted, referenceImages: [{ uri: '$file:a.png' }, { uri: '$file:b.png' }, { uri: '$file:c.png' }] }), credits({ model: 'h3_max', resolution: '768p', duration: 5, promptImage: [] }), credits({ ...painted, ratio: '5504:3072' }), credits({ model: 'hailuo3_lite', resolution: '768p', duration: 4, promptImage: [] })], [6, 6, 40, 'row', 20]);
  assert.equal(credits({ model: 'hailuo3_lite', resolution: '768p', duration: 9, promptImage: [], referenceVideos: [{ type: 'video', uri: '$file:docka.mp4' }] }, 9), 72);
  // Act Two (the doll's film as the performance, a picture of the person as the character): 5 for every started second of
  // the film it is made from, at least 15, and no price while that film's length is unknown.
  const act = { model: 'act_two', character: { type: 'image', uri: '$file:a1.png' }, reference: { type: 'video', uri: '$file:docka.mp4' }, bodyControl: true, ratio: '1280:720' };
  assert.deepEqual([credits(act, 5), credits(act, 4.2), credits(act, 2), credits(act)], [25, 25, 15, 'inputSeconds']);
  // The upscaler (Jakob 2026-12-03: "skala upp till 4k"): billed per frame out, and the client measures only the film's
  // length, so a row counts every started second at 60 frames: 4k 72, 2k 54, 1k and 720p 42. A film of 3 s in 24 frames
  // draws 87 in 4k; the ceilings see 216. The resolution picks the row and must be said; fpsBoost changes the count of
  // frames and is refused; the other knobs change no price.
  const upscale = (more: Record<string, unknown> = {}) => ({ model: 'magnific_video_upscaler_creative', videoUri: '$file:film.mp4', resolution: '4k', creativity: 0, flavor: 'natural', ...more });
  assert.deepEqual([credits(upscale(), 3), credits(upscale(), 3.04), credits(upscale({ resolution: '2k', sharpen: 10, smartGrain: 5 }), 3), credits(upscale({ resolution: '1k' }), 3), credits(upscale({ resolution: '720p' }), 9)], [216, 288, 162, 126, 378]);
  assert.deepEqual([credits(upscale()), credits(upscale({ resolution: undefined }), 3), credits(upscale({ fpsBoost: true }), 3)], ['inputSeconds', 'row', 'field']);
  // No row for the model, the ratio or the quality: no price.
  for (const body of [{ model: 'en-modell-utan-pris' }, { ...image(2), ratio: '1024:1024' }, { ...image(2), quality: 'low' }, { model: 'wan3', ratio: '832:480', duration: 4 }, {}, null])
    assert.equal(credits(body), 'row', JSON.stringify(body));
  // A price that hangs on a length nobody has said is no price: there is no "at least" to place a call on.
  assert.deepEqual([credits(withFilm), credits(aleph), credits({ model: 'kling_4', ratio: 'auto_1080p', videoUri: '$file:in.mp4' }), credits(withFilm, 0), credits(aleph, Number.NaN)], ['inputSeconds', 'inputSeconds', 'inputSeconds', 'inputSeconds', 'inputSeconds']);
  assert.equal(credits({ model: 'kling_4', ratio: 'auto_1080p', promptImage: [] }), 'duration', 'a film with no length');
  // The arithmetic on fixed rows: rounded up to whole credits, the minimum last. A row that says nothing of a film sent
  // along is no price for a call that sends one: Runway draws for the film too (Kling 4, Gemini Omni, Seedance, Hailuo).
  const rows: Price[] = [{ model: 'm', perSecond: 9.4, minimum: 29, source: 's' }, { model: 'f', perCall: 30, source: 's' }];
  const fixed = priced(rows);
  assert.deepEqual([fixed({ model: 'm', duration: 6 }), fixed({ model: 'm', duration: 2 }), fixed({ model: 'f' })], [57, 29, 30], '9,4 × 6 = 56,4; 9,4 × 2 = 18,8 under the minimum');
  assert.deepEqual([fixed({ model: 'm', duration: 6, referenceVideos: ['https://x/y.mp4'] }), fixed({ model: 'm', referenceVideos: ['https://x/y.mp4'] }), fixed({ model: 'm', videoUri: '$file:a.mp4' }, 6)], ['film', 'film', 'film']);
  // The films a call sends: under the keys that carry films, and any other file or address that names one.
  assert.deepEqual(filmsOf({ videoUri: '$file:a/in.mp4', referenceVideos: [{ uri: '$file:ref.mov' }, { uri: 'runway://x' }, 'https://x/y'], promptText: 'the film.mp4 in words', keyframes: [{ uri: '$file:start.png' }], references: [{ uri: '$file:b.webm' }, { uri: 'https://x/c.mp4?sig=1' }] }),
    { files: ['a/in.mp4', 'ref.mov', 'b.webm'], others: 3 });
  assert.deepEqual(filmsOf(image(4)), { files: [], others: 0 });
});

test('the worst case counts: the ceilings are held against the list price with no discount, and every started second of a film made over', async () => {
  const p = await policy(), credits = priced(p.prices);
  // No row carries a discount: the price is the same whatever the day, and never under what Runway draws.
  for (const row of p.prices) assert.equal('discount' in row, false, `${row.model}: the list price`);
  // Runway drew 57 and 68 for these through 2026-11-30 (20 % off); the ceilings see 71 and 85.
  assert.deepEqual([credits(kling()), credits(withFilm, 3)], [71, 85]);
  // The reviewer's examples: 18 s with as long a film sent along is 508, over askAbove 500, and 24 s without one 564.
  assert.deepEqual([credits(kling({ duration: 18, referenceVideos: [{ uri: '$file:ref.mp4' }] }), 18), credits(kling({ duration: 24 }))], [508, 564]);
  // A film made over: every started second. Runway drew 84 for 3,6 s and 420 for 15,8 s (whole seconds); the ceilings see
  // 112 and 448, and 17,2 s is 504, over askAbove, not 476.
  assert.deepEqual([credits(aleph, 1.9), credits(aleph, 2), credits(aleph, 3.6), credits(aleph, 15.8), credits(aleph, 17.2), credits(aleph, 80)], [56, 56, 112, 448, 504, 2240]);
  const at = new Date(NOW), rules = { ...p, enabled: true, maxPerOrder: 2000, mandate: { id: 'test-staende', askAbove: 500, perDayCredits: 2500 } };
  const own = (expectCredits: number, body: unknown, inputSeconds?: number) => capRefusal(rules, [], { expectCredits, body }, true, at, inputSeconds);
  // A call may say more than Runway draws in the end, never less.
  assert.match(own(476, aleph, 17.2)!, /Anropet säger 476 krediter, men pristabellen säger 504/);
  assert.match(own(504, aleph, 17.2)!, /mer än de 500 som agenterna får lägga själva: Jakob avgör/);
  assert.match(own(407, kling({ duration: 18, referenceVideos: [{ uri: '$file:ref.mp4' }] }), 18)!, /pristabellen säger 508/);
  assert.equal(own(120, aleph, 3.6), null, 'more than the table is the call\'s own business');
  // The reviewer's call: 56 said for a film of 80 s. With the length known the table says 2 240, and that is over the cap for everyone.
  assert.match(own(56, aleph, 80)!, /pristabellen säger 2\s240/);
  assert.match(capRefusal(rules, [], { expectCredits: 2240, body: aleph }, false, at, 80)!, /Taket per anrop.*2\s240 > 2\s000/);
  // And with no length known there is no price to place it on, his yes or not.
  for (const mine of [true, false]) assert.match(capRefusal(rules, [], { expectCredits: 56, body: aleph }, mine, at)!, /film vars längd inte är känd/);
  assert.match(own(85, withFilm)!, /film vars längd inte är känd/);
});

test('the policy: the switch, the price against the table, the cap per call and the floor on the balance', async () => {
  // The limits are Jakob's and move; the arithmetic is tested on fixed ones, with the file's own price table.
  const p = { ...(await policy()), enabled: true, maxPerOrder: 400, minBalance: 2000 };
  const at = new Date(NOW), call = (expectCredits: number, body: unknown = kling()) => ({ expectCredits, body });
  const his = (c: { expectCredits: number; body: unknown }, rules: unknown = p) => capRefusal(rules, [], c, false, at);
  assert.equal(his(call(71)), null);
  // Switched off: nothing is placed, his yes or not.
  assert.match(his(call(71), { ...p, enabled: false })!, /avstängda/);
  // A call that says less than the table is refused, and so is one the table has no price for; more than the table is its own business.
  assert.match(his(call(70))!, /Anropet säger 70 krediter, men pristabellen säger 71/);
  assert.equal(his(call(75)), null);
  assert.match(his(call(30, { model: 'trellis_2', imageUri: '$file:a.png' }))!, /har inget pris för trellis_2/);
  assert.match(his(call(0))!, /saknar sitt pris/);
  assert.match(his({ expectCredits: Number.NaN, body: kling() })!, /saknar sitt pris/);
  assert.match(his(call(71, { model: 'kling_4', ratio: 'auto_1080p', promptImage: [] }))!, /inte hur lång filmen blir/);
  // The cap per call holds for everyone.
  assert.match(his(call(470, kling({ duration: 20 })))!, /Taket per anrop.*470 > 400/);
  // The floor: the pot as it stands, minus the call.
  assert.equal(floorRefusal(p, 2071, 71), null);
  assert.match(floorRefusal(p, 2070, 71)!, /golvet 2000/);
  // Rules that cannot be read place nothing, his yes or not, and hold no floor: one reading for all of it.
  for (const broken of [null, {}, 'text', { ...p, enabled: undefined }, { ...p, enabled: 'true' }, { ...p, maxPerOrder: undefined }, { ...p, maxPerOrder: '400' }, { ...p, minBalance: undefined }, { ...p, minBalance: '0' }, { ...p, timeZone: 5 }, { ...p, timeZone: 'Mars/Olympus' }, { ...p, prices: undefined }]) {
    assert.match(rulesProblem(broken) ?? '', /går inte att läsa/, JSON.stringify(broken)?.slice(0, 80));
    assert.equal(his(call(71), broken), rulesProblem(broken));
    assert.equal(floorRefusal(broken, 5000, 71), rulesProblem(broken));
  }
  assert.equal(rulesProblem(p), null);
  assert.equal(rulesProblem({ ...p, mandate: undefined }), null, 'no mandate is no problem: then only Jakob says yes');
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
    { requestedAt: '2026-11-25T11:05:00Z', expectCredits: 91, cost: 80 }, // collected for less: still the price it was placed at
    { requestedAt: '2026-11-25T11:10:00Z', expectCredits: 91, error: '400 bad request' }, // fell at the call: nothing
    { requestedAt: '2026-11-25T11:20:00Z', expectCredits: 900, jakob: 'Jakob 2026-11-25: kör' }, // his yes: not counted
  ];
  assert.equal(agentSpentOn(calls, '2026-11-25'), 300 + 91 + 91);
  const at = '2026-11-25T12:00:00Z', budget = mandateBudgetOf(mandate, calls, at);
  assert.deepEqual([budget.status, budget.spentToday, budget.available], ['active', 482, 518]);
  assert.equal(mandateRefusal(budget, 500), null);
  assert.match(mandateRefusal(budget, 501)!, /Jakob avgör/);
  const later = mandateBudgetOf(mandate, [...calls, { requestedAt: '2026-11-25T11:30:00Z', expectCredits: 400 }], at);
  assert.match(mandateRefusal(later, 200)!, /ryms inte i agenternas/, '200 more does not fit in the agents\' 1 000 today (882 used)');
  // Andra granskningen, påstående 1: the client wrote the balance's difference as the cost, up to 25 minutes after the
  // call. A top-up made it too low or below zero, and a cost below zero made the whole ledger no ledger, so that every
  // agent's call was refused for good. Such a row is still a call, and counts at the price it was placed at; a cost
  // Runway says is more than that counts as more.
  const old = [{ requestedAt: '2026-11-25T08:00:00Z', expectCredits: 100, cost: -4000 }, { requestedAt: '2026-11-25T08:10:00Z', expectCredits: 100, cost: 50 }, { requestedAt: '2026-11-25T08:20:00Z', expectCredits: 100, cost: 130 }];
  assert.deepEqual(callsOf({ orders: old }), old);
  assert.equal(agentSpentOn(old, '2026-11-25'), 100 + 100 + 130);
  assert.deepEqual([mandateBudgetOf(mandate, old, at).status, mandateBudgetOf(mandate, old, at).available], ['active', 670]);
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
  const big = { expectCredits: 705, body: { model: 'kling_4', ratio: 'auto_1080p', duration: 30, promptImage: [] } }, small = { expectCredits: 71, body: { model: 'kling_4', ratio: 'auto_1080p', duration: 3, promptImage: [] } };
  const day = new Date(at);
  assert.equal(capRefusal(p, calls, small, true, day), null);
  assert.match(capRefusal(p, calls, big, true, day)!, /mer än de 500 som agenterna får lägga själva: Jakob avgör\. Med hans ja: place <call\.json> --jakob/);
  assert.equal(capRefusal(p, calls, big, false, day), null, 'his yes is his');
  assert.match(capRefusal(p, [...calls, { requestedAt: '2026-11-25T11:30:00Z', expectCredits: 500 }], small, true, day)!, /ryms inte i agenternas/);
  assert.match(capRefusal(p, null, small, true, day)!, /kunde inte läsas/, 'an unreadable ledger: nothing on the agent\'s own word');
  assert.match(capRefusal({ ...p, mandate: undefined }, calls, small, true, day)!, /ingen fullmakt/);
});

test('a ledger row from the time there were orders (a row with `order`) counts in the agents\' day like any call without his yes', () => {
  const mandate = { id: 'test-staende', askAbove: 500, perDayCredits: 1000 }, at = '2026-11-25T12:00:00Z';
  const take = { requestedAt: '2026-11-25T09:00:00Z', expectCredits: 508, order: { id: 'en-order', take: 1 } };
  // At the price it was placed at, collected or not; a cost written later counts only when it is more.
  assert.equal(agentSpentOn([take], '2026-11-25'), 508);
  assert.equal(agentSpentOn([{ ...take, cost: 407 }], '2026-11-25'), 508);
  assert.equal(agentSpentOn([{ ...take, cost: 600 }], '2026-11-25'), 600);
  assert.deepEqual(callsOf({ orders: [take] }), [take], 'the row is a call like any other');
  const budget = mandateBudgetOf(mandate, [take], at);
  assert.deepEqual([budget.spentToday, budget.available], [508, 492]);
  assert.match(mandateRefusal(budget, 493)!, /ryms inte i agenternas/);
  // Only his own yes takes a row out of the agents' day.
  assert.equal(agentSpentOn([{ ...take, jakob: 'Jakob 2026-11-25: ja' }], '2026-11-25'), 0);
});

// Andra granskningen, påstående 5: en uppgift i body som ändrar vad Runway drar men som pristabellen inte kände
// prissattes inte. Och egna fynd av samma slag: en film till en rad som inte prissätter film, en bild under en annan
// nyckel, en rad vars pris inte är ett tal (räknades som NaN, och då släpptes varje pris igenom), och två rader som
// båda passar (den första vann, också när den var billigare).
test('everything in a body that changes the price is counted or refused, and a row that cannot be counted is no price', async () => {
  const rows = [
    { model: 'bild', perImage: 6, perReferenceImage: 1, source: 's' },
    { model: 'klipp', perSecond: 10, source: 's' },
    { model: 'klipp-med-film', perSecond: 10, withInputFilm: { perSecond: 5, perInputSecond: 5 }, source: 's' },
    { model: 'som-text', perSecond: '8', source: 's' }, { model: 'under-noll', perSecond: -5, source: 's' }, { model: 'halv-film', perSecond: 10, withInputFilm: { perSecond: 5 }, source: 's' },
    { model: 'tva', perSecond: 10, source: 's' }, { model: 'tva', ratio: '1920:1080', perSecond: 20, source: 's' },
    { model: 'upplosning', resolution: '480p', perSecond: 5, source: 's' }, { model: 'upplosning', resolution: '768p', perSecond: 8, source: 's' },
  ] as unknown as Price[];
  const credits = priced(rows);
  // A field the table does not know is no price: what it does to what Runway draws is not known.
  for (const field of ['mode', 'draft', 'n', 'seed', 'fps', '__proto__']) assert.equal(credits(JSON.parse(`{ "model": "klipp", "duration": 3, "${field}": "x" }`)), 'field', field);
  // The fields the calls of the repo use are known (personen/ny_dealer.py, personen/nyckelbilder.py, the prepared calls).
  assert.equal(credits({ model: 'klipp', duration: 3, promptText: 'T', promptImage: [{ uri: '$file:a.png', position: 'first' }], references: [{ uri: '$file:b.png' }], ratio: '1280:720', audio: false,
    resolution: '768p', promptExpansionMode: 'disabled', thinkingLevel: 'high', bodyControl: true, expressionIntensity: 2, outputFormat: 'png', keyframes: [{ uri: '$file:c.png', seconds: 0 }], quality: 'high' }), 30);
  // A film sent to a row that says nothing of a film sent along is no price; one that says it prices it.
  assert.deepEqual([credits({ model: 'klipp', duration: 3, referenceVideos: [{ uri: '$file:ref.mp4' }] }, 3), credits({ model: 'klipp', videoUri: '$file:in.mp4' }, 3), credits({ model: 'klipp', duration: 3, references: [{ type: 'video', uri: '$file:ref.bin' }] }, 3)], ['film', 'film', 'film']);
  assert.deepEqual([credits({ model: 'klipp-med-film', duration: 3, referenceVideos: [{ uri: '$file:ref.mp4' }] }, 3), credits({ model: 'klipp-med-film', duration: 3, references: [{ type: 'video', uri: '$file:ref.bin' }] })], [30, 'inputSeconds']);
  // A picture row counts every picture the call sends, under whatever key it stands.
  assert.deepEqual([credits({ model: 'bild', referenceImages: [{ uri: '$file:a.png' }] }), credits({ model: 'bild', referenceImages: [{ uri: '$file:a.png' }], promptImage: [{ uri: '$file:b.png' }], references: [{ uri: '$file:c.png' }] })], [7, 9]);
  // A row whose price is no amount cannot be counted: no price, never one that lets any call through.
  assert.deepEqual([credits({ model: 'som-text', duration: 3 }), credits({ model: 'under-noll', duration: 3 }), credits({ model: 'halv-film', duration: 3, referenceVideos: [{ uri: '$file:r.mp4' }] }, 3)], ['table', 'table', 'table']);
  // Two rows that both hold for a call: the dearer counts, in whatever order they stand.
  assert.deepEqual([credits({ model: 'tva', ratio: '1920:1080', duration: 3 }), priced([...rows].reverse())({ model: 'tva', ratio: '1920:1080', duration: 3 }), credits({ model: 'tva', ratio: '1280:720', duration: 3 })], [60, 60, 30]);
  // A film row that prices the pictures (Gemini Omni: 7 per s and 1 per picture, at least 6) counts every picture the
  // call sends, under any key, and none of its films; one that does not has them in its price per second.
  const omni = priced([{ model: 'omni', perSecond: 7, perReferenceImage: 1, minimum: 6, source: 's' }, { model: 'omni-film', perSecond: 7, perReferenceImage: 1, withInputFilm: { perSecond: 7, perInputSecond: 1 }, source: 's' }] as Price[]);
  const two = [{ uri: '$file:a.png', position: 'first' }, { uri: '$file:b.png', position: 'last' }], five = [1, 2, 3, 4, 5].map((i) => ({ uri: `$file:r${i}.png` }));
  assert.deepEqual([omni({ model: 'omni', duration: 3, promptImage: two }), omni({ model: 'omni', duration: 3, promptImage: two, references: five }), omni({ model: 'omni', duration: 3 })], [23, 28, 21]);
  assert.equal(omni({ model: 'omni-film', duration: 3, promptImage: two, referenceVideos: [{ uri: '$file:ref.mp4' }] }, 4), 21 + 4 + 2, '7 × 3 + 1 × 4 s of film + 2 pictures');
  assert.equal(credits({ model: 'klipp', duration: 3, promptImage: two, references: five }), 30, 'a row without a price per picture: the seconds alone');
  // A row may name the resolution, as it names the ratio: then it holds only for calls that say the same.
  assert.deepEqual([credits({ model: 'upplosning', resolution: '480p', duration: 5 }), credits({ model: 'upplosning', resolution: '768p', duration: 5 }), credits({ model: 'upplosning', resolution: '1080p', duration: 5 })], [25, 40, 'row']);
  // The words of the refusal name what is lacking.
  const rules = { enabled: true, maxPerOrder: 2000, minBalance: 0, timeZone: 'Europe/Stockholm', prices: rows };
  assert.match(capRefusal(rules, [], { expectCredits: 500, body: { model: 'klipp', duration: 3, mode: 'pro' } }, false)!, /fältet mode/);
  assert.match(capRefusal(rules, [], { expectCredits: 500, body: { model: 'som-text', duration: 3 } }, false)!, /rad för som-text går inte att räkna/);
  assert.match(capRefusal(rules, [], { expectCredits: 500, body: { model: 'klipp', duration: 3, referenceVideos: [{ uri: '$file:r.mp4' }] } }, false, new Date(), 3)!, /prissätter ingen film som skickas med/);
});

test('the policy file holds a standing mandate the agents can read, and a price for every call ny_dealer.py writes', async () => {
  const p = await policy();
  assert.equal(rulesProblem(p), null, 'filmen/fullmakt.json: the rules can be read');
  const budget = mandateBudgetOf(p.mandate, [], new Date().toISOString(), p.timeZone);
  assert.equal(budget.status, 'active', 'filmen/fullmakt.json: mandate {id, askAbove, perDayCredits}');
  assert.ok(budget.mandate!.askAbove <= budget.mandate!.perDayCredits);
  assert.equal(p.enabled, true, 'filmen/fullmakt.json: enabled');
  assert.equal('balance' in p, false, 'the balance is asked of Runway, not kept in the file');
  for (const row of p.prices) assert.ok(typeof row.model === 'string' && typeof row.source === 'string' && row.source.length > 20, `${row.model}: a price says where it comes from`);
  // The three kinds of call personen/ny_dealer.py writes (steg_anrop, steg_anrop_ankare), a film's length with it.
  const credits = priced(p.prices);
  for (const [body, inputSeconds] of [[image(4)], [image(2)], [kling()], [withFilm, 3], [aleph, 3.6]] as [unknown, number?][])
    assert.equal(typeof credits(body, inputSeconds), 'number', JSON.stringify(body));
});
