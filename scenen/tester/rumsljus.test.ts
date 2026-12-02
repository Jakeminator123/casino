// Skyddar: rummens grundljus – varje rum i scenen/rum.json har ett ljus i dockstudions form (standarden/standard.ts Grundljus),
// uträknat ur den bild registret nämner och ur de byggda rummens lampor som de är i dag (scenen/rumsljus.ts), lika mycket ljus
// som standarden gånger rummets nivå, och dockstudions lampor ur ett rums ljus är de lampor ljuset säger (dockan/editor/rum.ts).
//   node --test scenen/tester/rumsljus.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GRUNDLJUS, lasGrundljus, type Grundljus} from '../../standarden/standard.ts';
import {grundljusetsLampor} from '../../dockan/editor/rum.ts';
import {BUILT_ROOMS} from '../nycklar.ts';
import {DEALER_LIGHT} from '../film.ts';
import {readRegister} from '../rum.ts';
import {byggdaRummensLjus, fordela, medelljus, panoramansBitar, somText, type Rumsljus} from '../rumsljus.ts';

const TEXT = readFileSync('scenen/rum.json', 'utf8');
const REGISTER = JSON.parse(TEXT) as {rooms: {id: string; label: string; sha256: string; grundljus?: Rumsljus}[]; builtRooms?: {id: string; label: string; grundljus: Rumsljus}[]};
const near = (a: number, b: number, eps: number, what: string) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} mot ${b}`);
const avstand = (g: Grundljus) => Math.hypot(g.tak.fran[0] - g.tak.mot[0], g.tak.fran[1] - g.tak.mot[1], g.tak.fran[2] - g.tak.mot[2]);

test('every room in the register has its own base light, worked out from the picture the register names, in the base light\'s form', () => {
  assert.equal(somText(REGISTER) + '\n', TEXT, 'rum.json är skriven som rumsljus.ts skriver den');
  for (const rum of REGISTER.rooms) {
    const g = rum.grundljus, ljus = lasGrundljus(g);
    assert.ok(g && ljus, `${rum.id}: grundljus saknas eller har fel form (node scenen/rumsljus.ts)`);
    assert.equal(g.bild, rum.sha256, `${rum.id}: ljuset är uträknat ur en annan bild än registrets; kör node scenen/rumsljus.ts`);
    assert.equal(ljus.namn, rum.label, rum.id);
    assert.ok(g.niva >= DEALER_LIGHT.lo && g.niva <= DEALER_LIGHT.hi, `${rum.id}: nivån ${g.niva}`);
  }
  assert.deepEqual(REGISTER.builtRooms?.map(b => b.id), BUILT_ROOMS.map(b => b.value), 'ett ljus per byggt rum');
  for (const b of REGISTER.builtRooms!) { assert.ok(lasGrundljus(b.grundljus), b.id); assert.equal(b.grundljus.bild, null, b.id); assert.equal(b.grundljus.niva, 1, b.id); }
});

test('a room\'s light is as much light as the standard times its level, its main light the spot at the standard lamp\'s distance, the doll at the same place', () => {
  const alla = [...REGISTER.rooms.map(r => ({id: r.id, g: r.grundljus!})), ...REGISTER.builtRooms!.map(b => ({id: b.id, g: b.grundljus}))];
  for (const {id, g} of alla) {
    near(medelljus(g), medelljus(GRUNDLJUS) * g.niva, 0.02 * medelljus(GRUNDLJUS), `${id}: hela ljuset`);
    near(g.mittZ, GRUNDLJUS.mittZ, 1e-4, `${id}: mittZ`); assert.equal(g.exponering, GRUNDLJUS.exponering, id);
    near(avstand(g), avstand(GRUNDLJUS), 1e-3, `${id}: huvudljusets avstånd`); for (let k = 0; k < 3; k++) near(g.tak.mot[k], GRUNDLJUS.tak.mot[k], 1e-4, `${id}: målet`);
    assert.ok(g.tak.fran[1] >= g.tak.mot[1] - 1e-9, `${id}: huvudljuset under horisonten`); assert.deepEqual(g.riktade, [], id); assert.ok(g.om.includes('Huvudljuset faller'), id);
  }
});

test('the built rooms\' lights are what their lamps give today', () => {
  assert.deepEqual(byggdaRummensLjus(), REGISTER.builtRooms, 'de byggda rummens lampor har ändrats: kör node scenen/rumsljus.ts');
});

test('the scene reads each room\'s light with the room, and the built rooms\' by id', () => {
  const {rooms, problems, builtLight} = readRegister(REGISTER);
  assert.deepEqual(problems, []);
  for (const r of rooms) assert.deepEqual(r.grundljus, lasGrundljus(REGISTER.rooms.find(x => x.id === r.id)!.grundljus), r.id);
  assert.deepEqual(Object.keys(builtLight).sort(), BUILT_ROOMS.map(b => b.value).sort());
  // ett ljus som inte går att läsa: rummet står kvar utan det, och det sägs
  const trasig = readRegister({rooms: [{...REGISTER.rooms[0], grundljus: {namn: 'x'}}]});
  assert.equal(trasig.rooms[0].grundljus, null); assert.deepEqual(trasig.problems, [`${REGISTER.rooms[0].id}: grundljus`]);
  assert.deepEqual(lasGrundljus(GRUNDLJUS), GRUNDLJUS, 'standardens ljus läses som det är');
});

test('the doll studio\'s lamps from a room\'s light are the lamps the light says, in its colours', () => {
  for (const rum of [...REGISTER.rooms, ...REGISTER.builtRooms!]) {
    const g = lasGrundljus(rum.grundljus)!, {lampor, tak} = grundljusetsLampor(g), hex = (c: T.Color) => c.getHex();
    const himmel = lampor.find(o => (o as T.HemisphereLight).isHemisphereLight) as T.HemisphereLight, riktade = lampor.filter(o => (o as T.DirectionalLight).isDirectionalLight);
    assert.equal(hex(himmel.color), g.himmel.himmel, rum.id); assert.equal(hex(himmel.groundColor), g.himmel.mark, rum.id); assert.equal(himmel.intensity, g.himmel.styrka, rum.id);
    assert.equal(hex(tak.color), g.tak.farg, rum.id); assert.equal(tak.intensity, g.tak.styrka, rum.id);
    assert.deepEqual(tak.position.toArray(), g.tak.fran, rum.id); assert.deepEqual(tak.target.position.toArray(), g.tak.mot, rum.id);
    assert.deepEqual([tak.angle, tak.penumbra, tak.decay, tak.distance], [g.tak.vinkel, g.tak.mjukhet, g.tak.avtagande, 0], rum.id);
    assert.equal(riktade.length, g.riktade.length, rum.id);
  }
  // standardens lampor är vita, som innan rummen fick egna
  assert.equal(grundljusetsLampor().tak.color.getHex(), 0xffffff);
});

test('the main light is read from where the scene\'s sphere shows the brightest part of the picture', () => {
  // en grå bild med en ljus fläck (u, v i bildens andelar), sedd som scenens sfär visar den: vridning 90° lägger bildens mitt bakom dealern
  const w = 128, h = 64, bild = (u: number, v: number) => { const rgba = new Uint8Array(w * h * 4).fill(60); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (Math.hypot(i + 0.5 - u * w, j + 0.5 - v * h) < 4) rgba.fill(255, (j * w + i) * 4, (j * w + i) * 4 + 3); } return rgba; };
  const riktning = (u: number, v: number, turn: number, mirror: boolean) => fordela(panoramansBitar(bild(u, v), w, h, (90 + turn) * Math.PI / 180, mirror)).riktning;
  const hojd = (r: number[]) => Math.asin(r[1]) * 180 / Math.PI;
  const bakom = riktning(0.5, 0.3, 0, false); assert.ok(bakom[2] < -0.75 && Math.abs(bakom[0]) < 0.05, `bildens mitt ligger bakom dealern: ${bakom}`); near(hojd(bakom), 36, 3, 'höjden');
  assert.ok(riktning(0.75, 0.45, 0, false)[0] > 0.9, 'en bild som visas rättvänd: bildens högra del till bildens höger');
  assert.ok(riktning(0.75, 0.45, 0, true)[0] < -0.9, 'en speglad bild: bildens högra del till vänster');
  assert.ok(riktning(0.75, 0.45, 90, false)[2] < -0.9, 'en positiv vridning för det som stod till höger om mitten bakom dealern');
  assert.ok(riktning(0.5, 0.8, 0, false)[1] >= 0, 'huvudljuset kommer aldrig underifrån');
  // en jämnt grå bild har inget huvudljus, och himlen är marken
  const gra = fordela(panoramansBitar(new Uint8Array(w * h * 4).fill(128), w, h, 0, false));
  assert.ok(Math.max(...gra.huvud) < 1e-9); for (let c = 0; c < 3; c++) near(gra.himmel[c], gra.mark[c], 1e-3 * gra.himmel[c], 'himmel och mark');
});
