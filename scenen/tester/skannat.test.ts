// Skyddar: kontraktet mellan bordets yta "skannat" (bord.ts SCANNED), materialregistret (material.json "scanned") och kartorna
// i media/materials/ (CC0, var och en med källa, licens och SHA-256), valet i nycklarna, och Dockans sko och låda i scenen.
//   node --test scenen/tester/skannat.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SCANNED, SCANNED_MAPS, scannedMap} from '../bord.ts';
import {keySpec} from '../nycklar.ts';
import {ACRYLIC, TABLE_MODEL, isShoeOrBox, shoeAndBox} from '../sko-och-lada.ts';

const scene = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
type Scanned = {id: string; licence: string; page: string; maps: {file: string; sha256: string; source: string}[]};
const register = JSON.parse(readFileSync(path.join(scene, 'material.json'), 'utf8')) as {scanned: Scanned[]};

test('every scanned map the table reads is in the register, CC0, with its source, and lies on disk as its SHA-256 says', () => {
  const byId = new Map(register.scanned.map(s => [s.id, s]));
  for (const {id} of Object.values(SCANNED)) {
    const entry = byId.get(id); assert.ok(entry, `${id} står i material.json scanned`);
    assert.match(entry.licence, /^CC0/, `${id}: CC0`); assert.match(entry.page, /^https:\/\/(?:polyhaven\.com|ambientcg\.com)\//, `${id}: its page`);
    for (const map of SCANNED_MAPS) {
      const file: string = scannedMap(id, map), item: Scanned['maps'][number] | undefined = entry.maps.find(m => `media/materials/${m.file}` === file);
      assert.ok(item, `${file} står i registret`); assert.ok(item.source, `${file}: its source`);
      const on = path.join(scene, file); if (!existsSync(on)) continue; // (media; a checkout without it still tests the rest)
      assert.equal(createHash('sha256').update(readFileSync(on)).digest('hex'), item.sha256, `${file}: SHA-256`);
    }
  }
  assert.deepEqual(register.scanned.map(s => s.id).sort(), Object.values(SCANNED).map(s => s.id).sort(), 'the register names no scanned material the table does not use');
});

test('the surface "skannat" is a choice of the key surface, and the room\'s light on the table works on it', () => {
  const surface = keySpec('surface'); assert.ok(surface && surface.kind === 'choice');
  assert.equal(surface.options.find(o => o.value === 'skannat')?.label, 'Skannat material');
  assert.ok(keySpec('roomLight')?.needs?.is.includes('skannat'));
});

test('acrylic: its index of refraction and what a face reflects square on', () => {
  assert.equal(ACRYLIC.ior, 1.49); assert.ok(Math.abs(ACRYLIC.f0 - 0.0387) < 1e-4);
});

// Docka's model (dockan/bygge/modeller/bord/standardbord_live.glb, in Git): its shoe and box with their cards, read as the page reads
// them, lie where the scene's own measures draw them (standarden/table-live.ts LIVE), within a few millimetres on the felt.
test('the shoe and the box of Docka\'s model are the scene\'s, and lie where the measures put them', async t => {
  const file = path.resolve(scene, '..', 'dockan/bygge/modeller/bord/standardbord_live.glb');
  assert.equal(path.posix.normalize(`scenen/${TABLE_MODEL}`), 'dockan/bygge/modeller/bord/standardbord_live.glb');
  if (!existsSync(file)) { t.skip('the model is not on this computer'); return; }
  const bytes = readFileSync(file), {objects, feltY} = await shoeAndBox(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, false);
  assert.ok(objects.length > 10 && objects.every(o => isShoeOrBox(o.name)), 'only the shoe and the box, never the table');
  assert.ok(Math.abs(feltY - 1.05) < 0.02, `the felt ${feltY} m over the floor`);
  const {LIVE, liveBox} = await import('../../standarden/table-live.ts'), T = await import('three');
  const centre = (prefix: string) => { const box = new T.Box3(); for (const o of objects) if (o.name.startsWith(prefix)) box.expandByObject(o); const c = box.getCenter(new T.Vector3()); return [c.x + LIVE.edge[0], c.z + LIVE.edge[2]]; };
  const [bx, bz] = centre('kassering_vagg'), live = liveBox(LIVE.box).centre;
  assert.ok(Math.hypot(bx - live[0], bz - live[2]) < 0.004, `the box within 4 mm of the measures (${(1000 * Math.hypot(bx - live[0], bz - live[2])).toFixed(1)} mm)`);
});
