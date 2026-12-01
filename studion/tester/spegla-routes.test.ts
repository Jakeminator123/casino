// Skyddar: publiceringsskyddet för Youtubefilmen – Spegla strömmar filmen bara på studions server på den här datorn. Och
// sambandet mellan dockans ruta och filmens sekund som sidan visar: det som lyftet säger, ruta för ruta. Och att en
// dockinspelning som faller eller inte passar sägs för sin giv och inte görs om vid varje fråga (förr: tyst, och i slinga).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {handleSpegla, spegling, tiderForDelar, LOCAL_HOST, type Probe, type Spegling} from '../server/spegla-routes.ts';
import {koa, skalUr, spegelnsFilmstam, type Filmning, type Korning} from '../server/spegla-filma.ts';
import {behall, valdGiv} from '../sidor/lib/spegla.ts';
import {rorelsensMarke} from '../../dockan/editor/tagning.ts';

// ── En egen liten casino-mapp med en film, två lyft, grunddockans rörelse, en inspelning och ett prov med en persons film ──
const root = mkdtempSync(path.join(tmpdir(), 'spegla-'));
const put = (rel: string, body: string | Buffer, mtime?: number) => {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, body);
  if (mtime) utimesSync(file, mtime, mtime);
};
const FILM = Buffer.from(Array.from({length: 1000}, (_, i) => i % 251));
const T = 1_800_000_000;
put('live-bj/video/kalla.mp4', FILM);
put('live-bj/data/kalla.json', JSON.stringify({width: 1920, height: 1080, fps: 60, crop: {x: 96, y: 71, width: 1728, height: 972}}));
put('live-bj/data/lyft/danilo-mitten-plats-4.json', JSON.stringify({dealer: 'danilo', frames: Array.from({length: 10}, (_, i) => ({t: Math.round((10 + i / 30) * 1000) / 1000}))}));
const rorelse = (docka: string) => JSON.stringify({fps: 30, frameCount: 6, doll: docka, made: {lift: 'live-bj/data/lyft/danilo-mitten-plats-4.json', liftFrom: 6, times: {arrive: 1, meet: 3, ligger: 4}}});
put('dockan/rorelser/lyft-grund-p4-danilo.json', rorelse('grund'), T);
put('dockan/rorelser/lyft-anna-p4-danilo.json', rorelse('anna'), T);
put('dockan/rorelser/samling-grund.json', JSON.stringify({docka: 'grund', forval: {p4: 'lyft-grund-p4-danilo'}}));
put('dockan/inspelningar/live-lyft-grund-p4-danilo-hela-kameran-grund.mp4', 'docka', T + 60);
const tagningsfil = 'dockan/inspelningar/live-lyft-grund-p4-danilo-hela-kameran-grund.tagning.json';
const id = 'lyft-grund-p4-danilo', marke = rorelsensMarke(JSON.parse(rorelse('grund')));
const tagning = (m: string) => JSON.stringify({kamera:{namn:'spel'}, spelas:{rorelser:[id]}, marken:{[id]:m}});
put(tagningsfil, tagning(marke), T + 60);
put('domen/prov/prov-a/original/dockfilm-lyft-anna-p4-danilo-nyckel.mp4', 'nyckel');
for (const name of ['03-dockfilmen-given.mp4', '05-anna-ger.mp4', '06-samma-i-halv-fart.mp4']) put(`domen/prov/prov-a/${name}`, name);
// (ett prov vars omgång ligger en mapp ned, där ny_dealer.py --omgang lägger dockfilmen)
put('domen/prov/prov-b/original/v4/dockfilm-lyft-anna-p4-danilo-nyckel.mp4', 'nyckel');
put('domen/prov/prov-b/01-anna-tre-klipp.mp4', 'tre klipp');
// (prov-b är gjort före prov-a: en persons filmer numreras i den ordning proven gjordes, inte efter mappens namn)
put('domen/prov/prov-a/proof.json', JSON.stringify({createdAt: '2026-11-27T20:00:00.000Z'}));
put('domen/prov/prov-b/proof.json', JSON.stringify({createdAt: '2026-11-27T10:00:00.000Z'}));
const PROBES: Record<string, Probe> = {
  'live-lyft-grund-p4-danilo-hela-kameran-grund.mp4': {width: 1728, height: 972, fps: 30, frames: 6},
  '03-dockfilmen-given.mp4': {width: 1728, height: 972, fps: 30, frames: 6},
  '01-anna-tre-klipp.mp4': {width: 1728, height: 972, fps: 24, frames: 5},   // (filmens egen bildtakt, lika lång som rörelsen)
  '05-anna-ger.mp4': {width: 1728, height: 972, fps: 30, frames: 6},
  '06-samma-i-halv-fart.mp4': {width: 1728, height: 972, fps: 30, frames: 12},
};
const probe = async (file: string) => PROBES[path.basename(file)] ?? null;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (!await handleSpegla(req, res, url, {casino: root, probe})) res.writeHead(418).end();
});
await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
const port = (server.address() as {port: number}).port;
test.after(() => { server.close(); rmSync(root, {recursive: true, force: true}); });

/** En fråga till vägarna, med den Host och de huvuden som ges (studions egen Host som förval). */
function ask(p: string, headers: Record<string, string> = {}, method = 'GET'): Promise<{status: number; body: Buffer; headers: http.IncomingHttpHeaders}> {
  return new Promise((done, fail) => {
    const req = http.request({host: '127.0.0.1', port, path: p, method, headers: {host: LOCAL_HOST, ...headers}}, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => done({status: res.statusCode ?? 0, body: Buffer.concat(chunks), headers: res.headers}));
    });
    req.on('error', fail);
    req.end();
  });
}
const list = async () => JSON.parse((await ask('/api/spegla')).body.toString('utf8')) as Spegling;

test('Youtubefilmen and the recordings are handed out only to the studio on this computer', async () => {
  for (const p of ['/api/spegla', '/api/spegla/film', '/api/spegla/klipp/live-lyft-grund-p4-danilo-hela-kameran-grund.mp4']) {
    for (const host of ['example.com', 'dealer-lake.vercel.app', '127.0.0.1:4320', 'localhost:4319']) {
      const r = await ask(p, {host});
      assert.equal(r.status, 403, `${p} via ${host}`);
      assert.ok(!r.body.includes(FILM.subarray(0, 64)), 'no byte of the film');
    }
    assert.equal((await ask(p, {'sec-fetch-site': 'cross-site'})).status, 403, `${p} from another site`);
    assert.equal((await ask(p, {'sec-fetch-site': 'same-site'})).status, 403, `${p} from a neighbour site`);
    assert.equal((await ask(p, {}, 'POST')).status, 405);
  }
  assert.equal((await ask('/api/spegla/film', {'sec-fetch-site': 'same-origin'})).status, 200);
});

test('the film streams where it lies, in byte ranges, and nothing outside the folders is reached', async () => {
  const part = await ask('/api/spegla/film', {range: 'bytes=100-199'});
  assert.equal(part.status, 206);
  assert.equal(part.headers['content-range'], `bytes 100-199/${FILM.length}`);
  assert.deepEqual(part.body, FILM.subarray(100, 200));
  assert.deepEqual((await ask('/api/spegla/film', {range: 'bytes=-10'})).body, FILM.subarray(FILM.length - 10));
  assert.equal((await ask('/api/spegla/film', {range: 'bytes=5000-'})).status, 416);
  const whole = await ask('/api/spegla/film');
  assert.equal(whole.status, 200);
  assert.equal(whole.headers['accept-ranges'], 'bytes');
  assert.deepEqual(whole.body, FILM);
  for (const p of ['/api/spegla/klipp/..%2F..%2Flive-bj%2Fvideo%2Fkalla.mp4', '/api/spegla/klipp/live-lyft-x-hela-kameran-x.mp4', '/api/spegla/film%2F..%2Fkalla.json', '/api/spegla/annat'])
    assert.equal((await ask(p)).status, 404, p);
});

test("our frame k is shown against the film's second the lift has for it, and only fresh views are offered", async () => {
  const s = await list();
  assert.deepEqual(s.film, {url: '/api/spegla/film', bredd: 1920, hojd: 1080, fps: 60, ruta: {x: 96, y: 71, bredd: 1728, hojd: 972}});
  assert.equal(s.givar.length, 1, "a person's doll inherits grunddockan's give and is one of its views");
  const [g] = s.givar;
  assert.equal(g.namn, 'Grunddockan, plats 4 (Danilo)'); assert.equal(g.id, 'grund-p4-danilo'); assert.equal(g.forval, true, 'the collection\'s default for the seat');
  // Dockan's link (?docka=grund&plats=4) opens the give Dockan shows for the seat: the collection's default, not the first variant
  const variant = (id: string, forval: boolean) => ({...g, id, forval});
  const tva = [variant('grund-p4-danilo', false), variant('grund-p4-frasse', true)];
  assert.equal(valdGiv(tva, new URLSearchParams('docka=grund&plats=4'))?.id, 'grund-p4-frasse');
  assert.equal(valdGiv(tva, new URLSearchParams('giv=grund-p4-danilo'))?.id, 'grund-p4-danilo', 'a give named in the address wins');
  // ruta k = lyftets ruta 6 + k, efter lyftets sista ruta (9) dess sista
  assert.deepEqual(g.tider, [10.2, 10.233, 10.267, 10.3, 10.3, 10.3]);
  assert.equal(g.lyftetTill, 3);
  assert.deepEqual(g.marken, {skon: 1, bytet: 3, ligger: 4});
  assert.deepEqual(g.var.map(v => [v.namn, v.id]), [['Dockan', 'dockan'], ['Anna 2', 'prov-a/05-anna-ger.mp4'], ['Anna 1', 'prov-b/01-anna-tre-klipp.mp4']],
    "the doll film and the half-speed film are not a person in this give; a proof whose round lies one folder down is found too; a person's films are numbered across the proofs in the order the proofs were made, the newest first, so no two share a name");
  assert.ok(!JSON.stringify(s).includes(root) && !JSON.stringify(s).includes('live-bj'), 'the answer names no folder of the machine and no path into live-bj');
  // one part: the lift's frames from where it starts, and after its last frame its last; a part that starts outside the lift has no film
  const tiderAv = (l: string) => ({a: [1, 2, 3, 4], b: [10, 11, 12, 13], c: [1, 2, 3]} as Record<string, number[]>)[l] ?? null;
  assert.deepEqual(tiderForDelar([{lift: 'c', rutor: [0, 3], lyftetsRutor: [1, 2, 3, 4]}], 4, tiderAv), {tider: [2, 3, 3, 3], lyftetTill: 1});
  assert.equal(tiderForDelar([{lift: 'c', rutor: [0, 1], lyftetsRutor: [3, 4]}], 2, tiderAv), null);
  // a give in two parts (made.delar): each part's frames from its own lift, at the frame lyftetsRutor names
  assert.deepEqual(tiderForDelar([{lift: 'a', rutor: [0, 2], lyftetsRutor: [1, 2, 3]}, {lift: 'b', rutor: [2, 4], lyftetsRutor: [1, 2, 3]}], 5, tiderAv), {tider: [2, 3, 4, 12, 13], lyftetTill: 4});
  // a part directed anew (riktadOm) is in the film too: its frames are the lift's it was directed from, between two frames where
  // its time is stretched; only an older file that does not say its frames stands still from the handover
  assert.deepEqual(tiderForDelar([{lift: 'a', rutor: [0, 2], lyftetsRutor: [1, 2, 3]}, {lift: 'b', rutor: [2, 4], lyftetsRutor: [1, 1.5, 2.25]}], 5, tiderAv), {tider: [2, 3, 4, 11.5, 12.25], lyftetTill: 4});
  assert.deepEqual(tiderForDelar([{lift: 'a', rutor: [0, 2], lyftetsRutor: [1, 2, 3]}, {lift: 'b', rutor: [2, 4], lyftetsRutor: null}], 5, tiderAv), {tider: [2, 3, 4, 4, 4], lyftetTill: 2});

  // En kopierad gammal film har ny filtid men fortfarande sin äldre rörelse.
  put(tagningsfil, tagning('00000000000000'), T + 90);
  assert.ok(!(await list()).givar[0].var.some(v => v.id === 'dockan'));
  const ny = spegelnsFilmstam({docka:'grund', rorelse:'p4-danilo', marke}) + '-kameran-grund';
  const nyFil = 'dockan/inspelningar/' + ny;
  put(nyFil + '.mp4', 'ny giv', T + 100);
  put(nyFil + '.tagning.json', tagning(marke), T + 100);
  PROBES[ny + '.mp4'] = PROBES['live-lyft-grund-p4-danilo-hela-kameran-grund.mp4'];
  try {
    assert.ok((await list()).givar[0].var.find(v => v.id === 'dockan')?.url.includes(ny));
    assert.equal(readFileSync(path.join(root,tagningsfil),'utf8'), tagning('00000000000000'));
  } finally {
    delete PROBES[ny + '.mp4'];
    for (const ext of ['.mp4','.tagning.json']) rmSync(path.join(root,nyFil+ext));
  }
  put(tagningsfil, tagning(marke), T + 120);
  // A recording older than the motion is not offered; a give with nothing to show is not listed.
  utimesSync(path.join(root, 'dockan/inspelningar/live-lyft-grund-p4-danilo-hela-kameran-grund.mp4'), T - 60, T - 60);
  assert.deepEqual((await list()).givar[0].var.map(v => v.id), ['prov-a/05-anna-ger.mp4', 'prov-b/01-anna-tre-klipp.mp4']);   // (prov-a är det senare gjorda)
  // The stale recording is asked to be made again, by the standard doll's motion only (a person's doll is a view of it), and
  // the answer says how many are on their way; without the studio's queue nothing is asked and none is counted.
  assert.equal((await list()).filmas, 0);
  const asked: string[] = [];
  const again = await spegling({casino: root, probe, filma: f => { asked.push(`${f.docka}/${f.rorelse}`); return {filmas: true}; }});
  assert.deepEqual(asked, ['grund/p4-danilo']); assert.equal(again.filmas, 1);
  // The page is told which give's doll film is on its way, so that it says so instead of showing the give without it.
  assert.equal(again.givar[0].filmas, true); assert.equal((await list()).givar[0].filmas, false);
  assert.equal((await spegling({casino: root, probe, filma: () => ({filmas: false, fel: 'föll'})})).filmas, 0, 'a motion whose last run failed is not counted as on its way');
  for (const [prov, fil] of [['prov-a', '05-anna-ger.mp4'], ['prov-b', '01-anna-tre-klipp.mp4']]) {
    PROBES[fil] = {width: 1728, height: 972, fps: 30, frames: 12};   // (dubbelt så lång som rörelsen)
    utimesSync(path.join(root, `domen/prov/${prov}/${fil}`), T + 1, T + 1);
  }
  assert.deepEqual((await list()).givar, []);
  // A give with nothing else to show is listed while its doll film is being made (until 2026-11-30 it was missing then).
  const paVag = await spegling({casino: root, probe, filma: () => ({filmas: true})});
  assert.deepEqual(paVag.givar.map(g => [g.id, g.filmas, g.var.length]), [['grund-p4-danilo', true, 0]]);
  // The page asks again while it is being made; an answer that has not changed leaves what plays as it is (behall).
  const igen = behall(paVag, await spegling({casino: root, probe, filma: () => ({filmas: true})}));
  assert.equal(igen.givar[0], paVag.givar[0]); assert.equal(igen.film, paVag.film);
  const klar = behall(paVag, {...paVag, givar: [{...paVag.givar[0], filmas: false, var: [{id: 'dockan', namn: 'Dockan', url: '/x'}]}]});
  assert.notEqual(klar.givar[0], paVag.givar[0]); assert.equal(klar.givar[0].var[0].id, 'dockan');
});

test("a person's film is offered whatever the case of its ending, as Granska lists it", async () => {
  put('domen/prov/prov-c/original/dockfilm-lyft-anna-p4-danilo-nyckel.mp4', 'nyckel');
  put('domen/prov/prov-c/proof.json', JSON.stringify({createdAt: '2026-11-28T10:00:00.000Z'}));
  put('domen/prov/prov-c/07-anna-igen.MP4', 'versaler');
  PROBES['07-anna-igen.MP4'] = {width: 1728, height: 972, fps: 30, frames: 6};
  try { assert.ok((await list()).givar.some(g => g.var.some(v => v.id === 'prov-c/07-anna-igen.MP4'))); }
  finally { rmSync(path.join(root, 'domen/prov/prov-c'), {recursive: true, force: true}); }
});

test('the queue films one motion at a time, never the same twice, and rests a version of a motion after its run, saying why it failed', async () => {
  const kort: string[] = [], klara: ((k: Korning) => void)[] = [];
  let nu = 1_000_000;
  const med = (f: Filmning) => new Promise<Korning>(done => { kort.push(f.rorelse); klara.push(done); });
  const ko = (rorelse: string, andrad = 1) => koa({docka: 'grund', rorelse, andrad}, med, () => nu);
  const tick = () => new Promise(r => setTimeout(r, 5));
  assert.deepEqual(ko('p1-danilo'), {filmas: true}); assert.deepEqual(ko('p1-danilo'), {filmas: true}, 'already waiting: still on its way, not queued twice');
  assert.deepEqual(ko('faller'), {filmas: true}); assert.equal(koa({docka: '../x', rorelse: 'p1'}, med, () => nu), null, 'not a name of a motion');
  await tick(); assert.deepEqual(kort, ['p1-danilo'], 'one at a time');
  klara[0]({kod: 0, utskrift: ''}); await tick(); assert.deepEqual(kort, ['p1-danilo', 'faller']);
  // (titta.ts throws, and Node writes the error so: the reason is the error's own line, not the stack)
  klara[1]({kod: 1, utskrift: 'file:///x/titta.ts:122\nif (!ok) throw Error(`Låset`);\n         ^\n\nError: Låset slask/studion/gpu-och-headless.lock är upptaget: chatt-a\n    at file:///x/titta.ts:122:7\n\nNode.js v24.22.3\n'});
  await tick();
  assert.deepEqual(ko('faller'), {filmas: false, fel: 'Låset slask/studion/gpu-och-headless.lock är upptaget: chatt-a'}, 'a run that failed is not asked again at once, and says why');
  assert.deepEqual(ko('p1-danilo'), {filmas: false, fel: null}, 'nor is one that went through and is asked for again: its recording did not do (the route says what is wrong with it)');
  assert.deepEqual(ko('p1-danilo', 2), {filmas: true}, 'a new version of the motion is filmed at once');
  nu += 11 * 60_000; assert.deepEqual(ko('faller'), {filmas: true}, 'and after a while the same version is tried again');
  await tick(); klara[2]({kod: 0, utskrift: ''}); await tick(); klara[3]({kod: 0, utskrift: ''}); await tick();
  assert.deepEqual(kort, ['p1-danilo', 'faller', 'p1-danilo', 'faller']);
  // The reason without an error line: the last line that is not the stack; without any, the code.
  assert.equal(skalUr('väntar på låset\nEditorn svarade inte på 4329\n', 1), 'Editorn svarade inte på 4329');
  assert.equal(skalUr('', 3), 'titta.ts slutade med kod 3');
});

test('a doll recording that failed or does not fit is said for its give, which stays listed, and is not made again at every question', async () => {
  // (here the give has nothing else to show: its recording is older than the motion, and the persons' films are too long)
  const fallen = await spegling({casino: root, probe, filma: () => ({filmas: false, fel: 'Låset är upptaget'})});
  assert.deepEqual(fallen.givar.map(g => [g.id, g.filmas, g.fel, g.var.length]), [['grund-p4-danilo', false, 'Dockans inspelning föll: Låset är upptaget', 0]],
    'until 2026-11-30 the give fell out of the list without a word, and the page showed another give');
  assert.equal(fallen.filmas, 0, 'nothing on its way: the page stops asking');
  // A recording made anew that does not fit (here the wrong size) is made once, not again at every question while the page asks.
  const klipp = 'live-lyft-grund-p4-danilo-hela-kameran-grund.mp4', klippFil = path.join(root, 'dockan/inspelningar', klipp), bra = PROBES[klipp];
  PROBES[klipp] = {width: 1920, height: 1080, fps: 30, frames: 6};
  const gjorda: string[] = [];
  const med = async (f: Filmning): Promise<Korning> => { gjorda.push(f.rorelse); utimesSync(klippFil, T + 120, T + 120); return {kod: 0, utskrift: ''}; };
  const filma = (f: Filmning) => koa(f, med, () => 7_000_000);
  try {
    assert.equal((await spegling({casino: root, probe, filma})).givar[0].filmas, true);
    await new Promise(r => setTimeout(r, 10));
    for (let i = 0; i < 3; i++) {
      const igen = await spegling({casino: root, probe, filma});
      assert.match(igen.givar[0].fel ?? '', /^Dockans inspelning passar inte: 1920×1080/);
      assert.equal(igen.filmas, 0);
    }
    assert.deepEqual(gjorda, ['p4-danilo'], 'made once (until 2026-11-30: again at every question, every five seconds while the page was open)');
  } finally { PROBES[klipp] = bra; utimesSync(klippFil, T - 60, T - 60); }
});

test('a table picture of the film that does not read is said, not passed off as the film missing', async () => {
  const fil = path.join(root, 'live-bj/data/kalla.json'), bra = readFileSync(fil, 'utf8');
  try {
    put('live-bj/data/kalla.json', '{"width": 1920, halvt');
    const trasig = await spegling({casino: root, probe});
    assert.equal(trasig.film, null); assert.match(trasig.filmFel ?? '', /^Youtubefilmens bordsbild \(kalla\.json\) går inte att läsa/);
    put('live-bj/data/kalla.json', JSON.stringify({width: 1920, height: 1080, fps: 60}));
    assert.match((await spegling({casino: root, probe})).filmFel ?? '', /^Youtubefilmens bordsbild \(kalla\.json\) saknar/);
  } finally { put('live-bj/data/kalla.json', bra); }
  assert.equal((await spegling({casino: root, probe})).filmFel, null);
});

test('without the film on the machine there is no film, its route finds nothing, and no doll film is made for it', async () => {
  rmSync(path.join(root, 'live-bj/video/kalla.mp4'));
  assert.equal((await list()).film, null);
  assert.equal((await list()).filmFel, null, 'nothing else is wrong: the page says the film is not on this computer');
  assert.equal((await ask('/api/spegla/film')).status, 404);
  // (with nothing to mirror against, a doll film would hold headless Chrome for nothing)
  const asked: string[] = [];
  const s = await spegling({casino: root, probe, filma: f => { asked.push(f.rorelse); return {filmas: true}; }});
  assert.deepEqual(asked, []); assert.equal(s.filmas, 0);
});
