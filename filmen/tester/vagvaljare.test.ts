// Skyddar: vägväljaren (filmen/vagvaljare.ts), som scenens kontrollplatta och spelets ordnare frågar vilka klipp som går en väg
// genom ankarna: bitarna per steg (ett klipp kan gå flera steg), registrets sekvenser och klasser, förslaget för hela vägen
// (förvalet, källan vid handbytet, grannkraven, korten), det som den som frågar har valt, och det som saknas i ord. Påhittade
// rader i registrets form, ingen disk.
//   node --test filmen/tester/vagvaljare.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {klassAv, type Original} from '../../lagret/filmregister.ts';
import {skarvMellan, valjVag, type Del, type VagKlipp} from '../vagvaljare.ts';

/** Ett original; med modell, höjd och styrning har dess klipp en klass (lagret/filmregister.ts klassAv). */
const original = (id: string, modell?: string, hojd?: number): Original => ({slag: 'original', id, fil: `filmen/bibliotek/viktor-berg/plats4/${id}.mp4`, sha256: 'a'.repeat(64),
  order: id, krediter: 1, fps: 24, ...(modell ? {modell, hojd, styrd: 'dockans-film' as const} : {})});
const rad = (id: string, skrivs: string, mer: Partial<VagKlipp> = {}): VagKlipp => ({slag: 'klipp', id, skrivs, korten: 'lager', original: 'o', rutor: [0, 10], fps: 24,
  dockrutor: [0, 10], dockfps: 24, rorelse: 'lyft-grund-x', marke: '0'.repeat(14), aktuell: true, utskuren: true, ...mer});
const ider = (x: readonly Del<VagKlipp>[]) => x.map(d => d.klipp?.id ?? null);
const O = original('o');
const VAGEN = ['A1', 'A2.3', 'A2M', 'A3P4C1', 'A2M'];
const RADER = [O,
  rad('r1', 'REDO A1>A2.3'),
  rad('r2', 'GIV A2.3>A2M', {kalla: 'frasse'}),
  rad('r3', 'GIV A2.3>A2M', {kalla: 'danilo', aktuell: false}),
  rad('r4', 'GIV A2M>A3P4C1', {kalla: 'danilo', aktuell: false}),
  rad('r5', 'GIV A2.3>A2M>A3P4C1', {kalla: 'danilo', aktuell: false}),
  rad('r6', 'TILLBAKA A3P4C1>A2M', {kalla: 'danilo', aktuell: false}),
  rad('r7', 'GIV A2M>A3P5C1', {kalla: 'danilo'}),
  rad('r8', 'TILLBAKA A3P4C1>A2M', {kalla: 'danilo', val: 'bort'}),
];

test('a clip covers the stretch of the path its anchors stand on, one step or more, and the ways to cover the path are counted', () => {
  const v = valjVag(VAGEN, RADER);
  assert.deepEqual(v.ankare, VAGEN);
  assert.deepEqual(v.steg.map(s => [s.fran, s.till, s.bitar.map(b => [b.fran, b.till, b.grupper.flatMap(g => [...(g.forval ? [g.forval] : []), ...g.varianter, ...g.oklassade, ...g.bort].map(r => r.id))])]), [
    ['A1', 'A2.3', [[0, 1, ['r1']]]],
    ['A2.3', 'A2M', [[1, 2, ['r2', 'r3']], [1, 3, ['r5']]]],
    ['A2M', 'A3P4C1', [[2, 3, ['r4']]]],
    ['A3P4C1', 'A2M', [[3, 4, ['r6', 'r8']]]],
  ], 'the one-step bit first; a clip going elsewhere (A3P5C1) is not there');
  assert.deepEqual(v.steg[3].bitar[0].grupper, [{sekvens: 'TILLBAKA A3P4C1>A2M | källa danilo', klass: null, forval: RADER[6], forvalHans: false, varianter: [], oklassade: [], bort: [RADER[8]]}], 'the register\'s automatic förval is the one that plays; the one chosen away is shown, apart');
  assert.equal(v.satt, 2, 'over the change of hands in two clips, or in one');
  // The suggestion keeps the source at the change of hands: Frasse's way to it is newer, but no clip from it goes on to place 4
  // from Danilo's hand, so the one clip over both steps is taken, and every join holds.
  assert.deepEqual(v.delar.map(d => [d.fran, d.till, d.klipp?.id, d.grund]), [[0, 1, 'r1', 'forval'], [1, 3, 'r5', 'forval'], [3, 4, 'r6', 'forval']]);
  assert.deepEqual(v.skarvar.map(s => [s.vid, s.forra, s.nasta, s.ord]), [['A2.3', 'r1', 'r5', []], ['A3P4C1', 'r5', 'r6', []]]);
  assert.deepEqual(v.saknas, []);
});

test('what the one who asks has chosen goes first, where it starts in the path, and what it breaks is said at the join; a clip chosen away is never taken', () => {
  const v = valjVag(VAGEN, RADER, {valda: [{fran: 1, id: 'r2'}, {fran: 2, id: 'r4'}]});
  assert.deepEqual(v.delar.map(d => [d.klipp?.id, d.grund]), [['r1', 'forval'], ['r2', 'vald'], ['r4', 'vald'], ['r6', 'forval']]);
  assert.deepEqual(v.skarvar[1].kalla, ['frasse', 'danilo']);
  assert.deepEqual(v.skarvar[1].ord, ['Vid A2M byts källan från Frasse till Danilo']);
  // a choice at a place where the clip does not start is no choice, and the one chosen away stays out
  assert.deepEqual(ider(valjVag(VAGEN, RADER, {valda: [{fran: 0, id: 'r4'}, {fran: 3, id: 'r8'}]}).delar), ['r1', 'r5', 'r6']);
});

test('the register\'s sequences and classes: the förval before the others, the classes kept apart, and one class at a time when asked', () => {
  const K1 = klassAv({modell: 'kling_4', hojd: 720}), K2 = klassAv({modell: 'kling_4', hojd: 2160});
  assert.ok(K1 && K2 && K1 !== K2, 'the height parts the classes');
  const rader = [original('o1', 'kling_4', 720), original('o2', 'kling_4', 2160), O,
    rad('k1', 'REDO A1>A2.3', {original: 'o1', val: 'forval'}), rad('k2', 'REDO A1>A2.3', {original: 'o1'}), rad('k3', 'REDO A1>A2.3', {original: 'o2', val: 'forval'}),
    rad('k4', 'REDO A1>A2.3', {original: 'o2', val: 'variant'}), rad('k5', 'REDO A1>A2.3'), rad('k6', 'REDO A1>A2.3', {original: 'o1', val: 'bort'})];
  const v = valjVag(['A1', 'A2.3'], rader);
  assert.deepEqual(v.steg[0].bitar[0].grupper.map(g => [g.klass, g.forval?.id ?? null, g.forvalHans, ...[g.varianter, g.oklassade, g.bort].map(l => l.map(r => r.id))]),
    [[K1, 'k1', true, [], ['k2'], ['k6']], [K2, 'k3', true, ['k4'], [], []], [null, 'k5', false, [], [], []]], 'a sequence is one class; a clip without one is of the class "okänd"; the förval is his own, or the register\'s automatic one');
  assert.deepEqual(v.delar.map(d => [d.klipp?.id, d.grund, d.klass]), [['k1', 'forval', K1]]);
  assert.deepEqual(ider(valjVag(['A1', 'A2.3'], rader, {klass: K2}).delar), ['k3']);
  assert.deepEqual(ider(valjVag(['A1', 'A2.3'], rader, {klass: null}).delar), ['k5']);
  const ingen = valjVag(['A1', 'A2.3'], rader, {klass: 'runway · 2160p · ankarbilder'});
  assert.deepEqual(ider(ingen.delar), [null]);
  assert.deepEqual(ingen.saknas, ['Inget klipp i klassen runway · 2160p · ankarbilder går från A1 till A2.3']);
  // Of two clips alike, the one cut out as today; of a variant made for today's motion and a clip made for an older one, the
  // register's automatic förval is the variant.
  assert.deepEqual(ider(valjVag(['A1', 'A2.3'], [O, rad('a', 'REDO A1>A2.3', {utskurenNu: false}), rad('b', 'REDO A1>A2.3', {utskurenNu: true})]).delar), ['b']);
  assert.deepEqual(valjVag(['A1', 'A2.3'], [O, rad('a', 'REDO A1>A2.3', {aktuell: false}), rad('b', 'REDO A1>A2.3', {val: 'variant'})]).delar.map(d => [d.klipp?.id, d.grund]), [['b', 'forval']]);
  // The suggestion keeps to one class where it can, even before a förval of another; where it cannot, it says so.
  const tva = [original('o1', 'kling_4', 720), original('o2', 'kling_4', 2160), rad('a', 'REDO A1>A2.3', {original: 'o1', val: 'forval'}), rad('b', 'GIV A2.3>A2M', {original: 'o2', val: 'forval', kalla: 'danilo'})];
  const blandad = valjVag(['A1', 'A2.3', 'A2M'], tva);
  assert.deepEqual(ider(blandad.delar), ['a', 'b']);
  assert.deepEqual(blandad.saknas, [`Vägen blandar klasser: ${K1}, ${K2}`]);
  assert.deepEqual(ider(valjVag(['A1', 'A2.3', 'A2M'], [...tva, rad('c', 'GIV A2.3>A2M', {original: 'o1', kalla: 'danilo'})]).delar), ['a', 'c']);
});

test('what is missing, in words; a step nothing can play is a gap, and a förval that is not cut out is still suggested', () => {
  const v = valjVag(['A1', 'A2.3', 'A2M', 'A3P5C2'], [O, rad('a', 'REDO A1>A2.3', {val: 'bort'}), rad('b', 'GIV A2.3>A2M', {utskuren: false, kalla: 'danilo'})]);
  // (the only clip from A2.3 to A2M is not cut out: it is the register's automatic förval, suggested and said)
  assert.deepEqual(v.delar.map(d => [d.fran, d.till, d.klipp?.id ?? null]), [[0, 1, null], [1, 2, 'b'], [2, 3, null]]);
  assert.deepEqual(v.saknas, ['Bara bortvalda klipp går från A1 till A2.3', 'Inget klipp går från A2M till A3P5C2', 'Klippet från A2.3 till A2M är inte utskuret']);
  assert.equal(v.satt, 0);
  assert.deepEqual(valjVag(['A1'], RADER).saknas, ['Vägen behöver ett ankare till']);
  assert.deepEqual(valjVag([], RADER).saknas, ['Vägen har inga ankare']);
  assert.deepEqual(valjVag(['A1', 'A2.3'], [O, rad('a', 'REDO A1>A2.3', {val: 'forval', utskuren: false})]).delar.map(d => [d.klipp?.id, d.grund]), [['a', 'forval']]);
  // the same anchor twice is a step too (a rest, A1>A1, here from a film made of the anchor pictures alone: no motion, no doll's
  // frames), and a gap in the middle leaves the rest of the path playable
  const {rorelse: _r, marke: _m, dockrutor: _d, dockfps: _f, ...vila} = rad('v', 'VILA A1>A1', {namn: 'tveksam'});
  const mitt = valjVag(['A1', 'A1', 'A2.3', 'A2M'], [O, vila, rad('g', 'GIV A2.3>A2M', {kalla: 'danilo'})]);
  assert.deepEqual(ider(mitt.delar), ['v', null, 'g']);
  assert.deepEqual(mitt.skarvar, [], 'a gap is no join');
  assert.deepEqual(mitt.saknas, ['Inget klipp går från A1 till A2.3']);
});

test('a clip bound to its neighbour gets it; the binding broken is said, also at the ends of the path', () => {
  const rader = [O, rad('h1', 'TILLBAKA A3P5C2>A2M', {kalla: 'danilo', aktuell: false, bundenTill: {efter: 'g1'}}), rad('g2', 'GIV A2M>A3P6C2', {kalla: 'danilo'}),
    rad('g1', 'GIV A2M>A3P6C2', {kalla: 'danilo', aktuell: false, bundenTill: {fore: 'h1'}})];
  const v = valjVag(['A3P5C2', 'A2M', 'A3P6C2'], rader);
  assert.deepEqual(ider(v.delar), ['h1', 'g1'], 'the bound neighbour before a newer one');
  assert.deepEqual(v.skarvar[0].ord, []);
  const tvingad = valjVag(['A3P5C2', 'A2M', 'A3P6C2'], rader, {valda: [{fran: 1, id: 'g2'}]});
  assert.deepEqual(tvingad.skarvar[0].bunden, {efter: 'g1'});
  assert.deepEqual(tvingad.skarvar[0].ord, ['Klippet före hör ihop med ett annat klipp efter sig']);
  assert.deepEqual(valjVag(['A3P5C2', 'A2M'], rader).saknas, ['Klippet till A2M hör ihop med ett klipp efter sig, som vägen inte har']);
  assert.deepEqual(valjVag(['A2M', 'A3P6C2'], rader, {valda: [{fran: 0, id: 'g1'}]}).saknas, ['Klippet från A2M hör ihop med ett klipp före sig, som vägen inte har']);
});

test('the cards at a join: on the felt, in the hand, in the discard box and face up, and the suggestion takes the clip whose cards go on', () => {
  const c1 = rad('c1', 'GIV A2M>A3P4C1', {korten: 'i bilden', kalla: 'danilo', fore: {paFilten: [], iHanden: 1, iSlasken: 0}, efter: {paFilten: ['P4.C1'], iHanden: 0, iSlasken: 0}});
  const c2 = rad('c2', 'TILLBAKA A3P4C1>A2M', {korten: 'i bilden', kalla: 'danilo', fore: {paFilten: ['P1.C1', 'P4.C1'], iHanden: 1, iSlasken: 1, kortMedRyggUpp: ['P1.C1']}, efter: {paFilten: ['P1.C1', 'P4.C1'], iHanden: 1, iSlasken: 1}});
  const c3 = rad('c3', 'TILLBAKA A3P4C1>A2M', {korten: 'i bilden', kalla: 'danilo', fore: {paFilten: ['P4.C1'], iHanden: 0, iSlasken: 0}, efter: {paFilten: ['P4.C1'], iHanden: 1, iSlasken: 0}});
  // The after-work takes the lying cards out of both films (filmen/klipp.ts utan-liggande-kort), so the game lays the felt:
  // only the hand and the discard box are held.
  const s = skarvMellan(c1, c2, 'A3P4C1');
  assert.deepEqual(s.kort, {filten: {baraForra: [], baraNasta: []}, ryggUpp: {baraForra: [], baraNasta: []}, handen: [0, 1], slasken: [0, 1]});
  assert.deepEqual(s.ord, ['I handen 0 före, 1 efter', 'I slasken 0 före, 1 efter']);
  // Where the films keep their lying cards (the collection, whose look is not decided), the felt and the faces are held too.
  const insamling = skarvMellan({...c1, rorelse: 'lyft-grund-kort-in'}, {...c2, rorelse: 'lyft-grund-kort-in'}, 'A3P4C1');
  assert.deepEqual(insamling.kort, {filten: {baraForra: [], baraNasta: ['P1.C1']}, ryggUpp: {baraForra: [], baraNasta: ['P1.C1']}, handen: [0, 1], slasken: [0, 1]});
  assert.deepEqual(insamling.ord, ['På filten skiljer 1 kort', 'I handen 0 före, 1 efter', 'I slasken 0 före, 1 efter', 'Ryggen upp skiljer på 1 kort']);
  assert.deepEqual(skarvMellan(c1, c3, 'A3P4C1').ord, []);
  assert.equal(skarvMellan(c1, {...c3, korten: 'lager'}, 'A3P4C1').kort, null, 'with the cards as a layer there is no table to hold');
  assert.deepEqual(ider(valjVag(['A2M', 'A3P4C1', 'A2M'], [O, c1, c2, c3]).delar), ['c1', 'c3']);
});
