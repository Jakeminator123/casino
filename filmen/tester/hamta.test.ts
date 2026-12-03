// Skyddar: hans pengar – det collect skriver i liggaren när ett betalt anrop hämtas: kostnaden är Runways eget tal eller ingen alls (agenternas dygn räknar anropet till minst priset det lades för), aldrig saldots skillnad, som andra anrop och en påfyllning rör, så att den aldrig blir för låg eller negativ; ett uppdrag utan fil att hämta står i liggaren i stället för att krascha; en liggare som inte går att läsa ger ett fel i ord; och kommandot gör det det säger också när repot nås genom en länk.
// filmen/runway-api.ts runs as a command in a copy of the client in a temporary folder, with a make-believe net:
// globalThis.fetch is replaced before the client starts (node --import), and answers from the test's plan. Nothing leaves
// the computer (an address the plan does not know is an error), and the key is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { API_LEDGER, readLedger } from '../liggare.ts';
import { agentSpentOn, callsOf, dayOf } from '../fullmakt.ts';

type After = { after(fn: () => Promise<void>): void };
type Row = Record<string, unknown> & { name: string };

/** The repo this test lies in, and the client's own files, copied whole. */
const REPO = path.resolve(import.meta.dirname, '../..');
const CLIENT = ['filmen/runway-api.ts', 'filmen/fullmakt.ts', 'filmen/liggare.ts', 'lagret/write-lock.ts', 'lagret/may-leave.ts'];
const POLICY = { enabled: true, maxPerOrder: 2000, minBalance: 0, timeZone: 'Europe/Stockholm', mandate: { id: 'test-staende', askAbove: 500, perDayCredits: 2500 }, prices: [{ model: 'prov-modell', perCall: 100, source: 'prov' }] };

/** The make-believe net: Runway's organization and tasks, and the files a task's output names, from FALSKT_NAT. */
const NET = `import { writeFileSync } from 'node:fs';
const plan = JSON.parse(process.env.FALSKT_NAT ?? '{}'), seen = [];
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(String(input)), method = init.method ?? 'GET', key = !!init.headers?.Authorization;
  seen.push(method + ' ' + url.href + (key ? ' nyckel redirect=' + (init.redirect ?? 'follow') : '') + (typeof init.body === 'string' ? ' ' + init.body : ''));
  if (url.origin === 'https://api.dev.runwayml.com') {
    if (plan.account) {
      const expected = plan.account === 'scoutgaming' ? 'scout-test' : 'påhittad-nyckel-som-inte-finns';
      if (init.headers?.Authorization !== 'Bearer ' + expected) return json({ error: 'fel testprofil' }, 401);
    }
    if (url.pathname === '/v1/organization') return json({ creditBalance: plan.balance ?? 5000 });
    if (url.pathname === '/v1/uploads' && method === 'POST') return plan.upload ? json(plan.upload) : json({ error: 'nej' }, 400);
    if (method === 'POST' && (plan.calls ?? []).includes(url.pathname)) return json({ id: 'task-lagd' });
    const task = /^\\/v1\\/tasks\\/(.+)$/.exec(url.pathname);
    if (task) { const t = plan.tasks?.[decodeURIComponent(task[1])]; return t === undefined ? json({ error: 'okänd' }, 404) : json(t); }
  }
  if (method === 'POST' && (plan.accept ?? []).includes(url.href)) return new Response(null, { status: 204 });
  if (plan.files && url.href in plan.files) return plan.files[url.href] === null ? new Response('nej', { status: 500 }) : new Response(plan.files[url.href]);
  throw new TypeError('låtsasnätet har ingen väg till ' + url.href);
};
process.on('exit', () => { if (plan.log) writeFileSync(plan.log, JSON.stringify(seen)); });
`;

/** A copy of the client in a temporary folder (base/repo), its rules, and the make-believe net beside it. */
async function copy(t: After) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'hamta-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const root = path.join(base, 'repo');
  for (const file of CLIENT) {
    if (!existsSync(path.join(REPO, file))) continue;
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await copyFile(path.join(REPO, file), path.join(root, file));
  }
  await writeFile(path.join(root, 'package.json'), '{ "type": "module" }\n');
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify(POLICY));
  await writeFile(path.join(base, 'natet.mjs'), NET);
  return { base, root, script: path.join(root, 'filmen/runway-api.ts') };
}
/** The environment of a run: no key of this computer's, a made-up one, and nothing of Git's. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(?:RUNWAY|GIT_)/i.test(k)));
type Plan = { account?: 'casino' | 'scoutgaming'; balance?: number; tasks?: Record<string, unknown>; files?: Record<string, string | null>; upload?: unknown; accept?: string[]; calls?: string[] };
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
let runs = 0;
/** One run of the command, node <script> <args>, from the folder the script's repo is in; what the net was asked comes back too. */
function run(base: string, script: string, args: string[], plan: Plan = {}) {
  const log = path.join(base, `natet-${++runs}.json`);
  const r = spawnSync(process.execPath, ['--import', pathToFileURL(path.join(base, 'natet.mjs')).href, script, ...args], {
    cwd: path.resolve(script, '../..'), encoding: 'utf8', timeout: 60_000, windowsHide: true,
    env: { ...ENV, RUNWAY_API_KEY: 'påhittad-nyckel-som-inte-finns', FALSKT_NAT: JSON.stringify({ ...plan, log }) },
  });
  const asked: string[] = existsSync(log) ? JSON.parse(readFileSync(log, 'utf8')) : [];
  return { code: r.status, out: r.stdout ?? '', err: r.stderr ?? '', asked };
}
/** A ledger with these calls in it, as the client wrote them when they were placed (now, today). */
async function ledgerWith(root: string, ...rows: Row[]) {
  await mkdir(path.dirname(path.join(root, API_LEDGER)), { recursive: true });
  await writeFile(path.join(root, API_LEDGER), JSON.stringify({ about: 'prov', pot: 'prov', orders: rows }, null, 2));
}
const placed = (name: string, more: Record<string, unknown> = {}): Row => ({ name, what: 'prov', endpoint: '/v1/text_to_image', body: { model: 'prov-modell' }, expectCredits: 100, files: {}, requestedAt: new Date().toISOString(), balanceBefore: 1000, taskId: `task-${name}`, status: 'LAGD', ...more });
const rowsOf = async (root: string) => ((await readLedger(root)) as { orders: Row[] }).orders;
const today = () => dayOf(new Date().toISOString());
/** No stack trace: the command ends in words ([RÖD] …), not in a crash. */
const inWords = (err: string) => /^\[RÖD\] /m.test(err) && !/^\s+at /m.test(err) && !/TypeError|SyntaxError/.test(err);

// Påstående 1. Kostnaden räknades som saldot före anropet minus saldot när det hämtas, upp till 25 minuter senare: andra
// anrop under tiden räknades in, en påfyllning gjorde den för låg eller negativ, och en negativ kostnad gör att liggaren
// inte går att räkna dygnet ur, så att alla agenters anrop vägras.
test('collect writes what Runway says the task drew, or no cost at all: never the difference of the balance', async (t) => {
  const { base, root, script } = await copy(t);
  const file = 'https://leverans.test/a.png', done = { status: 'SUCCEEDED', output: [file] };
  await ledgerWith(root, placed('prov-pafylld'), placed('prov-billig'), placed('prov-runway'), placed('prov-skattad'), placed('prov-minus'), placed('prov-halv'));
  // Jakob has filled the pot (1 000 before, 5 000 now): the difference would be −4 000.
  const a = run(base, script, ['collect', 'prov-pafylld', 'ut/a.png'], { balance: 5000, tasks: { 'task-prov-pafylld': done }, files: { [file]: 'bild' } });
  assert.equal(a.code, 0, a.err);
  // He filled it with 50 after the call drew 100: the difference would be 50, less than the call cost.
  assert.equal(run(base, script, ['collect', 'prov-billig', 'ut/b.png'], { balance: 950, tasks: { 'task-prov-billig': done }, files: { [file]: 'bild' } }).code, 0);
  // Runway says what it drew: that is the cost. An estimate, or a number that is no number of credits, is none.
  for (const [name, said] of [['prov-runway', { cost: { credits: 71 } }], ['prov-skattad', { estimatedCost: { credits: 3 } }], ['prov-minus', { cost: { credits: -5 } }], ['prov-halv', { cost: { credits: 0.85 } }]] as const)
    assert.equal(run(base, script, ['collect', name, `ut/${name}.png`], { balance: 900, tasks: { [`task-${name}`]: { ...done, ...said } }, files: { [file]: 'bild' } }).code, 0, name);
  const rows = await rowsOf(root), by = Object.fromEntries(rows.map((r) => [r.name, r]));
  assert.deepEqual(rows.map((r) => [r.name, r.status, r.cost]), [['prov-pafylld', 'HÄMTAD', undefined], ['prov-billig', 'HÄMTAD', undefined], ['prov-runway', 'HÄMTAD', 71], ['prov-skattad', 'HÄMTAD', undefined], ['prov-minus', 'HÄMTAD', undefined], ['prov-halv', 'HÄMTAD', undefined]]);
  assert.equal(by['prov-pafylld'].balanceAfter, 5000, 'the balance at the collect is kept as the newest known');
  // The day can be counted, and every call counts at the price it was placed at: Runway's own 71 is what it drew and
  // stands in the ledger, but the day never counts a call under the price the cap let it through at.
  const calls = callsOf(await readLedger(root));
  assert.ok(calls, 'every row of the ledger is a call the agents\' day can be counted from');
  assert.equal(agentSpentOn(calls, today()), 6 * 100);
  assert.equal(readFileSync(path.join(root, 'ut/a.png'), 'utf8'), 'bild');
});

// Påstående 3. collect kraschade om Runway sade att uppdraget var klart men inte gav någon fil.
test('a task Runway calls done but that gives no file to fetch is written in the ledger, and collect ends in words', async (t) => {
  const { base, root, script } = await copy(t);
  const answers: [string, unknown][] = [['ingen', { status: 'SUCCEEDED' }], ['tom', { status: 'SUCCEEDED', output: [] }], ['tal', { status: 'SUCCEEDED', output: [42] }],
    ['lokal', { status: 'SUCCEEDED', output: ['http://127.0.0.1:4319/api/x'] }], ['fil', { status: 'SUCCEEDED', output: ['file:///C:/x.png'] }]];
  await ledgerWith(root, ...answers.map(([n]) => placed(`prov-${n}`)));
  for (const [n, task] of answers) {
    const r = run(base, script, ['collect', `prov-${n}`, `ut/${n}.png`], { tasks: { [`task-prov-${n}`]: task } });
    assert.equal(r.code, 1, n);
    assert.ok(inWords(r.err), `${n}: ${r.err}`);
    assert.match(r.err, /ingen fil att hämta/, n);
    assert.deepEqual(r.asked.filter((a) => !a.includes('api.dev.runwayml.com')), [], `${n}: no address but Runway's own is asked`);
    assert.equal(existsSync(path.join(root, `ut/${n}.png`)), false);
  }
  // Each stands in the ledger as ended with nothing fetched, and counts in the agents' day: the task may have been paid.
  const rows = await rowsOf(root);
  for (const r of rows) {
    assert.equal(r.status, 'MISSLYCKAD', r.name);
    assert.match(String(r.failure), /ingen fil att hämta/, r.name);
    assert.equal(r.error, undefined, `${r.name}: no error, so it counts`);
    assert.ok(r.finishedAt, r.name);
  }
  assert.equal(agentSpentOn(callsOf(await readLedger(root))!, today()), 100 * answers.length);
  // A file that could not be fetched (500) leaves the entry as it was, for another collect.
  await ledgerWith(root, placed('prov-senare'));
  const later = run(base, script, ['collect', 'prov-senare', 'ut/senare.png'], { tasks: { 'task-prov-senare': { status: 'SUCCEEDED', output: ['https://leverans.test/s.png'] } }, files: { 'https://leverans.test/s.png': null } });
  assert.equal(later.code, 1);
  assert.ok(inWords(later.err), later.err);
  assert.deepEqual((await rowsOf(root)).map((r) => [r.name, r.status, r.finishedAt]), [['prov-senare', 'LAGD', undefined]]);
  // One address of several that is no https address: nothing is fetched from any of them.
  await ledgerWith(root, placed('prov-blandat'));
  const mixed = run(base, script, ['collect', 'prov-blandat', 'ut/blandat.png'], { tasks: { 'task-prov-blandat': { status: 'SUCCEEDED', output: ['https://leverans.test/a.png', 'http://127.0.0.1:4319/api/x'] } }, files: { 'https://leverans.test/a.png': 'bild' } });
  assert.equal(mixed.code, 1);
  assert.deepEqual(mixed.asked.filter((a) => !a.includes('api.dev.runwayml.com')), []);
});

// Egna fynd: ett anrop med outputCount betalar för varje bild eller film, och collect sparade bara den första. Nu sparas
// varje leverans, den första där kommandot säger och de andra bredvid den.
test('collect saves every output a call paid for, the first where it is told and the others beside it', async (t) => {
  const { base, root, script } = await copy(t);
  const out = ['https://leverans.test/1.png', 'https://leverans.test/2.png', 'https://leverans.test/3.png'];
  await ledgerWith(root, placed('prov-tre', { body: { model: 'prov-modell', outputCount: 3 }, expectCredits: 300 }));
  const r = run(base, script, ['collect', 'prov-tre', 'ut/tre.png'], { tasks: { 'task-prov-tre': { status: 'SUCCEEDED', output: out } }, files: Object.fromEntries(out.map((u, i) => [u, `bild ${i + 1}`])) });
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(['ut/tre.png', 'ut/tre-2.png', 'ut/tre-3.png'].map((f) => readFileSync(path.join(root, f), 'utf8')), ['bild 1', 'bild 2', 'bild 3']);
  const [row] = await rowsOf(root);
  assert.equal(row.status, 'HÄMTAD');
  assert.equal((row.delivery as { path: string }).path, 'ut/tre.png');
  assert.deepEqual((row.deliveries as { path: string }[]).map((d) => d.path.replaceAll('\\', '/')), ['ut/tre.png', 'ut/tre-2.png', 'ut/tre-3.png']);
  // No signed address is printed or written.
  for (const u of out) { assert.equal(r.out.includes(u), false); assert.equal(JSON.stringify(row).includes(u), false); }
});

// Påstående 4. task kraschade med en stackspårning när liggaren inte gick att läsa, och på ett svar som inte är ett uppdrag.
test('task and collect with a ledger nobody can read, or an answer that is no task: an error in words, never a crash', async (t) => {
  const { base, root, script } = await copy(t);
  for (const text of ['{ "orders": [ halvskriven', '{ "orders": 5 }', '[1, 2]', '{ "orders": [null] }']) {
    await mkdir(path.dirname(path.join(root, API_LEDGER)), { recursive: true });
    await writeFile(path.join(root, API_LEDGER), text);
    for (const args of [['task', 'prov-x'], ['collect', 'prov-x', 'ut/x.png']]) {
      const r = run(base, script, args);
      assert.equal(r.code, 1, `${args[0]} ${text}`);
      assert.ok(inWords(r.err), `${args[0]} ${text}: ${r.err}`);
      assert.match(r.err, /Liggaren går inte att läsa/, `${args[0]} ${text}`);
      assert.deepEqual(r.asked, [], 'nothing is asked of Runway');
    }
  }
  // Runway answers the question about the task with something that is no task (null, a list): the state is unknown, said as such.
  await ledgerWith(root, placed('prov-y'), placed('prov-z'));
  for (const [name, answer] of [['prov-y', null], ['prov-z', [1, 2]]] as const) {
    const r = run(base, script, ['task', name], { tasks: { [`task-${name}`]: answer } });
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /"status":null/, name);
  }
});

test('två konton använder egna nycklar och uppladdningar och delar ordernamn och kvitton', async (t) => {
  const { base, root, script } = await copy(t);
  const scout = ['--profil', 'scoutgaming'], keyFile = path.join(root, 'filmen/.env.scoutgaming');
  await writeFile(keyFile, 'RUNWAY_API_KEY=\n');
  const empty = run(base, script, [...scout, 'org']);
  assert.equal(empty.code, 1);
  assert.match(empty.err, /Scoutgamings nyckel saknas/);
  assert.deepEqual(empty.asked, []);
  await writeFile(keyFile, 'RUNWAY_API_KEY=scout-test\n');
  for (const [prefix, account] of [[scout, 'scoutgaming'], [[], 'casino']] as const) {
    const balance = run(base, script, [...prefix, 'org'], { account, balance: 240 });
    assert.equal(JSON.parse(balance.out).creditBalance, 240);
  }
  // Den andra nyckeln kan också stå med sitt eget namn i nyckelfilen bredvid den första (där han lade den).
  await writeFile(keyFile, 'RUNWAY_API_KEY=\n');
  await writeFile(path.join(root, '.env.local'), 'RUNWAY_API_KEY_ANDRA=scout-test\n');
  assert.equal(JSON.parse(run(base, script, [...scout, 'org'], { account: 'scoutgaming', balance: 91 }).out).creditBalance, 91, 'RUNWAY_API_KEY_ANDRA i nyckelfilen');
  assert.equal(JSON.parse(run(base, script, ['org'], { account: 'casino', balance: 240 }).out).creditBalance, 240, 'och första kontot har kvar sin egen nyckel');
  await writeFile(path.join(root, '.env.local'), '');
  await writeFile(keyFile, 'RUNWAY_API_KEY=scout-test\n');
  // Kontot som används när inget nämns står i fullmakten (profile): hans byte är ett ord där, och --profil går före.
  const fullmakt = path.join(root, 'filmen/fullmakt.json');
  await writeFile(fullmakt, JSON.stringify({ ...POLICY, profile: 'scoutgaming' }));
  assert.equal(JSON.parse(run(base, script, ['org'], { account: 'scoutgaming', balance: 77 }).out).creditBalance, 77, 'utan --profil: fullmaktens konto');
  assert.equal(JSON.parse(run(base, script, ['--profil', 'casino', 'org'], { account: 'casino', balance: 55 }).out).creditBalance, 55, '--profil går före');
  await writeFile(fullmakt, JSON.stringify({ ...POLICY, profile: 'annat' }));
  const okant = run(base, script, ['org'], { account: 'casino', balance: 1 });
  assert.equal(okant.code, 1);
  assert.match(okant.err, /profile i filmen\/fullmakt\.json ska vara casino eller scoutgaming/);
  assert.deepEqual(okant.asked, [], 'ett okänt konto skickar ingenting');
  await writeFile(fullmakt, JSON.stringify(POLICY));

  await mkdir(path.join(root, 'domen/prov/p'), { recursive: true });
  await writeFile(path.join(root, 'domen/prov/p/a.png'), PNG);
  const callFile = path.join(root, 'anrop.json'), url = 'https://uppladdning.test/bild';
  const descriptor = (name: string) => ({ name, what: 'prov', endpoint: '/v1/text_to_image', expectCredits: 100,
    body: { model: 'prov-modell', referenceImages: [{ uri: '$file:domen/prov/p/a.png' }] } });
  for (const [i, account] of (['casino', 'scoutgaming', 'scoutgaming', 'casino'] as const).entries()) {
    await writeFile(callFile, JSON.stringify(descriptor('prov-' + i)));
    const args = [...(account === 'scoutgaming' ? scout : []), 'place', callFile];
    const placed = run(base, script, args, { account, calls: ['/v1/text_to_image'], accept: [url],
      upload: { uploadUrl: url, fields: {}, runwayUri: 'runway://' + account } });
    assert.equal(placed.code, 0, placed.err);
    assert.equal(placed.asked.filter(a => a.includes('/v1/uploads ')).length, i < 2 ? 1 : 0);
    assert.ok(placed.asked.some(a => a.includes('/v1/text_to_image ') && a.includes('runway://' + account)));
  }
  await writeFile(callFile, JSON.stringify(descriptor('prov-1')));
  const duplicate = run(base, script, ['place', callFile]);
  assert.match(duplicate.err, /redan i liggaren/);
  assert.deepEqual(duplicate.asked, []);
  const state = { account: 'scoutgaming', tasks: { 'task-lagd': { status: 'SUCCEEDED', output: [url] } }, files: { [url]: 'filmen' } } as const;
  const wrong = run(base, script, ['--profil', 'casino', 'task', 'prov-1'], state);
  assert.match(wrong.err, /hör till profilen scoutgaming/);
  assert.deepEqual(wrong.asked, []);
  const active = run(base, script, ['task', 'prov-1'], state);
  assert.equal(JSON.parse(active.out).status, 'SUCCEEDED');
  const saved = run(base, script, ['collect', 'prov-1', 'ut/film.mp4'], state);
  assert.equal(saved.code, 0, saved.err);
  assert.equal(readFileSync(path.join(root, 'ut/film.mp4'), 'utf8'), 'filmen');
});

// Egna fynd: klienten litade på Runways svar när en fil laddades upp. Utan runway://-adress i svaret gick anropet ändå,
// med bilden borta ur det; en annan adress gick med i anropet; och filen skickades dit svaret sade, också utan https.
test('an upload Runway answers wrongly places no call: no picture goes missing from it, and no file goes to an address that is not https', async (t) => {
  const { base, root, script } = await copy(t);
  await mkdir(path.join(root, 'domen/prov/p'), { recursive: true });
  await writeFile(path.join(root, 'domen/prov/p/a.png'), PNG);
  await writeFile(path.join(root, 'filmen/fullmakt.json'), JSON.stringify({ ...POLICY, prices: [...POLICY.prices, { model: 'bild', perImage: 6, perReferenceImage: 1, source: 'prov' }] }));
  const call = (name: string) => ({ name, what: 'prov', endpoint: '/v1/text_to_image', body: { model: 'bild', promptText: 'T', referenceImages: [{ uri: '$file:domen/prov/p/a.png', tag: 'a' }] }, expectCredits: 7 });
  const net = (upload: unknown): Plan => ({ upload, accept: ['https://uppladdning.test/x', 'http://127.0.0.1:4319/x'], calls: ['/v1/text_to_image'] });
  for (const [n, upload] of [['utan-adress', { uploadUrl: 'https://uppladdning.test/x', fields: { key: 'k' } }], ['annan-adress', { uploadUrl: 'https://uppladdning.test/x', fields: { key: 'k' }, runwayUri: 'https://annan.test/a.png' }],
    ['http', { uploadUrl: 'http://127.0.0.1:4319/x', fields: { key: 'k' }, runwayUri: 'runway://a' }], ['falten', { uploadUrl: 'https://uppladdning.test/x', fields: 'k', runwayUri: 'runway://a' }]] as const) {
    await writeFile(path.join(root, `anrop-${n}.json`), JSON.stringify(call(`prov-${n}`)));
    const r = run(base, script, ['place', `anrop-${n}.json`], net(upload));
    assert.equal(r.code, 1, `${n}: ${r.out}`);
    assert.ok(inWords(r.err), `${n}: ${r.err}`);
    assert.match(r.err, /Filerna gick inte att ladda upp/, n);
    assert.deepEqual(r.asked.filter((a) => a.startsWith('POST https://api.dev.runwayml.com/v1/text_to_image')), [], `${n}: no call went`);
    assert.deepEqual(r.asked.filter((a) => a.startsWith('POST http://')), [], `${n}: nothing went to an address that is not https`);
  }
  assert.equal(await readLedger(root), null, 'no call stands in the ledger');
  // A right answer: the picture goes as Runway's own address, the call goes once, and no question that carries the key
  // follows a redirect anywhere.
  await writeFile(path.join(root, 'anrop-ratt.json'), JSON.stringify(call('prov-ratt')));
  const ok = run(base, script, ['place', 'anrop-ratt.json'], net({ uploadUrl: 'https://uppladdning.test/x', fields: { key: 'k' }, runwayUri: 'runway://bild-a' }));
  assert.equal(ok.code, 0, ok.err);
  const sent = ok.asked.filter((a) => a.startsWith('POST https://api.dev.runwayml.com/v1/text_to_image'));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /"referenceImages":\[\{"uri":"runway:\/\/bild-a","tag":"a"\}\]/);
  const withKey = ok.asked.filter((a) => a.includes(' nyckel '));
  assert.deepEqual([withKey.length, withKey.filter((a) => a.includes('redirect=error')).length], [4, 4], withKey.join('\n'));
});

// Påstående 2. Kommandot jämförde sin egen sökväg med den som skrevs: genom en länk (en junction, en länkad mapp) blev de
// olika, och place, collect och task gjorde ingenting, utan ett ord.
test('the command does what it says also when the repo is reached through a link', async (t) => {
  const { base, root } = await copy(t);
  const via = path.join(base, 'via');
  await symlink(root, via, 'junction');
  const r = run(base, path.join(via, 'filmen/runway-api.ts'), []);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^org \| place <call\.json>/m);
  // and a command through the link reaches the same ledger as one in the repo itself
  await ledgerWith(root, placed('prov-lank'));
  const task = run(base, path.join(via, 'filmen/runway-api.ts'), ['task', 'prov-lank'], { tasks: { 'task-prov-lank': { status: 'RUNNING', progress: 0.5 } } });
  assert.equal(task.code, 0, task.err);
  assert.match(task.out, /"status":"RUNNING"/);
});
