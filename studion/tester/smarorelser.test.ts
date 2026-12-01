import assert from 'node:assert/strict';
import test from 'node:test';
import { LIVSDELAR, valdaLivsdelar } from '../../dockan/editor/livsdelar.ts';
import { schema } from '../server/schema-routes.ts';
import { medLivsval, verkstadensAdress } from '../sidor/lib/workshops.ts';

const editor = 'http://127.0.0.1:4320/dockan/editor/';

test('Kartas länkar till rörelser, radkort och rundor öppnar samma val av små rörelser i editorn', async () => {
  const karta = await schema();
  const länkar = new Set([
    ...karta.poster.flatMap(p => p.oppna ? [p.oppna] : []),
    ...karta.dockor.flatMap(d => Object.values(d.rader ?? {}).map(r => r.oppna)),
    ...Object.values(karta.runda?.sekvens ?? {}).filter((s): s is string => !!s),
  ]);
  assert.ok(länkar.size > 0);
  for (const adress of länkar) {
    const original = new URL(adress, editor);
    for (const val of [null, 'av', 'huvud,blinkning', LIVSDELAR.join(',')]) {
      const studio = new URL(medLivsval(adress, val), editor);
      assert.equal(studio.pathname, '/dockan/');
      studio.searchParams.set('robot', '1');
      const uppspelning = new URL(verkstadensAdress(editor, studio.searchParams));
      assert.equal(uppspelning.pathname, '/dockan/editor/');
      assert.deepEqual(valdaLivsdelar(uppspelning.searchParams.get('liv')), valdaLivsdelar(val));
      uppspelning.searchParams.delete('liv');
      assert.deepEqual([...uppspelning.searchParams], [...original.searchParams]);
    }
  }
});

test('en sparad tagning behåller sitt eget val och frö när den öppnas', () => {
  const tagning = '/dockan/?docka=viktor&tagning=delning&fro=17';
  assert.equal(medLivsval(tagning, 'av'), tagning);
  assert.equal(medLivsval('/granska/?prov=test', 'hand'), '/granska/?prov=test');
  const studio = new URL(tagning, editor);
  studio.searchParams.set('dealer', 'viktor');
  assert.equal(verkstadensAdress(editor, studio.searchParams), editor + '?docka=viktor&tagning=delning&fro=17');
});
