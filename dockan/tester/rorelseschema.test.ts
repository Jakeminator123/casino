// Skyddar: trädet som kod (dockan/rorelseschema.ts), det enda stället där schemats former läses. Registrets kontroll,
// spelets ordnare, vägväljaren, setet, täckningen och studions Karta läser alla härifrån, så det som prövas här är det de
// är överens om: hur en skrivning läses, vilka ankare som är fasta, vilka en film får börja och sluta i, vilka som är
// klippunkter, stegen med sitt stadium och vägen mellan två ankare. Schemat läses ur repot (dockan/rorelsekatalog.json), och
// raderna där får inte ha egna fält för var rörelsen börjar och slutar: det står i skrivs.
//   node --test dockan/tester/rorelseschema.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {PER_KALLA, ankarenI, fastaAnkare, filmankare, franTill, kanterAv, katalogAv, klippunkter, lasSkrivs, platsAv, skrivsFel, tradAv} from '../rorelseschema.ts';

const json = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../rorelsekatalog.json'), 'utf8')) as {rorelser: Record<string, unknown>[]};
const katalog = katalogAv(json), trad = tradAv(katalog);

test('a writing is read in one way: the stage, the seat, the direction and the anchors', () => {
  assert.deepEqual(lasSkrivs('GIV A2.3>A2M>A3P4C1', katalog.stadier), {stadium: 'GIV', plats: null, riktning: null, ankare: ['A2.3', 'A2M', 'A3P4C1']});
  assert.deepEqual(lasSkrivs('SPELARENS TUR P4 A1V>A1V', katalog.stadier), {stadium: 'SPELARENS TUR', plats: 4, riktning: null, ankare: ['A1V', 'A1V']});
  assert.deepEqual(lasSkrivs('AVSLUT P6 ut A1>A1', katalog.stadier), {stadium: 'AVSLUT', plats: 6, riktning: 'ut', ankare: ['A1', 'A1']});
  assert.equal(lasSkrivs('REDO A1>A2.3 | GIV A2.3>A2M', katalog.stadier), null, 'one stage per writing');
  assert.equal(lasSkrivs('HOPP A1>A2.3', katalog.stadier), null);
  assert.deepEqual(ankarenI('TILLBAKA A3P4C1>A2.3'), ['A3P4C1', 'A2.3']);
  assert.deepEqual(['GIV A2M>A3P4C1', 'GIV A2.3>A3DC2', 'AVSLUT A4D>A4P6', 'REDO A1>A2.3'].map(s => platsAv(lasSkrivs(s, katalog.stadier)!)), [4, 'D', 6, null]);
});

test('the anchors are sorted from the schema itself: the fixed ones, those a film begins and ends in, and the cut points', () => {
  const fasta = fastaAnkare(katalog), film = filmankare(katalog), punkter = klippunkter(katalog);
  assert.ok(['A1', 'A2.3', 'A2M'].every(a => fasta.includes(a)), 'the rest, the shoe and the change of hands');
  assert.ok(fasta.every(a => !/Pn|Cm/.test(a)), 'one pose, not one per seat or card');
  assert.ok(film.length >= 2 && film.every(a => fasta.includes(a) && !PER_KALLA.test(a)), 'a film anchor is fixed and the same for both sources');
  assert.ok(film.includes('A1') && film.includes('A2.3') && !film.includes('A2M'), 'the card is in the hand in the change of hands: no film begins there');
  assert.ok(film.every(a => trad.kanter.some(k => k.samma && k.fran === a)), 'the dealer can stand in a film anchor: the schema has a loop there');
  assert.ok(punkter.every(a => !fasta.includes(a)) && punkter.every(a => /^A4/.test(a)), `the cut points are those of the collection: ${punkter.join(', ')}`);
});

test('the steps come from the written forms, with the stage, and the path between two anchors is searched over them', () => {
  assert.equal(trad.kant('A2M', 'A3P4C1')?.stadium, 'GIV');
  assert.equal(trad.kant('A3P4C1', 'A2.3')?.stadium, 'TILLBAKA');
  assert.equal(trad.kant('A3P4C1', 'A3P5C1'), null);
  assert.equal(trad.slinga('SPELARENS TUR', 'A1V', true, null)?.rorelse, 'PEKA');
  assert.equal(trad.slinga('VILA', 'A1', false, null)?.rorelse, 'VILA-GRUND', 'the first row in the schema that has the loop');
  assert.deepEqual(trad.vag('A1', 'A2M'), ['A2.3', 'A2M'], 'to the change of hands through the shoe');
  assert.deepEqual(trad.vag('A3P4C1', 'A2M'), ['A2M'], 'the hand straight to the next card');
  assert.deepEqual(trad.vag('A3P4C1', 'A2M', (a, b) => !(a === 'A3P4C1' && b === 'A2M')), ['A2.3', 'A2M'], 'over the shoe where no clip goes straight');
  assert.equal(trad.forflyttning('A2M', 'A2.3'), null, 'with the card in the hand the hand goes only out to a seat');
  assert.equal(trad.vag('A1', 'A3P4C1'), null, 'a card is laid by a call, never walked to');
  assert.ok(kanterAv(katalog).every(k => katalog.rorelser.some(r => r.id === k.rorelse)));
});

test('the check: a writing is in the schema when it is one of the forms of the motion', () => {
  assert.equal(skrivsFel('GIV A2M>A3P4C1', null, katalog), null);
  assert.equal(skrivsFel('GIV A2.3>A2M>A3P4C2>A2.3', 'lyft-viktor-p4c2-danilo', katalog), null, 'the card out and the hand home in one file: the two forms after each other');
  assert.match(skrivsFel('GIV A2.3>A2M>A3P4C2>A2.3', 'lyft-viktor-till-skon', katalog) ?? '', /för lyft-viktor-till-skon/, 'only for a file the schema has under both motions');
  assert.match(skrivsFel('GIV A2M>A3P9C1', null, katalog) ?? '', /finns inte i rörelseschemat/);
  assert.match(skrivsFel('GIV A1>A3P4C1', null, katalog) ?? '', /finns inte i rörelseschemat/);
});

test('where a motion begins and ends stands only in its written form', () => {
  for (const r of json.rorelser) {
    assert.ok(!('fran' in r) && !('till' in r), `${r.id}: no fields of its own beside skrivs`);
    assert.ok(franTill(r.skrivs), `${r.id}: skrivs gives the first and the last anchor`);
  }
  assert.deepEqual(franTill('GIV A2.3>A2M>A3PnC1'), {fran: 'A2.3', till: 'A3PnC1'});
  assert.deepEqual(franTill('VILA A1S>A1, VILA A1V>A1'), {fran: 'A1S', till: 'A1'}, 'the first form');
});
