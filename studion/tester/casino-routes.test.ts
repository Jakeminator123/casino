// Skyddar: kontraktet mellan studion och dockans editor (studion/server/casino-routes.ts och dockan/editor/server.ts) och
// arbetskopiorna (git worktree): studion använder bara en editor ur sin egen kopia av repot, som den känner igen på svaret
// på /vem (namnet, kopians rot och processen). En editor ur en annan kopia på verkstadens port används aldrig: förr visade
// en studio i en arbetskopia huvudkopians docka och kunde spara tagningar där. Då startas kopians egen på en ledig port, och
// sidan Dockan visar den där. En editor som har dött (också genom en signal, där exitCode står kvar som null) eller slutat
// svara startas om, två starter på en gång blir en, och när studion stängs startas ingen ny. En start som faller säger
// varför, med det editorn skrev sist på sin felström, och inte bara dess slutkod.
// Portarna lånas av systemet (port 0), så att testet aldrig krockar med studion, editorn eller en annan körning.
//   node --test studion/tester/casino-routes.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, type ChildProcess} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {createServer, type Server} from 'node:http';
import type {AddressInfo} from 'node:net';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {CASINO, WORKSHOPS, askPort, freePort, readAnswer, startWorkshop, workshopsOf, type Io, type Workshop} from '../server/casino-routes.ts';

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const TMP = mkdtempSync(path.join(tmpdir(), 'casino-routes-')), ROT = path.join(TMP, 'den-har-kopian');
// En låtsaseditor: svarar /vem som editorn gör, för kopian den får (ROT), och slutar svara efter GET /tyst men lever kvar.
const LATSAS = path.join(TMP, 'latsas-editor.mjs');
writeFileSync(LATSAS, `import {createServer} from 'node:http';
const port = Number(process.argv[process.argv.indexOf('--port') + 1]);
const s = createServer((req, res) => {
  if (req.url === '/vem') { res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({vem: 'dockans editor', rot: process.env.ROT, pid: process.pid})); return; }
  if (req.url === '/tyst') { res.end('tyst'); s.close(); s.closeAllConnections(); setInterval(() => {}, 1000); return; }
  res.writeHead(404).end();
});
s.on('error', () => process.exit(1));
s.listen(port, '127.0.0.1');
`);
test.after(() => { for (const c of barn) if (c.exitCode === null && c.signalCode === null) c.kill(); for (const s of servrar) s.close(); rmSync(TMP, {recursive: true, force: true}); });
const barn: ChildProcess[] = [], servrar: Server[] = [];

/** En studio för testet: verkstaden på porten `port`, låtsaseditorn som det den startar, och en räkning av starterna. */
function studio(port: number, rot = ROT) {
  const starter: {port: number; child: ChildProcess}[] = [];
  const io: Io = {root: rot, ask: askPort, freePort, wait: sleep, tries: 40,
    start: (_w, p) => { const child = spawn(process.execPath, [LATSAS, '--port', String(p)], {env: {...process.env, ROT: rot}, stdio: 'ignore', windowsHide: true}); barn.push(child); starter.push({port: p, child}); return child; }};
  const w: Workshop = {id: 'prov', name: 'Provets editor', dir: '.', script: 'latsas-editor.mjs', port, page: '/dockan/editor/', who: 'dockans editor'};
  return {w, io, starter, ...workshopsOf(io)};
}
/** En server på en lånad port som svarar /vem som en editor ur en annan kopia (eller med `text` som svar). */
async function annanEditor(svar: string | object = {vem: 'dockans editor', rot: path.join(TMP, 'en-annan-kopia'), pid: 1}): Promise<number> {
  const s = createServer((req, res) => { if (req.url === '/vem') res.writeHead(200).end(typeof svar === 'string' ? svar : JSON.stringify(svar)); else res.writeHead(404).end(); });
  servrar.push(s); await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok)); return (s.address() as AddressInfo).port;
}
/** Vem som svarar bakom en adress som studion ger sidan. */
const bakom = async (adress: string) => askPort(Number(new URL(adress).port));
const dod = (c: ChildProcess) => new Promise<void>(ok => { if (c.exitCode !== null || c.signalCode !== null) ok(); else c.once('exit', () => ok()); });

test('the studio points at the editor by its name, as the editor says it', () => {
  assert.equal(WORKSHOPS.find(w => w.id === 'editorn')?.who, 'dockans editor');
  assert.deepEqual(readAnswer('{"vem":"dockans editor","rot":"C:\\\\x\\\\casino","pid":7}'), {who: 'dockans editor', root: 'C:\\x\\casino', pid: 7});
  assert.deepEqual(readAnswer('dockans editor'), {who: 'dockans editor', root: null, pid: null}, 'an older editor says only its name');
});

test('an editor of another checkout on the workshop\'s port is never used: this checkout\'s starts on a port of its own, and the page is shown there', async () => {
  for (const svar of [undefined, 'dockans editor']) {   // (en annan kopias editor av i dag, och en äldre som inte säger sin kopia)
    const port = await annanEditor(svar), s = studio(port);
    const fore = await s.state(s.w); assert.equal(fore.answers, false, 'before: the other checkout\'s editor does not count'); assert.match(fore.error ?? '', /annan kopia|äldre version/);
    const efter = await s.ensure(s.w);
    assert.equal(efter.answers, true, efter.error ?? ''); assert.notEqual(Number(new URL(efter.address).port), port, 'not the other checkout\'s port');
    const vem = await bakom(efter.address); assert.equal(vem?.root, ROT, 'the page shows this checkout\'s editor'); assert.equal(vem?.pid, s.starter[0].child.pid);
    assert.equal(s.starter.length, 1); assert.equal(efter.ours, true);
    assert.deepEqual(await s.state(s.w), efter, 'and it is the one the studio says, also later');
    s.stop(); await dod(s.starter[0].child);
  }
});

test('this checkout\'s editor that already answers on the port (its start file, another chat) is used and not started twice; a free port gets the studio\'s own', async () => {
  const port = await freePort(), forsta = studio(port), egen = await forsta.ensure(forsta.w);
  assert.equal(egen.answers, true, egen.error ?? ''); assert.equal(Number(new URL(egen.address).port), port, 'the workshop\'s own port when it is free'); assert.equal(forsta.starter.length, 1);
  // (en annan studio i samma kopia, som en omstartad: den som svarar är kopians, och ingen startas till)
  const andra = studio(port), samma = await andra.ensure(andra.w);
  assert.equal(samma.answers, true); assert.equal(samma.address, egen.address); assert.equal(andra.starter.length, 0); assert.equal(samma.ours, false);
  forsta.stop(); await dod(forsta.starter[0].child);
});

test('a server that died is started anew: by an exit code, and by a signal, where exitCode stays null', async () => {
  const s = studio(await freePort()), a = await s.ensure(s.w); assert.equal(a.answers, true, a.error ?? '');
  // (en signal: så dör en process som studion själv dödar på Windows, och en som kraschar i Linux och macOS)
  const forsta = s.starter[0].child; forsta.kill(); await dod(forsta);
  assert.equal(forsta.exitCode, null); assert.ok(forsta.signalCode, 'dead by a signal');
  const b = await s.ensure(s.w); assert.equal(b.answers, true, b.error ?? ''); assert.equal(s.starter.length, 2, 'a new one is started');
  assert.equal((await bakom(b.address))?.pid, s.starter[1].child.pid);
  // (ett slutkod: dödad utifrån, som Aktivitetshanteraren eller en krasch gör den på Windows)
  const andra = s.starter[1].child; process.kill(andra.pid!); await dod(andra);
  const c = await s.ensure(s.w); assert.equal(c.answers, true, c.error ?? ''); assert.equal(s.starter.length, 3);
  s.stop(); await dod(s.starter[2].child);
});

test('a server of its own that stopped answering, though its process lives, is ended and started anew', async () => {
  const s = studio(await freePort()), a = await s.ensure(s.w); assert.equal(a.answers, true, a.error ?? '');
  const tyst = s.starter[0].child; await fetch(`${new URL(a.address).origin}/tyst`); await sleep(100);
  assert.equal(await bakom(a.address), null, 'it does not answer'); assert.equal(tyst.exitCode, null, 'and lives');
  const b = await s.ensure(s.w); assert.equal(b.answers, true, b.error ?? ''); assert.equal(s.starter.length, 2);
  await dod(tyst); assert.ok(tyst.exitCode !== null || tyst.signalCode !== null, 'the silent one is ended, not left behind');
  s.stop(); await dod(s.starter[1].child);
});

test('two starts at once start one server, and both are shown the same; after the studio stops, none is started', async () => {
  const s = studio(await freePort()), [a, b] = await Promise.all([s.ensure(s.w), s.ensure(s.w)]);
  assert.equal(s.starter.length, 1, 'one server'); assert.equal(a.answers, true, a.error ?? ''); assert.deepEqual(a, b);
  // (två på en gång när verkstadens port har en annan kopias editor: en ledig port väljs en gång, och ingen process blir över)
  const t = studio(await annanEditor()), [c, d] = await Promise.all([t.ensure(t.w), t.ensure(t.w)]);
  assert.equal(t.starter.length, 1); assert.equal(c.address, d.address); assert.equal(c.answers, true, c.error ?? '');
  s.stop(); t.stop(); await Promise.all([dod(s.starter[0].child), dod(t.starter[0].child)]);
  const sedan = await s.ensure(s.w); assert.equal(s.starter.length, 1, 'nothing is started after the stop'); assert.equal(sedan.answers, false); assert.match(sedan.error ?? '', /stängs/);
});

test('a start that fails says why, in the editor\'s own words: what it wrote last on its error stream, not only its exit code', async () => {
  // (som studion startar en verkstad, startWorkshop: en editor som skriver varför den inte kan starta och slutar med kod 1,
  // en som kraschar, och en som skriver en rad och sedan hänger utan att svara; raderna går vidare till testets egen
  // felström, som till studions, och säger att de är testets)
  const dir = path.join(TMP, 'trasig'); mkdirSync(dir, {recursive: true});
  writeFileSync(path.join(dir, 'faller.mjs'), `console.error('(prov i casino-routes.test.ts) three.js är inte installerat: kör npm ci i repots rot.'); process.exit(1);\n`);
  writeFileSync(path.join(dir, 'krasch.mjs'), `throw new Error('(prov i casino-routes.test.ts) Rörelsen gick inte att läsa');\n`);
  writeFileSync(path.join(dir, 'hanger.mjs'), `console.error('(prov i casino-routes.test.ts) väntar på något som aldrig kommer'); setInterval(() => {}, 1000);\n`);
  const prova = async (script: string, tries: number) => {
    const startade: ChildProcess[] = [], s = workshopsOf({root: dir, ask: askPort, freePort, wait: sleep, tries, start: (w, p) => { const c = startWorkshop(w, p, dir); barn.push(c); startade.push(c); return c; }});
    const st = await s.ensure({id: 'trasig', name: 'Provets editor', dir: '.', script, port: await freePort(), page: '/', who: 'dockans editor'});
    s.stop(); await Promise.all(startade.map(dod)); return st;
  };
  const faller = await prova('faller.mjs', 40); assert.equal(faller.answers, false); assert.match(faller.error ?? '', /kod 1\): \(prov i casino-routes\.test\.ts\) three\.js är inte installerat: kör npm ci i repots rot\./);
  const krasch = await prova('krasch.mjs', 40); assert.match(krasch.error ?? '', /: Error: \(prov i casino-routes\.test\.ts\) Rörelsen gick inte att läsa\.$/, 'an uncaught error: its message, not a line of the stack');
  const hanger = await prova('hanger.mjs', 6); assert.match(hanger.error ?? '', /svarade inte.*\(den skrev sist: \(prov i casino-routes\.test\.ts\) väntar på något som aldrig kommer\)/);
});

/** Startar dockans editor ur den här kopian på porten och väntar tills den slutar (högst 15 s): koden och det den skrev. */
function editorPa(port: number): Promise<{kod: number | null; text: string}> {
  const c = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(CASINO, 'dockan/editor/server.ts'), '--port', String(port)], {stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true}); barn.push(c);
  let text = ''; c.stdout!.on('data', (b: Buffer) => { text += b; }); c.stderr!.on('data', (b: Buffer) => { text += b; });
  return new Promise(ok => { const t = setTimeout(() => { c.kill(); ok({kod: null, text: `${text}(slutade inte)`}); }, 15000); c.once('exit', kod => { clearTimeout(t); ok({kod, text}); }); });
}

test('the editor started on a port where another checkout\'s editor answers stops with an error, never says it is running; on its own checkout\'s it says so and goes', async () => {
  // (en annan kopias editor av i dag, en äldre som bara säger sitt namn, och något annat)
  for (const [svar, ord] of [[undefined, /annan kopia av repot/], ['dockans editor', /äldre version/], ['studion', /något annat än dockans editor/]] as const) {
    const port = await annanEditor(svar), r = await editorPa(port);
    assert.equal(r.kod, 1, `${String(svar)}: ${r.text}`); assert.match(r.text, ord); assert.doesNotMatch(r.text, /redan igång/);
  }
  // (den här kopians editor på porten: en andra start säger att den redan går och slutar utan fel, som STARTA editorn.cmd)
  const port = await freePort(), forsta = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(CASINO, 'dockan/editor/server.ts'), '--port', String(port)], {stdio: 'ignore', windowsHide: true}); barn.push(forsta);
  for (let i = 0; i < 80 && !(await askPort(port)); i++) await sleep(100);
  const andra = await editorPa(port); assert.equal(andra.kod, 0, andra.text); assert.match(andra.text, /redan igång/);
  forsta.kill(); await dod(forsta);
});

test('the editor itself answers /vem with this checkout\'s root and its own process, and the studio knows it as its own', async () => {
  const port = await freePort(), editor = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(CASINO, 'dockan/editor/server.ts'), '--port', String(port)], {stdio: 'ignore', windowsHide: true}); barn.push(editor);
  let vem = null; for (let i = 0; i < 80 && !vem; i++) { await sleep(100); vem = await askPort(port); }
  assert.ok(vem, 'the editor answers'); assert.equal(vem.who, 'dockans editor'); assert.equal(vem.pid, editor.pid);
  assert.equal(path.resolve(vem.root ?? '').toLowerCase(), path.resolve(CASINO).toLowerCase(), 'its root is this checkout');
  const s = workshopsOf({root: CASINO, ask: askPort, freePort, wait: sleep, tries: 4, start: () => { throw Error('ingen ska startas'); }});
  const st = await s.state({...WORKSHOPS[0], port}); assert.equal(st.answers, true, st.error ?? ''); assert.equal(st.ours, false);
  editor.kill(); await dod(editor);
});
