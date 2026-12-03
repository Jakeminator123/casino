// Skyddar: det som lämnar datorn och pengarna när klippen görs på en hyrd maskin (filmen/klipp-runpod.ts). Bara lite
// text går, aldrig en fil: till RunPod beställningen med tre värden i miljön, till maskinen uppdraget med id och namnen på
// filerna den ska skicka hem. En commit som GitHub inte har vägras innan något frågas. --torr hyr inget och skriver ingen
// rad i liggarna. En maskin i taget, vilket verktyg som än hyrde den, och taken (timpriset, körningens och dygnets).
// Maskinen förstörs när jobbet faller, när hämtningen faller, när tiden tar slut och vid sin tidpunkt (vakten). En fil
// vars sha256 inte är manifestets flyttas inte in, en fil vars nyckel redan säger samma sak ersätts inte, och en nyckel
// som inte stämmer med registret här flyttas inte in. Allt mot ett låtsaskonto och maskinens riktiga tjänst
// (filmen/klipp-runpod-maskin.ts) här på datorn med låtsasarbetare: inget anrop lämnar datorn, och nyckeln är påhittad.
// Run: node --test filmen/tester/klipp-runpod.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import type {Server} from 'node:http';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {BOOT, flyttaIn, kor, type Git} from '../klipp-runpod.ts';
import {FIL, HEADER, forstorSig, lasUtskrift, tjanst, type Satt} from '../klipp-runpod-maskin.ts';
import {MACHINES, book, timing, useCheckout, vakt, type Machine} from '../runpod.ts';
import {filnamn, nyckel} from '../klipp.ts';

type T = {after(fn: () => void | Promise<void>): void};
timing.sleep = ms => new Promise(r => setTimeout(r, Math.min(ms, 5)));
const KEY = 'made-up-runpod-key-0123456789', SHA = 'c0ffee'.padEnd(40, '0');
const sum = (t: string | Buffer) => createHash('sha256').update(t).digest('hex');
const ORIGINAL: Record<string, string> = {o1: 'originalet ett', o2: 'originalet två'};
type Rad = {slag: string; id: string; original?: string; rutor?: [number, number]; fps?: number; sha256?: string; fil?: string};
const RADER: Rad[] = [
  {slag: 'original', id: 'o1', fil: 'filmen/bibliotek/test-person/plats4/o1.mp4', sha256: sum(ORIGINAL.o1), fps: 24},
  {slag: 'original', id: 'o2', fil: 'filmen/bibliotek/test-person/plats4/o2.mp4', sha256: sum(ORIGINAL.o2), fps: 24},
  {slag: 'klipp', id: 'o1/a', original: 'o1', rutor: [0, 10], fps: 24},
  {slag: 'klipp', id: 'o1/b', original: 'o1', rutor: [10, 30], fps: 24},
  {slag: 'klipp', id: 'o2/c', original: 'o2', rutor: [0, 40], fps: 24},
];
const IDS = ['o1/a', 'o1/b', 'o2/c'];
const keyText = (rader: Rad[], id: string) => {
  const r = rader.find(x => x.id === id)!, o = rader.find(x => x.id === r.original)!;
  return `${JSON.stringify({...nyckel({rutor: r.rutor!, fps: r.fps!}, o.sha256!), blev: {rutor: r.rutor![1] - r.rutor![0] + 1, bild: [1280, 720]}})}\n`;
};

/** A made-up checkout: the key file with a made-up key, and the register of test-person from plats4. */
function checkout(t: T) {
  const base = mkdtempSync(path.join(tmpdir(), 'klipp-runpod-')), root = path.join(base, 'casino');
  t.after(() => rmSync(base, {recursive: true, force: true}));
  const put = (rel: string, text: string) => { const f = path.join(root, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, text); return f; };
  put('.env.local', `RUNPOD_API_KEY=${KEY}\n`);
  put('filmen/fullmakt.json', JSON.stringify({runpod: {enabled: true, maxPerHour: 0.75}}));
  put('filmen/bibliotek/test-person/plats4.json', JSON.stringify({rader: RADER}));
  useCheckout(root);
  return {root, put, klipp: path.join(root, 'filmen/klipp/test-person/plats4')};
}
const git = (over: Partial<Git> = {}): Git => ({fetch() {}, commit: () => SHA, onGitHub: () => true, changed: () => [], url: () => 'git@github.com:Jakeminator123/casino.git', ...over});
/** Every line said, while the test runs. */
function said(t: T) {
  const lines: string[] = [], log = console.log;
  console.log = (...a: unknown[]) => { lines.push(a.join(' ')); };
  t.after(() => { console.log = log; });
  return lines;
}
const ledger = (file: string): Machine[] => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).pods : [];

type Opts = {cpus?: unknown[]; gpus?: unknown[]; pods?: unknown[]; foll?: boolean; hang?: string; cut?: boolean; corrupt?: string; rader?: Rad[]};
const CPU = {id: 'cpu3c', name: 'Compute-Optimized', group: 'Gen 3', vcpu: {min: 2, max: 32}, ramGbPerVcpu: 2, maxContainerDiskGbPerVcpu: 10, price: {securePerVcpu: 0.03, serverlessPerVcpu: 0.02}, availability: 'HIGH'};
/**
 * A made-up RunPod account, and the machine's real service started here when the account makes a machine, with a
 * made-up setup and made-up workers that write a clip and its key per id as klipp.ts does (from opts.rader: the
 * commit's register). Every call is kept; a call to any other place fails the test.
 */
function world(t: T, opts: Opts = {}) {
  const real = globalThis.fetch, calls: {method: string; route: string; body: any}[] = [], machine: {method: string; route: string; body: any}[] = [];
  const pods = new Map<string, any>((opts.pods ?? []).map((p: any) => [p.id, p]));
  const work = mkdtempSync(path.join(tmpdir(), 'klipp-runpod-maskin-'));
  let server: Server | null = null, port = 0, release = () => {};
  const hung = new Promise<void>(r => { release = r; });
  t.after(async () => { globalThis.fetch = real; release(); server?.closeAllConnections(); await new Promise(r => server ? server.close(() => r(null)) : r(null)); rmSync(work, {recursive: true, force: true}); });
  const rader = opts.rader ?? RADER;
  const satt: Satt = {
    setup: async logg => { if (opts.foll) throw new Error('apt-get install gick inte'); logg('låtsasmaskinen'); },
    arbetskopia: async nr => { const d = path.join(work, `a${nr}`); mkdirSync(d, {recursive: true}); return d; },
    kor: async (mapp, args, rad) => {
      const [person, kamera, ...rest] = args, v = rest.indexOf('--variant'), ider = v >= 0 ? rest.slice(0, v) : rest;
      const dir = path.join(mapp, 'filmen/klipp', person, kamera);
      mkdirSync(dir, {recursive: true});
      for (const id of ider) {
        if (id === opts.hang) await hung;
        const fil = filnamn(id);
        writeFileSync(path.join(dir, fil), `klippet ${id} gjort på maskinen`);
        writeFileSync(path.join(dir, `${fil}.nyckel`), keyText(rader, id));
        rad(`gjord  ${fil}  (11 rutor, 0,1 s)\n`);
      }
      return 0;
    },
  };
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input)), method = init?.method ?? 'GET', body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const answer = (status: number, data: unknown) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json'}});
    if (url.host === 'api.runpod.io') {
      const route = url.pathname.replace(/^\/v2/, '');
      calls.push({method, route: route + url.search, body});
      assert.equal((init?.headers as Record<string, string>).Authorization, `Bearer ${KEY}`, 'the made-up key, nothing else');
      if (method === 'GET' && route === '/billing/balance') return answer(200, {balanceAmount: 10});
      if (method === 'GET' && route === '/billing/pods') return answer(200, {metadata: {totals: {totalAmount: 0.01}}});
      if (method === 'GET' && route === '/pods') return answer(200, {pods: [...pods.values()]});
      if (method === 'GET' && route === '/catalog/cpus') return answer(200, {cpus: opts.cpus ?? [CPU]});
      if (method === 'GET' && route === '/catalog/gpus') return answer(200, {gpus: opts.gpus ?? []});
      if (method === 'POST' && route === '/pods') {
        const id = `pod-${pods.size + 1}`, cost = body.cpu ? 16 * 0.03 : 0.22;
        pods.set(id, {id, name: body.name, status: 'RUNNING', cost, cloud: body.cloud});
        server = await tjanst(body.env.KLIPP_SECRET, satt, 0, '127.0.0.1');
        port = (server.address() as {port: number}).port;
        return answer(201, {id, name: body.name, status: 'PROVISIONING', cost});
      }
      const one = /^\/pods\/([^/]+)$/.exec(route), pod = one && pods.get(one[1]);
      if (one && method === 'GET') return pod ? answer(200, pod) : answer(404, {title: 'Not Found'});
      if (one && method === 'DELETE') { if (pod) pod.status = 'TERMINATED'; return answer(pod ? 200 : 404, {}); }
      return answer(404, {title: 'Not Found'});
    }
    const proxy = /^(pod-\d+)-8000\.proxy\.runpod\.net$/.exec(url.host);
    if (proxy) {
      machine.push({method, route: url.pathname, body});
      if (!server || pods.get(proxy[1])?.status !== 'RUNNING') return new Response('ingen maskin', {status: 502});
      const r = await real(`http://127.0.0.1:${port}${url.pathname}${url.search}`, init);
      if (url.pathname === '/arkiv' && opts.cut) { await r.arrayBuffer(); return new Response(new Uint8Array(0), {status: 200}); }
      if (url.pathname === '/arkiv' && opts.corrupt && body.namn[0] === opts.corrupt) { const b = Buffer.from(await r.arrayBuffer()); b[0] ^= 0xff; return new Response(b, {status: 200}); }
      return r;
    }
    throw new Error(`inget nät i testet: ${url}`);
  }) as typeof fetch;
  return {calls, machine, pods};
}
const DEPS = {git: git(), guard: () => {}, poll: 1};
const posts = (w: ReturnType<typeof world>) => w.calls.filter(c => c.method === 'POST');

test('only a little text leaves: the order with three values, the job with ids, and the names of the files; the clips come home and the machine goes', async t => {
  const c = checkout(t), w = world(t);
  said(t);
  const run = await kor(['test-person', 'plats4', '--arbetare', '2'], c.root, DEPS);
  assert.ok(run);
  // RunPod: one order, with the order's fields only
  assert.equal(posts(w).length, 1);
  const b = posts(w)[0].body;
  assert.deepEqual(Object.keys(b).sort(), ['cloud', 'cmd', 'cpu', 'disk', 'entrypoint', 'env', 'image', 'name', 'ports']);
  assert.deepEqual(b.cpu, {id: 'cpu3c', vcpuCount: 16});
  assert.deepEqual(Object.keys(b.env).sort(), ['KLIPP_COMMIT', 'KLIPP_LEVER_S', 'KLIPP_REPO', 'KLIPP_SECRET']);
  // the machine is told how long it may live (whole seconds, within the folder's 240 minutes), and its start command begins
  // with a clock of its own that destroys the pod then, with the pod's own id and key: nothing of ours
  assert.match(b.env.KLIPP_LEVER_S, /^\d+$/);
  assert.ok(Number(b.env.KLIPP_LEVER_S) >= 60 && Number(b.env.KLIPP_LEVER_S) <= 240 * 60, b.env.KLIPP_LEVER_S);
  assert.match(BOOT.split('\n')[1], /^\( sleep "\$\{KLIPP_LEVER_S:-14400\}"; curl .* -X DELETE "https:\/\/api\.runpod\.io\/v2\/pods\/\$RUNPOD_POD_ID" -H "Authorization: Bearer \$RUNPOD_API_KEY" \) >\/dev\/null 2>&1 &$/);
  assert.equal(JSON.stringify(b).includes(KEY), false, 'this computer\'s key is not in the order');
  assert.equal(b.env.KLIPP_COMMIT, SHA);
  assert.equal(b.env.KLIPP_REPO, 'https://github.com/Jakeminator123/casino.git');
  assert.match(b.env.KLIPP_SECRET, /^[0-9a-f]{48}$/);
  assert.deepEqual([b.entrypoint, b.cmd], [['bash', '-c'], [BOOT]]);
  assert.ok(w.calls.filter(x => x.method !== 'POST').every(x => x.body === undefined), 'every other call to RunPod has no body');
  // The machine: the job, and the names of the files it is to send home; nothing else carries anything
  const sent = w.machine.filter(x => x.body !== undefined);
  assert.deepEqual([...new Set(sent.map(x => x.route))].sort(), ['/arkiv', '/start']);
  assert.ok(w.machine.every(x => ['GET', 'POST'].includes(x.method)), 'no upload');
  const start = sent.find(x => x.route === '/start')!.body;
  assert.deepEqual(Object.keys(start).sort(), ['arbetare', 'kamera', 'person', 'variant']);
  assert.deepEqual([start.person, start.kamera, start.variant], ['test-person', 'plats4', null]);
  assert.deepEqual(start.arbetare.flat().sort(), IDS);
  assert.ok(start.arbetare.some((l: string[]) => l.includes('o1/a') && l.includes('o1/b')), 'the clips of one original with one worker');
  for (const a of sent.filter(x => x.route === '/arkiv')) {
    assert.deepEqual(Object.keys(a.body), ['namn']);
    assert.ok(a.body.namn.every((n: string) => FIL.test(n)));
  }
  const everything = JSON.stringify([...w.calls, ...w.machine].map(x => x.body));
  assert.ok(!everything.includes(ORIGINAL.o1) && !everything.includes('"slag"') && !everything.includes(KEY), 'no file and no key goes');
  // Home: each clip and its key in the clip folder, the machine destroyed and closed in both ledgers
  for (const id of IDS) {
    assert.equal(readFileSync(path.join(c.klipp, filnamn(id)), 'utf8'), `klippet ${id} gjort på maskinen`);
    assert.equal(readFileSync(path.join(c.klipp, `${filnamn(id)}.nyckel`), 'utf8'), keyText(RADER, id));
  }
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
  const [own] = ledger(path.join(run.ut, 'liggare.json')), [all] = ledger(path.join(c.root, MACHINES));
  assert.ok(own.ended && all.ended && own.how === 'klar' && all.ut === path.resolve(run.ut));
});

test('a commit GitHub does not have is refused, and so is a machine service that is not the commit\'s, before RunPod is asked anything', async t => {
  const c = checkout(t), w = world(t);
  said(t);
  await assert.rejects(kor(['test-person', 'plats4'], c.root, {...DEPS, git: git({onGitHub: () => false})}), /GitHub har inte commit c0ffee00/);
  await assert.rejects(kor(['test-person', 'plats4'], c.root, {...DEPS, git: git({changed: (_, paths) => paths.filter(p => p === 'filmen/klipp-runpod-maskin.ts')})}), /tala samma språk/);
  await assert.rejects(kor(['test-person', 'plats4'], c.root, {...DEPS, git: git({url: () => 'https://gitlab.com/someone/casino.git'})}), /inte ett repo på GitHub/);
  assert.equal(w.calls.length, 0);
});

test('files that differ here from the commit are said in words; --torr hires nothing and writes no ledger row', async t => {
  const c = checkout(t), w = world(t), lines = said(t);
  const run = await kor(['test-person', 'plats4', '--torr'], c.root, {...DEPS, git: git({changed: (_, paths) => paths.includes('filmen/efterarbete/') ? ['filmen/efterarbete/utan-liggande-kort.py'] : []})});
  assert.equal(run, null);
  assert.equal(posts(w).length, 0, 'no order');
  assert.deepEqual(ledger(path.join(c.root, MACHINES)), []);
  assert.ok(!existsSync(path.join(c.root, 'slask/filmen')) || readdirSync(path.join(c.root, 'slask/filmen')).length === 0, 'no run folder left');
  assert.ok(lines.some(l => l.startsWith('OBS:') && l.includes('filmen/efterarbete/utan-liggande-kort.py')));
  assert.ok(lines.some(l => l.startsWith('Valet: cpu3c 16 vCPU')) && lines.some(l => l.includes('Torrkörning')));
});

test('one machine at a time, whichever tool hired it: an open row of sam_runpod, or one of its machines up on the account, stops the run', async t => {
  const c = checkout(t);
  said(t);
  const sam = path.join(c.root, 'slask/dockan/sam/korning');
  mkdirSync(path.join(c.root, '.runtime/runpod'), {recursive: true});
  writeFileSync(path.join(c.root, MACHINES), JSON.stringify({about: 'prov', pods: [{id: 'sam-1', name: 'casino-sam-prov-1', gpu: 'RTX', cloud: 'COMMUNITY', perHour: 0.3, created: new Date().toISOString(), ut: sam}]}));
  const w = world(t, {pods: [{id: 'sam-2', name: 'casino-sam-prov-2', status: 'RUNNING'}]});
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /inte stängd.*sam-1/);
  writeFileSync(path.join(c.root, MACHINES), JSON.stringify({about: 'prov', pods: []}));
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /finns redan på kontot.*sam-2/);
  assert.equal(posts(w).length, 0);
});

test('the caps: a processor over the hourly price gives way to a card under it; none under it, too little left of the run\'s dollars, or the day\'s cap reached hires nothing', async t => {
  const c = checkout(t), lines = said(t);
  const card = {id: 'NVIDIA GeForce RTX 3090', manufacturer: 'NVIDIA', memory: 24, price: {community: 0.22, secure: 0.5}, availability: 'MEDIUM'};
  const w = world(t, {cpus: [{...CPU, price: {securePerVcpu: 0.04, serverlessPerVcpu: 0.03}}], gpus: [card]});
  await kor(['test-person', 'plats4', '--torr'], c.root, DEPS);
  assert.ok(lines.some(l => l.startsWith('Valet: NVIDIA GeForce RTX 3090, minst 16 vCPU (COMMUNITY)')), 'the card, at 0.22 and the disk');
  assert.ok(lines.some(l => l.includes('för dyra') && l.includes('cpu3c')), 'and the processor at 0.64 is said too dear');
  await assert.rejects(kor(['test-person', 'plats4', '--hogst-per-timme', '0.1'], c.root, DEPS), /Ingen maskin/);
  await assert.rejects(kor(['test-person', 'plats4', '--tak', '0.05'], c.root, DEPS), /Ingen maskin/);
  const today = new Date(Date.now() - 36e5).toISOString();
  mkdirSync(path.join(c.root, '.runtime/runpod'), {recursive: true});
  writeFileSync(path.join(c.root, MACHINES), JSON.stringify({about: 'prov', pods: [{id: 'i-dag', name: 'casino-klipp-1', gpu: 'cpu3c', cloud: 'SECURE', perHour: 0.5, created: today, ended: today, minutes: 60, usd: 50, how: 'klar', ut: 'x'}]}));
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /Dygnets tak/);
  assert.equal(posts(w).length, 0);
});

test('his switch: off, a dearer hour than his ceiling, or rules that cannot be read hire nothing, and RunPod is asked for no machine', async t => {
  const c = checkout(t), w = world(t);
  said(t);
  c.put('filmen/fullmakt.json', JSON.stringify({runpod: {enabled: false, maxPerHour: 0.75}}));
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /avstängda.*runpod\.enabled/);
  c.put('filmen/fullmakt.json', JSON.stringify({runpod: {enabled: true, maxPerHour: 0.75}}));
  await assert.rejects(kor(['test-person', 'plats4', '--hogst-per-timme', '2'], c.root, DEPS), /Taket per timme.*0\.75 USD.*högst 2/);
  for (const [text, why] of [['{}', /blocket runpod saknas/], ['{"runpod":{"enabled":"ja","maxPerHour":1}}', /true eller false/], ['{"runpod":{"enabled":true}}', /maxPerHour/], ['inte json', /ingen giltig JSON/]] as const) {
    c.put('filmen/fullmakt.json', text);
    await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), why);
  }
  rmSync(path.join(c.root, 'filmen/fullmakt.json'));
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /filen saknas/);
  assert.equal(posts(w).length, 0, 'no machine was ordered');
  assert.equal(ledger(path.join(c.root, MACHINES)).length, 0, 'and no row written');
});

test('the machine is destroyed when its setup fails, and the ledgers say so', async t => {
  const c = checkout(t), w = world(t, {foll: true});
  said(t);
  await assert.rejects(kor(['test-person', 'plats4'], c.root, DEPS), /gick inte att sätta upp: apt-get install gick inte/);
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
  const [row] = ledger(path.join(c.root, MACHINES));
  assert.ok(row.ended && row.how === 'föll');
});

test('the machine is destroyed when the download fails, and the report says what is missing', async t => {
  const c = checkout(t), w = world(t, {cut: true});
  said(t);
  const run = await kor(['test-person', 'plats4'], c.root, DEPS);
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
  const rapport = JSON.parse(readFileSync(path.join(run!.ut, 'rapport.json'), 'utf8'));
  assert.equal(rapport.hemma, 0);
  assert.deepEqual(rapport.inte.map((x: {fil: string; varfor: string}) => [x.fil, x.varfor]), IDS.map(id => [filnamn(id), 'kom inte hem']));
  assert.ok(!existsSync(c.klipp));
  assert.equal(ledger(path.join(c.root, MACHINES))[0].how, 'klar, men allt kom inte hem');
});

test('when the time is short the finished clips come home and the machine goes; at its deadline the guard destroys it', async t => {
  const c = checkout(t), w = world(t, {hang: 'o2/c'}), lines = said(t);
  // (a clock ten hours on: past the time the workers get)
  const run = await kor(['test-person', 'plats4', '--arbetare', '2'], c.root, {...DEPS, now: () => Date.now() + 10 * 36e5});
  assert.ok(lines.some(l => l.includes('Tiden räcker inte')));
  assert.ok(existsSync(path.join(c.klipp, filnamn('o1/a'))) && !existsSync(path.join(c.klipp, filnamn('o2/c'))));
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
  assert.ok(run);
  // The guard: a machine still up at its deadline is destroyed and closed in both ledgers.
  w.pods.set('pod-9', {id: 'pod-9', name: 'casino-klipp-9', status: 'RUNNING'});
  const out = path.join(c.root, 'slask/filmen/vakten');
  await book(c.root, out, {perHourMax: 0.6, minutesMax: 240, usdMax: 3}, async () => ({id: 'pod-9', name: 'casino-klipp-9', gpu: 'cpu3c 16 vCPU', cloud: 'SECURE', perHour: 0.49, created: new Date().toISOString()}));
  await vakt(out, 'pod-9', Date.now() + 50);
  assert.equal(w.pods.get('pod-9').status, 'TERMINATED');
  assert.equal(ledger(path.join(out, 'liggare.json'))[0].how, 'vakten');
  assert.equal(ledger(path.join(c.root, MACHINES)).find(m => m.id === 'pod-9')!.how, 'vakten');
});

test('a file whose sha256 is not the manifest\'s is not moved in, on the way home and after it', async t => {
  const c = checkout(t), w = world(t, {corrupt: filnamn('o1/a')});
  said(t);
  const run = await kor(['test-person', 'plats4'], c.root, DEPS);
  assert.ok(!existsSync(path.join(c.klipp, filnamn('o1/a'))), 'the corrupted file stays out');
  assert.ok(existsSync(path.join(c.klipp, filnamn('o1/b'))) && existsSync(path.join(c.klipp, filnamn('o2/c'))));
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
  assert.deepEqual(JSON.parse(readFileSync(path.join(run!.ut, 'rapport.json'), 'utf8')).inte, [{fil: filnamn('o1/a'), varfor: 'kom inte hem'}]);
  // A file changed in the run's folder after it came home.
  const out = path.join(c.root, 'slask/filmen/efterat'), hem = path.join(out, 'hem'), f = filnamn('o2/c');
  mkdirSync(hem, {recursive: true});
  writeFileSync(path.join(hem, f), 'klippet som kom hem'); writeFileSync(path.join(hem, `${f}.nyckel`), keyText(RADER, 'o2/c'));
  const manifest = [{namn: f, bytes: 19, sha256: sum('klippet som kom hem')}, {namn: `${f}.nyckel`, bytes: Buffer.byteLength(keyText(RADER, 'o2/c')), sha256: sum(keyText(RADER, 'o2/c'))}];
  writeFileSync(path.join(hem, f), 'ett annat klipp nu!');
  const svar = await flyttaIn(c.root, 'test-person', 'plats4', out, manifest);
  assert.deepEqual(svar.inte, [{fil: f, varfor: 'sha256 skiljer från manifestet'}]);
  assert.equal(readFileSync(path.join(c.klipp, f), 'utf8'), 'klippet o2/c gjort på maskinen', 'the one in the clip folder stays');
});

test('a file whose key already says the same is not replaced, one with another key is, and a key that does not fit the register here stays out', async t => {
  const c = checkout(t);
  // The commit's register had another frame rate for o2/c than the register here.
  const w = world(t, {rader: RADER.map(r => r.id === 'o2/c' ? {...r, fps: 25} : r)});
  said(t);
  const old = RADER.map(r => r.id === 'o1' ? {...r, sha256: sum('ett äldre original')} : r);
  c.put(`filmen/klipp/test-person/plats4/${filnamn('o1/a')}`, 'klippet här hemma');
  c.put(`filmen/klipp/test-person/plats4/${filnamn('o1/a')}.nyckel`, keyText(RADER, 'o1/a'));
  c.put(`filmen/klipp/test-person/plats4/${filnamn('o1/b')}`, 'ett klipp ur ett äldre original');
  c.put(`filmen/klipp/test-person/plats4/${filnamn('o1/b')}.nyckel`, keyText(old, 'o1/b'));
  const run = await kor(['test-person', 'plats4'], c.root, DEPS);
  const rapport = JSON.parse(readFileSync(path.join(run!.ut, 'rapport.json'), 'utf8'));
  assert.equal(readFileSync(path.join(c.klipp, filnamn('o1/a')), 'utf8'), 'klippet här hemma', 'the same key: left as it is');
  assert.equal(readFileSync(path.join(c.klipp, filnamn('o1/b')), 'utf8'), 'klippet o1/b gjort på maskinen', 'another key: replaced');
  assert.equal(readFileSync(path.join(c.klipp, `${filnamn('o1/b')}.nyckel`), 'utf8'), keyText(RADER, 'o1/b'));
  assert.ok(!existsSync(path.join(c.klipp, filnamn('o2/c'))), 'a key that does not fit the register here stays out');
  assert.deepEqual([rapport.fanns, rapport.in], [[filnamn('o1/a')], [filnamn('o1/b')]]);
  assert.match(rapport.inte[0].varfor, /stämmer inte med registret här/);
  assert.equal(w.pods.get('pod-1').status, 'TERMINATED');
});

test('the machine destroys itself when the one that hired it has been silent too long, and only then; a call with the secret counts, one without does not', async t => {
  const secret = 'f'.repeat(48);
  let clock = 0, destroyed = 0;
  const server = await tjanst(secret, {setup: async () => {}, arbetskopia: async () => '.', kor: async () => 0}, 0, '127.0.0.1',
    {tystMin: 30, forstor: async () => { destroyed++; }, nu: () => clock, varje: 10});
  t.after(async () => { await new Promise(r => server.close(() => r(null))); });
  const base = `http://127.0.0.1:${(server.address() as {port: number}).port}`, tick = () => new Promise(r => setTimeout(r, 40));
  clock = 29 * 60000; await tick();
  assert.equal(destroyed, 0, 'not before the silence is long enough');
  assert.equal((await fetch(`${base}/lage`, {headers: {[HEADER]: secret}})).status, 200);   // heard of at 29 minutes
  clock = 58 * 60000; await tick();
  assert.equal(destroyed, 0, 'the call with the secret started the silence anew');
  assert.equal((await fetch(`${base}/lage`, {headers: {[HEADER]: 'x'.repeat(48)}})).status, 403);   // a stranger at 58 minutes
  clock = 60 * 60000; await tick();
  assert.equal(destroyed, 1, 'thirty-one minutes after the last call with the secret: a call without it does not count');
  clock = 90 * 60000; await tick();
  assert.equal(destroyed, 1, 'once');
  // what it does then: one DELETE of its own pod, with the id and the key RunPod gave the pod, and nothing else
  const calls: {url: string; method?: string; auth?: string}[] = [];
  const fake = (async (url: string | URL | Request, init?: RequestInit) => { calls.push({url: String(url), method: init?.method, auth: (init?.headers as Record<string, string>)?.Authorization}); return new Response(null, {status: 204}); }) as typeof fetch;
  await forstorSig({RUNPOD_POD_ID: 'pod-9', RUNPOD_API_KEY: 'pod-scoped'}, fake);
  assert.deepEqual(calls, [{url: 'https://api.runpod.io/v2/pods/pod-9', method: 'DELETE', auth: 'Bearer pod-scoped'}]);
  await assert.rejects(forstorSig({}, fake), /RUNPOD_POD_ID eller RUNPOD_API_KEY saknas/);
});

test('the machine\'s service answers only with the run\'s secret, takes only a job of names and ids, and reads klipp.ts\'s own words', async t => {
  const secret = 'e'.repeat(48), work = mkdtempSync(path.join(tmpdir(), 'klipp-runpod-tjanst-'));
  const server = await tjanst(secret, {setup: async () => {}, arbetskopia: async () => work, kor: async () => 0}, 0, '127.0.0.1');
  t.after(async () => { await new Promise(r => server.close(() => r(null))); rmSync(work, {recursive: true, force: true}); });
  const base = `http://127.0.0.1:${(server.address() as {port: number}).port}`;
  const call = (route: string, body?: unknown, key = secret) => fetch(base + route, {method: body === undefined ? 'GET' : 'POST', headers: {[HEADER]: key}, body: body === undefined ? undefined : JSON.stringify(body)});
  for (const key of ['', 'e'.repeat(47) + 'f', 'e'.repeat(49)]) assert.equal((await call('/lage', undefined, key)).status, 403);
  assert.equal((await call('/lage')).status, 200);
  const job = {person: 'test-person', kamera: 'plats4', variant: null, arbetare: [['o1/a']]};
  for (const bad of [{...job, extra: 1}, {...job, person: '../x'}, {...job, arbetare: [['../../.env.local']]}, {...job, arbetare: [['o1/a'], ['o1/a']]}, {...job, variant: 'Utskuren'}])
    assert.equal((await call('/start', bad)).status, 400, JSON.stringify(bad));
  assert.equal((await call('/arkiv', {namn: ['../../.env.local']})).status, 404);
  assert.equal((await call('/start', job)).status, 200);
  assert.equal((await call('/start', job)).status, 409, 'once');
  const said = 'gjord  o1--a.mp4  (11 rutor, 3,2 s)\nfanns  o1--b.mp4\n\n2 klipp klara (1 gjorda nu, 1 fanns), 1 gick inte.\n\nGick inte:\n  o2/c: originalet o2 saknas på disken (filmen/bibliotek/x/o2.mp4)\n';
  assert.deepEqual(lasUtskrift(said), {klara: 2, inte: [{id: 'o2/c', varfor: 'originalet o2 saknas på disken (filmen/bibliotek/x/o2.mp4)'}]});
});
