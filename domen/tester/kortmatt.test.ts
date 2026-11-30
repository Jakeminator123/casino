// Skyddar: varningen för kortet i en levererad film (domen/domare/kortet-mot-dockan.ts) – att hud som lyser igenom
// kortet, ett kort som är borta, för stort, i fel färg eller har fått sällskap ger en varning, och att ett helt kort
// i dockans mått, ett finger framför kortet och ett kort i fart inte gör det. Räkningen i domen/domare/kortmatt.ts på
// ritade masker; ingen film och ingen FFmpeg.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ANNAT, BLAND, GRANSER, GRON, MARKE, RAM, RYGG, VIT, delar, inuti, jamfor, klass, kortetIFonstret, matt, minstaRektangel, skal, vidga, yta, type Dockkort, type Filmkort} from '../domare/kortmatt.ts';

/** A window of classes, w x h, with blocks [x0, y0, x1, y1, class] drawn in order (x1 and y1 not included). */
function fonster(w: number, h: number, block: [number, number, number, number, number][]): Uint8Array {
  const kl = new Uint8Array(w * h);
  for (const [x0, y0, x1, y1, k] of block) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) kl[y * w + x] = k;
  return kl;
}
const mask = (w: number, h: number, block: [number, number, number, number][]) => fonster(w, h, block.map(b => [...b, 1] as [number, number, number, number, number]));
/** The film's card from a window of classes, as the tool takes it. */
function filmkort(kl: Uint8Array, w: number, h: number): {kort: Filmkort | null; extra: {yta: number}[]} {
  const {kort, blandat, extra} = kortetIFonstret(kl, w, h, 'rygg', 20, 0.25 * 80 * 50), m = matt(kort, w, h);
  return {kort: m && {...m, blandat, farg: [205, 70, 76]}, extra};
}
// The doll's card: a field of 80 x 50 pixels, all of it seen, in the key red.
const DOCKA: Dockkort = {falt: {langd: 80, bredd: 50, yta: 4000}, syns: {yta: 4000, langd: 80, bredd: 50, vinkel: 0, fyllnad: 1, mitt: [100, 100], skal: [], farg: [205, 70, 76]}};
const vad = (d: Dockkort, kl: Uint8Array, fart = 0) => { const f = filmkort(kl, 200, 200); return jamfor(d, f.kort, fart, f.extra).map(a => a.vad); };

test('the key colours are told apart, and skin, a pink blouse and a dark chair are not the card', () => {
  assert.equal(klass(205, 70, 76), RYGG, 'the doll\'s red back');
  assert.equal(klass(229, 98, 103), RYGG, 'the film\'s red back');
  assert.equal(klass(187, 45, 47), RYGG, 'the shoe\'s cards');
  assert.equal(klass(233, 166, 133), ANNAT, 'skin');
  assert.equal(klass(195, 122, 126), ANNAT, 'a dusty pink blouse');
  assert.equal(klass(66, 23, 26), ANNAT, 'a dark red chair');
  assert.equal(klass(230, 125, 135), ANNAT, 'a card gone pale pink is not in its colour');
  assert.equal(klass(238, 134, 114), BLAND, 'the red back with a finger showing through');
  assert.equal(klass(244, 141, 119), BLAND);
  assert.equal(klass(30, 196, 83), GRON);
  assert.equal(klass(196, 208, 201), VIT, 'the white margin');
  assert.equal(klass(51, 230, 237), RAM, 'the front\'s turquoise frame');
  assert.equal(klass(255, 47, 208), MARKE);
  assert.equal(klass(255, 212, 0, 'gul'), RYGG, 'the tracer card\'s yellow back');
  assert.equal(klass(205, 70, 76, 'gul'), ANNAT);
});

test('a filled block measures its own sides, and a hole lowers the share that is filled', () => {
  const hel = matt(mask(200, 200, [[60, 75, 140, 125]]), 200, 200)!;
  assert.deepEqual([hel.yta, hel.langd, hel.bredd, hel.fyllnad, hel.vinkel], [4000, 80, 50, 1, 0]);
  assert.deepEqual(hel.mitt, [100, 100]);
  const stor = matt(mask(200, 200, [[75, 60, 125, 140]]), 200, 200)!;
  assert.deepEqual([stor.langd, stor.bredd, stor.vinkel], [80, 50, 90], 'a standing card has its long side along y');
  const hal = fonster(200, 200, [[60, 75, 140, 125, 1], [90, 90, 110, 110, 0]]), m = matt(hal, 200, 200)!;
  assert.deepEqual([m.langd, m.bredd], [80, 50]);
  assert.equal(m.fyllnad, 0.9);
  assert.equal(matt(mask(200, 200, [[10, 10, 13, 13]]), 200, 200), null, 'a speck is no card');
});

test('the outline, its smallest rectangle and the inside of it', () => {
  const romb = skal([[0, 0], [30, 30], [60, 0], [30, -30], [30, 0], [10, 5]]);
  assert.equal(romb.length, 4);
  assert.equal(yta(romb), 1800);
  const r = minstaRektangel(romb);
  assert.ok(Math.abs(r.langd - 30 * Math.SQRT2) < 1e-9 && Math.abs(r.bredd - 30 * Math.SQRT2) < 1e-9, 'a square on its corner is measured along its sides, not along the picture');
  assert.equal(inuti(romb, 30, 0), true);
  assert.equal(inuti(romb, 2, 20), false);
  assert.equal(inuti(romb, 14, 17), false);
  assert.equal(inuti(romb, 14, 17, 3), true, 'a margin grows the outline');
});

test('pieces: a finger across the card leaves one card, a piece far off is a second card', () => {
  assert.deepEqual(delar(mask(20, 10, [[0, 0, 3, 3], [10, 5, 16, 9]]), 20, 10).map(d => d.yta), [24, 9]);
  // (a finger, skin, lies across the card: two red pieces 12 pixels apart)
  const finger = fonster(200, 200, [[60, 75, 140, 125, RYGG], [95, 75, 107, 125, ANNAT]]), f = filmkort(finger, 200, 200);
  assert.equal(f.kort!.langd, 80, 'both pieces are the card');
  assert.deepEqual(f.extra, []);
  const tva = fonster(200, 200, [[60, 75, 140, 125, RYGG], [20, 150, 70, 190, RYGG]]), t = filmkort(tva, 200, 200);
  assert.equal(t.kort!.yta, 4000);
  assert.equal(t.extra.length, 1);
  assert.equal(t.extra[0].yta, 2000);
  const prick = fonster(200, 200, [[60, 75, 140, 125, RYGG], [20, 150, 30, 160, RYGG]]);
  assert.deepEqual(filmkort(prick, 200, 200).extra, [], 'a speck far off is no card');
});

test('the front is found by its turquoise frame: white outside the frame is a cuff, not the card', () => {
  const fram = (kl: Uint8Array) => { const {kort, extra} = kortetIFonstret(kl, 200, 200, 'framsida', 20, 1000); return {m: matt(kort, 200, 200), extra}; };
  const kort: [number, number, number, number, number][] = [[60, 75, 140, 125, RAM], [66, 81, 134, 119, VIT], [70, 85, 78, 91, MARKE]];
  const ensam = fram(fonster(200, 200, kort)).m!;
  assert.deepEqual([ensam.langd, ensam.bredd, ensam.fyllnad], [80, 50, 1]);
  const manschett = fram(fonster(200, 200, [...kort, [140, 60, 200, 130, VIT]])).m!;
  assert.deepEqual([manschett.langd, manschett.bredd], [80, 50], 'a white cuff touching the card does not make it longer');
  const tumme = fram(fonster(200, 200, [...kort, [100, 75, 120, 105, ANNAT]])).m!;
  assert.deepEqual([tumme.langd, tumme.bredd], [80, 50]);
  assert.equal(tumme.fyllnad, 0.85, 'a thumb on the card hides part of it');
  assert.equal(fram(fonster(200, 200, [[60, 75, 140, 125, VIT]])).m, null, 'white without a frame is no card');
  assert.equal(fram(fonster(200, 200, [...kort, [10, 150, 60, 190, RAM]])).extra.length, 1, 'a second frame far off is a second card');
});

test('what stands still is spread to its neighbours', () => {
  const v = vidga(mask(20, 20, [[10, 10, 11, 11]]), 20, 20, 3);
  assert.equal(v.reduce((s, x) => s + x, 0), 49);
  assert.equal(v[7 * 20 + 7], 1);
  assert.equal(v[6 * 20 + 10], 0);
});

test('a whole card in the doll\'s measures gives no warning', () => {
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 75, 140, 125, RYGG]])), []);
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[95, 110, 175, 160, RYGG]])), [], 'the card\'s place is not judged: the film may lie a frame behind');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[58, 73, 146, 128, RYGG]])), [], '10 % larger is within the limit');
});

test('skin showing through the card warns; a finger in front of it and a soft edge do not', () => {
  const genom = fonster(200, 200, [[60, 75, 140, 125, RYGG], [60, 100, 90, 125, BLAND]]);
  assert.ok(vad(DOCKA, genom).includes('genomlyst'), 'a patch of red mixed with skin inside the card');
  const kant = fonster(200, 200, [[60, 75, 140, 125, RYGG], [60, 122, 140, 125, BLAND], [137, 75, 140, 125, BLAND]]);
  assert.deepEqual(vad(DOCKA, kant), [], 'a three pixel line of the mix along the edges is the edge\'s blur');
  // (the doll's finger hides a quarter of the card's length, and so does the film's)
  const dold: Dockkort = {falt: DOCKA.falt, syns: {...DOCKA.syns!, yta: 3000, langd: 60}};
  assert.deepEqual(vad(dold, fonster(200, 200, [[60, 75, 140, 125, RYGG], [120, 75, 140, 125, ANNAT]])), []);
});

test('the card gone, too large, too small, with a hole, in another colour or with company warns', () => {
  assert.deepEqual(jamfor(DOCKA, null).map(a => a.vad), ['borta']);
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 75, 80, 95, RYGG]])), ['borta'], 'a tenth of the card');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[50, 75, 150, 125, RYGG]])), ['for-langt'], '100 against 80');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 65, 140, 130, RYGG]])), ['for-brett'], '65 against 50');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 75, 110, 125, RYGG]])), ['for-kort'], 'the 50 across is the card\'s width; its length is gone');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 75, 140, 125, RYGG], [80, 85, 120, 115, ANNAT]])), ['hal'], 'another colour inside the card');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[60, 75, 140, 125, RYGG], [20, 150, 70, 190, RYGG]])), ['extra-kort']);
  const mork = {...filmkort(fonster(200, 200, [[60, 75, 140, 125, RYGG]]), 200, 200).kort!, farg: [147, 36, 30]};
  assert.deepEqual(jamfor(DOCKA, mork).map(a => a.vad), ['annan-farg'], 'a card gone dark wine red');
  assert.deepEqual(jamfor(DOCKA, {...mork, farg: [227, 99, 100]}), [], 'a lighter red within the limit');
});

test('a card in speed is allowed its smear, and no more', () => {
  const lang = fonster(200, 200, [[50, 75, 150, 125, RYGG]]);
  assert.deepEqual(vad(DOCKA, lang, 20), [], '100 against 80 with 20 pixels of movement: the limit is 92 + 10');
  assert.deepEqual(vad(DOCKA, fonster(200, 200, [[40, 75, 160, 125, RYGG]]), 20), ['for-langt'], '120 is more than the smear');
  assert.equal(GRANSER.slutare, 0.5);
});

test('the worst comes first, and the numbers say how far over', () => {
  const a = jamfor(DOCKA, filmkort(fonster(200, 200, [[50, 75, 150, 125, RYGG], [60, 100, 100, 125, BLAND]]), 200, 200).kort);
  assert.deepEqual(a.map(x => x.vad).sort(), ['for-langt', 'genomlyst', 'hal'], 'the patch is both skin showing through and a hole in the red');
  assert.ok(a[0].over >= a[1].over && a[1].over >= a[2].over);
  const langt = a.find(x => x.vad === 'for-langt')!;
  assert.deepEqual([langt.film, langt.docka, langt.grans], [100, 80, 92]);
});
