// Skyddar: hans pengar – kredittaket för anrop genom API-nyckeln: anropet står i liggaren innan det går, två samtidiga anrop tappar aldrig varandras post och ryms aldrig båda i det som är kvar av agenternas dygn, ett anrop som vägras före sändningen skriver inget och kan läggas igen, en film som skickas med mäts innan något laddas upp och ett lägsta pris räcker aldrig, ett som kan ha gått skickas aldrig igen, och svaret på ett betalt anrop går aldrig förlorat.
// filmen/runway-api.ts send against a ledger in a temporary folder and a Runway that charges nothing: no call leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, open, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NotSent, SentNotBooked, balanceVia, filmSeconds, orderProfile, preview, send, taskIdOf, type Runway } from '../runway-api.ts';
import { API_LEDGER, readLedger } from '../liggare.ts';

type Entry = { name: string; requestedAt?: string; taskId?: string; status?: string };
/** The ledger as every reader reads it: whole, while the other call may be writing it. */
const ledgerOf = async (root: string): Promise<Entry[]> => ((await readLedger(root)) as { orders: Entry[] }).orders;

/** The stand-in price table: a fixed price, a film made over another (28 per started second, at least 56) and a film with a reference film (14,1 + 14,1 per second), as the real table has them. */
const PRICES = [{ model: 'prov-modell', perCall: 100, source: 'prov' }, { model: 'film-om', perStartedInputSecond: 28, minimum: 56, source: 'prov' }, { model: 'film-med-referens', perSecond: 23.5, withInputFilm: { perSecond: 14.1, perInputSecond: 14.1 }, source: 'prov' }];
/** No film is sent in these calls: a measurement would be a fault. */
const noFilm = (file: string): number => { throw new Error(`ingen film ska mätas här (${file})`); };

async function folder(t: { after(fn: () => Promise<void>): void }, perDayCredits: number) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'runway-api-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'filmen'), { recursive: true });
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify({ enabled: true, maxPerOrder: 2000, minBalance: 0, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits }, prices: PRICES }));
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
    filmSeconds: noFilm,
    post: async (_endpoint, body) => {
      const n = (body as { promptText: string }).promptText;
      bookedFirst.push((await ledgerOf(root)).some((e) => e.name === `prov-${n}` && !!e.requestedAt && !e.taskId));
      posted.push(n);
      if (posted.length === together) go();
      await gate;
      return { ok: true, status: 200, json: { id: `task-${n}` } };
    },
  };
  return { runway, posted, bookedFirst };
}
const call = (n: string, credits: number) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/image_to_video', body: { promptText: n, model: 'prov-modell' }, expectCredits: credits });

test('en förhandskontroll räknar pris lokalt, bevarar liggaren och vägrar ett upptaget ordernamn', async (t) => {
  const root = await folder(t, 2500), raw = call('visning', 100);
  const r = await preview(raw, root, noFilm);
  assert.equal(r.priceCredits, 100);
  assert.equal(r.mandateProblem, null);
  assert.equal(await readLedger(root), null);
  await assert.rejects(preview({...raw, expectCredits: 1}, root, noFilm), /pristabellen säger 100/);
  await send(raw, {}, root, pretend(root, 1).runway);
  await assert.rejects(preview(raw, root, noFilm), /redan i liggaren/);
  assert.equal((await ledgerOf(root)).length, 1);
});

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
  const policy = JSON.parse(await readFile(path.join(low, 'filmen/fullmakt.json'), 'utf8'));
  await writeFile(path.join(low, 'filmen/fullmakt.json'), JSON.stringify({ ...policy, minBalance: 4800 }));
  await assert.rejects(send(call('d', 300), {}, low, floor.runway), (error: Error) => error instanceof NotSent && /golvet 4800/.test(error.message));
  assert.deepEqual(floor.posted, []);

  const again = await folder(t, 2500), twice = pretend(again, 1);
  const same = await Promise.allSettled([send(call('c', 100), {}, again, twice.runway), send(call('c', 100), {}, again, twice.runway)]);
  assert.deepEqual(same.map((b) => b.status).sort(), ['fulfilled', 'rejected']);
  assert.match(String((same.find((b) => b.status === 'rejected') as PromiseRejectedResult).reason), /redan i liggaren/);
  assert.deepEqual(twice.posted, ['c']);
});

test('kontona delar dygnsramen och var och en räknar sina pågående köp mot sitt saldo', async (t) => {
  const root = await folder(t, 500), policyFile = path.join(root, 'filmen/fullmakt.json');
  const policy = JSON.parse(await readFile(policyFile, 'utf8'));
  await writeFile(policyFile, JSON.stringify({ ...policy, minBalance: 4800 }));
  const file = path.join(root, API_LEDGER);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ orders: [{ ...call('väntar', 190), requestedAt: new Date().toISOString() }] }));
  const { runway, posted } = pretend(root, 1);
  await assert.rejects(send(call('golv', 100), {}, root, runway), /golvet 4800/);
  const scout: Runway = { ...runway, profile: 'scoutgaming' };
  const entry = await send(call('ny', 150), {}, root, scout);
  assert.equal(entry.profile, 'scoutgaming');
  await assert.rejects(send(call('över-dygn', 180), {}, root, scout), /ryms inte i agenternas/);
  assert.deepEqual(posted, ['ny']);
});

/** A Runway that answers at once; as the call goes, before its answer is written, `meanwhile` runs. */
function answering(meanwhile: () => Promise<void> | void): Runway {
  return {
    filled: async (body) => ({ body, files: {} }),
    balance: async () => 5000,
    filmSeconds: noFilm,
    post: async (_endpoint, body) => { await meanwhile(); return { ok: true, status: 200, json: { id: `task-${(body as { promptText: string }).promptText}` } }; },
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
  const error = await send(call('a', 300), {}, root, { ...runway, profile: 'scoutgaming' }).catch((e: unknown) => e);
  assert.ok(error instanceof SentNotBooked, String(error));
  assert.deepEqual([error.taskId, error.balanceAfter], ['task-a', 5000]);
  assert.match(error.message, /task task-a/);
  assert.equal(taskIdOf(root, 'prov-a'), 'task-a', 'found beside the ledger while the ledger still cannot be read');
  assert.equal(orderProfile(root, 'prov-a'), 'scoutgaming', 'the receipt identifies the account even if the ledger is unreadable');
  await writeFile(file, good); // the hand edit is put right
  assert.equal(taskIdOf(root, 'prov-a'), 'task-a', 'collect finds the task id beside the ledger');
  // The next booking takes the answer into its entry, and the file beside the ledger goes.
  await send(call('b', 100), {}, root, answering(() => {}));
  const book = await ledgerOf(root);
  assert.deepEqual(book.map((e) => [e.name, e.status, e.taskId]).sort(), [['prov-a', 'LAGD', 'task-a'], ['prov-b', 'LAGD', 'task-b']]);
  assert.deepEqual(await readdir(path.join(root, '.runtime/runway-api/svar')), []);
  assert.equal(orderProfile(root, 'prov-a'), 'scoutgaming');
  assert.equal(orderProfile(root, 'prov-b'), 'casino');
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
    filmSeconds: noFilm,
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
    filmSeconds: noFilm,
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
  await refused(send({ ...call('a', 300), body: { promptText: 'a', model: 'en-annan' } }, {}, root, runway), /har inget pris för en-annan/);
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
  const off = await folder(t, 2500), policy = path.join(off, 'filmen/fullmakt.json');
  await writeFile(policy, JSON.stringify({ ...JSON.parse(await readFile(policy, 'utf8')), enabled: false }));
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /avstängda/);
  await rm(policy);
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /går inte att läsa: filen saknas/);
  await writeFile(policy, '{ "enabled": tr');
  await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), /går inte att läsa/);
  // A cap that is no number, or a time zone that is none: the same reading as the page's (rulesProblem), and nothing goes.
  const whole = { enabled: true, maxPerOrder: 2000, minBalance: 0, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits: 2500 }, prices: PRICES };
  for (const [broken, why] of [[{ ...whole, maxPerOrder: undefined }, /maxPerOrder/], [{ ...whole, maxPerOrder: '2000' }, /maxPerOrder/], [{ ...whole, timeZone: 5 }, /timeZone/], [{ ...whole, timeZone: 'Mars/Olympus' }, /timeZone/], [{ ...whole, minBalance: '0' }, /minBalance/]] as [unknown, RegExp][]) {
    await writeFile(policy, JSON.stringify(broken));
    await refused(send(call('c', 300), {}, off, runway), why);
    await refused(send(call('c', 300), { jakob: 'Jakob: ja' }, off, runway), why);
  }
  assert.deepEqual(posted, ['a'], 'only the call on his yes went');
  for (const dir of [holed, off]) assert.equal(await readLedger(dir).then((b) => (b as { orders?: unknown[] } | null)?.orders?.some((e) => (e as Entry).name?.startsWith('prov-')) ?? false, () => false), false, 'and no refused call stands in a ledger');
});

/** A Runway for calls that send films: every file has the length `lengths` gives it (by its name), and what was measured, uploaded and sent is noted in order. */
function withFilms(lengths: Record<string, number>) {
  const log: string[] = [];
  const runway: Runway = {
    filmSeconds: (file) => { const name = path.posix.basename(file); log.push(`mätt ${name}`); if (!(name in lengths)) throw new Error('ingen sådan fil'); return lengths[name]; },
    filled: async (body) => { log.push('uppladdat'); return { body, files: {} }; },
    balance: async () => 5000,
    post: async (_endpoint, body) => { log.push(`skickat ${(body as { promptText: string }).promptText}`); return { ok: true, status: 200, json: { id: `task-${(body as { promptText: string }).promptText}` } }; },
  };
  return { runway, log };
}
const over = (n: string, film: string, credits: number, more: Record<string, unknown> = {}) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/video_to_video', body: { promptText: n, model: 'film-om', videoUri: film }, expectCredits: credits, ...more });
const clip = (n: string, film: string, credits: number) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/image_to_video', body: { promptText: n, model: 'film-med-referens', duration: 3, referenceVideos: [{ uri: film }] }, expectCredits: credits });

/** Where the films of a test lie: in a proof's folder, one of those a call may send from (filmen/runway-api.ts SENDABLE). */
const P = 'domen/prov/p/';
/** A film as a call names it. */
const F = (name: string) => `$file:${P}${name}`;
/** The films of a test as files in its folder (what is in them does not matter: the stand-in Runway says their length). */
const films = async (root: string, ...names: string[]) => { await mkdir(path.join(root, P), { recursive: true }); await Promise.all(names.map((name) => writeFile(path.join(root, P, name), 'film'))); };

test('the length of a film sent with a call is measured before anything is uploaded, and a floor price never places the call', async (t) => {
  const root = await folder(t, 2500), { runway, log } = withFilms({ 'lang.mp4': 80, 'kort.mp4': 3.6, 'ref-20.mp4': 20, 'ref-3.mp4': 3 });
  await films(root, 'lang.mp4', 'kort.mp4', 'ref-20.mp4', 'ref-3.mp4');
  const refused = (work: Promise<unknown>, why: RegExp) => assert.rejects(work, (error: Error) => error instanceof NotSent && why.test(error.message), String(why));
  // The reviewer's call: a film of 80 s made over, said to cost the floor of 56, on the agent's own word. The file is
  // measured, the table says 28 × 80 = 2 240, and the call is refused; said at its price it is over the cap for everyone.
  await refused(send(over('a', F('lang.mp4'), 56), {}, root, runway), /Anropet säger 56 krediter, men pristabellen säger 2\s240/);
  await refused(send(over('a', F('lang.mp4'), 2240), {}, root, runway), /Taket per anrop.*2\s240 > 2\s000/);
  await refused(send(over('a', F('lang.mp4'), 2240), { jakob: 'Jakob: ja' }, root, runway), /Taket per anrop/);
  // The same for a clip with a reference film longer than the clip: 3 s with a 20 s reference is 14,1 × 3 + 14,1 × 20 = 325, not 85.
  await refused(send(clip('b', F('ref-20.mp4'), 85), {}, root, runway), /Anropet säger 85 krediter, men pristabellen säger 325/);
  // A film that is not there, or that cannot be measured, is no film to price: refused, with why.
  await refused(send(over('c', F('finns-inte.mp4'), 56), { jakob: 'Jakob: ja' }, root, runway), /Filen domen\/prov\/p\/finns-inte\.mp4 finns inte/);
  await writeFile(path.join(root, P, 'trasig.mp4'), 'ingen film');
  await refused(send(over('c', F('trasig.mp4'), 56), { jakob: 'Jakob: ja' }, root, runway), /Filen domen\/prov\/p\/trasig\.mp4 är varken en bild \(PNG, JPEG eller WebP\) eller en film som går att mäta \(ingen sådan fil\)/);
  await refused(send(over('c', F('lang.mp4'), 2240), {}, root, { ...runway, filmSeconds: () => Number.NaN }), /en film som går att mäta, så anropet går inte att prissätta/);
  // What the call file says of the length never lowers what was measured.
  await refused(send(over('c', F('lang.mp4'), 56, { inputSeconds: 2 }), {}, root, runway), /pristabellen säger 2\s240/);
  assert.deepEqual(log.filter((l) => !l.startsWith('mätt')), [], 'nothing was uploaded and nothing sent for a refused call');
  assert.deepEqual(await readLedger(root), null, 'and the ledger has no call');
  // Priced by their own length the calls go: 3,6 s is four started seconds (112), and the clip with a 20 s reference 325.
  log.length = 0;
  assert.equal((await send(over('d', F('kort.mp4'), 112), {}, root, runway)).taskId, 'task-d');
  assert.equal((await send(clip('e', F('ref-20.mp4'), 325), {}, root, runway)).taskId, 'task-e');
  assert.equal((await send(clip('f', F('ref-3.mp4'), 85), {}, root, runway)).taskId, 'task-f');
  assert.deepEqual(log.slice(0, 3), ['mätt kort.mp4', 'uppladdat', 'skickat d'], 'measured first, then uploaded, then sent');
  // Several films sent along count together: 3 s and 20 s of reference film is 23 s.
  const two = { ...clip('g', F('ref-3.mp4'), 325), body: { promptText: 'g', model: 'film-med-referens', duration: 3, referenceVideos: [{ uri: F('ref-3.mp4') }, { uri: F('ref-20.mp4') }] } };
  await refused(send(two, { jakob: 'Jakob: ja' }, root, runway), /pristabellen säger 367/);
});

test('what a call file says of a film\'s length (inputSeconds) may raise the price and never lowers it: the film is measured', async (t) => {
  const root = await folder(t, 2500), { runway, log } = withFilms({ 'kort.mp4': 3.6, 'ref-3.mp4': 3 });
  await films(root, 'kort.mp4', 'ref-3.mp4');
  const refused = (work: Promise<unknown>, why: RegExp) => assert.rejects(work, (error: Error) => error instanceof NotSent && why.test(error.message), String(why));
  // A length that is no length is none.
  for (const inputSeconds of [0, -3, Number.NaN, '80'])
    await refused(send(over('a', F('kort.mp4'), 2240, { inputSeconds }), {}, root, runway), /inputSeconds i anropsfilen ska vara/);
  // The file says less than was measured: the measurement counts (3,6 s is four started seconds, 112).
  await refused(send(over('a', F('kort.mp4'), 56, { inputSeconds: 2 }), {}, root, runway), /pristabellen säger 112/);
  // The file says more than was measured: the larger counts (80 s is 2 240, over the cap; 23 s of reference film 367).
  await refused(send(over('a', F('kort.mp4'), 112, { inputSeconds: 80 }), {}, root, runway), /pristabellen säger 2\s240/);
  await refused(send({ ...clip('b', F('ref-3.mp4'), 85), inputSeconds: 23 }, {}, root, runway), /pristabellen säger 367/);
  assert.deepEqual(log.filter((l) => !l.startsWith('mätt')), [], 'nothing was uploaded or sent');
  // As personen/ny_dealer.py writes it (the length it filmed, to the millisecond) the call goes, and the length the price
  // was counted from stands in the ledger with the call.
  const entry = await send(over('a', F('kort.mp4'), 112, { inputSeconds: 3.6 }), {}, root, runway);
  assert.equal(entry.taskId, 'task-a');
  assert.deepEqual(((await readLedger(root)) as { orders: { name: string; inputSeconds?: number }[] }).orders.map((e) => [e.name, e.inputSeconds]), [['prov-a', 3.6]]);
});

const ffmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore', windowsHide: true }).status === 0;
test('ffprobe measures the length of a film file, and a file that is no film has none', { skip: ffmpeg ? false : 'ffmpeg finns inte på den här datorn' }, async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'film-langd-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const film = path.join(dir, 'film.mp4');
  const made = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=green:s=64x64:r=30', '-frames:v', '108', '-pix_fmt', 'yuv420p', '-y', film], { stdio: 'ignore', windowsHide: true });
  assert.equal(made.status, 0, 'a film of 108 frames at 30 per second');
  assert.equal(filmSeconds(film), 3.6);
  await writeFile(path.join(dir, 'ingen-film.mp4'), 'text');
  assert.throws(() => filmSeconds(path.join(dir, 'ingen-film.mp4')), /ffprobe/);
  assert.throws(() => filmSeconds(path.join(dir, 'saknas.mp4')), /ffprobe/);
});
