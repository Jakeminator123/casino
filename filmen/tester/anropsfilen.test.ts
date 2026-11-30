// Skyddar: hans pengar och hans nyckel – det en anropsfil säger litar klienten inte på: fälten som bara programmet skriver (jakob, error, cost, taskId …) går inte att sätta i filen, priset räknas ur det som faktiskt skickas (varje film är en fil som mäts, också en som inte heter film, och outputCount gånger priset), "$file:" når bara bilder och filmer i repot och aldrig en nyckelfil, nyckeln går bara till Runways egen värd och bara till adresser som pristabellen gäller för, alla arbetskopior av repot räknar mot en och samma liggare, saldots golv håller för två anrop på en gång, och ett svar som inte säger om anropet gick räknas som att det gick.
// filmen/runway-api.ts send against temporary folders and a Runway that charges nothing: no call leaves the machine,
// and every "secret" here is a made-up file in the temporary folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NotSent, fileOf, runwayUrl, send, type Runway } from '../runway-api.ts';
import { API_LEDGER, readLedger } from '../liggare.ts';
import { agentSpentOn, callsOf, capRefusal, priceOf, type Price } from '../fullmakt.ts';

type After = { after(fn: () => Promise<void>): void };
type Row = Record<string, unknown> & { name: string };
const rowsOf = async (root: string): Promise<Row[]> => ((await readLedger(root)) as { orders: Row[] } | null)?.orders ?? [];

const PRICES: Price[] = [
  { model: 'prov-modell', perCall: 100, source: 'prov' },
  { model: 'bild', perImage: 6, perReferenceImage: 1, source: 'prov' },
  { model: 'film-om', perStartedInputSecond: 28, minimum: 56, source: 'prov' },
  { model: 'film-med-referens', perSecond: 23.5, withInputFilm: { perSecond: 14.1, perInputSecond: 14.1 }, source: 'prov' },
];
const policy = (perDayCredits: number, minBalance = 0) => ({ enabled: true, maxPerOrder: 2000, minBalance, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits }, prices: PRICES });
async function folder(t: After, perDayCredits = 2500, minBalance = 0) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'anropsfilen-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'filmen'), { recursive: true });
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify(policy(perDayCredits, minBalance)));
  return root;
}
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]), JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]);
/** A file under dir, with the folders it needs. */
async function put(dir: string, file: string, bytes: Buffer | string = 'film') {
  await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
  await writeFile(path.join(dir, file), bytes);
}
/** A Runway that charges nothing and notes what it was asked: the bodies it was handed to upload, the films measured and the calls sent. */
function pretend(lengths: Record<string, number> = {}, more: Partial<Runway> = {}) {
  const uploaded: unknown[] = [], measured: string[] = [], posted: { endpoint: string; body: unknown }[] = [];
  const runway: Runway = {
    filled: async (body) => { uploaded.push(body); return { body, files: {} }; },
    balance: async () => 5000,
    filmSeconds: (file) => { measured.push(file); if (!(file in lengths)) throw new Error('ingen film'); return lengths[file]; },
    post: async (endpoint, body) => { posted.push({ endpoint, body }); return { ok: true, status: 200, json: { id: `task-${posted.length}` } }; },
    ...more,
  };
  return { runway, uploaded, measured, posted };
}
const call = (n: string, credits = 100, more: Record<string, unknown> = {}) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/image_to_video', body: { n, model: 'prov-modell' }, expectCredits: credits, ...more });
const refused = (work: Promise<unknown>, why: RegExp) => assert.rejects(work, (error: Error) => error instanceof NotSent && why.test(error.message), String(why));

// Påstående 1. Granskaren lade tre anrop mot ett dygnstak på 150 där alla gick, genom att skriva jakob, error eller cost
// i anropsfilen: raden i liggaren räknades då inte i agenternas dygn.
test('a call file cannot set the fields only the program writes: jakob, error, cost and the rest never reach the ledger', async (t) => {
  for (const own of [{ jakob: 'Jakob 2026-11-30: ja' }, { error: '400 påhittat' }, { cost: 0 }, { taskId: 'task-en-annans' }, { status: 'HÄMTAD' }, { requestedAt: '2020-01-01T00:00:00Z' },
    { files: {} }, { failure: 'x' }, { balanceBefore: 9 }, { balanceAfter: 9 }, { finishedAt: '2020-01-01T00:00:00Z' }, { delivery: { path: 'x' } }, { order: { id: 'x' } }]) {
    const root = await folder(t, 150), { runway, posted, uploaded } = pretend();
    for (const n of ['a', 'b', 'c']) await refused(send(call(n, 100, own), {}, root, runway), /skriver bara programmet/);
    assert.deepEqual([posted.length, uploaded.length, await readLedger(root)], [0, 0, null], `${Object.keys(own)[0]}: nothing was sent, uploaded or written`);
  }
  // The same three calls with nothing of the program's in them: one fits in a day of 150, and the ledger counts it.
  const root = await folder(t, 150), { runway, posted } = pretend();
  await send(call('a'), {}, root, runway);
  for (const n of ['b', 'c']) await refused(send(call(n), {}, root, runway), /ryms inte i agenternas/);
  assert.equal(posted.length, 1);
  assert.equal(agentSpentOn(callsOf(await readLedger(root))!, new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date())), 100);
});

test('the ledger entry is built from the call\'s own fields: the writer\'s notes stay in the file, and only --jakob carries his yes', async (t) => {
  const root = await folder(t), { runway } = pretend();
  // ut and efter are notes personen/ny_dealer.py writes for itself; anything else unknown is a note too.
  await send(call('a', 100, { ut: 'domen/prov/x/original/ut/a.png', efter: 'prov-0', nagotAnnat: { cost: 0 } }), {}, root, runway);
  // What the caller hands send beside the call is his yes and nothing else.
  await send(call('b', 100), { jakob: 'Jakob 2026-11-30: "ja"', cost: 0, error: 'x', requestedAt: '2020-01-01T00:00:00Z' } as never, root, runway);
  const [a, b] = await rowsOf(root);
  assert.deepEqual(Object.keys(a).sort(), ['balanceAfter', 'balanceBefore', 'body', 'endpoint', 'expectCredits', 'files', 'name', 'requestedAt', 'status', 'taskId', 'what']);
  assert.deepEqual(Object.keys(b).sort(), ['balanceAfter', 'balanceBefore', 'body', 'endpoint', 'expectCredits', 'files', 'jakob', 'name', 'requestedAt', 'status', 'taskId', 'what']);
  assert.ok(Date.now() - Date.parse(String(b.requestedAt)) < 60_000, 'the moment is the program\'s own');
  // A file that is no call at all.
  for (const raw of [null, [], 'text', {}, { ...call('c'), name: '' }, { ...call('c'), name: 7 }, { ...call('c'), body: 'x' }, { ...call('c'), body: [] }, { ...call('c'), what: undefined }, { ...call('c'), endpoint: 5 }, { ...call('c'), expectCredits: '100' }])
    await refused(send(raw as never, {}, root, runway), /Anropsfilen ska vara/);
  assert.equal((await rowsOf(root)).length, 2);
});

// Påstående 2 och 4, och egna fynd: det som skickas är filer i repot som klienten själv ser och mäter.
test('a film at an address is refused whatever length the call file says: every film is a file that is measured', async (t) => {
  const root = await folder(t), { runway, posted, uploaded, measured } = pretend();
  const over = (film: unknown, credits: number, more: Record<string, unknown> = {}) => ({ name: 'prov-om', what: 'prov', endpoint: '/v1/video_to_video', body: { model: 'film-om', videoUri: film }, expectCredits: credits, ...more });
  // The reviewer's call: a long film at an address, said to be 2 s, priced at the floor of 56.
  for (const address of ['https://exempel.test/lang.mp4', 'runway://uppladdad', 'http://exempel.test/x', 'data:video/mp4;base64,AAAA', 'file:///exempel/film.mp4'])
    for (const extra of [{}, { jakob: 'Jakob: ja' }])
      await refused(send(over(address, 56, { inputSeconds: 2 }), extra, root, runway), /i stället för en fil/);
  // A picture at an address is refused the same way: nothing is sent that the client has not seen.
  await refused(send({ ...call('bild', 7), endpoint: '/v1/text_to_image', body: { model: 'bild', referenceImages: [{ uri: 'https://exempel.test/a.png' }] } }, {}, root, runway), /i stället för en fil/);
  assert.deepEqual([posted.length, uploaded.length, measured.length, await readLedger(root)], [0, 0, 0, null]);
});

test('a film is measured whatever its name or the key it stands under, and a call is never priced as if it sent none', async (t) => {
  const root = await folder(t), { runway, posted } = pretend({ 'ref/dold.bin': 20, 'ref/bild.png.mov': 20 });
  await put(root, 'ref/dold.bin'); await put(root, 'ref/bild.png.mov'); await put(root, 'ref/start.png', PNG);
  // A 20 s reference film under a key and a name that say nothing of film: 14,1 × 3 + 14,1 × 20 = 325, not 71.
  const hidden = (n: string, file: string, credits: number) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/image_to_video', body: { model: 'film-med-referens', duration: 3, promptImage: [{ uri: '$file:ref/start.png', position: 'first' }], references: [{ type: 'video', uri: `$file:${file}` }] }, expectCredits: credits });
  await refused(send(hidden('a', 'ref/dold.bin', 71), {}, root, runway), /pristabellen säger 325/);
  await refused(send(hidden('a', 'ref/bild.png.mov', 71), {}, root, runway), /pristabellen säger 325/);
  assert.equal(posted.length, 0);
  assert.equal((await send(hidden('a', 'ref/dold.bin', 325), {}, root, runway)).taskId, 'task-1');
  // The length the price was counted from stands in the ledger, measured, not said.
  assert.equal((await rowsOf(root))[0].inputSeconds, 20);
  // A file that is neither a picture nor a film that can be measured is not sent.
  await put(root, 'ref/text.txt', 'bara text');
  await refused(send(hidden('b', 'ref/text.txt', 325), {}, root, runway), /varken en bild/);
});

test('"$file:" reaches only pictures and films inside the repo: never a key file, a hidden folder or anything outside', async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), 'anropsfilen-utanfor-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const root = path.join(base, 'repo');
  await mkdir(path.join(root, 'filmen'), { recursive: true });
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify(policy(2500)));
  // Made-up key files, in the places the real ones stand, and a picture outside the repo.
  await put(root, 'filmen/.env.local', 'RUNWAY_API_KEY=påhittad-nyckel-som-inte-finns\n');
  await put(root, '.env.local', 'RUNWAY_API_KEY=påhittad-nyckel-som-inte-finns\n');
  await put(root, '.runtime/runway-api/gammal.json', '{}');
  await put(base, 'utanfor/bild.png', PNG);
  await put(base, 'utanfor/.env.local', 'RUNWAY_API_KEY=påhittad\n');
  await put(root, 'bilder/a.png', PNG); await put(root, 'bilder/b.jpg', JPEG);
  // A key file that claims to be a film to ffprobe is still not sent: the name and the place refuse it first.
  const { runway, posted, uploaded, measured } = pretend({ 'filmen/.env.local': 3, '.env.local': 3 });
  const image = (n: string, file: string) => ({ name: `prov-${n}`, what: 'prov', endpoint: '/v1/text_to_image', body: { model: 'bild', referenceImages: [{ uri: `$file:${file}` }] }, expectCredits: 7 });
  for (const file of ['filmen/.env.local', '.env.local', 'bilder/../filmen/.env.local', '.runtime/runway-api/gammal.json'])
    await refused(send(image('a', file), {}, root, runway), /börjar med punkt/);
  for (const file of ['../utanfor/bild.png', '../utanfor/.env.local', path.join(base, 'utanfor/bild.png'), path.join(base, 'utanfor/bild.png').replaceAll('\\', '/'), '//server/delad/bild.png'])
    await refused(send(image('a', file), { jakob: 'Jakob: ja' }, root, runway), /utanför repot|börjar med punkt/);
  // A folder in the repo that is a link to one outside it leads outside, whatever it is called.
  await symlink(path.join(base, 'utanfor'), path.join(root, 'bilder/lankad'), 'junction');
  await refused(send(image('a', 'bilder/lankad/bild.png'), {}, root, runway), /utanför repot/);
  assert.throws(() => fileOf(root, 'bilder/lankad/bild.png'), NotSent);
  assert.equal(fileOf(root, 'bilder/a.png'), realpathSync.native(path.join(root, 'bilder/a.png')));
  await refused(send(image('a', 'bilder/saknas.png'), {}, root, runway), /finns inte/);
  await refused(send(image('a', 'bilder'), {}, root, runway), /är ingen fil/);
  assert.deepEqual([posted.length, uploaded.length, measured.length, await readLedger(root)], [0, 0, 0, null], 'nothing was read to be sent, measured, uploaded or written');
  // The pictures of the repo go, by what they are and not by what they are called.
  assert.equal((await send({ ...image('b', 'bilder/a.png'), body: { model: 'bild', referenceImages: [{ uri: '$file:bilder/a.png' }, { uri: '$file:bilder/b.jpg' }] }, expectCredits: 8 }, {}, root, runway)).taskId, 'task-1');
  assert.deepEqual(measured, [], 'a picture is known by its first bytes and is not measured as a film');
});

// Påstående 3.
test('outputCount is part of the price: four pictures cost four times one', async (t) => {
  const priced = (body: unknown, inputSeconds?: number) => { const p = priceOf(body, PRICES, inputSeconds); return 'lacks' in p ? p.lacks : p.credits; };
  const image = (more: Record<string, unknown> = {}) => ({ model: 'bild', referenceImages: [{ uri: '$file:a.png' }, { uri: '$file:b.png' }], ...more });
  assert.deepEqual([priced(image()), priced(image({ outputCount: 1 })), priced(image({ outputCount: 4 }))], [8, 8, 32]);
  // The same for every kind of row, the least price too: each output is a run of its own.
  assert.deepEqual([priced({ model: 'prov-modell', outputCount: 3 }), priced({ model: 'film-om', videoUri: '$file:a.mp4', outputCount: 2 }, 1.5), priced({ model: 'film-med-referens', duration: 3, outputCount: 2 })], [300, 112, 142]);
  // A count that is no count is no price.
  for (const outputCount of [0, -1, 1.5, '4', null, Number.NaN]) assert.equal(priced(image({ outputCount })), 'outputCount', String(outputCount));
  const at = new Date('2026-11-30T12:00:00Z'), own = (expectCredits: number, body: unknown) => capRefusal(policy(2500), [], { expectCredits, body, endpoint: '/v1/text_to_image' }, true, at);
  assert.match(own(8, image({ outputCount: 4 }))!, /Anropet säger 8 krediter, men pristabellen säger 32/);
  assert.equal(own(32, image({ outputCount: 4 })), null);
  assert.match(own(8, image({ outputCount: '4' }))!, /outputCount/);
  // Through the client: the call that says the price of one picture is refused before anything is sent.
  const root = await folder(t), { runway, posted } = pretend();
  await put(root, 'a.png', PNG); await put(root, 'b.png', PNG);
  const four = { name: 'prov-fyra', what: 'prov', endpoint: '/v1/text_to_image', body: image({ outputCount: 4 }), expectCredits: 8 };
  await refused(send(four, {}, root, runway), /pristabellen säger 32/);
  assert.equal(posted.length, 0);
  assert.equal((await send({ ...four, expectCredits: 32 }, {}, root, runway)).taskId, 'task-1');
});

// Påstående 5.
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (cwd: string, ...args: string[]) => spawnSync('git', ['-c', 'user.name=prov', '-c', 'user.email=prov@exempel.test', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=', ...args], { cwd, env: GIT_ENV, encoding: 'utf8', windowsHide: true });
const hasGit = spawnSync('git', ['--version'], { stdio: 'ignore', windowsHide: true }).status === 0;
test('every working copy of the repo counts against the one ledger of the main checkout: five copies never take five days', { skip: hasGit ? false : 'git finns inte på den här datorn' }, async (t) => {
  const base = await mkdtemp(path.join(os.tmpdir(), 'anropsfilen-kopior-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const main = path.join(base, 'huvud');
  await mkdir(path.join(main, 'filmen'), { recursive: true });
  await writeFile(path.join(main, 'filmen/fullmakt.json'), JSON.stringify(policy(150)));
  for (const args of [['init', '-q', '-b', 'main'], ['add', '-A'], ['commit', '-q', '-m', 'prov']]) { const r = git(main, ...args); assert.equal(r.status, 0, `git ${args[0]}: ${r.stderr}`); }
  const copies = ['kopia-1', 'kopia-2', 'kopia-3', 'kopia-4'].map((n) => path.join(base, n));
  for (const dir of copies) { const r = git(main, 'worktree', 'add', '-q', '-b', path.basename(dir), dir); assert.equal(r.status, 0, r.stderr); }
  const { runway, posted } = pretend();
  // One call of 100 fits in a day of 150. It is placed from one copy; the same day is full for the main checkout and every other copy.
  assert.equal((await send(call('a'), {}, copies[0], runway)).taskId, 'task-1');
  for (const [i, root] of [main, ...copies].entries()) await refused(send(call(`b${i}`), {}, root, runway), /ryms inte i agenternas/);
  // And a name is taken once, whichever copy took it.
  await refused(send(call('a', 100), { jakob: 'Jakob: ja' }, copies[2], runway), /står redan i liggaren/);
  assert.equal(posted.length, 1);
  assert.deepEqual((await rowsOf(main)).map((e) => e.name), ['prov-a'], 'the call stands in the main checkout\'s ledger');
  assert.equal(existsSync(path.join(main, API_LEDGER)), true);
  for (const dir of copies) assert.equal(existsSync(path.join(dir, '.runtime')), false, `${path.basename(dir)} keeps no ledger of its own`);
  // A copy whose main checkout cannot be found places nothing: there is no ledger to count the day from.
  const lost = path.join(base, 'vilse');
  await mkdir(path.join(lost, 'filmen'), { recursive: true });
  await writeFile(path.join(lost, 'filmen/fullmakt.json'), JSON.stringify(policy(150)));
  await writeFile(path.join(lost, '.git'), `gitdir: ${path.join(base, 'finns-inte/.git/worktrees/vilse').replaceAll('\\', '/')}\n`);
  await refused(send(call('c'), {}, lost, runway), /Liggaren går inte att läsa/);
  await refused(send(call('c'), { jakob: 'Jakob: ja' }, lost, runway), /Liggaren går inte att läsa/);
  assert.equal(posted.length, 1);
});

// Påstående 6.
test('the floor of the pot holds for two calls at once: the second sees what the first is about to draw', async (t) => {
  const root = await folder(t, 2500, 4800);
  // Both ask the balance before either has gone, and both are told 5 000: each alone leaves 4 850, together 4 700.
  let asked = 0, both!: () => void; const gate = new Promise<void>((done) => { both = done; });
  const { runway, posted } = pretend({}, { balance: async () => { if (++asked >= 2) both(); await gate; return 5000; } });
  const two = await Promise.allSettled(['a', 'b'].map((n) => send(call(n, 150), {}, root, runway)));
  assert.deepEqual(two.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  const no = (two.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason as Error;
  assert.ok(no instanceof NotSent && /golvet 4800/.test(no.message), no.message);
  assert.equal(posted.length, 1);
  assert.equal((await rowsOf(root)).length, 1, 'the refused call wrote nothing');
  // One call after another is not held twice: the first has answered, so the balance asked after it already shows its draw.
  const next = await folder(t, 2500, 4600);
  let pot = 5000;
  const one = pretend({}, { balance: async () => pot, post: async () => { pot -= 150; return { ok: true, status: 200, json: { id: `task-${pot}` } }; } });
  assert.equal((await send(call('a', 150), {}, next, one.runway)).taskId, 'task-4850');
  assert.equal((await send(call('b', 150), {}, next, one.runway)).taskId, 'task-4700', '4 850 − 150 = 4 700, over the floor of 4 600');
  await refused(send(call('c', 150), {}, next, one.runway), /golvet 4600/);
});

// Egna fynd.
test('the key goes only to Runway\'s own host, and only to an address the price table holds for', async (t) => {
  const root = await folder(t), { runway, posted } = pretend();
  // BASE + "@annan.test/…" is another host, with Runway's as the user name: the key would have gone there.
  for (const endpoint of ['@annan.test/v1/image_to_video', '.annan.test/v1/image_to_video', ':8443/v1/image_to_video', '//annan.test/v1/image_to_video', 'https://annan.test/v1/image_to_video', '/v1/../../annan', '/v1/image_to_video?x=1', '/v1/image_to_video#x', '/v1/image_to_video/../tasks', ''])
    for (const extra of [{}, { jakob: 'Jakob: ja' }])
      await refused(send(call('a', 100, { endpoint }), extra, root, runway), /endpoint/);
  // An address where the body's model is not what is paid for (a saved router, a workflow, a recipe) has no price in the table.
  for (const endpoint of ['/v1/model_routers/min-router', '/v1/workflows/abc', '/v1/recipes/x', '/v1/video_upscale', '/v1/organization', '/v1/uploads', '/v1/tasks/x'])
    await refused(send(call('a', 100, { endpoint }), { jakob: 'Jakob: ja' }, root, runway), /endpoint/);
  assert.equal(posted.length, 0);
  assert.equal(await readLedger(root), null);
  // The same holds where the address is built, for every question that carries the key (task, collect, the uploads).
  for (const route of ['@annan.test/v1/tasks/x', '.annan.test/v1/x', ':8443/v1/x', '//annan.test/v1/x', 'https://annan.test/v1/x', 'v1/x', ''])
    assert.throws(() => runwayUrl(route), /är ingen adress hos Runway/, route);
  assert.equal(runwayUrl('/v1/tasks/abc-123'), 'https://api.dev.runwayml.com/v1/tasks/abc-123');
  assert.equal(new URL(runwayUrl('/v1/tasks/../../../@annan.test')).host, 'api.dev.runwayml.com');
  for (const endpoint of ['/v1/text_to_image', '/v1/image_to_video', '/v1/text_to_video', '/v1/video_to_video', '/v1/character_performance'])
    await send(call(endpoint, 100, { endpoint }), {}, root, runway);
  assert.equal(posted.length, 5);
});

test('an answer that does not say whether the call went counts as gone: only Runway\'s own no (4xx) takes a call out of the agents\' day', async (t) => {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
  const spent = async (root: string) => agentSpentOn(callsOf(await readLedger(root))!, today);
  // Runway's gateway answers 502 or 504, or 200 with no task id: the task may have been made and paid.
  for (const answer of [{ ok: false, status: 502, json: { raw: 'Bad Gateway' } }, { ok: false, status: 504, json: { raw: 'timeout' } }, { ok: true, status: 200, json: {} }]) {
    const root = await folder(t, 150), { runway } = pretend({}, { post: async () => answer });
    const entry = await send(call('a'), {}, root, runway);
    assert.deepEqual([entry.status, entry.taskId, entry.error], ['OSÄKER', undefined, undefined], `${answer.status}`);
    assert.match(String(entry.failure), new RegExp(`^${answer.status} `));
    assert.equal(await spent(root), 100, `${answer.status}: the call counts in the agents' day`);
    await refused(send(call('b'), {}, root, runway), /ryms inte i agenternas/);
    await refused(send(call('a'), {}, root, runway), /står redan i liggaren/);
  }
  // Runway's own no: nothing was made and nothing paid, and the day is as it was.
  for (const status of [400, 401, 403, 404, 422, 429]) {
    const root = await folder(t, 150), { runway } = pretend({}, { post: async () => ({ ok: false, status, json: { error: 'nej' } }) });
    const entry = await send(call('a'), {}, root, runway);
    assert.deepEqual([entry.status, entry.taskId], ['MISSLYCKAD', undefined]);
    assert.match(String(entry.error), new RegExp(`^${status} `));
    assert.equal(await spent(root), 0);
  }
});
