// Skyddar: kontrakten mellan scenen och standarden, och hans ord i domen/DOMAR.md – scenens filt och reling ligger där livebordets
// filt är mätt, rummen står på samma golv som bordet och ses från kamerans ögonhöjd med var sin horisont, och kortplatsernas
// ramar syns aldrig i Scenen.
//   node --test scenen/tester/bordet.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE} from '../../standarden/table-live.ts';
import * as bord from '../bord.ts';
import * as rum from '../rum.ts';
import * as hall from '../spelhall.ts';
import {RAIL, TABLE_SIZE, railPoint, section, sweep, tableUnder} from '../bord.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {filmPixel, setupCamera, solveCamera} from '../geometri.ts';
import {railTop} from '../mugghallare.ts';
import {DEFAULTS} from '../scen.ts';
import {HORIZON_LIMIT, MARKS, checkValue, keySpec} from '../nycklar.ts';
import {validateState} from '../utseenden.ts';
import {readFileSync} from 'node:fs';

const near = (a: number, b: number, eps: number, what: string) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} mot ${b}`);
// Livebordets filt i scenens tal: x tvärs, s från dealerns kant mot spelarna (scenen lägger bordet vid livebordets kant).
const F = LIVE.felt, CX = F.centre[0] - LIVE.edge[0], CS = F.centre[2] - LIVE.edge[2], R = F.radius;
const offEdge = (x: number, s: number) => Math.hypot(x - CX, s - CS) - R;
const MM = 2e-4; // 0,2 mm: filtens kant ritas med raka stycken, och livebordets cirkel stämmer på 1,8 mm mot filmen

test('the felt the scene draws is the live table\'s half circle: the rail stands on its edge, and the edge meets the dealer\'s edge where the live felt does', () => {
  const size = tableUnder(1);
  // the rail's inner foot: a section with one point on the felt's edge, swept round the arc as the roll is
  const foot = sweep(section([[0, 0], [0.001, 0]], () => 1), 96, 1, null, size).getAttribute('position');
  let worst = 0, where = 0;
  for (let i = 0; i < foot.count; i += 2) { const d = offEdge(foot.getX(i), foot.getZ(i)); if (Math.abs(d) > Math.abs(worst)) { worst = d; where = i; } }
  assert.ok(Math.abs(worst) <= MM, `relingen står ${(worst * 1000).toFixed(2)} mm ${worst > 0 ? 'utanför' : 'innanför'} livebordets filtkant vid x ${foot.getX(where).toFixed(3)}, s ${foot.getZ(where).toFixed(3)}`);
  // the ends: on the dealer's edge, as wide as the live felt there (its circle's middle lies 1,56 cm behind that edge)
  const half = Math.sqrt(R * R - CS * CS), last = foot.count - 2;
  near(foot.getZ(0), 0, 1e-9, 'vänstra änden i kanten'); near(foot.getZ(last), 0, 1e-9, 'högra änden i kanten');
  near(foot.getX(0), CX + half, MM, 'vänstra änden (dealerns vänster, skon)'); near(foot.getX(last), CX - half, MM, 'högra änden');
  // what is set into the rail finds the same edge: a point on the live felt's edge is on the roll's inner foot, and the
  // roll's top runs RAIL.centre out from it (the cup holders, mugghallare.ts)
  for (const deg of [5, 30, 60, 90, 120, 150, 175]) {
    const q = deg * Math.PI / 180, p = railPoint(CX + R * Math.cos(q), CS + R * Math.sin(q), size, q);
    assert.ok(Math.abs(p.o) <= MM, `${deg}°: punkten på livebordets kant ligger ${(p.o * 1000).toFixed(2)} mm från relingens fot`);
  }
  for (const t of [0.2, 0.8, Math.PI / 2, 2.3, 2.9]) { const top = railTop(t, size); near(Math.hypot(top[0] - CX, top[2] - CS), R + RAIL.centre, MM, `relingens mitt vid t ${t.toFixed(2)}`); }
});

test('the felt itself, as the table lays it, covers the live felt and nothing more', () => {
  const felt = (bord as {feltGeometry?: (size: unknown) => {getAttribute(name: string): {count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number}}}).feltGeometry;
  assert.ok(felt, 'bord.ts lägger filten med feltGeometry, som går att pröva utan webbläsare');
  const p = felt(tableUnder(1)).getAttribute('position');
  for (let i = 1; i < p.count; i++) { assert.equal(p.getY(i), 0); assert.ok(Math.abs(offEdge(p.getX(i), p.getZ(i))) <= MM && p.getZ(i) >= -1e-9, `filtens punkt ${i} ligger på livebordets kant`); }
  assert.ok(offEdge(p.getX(0), p.getZ(0)) < -0.1 && p.getZ(0) > 0, 'solfjäderns mitt ligger inne på filten');
});

// A lit cloth is drawn from both sides, and three.js turns a face's normal round where its back is seen: a felt wound to face down
// was lit from below and showed nearly black in the salon on the lit surfaces (found 2026-12-03). The shelf's floor wears the felt.
test('the felt and the shelf\'s floor face up: every triangle wound counter-clockwise seen from above', () => {
  type Geo = {getAttribute(name: string): {count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number}; getIndex(): {count: number; getX(i: number): number} | null};
  for (const [name, g] of [['filten', bord.feltGeometry(tableUnder(1))], ['filten, stor', bord.feltGeometry(tableUnder(TABLE_SIZE.max))], ['hyllans botten', bord.shelfFloorGeometry(tableUnder(1))]] as [string, Geo][]) {
    const p = g.getAttribute('position'), index = g.getIndex()!; let down = 0;
    for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => index.getX(i + k)), ax = p.getX(b) - p.getX(a), az = p.getZ(b) - p.getZ(a), bx = p.getX(c) - p.getX(a), bz = p.getZ(c) - p.getZ(a);
      if (az * bx - ax * bz <= 0) down++; } // the y of (b - a) x (c - a)
    assert.equal(down, 0, `${name}: ${down} trianglar vänder nedåt`);
  }
});

test('the roll goes on straight along the dealer\'s edge and frames the shelf at his right, as the live table\'s; seen through the camera its top is where the film\'s rim is', () => {
  type Geo = {getAttribute(name: string): {count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number}};
  const pts = (g: Geo) => { const p = g.getAttribute('position'); return Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  const camera = setupCamera(STANDARD), edgeZ = -solveCamera(camera).edgeDistance, W = LIVE.rail.width;
  for (const size of [1, TABLE_SIZE.min, TABLE_SIZE.max]) {
    const along = pts(bord.edgeRollGeometry(tableUnder(size)) as Geo), arc = pts(bord.rollGeometry(tableUnder(size)) as Geo), shelf = bord.shelfPlan(tableUnder(size));
    // behind the edge, as wide and as high as the roll round the arc, and no part of it over the felt in front of the edge
    near(Math.max(...along.map(p => p[1])), LIVE.rail.above, 2e-4, `rullens höjd längs kanten (${size})`);
    assert.ok(along.every(p => p[2] <= 1e-9), `rullen längs kanten ligger bakom kanten, inte på filten (${size})`);
    near(Math.min(...along.map(p => p[2])), -W, 2e-4, `rullens bredd bakom kanten (${size})`);
    // the corners: the arc's last rings and the run's end rings are the same rings (mitred), so no gap and no step shows
    const M = arc.length / 129, ring = (list: number[][], r: number) => list.slice(r * M, (r + 1) * M);
    for (const [a, b] of [[ring(along, 0), ring(arc, 128)], [ring(along, along.length / M - 1), ring(arc, 0)]]) a.forEach((p, j) => assert.ok(Math.hypot(p[0] - b[j][0], p[1] - b[j][1], p[2] - b[j][2]) < 1e-6, `hörnet möts (${size})`));
    // the shelf: its right side the arc's end going straight back, its outer sides where LIVE.shelf measures them
    near(shelf.frame[0][0], bord.edgeAt(bord.sized(tableUnder(size)), Math.PI).x, 1e-9, `hyllans högra sida är bågens ände (${size})`);
    near(shelf.frame[2][0] + W, LIVE.shelf.left, 1e-9, 'hyllans vänstra ytterkant'); near(-shelf.frame[1][1] + W, LIVE.shelf.back, 1e-9, 'hyllans bakre ytterkant');
    const frame = pts(bord.shelfFrameGeometry(tableUnder(size)) as Geo);
    assert.ok(frame.every(p => p[2] <= -W / 2 + 1e-6 || p[1] <= LIVE.rail.above), `ramen ligger bakom kanten (${size})`);
    // the shelf's floor is the felt going on: at the felt's level, and inside the felt's print, at its own place
    const floor = bord.shelfFloorGeometry(tableUnder(size)) as Geo & {getAttribute(name: 'uv'): {count: number; getX(i: number): number; getY(i: number): number}};
    assert.ok(pts(floor).every(p => p[1] === 0 && p[2] < 0), `hyllans botten i filtens nivå, bakom kanten (${size})`);
    const uv = floor.getAttribute('uv'); for (let i = 0; i < uv.count; i++) assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1, `hyllans botten ligger i filtens tryck (${size})`);
  }
  // through the film camera: the top of the roll along the edge, at the table's middle, in a 1280 x 720 picture; the rim in a
  // dealer's film there lies at row 402 (Viktor's, measured 2026-12-02), the edge itself at 422
  const along = pts(bord.edgeRollGeometry(tableUnder(1)) as Geo).filter(p => Math.abs(p[0]) < 0.01);
  const top = Math.min(...along.map(p => filmPixel(camera, [p[0], p[1], edgeZ + p[2]])!.y)) * 720 / camera.frame.height;
  assert.ok(top > 400 && top < 405, `rullens topp i bilden: rad ${top.toFixed(1)} av 720`);
});

test('the built rooms stand on the table\'s floor: the salon\'s and the hall\'s floor, at the room\'s unit, is where the table\'s base stands', () => {
  // the table's floor is the live table's: its felt feltOverFloor over the floor (slutlett from the dealers' eyes)
  assert.equal(bord.BASE.floor, -LIVE.floor.feltOverFloor);
  const floor = (rum as {FLOOR?: number}).FLOOR;
  assert.equal(typeof floor, 'number', 'rum.ts säger var de byggda rummens golv ligger');
  // a built room is drawn at ROOM_VIEW.unit of the scene's metres a metre (rum.ts place)
  near(floor! * rum.ROOM_VIEW.unit, bord.BASE.floor, 1e-9, 'salongens golv i scenens meter');
  near((hall.HALL as {floor?: number}).floor ?? NaN, floor!, 1e-9, 'spelhallens golv är rummens');
  // a machine with its stool is built in its own metres, standing on y = 0, and the hall sets it on the floor: nothing of it
  // reaches under that floor
  const body = hall.machineBody().position, lowest = Math.min(...body.filter((_, i) => i % 3 === 1));
  near(lowest, 0, 1e-9, 'spelautomaten och dess pall står på sitt eget golv');
});

test('the room is seen from the camera\'s eye height, and every room has its own horizon in the register (Jakob nr 421: too much floor or too much ceiling)', () => {
  // a built room's view stands as high over its floor, in the room's own metres, as the live table's camera over the floor
  const camera = setupCamera(STANDARD), eye = rum.roomEyeHeight(camera.heightM);
  near(eye / rum.ROOM_VIEW.unit - rum.FLOOR, camera.heightM + LIVE.floor.feltOverFloor, 1e-9, 'rummets ögonhöjd över golvet');
  // every room, panoramas and built, says how far its horizon is raised from the camera's and how that was found; one
  // without is left out and said
  const register = JSON.parse(readFileSync('scenen/rum.json', 'utf8')) as {rooms: {id: string; horisont?: {grader: number; om: string}}[]; builtRooms: {id: string; horisont?: {grader: number; om: string}}[]};
  const {rooms, problems, builtHorizon} = rum.readRegister(register);
  assert.deepEqual(problems, []);
  for (const r of [...register.rooms, ...register.builtRooms]) {
    assert.ok(r.horisont && Math.abs(r.horisont.grader) <= HORIZON_LIMIT && /^(Uträknat|Antaget|Valt för ögat)/.test(r.horisont.om), `${r.id}: horisont ${JSON.stringify(r.horisont)}`);
    assert.equal(rooms.find(x => x.id === r.id)?.horizon ?? builtHorizon[r.id], r.horisont.grader, r.id);
  }
  // the built rooms are seen from the camera's own height: their horizon is the camera's
  for (const b of register.builtRooms) assert.equal(b.horisont!.grader, 0, b.id);
  const {horisont: _, ...without} = register.rooms[0] as Record<string, unknown>;
  assert.deepEqual(rum.readRegister({rooms: [without]}).problems.filter(p => !p.startsWith('byggt')), [`${register.rooms[0].id}: horisont`]);
  // the key raises it further, within the same limit, and is 0 from the start: the room's own
  const key = keySpec('horizon');
  assert.ok(key?.kind === 'slider' && key.min === -HORIZON_LIMIT && key.max === HORIZON_LIMIT && DEFAULTS.horizon === 0);
});

test('the card places\' frames never show in the scene (domen/DOMAR.md): no mark draws them, and an old look or address that names them is read without them', () => {
  assert.ok(!(bord.FELT_MARKS as readonly string[]).includes('boxes'), 'filten har inga kortrutor att rita');
  assert.ok(!MARKS.some(m => m.value === 'boxes'), 'panelen har ingen ruta för kortrutor');
  assert.ok(!(bord.feltMarks(DEFAULTS.marks) as Set<string>).has('boxes'), 'scenens grund ritar inga kortrutor');
  assert.ok(!(bord.feltMarks('boxes,rings') as Set<string>).has('boxes'));
  // his saved looks and old addresses: the word is read past without an error, as a retired key is
  assert.deepEqual(validateState({marks: 'boxes,rings'}), {state: {marks: 'rings'}, errors: []});
  assert.deepEqual(validateState({marks: 'trim,boxes'}), {state: {marks: 'trim'}, errors: []});
  assert.deepEqual(validateState({marks: 'boxes'}), {state: {marks: 'none'}, errors: []});
  assert.deepEqual(validateState({marks: 'all'}), {state: {marks: 'all'}, errors: []});
  // every mark written out, the frames with them, is every mark the scene has: the same picture as the scene's grund
  assert.deepEqual(validateState({marks: 'trim,arc,text,logo,boxes,rings,numbers'}), {state: {marks: 'all'}, errors: []});
  // a word the scene never had is still refused, also beside the frames
  assert.match(checkValue(keySpec('marks')!, 'rings,stars') ?? '', /stars/);
  assert.match(validateState({marks: 'boxes,stars'}).errors.join(), /stars/);
});
