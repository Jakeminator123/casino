// Skyddar: publiceringsskyddet för Youtubefilmen – Spegla strömmar filmen bara på studions server på den här datorn. Och
// sambandet mellan dockans ruta och filmens sekund som sidan visar: det som lyftet säger, ruta för ruta.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {handleSpegla, spegling, tiderForDelar, LOCAL_HOST, type Probe, type Spegling} from '../server/spegla-routes.ts';
import {koa} from '../server/spegla-filma.ts';
import {behall, valdGiv} from '../sidor/lib/spegla.ts';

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

  // A recording older than the motion is not offered; a give with nothing to show is not listed.
  utimesSync(path.join(root, 'dockan/inspelningar/live-lyft-grund-p4-danilo-hela-kameran-grund.mp4'), T - 60, T - 60);
  assert.deepEqual((await list()).givar[0].var.map(v => v.id), ['prov-a/05-anna-ger.mp4', 'prov-b/01-anna-tre-klipp.mp4']);   // (prov-a är det senare gjorda)
  // The stale recording is asked to be made again, by the standard doll's motion only (a person's doll is a view of it), and
  // the answer says how many are on their way; without the studio's queue nothing is asked and none is counted.
  assert.equal((await list()).filmas, 0);
  const asked: string[] = [];
  const again = await spegling({casino: root, probe, filma: f => { asked.push(`${f.docka}/${f.rorelse}`); return true; }});
  assert.deepEqual(asked, ['grund/p4-danilo']); assert.equal(again.filmas, 1);
  // The page is told which give's doll film is on its way, so that it says so instead of showing the give without it.
  assert.equal(again.givar[0].filmas, true); assert.equal((await list()).givar[0].filmas, false);
  assert.equal((await spegling({casino: root, probe, filma: () => false})).filmas, 0, 'a motion whose last run failed is not counted as on its way');
  for (const [prov, fil] of [['prov-a', '05-anna-ger.mp4'], ['prov-b', '01-anna-tre-klipp.mp4']]) {
    PROBES[fil] = {width: 1728, height: 972, fps: 30, frames: 12};   // (dubbelt så lång som rörelsen)
    utimesSync(path.join(root, `domen/prov/${prov}/${fil}`), T + 1, T + 1);
  }
  assert.deepEqual((await list()).givar, []);
  // A give with nothing else to show is listed while its doll film is being made (until 2026-11-30 it was missing then).
  const paVag = await spegling({casino: root, probe, filma: () => true});
  assert.deepEqual(paVag.givar.map(g => [g.id, g.filmas, g.var.length]), [['grund-p4-danilo', true, 0]]);
  // The page asks again while it is being made; an answer that has not changed leaves what plays as it is (behall).
  const igen = behall(paVag, await spegling({casino: root, probe, filma: () => true}));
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

test('the queue films one motion at a time, never the same twice, and rests a motion whose run failed', async () => {
  const kort: string[] = [], klara: (() => void)[] = [];
  let nu = 1_000_000;
  const med = (f: {docka: string; rorelse: string}) => new Promise<number>(done => { kort.push(f.rorelse); klara.push(() => done(f.rorelse === 'faller' ? 1 : 0)); });
  const ko = (rorelse: string) => koa({docka: 'grund', rorelse}, med, () => nu);
  const tick = () => new Promise(r => setTimeout(r, 5));
  assert.equal(ko('p1-danilo'), true); assert.equal(ko('p1-danilo'), true, 'already waiting: still on its way, not queued twice');
  assert.equal(ko('faller'), true); assert.equal(koa({docka: '../x', rorelse: 'p1'}, med, () => nu), false, 'not a name of a motion');
  await tick(); assert.deepEqual(kort, ['p1-danilo'], 'one at a time');
  klara[0](); await tick(); assert.deepEqual(kort, ['p1-danilo', 'faller']);
  klara[1](); await tick();
  assert.equal(ko('faller'), false, 'a run that failed is not asked again at once');
  nu += 11 * 60_000; assert.equal(ko('faller'), true, 'but after a while it is');
  await tick(); klara[2](); await tick();
  assert.equal(ko('p1-danilo'), true, 'a finished motion can be filmed again when it goes stale');
  await tick(); klara[3](); await tick();
});

test('without the film on the machine there is no film, its route finds nothing, and no doll film is made for it', async () => {
  rmSync(path.join(root, 'live-bj/video/kalla.mp4'));
  assert.equal((await list()).film, null);
  assert.equal((await ask('/api/spegla/film')).status, 404);
  // (with nothing to mirror against, a doll film would hold headless Chrome for nothing)
  const asked: string[] = [];
  const s = await spegling({casino: root, probe, filma: f => { asked.push(f.rorelse); return true; }});
  assert.deepEqual(asked, []); assert.equal(s.filmas, 0);
});
