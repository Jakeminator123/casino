import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {handleKallsegment} from '../server/kallsegment-routes.ts';
import {kallsegmentAv} from '../../dockan/editor/tagning.ts';

test('de uppmätta händerna i hela kortmomentet spelas i källans tempo och kan öppnas igen från en tagning', async t => {
  const server = createServer((req, res) => void handleKallsegment(req, res, new URL(req.url!, 'http://localhost')));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  for (const [id, antal, fran, till] of [['VAND-EGET', 115, 160.117, 163.917], ['KORT-IN', 179, 216.983, 222.917]] as const) {
    const svar: Response = await fetch('http://127.0.0.1:' + addr.port + '/api/kallsegment/' + id + '/rorelse?docka=grund');
    assert.equal(svar.status, 200);
    const m = await svar.json();
    assert.equal(m.frameCount, antal);
    assert.deepEqual(m.kallsegment.sekunder, [fran, till]);
    assert.ok(m.frames.every((f: {card: unknown}) => f.card === null));
    assert.equal(kallsegmentAv('kallsegment-' + id.toLowerCase()), id);
  }
});

test('studion visar ett saknat kroppsspår som ospelbart och anger vilken rörelse som saknas', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'kallsegment-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  const dir = path.join(root, '.runtime/kallrorelser');
  await mkdir(dir, {recursive: true});
  const p = {id: 'A-H-1', kalla: 'danilo', kat: 'VANTA', hand: 'H', franSekund: 1, tillSekund: 2,
    saker: 'hog', syns: 1, spelbar: true, spar: 'spar-00000000000000000000.json', franRuta: 0, slutExklusiv: 2};
  await writeFile(path.join(dir, 'index.json'), JSON.stringify({version: 1, segment: [p]}));
  const server = createServer((req, res) => void handleKallsegment(req, res, new URL(req.url!, 'http://localhost'), root));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const api = 'http://127.0.0.1:' + addr.port + '/api/kallsegment';
  const {segment} = await (await fetch(api)).json();
  assert.equal(segment[0].spelbar, false);
  assert.equal(segment[0].spar, undefined);
  assert.equal((await fetch(api + '/A-H-1/rorelse')).status, 422);
  assert.equal((await fetch(api + '/A-H-2/rorelse')).status, 404);
  assert.equal((await fetch(api, {method: 'POST'})).status, 405);
});
