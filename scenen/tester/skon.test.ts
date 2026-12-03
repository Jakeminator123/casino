// Skyddar: den verkliga skon och lådan i scenen (sko-och-lada.ts, utseendet "verklig" under nyckeln shoe): att de står där
// livebordets mått sätter dem (LIVE.shoe, LIVE.box, LIVE.clearPiece), att ett kort ryms i lådan, att skärkortet står i leken,
// att akrylens skivor är slutna med ytorna utåt, att nyckeln har båda utseendena och att three.js fortfarande har de rader
// akrylen läggs in i. Hur det ser ut bedöms med ögat (provet sko-och-slask-20261203).
//   node --test scenen/tester/skon.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CARD, type Vec3} from '../../standarden/space.ts';
import {LIVE, liveBox, liveShoeCard, liveShoePose} from '../../standarden/table-live.ts';
import {DEFAULTS} from '../scen.ts';
import {keySpec} from '../nycklar.ts';
import {REAL, SHOE_LOOKS, liveProps, realProps, realShoeAndBox, slabGeometry} from '../sko-och-lada.ts';

const scene = {lit: <M extends T.Material>(m: M) => m};
const parts = realShoeAndBox(LIVE);
const corners = (p: {pts: Vec3[]; thick: Vec3}) => [...p.pts, ...p.pts.map(q => [q[0] + p.thick[0], q[1] + p.thick[1], q[2] + p.thick[2]] as Vec3)];
const along = (p: Vec3, o: Vec3, d: Vec3) => (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1] + (p[2] - o[2]) * d[2];

test('the key shoe chooses between the real look and Docka\'s, the real one by default', () => {
  const s = keySpec('shoe'); assert.ok(s && s.kind === 'choice' && s.group === 'bord');
  assert.deepEqual(s.options.map(o => o.value), [...SHOE_LOOKS]);
  assert.equal(DEFAULTS.shoe, 'verklig');
});

test('the real shoe stands on the measured foot, as high as the measures, nothing under the felt, the clear piece and the lip where they belong', () => {
  const s = LIVE.shoe, pose = liveShoePose(s), side = pose.far;
  const all = parts.shoe.filter(p => p.name !== 'los_bit').flatMap(corners);
  // along the shoe from its front corner, across it toward the far wall, and up
  const u = all.map(p => along(p, pose.front, pose.back)), v = all.map(p => along(p, pose.front, side)), h = all.map(p => p[1]);
  assert.ok(Math.abs(Math.min(...u)) < 1e-6 && Math.abs(Math.max(...u) - s.length) < 1e-6, `along: ${Math.min(...u)} to ${Math.max(...u)}`);
  assert.ok(Math.abs(Math.min(...v)) < 1e-6 && Math.abs(Math.max(...v) - s.width) < 1e-6, `across: ${Math.min(...v)} to ${Math.max(...v)}`);
  assert.ok(Math.abs(Math.min(...h)) < 1e-6 && Math.abs(Math.max(...h) - s.backHeight) < 1e-6, `up: ${Math.min(...h)} to ${Math.max(...h)}`);
  // the measured foot's corners are the shoe's
  for (const c of [s.foot.towardPlayers, s.foot.back]) assert.ok(all.some(p => Math.hypot(p[0] - c[0], p[2] - c[2]) < 5e-4 && Math.abs(p[1]) < 1e-6), `a corner on ${c}`);
  // the front's top where the measures have it
  const front = parts.shoe.find(p => p.name === 'front_nara')!, top = Math.max(...front.pts.map(p => p[1]));
  assert.ok(Math.abs(top - s.frontHeight) < 1e-6);
  // the clear piece lies on its measured corners (rounded inside them)
  const piece = parts.shoe.find(p => p.name === 'los_bit')!, c = LIVE.clearPiece.middle;
  for (const p of piece.pts) assert.ok(Math.hypot(p[0] - c[0], p[2] - c[2]) <= Math.max(...LIVE.clearPiece.corners.map(q => Math.hypot(q[0] - c[0], q[2] - c[2]))) + 1e-6);
  // the lip lies under the next card's lower edge, which the card is drawn out over
  const lip = parts.shoe.find(p => p.name === 'lapp')!; assert.ok(Math.max(...corners(lip).map(p => p[1])) < s.windowLift);
});

test('the cut card stands in the deck, a little up out of it, and the block behind the deck', () => {
  const s = LIVE.shoe, card = liveShoeCard(s), Bd: Vec3 = [liveShoePose(s).back[0] * Math.cos(s.bedLean), Math.sin(s.bedLean), liveShoePose(s).back[2] * Math.cos(s.bedLean)];
  // a point from the next card's middle in the deck's own directions: back along the bed, up the cards, across them
  const basis = new T.Matrix3().set(Bd[0], card.short[0], card.long[0], Bd[1], card.short[1], card.long[1], Bd[2], card.short[2], card.long[2]).invert();
  const inDeck = (p: Vec3) => new T.Vector3(...p).sub(new T.Vector3(...card.centre)).applyMatrix3(basis).toArray();
  const [into, up, across] = inDeck(parts.cutCard.centre);
  assert.ok(Math.abs(across) < 1e-6, 'in the middle across the shoe');
  assert.ok(into > 0.5 * s.deckLength && into < s.deckLength, `in the deck (${into} m in)`);
  assert.ok(Math.abs(up - REAL.cut.out) < 1e-3, `up out of it (${up} m)`);
  const block = parts.shoe.find(p => p.name === 'kloss')!; assert.ok(Math.min(...corners(block).map(p => inDeck(p)[0])) >= s.deckLength - 1e-6, 'the block behind the deck');
});

test('the real box stands on the measured foot, as high as measured, and a card lies flat in it', () => {
  const b = LIVE.box, {centre} = liveBox(b), all = parts.box.flatMap(corners);
  const top = Math.max(...all.map(p => p[1])); assert.ok(Math.abs(top - b.height) < 1e-6);
  for (const c of b.foot) assert.ok(all.some(p => Math.hypot(p[0] - c[0], p[2] - c[2]) < 0.004 && Math.abs(p[1]) < 1e-6), `a corner within 4 mm of ${c}`);
  const mid = all.reduce((m, p) => [m[0] + p[0] / all.length, m[1] + p[2] / all.length], [0, 0]); assert.ok(Math.hypot(mid[0] - centre[0], mid[1] - centre[2]) < 1e-3);
  assert.ok(parts.inside.depth >= CARD.height && parts.inside.width >= CARD.width, `inside ${parts.inside.width} x ${parts.inside.depth}`);
  assert.equal(parts.lift, REAL.boxBase);
});

test('every sheet is a closed solid with its faces pointing out of it', () => {
  for (const part of [...parts.shoe, ...parts.box]) {
    const {geometry, middle} = slabGeometry(part), pos = geometry.getAttribute('position'), nor = geometry.getAttribute('normal');
    assert.ok(pos.count >= 3 * (2 * (part.pts.length - 2) + 2 * part.pts.length), part.name);
    for (let i = 0; i < pos.count; i += 3) {
      const c = [0, 1, 2].map(k => (pos.getComponent(i, k) + pos.getComponent(i + 1, k) + pos.getComponent(i + 2, k)) / 3);
      assert.ok(c[0] * nor.getX(i) + c[1] * nor.getY(i) + c[2] * nor.getZ(i) >= -1e-9, `${part.name}: a face points out`);
    }
    assert.ok(Number.isFinite(middle[0] + middle[1] + middle[2]));
    const groups = geometry.groups.map(g => g.materialIndex);
    assert.deepEqual(groups, part.kind === 'face' ? [0, 1] : [part.kind === 'edge' ? 1 : 0], part.name);
  }
});

test('the real props are built without a page, and the look follows the key', () => {
  const real = realProps(scene, LIVE, null);
  const names = new Set<string>(); real.group.traverse(o => names.add(o.name));
  for (const name of ['verklig_vagg_nara', 'verklig_badd', 'verklig_kloss', 'verklig_bas', 'verklig_vagg_fram', 'verklig_skarkort', 'verklig_hjul']) assert.ok(names.has(name), name);
  assert.ok(real.acrylics.length > 10 && real.acrylics.every(m => m.customProgramCacheKey().endsWith('+acrylic-real')));
  const props = liveProps(scene, LIVE, null); props.apply({shoe: 'docka'}); props.apply({shoe: 'verklig'});
  assert.equal(props.group.children.length, 1, 'without the model both looks are drawn from the measures');
});

test('three.js still has the lines the real acrylic is laid into', () => {
  const frag = T.ShaderLib.physical.fragmentShader;
  assert.ok(frag.includes('void main() {') && frag.includes('#include <opaque_fragment>'));
  assert.ok(T.ShaderChunk.lights_fragment_begin.includes('vec3 geometryPosition = - vViewPosition;'));
  assert.ok(T.ShaderChunk.lights_fragment_begin.includes('geometryViewDir'));
  assert.ok(T.ShaderChunk.colorspace_pars_fragment.includes('vec4 sRGBTransferEOTF('));
  assert.equal(typeof T.FramebufferTexture, 'function'); assert.equal(T.RGBFormat, 1022);
});
