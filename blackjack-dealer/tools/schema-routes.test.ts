// Skyddar: kontraktet mellan rörelseschemat (../dockan/rorelsekatalog.json) och det Schemat i Karta visar
// (tools/schema-routes.ts). Varje rörelse går från ett ankare till ett ankare som finns (ett mönster som A3PnC1 räknas till
// A3PnCm), varje stadiums hemankare finns, varje fil katalogen nämner finns och ingen rörelsefil står utanför den (utom en
// persons dockas, som spelar grunddockans samling under sitt namn), och det vägen säger finns för en docka är filer som
// finns, för en docka vid standardens bord, på en kortplats vid det bordet, och öppnas i Dockan vid det bordet. Ett ankare eller
// en rörelse som katalogen får av någon kommer med i bilden av sig själv. En beställning är ingen film: bara en hämtad tagning
// ger en film på platsen; ett utkast eller en avbruten beställning utan tagning är en beställd film, som inte gör platsen till
// en med film. Behöver ingen media: klippen som finns räknas, och inga klipp är också ett svar.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {STANDARD} from '../../standarden/standard.ts';
import {PERSONDOCKOR} from '../../dockan/kropp/persondockor.ts';
import {ankareFor, ar, finnsFor, finnsSlag, kodAv, platsAv, rorelseFor, rundansVag, type Katalog} from '../studio/lib/schemat.ts';
import {KALLOR, schema} from './schema-routes.ts';

const CASINO = path.resolve(import.meta.dirname, '../..');
const katalog = JSON.parse(readFileSync(path.join(CASINO, KALLOR.katalog), 'utf8')) as Katalog;

test('every motion goes from an anchor to an anchor, every stage\'s home is one, and every file named exists', () => {
  const ids = new Set(katalog.ankare.map(a => a.id));
  assert.equal(ids.size, katalog.ankare.length, 'an anchor\'s id is used once');
  for (const r of katalog.rorelser) {
    assert.ok(ankareFor(r.fran, katalog.ankare), `${r.id}: fran ${r.fran} is an anchor`);
    assert.ok(ankareFor(r.till, katalog.ankare), `${r.id}: till ${r.till} is an anchor`);
    assert.ok(katalog.stadier.some(s => s.id === r.stadium), `${r.id}: its stage ${r.stadium} is a stage`);
  }
  for (const s of katalog.stadier) assert.ok(ankareFor(s.hem, katalog.ankare), `${s.id}: home ${s.hem} is an anchor`);
  for (const x of [...katalog.rorelser, ...katalog.ankare]) for (const namn of x.lyfta ?? []) assert.ok(existsSync(path.join(CASINO, KALLOR.data, `${namn}.json`)), `${x.id}: ${namn} exists`);
  assert.ok(katalog.samling && existsSync(path.join(CASINO, KALLOR.data, `${katalog.samling}.json`)), `the collection ${katalog.samling} exists`);
  assert.ok(rundansVag(katalog.begrepp.schemat).length > 2, 'the catalogue writes a round as a path');
});

test('an id is read as the anchor it is one of, and a step as the motion it is', () => {
  const a = [{id: 'A1'}, {id: 'A1S'}, {id: 'A2.3'}, {id: 'A3PnCm'}, {id: 'A3DCm'}];
  assert.equal(ankareFor('A3PnC1', a), 'A3PnCm');
  assert.equal(ankareFor('A3P4C2', a), 'A3PnCm');
  assert.equal(ankareFor('A3DC1', a), 'A3DCm');
  assert.equal(ankareFor('A1', a), 'A1');
  assert.equal(ankareFor('A1S', a), 'A1S');
  assert.equal(ankareFor('A2.4', a), null);
  assert.equal(ankareFor('A23', a), null, 'the dot is a dot');
  assert.ok(ar('A3P4C1', 'A3PnC1') && !ar('A3PnCm', 'A3PnC1') && !ar('A3P4C2', 'A3PnC1'));
  assert.equal(platsAv('A3P4C1'), 'P4.C1'); assert.equal(platsAv('A3DC2'), 'D.C2'); assert.equal(kodAv('P4.C1'), 'A3P4C1');
  // The least general motion wins: the first card to seat 4 is GIV-KORT-1, the second GIV-KORT-2.
  const r = [{id: 'X2', fran: 'A2.3', till: 'A3PnCm', segment: 'GIV'}, {id: 'X1', fran: 'A2.3', till: 'A3PnC1', segment: 'GIV'}];
  assert.equal(rorelseFor('A2.3', 'A3P4C1', r)?.id, 'X1');
  assert.equal(rorelseFor('A2.3', 'A3P4C2', r)?.id, 'X2');
  assert.equal(rorelseFor('A1', 'A3P4C1', r), null);
  assert.deepEqual(rundansVag('En runda: A1 - A2.3 - A3P4C1 - A2.3 - A1.'), ['A1', 'A2.3', 'A3P4C1', 'A2.3', 'A1']);
});

test('what the route says a doll has is files that exist, at a card place of the table', async () => {
  const s = await schema();
  assert.deepEqual(s.fel, [], 'the catalogue and the files hold together');
  assert.deepEqual(s.dockor.map(d => d.id), [...STANDARD.dockor], 'the dolls are the standard table\'s');
  const dockor = new Map(s.dockor.map(d => [d.id, d]));
  const rorelser = new Set(s.rorelser.map(r => r.id));
  assert.ok(s.poster.length > 0, 'something exists');
  for (const p of s.poster) {
    const d = dockor.get(p.docka), vem = `${p.docka} ${p.rorelse} ${p.slag} ${p.plats ?? ''}`;
    assert.ok(d, `${vem}: a doll to choose`);
    assert.ok(rorelser.has(p.rorelse), `${vem}: a motion of the catalogue`);
    assert.ok(p.fil && existsSync(path.join(CASINO, p.fil)), `${vem}: ${p.fil} exists`);
    if (p.plats) assert.ok(d!.platser.some(x => x.id === p.plats), `${vem}: ${p.plats} is a card place at ${d!.bord}`);
    if (p.oppna?.startsWith('/dockan/')) {
      const q = new URLSearchParams(p.oppna.split('?')[1]);
      assert.equal(q.get('docka'), p.docka, `${vem}: opens the same doll`);
      assert.equal(q.get('uppsattning'), null, `${vem}: no set-up in the address`);
      if (q.get('giv')) assert.ok(existsSync(path.join(CASINO, KALLOR.data, `${q.get('giv')}.json`)), `${vem}: giv=${q.get('giv')} is a motion`);
    }
  }
  for (const a of s.ankaren) assert.ok(existsSync(path.join(CASINO, a.fil)) && dockor.has(a.docka), `${a.docka} ${a.ankare}: the pose exists`);
  // No file in dockan/rorelser stands outside the catalogue: every motion is grunddockan's, and the real dealers are its sources,
  // not dolls. Only a person's doll (dockan/kropp/persondockor.ts), which plays grunddockan's collection under her own name, may.
  const personens = (fil: string) => Object.keys(PERSONDOCKOR).some(p => new RegExp(`(?:^|-)${p}(?:-|\\.json$)`).test(path.basename(fil)));
  assert.deepEqual(s.avvikelser.filter(a => a.slag === 'fil-utanfor' && !personens(a.fil ?? '')).map(a => a.fil), [], 'no file outside the catalogue');
  // A card place with a variant per source opens the collection's default without a motion in the address, the other with it.
  const samling = JSON.parse(readFileSync(path.join(CASINO, KALLOR.data, `${katalog.samling}.json`), 'utf8')) as {docka: string; forval: Record<string, string>};
  const vid4 = s.poster.filter(p => p.docka === samling.docka && p.slag === 'lyft' && p.plats === 'P4.C1' && p.rorelse === 'GIV-KORT-1');
  assert.ok(vid4.length > 1, 'a variant per source at seat 4');
  for (const p of vid4) assert.equal(new URLSearchParams(p.oppna!.split('?')[1]).get('giv'), path.basename(p.fil!, '.json') === samling.forval.p4 ? null : path.basename(p.fil!, '.json'), p.fil!);
  // The round: every step is a motion, and where a doll has every step lifted, Dockan plays it as one sequence of her lifts.
  for (const r of s.runda?.rorelser ?? []) assert.ok(r && rorelser.has(r), 'every step of the round is a motion');
  for (const [docka, adress] of Object.entries(s.runda?.sekvens ?? {})) if (adress) {
    const q = new URLSearchParams(adress.split('?')[1]), delar = q.get('sekvens')!.split(',');
    for (const del of delar) assert.ok(existsSync(path.join(CASINO, KALLOR.data, `lyft-${docka}-${del}.json`)), `${docka}: lyft-${docka}-${del} exists`);
    if (docka === samling.docka) assert.ok(delar.includes(samling.forval.p4.slice(`lyft-${docka}-`.length)), `${docka}: the round deals the default variant to seat 4`);
  }
});

test('an anchor or a motion the catalogue is given shows by itself, an unknown anchor marked', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'schema-'));
  try {
    const egen: Katalog = JSON.parse(JSON.stringify(katalog));
    for (const x of [...egen.rorelser, ...egen.ankare]) delete x.lyfta;
    delete egen.samling;
    egen.ankare.push({id: 'A9', namn: 'Ett nytt ankare', status: 'förslag'});
    egen.rorelser.push({id: 'NY', stadium: egen.stadier[0].id, namn: 'En ny rörelse', fran: 'A9', till: 'A7', hander: 'båda', status: 'förslag', segment: null});
    mkdirSync(path.join(dir, path.dirname(KALLOR.katalog)), {recursive: true});
    writeFileSync(path.join(dir, KALLOR.katalog), JSON.stringify(egen));
    const s = await schema(dir);
    assert.ok(s.ankare.some(a => a.id === 'A9' && !a.okand), 'the new anchor');
    assert.ok(s.ankare.some(a => a.id === 'A7' && a.okand), 'the anchor no list has, marked');
    assert.ok(s.rorelser.some(r => r.id === 'NY' && r.franAnkare === 'A9' && r.tillAnkare === 'A7'), 'the new motion between them');
    assert.ok(s.fel.some(f => f.includes('A7')), 'and said');
    assert.deepEqual(s.poster, [], 'no files, nothing exists');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('an order is not a film: only a fetched take makes a film at the seat; a draft or a set-aside order without takes is an ordered film', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'schema-'));
  try {
    const egen: Katalog = JSON.parse(JSON.stringify(katalog));
    for (const x of [...egen.rorelser, ...egen.ankare]) delete x.lyfta;
    delete egen.samling;
    const put = (rel: string, body: string) => { mkdirSync(path.join(dir, path.dirname(rel)), {recursive: true}); writeFileSync(path.join(dir, rel), body); };
    put(KALLOR.katalog, JSON.stringify(egen));
    const docka = STANDARD.dockor[0], order = (id: string, status: string, plats: string) => put(`${KALLOR.orders}/${id}.json`, JSON.stringify({id, status, step: {edge: `READY-C>${plats}`}, reference: {doll: docka}}));
    order('utkast-p4', 'UTKAST', 'P4.C1');
    order('avbruten-p5', 'AVBRUTEN', 'P5.C1');
    // a fetched take: the receipt names its file, and the file is there
    order('hamtad-p6', 'GODKÄND', 'P6.C1');
    put(`${KALLOR.kvitton}/hamtad-p6/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'HÄMTAD', file: 'assets/orders/hamtad-p6/take-1/source.mp4'}]}));
    put(`${KALLOR.kvitton}/hamtad-p6/take-1/source.mp4`, 'film');
    // an approved order whose receipt names a take that is not on the machine, and one placed but not fetched
    order('borta-p7', 'GODKÄND', 'P7.C1');
    put(`${KALLOR.kvitton}/borta-p7/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'HÄMTAD', file: 'assets/orders/borta-p7/take-1/source.mp4'}]}));
    order('lagd-p3', 'GODKÄND', 'P3.C1');
    put(`${KALLOR.kvitton}/lagd-p3/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'LAGD', file: null}]}));
    // the receipt names the after-worked film, which is not there, while the take's own folder has the original: fetched
    order('efter-p2', 'GODKÄND', 'P2.C1');
    put(`${KALLOR.kvitton}/efter-p2/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'EFTERARBETAD', file: 'assets/orders/efter-p2/take-1/after.mp4'}]}));
    put(`${KALLOR.kvitton}/efter-p2/take-1/source.mp4`, 'film');
    // no receipt at all, but the take's folder has both films: the after-worked one is the film, as tools/order-bring.ts takes it
    put(`${KALLOR.orders}/mapp-p1.json`, JSON.stringify({id: 'mapp-p1', status: 'GODKÄND', takes: 1, step: {edge: 'READY-C>P1.C1'}, reference: {doll: docka}}));
    put(`${KALLOR.kvitton}/mapp-p1/take-1/source.mp4`, 'film'); put(`${KALLOR.kvitton}/mapp-p1/take-1/after.mp4`, 'efterarbetad');
    // a receipt whose file climbs out of blackjack-dealer/ is never followed, even when a file lies there
    order('ut-p2c2', 'GODKÄND', 'P2.C2');
    put(`${KALLOR.kvitton}/ut-p2c2/receipt.json`, JSON.stringify({takes: [{take: 1, status: 'HÄMTAD', file: '../utanfor/source.mp4'}]}));
    put('utanfor/source.mp4', 'film');
    const s = await schema(dir), vid = (plats: string) => s.poster.filter(p => p.docka === docka && p.plats === plats);
    for (const [plats, slag] of [['P4.C1', 'bestalld'], ['P5.C1', 'bestalld'], ['P6.C1', 'film'], ['P7.C1', 'bestalld'], ['P3.C1', 'bestalld'], ['P2.C1', 'film'], ['P1.C1', 'film'], ['P2.C2', 'bestalld']] as const)
      assert.deepEqual(vid(plats).map(p => p.slag), [slag], plats);
    assert.match(vid('P4.C1')[0].text, /utkast, ingen tagning hämtad/); assert.match(vid('P5.C1')[0].text, /avbruten, ingen tagning hämtad/);
    assert.match(vid('P3.C1')[0].text, /ingen tagning hämtad/, 'placed but not fetched');
    assert.match(vid('P7.C1')[0].text, /1 tagning hämtad men filmen finns inte på datorn/, 'the receipt says fetched: the text says so');
    assert.match(vid('P2.C2')[0].text, /1 tagning hämtad men filmen finns inte på datorn/);
    assert.equal(vid('P6.C1')[0].fil, `${KALLOR.kvitton}/hamtad-p6/take-1/source.mp4`, 'the film is the fetched take');
    assert.equal(vid('P2.C1')[0].fil, `${KALLOR.kvitton}/efter-p2/take-1/source.mp4`, 'the take\'s own original, where the receipt\'s file is missing');
    assert.equal(vid('P1.C1')[0].fil, `${KALLOR.kvitton}/mapp-p1/take-1/after.mp4`, 'the after-worked film before the original');
    // the seat is marked as having a film only where a take is fetched (the rule PlatsGrid and the graph draw with)
    const harFilm = (plats: string) => vid(plats).some(p => finnsSlag(p.slag));
    assert.deepEqual(['P1.C1', 'P2.C1', 'P2.C2', 'P3.C1', 'P4.C1', 'P5.C1', 'P6.C1', 'P7.C1'].filter(harFilm), ['P1.C1', 'P2.C1', 'P6.C1']);
    assert.deepEqual(finnsFor(s, docka, 'GIV-KORT-1').slag, ['film', 'bestalld']);
    assert.ok(!s.avvikelser.some(a => a.slag === 'finns-utan-filer' && a.rorelse === 'GIV-KORT-1'), 'a fetched film is something that exists');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
