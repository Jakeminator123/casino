// Skyddar: publiceringsskyddet och kontraktet för de utskurna klippen som 3D-scenen spelar. Servern lämnar ut en spellista
// och dess filmer under filmen/klipp/<vem>/<kamera>/ (studion/server/adresser.ts KLIPP_FILE) och listar dealrarna och deras
// sekvenser (GET /api/klipp, studion/server/klipp-routes.ts): bara de tre ändelserna, bara säkra namn, exakt två mappar ner,
// aldrig genom en länk ut ur mappen, och aldrig filmbiblioteket bredvid. Allt prövas i en egen tillfällig mapp, utan media.
//   node --test studion/tester/klipp.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {KLIPP_ROOT, handedOut, staticFile} from '../server/adresser.ts';
import {dealerNamn, dealrar} from '../server/klipp-routes.ts';
import {studioServer} from '../server/server.ts';

const root = mkdtempSync(path.join(tmpdir(), 'klipp-')), outside = mkdtempSync(path.join(tmpdir(), 'klipp-utanfor-'));
const put = (base: string, rel: string, body: string | Buffer) => { const file = path.join(base, rel); mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, body); };
const FILM = Buffer.from(Array.from({length: 600}, (_, i) => i % 253));
const list = (delar: unknown[], more: Record<string, unknown> = {}) => JSON.stringify({person: 'viktor-berg', namn: 'Runda', kamera: 'plats4', efterarbete: 'utskuren', fps: 24, bild: [1280, 720], delar, ...more});
put(root, 'filmen/klipp/viktor-berg/plats4/runda.spellista.json', list([
  {fil: 'a.webm', skrivs: 'GIV A2.3>A2M', fran: 'A2.3', till: 'A2M', rutor: 10, rad: 'r1'},
  {fil: 'b.webm', skrivs: 'GIV A2M>A3P4C1', rutor: 19, rad: 'r2'},
  {fil: 'saknas.webm', skrivs: 'TILLBAKA A3P4C1>A2.3'},
  {fil: '../../../.env.local'}, {fil: 'c.mov'}, {}]));
put(root, 'filmen/klipp/viktor-berg/plats4/a.webm', FILM);
put(root, 'filmen/klipp/viktor-berg/plats4/b.webm', FILM);
put(root, 'filmen/klipp/viktor-berg/plats2/sida.spellista.json', list([{fil: 'x.webm'}], {kamera: 'plats2', namn: 'Från sidan'}));
put(root, 'filmen/klipp/grund/plats4/vila.spellista.json', list([], {namn: 'Vila'}));
put(root, 'filmen/klipp/grund/plats4/trasig.spellista.json', '{"efterarbete": "utskuren", "namn": "halvt skriv');
put(root, 'filmen/klipp/viktor/plats4/giv.spellista.json', JSON.stringify({efterarbete: 'utskuren', delar: [{fil: 'g.webm'}]}));
put(root, 'filmen/klipp/viktor-berg/plats4/.dold.spellista.json', list([{fil: 'a.webm'}]));
put(root, 'filmen/klipp/Viktor/plats4/stor.spellista.json', list([{fil: 'a.webm'}]));
// the plain green-screen cuts beside the cut-out ones: another variant, or none, is no dealer for the scene
put(root, 'filmen/klipp/viktor-berg/plats4/gron.spellista.json', list([{fil: 'a.mp4'}], {efterarbete: undefined, namn: 'Grönt snitt'}));
put(root, 'filmen/klipp/viktor-berg/plats4/snitt.spellista.json', list([{fil: 'a.mp4'}], {efterarbete: 'snitt', namn: 'Snitt'}));
put(root, 'filmen/klipp/camila-herrera/plats4/gron.spellista.json', list([{fil: 'c.mp4'}], {efterarbete: 'gront', person: 'camila-herrera'}));
put(root, 'filmen/klipp/camila-herrera/plats4/inget.txt', 'ingen spellista');
put(root, 'filmen/bibliotek/viktor-berg/plats4/beslut.mp4', FILM);
put(root, 'dockan/kropp/persondockor.ts', 'export const PERSONDOCKOR = {\n  viktor: {"person":"viktor-berg"},\n  camila: {"person":"camila-herrera"},\n};\n');
put(root, '.env.local', 'HEMLIGT=1');
// A folder that is a link out of filmen/klipp/ (a junction on Windows): neither listed nor handed out.
put(outside, 'plats4/ute.spellista.json', list([{fil: 'ute.webm'}]));
put(outside, 'plats4/ute.webm', FILM);
symlinkSync(outside, path.join(root, 'filmen/klipp/lank'), 'junction');

const port = await new Promise<number>(done => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => done(p)); }); });
const here = process.cwd();
process.chdir(root);
const {server} = studioServer(port, 'provets-nyckel');
await new Promise<void>(done => server.listen(port, '127.0.0.1', done));
test.after(() => { server.close(); server.closeAllConnections(); process.chdir(here); rmSync(root, {recursive: true, force: true}); rmSync(outside, {recursive: true, force: true}); });
type Answer = {status: number; body: Buffer; headers: http.IncomingHttpHeaders};
const ask = (p: string, headers: Record<string, string> = {}): Promise<Answer> => new Promise((done, fail) => {
  const req = http.request({host: '127.0.0.1', port, path: p, headers: {host: `127.0.0.1:${port}`, ...headers}}, res => { const chunks: Buffer[] = []; res.on('data', c => chunks.push(c)); res.on('end', () => done({status: res.statusCode ?? 0, body: Buffer.concat(chunks), headers: res.headers})); });
  req.on('error', fail); req.end();
});

test('a cut-out clip and its playlist are handed out by their shape, two folders under filmen/klipp/, and nothing else is', () => {
  assert.equal(KLIPP_ROOT, 'filmen/klipp');
  assert.deepEqual(staticFile('/filmen/klipp/viktor-berg/plats4/runda16-008.utskuren-1.webm'), {file: 'filmen/klipp/viktor-berg/plats4/runda16-008.utskuren-1.webm', root: 'filmen/klipp', parts: ['viktor-berg', 'plats4', 'runda16-008.utskuren-1.webm']});
  assert.deepEqual(staticFile('/filmen/klipp/grund/plats4/vila.spellista.json')?.parts, ['grund', 'plats4', 'vila.spellista.json']);
  assert.equal(handedOut('/filmen/klipp/viktor/plats4/giv_2.mp4'), 'filmen/klipp/viktor/plats4/giv_2.mp4');
  const refused = [
    // another ending, or the right one in capitals (the after-work writes small letters; KLIPP_NAMN in scenen/spellista.ts)
    '/filmen/klipp/viktor-berg/plats4/a.txt', '/filmen/klipp/viktor-berg/plats4/a.json', '/filmen/klipp/viktor-berg/plats4/a.mov', '/filmen/klipp/viktor-berg/plats4/a.png',
    '/filmen/klipp/viktor-berg/plats4/a.WEBM', '/filmen/klipp/viktor-berg/plats4/a.webm.txt', '/filmen/klipp/viktor-berg/plats4/a.spellista.json.bak', '/filmen/klipp/viktor-berg/plats4/webm',
    // a path that climbs out, as written and as a browser cannot send it
    '/filmen/klipp/viktor-berg/plats4/../../../.env.local', '/filmen/klipp/viktor-berg/plats4/..%2f..%2f..%2f.env.local', '/filmen/klipp/viktor-berg/plats4/%2e%2e/%2e%2e/%2e%2e/.env.local',
    '/filmen/klipp/../fullmakt.json', '/filmen/klipp/viktor-berg/../../fullmakt.json', '/filmen/klipp/viktor-berg/plats4/..\\..\\x.webm',
    // a name outside the pattern: capitals, a dot first, a hidden file, a space, one folder or three
    '/filmen/klipp/Viktor/plats4/a.webm', '/filmen/klipp/viktor-berg/Plats4/a.webm', '/filmen/klipp/viktor-berg/plats4/A.webm', '/filmen/klipp/viktor-berg/plats4/.dold.webm',
    '/filmen/klipp/.dold/plats4/a.webm', '/filmen/klipp/viktor-berg/plats4/a%20b.webm', '/filmen/klipp/viktor--berg/plats4/a.webm', '/filmen/klipp/-viktor/plats4/a.webm',
    '/filmen/klipp/viktor-berg/a.webm', '/filmen/klipp/a.webm', '/filmen/klipp/viktor-berg/plats4/extra/a.webm', '/filmen/klipp/viktor-berg/plats4/', '/filmen/klipp/viktor-berg/plats4/a.webm/',
    '/filmen/klipp/viktor-berg/plats4/a.webm%00.mp4',
    // the film library beside it, and the rest of filmen/
    '/filmen/bibliotek/viktor-berg/plats4/beslut.mp4', '/filmen/bibliotek/viktor-berg/plats4.json', '/filmen/klipp.webm', '/filmen/fullmakt.json',
  ];
  for (const address of refused) assert.equal(handedOut(new URL(address, 'http://lab').pathname), null, address);
});

test('the list of dealers: who in plain words, each sequence from its playlist, each clip with its words, its join, whether its file is there, and the register\'s word on it (older than today\'s motion; chosen away)', async () => {
  const aktuell = async (person: string, kamera: string) => person === 'viktor-berg' && kamera === 'plats4' ? new Map([['r1', {aktuell: true, bort: true}], ['r2', {aktuell: false, bort: false}]]) : null;
  const {dealrar: list} = await dealrar(root, aktuell);
  // people first, then the dolls with Grunddockan first; a folder with no cut-out playlist (Camila's is a plain cut), outside the pattern, or a link is not there
  assert.deepEqual(list.map(d => [d.vem, d.namn, d.docka]), [['viktor-berg', 'Viktor', false], ['grund', 'Grunddockan', true], ['viktor', 'Viktors docka', true]]);
  const viktor = list[0];
  assert.deepEqual(viktor.sekvenser.map(s => [s.kamera, s.id, s.namn]), [['plats2', 'sida', 'Från sidan'], ['plats4', 'runda', 'Runda']], 'by camera, then name; the hidden playlist and the plain cuts are passed over');
  const runda = viktor.sekvenser[1];
  assert.equal(runda.fps, 24); assert.deepEqual(runda.bild, [1280, 720]);
  assert.deepEqual(runda.delar, [
    {src: '/filmen/klipp/viktor-berg/plats4/a.webm', rad: 'Från skon till handbytet · GIV A2.3>A2M', skrivs: 'GIV A2.3>A2M', start: 0, finns: true, gammal: false, bort: true},
    {src: '/filmen/klipp/viktor-berg/plats4/b.webm', rad: 'Kort 1 till plats 4 · GIV A2M>A3P4C1', skrivs: 'GIV A2M>A3P4C1', start: 1, finns: true, gammal: true, bort: false},
    {src: '/filmen/klipp/viktor-berg/plats4/saknas.webm', rad: 'Från plats 4 till skon · TILLBAKA A3P4C1>A2.3', skrivs: 'TILLBAKA A3P4C1>A2.3', start: 1, finns: false, gammal: false, bort: false},
  ]);
  assert.deepEqual(runda.fel, ['klipp 4 pekar utanför sin mapp eller på något som inte är en film', 'klipp 5 pekar utanför sin mapp eller på något som inte är en film', 'klipp 6 har ingen fil']);
  // a cut-out playlist that lacks something is listed with what it lacks, so that the scene can say it; one that does not read is passed over
  assert.deepEqual(list[1].sekvenser.map(s => [s.id, s.fel]), [['vila', ['klippen saknas']]]);
  assert.deepEqual(list[2].sekvenser[0].fel, ['namnet saknas', 'bildtakten saknas']);
  assert.deepEqual(list[2].sekvenser[0].delar.map(d => [d.src, d.finns, d.rad]), [['/filmen/klipp/viktor/plats4/g.webm', false, 'Klipp 1 av 1']]);
  // without the folder there is nobody
  assert.deepEqual(await dealrar(outside), {dealrar: []});
});

test('a dealer\'s name as people say it', () => {
  const dolls = new Set(['viktor', 'camila', 'tomasz']);
  assert.deepEqual(['grund', 'viktor', 'camila', 'tomasz', 'viktor-berg', 'camila-herrera', 'tomasz-x', 'linh-nguyen'].map(v => dealerNamn(v, dolls)),
    ['Grunddockan', 'Viktors docka', 'Camilas docka', 'Tomasz docka', 'Viktor', 'Camila', 'Tomasz', 'Linh']);
});

test('the server lists the dealers and hands out a clip and its playlist, in byte ranges; never through a link, never the library', async () => {
  const listed = await ask('/api/klipp');
  assert.equal(listed.status, 200); assert.match(String(listed.headers['content-type']), /^application\/json/);
  assert.deepEqual((JSON.parse(listed.body.toString()) as {dealrar: {namn: string}[]}).dealrar.map(d => d.namn), ['Viktor', 'Grunddockan', 'Viktors docka']);
  const clip = await ask('/filmen/klipp/viktor-berg/plats4/a.webm');
  assert.equal(clip.status, 200); assert.equal(clip.headers['content-type'], 'video/webm'); assert.deepEqual(clip.body, FILM);
  const part = await ask('/filmen/klipp/viktor-berg/plats4/a.webm', {range: 'bytes=100-199'});
  assert.equal(part.status, 206); assert.deepEqual(part.body, FILM.subarray(100, 200));
  const playlist = await ask('/filmen/klipp/viktor-berg/plats4/runda.spellista.json');
  assert.equal(playlist.status, 200); assert.equal(JSON.parse(playlist.body.toString()).namn, 'Runda');
  for (const p of ['/filmen/klipp/lank/plats4/ute.webm', '/filmen/klipp/lank/plats4/ute.spellista.json', '/filmen/klipp/viktor-berg/plats4/saknas.webm', '/filmen/bibliotek/viktor-berg/plats4/beslut.mp4',
    '/filmen/klipp/viktor-berg/plats4/..%2f..%2f..%2f.env.local', '/filmen/klipp/Viktor/plats4/stor.spellista.json'])
    assert.equal((await ask(p)).status, 404, p);
  assert.equal((await new Promise<number>((done, fail) => { const req = http.request({host: '127.0.0.1', port, path: '/api/klipp', method: 'POST', headers: {host: `127.0.0.1:${port}`}}, res => { res.resume(); done(res.statusCode ?? 0); }); req.on('error', fail); req.end(); })), 405);
});
