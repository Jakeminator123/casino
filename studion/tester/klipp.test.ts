// Skyddar: publiceringsskyddet och kontraktet för de utskurna klippen som 3D-scenen spelar. Servern lämnar ut en spellista
// och dess filmer under filmen/klipp/<vem>/<kamera>/ (studion/server/adresser.ts KLIPP_FILE) och listar dealrarna och deras
// sekvenser (GET /api/klipp, studion/server/klipp-routes.ts): bara de tre ändelserna, bara säkra namn, exakt två mappar ner,
// aldrig genom en länk ut ur mappen, och aldrig filmbiblioteket bredvid. Kontrollplattans vägar (GET /api/klipp/rader och
// /api/klipp/vag): registrets klipp med sin utskurna fil, bara den vars nyckel säger radens rutor, och vägväljaren på servern.
// Allt prövas i en egen tillfällig mapp, utan media.
//   node --test studion/tester/klipp.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {EFTERARBETEN, SKARNING} from '../../filmen/klipp.ts';
import {klassAv} from '../../lagret/filmregister.ts';
import {KLIPP_ROOT, handedOut, staticFile} from '../server/adresser.ts';
import {MAX_ANKARE, dealerNamn, dealrar, klippraderna, registren, stampel, vagen} from '../server/klipp-routes.ts';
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
// The control pad's register: one original of a class, four clips, the motion schema as it is, and cut-out files beside the
// clips with their keys (filmen/klipp.ts): an older version, a newer one cut from other frames, today's, and one without a key.
// And a film made from the anchor pictures alone, whose clip has his own name, no motion, and only its plain cut.
const SHA = 'b'.repeat(64), KLASS = klassAv({modell: 'kling_4', hojd: 720}), SCHEMA = readFileSync(path.join(import.meta.dirname, '../../dockan/rorelsekatalog.json'), 'utf8');
const T = EFTERARBETEN['tom-slask'].version, L = EFTERARBETEN['utan-liggande-kort'].version, U = EFTERARBETEN.utskuren.version;
const klippet = (id: string, skrivs: string, rutor: [number, number], mer: Record<string, unknown> = {}) => ({slag: 'klipp', id, skrivs, korten: 'lager', original: 'runda', rutor, fps: 24, dockrutor: rutor, dockfps: 24, rorelse: 'lyft-viktor-x', marke: '0123456789abcd', ...mer});
put(root, 'dockan/rorelsekatalog.json', SCHEMA);
put(root, 'filmen/bibliotek/viktor-berg/plats4.json', JSON.stringify({rader: [
  {slag: 'original', id: 'runda', fil: 'filmen/bibliotek/viktor-berg/plats4/runda.mp4', sha256: SHA, order: 'runda', krediter: 1, fps: 24, modell: 'kling_4', hojd: 720, styrd: 'dockans-film'},
  klippet('runda/001-till-skon', 'REDO A1>A2.3', [0, 10], {efterarbete: {namn: 'tom-slask', version: T}}),
  klippet('runda/002-p4', 'GIV A2.3>A2M>A3P4C1', [10, 30], {plats: 4, kalla: 'danilo', val: 'forval'}),
  klippet('runda/003-hem', 'TILLBAKA A3P4C1>A2M', [30, 40], {plats: 4, kalla: 'danilo'}),
  klippet('runda/004-bort', 'TILLBAKA A3P4C1>A2M', [40, 50], {plats: 4, kalla: 'danilo', val: 'bort'}),
  {slag: 'original', id: 'vila-ankare', fil: 'filmen/bibliotek/viktor-berg/plats4/vila-ankare.mp4', sha256: 'c'.repeat(64), order: 'vila-ankare', krediter: 1, fps: 24, modell: 'kling_4', hojd: 720, styrd: 'ankarbilder'},
  {slag: 'klipp', id: 'vila-ankare/tveksam', namn: 'tveksam', skrivs: 'VILA A1>A1', korten: 'lager', original: 'vila-ankare', rutor: [0, 120], fps: 24, val: 'variant'}]}));
put(root, 'filmen/klipp/viktor-berg/plats4/vila-ankare--tveksam.mp4', FILM);
const skuren = (fil: string, rutor: [number, number] | null, steg: [string, number][]) => {
  put(root, `filmen/klipp/viktor-berg/plats4/${fil}`, FILM);
  if (rutor) put(root, `filmen/klipp/viktor-berg/plats4/${fil}.nyckel`, `${JSON.stringify({skarning: SKARNING, original: SHA, rutor, fps: 24, efterarbete: steg.map(([namn, version]) => ({namn, version})), blev: {rutor: rutor[1] - rutor[0] + 1, bild: [1280, 720]}})}\n`);
};
skuren(`runda--001-till-skon.tom-slask-${T}.utan-liggande-kort-${L}.utskuren-${U - 1}.webm`, [0, 10], [['tom-slask', T], ['utan-liggande-kort', L], ['utskuren', U - 1]]);
skuren(`runda--001-till-skon.tom-slask-${T}.utan-liggande-kort-${L}.utskuren-${U}.webm`, [0, 11], [['tom-slask', T], ['utan-liggande-kort', L], ['utskuren', U]]);
skuren(`runda--002-p4.utan-liggande-kort-${L}.utskuren-${U}.webm`, [10, 30], [['utan-liggande-kort', L], ['utskuren', U]]);
skuren(`runda--003-hem.utskuren-${U}.webm`, null, []);
skuren(`runda--004-bort.utan-liggande-kort-${L}.utskuren-${U}.webm`, [40, 50], [['utan-liggande-kort', L], ['utskuren', U]]);
const PADS = '/filmen/klipp/viktor-berg/plats4/';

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
  assert.equal(await post('/api/klipp'), 405);
});
const post = (p: string) => new Promise<number>((done, fail) => { const req = http.request({host: '127.0.0.1', port, path: p, method: 'POST', headers: {host: `127.0.0.1:${port}`}}, res => { res.resume(); done(res.statusCode ?? 0); }); req.on('error', fail); req.end(); });

test('the control pad\'s clips: the registers there are, and each clip with its anchors, choice, class and the cut-out file whose key says its frames', async () => {
  assert.deepEqual(await registren(root), {registren: [{dealer: 'viktor-berg', namn: 'Viktor', kamera: 'plats4'}]});
  // (a new dealer whose register has only anchor pictures yet is not offered: there is no clip to lay out)
  mkdirSync(path.join(root, 'filmen/bibliotek/linh-nguyen'), {recursive: true});
  writeFileSync(path.join(root, 'filmen/bibliotek/linh-nguyen/plats4.json'), JSON.stringify({rader: [{slag: 'ankarbild', id: 'a1', ankare: 'A1'}]}));
  assert.deepEqual(await registren(root), {registren: [{dealer: 'viktor-berg', namn: 'Viktor', kamera: 'plats4'}]});
  rmSync(path.join(root, 'filmen/bibliotek/linh-nguyen'), {recursive: true});
  const r = await klippraderna(root, 'viktor-berg', 'plats4');
  if ('varfor' in r) assert.fail(r.varfor);
  const schema = JSON.parse(SCHEMA) as {stadier: {id: string; namn: string; hem: string}[]; ankare: {id: string; namn: string}[]};
  assert.deepEqual([r.dealer, r.namn, r.kamera, r.klasser, r.fel], ['viktor-berg', 'Viktor', 'plats4', [KLASS], 0]);
  assert.deepEqual(r.stadier, schema.stadier.map(s => ({id: s.id, namn: s.namn, hem: s.hem})), 'the stages as the motion schema has them');
  assert.deepEqual(r.ankare, schema.ankare.map(a => ({id: a.id, namn: a.namn})));
  assert.deepEqual(r.rader.map(x => [x.id, x.namn, x.stadium, x.ankare, x.kalla, x.val, x.aktuell, x.klass, x.rad, x.ur, x.sekund]), [
    ['runda/001-till-skon', null, 'REDO', ['A1', 'A2.3'], null, null, false, KLASS, 'Från vilan till skon', 'film 1', 0],
    ['runda/002-p4', null, 'GIV', ['A2.3', 'A2M', 'A3P4C1'], 'danilo', 'forval', false, KLASS, 'Kort 1 till plats 4', 'film 1', 0.4],
    ['runda/003-hem', null, 'TILLBAKA', ['A3P4C1', 'A2M'], 'danilo', null, false, KLASS, 'Från plats 4 till handbytet', 'film 1', 1.3],
    ['runda/004-bort', null, 'TILLBAKA', ['A3P4C1', 'A2M'], 'danilo', 'bort', false, KLASS, 'Från plats 4 till handbytet', 'film 1', 1.7],
    ['vila-ankare/tveksam', 'tveksam', 'VILA', ['A1', 'A1'], null, 'variant', true, KLASS, 'Vila', 'film 2', 0],
  ], 'made for a motion whose file is not there: not today\'s; a clip from the anchor pictures alone has no motion to be behind');
  // The highest version whose key says the row's frames: the newer one of the first clip is cut from other frames, the third
  // has no key, and the named one is only cut, not cut out.
  assert.deepEqual(r.rader.map(x => x.utskuren), [
    {src: `${PADS}runda--001-till-skon.tom-slask-${T}.utan-liggande-kort-${L}.utskuren-${U - 1}.webm`, version: U - 1, steg: [`tom-slask ${T}`, `utan-liggande-kort ${L}`, `utskuren ${U - 1}`], nu: false},
    {src: `${PADS}runda--002-p4.utan-liggande-kort-${L}.utskuren-${U}.webm`, version: U, steg: [`utan-liggande-kort ${L}`, `utskuren ${U}`], nu: true},
    null,
    {src: `${PADS}runda--004-bort.utan-liggande-kort-${L}.utskuren-${U}.webm`, version: U, steg: [`utan-liggande-kort ${L}`, `utskuren ${U}`], nu: true},
    null,
  ]);
  for (const x of r.rader) if (x.utskuren) assert.equal(handedOut(x.utskuren.src), x.utskuren.src.slice(1), 'an address the server hands out');
  assert.ok('varfor' in await klippraderna(root, 'anna', 'plats4'), 'no register, no clips');
});

test('the pad reads the rows again when his notes change: a judgment moves the automatic default', async () => {
  const fore = await stampel(root, 'viktor-berg', 'plats4');
  assert.equal(await stampel(root, 'viktor-berg', 'plats4'), fore, 'nothing changed: the same stamp, and the rows are answered from what was read');
  put(root, 'domen/anteckningar.json', JSON.stringify({notes: [{id: 1, choice: 'inte-bra', at: '2026-12-05T12:00:00Z'}]}));
  assert.notEqual(await stampel(root, 'viktor-berg', 'plats4'), fore);
  rmSync(path.join(root, 'domen/anteckningar.json'));
  assert.equal(await stampel(root, 'viktor-berg', 'plats4'), fore);
});

test('the path chooser on the server: the parts that play the path as the scene plays a sequence, what he chose kept, and what is missing', async () => {
  const v = await vagen(root, 'viktor-berg', 'plats4', ['A1', 'A2.3', 'A2M', 'A3P4C1', 'A2M']);
  if ('varfor' in v) assert.fail(v.varfor);
  assert.deepEqual(v.delar, [
    {fran: 0, till: 1, id: 'runda/001-till-skon', grund: 'forval', src: `${PADS}runda--001-till-skon.tom-slask-${T}.utan-liggande-kort-${L}.utskuren-${U - 1}.webm`, skrivs: 'REDO A1>A2.3', finns: true, gammal: true, rad: 'Från vilan till skon · REDO A1>A2.3', start: 0, fps: 24},
    {fran: 1, till: 3, id: 'runda/002-p4', grund: 'forval', src: `${PADS}runda--002-p4.utan-liggande-kort-${L}.utskuren-${U}.webm`, skrivs: 'GIV A2.3>A2M>A3P4C1', finns: true, gammal: true, rad: 'Kort 1 till plats 4 · GIV A2.3>A2M>A3P4C1', start: 1, fps: 24},
    // (the register's automatic förval for the way home, though it is not cut out: suggested, and said)
    {fran: 3, till: 4, id: 'runda/003-hem', grund: 'forval', src: null, skrivs: 'TILLBAKA A3P4C1>A2M', finns: false, gammal: true, rad: 'Från plats 4 till handbytet · TILLBAKA A3P4C1>A2M', start: 0, fps: 24},
  ]);
  assert.deepEqual(v.saknas, ['Klippet från A3P4C1 till A2M är inte utskuret']);
  assert.equal(v.satt, 1);
  assert.deepEqual(v.steg.map(s => s.bitar.map(b => [b.fran, b.till, b.grupper])), [
    [[0, 1, [{klass: KLASS, forval: 'runda/001-till-skon', forvalHans: false, varianter: [], oklassade: [], bort: []}]]],
    [[1, 3, [{klass: KLASS, forval: 'runda/002-p4', forvalHans: true, varianter: [], oklassade: [], bort: []}]]],
    [],
    [[3, 4, [{klass: KLASS, forval: 'runda/003-hem', forvalHans: false, varianter: [], oklassade: [], bort: ['runda/004-bort']}]]],
  ]);
  assert.deepEqual(v.skarvar, [{vid: 'A2.3', forra: 'runda/001-till-skon', nasta: 'runda/002-p4', ord: []}, {vid: 'A3P4C1', forra: 'runda/002-p4', nasta: 'runda/003-hem', ord: []}]);
  // what he chose is played where he chose it, also a clip with no file (the scene passes it over and says so)
  const vald = await vagen(root, 'viktor-berg', 'plats4', ['A1', 'A2.3', 'A2M', 'A3P4C1', 'A2M'], [{fran: 3, id: 'runda/003-hem'}]);
  if ('varfor' in vald) assert.fail(vald.varfor);
  assert.deepEqual(vald.delar.map(d => [d.id, d.grund, d.finns]), [['runda/001-till-skon', 'forval', true], ['runda/002-p4', 'forval', true], ['runda/003-hem', 'vald', false]]);
});

test('the server answers the pad\'s routes, and refuses what is not a person, a camera, a path or a choice', async () => {
  const json = async (p: string) => { const a = await ask(p); return {status: a.status, body: JSON.parse(a.body.toString()) as Record<string, unknown>}; };
  assert.deepEqual((await json('/api/klipp/rader')).body, {registren: [{dealer: 'viktor-berg', namn: 'Viktor', kamera: 'plats4'}]});
  const rader = await json('/api/klipp/rader?dealer=viktor-berg&kamera=plats4');
  assert.equal(rader.status, 200); assert.equal((rader.body.rader as unknown[]).length, 5);
  const vag = await json('/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=A1,A2.3,A2M,A3P4C1,A2M&klipp=3:runda/003-hem');
  assert.equal(vag.status, 200);
  assert.deepEqual((vag.body.delar as {id: string | null}[]).map(d => d.id), ['runda/001-till-skon', 'runda/002-p4', 'runda/003-hem']);
  const klassen = await json(`/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=A1,A2.3&klass=${encodeURIComponent('runway · 4k')}`);
  assert.deepEqual(klassen.body.saknas, ['Inget klipp i klassen runway · 4k går från A1 till A2.3']);
  for (const p of ['/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=A1,../x', '/api/klipp/vag?dealer=Viktor&kamera=plats4&ankare=A1', '/api/klipp/rader?dealer=viktor-berg',
    '/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=A1,A2.3&klipp=x', `/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=${Array(MAX_ANKARE + 1).fill('A1').join(',')}`]) {
    const a = await json(p);
    assert.equal(a.status, 400, p); assert.equal(typeof a.body.error, 'string', p);
  }
  assert.equal((await ask('/api/klipp/rader?dealer=anna&kamera=plats4')).status, 404);
  assert.equal((await ask('/api/klipp/annat')).status, 404);
  assert.equal(await post('/api/klipp/vag?dealer=viktor-berg&kamera=plats4&ankare=A1,A2.3'), 405);
});
