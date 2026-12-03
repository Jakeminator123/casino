// Skyddar: kontraktet mellan bordets skannade ytor "skannat" och "skannat-2" (bord.ts SCANS), materialregistret (material.json
// "scanned") och kartorna i media/materials/ (CC0, var och en med källa, licens och SHA-256), valen i nycklarna, sömmarna över ett
// skannat läder, och Dockans sko och låda i scenen.
//   node --test scenen/tester/skannat.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {SCANS, SCANNED_MAPS, isScan, scannedMap, seamLayer, section} from '../bord.ts';
import {keySpec} from '../nycklar.ts';
import {ACRYLIC, TABLE_MODEL, isShoeOrBox, shoeAndBox} from '../sko-och-lada.ts';

const scene = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
type Scanned = {id: string; licence: string; page: string; surfaces: string[]; maps: {file: string; sha256: string; source: string}[]};
const register = JSON.parse(readFileSync(path.join(scene, 'material.json'), 'utf8')) as {scanned: Scanned[]};
const parts = Object.entries(SCANS).flatMap(([surface, scan]) => [scan.felt, scan.leather, scan.wood, scan.brass].map(part => ({surface, part})));

test('every scanned map the table reads is in the register, CC0, with its source, and lies on disk as its SHA-256 says', () => {
  const byId = new Map(register.scanned.map(s => [s.id, s]));
  for (const {surface, part} of parts) {
    const entry = byId.get(part.id); assert.ok(entry, `${part.id} står i material.json scanned`);
    assert.match(entry.licence, /^CC0/, `${part.id}: CC0`); assert.match(entry.page, /^https:\/\/(?:polyhaven\.com|ambientcg\.com)\//, `${part.id}: its page`);
    assert.ok(entry.surfaces?.includes(surface), `${part.id}: the register says the surface ${surface} uses it`);
    for (const map of SCANNED_MAPS) {
      const file: string = scannedMap(part, map), item: Scanned['maps'][number] | undefined = entry.maps.find(m => `media/materials/${m.file}` === file);
      assert.ok(item, `${file} står i registret`); assert.ok(item.source, `${file}: its source`);
      const on = path.join(scene, file); if (!existsSync(on)) continue; // (media; a checkout without it still tests the rest)
      const bytes = readFileSync(on); assert.ok(bytes.length <= 50e6, `${file}: at most 50 MB`);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256, `${file}: SHA-256`);
    }
  }
  assert.deepEqual(register.scanned.map(s => s.id).sort(), [...new Set(parts.map(p => p.part.id))].sort(), 'the register names no scanned material the table does not use');
  for (const entry of register.scanned) assert.deepEqual([...entry.surfaces].sort(), [...new Set(parts.filter(p => p.part.id === entry.id).map(p => p.surface))].sort(), `${entry.id}: the surfaces that use it`);
});

test('the scanned surfaces are choices of the key surface, and the room\'s light on the table works on them', () => {
  const surface = keySpec('surface'); assert.ok(surface && surface.kind === 'choice');
  for (const id of Object.keys(SCANS)) {
    assert.ok(isScan(id));
    assert.ok(surface.options.some(o => o.value === id), `${id} är ett val`);
    assert.ok(keySpec('roomLight')?.needs?.is.includes(id), `rumsljuset på bordet gäller ${id}`);
  }
  assert.equal(surface.options.find(o => o.value === 'skannat')?.label, 'Skannat material');
  assert.equal(surface.options.find(o => o.value === 'skannat-2')?.label, SCANS['skannat-2'].name, 'the panel and the key say the same name');
  assert.ok(!isScan('painted') && !isScan('natur'));
});

// The seams laid over a scanned leather (bord.ts seamLayer, sewn): the same seams as the drawn leather, in the roll's own tile.
test('the seams over a scanned leather: grooves and stitches where the section puts its seams, and nothing elsewhere', () => {
  const sec = section([[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], [0, 0]], () => 1), seams = [{v: 0.25, toward: 1}, {v: 0.7, toward: -1}];
  const S = 1024, {relief, mark} = seamLayer(sec, seams, S); // (0.4 mm a pixel: the groove is 1 mm wide)
  assert.equal(relief.width, S); assert.equal(mark.height, S);
  const row = (y: number, channel: number, data: {data: ArrayLike<number>}) => { let max = 0, min = 255; for (let x = 0; x < S; x++) { const v = data.data[4 * (y * S + x) + channel]; max = Math.max(max, v); min = Math.min(min, v); } return {max, min}; };
  for (const s of seams) { const y = (1 - s.v) * S; assert.ok(Math.min(row(Math.floor(y), 1, mark).min, row(Math.ceil(y), 1, mark).min) < 200, `the groove darkens the leather at v ${s.v}`); }
  let stitched = 0; for (let y = 0; y < S; y++) if (row(y, 0, mark).max > 100) stitched++;
  assert.ok(stitched > 0 && stitched < S / 10, `stitches lie in a few rows beside the seams (${stitched} rows)`);
  const far = Math.round((1 - 0.5) * S); // midway between the seams: plain leather
  assert.deepEqual([row(far, 0, mark).max, row(far, 1, mark).min], [0, 255]);
  assert.ok(Math.abs(relief.data[4 * (far * S) + 2] - 255) <= 1, 'flat where there is no seam');
});

test('three.js still has the line the seams are added to (bord.ts sewn: the normal map\'s strength in normal_fragment_maps)', () => {
  assert.ok(T.ShaderChunk.normal_fragment_maps.includes('mapN.xy *= normalScale;'));
  for (const chunk of ['map_fragment', 'roughnessmap_fragment', 'normal_fragment_maps'] as const) assert.ok(T.ShaderChunk[chunk], chunk);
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
  const {LIVE, liveBox} = await import('../../standarden/table-live.ts');
  const centre = (prefix: string) => { const box = new T.Box3(); for (const o of objects) if (o.name.startsWith(prefix)) box.expandByObject(o); const c = box.getCenter(new T.Vector3()); return [c.x + LIVE.edge[0], c.z + LIVE.edge[2]]; };
  const [bx, bz] = centre('kassering_vagg'), live = liveBox(LIVE.box).centre;
  assert.ok(Math.hypot(bx - live[0], bz - live[2]) < 0.004, `the box within 4 mm of the measures (${(1000 * Math.hypot(bx - live[0], bz - live[2])).toFixed(1)} mm)`);
});
