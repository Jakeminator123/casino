// Skyddar: kontraktet för dockans editor (dockan/editor/dockval.ts): grunddockan är förvald, ett ord som inte passar
// ger den och en rad på vanlig svenska (aldrig ett tekniskt fel), hela sekvensen går närmast skon först, ur läget och inte ur numret,
// en väntan följer med till en annan docka med sin källa, och givens källa (Danilos standardgiv eller Frasses variant)
// byter bara givarna till kort 1 och 2.
//   node --test dockan/tester/editor-dockval.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {dockord, dockorna, dockval, fransSkon, givKallor, givensKalla, helaSekvensen, kallval, lyftPlats, rorelseFor, rorelseFran, rorelsensOrd, sekvensNamn, sekvensUtanKalla, vantanTill} from '../editor/dockval.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {GRUND} from '../kropp/doll.ts';
import {LIVE} from '../../standarden/table-live.ts';

test('grunddockan is the default, and a word that does not fit gives her and a plain line, never an error', () => {
  assert.equal(dockorna()[0], GRUND.name); assert.equal(STANDARD.dockor[0], GRUND.name);
  assert.deepEqual(dockval('grund'), {docka: 'grund', rad: ''});
  assert.deepEqual(dockval('Grund'), {docka: 'grund', rad: ''}, 'a doll written with a capital');
  assert.deepEqual(dockval(null), {docka: 'grund', rad: ''});
  assert.deepEqual(dockval(''), {docka: 'grund', rad: ''});
  const xyz = dockval('xyz'); assert.equal(xyz.docka, 'grund'); assert.equal(xyz.rad, 'Det finns ingen docka som heter ”xyz”. Här visas Grunddockan.');
  assert.doesNotMatch(xyz.rad, /\?|=|docka=|\.json/, 'what he reads carries no address words or file names');
  // the real dealers in the film are the sources of her motions, not dolls to choose
  for (const kalla of Object.keys(LIVE.dealer.styles)) {
    assert.ok(!dockorna().includes(kalla), `${kalla} is no doll`);
    const v = dockval(kalla); assert.equal(v.docka, 'grund'); assert.match(v.rad, /riktiga dealrarna i filmen, ingen docka: hans rörelser finns hos Grunddockan/);
  }
  assert.deepEqual([dockord('grund').namn, dockord('prov').namn, dockord('prov').han, dockord('prov').honom], ['Grunddockan', 'Prov', 'han', 'honom']);
});

test('a seat without a lifted deal shows the nearest one, and only says so when he asked for the seat', () => {
  const finns = new Set(['lyft-prov-p1', 'lyft-prov-p4', 'lyft-prov-p7', 'lyft-prov-vantan-1', 'lyft-annan-p2']);
  assert.deepEqual(lyftPlats(finns, 'prov', 4, true), {plats: 4, rad: ''});
  assert.deepEqual(lyftPlats(finns, 'prov', 2, true), {plats: 1, rad: 'Prov har ingen giv till plats 2 lyft ur filmen än. Här visas given till plats 1.'});
  assert.deepEqual(lyftPlats(finns, 'prov', 6, false), {plats: 7, rad: ''});
  // between two seats equally far off by number, the one farther from the shoe, by where it lies (as before the change of 2026-11-29)
  assert.equal(lyftPlats(new Set(['lyft-prov-p1', 'lyft-prov-p3']), 'prov', 2, false)?.plats, 3);
  assert.equal(lyftPlats(new Set(['lyft-prov-p5', 'lyft-prov-p7']), 'prov', 6, false)?.plats, 7);
  assert.equal(lyftPlats(finns, 'nisse', 4, true), null);
  assert.deepEqual([rorelsensOrd('lyft-prov-p4'), rorelsensOrd('lyft-prov-p2c2'), rorelsensOrd('lyft-prov-vantan-2'), rorelsensOrd('lyft-prov-p4-troget3')], ['given till plats 4', 'andra kortet till plats 2', 'väntan 2', 'lyft-prov-p4-troget3']);
});

test('the whole sequence deals nearest the shoe first, by where the places lie, as the dealer in the film does', () => {
  // the order comes from the distance to the shoe in the live table's measures, not from the numbers
  const shoe = STANDARD.sko.front, far = (p: number) => { const at = STANDARD.kortplatser().find(k => k.id === `P${p}.C1`)!.at; return Math.hypot(at[0] - shoe[0], at[2] - shoe[2]); };
  const order = fransSkon([1, 2, 3, 4, 5, 6, 7]);
  for (let i = 1; i < order.length; i++) assert.ok(far(order[i - 1]) <= far(order[i]), `${order[i - 1]} före ${order[i]}`);
  // the shoe stands at the dealer's left, by seat 1 (the picture's right), and seat 7 is farthest from it
  assert.equal(order[0], 1); assert.equal(order.at(-1), 7);
  const finns = new Set(['lyft-prov-p2', 'lyft-prov-p4', 'lyft-prov-p7', 'lyft-prov-vantan-1', 'lyft-prov-vantan-2']);
  assert.deepEqual(helaSekvensen(finns, 'prov'), ['vantan-1', 'p2', 'p4', 'p7', 'vantan-2']);
  assert.deepEqual(helaSekvensen(new Set(['lyft-prov-p1']), 'prov'), ['p1']);
  // the first card to all seven seats, with the way to the shoe and home; the second cards (p<n>c2) are not in it
  const alla = new Set(['vantan-1', 'till-skon', 'hem', 'vantan-2', ...[1, 2, 3, 4, 5, 6, 7].flatMap(p => [`p${p}`, `p${p}c2`])].map(x => `lyft-prov-${x}`));
  assert.deepEqual(helaSekvensen(alla, 'prov'), ['vantan-1', 'till-skon', ...order.map(p => `p${p}`), 'hem', 'vantan-2']);
});

test('grunddockan plays the default variant of her collection for a seat, and her whole sequence mixes the dealers', () => {
  const samling = {forval: {'vantan-1': 'lyft-grund-vantan-danilo-1', 'vantan-2': 'lyft-grund-vantan-frasse-1', 'till-skon': 'lyft-grund-till-skon', hem: 'lyft-grund-hem', p4: 'lyft-grund-p4-danilo', p5: 'lyft-grund-p5-frasse'}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p4-frasse', 'lyft-grund-p5-danilo']);
  assert.equal(rorelseFor('grund', 'p5', samling), 'lyft-grund-p5-frasse'); assert.equal(rorelseFor('prov', 'p5'), 'lyft-prov-p5');
  assert.deepEqual(lyftPlats(finns, 'grund', 6, true, samling), {plats: 5, rad: 'Grunddockan har ingen giv till plats 6 lyft ur filmen än. Här visas given till plats 5.'});
  assert.deepEqual(helaSekvensen(finns, 'grund', samling), ['vantan-danilo-1', 'till-skon', 'p4-danilo', 'p5-frasse', 'hem', 'vantan-frasse-1']);
  // (a short name in ?sekvens= is the collection's default for it; a full name, and a name she has as it stands, stay; a doll without a collection keeps its names)
  assert.deepEqual(['vantan-1', 'till-skon', 'p4', 'p5', 'p4-frasse', 'hem', 'p9'].map(x => sekvensNamn(finns, 'grund', x, samling)), ['vantan-danilo-1', 'till-skon', 'p4-danilo', 'p5-frasse', 'p4-frasse', 'hem', 'p9']);
  assert.equal(sekvensNamn(new Set(['lyft-prov-p4']), 'prov', 'p4'), 'p4');
  assert.deepEqual([rorelsensOrd('lyft-grund-p4-danilo'), rorelsensOrd('lyft-grund-p2c2-frasse'), rorelsensOrd('lyft-grund-vantan-frasse-1')], ['given till plats 4 (Danilo)', 'andra kortet till plats 2 (Frasse)', 'väntan 1 (Frasse)']);
});

test('a wait follows to the other doll with its source, the whole part after lyft-<docka>-, when she has it', () => {
  const finns = new Set(['lyft-grund-vantan-danilo-1', 'lyft-grund-vantan-frasse-2', 'lyft-anna-vantan-frasse-2', 'lyft-grund-p4-danilo', 'lyft-anna-p4-danilo']);
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-vantan-frasse-2', 'anna'), 'lyft-anna-vantan-frasse-2', 'the same wait from the same dealer');
  assert.equal(vantanTill(finns, 'anna', 'lyft-anna-vantan-frasse-2', 'grund'), 'lyft-grund-vantan-frasse-2', 'and back');
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-vantan-danilo-1', 'anna'), null, 'a wait she does not have: the seat follows instead');
  assert.equal(vantanTill(finns, 'grund', 'lyft-grund-p4-danilo', 'anna'), null, 'a give is not a wait');
  assert.equal(vantanTill(finns, 'grund', null, 'anna'), null);
});

test('the give\'s source: Danilo\'s give is the default, Frasse\'s the variant chosen with ?kalla=, and only the gives to card 1 and 2 follow', () => {
  const samling = {standard: {kalla: 'danilo'}, forval: {'vantan-1': 'lyft-grund-vantan-danilo-1', 'till-skon': 'lyft-grund-till-skon', hem: 'lyft-grund-hem', p4: 'lyft-grund-p4-danilo', p4c2: 'lyft-grund-p4c2-danilo', p6: 'lyft-grund-p6-danilo'}};
  const finns = new Set([...Object.values(samling.forval), 'lyft-grund-p4-frasse', 'lyft-grund-p4c2-frasse', 'lyft-grund-vantan-frasse-1', 'lyft-grund-bytet-p4c3-danilo']);
  assert.deepEqual(givKallor(samling), ['danilo', 'frasse'], 'the standard give\'s source first');
  assert.deepEqual(givKallor({forval: {}, standard: {kalla: 'frasse'}}), ['frasse', 'danilo']);
  assert.deepEqual(kallval('Frasse'), {kalla: 'frasse', rad: ''}); assert.deepEqual(kallval(null), {kalla: null, rad: ''});
  assert.equal(kallval('olle').kalla, null); assert.match(kallval('olle').rad, /ingen källa som heter ”olle”.*Danilo och Frasse/);
  // (the variant where the doll has it, else the default: seat 6 has no give from Frasse here)
  assert.equal(rorelseFran(finns, 'grund', 'p4', 'frasse', samling), 'lyft-grund-p4-frasse');
  assert.equal(rorelseFran(finns, 'grund', 'p6', 'frasse', samling), 'lyft-grund-p6-danilo');
  assert.equal(rorelseFran(finns, 'grund', 'p4', null, samling), 'lyft-grund-p4-danilo', 'no word: the standard give');
  assert.equal(rorelseFran(finns, 'grund', 'vantan-1', 'frasse', samling), 'lyft-grund-vantan-danilo-1', 'a wait is no give: the choice leaves it');
  assert.equal(rorelseFran(finns, 'grund', 'hem', 'frasse', samling), 'lyft-grund-hem');
  assert.deepEqual(['till-skon', 'p4', 'p4c2', 'p4-danilo', 'p6', 'bytet-p4c3-danilo', 'hem'].map(x => sekvensNamn(finns, 'grund', x, samling, 'frasse')),
    ['till-skon', 'p4-frasse', 'p4c2-frasse', 'p4-danilo', 'p6-danilo', 'bytet-p4c3-danilo', 'hem'], 'a name that says its source stays');
  assert.deepEqual(helaSekvensen(finns, 'grund', samling, 'frasse'), ['vantan-danilo-1', 'till-skon', 'p4-frasse', 'p6-danilo', 'hem']);
  assert.deepEqual([givensKalla('lyft-grund-p4-frasse'), givensKalla('lyft-viktor-p4c2-danilo'), givensKalla('lyft-grund-hem'), givensKalla('lyft-grund-vantan-frasse-1'), givensKalla('lyft-grund-bytet-p4c3-danilo')], ['frasse', 'danilo', null, null, null]);
  assert.equal(sekvensUtanKalla('till-skon,p4-frasse,p6c2-danilo,bytet-p4c3-danilo,hem'), 'till-skon,p4,p6c2,bytet-p4c3-danilo,hem'); assert.equal(sekvensUtanKalla('1'), '1');
});
