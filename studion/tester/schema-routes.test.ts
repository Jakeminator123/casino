// Skyddar: kontraktet mellan rörelseschemat (dockan/rorelsekatalog.json) och det Schemat i Karta visar
// (studion/server/schema-routes.ts). Varje rörelse går från ett ankare till ett ankare som finns (ett mönster som A3PnC1 räknas till
// A3PnCm), varje stadiums hemankare finns, varje fil katalogen nämner finns och ingen rörelsefil står utanför den (utom en
// persons dockas, som spelar grunddockans samling under sitt namn), och det vägen säger finns för en docka är filer som
// finns, för en docka vid standardens bord, på en kortplats vid det bordet, och öppnas i Dockan vid det bordet. Ett ankare eller
// en rörelse som katalogen får av någon kommer med i bilden av sig själv. Behöver ingen media: klippen som finns räknas,
// och inga klipp är också ett svar.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {STANDARD} from '../../standarden/standard.ts';
import {PERSONDOCKOR} from '../../dockan/kropp/persondockor.ts';
import {franTill} from '../../dockan/rorelseschema.ts';
import {BREDVID, rorelsensMarke, type Tagning} from '../../dockan/editor/tagning.ts';
import {ankareFor, ar, kodAv, platsAv, rorelseFor, rundansVag, type Katalog} from '../sidor/lib/schemat.ts';
import {KALLOR, schema} from '../server/schema-routes.ts';

const CASINO = path.resolve(import.meta.dirname, '../..');
const katalog = JSON.parse(readFileSync(path.join(CASINO, KALLOR.katalog), 'utf8')) as Katalog;

test('Karta spelar rätt persondockas aktuella klipp även under eget filmnamn', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'karta-inspelning-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const variant = 'lyft-viktor-p4c2-danilo';
  const m = {doll:'viktor', to:['P4.C2'], frames:[]};
  mkdirSync(path.join(dir, KALLOR.data), {recursive:true});
  mkdirSync(path.join(dir, KALLOR.klipp), {recursive:true});
  writeFileSync(path.join(dir, KALLOR.katalog), JSON.stringify(katalog));
  writeFileSync(path.join(dir, KALLOR.data, 'samling-viktor.json'), JSON.stringify({docka:'viktor'}));
  writeFileSync(path.join(dir, KALLOR.data, variant + '.json'), JSON.stringify(m));
  const tagning: Tagning = {
    version:2, namn:'', titel:'Andra kortet till plats 4', docka:'viktor',
    spelas:{rorelser:[variant], sekvens:false, plats:4, kort:2, kalla:'danilo'},
    fart:null, andringar:[], uttryck:{hallet:null, lagda:[]}, liv:null,
    utseende:{nyckel:false, rygg:null}, synligt:{bord:true, stol:false, platser:true},
    kamera:{namn:'spel', vy:null, lins:null, ur:null}, marken:{[variant]:rorelsensMarke(m)},
    sparad:'2026-12-02T10:00:00.000Z',
  };
  for (const [namn, version] of Object.entries({
    'rattat-kort': tagning,
    'aldre-kort': {...tagning, marken:{[variant]:'00000000000000'}, sparad:'2026-12-02T11:00:00.000Z'},
    'snabbare-kort': {...tagning, fart:[2], sparad:'2026-12-02T12:00:00.000Z'},
    'tva-kort': {...tagning, spelas:{...tagning.spelas, sekvens:true, rorelser:[variant,variant]}},
  })) {
    writeFileSync(path.join(dir, KALLOR.klipp, namn + BREDVID), JSON.stringify(version));
    writeFileSync(path.join(dir, KALLOR.klipp, namn + '.mp4'), namn);
  }
  const s = await schema(dir);
  const filmer = s.poster.filter(p => p.inspelning && p.rorelse === 'GIV-KORT-2');
  assert.deepEqual(filmer.map(p => [p.docka, p.plats, p.fil]), [['viktor','P4.C2',KALLOR.klipp + '/rattat-kort.mp4']]);
});

test('every motion goes from an anchor to an anchor, every stage\'s home is one, and every file named exists', () => {
  const ids = new Set(katalog.ankare.map(a => a.id));
  assert.equal(ids.size, katalog.ankare.length, 'an anchor\'s id is used once');
  for (const r of katalog.rorelser) {
    const ft = franTill((r as {skrivs?: unknown}).skrivs);
    assert.ok(ft && ankareFor(ft.fran, katalog.ankare), `${r.id}: it begins in an anchor (${ft?.fran})`);
    assert.ok(ft && ankareFor(ft.till, katalog.ankare), `${r.id}: it ends in an anchor (${ft?.till})`);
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
  assert.deepEqual(s.dockor.map(d => d.id), [...STANDARD.dockor, ...Object.keys(PERSONDOCKOR).filter(id => existsSync(path.join(CASINO, KALLOR.data, `samling-${id}.json`)))], 'the studio shows each built collection at the standard table');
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
  // Cards 3 to 7 have only the second half of the deal: the route names them for the collection's doll, each at a card place of
  // her table that is not a first or second card, with a sequence of her own files that Dockan plays (the source's way to the
  // handover, then the half).
  const rader = Object.entries(dockor.get(samling.docka)?.rader ?? {});
  assert.ok(rader.length > 0, 'the collection\'s doll has halves for the later cards');
  for (const [plats, rad] of rader) {
    const p = dockor.get(samling.docka)!.platser.find(x => x.id === plats);
    assert.ok(p && p.kort >= 3 && p.plats !== 'D', `${plats}: a player's third card or later`);
    const q = new URLSearchParams(rad.oppna.split('?')[1]), delar = (q.get('sekvens') ?? '').split(',');
    assert.equal(q.get('docka'), samling.docka, `${plats}: opens the same doll`);
    assert.equal(delar.length, 2, `${plats}: the way to the handover, then the half`);
    for (const del of delar) assert.ok(existsSync(path.join(CASINO, KALLOR.data, `lyft-${samling.docka}-${del}.json`)), `${plats}: lyft-${samling.docka}-${del} exists`);
    assert.ok(!s.poster.some(x => x.docka === samling.docka && x.plats === plats && ['GIV-KORT-1', 'GIV-KORT-2'].includes(x.rorelse)), `${plats}: no whole deal there, or the cell would hide it`);
  }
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
    egen.rorelser.push({id: 'NY', stadium: egen.stadier[0].id, namn: 'En ny rörelse', skrivs: `${egen.stadier[0].id} A9>A7`, hander: 'båda', status: 'förslag', segment: null});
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

