// Skyddar: kontraktet mellan Karta och filmregistret (studion/server/film-routes.ts, lagret/filmregister.ts) och att valet är
// hans. GET ger en persons klipp per sekvens, med förvalet, varianterna och de oklassade, det som spelas (hans förval eller
// det automatiska, och om det är osäkert), aktuell, rörelsen och dess namn i
// ord (som Dockan och Rundan skriver den, med källan Danilo, Frasse eller egen), originalet i ord, och den skurna filen när
// den ligger där och annars varför (efterarbetet har inget verktyg, eller klippet är inte skuret); POST sätter valet för ett
// klipp, och ett nytt förval gör det förra till en variant. Ett val som inte kommer från en flik som servern själv håller
// öppen (en agents sida, ett anrop utan sida, en annan webbplats) vägras med ord, och inget skrivs; ett okänt klipp, en okänd
// person och en trasig kropp ger fel i ord. Servern startas i en egen tillfällig mapp med ett litet rörelseschema, två av
// repots rörelsefiler och ett litet register: det riktiga registret och riktiga filmer läses aldrig.
//   node --test studion/tester/film-routes.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {rorelsensMarke} from '../../dockan/editor/tagning.ts';
import {registretsFil, sekvensAv, somText, type Register} from '../../lagret/filmregister.ts';
import {lockFile} from '../../lagret/write-lock.ts';
import {studioServer} from '../server/server.ts';
import {originaletsNamn, rorelsensNamn, type Filmregistret, type KlippRad, type RegistretIListan, type Valt} from '../server/film-routes.ts';

const root = mkdtempSync(path.join(tmpdir(), 'film-routes-'));
const put = (rel: string, body: string) => { const file = path.join(root, rel); mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, body); };
/** Ett litet rörelseschema med samma slags former som dockan/rorelsekatalog.json. */
put('dockan/rorelsekatalog.json', JSON.stringify({
  stadier: ['REDO', 'SPELARENS TUR'].map(id => ({id})),
  ankare: ['A1', 'A1V', 'A2.3'].map(id => ({id})),
  rorelser: [{id: 'TILL-SKON', skrivs: 'REDO A1>A2.3', lyfta: ['lyft-grund-till-skon']}, {id: 'PEKA', skrivs: 'SPELARENS TUR Pn A1V>A1V', lyfta: ['lyft-grund-peka-p4']}],
}));
// Rörelserna klippen till skon är gjorda efter, ur repots dockan/rorelser/: vår egen väg ur vilan till skon och Danilos. Ett
// klipp med rörelsens märke är aktuellt; peka har ingen rörelsefil och är det inte.
const RORELSER = path.resolve(import.meta.dirname, '../../dockan/rorelser');
const EGEN = 'lyft-viktor-till-skon', DANILOS = 'lyft-viktor-fler-danilo-till-skon-a1-a23';
const rorelsen = (namn: string) => readFileSync(path.join(RORELSER, `${namn}.json`), 'utf8');
for (const namn of [EGEN, DANILOS]) put(`dockan/rorelser/${namn}.json`, rorelsen(namn));
const MARKE = rorelsensMarke(JSON.parse(rorelsen(EGEN))), ANNAT = '0123456789abcd';
const bord = () => ({paFilten: [], iHanden: 0, iSlasken: 0});
const klipp = (id: string, rutor: [number, number], extra: object = {}) => ({slag: 'klipp', id: `film-1/${id}`, skrivs: 'REDO A1>A2.3', korten: 'lager', original: 'film-1', rutor, fps: 24,
  dockrutor: [rutor[0] + 6, rutor[1] + 6], dockfps: 30, rorelse: EGEN, marke: MARKE, ...extra});
const peka = (id: string, rutor: [number, number], extra: object) => klipp(id, rutor, {skrivs: 'SPELARENS TUR P4 A1V>A1V', plats: 4, korten: 'i bilden', fore: bord(), efter: bord(), rorelse: 'lyft-viktor-peka-p4', ...extra});
/**
 * Tre tagningar av sekvensen till skon (ett förval av vår egen väg, en oklassad av Danilos, en variant med efterarbete) och
 * två bundna klipp av peka, det andra med ett efterarbete som inget verktyg har.
 */
const REGISTER = {rader: [
  {slag: 'original', id: 'film-1', fil: 'filmen/bibliotek/viktor-berg/plats4/film-1.mp4', sha256: 'a'.repeat(64), order: 'viktor-film-1', krediter: 100, fps: 24},
  klipp('till-skon', [0, 24], {val: 'forval', omdome: [12]}),
  klipp('till-skon-2', [24, 48], {rorelse: DANILOS, marke: ANNAT}),
  klipp('till-skon-3', [48, 72], {efterarbete: {namn: 'tom-slask', version: 1}, val: 'variant'}),
  peka('peka', [72, 96], {bundenTill: {efter: 'film-1/peka-2'}}),
  peka('peka-2', [96, 120], {bundenTill: {fore: 'film-1/peka'}, efterarbete: {namn: 'utan-verktyg', version: 1}}),
]} as unknown as Register;
const REG = registretsFil('viktor-berg', 'plats4');
put(REG, somText(REGISTER));
put(registretsFil('anna', 'plats4'), '{"rader": [');
// De skurna filerna: snittet till skon, och snittet och klippet med efterarbetet för den tredje tagningen; inget för peka.
for (const f of ['film-1--till-skon.mp4', 'film-1--till-skon-3.mp4', 'film-1--till-skon-3.tom-slask-1.mp4']) put(`filmen/klipp/viktor-berg/plats4/${f}`, f);

const port = await new Promise<number>(done => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => done(p)); }); });
const here = process.cwd();
process.chdir(root);
const {server} = studioServer(port, 'provets-nyckel');
await new Promise<void>(done => server.listen(port, '127.0.0.1', done));
test.after(() => { server.close(); server.closeAllConnections(); process.chdir(here); rmSync(root, {recursive: true, force: true}); });

const OWN = `http://127.0.0.1:${port}`, STUDIONS = {origin: OWN, 'sec-fetch-site': 'same-origin'};
type Answer = {status: number; text: string; json: any};
/** En fråga till servern med dess egen Host, de huvuden som ges och en kropp (JSON när den inte är text). */
function ask(p: string, {method = 'GET', headers = {}, body}: {method?: string; headers?: Record<string, string>; body?: unknown} = {}): Promise<Answer> {
  const data = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body);
  return new Promise((done, fail) => {
    const req = http.request({host: '127.0.0.1', port, path: p, method, headers: {host: `127.0.0.1:${port}`, ...data !== undefined ? {'content-type': 'application/json'} : {}, ...headers}}, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => { const text = Buffer.concat(chunks).toString('utf8'); let json: unknown = null; try { json = JSON.parse(text); } catch { /* ingen JSON */ } done({status: res.statusCode ?? 0, text, json}); });
    });
    req.on('error', fail);
    req.end(data);
  });
}
const ADRESS = '/api/filmregister/viktor-berg/plats4';
const valj = (body: unknown, headers: Record<string, string> = STUDIONS) => ask(ADRESS, {method: 'POST', headers, body});
const text = () => readFileSync(path.join(root, REG), 'utf8');
const valen = () => Object.fromEntries((JSON.parse(text()).rader as {slag: string; id: string; val?: string}[]).filter(r => r.slag === 'klipp').map(r => [r.id, r.val ?? null]));
/** Ids per sekvens: förvalet, varianterna och de oklassade. */
const ider = (s: {forval: KlippRad | null; varianter: KlippRad[]; oklassade: KlippRad[]} | null) => s && [s.forval?.id ?? null, s.varianter.map(k => k.id), s.oklassade.map(k => k.id)];

/**
 * En flik i studion som en människas sida öppnar den (studion/server/flik-sidan.ts): dess ström hålls öppen tills stang. Bara
 * en sådan flik gör ett val till hans.
 */
function oppnaFlik(id: string): Promise<{stang: () => Promise<void>}> {
  return new Promise((done, fail) => {
    const req = http.request({host: '127.0.0.1', port, path: `/tab/events?id=${id}&page=${encodeURIComponent('/studio/karta/')}`, headers: {host: `127.0.0.1:${port}`, 'sec-fetch-site': 'same-origin'}}, res => {
      assert.equal(res.statusCode, 200);
      res.once('data', () => done({stang: async () => {
        req.destroy();
        for (let i = 0; i < 100; i++) { if ((await ask('/health')).json.tabs.open === 0) return; await new Promise(r => setTimeout(r, 20)); }
        throw Error('fliken stängdes inte');
      }}));
    });
    req.on('error', fail); req.end();
  });
}

test('the list of registers, and a register that is not there, a name that cannot be one and an address that is none', async () => {
  const lista = await ask('/api/filmregister');
  assert.equal(lista.status, 200);
  assert.deepEqual((lista.json as {registren: RegistretIListan[]}).registren, [
    {person: 'anna', kamera: 'plats4', fil: 'filmen/bibliotek/anna/plats4.json', sekvenser: 0, klipp: 0, fel: 1},
    {person: 'viktor-berg', kamera: 'plats4', fil: REG, sekvenser: 2, klipp: 5, fel: 0},
  ]);
  const okand = await ask('/api/filmregister/okand/plats4');
  assert.equal(okand.status, 404); assert.match(okand.json.error, /Det finns inget filmregister för okand från plats4/);
  assert.equal((await ask('/api/filmregister/Viktor/plats4')).status, 400);
  assert.equal((await ask('/api/filmregister/viktor-berg')).status, 404);
  assert.equal((await ask('/api/filmregister/viktor-berg/plats4/extra')).status, 404);
  assert.equal((await ask('/api/filmregister', {method: 'POST'})).status, 405);
  assert.equal((await ask(ADRESS, {method: 'PUT'})).status, 405);
});

test('GET gives the sekvenser in the register\'s order, with förval, variants and unclassified, aktuell, the motion in words and the cut file where it lies', async () => {
  const svar = await ask(ADRESS);
  assert.equal(svar.status, 200);
  const r = svar.json as Filmregistret;
  assert.deepEqual([r.person, r.kamera, r.fil, r.fel], ['viktor-berg', 'plats4', REG, []]);
  assert.deepEqual(r.sekvenser.map(s => [s.sekvens, s.skrivs]), [['REDO A1>A2.3', 'REDO A1>A2.3'],
    [sekvensAv({skrivs: 'SPELARENS TUR P4 A1V>A1V', korten: 'i bilden', fore: bord()}), 'SPELARENS TUR P4 A1V>A1V']]);
  const [skon, pek] = r.sekvenser;
  assert.deepEqual(ider(skon), ['film-1/till-skon', ['film-1/till-skon-3'], ['film-1/till-skon-2']]);
  assert.deepEqual(skon.forval, {id: 'film-1/till-skon', namn: null, kalla: null, val: 'forval', aktuell: true, rorelse: EGEN, rorelsensNamn: 'Ur vilan till skon: egen',
    original: 'film-1', ur: 'film 1', rutor: [0, 24], fps: 24, antal: 25, efterarbete: null, bundenTill: null, omdome: [12],
    skuren: '/filmen/klipp/viktor-berg/plats4/film-1--till-skon.mp4', snitt: '/filmen/klipp/viktor-berg/plats4/film-1--till-skon.mp4', utanKort: null, saknas: null} satisfies KlippRad);
  const [tredje] = skon.varianter, [andra] = skon.oklassade;
  assert.deepEqual([tredje.val, tredje.aktuell, tredje.efterarbete, tredje.skuren, tredje.snitt, tredje.saknas], ['variant', true, {namn: 'tom-slask', version: 1},
    '/filmen/klipp/viktor-berg/plats4/film-1--till-skon-3.tom-slask-1.mp4', '/filmen/klipp/viktor-berg/plats4/film-1--till-skon-3.mp4', null], 'the cut with its aftertreatment, and the plain cut');
  assert.deepEqual([andra.val, andra.aktuell, andra.rorelse, andra.rorelsensNamn, andra.skuren, andra.snitt, andra.saknas], [null, false, DANILOS, 'Till skon: Danilo', null, null, 'snitt'],
    'Danilo\'s way, made after another version of it, and not cut');
  assert.deepEqual(ider(pek), [null, [], ['film-1/peka', 'film-1/peka-2']]);
  // What plays: his förval; where he has none, the automatic one, uncertain where the rules cannot part two takes (the same
  // film, neither made for today's motion, neither cut out).
  assert.deepEqual([skon.spelas, skon.automatiskt, skon.osakert, skon.kalla], ['film-1/till-skon', false, false, null]);
  assert.deepEqual([pek.spelas, pek.automatiskt, pek.osakert], ['film-1/peka', true, true]);
  assert.deepEqual(pek.oklassade.map(k => [k.aktuell, k.bundenTill, k.rorelsensNamn, k.saknas]),
    [[false, {efter: 'film-1/peka-2'}, null, 'snitt'], [false, {fore: 'film-1/peka'}, null, 'efterarbete']], 'no motion file: not aktuell and no name; an aftertreatment without a tool waits for it');
  // The address is one the server hands out.
  assert.equal((await ask(skon.forval!.skuren!)).text, 'film-1--till-skon.mp4');
  // A register that does not read is said in words, not thrown.
  const anna = await ask('/api/filmregister/anna/plats4');
  assert.equal(anna.status, 200); assert.deepEqual([anna.json.sekvenser, anna.json.fel], [[], ['Registret är inte giltig JSON.']]);
});

test('an original in words, without its id: a round and its part, the markers, the named films, and the place of an unknown one', () => {
  const originalen = ['tva-givar', 'beslut', 'runda16-1', 'runda16-3', 'marker-p5-p7', 'runda56-1191-1741', 'runda56-1122-1191', 'runda56-5220-5872', 'nagot-nytt'];
  assert.deepEqual(['runda16-3', 'runda56-1122-1191', 'runda56-1191-1741', 'runda56-5220-5872', 'marker-p5-p7', 'beslut', 'tva-givar', 'nagot-nytt'].map(id => originaletsNamn(id, originalen)), [
    'rundan med 16 kort, del 3', 'rundan med 56 kort, del 1', 'rundan med 56 kort, del 2', 'rundan med 56 kort, del 3',
    'markerna till plats 5–7', 'spelarbesluten och insamlingen', 'de två givarna', 'film 9']);
  assert.equal(originaletsNamn('borta', originalen), null);
});

test('a motion in words as Dockan and the round name its step, with its source after: Danilo, Frasse or our own', () => {
  const namn = (fil: string) => rorelsensNamn(fil, JSON.parse(rorelsen(fil)));
  assert.deepEqual([EGEN, DANILOS, 'lyft-viktor-vantan-danilo-2', 'lyft-viktor-vila-danilo-3', 'lyft-viktor-fler-frasse-vila-1'].map(namn),
    ['Ur vilan till skon: egen', 'Till skon: Danilo', 'Väntan 2: Danilo', 'Slinga genom vilan 3: Danilo', 'Byt viloställning: Frasse']);
  assert.equal(rorelsensNamn('lyft-viktor-trasig', {fps: 30} as never), null, 'a motion that cannot be played has no name');
});

test('his choice from his tab: a new förval makes the former one a variant, and null takes the choice away', async (t) => {
  const flik = await oppnaFlik('0f1e2d3c-0000-4000-8000-000000000001');
  t.after(() => flik.stang());
  const forval = await valj({id: 'film-1/till-skon-2', val: 'forval', flik: '0f1e2d3c-0000-4000-8000-000000000001'});
  assert.equal(forval.status, 200, forval.text);
  const svar = forval.json as Valt;
  assert.deepEqual([svar.fel, svar.sekvens?.sekvens], [[], 'REDO A1>A2.3']);
  assert.deepEqual(ider(svar.sekvens), ['film-1/till-skon-2', ['film-1/till-skon', 'film-1/till-skon-3'], []], 'what he once chose is kept as a variant');
  assert.deepEqual(valen(), {'film-1/till-skon': 'variant', 'film-1/till-skon-2': 'forval', 'film-1/till-skon-3': 'variant', 'film-1/peka': null, 'film-1/peka-2': null}, 'written on the rows');
  const inget = await valj({id: 'film-1/till-skon-2', val: null, flik: '0f1e2d3c-0000-4000-8000-000000000001'});
  assert.equal(inget.status, 200);
  assert.deepEqual(ider(inget.json.sekvens), [null, ['film-1/till-skon', 'film-1/till-skon-3'], ['film-1/till-skon-2']]);
  assert.deepEqual([inget.json.sekvens.spelas, inget.json.sekvens.automatiskt], ['film-1/till-skon', true], 'without his förval one is chosen, among his variants too, and none is written');
  assert.equal(valen()['film-1/till-skon'], 'variant');
  const variant = await valj({id: 'film-1/peka-2', val: 'variant', flik: '0f1e2d3c-0000-4000-8000-000000000001'});
  assert.deepEqual(ider(variant.json.sekvens), [null, ['film-1/peka-2'], ['film-1/peka']], 'the answer is the clip\'s own sekvens');

  // A clip, a person or a body that is not one: an error in words, and nothing written.
  const fore = text();
  const fall: [unknown, number, RegExp, string?][] = [
    [{id: 'film-1/borta', val: 'forval'}, 404, /Klippet film-1\/borta finns inte/],
    [{id: 'film-1', val: 'variant'}, 404, /Klippet film-1 finns inte/],
    [{id: 'film-1/till-skon', val: 'kanske'}, 400, /förval \(forval\), variant, bort eller inget/],
    [{id: 'film-1/till-skon'}, 400, /förval \(forval\), variant, bort eller inget/],
    [{val: 'forval'}, 400, /Säg vilket klipp/],
    [[1, 2], 400, /\{id, val, flik\}/],
    ['{"id": "film-1/till-skon", "val": "forv', 400, /inte giltig JSON/],
    [{id: 'film-1/till-skon', val: 'forval', extra: 'x'.repeat(5000)}, 413, /för stort/],
  ];
  for (const [kropp, status, ord] of fall) {
    const b = typeof kropp === 'string' || Array.isArray(kropp) ? kropp : {...kropp as object, flik: '0f1e2d3c-0000-4000-8000-000000000001'};
    const a = await valj(b);
    assert.equal(a.status, status, `${JSON.stringify(kropp).slice(0, 60)}: ${a.text}`); assert.match(a.json?.error ?? '', ord);
  }
  assert.equal((await ask(ADRESS, {method: 'POST', headers: STUDIONS})).status, 415, 'no JSON');
  const okand = await ask('/api/filmregister/okand/plats4', {method: 'POST', headers: STUDIONS, body: {id: 'film-1/till-skon', val: 'forval', flik: '0f1e2d3c-0000-4000-8000-000000000001'}});
  assert.equal(okand.status, 404); assert.match(okand.json.error, /inget filmregister för okand/);
  assert.ok(!existsSync(lockFile(root, registretsFil('okand', 'plats4'))) && !existsSync(path.join(root, registretsFil('okand', 'plats4'))), 'no lock and no register for a person who has none');
  const trasig = await ask('/api/filmregister/anna/plats4', {method: 'POST', headers: STUDIONS, body: {id: 'film-1/x', val: 'forval', flik: '0f1e2d3c-0000-4000-8000-000000000001'}});
  assert.equal(trasig.status, 409); assert.match(trasig.json.error, /går inte att läsa/);
  assert.equal(text(), fore, 'nothing is written');
});

test('a choice from an agent\'s page, without a page or from another website is refused in words, and nothing is written', async () => {
  const fore = text(), val = {id: 'film-1/till-skon-3', val: 'forval'};
  const vagras: [string, unknown, Record<string, string>][] = [
    ['an agent\'s page (?robot=1, headless Chrome): no tab of its own', {...val, flik: null}, STUDIONS],
    ['a page that names no tab', val, STUDIONS],
    ['a page that names a tab the server does not hold open', {...val, flik: '0f1e2d3c-0000-4000-8000-000000000009'}, STUDIONS],
    ['a call without a page', {...val, flik: '0f1e2d3c-0000-4000-8000-000000000009'}, {}],
    ['another website', {...val, flik: '0f1e2d3c-0000-4000-8000-000000000009'}, {origin: 'https://example.com', 'sec-fetch-site': 'cross-site'}],
    ['another server of this computer', {...val, flik: '0f1e2d3c-0000-4000-8000-000000000009'}, {origin: 'http://127.0.0.1:4320', 'sec-fetch-site': 'same-site'}],
  ];
  for (const [vem, kropp, huvuden] of vagras) assert.equal((await valj(kropp, huvuden)).status, 403, vem);
  const agent = await valj({...val, flik: null});
  assert.match(agent.json.error, /Valet är Jakobs/);
  // A tab that was his counts only while it holds its stream open.
  const flik = await oppnaFlik('0f1e2d3c-0000-4000-8000-000000000002');
  await flik.stang();
  assert.equal((await valj({...val, flik: '0f1e2d3c-0000-4000-8000-000000000002'})).status, 403, 'a closed tab');
  assert.equal(text(), fore, 'nothing is written');
});
