// Skyddar: hans pengar – Beställ visar de betalda anropen som liggaren har dem och agenternas dygn som verktygen räknar det, och läsvägen skriver aldrig: varken liggaren, ett lås eller en ny fil, och inget task-id, anrop eller ord av Jakob lämnar servern.
// filmen/betalda-anrop.ts against a ledger in a temporary folder. Nothing is asked of Runway.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { API_LEDGER } from '../liggare.ts';
import { capRefusal, rulesProblem } from '../fullmakt.ts';
import { paidCalls, servePaidCalls, type PaidCalls } from '../betalda-anrop.ts';

const POLICY = { enabled: true, maxPerOrder: 2000, minBalance: 0, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits: 2500 }, prices: [{ model: 'kling_4', perSecond: 23.5, source: 'prov' }] };
const NOW = '2026-11-27T23:10:00Z'; // 2026-11-28 in Stockholm

// One call of each kind the ledger holds: collected on Jakob's yes, one placed the day before that waits to be collected, a
// call on the agents' own word the same Stockholm day as NOW, one that fell before it was sent, and one without an answer.
const LEDGER = {
  about: 'prov', pot: 'prov',
  orders: [
    { name: 'bild-1', what: 'En stillbild.', endpoint: '/v1/text_to_image', body: { model: 'gpt_image', promptText: 'hemligt' }, expectCredits: 12, files: {}, requestedAt: '2026-11-26T04:54:19Z', jakob: 'Jakob 2026-11-26: kör', taskId: 'task-hemlig-1', status: 'HÄMTAD', cost: 10, balanceBefore: 6248, balanceAfter: 6238, finishedAt: '2026-11-26T04:55:07Z' },
    { name: 'film-som-vantar', what: 'En film som väntar.', endpoint: '/v1/image_to_video', body: { model: 'kling_4' }, expectCredits: 150, files: {}, requestedAt: '2026-11-27T10:00:00Z', taskId: 'task-hemlig-2', status: 'LAGD', balanceBefore: 6238, balanceAfter: 6088 },
    { name: 'prov-film', what: 'Ett prov.', endpoint: '/v1/video_to_video', body: { model: 'aleph2' }, expectCredits: 112, files: {}, requestedAt: '2026-11-27T23:05:00Z', taskId: 'task-hemlig-3', status: 'HÄMTAD', cost: 84, balanceBefore: 6088, balanceAfter: 6004, finishedAt: '2026-11-27T23:08:00Z' },
    { name: 'foll', what: 'Föll före anropet.', endpoint: '/v1/image_to_mesh', body: { model: 'trellis_2' }, expectCredits: 40, files: {}, requestedAt: '2026-11-27T23:06:00Z', status: 'MISSLYCKAD', error: '400 {"error":"nej"}', balanceBefore: 6004 },
    { name: 'utan-svar', what: 'Skrivet utan svar.', endpoint: '/v1/text_to_image', body: { model: 'gpt_image' }, expectCredits: 9, files: {}, requestedAt: '2026-11-27T23:07:00Z', balanceBefore: 6004 },
  ],
};

async function folder(t: { after(fn: () => Promise<void>): void }, ledger?: string) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'paid-calls-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'filmen'), { recursive: true });
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify(POLICY));
  if (ledger !== undefined) { await mkdir(path.dirname(path.join(root, API_LEDGER)), { recursive: true }); await writeFile(path.join(root, API_LEDGER), ledger); }
  return root;
}
/** Every file under root with the hash of its bytes: what a read must leave exactly as it was. */
async function snapshot(root: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const e of await readdir(root, { withFileTypes: true, recursive: true })) {
    if (e.isFile()) { const file = path.join(e.parentPath, e.name); out[path.relative(root, file).replaceAll('\\', '/')] = createHash('sha256').update(await readFile(file)).digest('hex'); }
    else out[`${path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\', '/')}/`] = '';
  }
  return out;
}
async function served(t: { after(fn: () => Promise<void>): void }, root: string) {
  const server = http.createServer((req, res) => void servePaidCalls(req, res, root));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise<void>((done) => { server.close(() => done()); }));
  return `http://127.0.0.1:${(server.address() as { port: number }).port}/api/anrop`;
}

test('the answer: every call newest first with its price, day and state, the last balance and the agents\' day', async (t) => {
  const root = await folder(t, JSON.stringify(LEDGER, null, 2));
  const answer = await paidCalls(root, NOW);
  assert.equal(answer.schemaVersion, 1);
  assert.equal(answer.readable, true);
  assert.deepEqual(answer.calls.map((c) => c.name), ['utan-svar', 'foll', 'prov-film', 'film-som-vantar', 'bild-1']);
  assert.deepEqual(Object.keys(answer.calls[0]).sort(), ['at', 'credits', 'day', 'kind', 'model', 'name', 'on', 'settled', 'state', 'what']);
  const by = Object.fromEntries(answer.calls.map((c) => [c.name, c]));
  // Collected: Runway's own number. Placed and waiting: the price it was placed at. Fell before it was sent: nothing.
  assert.deepEqual([by['bild-1'].state, by['bild-1'].credits, by['bild-1'].settled, by['bild-1'].on, by['bild-1'].kind], ['hamtad', 10, true, 'jakob', 'bild']);
  assert.deepEqual([by['film-som-vantar'].state, by['film-som-vantar'].credits, by['film-som-vantar'].settled, by['film-som-vantar'].on, by['film-som-vantar'].kind], ['lagd', 150, false, 'fullmakt', 'film']);
  assert.deepEqual([by['prov-film'].state, by['prov-film'].credits, by['prov-film'].on, by['prov-film'].model], ['hamtad', 84, 'fullmakt', 'aleph2']);
  assert.deepEqual([by['foll'].state, by['foll'].credits, by['foll'].settled, by['foll'].kind], ['misslyckad', 0, true, 'modell']);
  assert.deepEqual([by['utan-svar'].state, by['utan-svar'].credits, by['utan-svar'].settled], ['osaker', 9, false]);
  // The day is the policy's: 23:05 UTC is the next day in Stockholm.
  assert.equal(by['prov-film'].day, '2026-11-28');
  assert.equal(by['bild-1'].day, '2026-11-26');
  // The balance is the one the ledger's newest call left.
  assert.deepEqual(answer.balance, { credits: 6004, at: '2026-11-27T23:08:00Z' });
  // The agents' day as the paying tool counts it, from the ledger alone: their own calls of the day that did not fall,
  // each at the price it was placed at (112 + 9; the 84 the collected one shows is never counted under it), not Jakob's,
  // and not the one placed the day before.
  assert.deepEqual(answer.mandate, { status: 'active', day: '2026-11-28', askAbove: 500, perDay: 2500, spent: 121, left: 2379 });
  // The day the waiting call was placed, it counted at the price it was placed at.
  assert.equal((await paidCalls(root, '2026-11-27T12:00:00Z')).mandate.spent, 150);
  // Nothing of the call itself, its task or his words is in the answer.
  const sent = JSON.stringify(answer);
  for (const secret of ['task-hemlig', 'hemligt', 'Jakob 2026-11-26', 'promptText', 'taskId', 'balanceBefore']) assert.equal(sent.includes(secret), false, secret);
});

test('senaste saldot hör till den order som avläste det och äldre Casino-order behåller sitt format', async (t) => {
  const scout = { ...LEDGER.orders[1], name: 'scoutfilm', profile: 'scoutgaming', balanceAfter: 210, finishedAt: NOW };
  const root = await folder(t, JSON.stringify({ orders: [...LEDGER.orders, scout] }));
  const first = await paidCalls(root, NOW);
  assert.deepEqual(first.balance, { credits: 210, at: NOW, profile: 'scoutgaming' });
  assert.equal(first.calls.find(c => c.name === 'scoutfilm')?.profile, 'scoutgaming');
  assert.equal(first.calls.find(c => c.name === 'bild-1')?.profile, undefined);

  const casino = { ...LEDGER.orders[0], finishedAt: '2026-11-27T23:11:00Z' };
  await writeFile(path.join(root, API_LEDGER), JSON.stringify({ orders: [casino, scout] }));
  const next = await paidCalls(root, NOW);
  assert.deepEqual(next.balance, { credits: casino.balanceAfter, at: casino.finishedAt });
});

test('the route never writes: the ledger, the policy and the folder are byte for byte as before, with no lock left', async (t) => {
  const root = await folder(t, JSON.stringify(LEDGER, null, 2));
  const before = await snapshot(root), address = await served(t, root);
  const got = await fetch(address);
  assert.equal(got.status, 200);
  assert.match(got.headers.get('content-type') ?? '', /^application\/json/);
  assert.equal(got.headers.get('cache-control'), 'no-store');
  const answer = (await got.json()) as PaidCalls;
  assert.equal(answer.calls.length, 5);
  assert.equal((await fetch(address, { method: 'HEAD' })).status, 200);
  // Anything but a read is refused, and writes nothing either.
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal((await fetch(address, { method, body: method === 'DELETE' ? undefined : '{}' })).status, 405, method);
  assert.deepEqual(await snapshot(root), before);
});

test('a clone without a ledger: no calls, no balance known, and the whole day left; nothing is created', async (t) => {
  const root = await folder(t);
  const before = await snapshot(root);
  const answer = await paidCalls(root, NOW);
  assert.deepEqual({ readable: answer.readable, calls: answer.calls, balance: answer.balance }, { readable: true, calls: [], balance: null });
  assert.deepEqual(answer.mandate, { status: 'active', day: '2026-11-28', askAbove: 500, perDay: 2500, spent: 0, left: 2500 });
  assert.deepEqual(await snapshot(root), before);
  // A ledger with no calls yet is the same.
  const empty = await paidCalls(await folder(t, '{"orders":[]}'), NOW);
  assert.deepEqual([empty.readable, empty.calls, empty.mandate.left], [true, [], 2500]);
  // Without a policy the rules cannot be read: no room, no balance, and still an answer.
  const bare = await mkdtemp(path.join(os.tmpdir(), 'paid-calls-'));
  t.after(() => rm(bare, { recursive: true, force: true }));
  const none = await paidCalls(bare, NOW);
  assert.deepEqual({ readable: none.readable, calls: none.calls, balance: none.balance, status: none.mandate.status, left: none.mandate.left }, { readable: true, calls: [], balance: null, status: 'unreadable', left: 0 });
  assert.deepEqual(await readdir(bare), []);
});

test('a ledger that cannot be read says so and leaves the agents nothing; the file is left as it is', async (t) => {
  const root = await folder(t, '{"orders": [');
  const before = await snapshot(root);
  const answer = await paidCalls(root, NOW);
  assert.equal(answer.readable, false);
  assert.deepEqual(answer.calls, []);
  assert.deepEqual([answer.mandate.status, answer.mandate.left], ['unreadable', 0]);
  assert.deepEqual(await snapshot(root), before);
  // A file without the list of calls is no ledger either (filmen/fullmakt.ts callsOf counts it the same way).
  const other = await paidCalls(await folder(t, '{}'), NOW);
  assert.deepEqual([other.readable, other.mandate.status], [false, 'unreadable']);
});

test('the page never says there is room left where the paying tool would refuse', async (t) => {
  // One row of the ledger that is no call: the rows that can be read are shown, and the day is not counted.
  const holed = await paidCalls(await folder(t, JSON.stringify({ ...LEDGER, orders: [...LEDGER.orders, null] })), NOW);
  assert.equal(holed.calls.length, LEDGER.orders.length);
  assert.deepEqual([holed.readable, holed.mandate.status, holed.mandate.left], [true, 'unreadable', 0]);
  // One row with no price it was placed at: shown, and the day is not counted, as the paying tool refuses then.
  const priceless = await paidCalls(await folder(t, JSON.stringify({ ...LEDGER, orders: [...LEDGER.orders, { name: 'utan-pris', what: 'x', endpoint: '/v1/text_to_image', requestedAt: '2026-11-27T23:09:00Z' }] })), NOW);
  assert.deepEqual([priceless.calls.length, priceless.mandate.status, priceless.mandate.left], [LEDGER.orders.length + 1, 'unreadable', 0]);
  // The policy switched off: every paid call is refused, whatever the day holds.
  const closed = await folder(t, JSON.stringify(LEDGER));
  await writeFile(path.join(closed, 'filmen/fullmakt.json'), JSON.stringify({ ...POLICY, enabled: false }));
  const off = await paidCalls(closed, NOW);
  assert.deepEqual([off.mandate.status, off.mandate.left], ['off', 0]);
});

test('the page shows no room where the client refuses: a cap that is no number, a time zone that is none, rules nobody can read', async (t) => {
  const call = { expectCredits: 71, body: { model: 'kling_4', duration: 3 } }, at = new Date(NOW);
  // Whole rules: the client places the call, and the page shows the day's room.
  assert.equal(capRefusal(POLICY, [], call, true, at), null);
  const whole = await paidCalls(await folder(t, JSON.stringify(LEDGER)), NOW);
  assert.deepEqual([whole.mandate.status, whole.mandate.left], ['active', 2379]);
  const broken: [string, unknown][] = [
    ['no cap per call', { ...POLICY, maxPerOrder: undefined }], ['a cap that is a text', { ...POLICY, maxPerOrder: '2000' }], ['a cap that is no number', { ...POLICY, maxPerOrder: null }],
    ['a time zone that is a number', { ...POLICY, timeZone: 5 }], ['a time zone that is none', { ...POLICY, timeZone: 'Mars/Olympus' }], ['no time zone', { ...POLICY, timeZone: undefined }],
    ['a floor that is a text', { ...POLICY, minBalance: '0' }], ['a switch that is a text', { ...POLICY, enabled: 'true' }], ['no price table', { ...POLICY, prices: undefined }], ['no rules at all', []],
  ];
  for (const [what, rules] of broken) {
    // One reading for both (filmen/fullmakt.ts rulesProblem): the client refuses, his yes or not ...
    assert.match(rulesProblem(rules) ?? '', /går inte att läsa/, what);
    for (const own of [true, false]) assert.equal(capRefusal(rules, [], call, own, at), rulesProblem(rules), what);
    // ... and the page shows the day as unreadable, with nothing left, while the calls are still listed with their day.
    const root = await folder(t, JSON.stringify(LEDGER));
    await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify(rules));
    const answer = await paidCalls(root, NOW);
    assert.deepEqual([answer.mandate.status, answer.mandate.left, answer.mandate.spent], ['unreadable', 0, 0], what);
    assert.deepEqual([answer.calls.length, answer.calls.find((c) => c.name === 'prov-film')?.day], [LEDGER.orders.length, '2026-11-28'], what);
  }
  // A policy file that is no JSON is the same.
  const root = await folder(t, JSON.stringify(LEDGER));
  await writeFile(path.join(root, 'filmen/fullmakt.json'), '{ "enabled": tr');
  assert.deepEqual([(await paidCalls(root, NOW)).mandate.status, (await paidCalls(root, NOW)).mandate.left], ['unreadable', 0]);
});
