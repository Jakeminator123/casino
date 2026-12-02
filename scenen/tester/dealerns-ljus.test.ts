// Skyddar: dealerns ljus, från mätningen i filmbibliotekets original (scenen/dealerns-ljus.ts) till det scenen lägger på rummet
// och bordets lampor (film.ts readDealerLight och roomFromDealer). Vilka bildpunkter som är hud, skjorta och kortens vita, att
// en ruta mäts i rätt delar och på rätt sida, att varje film väger lika, att utfilen läses av scenen, och att ingenting ändras
// utan dealer, utan mätning eller med nyckeln på 0.
//   node --test scenen/tester/dealerns-ljus.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {HUD, KLIPPT, SKJORTA, UTFIL, VITT, dealernsLjus, filmensLjus, klass, luminans, mattRuta, somText, type Ruta} from '../dealerns-ljus.ts';
import {ROOM_FROM_DEALER, readDealerLight, roomFromDealer} from '../film.ts';

const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const linRgb = (c: number[]) => c.map(lin);
const near = (a: number, b: number, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} ≠ ${b}`);

test('a pixel is skin, shirt, the white of a card or clipped white by its colour; the key green, the felt, hair, beard, the red cards and the clear shoe are none', () => {
  for (const c of [[230, 150, 120], [200, 130, 104], [240, 170, 140], [216, 127, 106]]) assert.equal(klass(c[0], c[1], c[2]), HUD, `skin ${c}`);
  for (const c of [[60, 55, 60], [38, 37, 38], [90, 86, 92]]) assert.equal(klass(c[0], c[1], c[2]), SKJORTA, `shirt ${c}`);
  assert.equal(klass(220, 220, 210), VITT); assert.equal(klass(255, 255, 252), KLIPPT);
  // the key green, the felt, hair and beard (too dark), a red card back, the clear shoe over the green, a cyan card border
  for (const c of [[3, 164, 39], [42, 168, 66], [110, 75, 50], [117, 70, 55], [204, 50, 56], [174, 203, 186], [0, 200, 220]]) assert.equal(klass(c[0], c[1], c[2]), 0, `${c}`);
});

/** A frame of 640 × 360: the key green, hair over a face whose picture-left half is brighter, a shirt whose picture-left half is brighter, a hand, and a card (white inside a clipped rim) on the felt. */
function frame() {
  const W = 640, H = 360, rgb = new Uint8Array(W * H * 3);
  const put = (x0: number, x1: number, y0: number, y1: number, c: number[]) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) rgb.set(c, 3 * (y * W + x)); };
  put(0, W, 0, H, [3, 164, 39]);
  put(290, 350, 30, 40, [110, 75, 50]); // hair, above the forehead
  put(290, 320, 40, 100, [230, 150, 120]); put(320, 350, 40, 100, [200, 130, 104]); // the face: rows 40–99
  put(240, 320, 115, 200, [70, 64, 70]); put(320, 400, 115, 200, [50, 46, 50]); // the shirt
  put(200, 230, 150, 170, [240, 170, 140]); // a hand: from 0.28 of the height under the forehead
  put(99, 141, 259, 281, [255, 255, 252]); put(100, 140, 260, 280, [220, 220, 210]); // a card on the felt
  put(500, 530, 260, 280, [204, 50, 56]); // a red card back
  return {rgb, W, H};
}

test('a frame is measured in its parts: the face from the forehead down, the hands below it, the shirt under the face, the inside of the cards, and the sides split at the face', () => {
  const {rgb, W, H} = frame(), m = mattRuta(rgb, W, H)!;
  const a = linRgb([230, 150, 120]), b = linRgb([200, 130, 104]), hand = linRgb([240, 170, 140]), left = linRgb([70, 64, 70]), right = linRgb([50, 46, 50]), card = linRgb([220, 220, 210]);
  assert.equal(m.ansikte.n, 60 * 60, 'the face, without the hair');
  m.ansikte.rgb.forEach((v, k) => near(v / m.ansikte.n, (a[k] + b[k]) / 2, 1e-9, `face ${k}`));
  assert.equal(m.hander.n, 30 * 20); m.hander.rgb.forEach((v, k) => near(v / m.hander.n, hand[k], 1e-9, `hand ${k}`));
  assert.equal(m.skjorta.n, 160 * 85); m.skjorta.rgb.forEach((v, k) => near(v / m.skjorta.n, (left[k] + right[k]) / 2, 1e-9, `shirt ${k}`));
  assert.equal(m.vitt.n, 40 * 20, 'every white pixel of the card: its rim is clipped'); m.vitt.rgb.forEach((v, k) => near(v / m.vitt.n, card[k], 1e-9, `card ${k}`));
  near(m.ansiktetsSidor![0], luminans(a), 1e-9, 'face, picture left'); near(m.ansiktetsSidor![1], luminans(b), 1e-9, 'face, picture right');
  near(m.skjortansSidor![0], luminans(left), 1e-9, 'shirt, picture left'); near(m.skjortansSidor![1], luminans(right), 1e-9, 'shirt, picture right');
  // a card's edge against the felt mixes their colours: a card with no clipped rim gives only its inside
  const own = frame(); for (let y = 259; y < 281; y++) for (let x = 99; x < 141; x++) if (y === 259 || y === 280 || x === 99 || x === 140) own.rgb.set([3, 164, 39], 3 * (y * 640 + x));
  assert.equal(mattRuta(own.rgb, 640, 360)!.vitt.n, 38 * 18);
  assert.equal(mattRuta(new Uint8Array(640 * 360 * 3).fill(40), 640, 360), null, 'no face, no measurement');
});

test('a dealer\'s light is the mean over his films, each film weighing the same; the sides are a geometric mean', () => {
  const ruta = (face: number[], sides: number): Ruta => ({ansikte: {n: 1000, rgb: face.map(v => v * 1000) as [number, number, number]}, hander: {n: 0, rgb: [0, 0, 0]}, skjorta: {n: 0, rgb: [0, 0, 0]},
    vitt: {n: 10, rgb: [9, 9, 8.5]}, ansiktetsSidor: [sides, 1], skjortansSidor: null});
  const a = filmensLjus([ruta([0.2, 0.1, 0.05], 2), ruta([0.2, 0.1, 0.05], 2), ruta([0.2, 0.1, 0.05], 2)]), b = filmensLjus([ruta([0.4, 0.2, 0.1], 0.5)]);
  const m = dealernsLjus([{id: 'a', ljus: a}, {id: 'b', ljus: b}]);
  assert.deepEqual([m.filmer, m.rutor], [2, 4]);
  assert.deepEqual(m.ansikte!.rgb, [0.3, 0.15, 0.075], 'three frames of one film weigh as one frame of the other');
  assert.equal(m.hander, null); assert.deepEqual(m.hud!.rgb, [0.3, 0.15, 0.075], 'without hands the skin is the face');
  near(m.varme!, 4, 1e-9, 'red over blue'); near(m.sidor.ansikte!, 1, 1e-9); assert.equal(m.sidor.skjorta, null); near(m.sidor.kvot!, 1, 1e-9);
  near(luminans(m.ljusetsFarg!), 1, 1e-3, 'the light\'s colour has luminance 1');
  assert.deepEqual(m.perFilm!.map(f => [f.id, f.rutor, f.sidor]), [['a', 3, 2], ['b', 1, 0.5]]);
  // the file as the tool writes it reads back as it was
  const dealrar = {'en-dealer': {plats4: m}};
  assert.deepEqual(JSON.parse(somText(dealrar)).dealrar, JSON.parse(JSON.stringify(dealrar)));
});

test('the scene reads every dealer and camera of the measurement file the tool has written; what is missing reads as nothing', async () => {
  const json = JSON.parse(await readFile(path.join(import.meta.dirname, '..', '..', UTFIL), 'utf8'));
  const all = Object.entries(json.dealrar as Record<string, Record<string, unknown>>).flatMap(([vem, kameror]) => Object.keys(kameror).map(k => [vem, k]));
  assert.ok(all.length, 'the file measures at least one dealer');
  for (const [vem, kamera] of all) { const l = readDealerLight(json, vem, kamera)!; assert.ok(l && l.skin > 0 && l.sides > 0, `${vem}/${kamera}`); near(0.2126 * l.colour[0] + 0.7152 * l.colour[1] + 0.0722 * l.colour[2], 1, 1e-9); }
  assert.equal(readDealerLight(json, 'ingen-sadan', 'plats4'), null); assert.equal(readDealerLight(null, 'a', 'b'), null); assert.equal(readDealerLight({dealrar: {a: {b: {hud: {niva: 'ljus'}}}}}, 'a', 'b'), null);
  assert.deepEqual(readDealerLight({dealrar: {a: {b: {hud: {niva: 0.3}}}}}, 'a', 'b'), {skin: 0.3, colour: [1, 1, 1], sides: 1}, 'without a colour the light is grey, without sides even');
});

test('the room takes the dealer\'s light: its level toward the share of his skin, its colour toward the light\'s, his side difference across it; the lamps his colour and sides', () => {
  const L = ROOM_FROM_DEALER, grey = {skin: 0.35, colour: [1, 1, 1], sides: 1}, fits = {colour: [0.18, 0.18, 0.18], level: L.share * 0.35};
  const same = {tone: [1, 1, 1], level: 1, pictureLeft: 1, pictureRight: 1, lamps: [1, 1, 1], lampLeft: 1, lampRight: 1};
  assert.deepEqual(roomFromDealer(grey, fits, 0), same, 'the key at 0');
  assert.deepEqual(roomFromDealer(null, fits, 1), same, 'no dealer, or one not measured');
  const right = roomFromDealer(grey, fits, 1); right.tone.forEach(c => near(c, 1, 1e-6)); near(right.level, 1, 1e-6, 'a room that already fits');
  // a room four times too dark is brought up a stop at most, by half the key half as far
  const dark = {...fits, level: fits.level / 4};
  near(roomFromDealer(grey, dark, 1).level, L.hi, 1e-6); near(roomFromDealer(grey, dark, 0.5).level, Math.sqrt(L.hi), 1e-6);
  near(roomFromDealer(grey, {...fits, level: fits.level * 1.25}, 1).level, 0.8, 1e-6);
  // a warm room under a grey light is cooled, within reach, and keeps the level the light gives it
  const warm = roomFromDealer(grey, {colour: [0.3, 0.18, 0.08], level: fits.level}, 1);
  assert.ok(warm.tone[0] < 1 && warm.tone[2] > 1, `cooled: ${warm.tone}`);
  near(luminans(warm.tone), 1, 1e-6, 'the tint does not change the level'); for (const c of warm.tone) assert.ok(Math.abs(c - 1) <= L.reach * 1.1, `within reach: ${c}`);
  // not yet measured: the room keeps its level and colour, the sides and the lamps are the dealer's
  const lit = roomFromDealer({skin: 0.35, colour: [1.3, 0.9, 0.9].map(c => c / luminans([1.3, 0.9, 0.9])), sides: 1.21}, null, 1);
  assert.deepEqual(lit.tone, [1, 1, 1]); near(lit.pictureLeft, 1.1, 1e-6); near(lit.pictureRight, 1 / 1.1, 1e-6); near(lit.lampLeft, 1.1, 1e-6);
  assert.ok(lit.lamps[0] > 1 && lit.lamps[2] < 1); for (const c of lit.lamps) assert.ok(Math.abs(c - 1) <= L.tableReach + 1e-6);
  near(roomFromDealer({...grey, sides: 9}, null, 1).pictureLeft, 1 + L.sideReach, 1e-6, 'at most this far from 1');
});
