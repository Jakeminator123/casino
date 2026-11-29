// Skyddar: kontraktet om kortplatserna (Jakob 2026-11-29: en regel för var korten landar, för alla sju korten) – sju kort
// per plats och sju för dealern, ingen kortplats på skon, den klara biten, lådan, skärkortet, filtens kant, en insatsring,
// dealerns kort eller en annan plats rad, och varje plats säger ärligt varifrån den kommer: mätt i filmen, spegel av platsen
// mitt emot, eller ur regeln (standarden/table-live.ts LIVE.cardRule, layCards). Dockans givar riktas om mot de här platserna,
// och bordets platta och scenen ritar dem, så en plats som flyttar in i något ska falla här och inte synas först i en film.
//   node --test standarden/tester/kortplatser.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BET} from '../standard.ts';
import {LIVE, liveCardBlocked, liveCardOutline, liveMidline, liveMirror, liveMirrorTurn, type LiveCard} from '../table-live.ts';
import type {Vec3} from '../space.ts';

const D = Math.PI / 180, SEATS = [1, 2, 3, 4, 5, 6, 7], ORDER = [1, 2, 3, 4, 5, 6, 7];
const golv = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const near = (a: number, b: number, eps: number, what: string) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} mot ${b}`);
const kort = (id: string): LiveCard => LIVE.cards[id];
/** Radens egna riktningar på filten, ur dess första kort: ut mot spelaren längs kortets långsida, och spelarens höger. */
function riktningar(first: LiveCard) {
  let ut: [number, number] = [Math.sin(first.turn * D), Math.cos(first.turn * D)];
  if (ut[0] * (first.at[0] - LIVE.felt.centre[0]) + ut[1] * (first.at[2] - LIVE.felt.centre[2]) < 0) ut = [-ut[0], -ut[1]];
  return {ut, hoger: [ut[1], -ut[0]] as [number, number]};
}
/** Steget från kortet `a` till kortet `b` i radens riktningar: åt spelarens höger och in mot dealern, i meter. */
function steg(first: LiveCard, a: LiveCard, b: LiveCard) {
  const {ut, hoger} = riktningar(first), dx = b.at[0] - a.at[0], dz = b.at[2] - a.at[2];
  return {hoger: dx * hoger[0] + dz * hoger[1], in: -(dx * ut[0] + dz * ut[1])};
}
/** Kortaste avståndet från punkten `p` till en kontur på filten (0 om punkten ligger i den). */
function tillKontur(p: Vec3, q: Vec3[]): number {
  let minst = Infinity; const sidor: number[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], ex = b[0] - a[0], ez = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[2] - a[2]) * ez) / (ex * ex + ez * ez)));
    minst = Math.min(minst, Math.hypot(p[0] - a[0] - ex * t, p[2] - a[2] - ez * t));
    sidor.push(ex * (p[2] - a[2]) - ez * (p[0] - a[0]));
  }
  // (i konturen: på samma sida om varje kant)
  return sidor.every(s => s >= 0) || sidor.every(s => s <= 0) ? 0 : minst;
}

test('there are seven card places a seat and seven for the dealer, in the order they are read', () => {
  assert.deepEqual(Object.keys(LIVE.cards), ['D', ...SEATS.map(s => `P${s}`)].flatMap(rad => ORDER.map(k => `${rad}.C${k}`)));
  for (const [id, c] of Object.entries(LIVE.cards)) {
    assert.equal(c.at[1], 0, `${id} ligger på filten`); assert.ok(c.turn >= 0 && c.turn < 180, `${id} vridningen ${c.turn}`);
    assert.ok(Number.isInteger(c.landings) && c.landings >= 0, id);
  }
});

test('no card place lies on the shoe, the clear piece, the box, the cut card, the felt\'s edge, a bet ring, the dealer\'s cards or another seat\'s row, or behind the shoe from the arm that lays it', () => {
  // (regelns luft kring en insatsring är vår rings radie och filten den håller fri)
  near(LIVE.cardRule.ringClear, BET.radius + BET.clear, 1e-12, 'ringens luft');
  for (const [id, c] of Object.entries(LIVE.cards)) {
    assert.equal(liveCardBlocked(id, c, LIVE.cards, 0), null, `${id} ligger på något`);
    // (platserna ur regeln håller dessutom regelns luft, LIVE.cardRule.clear, till allt utom sin egen rad)
    if (c.turnFrom.startsWith('ur regeln') && id[0] === 'P') assert.equal(liveCardBlocked(id, c, LIVE.cards), null, `${id} håller inte regelns luft`);
    const kontur = liveCardOutline(c.at, c.turn);
    LIVE.betMarks.forEach((ring, i) => assert.ok(tillKontur(ring, kontur) >= BET.radius + BET.clear, `${id} ligger ${Math.round(tillKontur(ring, kontur) * 1000)} mm från insatsmärke ${i + 1}`));
  }
});

test('the cards of one row never lie on top of each other: each is at least the tight step from every other', () => {
  for (const rad of ['D', ...SEATS.map(s => `P${s}`)]) for (const a of ORDER) for (const b of ORDER) if (a < b) {
    const far = golv(kort(`${rad}.C${a}`).at, kort(`${rad}.C${b}`).at);
    assert.ok(far >= LIVE.cardRule.tight - 1e-4, `${rad}.C${a} och ${rad}.C${b} ligger ${Math.round(far * 1000)} mm från varandra`);
  }
});

test('every place says where it comes from, and a place is measured exactly when it stands on landings', () => {
  for (const [id, c] of Object.entries(LIVE.cards)) {
    const matt = c.turnFrom === 'mätt' || c.turnFrom.startsWith('mätt, vridningen '), spegel = /^spegel av P(\d)\.C1$/.exec(c.turnFrom), regel = c.turnFrom.startsWith('ur regeln: ');
    assert.ok(matt || spegel || regel, `${id}: ${c.turnFrom}`);
    assert.equal(c.landings > 0, matt, `${id}: ${c.landings} landningar, ${c.turnFrom}`);
    if (!matt) assert.deepEqual(c.spread, [0, 0], id);
  }
});

test('a measured place is the measurement\'s own (live-bj/data/uppsattning.json), within a millimetre', () => {
  const u = JSON.parse(readFileSync(new URL('../../live-bj/data/uppsattning.json', import.meta.url), 'utf8')).card_places;
  let matta = 0;
  for (const [id, c] of Object.entries(LIVE.cards)) {
    if (!c.turnFrom.startsWith('mätt')) continue;
    const [rad, k] = id.split('.C'), x = u[rad === 'D' ? 'himself' : `seat ${rad[1]}`][`card_${k}`];
    assert.ok(x, `${id} finns i mätningen`); near(c.at[0], x.middle[0], 0.001, `${id} x`); near(c.at[2], x.middle[2], 0.001, `${id} z`);
    assert.equal(c.landings, x.landings, `${id} landningar`);
    // (vridningen är mätningens där landningarna är eniga om den och platsen inte säger annat)
    if (c.turnFrom === 'mätt') { assert.ok(x.long_side_agreement >= 0.5, `${id}: landningarna är eniga om vridningen`); near(c.turn, x.long_side_degrees, 0.05, `${id} vridningen`); }
    matta++;
  }
  // kort 1 och 2 på plats 1–4 och 7, plats 1:s tredje och dealerns första
  assert.equal(matta, 12, 'mätta kortplatser');
});

test('the table\'s midline is the bet marks\' own: every mark mirrors onto the mark across the table within 3 mm', () => {
  const {through, across} = liveMidline();
  near(Math.hypot(across[0], across[2]), 1, 1e-12, 'riktningen tvärs'); assert.ok(across[0] > 0.999, 'tvärs är dealerns höger till vänster, nästan längs x');
  assert.ok(Math.abs(through[0]) < 0.005, `mittlinjen går genom bordets mitt: x ${through[0]}`);
  SEATS.forEach(s => assert.ok(golv(liveMirror(LIVE.betMarks[s - 1]), LIVE.betMarks[7 - s]) < 0.003, `insatsmärke ${s} speglat mot ${8 - s}`));
  near(liveMirrorTurn(liveMirrorTurn(51.3)), 51.3, 1e-9, 'två speglingar är ingen');
});

test('seat 5 and 6 take their first card from seat 3 and 2 across the midline, place and lie, and seat 7\'s own agrees with seat 1\'s mirrored', () => {
  for (const [s, fran] of [[5, 3], [6, 2]]) {
    const c = kort(`P${s}.C1`), f = kort(`P${fran}.C1`);
    assert.equal(c.turnFrom, `spegel av P${fran}.C1`); assert.equal(f.turnFrom, 'mätt', `P${fran}.C1 är mätt`);
    assert.ok(golv(c.at, liveMirror(f.at)) < 1e-4, `P${s}.C1 är spegelbilden av P${fran}.C1`); near(c.turn, liveMirrorTurn(f.turn), 0.06, `P${s}.C1 vridningen`);
  }
  assert.ok(golv(kort('P7.C1').at, liveMirror(kort('P1.C1').at)) < 0.015, 'P7.C1 ligger inom 1,5 cm från spegelbilden av P1.C1');
  near(kort('P7.C1').turn, liveMirrorTurn(kort('P1.C1').turn), 0.06, 'P7.C1 vridningen');
  // spegelplatserna ligger lika långt från sin egen insatsring som platsen de är speglade ur
  for (const [s, fran] of [[5, 3], [6, 2]]) near(golv(kort(`P${s}.C1`).at, LIVE.betMarks[s - 1]), golv(kort(`P${fran}.C1`).at, LIVE.betMarks[fran - 1]), 0.003, `P${s}.C1 till sin ring`);
});

test('the rule\'s step is the film\'s: the mean of the measured second cards at seat 1 to 4, and seat 7 lies the same way round', () => {
  const s = [1, 2, 3, 4].map(n => steg(kort(`P${n}.C1`), kort(`P${n}.C1`), kort(`P${n}.C2`)));
  near(s.reduce((t, x) => t + x.hoger, 0) / 4, LIVE.cardRule.right, 0.0005, 'steget åt spelarens höger');
  near(s.reduce((t, x) => t + x.in, 0) / 4, LIVE.cardRule.toDealer, 0.0005, 'steget in mot dealern');
  // inte speglat: också vid plats 7 ligger det mätta andra kortet åt spelarens höger och in mot dealern
  const sju = steg(kort('P7.C1'), kort('P7.C1'), kort('P7.C2'));
  near(sju.hoger, LIVE.cardRule.right, 0.006, 'plats 7 åt spelarens höger'); near(sju.in, LIVE.cardRule.toDealer, 0.006, 'plats 7 in mot dealern');
});

test('a place from the rule lies the step its words say from the card before it, in the row\'s own lie', () => {
  const ORD: [RegExp, number, number][] = [[/^ur regeln: ett steg från (P\d\.C\d)/, 1, 1], [/^ur regeln: rakt in från (P\d\.C\d)/, 0, 1], [/^ur regeln: in och åt andra sidan från (P\d\.C\d)/, -1, 1],
    [/^ur regeln: i sidled och ut från (P\d\.C\d)/, 1, -1], [/^ur regeln: ut åt andra sidan från (P\d\.C\d)/, -1, -1], [/^ur regeln: rakt ut från (P\d\.C\d)/, 0, -1],
    [/^ur regeln: ett halvt steg från (P\d\.C\d)/, 0.5, 0.5], [/^ur regeln: ett halvt steg rakt in från (P\d\.C\d)/, 0, 0.5], [/^ur regeln: ett halvt steg in och åt andra sidan från (P\d\.C\d)/, -0.5, 0.5], [/^ur regeln: ett halvt steg i sidled och ut från (P\d\.C\d)/, 0.5, -0.5]];
  let ur = 0, vikta = 0;
  for (const s of SEATS) for (const k of ORDER.slice(1)) {
    const id = `P${s}.C${k}`, c = kort(id); if (!c.turnFrom.startsWith('ur regeln')) continue;
    const ord = ORD.find(([re]) => re.test(c.turnFrom)); assert.ok(ord, `${id}: ${c.turnFrom}`);
    const fran = ord[0].exec(c.turnFrom)![1]; assert.equal(fran, `P${s}.C${k - 1}`, `${id} räknas från kortet före`);
    const x = steg(kort(`P${s}.C1`), kort(fran), c);
    near(x.hoger, ord[1] * LIVE.cardRule.right, 1.5e-4, `${id} åt höger`); near(x.in, ord[2] * LIVE.cardRule.toDealer, 1.5e-4, `${id} inåt`);
    assert.equal(c.turn, kort(`P${s}.C1`).turn, `${id} ligger som radens första kort`);
    // en plats som inte tog filmens eget steg säger vad som var i vägen, och det finns
    const hinder = /\((?:(.+) i vägen|(skon) står i armens väg)\)$/.exec(c.turnFrom);
    assert.equal(!!hinder, !(ord[1] === 1 && ord[2] === 1), `${id}: ${c.turnFrom}`);
    if (hinder) { const vad = hinder[1] ?? hinder[2]; vikta++; assert.ok(LIVE.cards[vad] || ['skon', 'den klara biten', 'lådan', 'skärkortet', 'filtens kant'].includes(vad) || /^insatsringen vid plats [1-7]$/.test(vad), `${id}: ${vad}`); }
    ur++;
  }
  assert.equal(ur, 7 * 7 - 7 - 6, 'platser ur regeln: alla utom de sju första korten och de sex mätta'); assert.ok(vikta > 0 && vikta < ur);
});

test('the dealer\'s own cards lie side by side along his edge: the second at his left of the first, the rest at his right', () => {
  const {across} = liveMidline(), d1 = kort('D.C1'), langs = (c: LiveCard) => (c.at[0] - d1.at[0]) * across[0] + (c.at[2] - d1.at[2]) * across[2];
  near(langs(kort('D.C2')), LIVE.cardRule.dealerSide, 1.5e-4, 'D.C2 åt hans vänster');
  for (const k of [3, 4, 5, 6, 7]) near(langs(kort(`D.C${k}`)), -(k - 2) * LIVE.cardRule.dealerSide, 1.5e-4, `D.C${k} åt hans höger`);
  for (const k of ORDER) { near(Math.abs((kort(`D.C${k}`).at[0] - d1.at[0]) * across[2] - (kort(`D.C${k}`).at[2] - d1.at[2]) * across[0]), 0, 1.5e-4, `D.C${k} på raden`); assert.equal(kort(`D.C${k}`).turn, d1.turn); }
  assert.ok(LIVE.cardRule.dealerSide > 0.063, 'bredvid varandra: steget är mer än kortets bredd');
});
