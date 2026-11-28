// Skyddar: hans domar – Jakobs Godkänn och Underkänn i Material (data/media-roles.json) står kvar när ett verktyg för in en
// bild i samma stund. Studions server och verktygen (tools/order-bring.ts, tools/lager-remove.ts) är olika processer med var
// sin store; registret skrivs under låset alla tar (tools/write-lock.ts), så ingen av dem skriver över den andra i tysthet.
// Behöver ingen media: bilden är några byte med en PNG:s huvud.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {mediaRoles} from './media-roles.ts';

/** A 16 × 16 PNG's signature and header: what add() reads of a picture. */
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 16, 0, 0, 0, 16, 8, 6, 0, 0, 0, 0, 0, 0, 0]);

test('his verdict in Material and a tool\'s new picture at once: both stay, or one is refused out loud', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'media-roles-two-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  const rounds = 10, file = path.join(root, 'data/media-roles.json');
  await mkdir(path.dirname(file), {recursive: true});
  const entries = Array.from({length: rounds}, (_, i) => ({id: `ada-kandidat-${i}`, role: 'ankare-2.1', name: `Kandidat ${i}`, path: `assets/anchors/ada-kandidat-${i}/anchor.png`, node: 'READY', state: 'kandidat'}));
  await writeFile(file, JSON.stringify({schemaVersion: 1, dealers: {ada: {name: 'Ada', entries}}, measures: []}, null, 2) + '\n');
  const studio = mediaRoles(root), tool = mediaRoles(root);
  let both = 0;
  for (let round = 0; round < rounds; round++) {
    const expected = (await studio.answer()).revision ?? undefined, id = `ada-kandidat-${round}`;
    const [verdict, added] = await Promise.allSettled([
      studio.setState({id, state: 'ersatt', expected}),
      tool.add({dealer: 'ada', role: 'ankare-2.1', name: `ny-${round}`, title: `Ny ${round}`, filename: 'ny.png', type: 'png', bytes: PNG, who: 'ett verktyg (testet)'}),
    ]);
    const kept = JSON.parse(await readFile(file, 'utf8')).dealers.ada.entries as {id: string; state: string}[];
    if (verdict.status === 'fulfilled') assert.equal(kept.find(e => e.id === id)?.state, 'ersatt', `round ${round}: his verdict is in the file`);
    else assert.equal((verdict.reason as {status?: number}).status, 409, `round ${round}: ${verdict.reason}`);
    if (added.status === 'fulfilled') assert.ok(kept.some(e => e.id === `ada-ny-${round}`) && existsSync(path.join(root, `assets/anchors/ada-ny-${round}/anchor.png`)), `round ${round}: the picture and its role are there`);
    else assert.equal((added.reason as {status?: number}).status, 409, `round ${round}: ${added.reason}`);
    if (verdict.status === 'fulfilled' && added.status === 'fulfilled') both++;
  }
  assert.ok(both > 0, 'the two did run at once and both held');
});
