// Skyddar: studions server som den svarar en webbläsare. Filmer i de byte-intervall en spelare ber om (förr stannade en
// film på 416), provens filer med ändelsen i vilken form som helst, ett hjärtslag och ett kommando som vägras med rätt
// svar, och skrivningarna (Beslut, hans ord, utseendena, raderingen) som bara studions egna sidor får göra: också
// utvecklingsservern på 4321, aldrig en annan webbplats. Servern startas i en egen tillfällig mapp; inget i repot läses
// eller skrivs. Provsvar sparas bara i den tillfälliga mappen.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {byteRange} from '../server/studio-files.ts';
import {DEV_PORT} from '../server/adresser.ts';
import {studioServer} from '../server/server.ts';
import {proofLabel, proofVerdict} from '../sidor/lib/verdict.ts';

const root = mkdtempSync(path.join(tmpdir(), 'studion-'));
const put = (rel: string, body: string | Buffer) => { const file = path.join(root, rel); mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, body); };
const FILM = Buffer.from(Array.from({length: 1000}, (_, i) => i % 251));
put('domen/prov/prov-a/film.mp4', FILM);
put('domen/prov/ny-film/giv.mp4', FILM);
for (const name of ['bild.JPG', 'bild2.jpeg', 'bild3.PNG', 'film2.MP4', 'film3.Mp4']) put(`domen/prov/prov-a/${name}`, name);
put('domen/prov/prov-a/anteckning.txt', 'inte en film');
put('domen/prov/prov-a/proof.json', JSON.stringify({title: 'Prov A', takes: ['film2.MP4', 'bild.JPG', 'anteckning.txt'], fpsByFile: {'film2.MP4':24, 'film3.Mp4':-1, 'bild.JPG':24}}));
put('domen/prov/prov-b/film.mp4', 'b');
put('domen/prov/prov-b/proof.json', '{"title": "halvt skriv');

// (en ledig port: servern svarar bara på sitt eget namn, 127.0.0.1:<port>, så porten måste vara känd innan den lyssnar)
const port = await new Promise<number>(done => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => done(p)); }); });
const here = process.cwd();
process.chdir(root);
const {server, token} = studioServer(port, 'provets-nyckel');
await new Promise<void>(done => server.listen(port, '127.0.0.1', done));
test.after(() => { server.close(); server.closeAllConnections(); process.chdir(here); rmSync(root, {recursive: true, force: true}); });

const OWN = `http://127.0.0.1:${port}`, DEV = `http://127.0.0.1:${DEV_PORT}`;
type Answer = {status: number; body: Buffer; headers: http.IncomingHttpHeaders};
/** En fråga till servern med dess egen Host och de huvuden som ges; ingen kropp. */
function ask(p: string, headers: Record<string, string> = {}, method = 'GET'): Promise<Answer> {
  return new Promise((done, fail) => {
    const req = http.request({host: '127.0.0.1', port, path: p, method, headers: {host: `127.0.0.1:${port}`, ...headers}}, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => done({status: res.statusCode ?? 0, body: Buffer.concat(chunks), headers: res.headers}));
    });
    req.on('error', fail);
    req.end();
  });
}

test('the bytes a range asks for: from a byte, to a byte past the end, the last n; the whole file for what is not read', () => {
  const at = (range: string | undefined, size = 1000) => byteRange(range, size);
  assert.deepEqual(at(undefined), {start: 0, end: 999, partial: false});
  assert.deepEqual(at('bytes=0-'), {start: 0, end: 999, partial: true});
  assert.deepEqual(at('bytes=0-1'), {start: 0, end: 1, partial: true});
  assert.deepEqual(at('bytes=100-'), {start: 100, end: 999, partial: true});
  assert.deepEqual(at('bytes=900-5000'), {start: 900, end: 999, partial: true}, 'an end past the file is its last byte');
  assert.deepEqual(at('bytes=-500'), {start: 500, end: 999, partial: true}, 'the last 500 bytes');
  assert.deepEqual(at('bytes=-5000'), {start: 0, end: 999, partial: true}, 'more than the file: all of it');
  assert.deepEqual(at('Bytes=0-1'), {start: 0, end: 1, partial: true}, 'the unit in any case');
  for (const whole of ['bytes=5-3', 'bytes=0-1,5-6', 'items=0-1', 'bytes=-', 'bytes=x-1']) assert.deepEqual(at(whole), {start: 0, end: 999, partial: false}, whole);
  for (const none of ['bytes=1000-', 'bytes=5000-6000', 'bytes=-0']) assert.equal(at(none), null, none);
  assert.equal(at('bytes=0-', 0), null, 'nothing of an empty file');
  assert.deepEqual(byteRange('bytes=0-1', 1000, 'Wed, 01 Jan 2025 00:00:00 GMT', 'Thu, 02 Jan 2025 00:00:00 GMT'), {start: 0, end: 999, partial: false}, 'an If-Range of another version: the whole file');
});

test('a film is answered in the byte ranges a browser asks for, and 416 only when nothing of it is there', async () => {
  const film = '/domen/prov/prov-a/film.mp4';
  const whole = await ask(film);
  assert.equal(whole.status, 200); assert.equal(whole.headers['accept-ranges'], 'bytes'); assert.deepEqual(whole.body, FILM);
  assert.equal(whole.headers['content-type'], 'video/mp4');
  for (const [range, start, end] of [['bytes=0-', 0, 999], ['bytes=0-1', 0, 1], ['bytes=100-', 100, 999], ['bytes=900-5000', 900, 999], ['bytes=0-999999', 0, 999], ['bytes=-500', 500, 999]] as const) {
    const part = await ask(film, {range});
    assert.equal(part.status, 206, range);
    assert.equal(part.headers['content-range'], `bytes ${start}-${end}/1000`, range);
    assert.equal(part.headers['content-length'], String(end - start + 1), range);
    assert.deepEqual(part.body, FILM.subarray(start, end + 1), range);
  }
  const past = await ask(film, {range: 'bytes=1000-'});
  assert.equal(past.status, 416); assert.equal(past.headers['content-range'], 'bytes */1000'); assert.equal(past.body.length, 0);
  assert.equal((await ask(film, {range: 'bytes=5-3'})).status, 200, 'a range that is not one: the whole film');
  const head = await ask(film, {range: 'bytes=0-1'}, 'HEAD');
  assert.equal(head.status, 206); assert.equal(head.body.length, 0);
});

test('Granska lists and hands out pictures and films whatever the case of their ending, and nothing else', async () => {
  const list = JSON.parse((await ask('/api/proofs')).body.toString('utf8')) as {proofs: {id: string; files: {name: string; kind: string; fps?:number}[]; takes: string[] | null; title: string | null; problem: string | null}[]};
  const a = list.proofs.find(p => p.id === 'prov-a')!;
  assert.deepEqual(a.files.map(f => [f.name, f.kind]).sort(), [['bild.JPG', 'image'], ['bild2.jpeg', 'image'], ['bild3.PNG', 'image'], ['film.mp4', 'video'], ['film2.MP4', 'video'], ['film3.Mp4', 'video']]);
  assert.deepEqual(a.takes, ['film2.MP4', 'bild.JPG'], 'the takes it names that are films or pictures');
  assert.equal(a.title, 'Prov A'); assert.equal(a.problem, null);
  assert.deepEqual(a.files.filter(f => f.fps !== undefined).map(f => [f.name, f.fps]), [['film2.MP4', 24]]);
  for (const [name, type] of [['bild.JPG', 'image/jpeg'], ['bild2.jpeg', 'image/jpeg'], ['bild3.PNG', 'image/png'], ['film2.MP4', 'video/mp4']]) {
    const r = await ask(`/domen/prov/prov-a/${name}`);
    assert.equal(r.status, 200, name); assert.equal(r.headers['content-type'], type, name); assert.equal(r.body.toString('utf8'), name);
  }
  assert.equal((await ask('/domen/prov/prov-a/anteckning.txt')).status, 404);
  // Its name in Granska is the name without the ending, whatever its case.
  assert.deepEqual(['bild.JPG', 'bild2.jpeg', 'film2.MP4', 'titta-runt.mp4'].map(n => proofLabel({labels: null, verdicts: null}, n)), ['bild', 'bild2', 'film2', 'titta runt']);
  // A description that does not read is said, not passed over as if there were none.
  const b = list.proofs.find(p => p.id === 'prov-b')!;
  assert.equal(b.title, null); assert.match(b.problem ?? '', /går inte att läsa/);
});

test('a new film can receive one direct answer without review metadata or a decision card', async () => {
  const proofs = (await (await fetch(`${OWN}/api/proofs`)).json()).proofs;
  const film = proofs.find((p: {id: string}) => p.id === 'ny-film');
  assert.equal(film.problem, null);
  assert.deepEqual(film.files.map((f: {name: string}) => f.name), ['giv.mp4']);
  assert.equal(proofVerdict(film, 'giv.mp4'), null);
  assert.equal(proofVerdict({labels: {}, verdicts: {'giv.mp4': 'unreviewed'}, takes: ['giv.mp4']}, 'giv.mp4'), null);
  assert.equal(proofVerdict({labels: {}, verdicts: {'giv.mp4': 'remarks'}}, 'giv.mp4'), 'remarks');

  const notesUrl = `${OWN}/api/proof-notes`;
  const {newRevision} = await (await fetch(notesUrl)).json();
  const answer = {proof: 'ny-film', file: 'giv.mp4', choice: 'inte-bra', text: 'Handen rycker i slutet.'};
  const saved = await fetch(notesUrl, {
    method: 'PUT', headers: {origin: OWN, 'content-type': 'application/json', 'if-match': newRevision},
    body: JSON.stringify(answer),
  });
  assert.equal(saved.status, 200);
  const {notes} = await (await fetch(notesUrl)).json();
  assert.equal(notes.length, 1);
  assert.equal(notes[0].choice, answer.choice);
  assert.equal(notes[0].text, answer.text);
  assert.deepEqual((await (await fetch(`${OWN}/api/decisions`)).json()).decisions, []);
});

test('a sign of life and a command: the wrong method is 405, the wrong sender 403', async () => {
  assert.equal((await ask('/heartbeat', {}, 'POST')).status, 403, 'a tool that names no page of the studio');
  assert.equal((await ask('/heartbeat', {origin: 'https://example.com'}, 'POST')).status, 403);
  assert.equal((await ask('/heartbeat', {origin: DEV, 'sec-fetch-site': 'same-site'}, 'POST')).status, 403, 'a page on the development port that asks this server itself');
  assert.equal((await ask('/heartbeat', {origin: OWN}, 'POST')).status, 200);
  assert.equal((await ask('/heartbeat', {origin: DEV, 'sec-fetch-site': 'same-origin'}, 'POST')).status, 200, 'the development server\'s page');
  const get = await ask('/heartbeat');
  assert.equal(get.status, 405); assert.equal(get.headers.allow, 'POST');
  assert.equal((await ask('/stop', {'x-dealer-token': 'fel'}, 'POST')).status, 403);
  assert.equal((await ask('/stop', {'x-dealer-token': token})).status, 405);
  assert.equal((await ask('/tab/show', {'x-dealer-token': 'fel'}, 'POST')).status, 403);
  assert.equal((await ask('/tab/events?id=12345678&page=/', {'sec-fetch-site': 'same-site'})).status, 403);
  assert.equal((await ask('/health')).status, 200, 'the server is still up');
});

test("the studio's own pages write, also through the development server on its port; nobody else", async () => {
  // Each write is sent without a body: past the gate it stops at 415 (JSON krävs), so nothing is ever written.
  const writes: [string, string][] = [['/api/decisions/x', 'PUT'], ['/api/proof-notes', 'PUT'], ['/api/scene-presets/mitt', 'PUT'], ['/api/lager/radera', 'POST']];
  for (const [p, method] of writes) {
    assert.equal((await ask(p, {origin: OWN, 'sec-fetch-site': 'same-origin'}, method)).status, 415, `${p} from this server's page`);
    assert.equal((await ask(p, {origin: DEV, 'sec-fetch-site': 'same-origin'}, method)).status, 415, `${p} from the development server's page`);
    for (const [origin, site] of [[DEV, 'same-site'], ['https://example.com', 'cross-site'], ['http://127.0.0.1:4320', 'same-site'], [DEV, undefined], [undefined, undefined]] as const) {
      const headers: Record<string, string> = {...origin ? {origin} : {}, ...site ? {'sec-fetch-site': site} : {}};
      assert.equal((await ask(p, headers, method)).status, 403, `${p} from ${origin ?? 'a tool without Origin'} ${site ?? ''}`);
    }
  }
  // The development server's page reads what the studio's own does.
  assert.equal((await ask('/api/proofs', {origin: DEV, 'sec-fetch-site': 'same-origin'})).status, 200);
});
