// Skyddar: hans pengar – kredittaket för anrop genom API-nyckeln: anropet står i liggaren innan det går, två samtidiga anrop tappar aldrig varandras post och ryms aldrig båda i det som är kvar av agenternas dygn, ett anrop som vägras före sändningen skriver inget och kan läggas igen, ett som kan ha gått skickas aldrig igen, och svaret på ett betalt anrop går aldrig förlorat.
// tools/runway-api.ts send against a ledger in a temporary folder and a Runway that charges nothing: no call leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, open, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NotSent, SentNotBooked, balanceVia, send, taskIdOf, type Runway } from './runway-api.ts';
import { API_LEDGER, readLedger } from './order-mandate.ts';

type Entry = { name: string; requestedAt?: string; taskId?: string; status?: string };
/** The ledger as every reader reads it: whole, while the other call may be writing it. */
const ledgerOf = async (root: string): Promise<Entry[]> => ((await readLedger(root)) as { orders: Entry[] }).orders;

async function folder(t: { after(fn: () => Promise<void>): void }, perDayCredits: number) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'runway-api-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'data'), { recursive: true });
  await writeFile(path.join(root, 'data/order-policy.json'), JSON.stringify({ enabled: true, maxPerOrder: 2000, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits }, prices: [{ model: 'prov-modell', perCall: 100, source: 'prov' }] }));
  return root;
}
/** A Runway that charges nothing. Its calls wait until `together` of them have gone, so that they are under way at once;
 *  each notes whether the ledger had its entry, with no task id, when it went. */
function pretend(root: string, together: number) {
  const posted: string[] = [], bookedFirst: boolean[] = [];
  let go!: () => void; const gate = new Promise<void>((resolve) => { go = resolve; });
  const runway: Runway = {
    filled: async (body) => ({ body, files: {} }),
    balance: async () => 5000,
    post: async (_endpoint, body) => {
      const n = (body as { n: string }).n;
      bookedFirst.push((await ledgerOf(root)).some((e) => e.name === `prov-${n}` && !!e.requestedAt && !e.taskId));
      posted.push(n);
      if (posted.length === together) go();
      await gate;
      return { ok: true, status: 200, json: { id: `task-${n}` } };
    },
  };
  return { runway, posted, bookedFirst };
}
const call = (n: string, credits: number) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/image_to_video', body: { n, model: 'prov-modell' }, expectCredits: credits });

test('two calls at once both keep their entry in the ledger, each written before its call went', async (t) => {
  const root = await folder(t, 2500), { runway, posted, bookedFirst } = pretend(root, 2);
  const sent = await Promise.all(['a', 'b'].map((n) => send(call(n, 300), {}, root, runway)));
  assert.deepEqual(sent.map((e) => e.taskId).sort(), ['task-a', 'task-b']);
  assert.deepEqual(posted.sort(), ['a', 'b']);
  assert.deepEqual(bookedFirst, [true, true]);
  const book = await ledgerOf(root);
  assert.deepEqual(book.map((e) => [e.name, e.status, e.taskId]).sort(), [['prov-a', 'LAGD', 'task-a'], ['prov-b', 'LAGD', 'task-b']]);
});

test('two calls at once never both fit in what is left of the agents\' day, the floor holds, and one name is sent once', async (t) => {
  const root = await folder(t, 500), { runway, posted } = pretend(root, 1);
  const both = await Promise.allSettled(['a', 'b'].map((n) => send(call(n, 300), {}, root, runway)));
  assert.deepEqual(both.map((b) => b.status).sort(), ['fulfilled', 'rejected']);
  assert.match(String((both.find((b) => b.status === 'rejected') as PromiseRejectedResult).reason), /ryms inte i agenternas/);
  assert.equal(posted.length, 1);
  assert.equal((await ledgerOf(root)).length, 1);

  // The floor holds against the pot as it stands when the call is about to go: refused before anything is sent or written.
  const low = await folder(t, 2500), floor = pretend(low, 1);
  const policy = JSON.parse(await readFile(path.join(low, 'data/order-policy.json'), 'utf8'));
  await writeFile(path.join(low, 'data/order-policy.json'), JSON.stringify({ ...policy, minBalance: 4800 }));
  await assert.rejects(send(call('d', 300), {}, low, floor.runway), (error: Error) => error instanceof NotSent && /golvet 4800/.test(error.message));
  assert.deepEqual(floor.posted, []);

  const again = await folder(t, 2500), twice = pretend(again, 1);
  const same = await Promise.allSettled([send(call('c', 100), {}, again, twice.runway), send(call('c', 100), {}, again, twice.runway)]);
  assert.deepEqual(same.map((b) => b.status).sort(), ['fulfilled', 'rejected']);
  assert.match(String((same.find((b) => b.status === 'rejected') as PromiseRejectedResult).reason), /redan i liggaren/);
  assert.deepEqual(twice.posted, ['c']);
});

/** A Runway that answers at once; as the call goes, before its answer is written, `meanwhile` runs. */
function answering(meanwhile: () => Promise<void> | void): Runway {
  return {
    filled: async (body) => ({ body, files: {} }),
    balance: async () => 5000,
    post: async (_endpoint, body) => { await meanwhile(); return { ok: true, status: 200, json: { id: `task-${(body as { n: string }).n}` } }; },
  };
}

test('a reader that holds the ledger for two seconds while the answer is booked: the task id still ends up in the ledger', async (t) => {
  const root = await folder(t, 2500);
  // The studio reading the ledger (fs.promises keeps it open): held for two seconds from the moment the call has gone.
  let held: Promise<void> = Promise.resolve();
  const runway = answering(async () => { const handle = await open(path.join(root, API_LEDGER), 'r'); held = new Promise((done) => setTimeout(() => handle.close().then(done), 2000)); });
  const entry = await send(call('a', 300), {}, root, runway);
  await held;
  assert.equal(entry.taskId, 'task-a');
  assert.deepEqual((await ledgerOf(root)).map((e) => [e.name, e.status, e.taskId]), [['prov-a', 'LAGD', 'task-a']]);
});

test('an answer the ledger cannot take at all: the error carries the task id and the balance, collect finds it, and the next booking takes it in', async (t) => {
  const root = await folder(t, 2500), file = path.join(root, API_LEDGER);
  // After the call has gone the ledger holds a text nobody can read (a hand edit under way) for longer than a reader waits.
  let good = '';
  const runway = answering(async () => { good = await readFile(file, 'utf8'); await writeFile(file, '{ "orders": [ halvskriven'); });
  const error = await send(call('a', 300), {}, root, runway).catch((e: unknown) => e);
  assert.ok(error instanceof SentNotBooked, String(error));
  assert.deepEqual([error.taskId, error.balanceAfter], ['task-a', 5000]);
  assert.match(error.message, /task task-a/);
  assert.equal(taskIdOf(root, 'prov-a'), 'task-a', 'found beside the ledger while the ledger still cannot be read');
  await writeFile(file, good); // the hand edit is put right
  assert.equal(taskIdOf(root, 'prov-a'), 'task-a', 'collect finds the task id beside the ledger');
  // The next booking takes the answer into its entry, and the file beside the ledger goes.
  await send(call('b', 100), {}, root, answering(() => {}));
  const book = await ledgerOf(root);
  assert.deepEqual(book.map((e) => [e.name, e.status, e.taskId]).sort(), [['prov-a', 'LAGD', 'task-a'], ['prov-b', 'LAGD', 'task-b']]);
  assert.deepEqual(await readdir(path.join(root, '.runtime/runway-api/svar')), []);
});

test('Runway answers 200 to the call and 429 to the next question: the task id is in the ledger, and nothing ends the process', async (t) => {
  const root = await folder(t, 2500);
  // The balance asked the way the client asks it (balanceVia): the first time it answers, after the call it refuses. When it
  // is asked after the call, the ledger must already hold the call's task id.
  let asked = 0, inLedgerFirst: string | undefined;
  const runway: Runway = {
    filled: async (body) => ({ body, files: {} }),
    balance: balanceVia(async () => {
      if (++asked === 1) return { ok: true, status: 200, json: { creditBalance: 5000 } };
      inLedgerFirst = (await ledgerOf(root)).find((e) => e.name === 'prov-a')?.taskId;
      return { ok: false, status: 429, json: { error: 'Too Many Requests' } };
    }),
    post: async () => ({ ok: true, status: 200, json: { id: 'task-a' } }),
  };
  const entry = await send(call('a', 300), {}, root, runway);
  assert.equal(entry.taskId, 'task-a');
  assert.deepEqual((await ledgerOf(root)).map((e) => [e.name, e.status, e.taskId]), [['prov-a', 'LAGD', 'task-a']]);
  assert.equal(asked, 2);
  assert.equal(inLedgerFirst, 'task-a', 'the task id was in the ledger before the balance was asked');
});

test('a refusal before anything was sent writes nothing, and the same call is placed again; a call that may have gone is never sent again', async (t) => {
  const root = await folder(t, 2500);
  // The balance asked the way the client asks it; Runway answers 429 or 503 to the question, and then 200.
  let balanceAnswers = { ok: false, status: 429, json: { error: 'Too Many Requests' } as unknown }, posted = 0, postFalls = false;
  const runway: Runway = {
    filled: async (body) => ({ body, files: {} }),
    balance: balanceVia(async () => balanceAnswers),
    post: async () => { posted++; if (postFalls) throw new Error('socket hang up'); return { ok: true, status: 200, json: { id: 'task-a' } }; },
  };
  const inLedger = async () => (((await readLedger(root)) as { orders?: Entry[] } | null)?.orders ?? []).map((c) => c.name);
  for (const status of [429, 503]) {
    balanceAnswers = { ok: false, status, json: { error: 'nej' } };
    await assert.rejects(send(call('a', 300), {}, root, runway), (error: Error) => error instanceof NotSent && new RegExp(`Saldot gick inte att fråga om: organization: ${status}`).test(error.message));
    assert.equal(posted, 0, 'nothing was sent');
    assert.deepEqual(await inLedger(), [], 'and the ledger has no call');
  }
  // The files could not be uploaded: the same.
  await assert.rejects(send(call('a', 300), {}, root, { ...runway, filled: async () => { throw new Error('ingen fil'); } }), (error: Error) => error instanceof NotSent && /Filerna gick inte att ladda upp/.test(error.message));
  assert.deepEqual([posted, await inLedger()], [0, []]);
  // The same call, placed again when the balance answers: it goes, once.
  balanceAnswers = { ok: true, status: 200, json: { creditBalance: 5000 } };
  const entry = await send(call('a', 300), {}, root, runway);
  assert.deepEqual([entry.taskId, entry.status, posted], ['task-a', 'LAGD', 1]);
  // A call whose answer never came stands in the ledger with no task id: it may have gone. The error is no refusal, and
  // the same name is refused by the ledger before anything is sent again.
  postFalls = true;
  await assert.rejects(send(call('b', 300), {}, root, runway), (error: Error) => !(error instanceof NotSent) && /socket hang up/.test(error.message));
  assert.deepEqual((await ledgerOf(root)).map((e) => [e.name, e.status, e.taskId]), [['prov-a', 'LAGD', 'task-a'], ['prov-b', undefined, undefined]]);
  postFalls = false;
  await assert.rejects(send(call('b', 300), {}, root, runway), (error: Error) => error instanceof NotSent && /står redan i liggaren/.test(error.message));
  assert.equal(posted, 2, 'the first call once and the call that fell once');
});

test('the caps refuse before anything is sent: the price against the table, the mandate without his yes, the switch, and a ledger or a policy nobody can read', async (t) => {
  const root = await folder(t, 2500), { runway, posted } = pretend(root, 1);
  const refused = (work: Promise<unknown>, why: RegExp) => assert.rejects(work, (error: Error) => error instanceof NotSent && why.test(error.message), String(why));
  // A call that says less than the price table, or whose model the table has no price for.
  await refused(send(call('a', 99), {}, root, runway), /pristabellen säger 100/);
  await refused(send({ ...call('a', 300), body: { n: 'a', model: 'en-annan' } }, {}, root, runway), /har inget pris för en-annan/);
  // More than askAbove on the agent's own word; with his yes it goes, and his words stand in the ledger.
  await refused(send(call('a', 501), {}, root, runway), /Jakob avgör/);
  const his = await send(call('a', 501), { jakob: 'Jakob 2026-11-29: "ja, kör"' }, root, runway);
  assert.equal(his.taskId, 'task-a');
  assert.deepEqual(((await readLedger(root)) as { orders: { name: string; jakob?: string }[] }).orders.map((e) => [e.name, e.jakob]), [['prov-a', 'Jakob 2026-11-29: "ja, kör"']]);
  // A ledger with a row that is no call: the agents' day cannot be counted, so nothing goes on an agent's own word.
  const holed = await folder(t, 2500);
  await mkdir(path.dirname(path.join(holed, API_LEDGER)), { recursive: true });
  await writeFile(path.join(holed, API_LEDGER), JSON.stringify({ orders: [{ name: 'utan-pris', requestedAt: '2026-11-29T08:00:00Z' }] }));
  await refused(send(call('b', 300), {}, holed, runway), /kunde inte läsas/);
  // A ledger that is no JSON at all: refused as not sent (after the reader has waited out a write under way).
  await writeFile(path.join(holed, API_LEDGER), '{ "orders": [ halvskriven');
  await refused(send(call('b', 300), {}, holed, runway), /Liggaren går inte att läsa/);
  // The switch off, no policy at all, and a policy that cannot be read: nothing is placed, his yes or not.
  const off = await folder(t, 2500), policy = path.join(off, 'data/order-policy.json');
  await writeFile(policy, JSON.stringify({ ...JSON.parse(await readFile(policy, 'utf8')), enabled: false }));
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /avstängda/);
  await rm(policy);
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /avstängda/);
  await writeFile(policy, '{ "enabled": tr');
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /går inte att läsa/);
  assert.deepEqual(posted, ['a'], 'only the call on his yes went');
  for (const dir of [holed, off]) assert.equal(await readLedger(dir).then((b) => (b as { orders?: unknown[] } | null)?.orders?.some((e) => (e as Entry).name?.startsWith('prov-')) ?? false, () => false), false, 'and no refused call stands in a ledger');
});
