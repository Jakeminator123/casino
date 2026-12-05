// Skyddar: täckningen (filmen/spelsteg.ts), det studions Karta färgar en dealers klipp efter, och kontraktet med setet
// (filmen/tackning.ts), som planerar tagningarna ur samma steg. Ett steg har film när ett klipp går det; allt ovanför
// (rörelsen i schemat, ankaret, kortplatsen, spelarens plats, stadiet, hela spelet) är helt, delvis eller saknas efter stegen
// som hör dit, och det spelet aldrig ber om har ingen färg. I en giv hör kortet ut till givens rad och handen hem till
// TILLBAKA:s. Vilka steg spelet ber om räknar spelets ordnare ur schemat (ingen egen lista): en genväg (handen direkt hem
// till vilan) ändrar ingen färg, och insatsvilans slinga och svepet ber spelet aldrig om. Sist mot repots egna rörelser: en
// ny person saknar allt, och stegen är lika många som setet filmar.
//   node --test filmen/tester/spelsteg.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {promisify} from 'node:util';
import {katalogAv} from '../../dockan/rorelseschema.ts';
import {grundklassAv, lasTackning, spelschemaAv, stegAv, stegOrd, tackningAv, type Dockrorelse} from '../spelsteg.ts';

const rot = path.resolve(import.meta.dirname, '../..');
const r = (namn: string, fran: string, till: string, slag: string[]): Dockrorelse => ({namn: `lyft-x-${namn}`, fran, borjar: [fran], till, sekunder: 1, fps: 30, slag, stadium: '', bord: null, lagger: null, tar: null});
const KORTET = 'A3P4C2@bytet-p4c2-danilo';
/** Spelets steg ur repots schema. */
const spelet = spelschemaAv(katalogAv(JSON.parse(readFileSync(path.join(rot, 'dockan/rorelsekatalog.json'), 'utf8'))));
const docka = {
  spelet,
  stadier: new Map([['TILL-SKON', 'REDO'], ['SKON-TILL-BYTET', 'GIV'], ['GIV-FRAN-BYTET', 'GIV'], ['HEM-TILL-SKON', 'TILLBAKA'], ['PEKA', 'SPELARENS TUR'], ['RATTA', 'TILLBAKA']]),
  rorelser: [
    r('till-skon', 'A1', 'A2.3', ['TILL-SKON']),
    r('till-bytet-danilo', 'A2.3', 'A2M:danilo', ['SKON-TILL-BYTET']),
    r('bytet-p4c2-danilo', 'A2M:danilo', 'A2.3', ['GIV-FRAN-BYTET', 'HEM-TILL-SKON']),
    r('hem-till-skon-p4c2-danilo', KORTET, 'A2.3', ['HEM-TILL-SKON']),
    r('peka-pekfinger-p4', 'A1V', 'A1V', ['PEKA']),
    r('ratta-p4c2', KORTET, KORTET, ['RATTA']),
    r('hem-till-vilan-p4c3-danilo', 'A3P4C3@bytet-p4c3-danilo', 'A1', ['HEM-TILL-VILAN']),
    r('fler-danilo-stilla-a1s-1', 'A1S', 'A1S', ['INSATS-VILA']),
    r('svep', 'A1S', 'A2.3', ['SVEP']),
  ],
};
const klipp = (skrivs: string, rorelse?: string) => ({skrivs, korten: 'lager' as const, rorelse});

test('a step is what the game can ask for: the anchors without source, a giv is the card out and the hand home, and what the game never asks for has none', () => {
  assert.deepEqual(docka.rorelser.map(x => stegAv(x, spelet.kravs)), [['A1>A2.3'], ['A2.3>A2M'], ['A2M>A3P4C2', 'A3P4C2>A2.3'], ['A3P4C2>A2.3'], ['A1V>A1V|PEKA|P4'], [], [], [], []]);
  // (handen direkt hem till vilan efter ett kort till spelar spelet när klippet finns: en genväg; insatsvilans slinga och
  // svepet ber det aldrig om, för dealern väntar i vilan mellan rundorna)
  assert.deepEqual(docka.rorelser.map(x => stegAv(x, spelet.genvagar)).filter(x => x.length), [['A3P4C3>A1']]);
  assert.deepEqual(spelet.stegAvKlipp(klipp('GIV A2.3>A2M>A3P4C2')), ['A2.3>A2M', 'A2M>A3P4C2']);
  assert.deepEqual(spelet.stegAvKlipp(klipp('SPELARENS TUR P4 A1V>A1V')), ['A1V>A1V|PEKA|P4']);
  assert.deepEqual([spelet.kravs.has('A3P4C1>A2M'), spelet.kravs.has('A3P7C1>A2M'), spelet.kravs.has('A3P4C3>A2M'), spelet.genvagar.has('A3P4C3>A1'), spelet.genvagar.has('A3P4C1>A1')], [true, false, false, true, false],
    'the hand goes straight to the next card in the opening deal, never from seat 7 or after a third card; straight home to rest only after a card more');
  assert.deepEqual(['A2M>A3P4C2', 'A3P4C2>A2.3', 'A3P4C1>A2M', 'A1V>A1V|PEKA|P4', 'A2.3>A2.3|GIV-EGET|A3DC3', 'A1>A2.3', 'A1>A1S'].map(stegOrd),
    ['Kort 2 till plats 4', 'Handen hem till skon efter kort 2 på plats 4', 'Handen direkt till nästa kort efter kort 1 på plats 4', 'Pekar på plats 4', 'Dealerns kort 3', 'Från vilan till skon', 'Korten samlas in']);
});

test('the coverage is counted bottom-up: whole where every step has film, partly where some lack it, missing where none has', () => {
  const t = tackningAv(docka, [klipp('REDO A1>A2.3', 'lyft-x-till-skon'), klipp('GIV A2.3>A2M>A3P4C2', 'lyft-x-bytet-p4c2-danilo'), klipp('REDO A1>A2.3')], [{ankare: 'A1'}, {ankare: 'A3P4C1'}]);
  const status = (o: Record<string, {finns: number; av: number; status: string | null}>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${v.finns}/${v.av} ${v.status}`]));
  assert.deepEqual(t.hela, {finns: 3, av: 5, status: 'delvis'});
  assert.deepEqual(t.steg.map(s => [s.steg, s.klipp]), [['A1>A2.3', 2], ['A1V>A1V|PEKA|P4', 0], ['A2.3>A2M', 1], ['A2M>A3P4C2', 1], ['A3P4C2>A2.3', 0]]);
  // (kortet ut hör till givens rad, handen hem till TILLBAKA:s, fast filen står på båda raderna i schemat)
  assert.deepEqual(status(t.rorelser), {'GIV-FRAN-BYTET': '1/1 hel', 'HEM-TILL-SKON': '0/1 saknas', PEKA: '0/1 saknas', 'SKON-TILL-BYTET': '1/1 hel', 'TILL-SKON': '1/1 hel'});
  assert.deepEqual(status(t.stadier), {GIV: '2/2 hel', REDO: '1/1 hel', 'SPELARENS TUR': '0/1 saknas', TILLBAKA: '0/1 saknas'});
  assert.deepEqual(status(t.ankare), {A1: '1/1 hel', A1V: '0/1 saknas', 'A2.3': '2/3 delvis', A2M: '2/2 hel', A3PnCm: '1/2 delvis'});
  assert.deepEqual([t.ankare.A1.bilder, t.ankare.A3PnCm.bilder, t.ankare.A2M.bilder], [1, 1, 0]);
  assert.deepEqual(status(t.kortplatser), {'P4.C2': '1/2 delvis'});
  assert.deepEqual(status(t.spelarplatser), {4: '1/3 delvis'});
  assert.deepEqual(t.filer['bytet-p4c2-danilo'], {finns: 1, av: 2, status: 'delvis', film: true});
  assert.deepEqual(t.filer['hem-till-skon-p4c2-danilo'], {finns: 0, av: 1, status: 'saknas', film: false});
  assert.deepEqual(t.filer['ratta-p4c2'], {finns: 0, av: 0, status: null, film: false}, 'what the game never asks for has no colour');
  assert.deepEqual(t.genvagar.map(s => [s.steg, s.klipp]), [['A3P4C3>A1', 0]], 'a shortcut is listed for itself and changes no colour');
  assert.equal(tackningAv(docka, []).hela.status, 'saknas');
  assert.equal(tackningAv(docka, ['REDO A1>A2.3', 'GIV A2.3>A2M>A3P4C2>A2.3', 'SPELARENS TUR P4 A1V>A1V'].map(s => klipp(s))).hela.status, 'hel');
});

test('a clip with his Inte bra is no film: on the clip, or on the film it is cut from; one he chose himself still counts', () => {
  const k = (id: string, extra: object = {}) => ({id, klass: 'kling_4 · 720p', original: 'film-1', bedomning: null, ...klipp('REDO A1>A2.3'), ...extra});
  const rader = [k('a'), k('b', {bedomning: 'inte-bra'}), k('c', {original: 'insats'}), k('d', {original: 'insats', bedomning: 'bra'}), k('e', {original: 'insats', val: 'variant'}), k('f', {val: 'bort'}), k('g', {klass: 'kling_4 · 2160p'})];
  const g = grundklassAv(rader as Parameters<typeof grundklassAv>[0], [{id: 'film-1', bedomning: null}, {id: 'insats', bedomning: 'inte-bra'}]);
  assert.equal(g.grundklass, 'kling_4 · 720p');
  assert.deepEqual([g.iGrund.map(x => (x as {id?: string}).id), g.underkanda.map(x => (x as {id?: string}).id)], [['a', 'd', 'e'], ['b', 'c']]);
  const t = tackningAv(docka, [], [], [klipp('REDO A1>A2.3')]);
  assert.deepEqual(t.steg.find(s => s.steg === 'A1>A2.3'), {steg: 'A1>A2.3', ord: 'Från vilan till skon', rorelser: ['TILL-SKON'], stadier: ['REDO'], ankare: ['A1', 'A2.3'], kortplats: null, spelarplats: null, klipp: 0, underkanda: 1});
  assert.equal(t.rorelser['TILL-SKON'].status, 'saknas', 'what he said Inte bra about is to be filmed again');
});

test('the doll\'s own motions in the repo: a new person lacks every step, and the steps are those the set films', async () => {
  const t = await lasTackning('en-ny-person', 'plats4', rot);
  assert.equal(t.docka, 'grund');
  assert.deepEqual([t.hela.finns, t.hela.status], [0, 'saknas']);
  assert.ok(t.hela.av > 100);
  for (const id of ['VILA-GRUND', 'BYT-VILA', 'TILL-SKON', 'TILL-VILAN', 'SKON-TILL-BYTET', 'GIV-KORT-1', 'GIV-KORT-2', 'GIV-FRAN-BYTET', 'GIV-EGET', 'HEM-TILL-SKON', 'HEM-TILL-BYTET', 'VAND-EGET', 'PEKA', 'MARKER-UT', 'MARKER-IN', 'KORT-IN'])
    assert.equal(t.rorelser[id]?.status, 'saknas', `${id} is a row of the game with steps`);
  assert.deepEqual([t.rorelser.SVEP, t.rorelser['INSATS-VILA'], t.rorelser.RATTA, t.rorelser['HEM-TILL-VILAN']], [undefined, undefined, undefined, undefined], 'rows the game never asks for, or only takes as a shortcut');
  assert.deepEqual([t.steg.length, t.genvagar.length], [spelet.kravs.size, spelet.genvagar.size], 'the grunddocka has a motion for every step the game can ask for');
  assert.ok(t.genvagar.every(s => /^A3P[1-7]C[3-7]>A1$/.test(s.steg)));
  assert.ok(t.steg.every(s => s.rorelser.length && s.stadier.length && s.ankare.length && s.ord), 'every step belongs to a row, a stage and an anchor, and has words');
  const setet = JSON.parse((await promisify(execFile)(process.execPath, ['filmen/tackning.ts', 'en-ny-person', 'plats4', '--fran-noll', '--docka', 'grund', '--json'], {cwd: rot, maxBuffer: 1 << 26})).stdout) as {spelet: {steg: number}};
  assert.equal(t.hela.av, setet.spelet.steg, 'Karta and the set count the same steps');
});
