// Skyddar: kontraktet mellan Karta och täckningen (studion/server/tackning-routes.ts, filmen/spelsteg.ts): listan över
// dealrar, en dealers täckning från en kamera och täckningen för en dealer utan film, och att fel adress, fel person och
// annat än GET får svar i ord. Vägarna frågas i en egen tillfällig mapp med ett litet rörelseschema, två av repots
// rörelsefiler och ett litet register: det riktiga registret läses aldrig.
//   node --test studion/tester/tackning-routes.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import type {Dealer, Tackning} from '../../filmen/spelsteg.ts';
import {registretsFil, somText, type Register} from '../../lagret/filmregister.ts';
import {handleTackning} from '../server/tackning-routes.ts';

const root = mkdtempSync(path.join(tmpdir(), 'tackning-routes-'));
const put = (rel: string, body: string) => { const file = path.join(root, rel); mkdirSync(path.dirname(file), {recursive: true}); writeFileSync(file, body); };
put('dockan/rorelsekatalog.json', JSON.stringify({
  stadier: ['REDO', 'SPELARENS TUR'].map(id => ({id})),
  ankare: ['A1', 'A1V', 'A2.3'].map(id => ({id})),
  rorelser: [{id: 'TILL-SKON', stadium: 'REDO', skrivs: 'REDO A1>A2.3', lyfta: ['lyft-grund-till-skon']}, {id: 'PEKA', stadium: 'SPELARENS TUR', skrivs: 'SPELARENS TUR Pn A1V>A1V', lyfta: ['lyft-grund-peka-pekfinger-p4']}],
}));
const RORELSER = path.resolve(import.meta.dirname, '../../dockan/rorelser');
for (const namn of ['lyft-viktor-till-skon', 'lyft-viktor-peka-pekfinger-p4']) put(`dockan/rorelser/${namn}.json`, readFileSync(path.join(RORELSER, `${namn}.json`), 'utf8'));
put(registretsFil('viktor-berg', 'plats4'), somText({rader: [
  {slag: 'original', id: 'film-1', fil: 'filmen/bibliotek/viktor-berg/plats4/film-1.mp4', sha256: 'a'.repeat(64), order: 'viktor-film-1', krediter: 100, fps: 24},
  {slag: 'klipp', id: 'film-1/till-skon', skrivs: 'REDO A1>A2.3', korten: 'lager', original: 'film-1', rutor: [0, 24], fps: 24, dockrutor: [6, 30], dockfps: 30, rorelse: 'lyft-viktor-till-skon', marke: '0123456789abcd'},
]} as unknown as Register));

const server = http.createServer((req, res) => { void handleTackning(req, res, new URL(req.url ?? '/', 'http://127.0.0.1'), root).then(var_ => { if (!var_) res.writeHead(404).end('inte täckningens'); }); });
await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
const port = (server.address() as net.AddressInfo).port;
test.after(() => { server.close(); server.closeAllConnections(); rmSync(root, {recursive: true, force: true}); });
const ask = async (p: string, method = 'GET') => { const res = await fetch(`http://127.0.0.1:${port}${p}`, {method}), text = await res.text(); let json: any = null; try { json = JSON.parse(text); } catch { /* ingen JSON */ } return {status: res.status, text, json}; };

test('a dealer\'s coverage from a camera: the step with a clip has film, and everything above is counted from the steps', async () => {
  const {status, json} = await ask('/api/tackning/viktor-berg/plats4'), t = json as Tackning;
  assert.equal(status, 200);
  assert.deepEqual([t.person, t.kamera, t.docka, t.klipp], ['viktor-berg', 'plats4', 'viktor', 1]);
  assert.deepEqual(t.hela, {finns: 1, av: 2, status: 'delvis'});
  assert.deepEqual(t.steg.map(s => [s.steg, s.ord, s.klipp]), [['A1>A2.3', 'Från vilan till skon', 1], ['A1V>A1V|PEKA|P4', 'Pekar på plats 4', 0]]);
  assert.deepEqual([t.rorelser['TILL-SKON'].status, t.rorelser.PEKA.status, t.stadier.REDO.status, t.stadier['SPELARENS TUR'].status], ['hel', 'saknas', 'hel', 'saknas']);
  assert.deepEqual([t.ankare.A1.status, t.ankare['A2.3'].status, t.ankare.A1V.status, t.spelarplatser[4].status], ['hel', 'hel', 'saknas', 'saknas']);
  assert.deepEqual(t.filer['till-skon'], {finns: 1, av: 1, status: 'hel', film: true});
});

test('the dealers: everyone with a doll or a register, and a dealer without film lacks every step the doll can do', async () => {
  const lista = (await ask('/api/tackning')).json.dealrar as Dealer[];
  assert.deepEqual(lista.find(d => d.person === 'viktor-berg'), {person: 'viktor-berg', docka: 'viktor', kameror: [{kamera: 'plats4', klipp: 1, hela: {finns: 1, av: 2, status: 'delvis'}}]});
  assert.deepEqual(lista.find(d => d.person === 'linh-nguyen'), {person: 'linh-nguyen', docka: 'linh', kameror: []}, 'a person with a doll and no register is a dealer too');
  const utan = (await ask('/api/tackning/viktor-berg')).json as Tackning;
  assert.deepEqual([utan.kamera, utan.klipp, utan.hela], [null, 0, {finns: 0, av: 2, status: 'saknas'}]);
});

test('what is not there is said in words, and nothing but GET is taken', async () => {
  assert.deepEqual([(await ask('/api/tackning/viktor-berg/plats9')).status, (await ask('/api/tackning/ingen-sadan')).status, (await ask('/api/tackning/a/b/c')).status], [404, 404, 404]);
  assert.match((await ask('/api/tackning/viktor-berg/plats9')).json.error, /inget filmregister/);
  assert.equal((await ask('/api/tackning/Viktor/plats4')).status, 400);
  assert.equal((await ask('/api/tackning/viktor-berg/plats4', 'POST')).status, 405);
  assert.equal((await ask('/api/annat')).text, 'inte täckningens');
});
