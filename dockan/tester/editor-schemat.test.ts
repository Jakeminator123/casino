// Skyddar: kontraktet mellan mapparna om vad en docka har – sidan Dockan (dockan/editor/schemat.ts) och studions Karta
// (studion/server/schema-routes.ts) säger samma sak om vilka av rörelseschemats rörelser som finns: båda läser schemat
// (dockan/rorelsekatalog.json) och rörelsernas filer (dockan/rorelser/), och ingen har en egen lista. Varje rörelse i schemat
// står i Dockan, som en som finns eller en som saknas; en persons docka har samma rörelser under sitt eget namn; och ett klick
// spelar den av rörelsens filer som passar platsen, kortet och källan han har valt, aldrig en fil dockan inte har.
//   node --test dockan/tester/editor-schemat.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {nastaSlinga, schemaadress, schemaval, schematFor, schematsDocka, type Katalog} from '../editor/schemat.ts';
import type {Samling} from '../editor/dockval.ts';
import {schema} from '../../studion/server/schema-routes.ts';

const CASINO = new URL('../../', import.meta.url);
const las = <X>(rel: string) => JSON.parse(readFileSync(new URL(rel, CASINO), 'utf8')) as X;
const KATALOG = las<Katalog>('dockan/rorelsekatalog.json');
const FINNS = new Set(readdirSync(new URL('dockan/rorelser/', CASINO)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
/** The card place a motion lays its card on, as its file says it (`to`, P<plats>.C<kort>): read from the file, not its name. */
const kortplatsAv = (namn: string) => /^P(\d)\.C(\d)$/.exec([las<{to?: string | string[]}>(`dockan/rorelser/${namn}.json`).to ?? []].flat()[0] ?? '');
const kortAv = (namn: string) => { const m = kortplatsAv(namn); return m ? Number(m[2]) : null; }, platsAv = (namn: string) => { const m = kortplatsAv(namn); return m ? Number(m[1]) : null; };

test('Dockan and the studio\'s Karta say the same about which of the schema\'s motions grunddockan has', async () => {
  const studions = await schema(), dockans = schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser);
  assert.equal(schematsDocka(KATALOG), 'grund');
  // every motion of the schema stands in Dockan, once, under its stage
  assert.deepEqual(dockans.map(r => r.id).sort(), KATALOG.rorelser.map(r => r.id).sort());
  assert.deepEqual(schematFor(KATALOG, FINNS, 'grund').map(s => s.id), KATALOG.stadier.map(s => s.id));
  for (const r of dockans) {
    const kartans = studions.poster.filter(p => p.docka === 'grund' && p.slag === 'lyft' && p.rorelse === r.id).map(p => path.basename(p.fil ?? '', '.json')).sort();
    assert.deepEqual([...r.filer].sort(), kartans, `${r.id}: the same files in Dockan as in Karta`);
  }
  assert.ok(dockans.filter(r => r.filer.length).length >= 8, 'grunddockans etablerade rörelser går att öppna');
  // nothing the schema says exists is missing in the files, so no button leads nowhere
  assert.deepEqual(studions.fel, []);
});

test('a person\'s doll has the same motions under her own name, and a doll without motions lacks them all', () => {
  const personer = [...FINNS].flatMap(f => /^samling-([a-z0-9]+)$/.exec(f)?.[1] ?? []).filter(d => d !== 'grund');
  const grund = schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser);
  for (const docka of personer) {
    const hennes = schematFor(KATALOG, FINNS, docka).flatMap(s => s.rorelser);
    for (const r of hennes) for (const f of r.filer) assert.ok(FINNS.has(f) && f.startsWith(`lyft-${docka}-`), `${docka} ${r.id}: ${f}`);
    assert.deepEqual(hennes.map(r => r.filer.map(f => f.replace(`lyft-${docka}-`, 'lyft-grund-'))), grund.map(r => r.filer), `${docka} inherits every motion`);
  }
  const ingen = schematFor(KATALOG, FINNS, 'nisse').flatMap(s => s.rorelser);
  assert.equal(ingen.length, KATALOG.rorelser.length); assert.ok(ingen.every(r => !r.filer.length), 'every motion is missing, none is hidden');
  // a doll with one give only: that motion exists, the rest are missing
  const en = schematFor(KATALOG, new Set(['lyft-prov-p4-danilo']), 'prov').flatMap(s => s.rorelser).filter(r => r.filer.length).map(r => r.id);
  assert.deepEqual(en.sort(), ['GIV-KORT-1', 'HEM-TILL-SKON']);
});

test('a click plays the one of the motion\'s files that fits the seat, the card and the source he has chosen', () => {
  const samling = las<Samling>('dockan/rorelser/samling-grund.json'), rad = (id: string) => schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser).find(r => r.id === id)!;
  const val = (id: string, plats: number, kort: number, kalla: string | null = null) => schemaval(rad(id).filer, 'grund', {plats, kort, kalla}, samling);
  assert.equal(val('GIV-KORT-1', 4, 1), 'lyft-grund-p4-danilo', 'the standard give');
  assert.equal(val('GIV-KORT-1', 4, 1, 'frasse'), 'lyft-grund-p4-frasse');
  assert.equal(val('GIV-KORT-1', 7, 1), samling.forval.p7, 'the collection\'s default where it is not the standard give\'s source');
  assert.equal(val('GIV-KORT-2', 2, 5), 'lyft-grund-p2c2-danilo', 'the motion is the second card, whatever card he stands on');
  assert.equal(val('GIV-FRAN-BYTET', 4, 3), 'lyft-grund-bytet-p4c3-danilo');
  assert.equal(val('GIV-FRAN-BYTET', 4, 4), 'lyft-grund-bytet-p4c4-frasse', 'a later card from the one source that has it');
  assert.equal(val('SKON-TILL-BYTET', 4, 1, 'frasse'), 'lyft-grund-till-bytet-frasse');
  assert.equal(val('VILA-GRUND', 4, 1), samling.forval['vantan-1']);
  assert.equal(val('TILL-SKON', 1, 1), 'lyft-grund-till-skon'); assert.equal(val('TILL-VILAN', 1, 1), 'lyft-grund-hem');
  for (let plats = 1; plats <= 7; plats++) {
    assert.equal(val('PEKA', plats, 1), 'lyft-grund-peka-p' + plats);
    assert.equal(val('MARKER-UT', plats, 1), 'lyft-grund-marker-ut-p' + plats);
    for (let kort = 1; kort <= 7; kort++) assert.equal(val('RATTA', plats, kort), 'lyft-grund-ratta-p' + plats + 'c' + kort);
  }
  assert.equal(schemaval([], 'grund', {plats: 4, kort: 1, kalla: null}, samling), null, 'a motion that is missing plays nothing');
  for (const r of schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser)) for (const plats of [1, 4, 7]) for (const kort of [1, 2, 5]) {
    const fil = schemaval(r.filer, 'grund', {plats, kort, kalla: null}, samling);
    // (a motion whose files are for several cards is about the card he stands on: missing when none of them is for it)
    const kortet = new Set(r.filer.map(kortAv).filter(k => k !== null)), saknas = !r.filer.length || kortet.size > 1 && !kortet.has(kort);
    assert.equal(fil === null, saknas, `${r.id}, plats ${plats}, kort ${kort}`); if (fil) assert.ok(r.filer.includes(fil) && FINNS.has(fil), `${r.id}: ${fil}`);
  }
  // the address plays it at once; the hand home after the card has landed begins in the give's last part
  assert.deepEqual(schemaadress(rad('GIV-FRAN-BYTET'), 'lyft-grund-bytet-p4c3-danilo', 'grund'), {plats: '4', giv: 'lyft-grund-bytet-p4c3-danilo', spela: '1'});
  assert.deepEqual(schemaadress(rad('HEM-TILL-SKON'), 'lyft-grund-p6-danilo', 'grund'), {plats: '6', giv: 'lyft-grund-p6-danilo', del: 'sist', spela: '1'});
  assert.deepEqual(schemaadress(rad('TILL-SKON'), 'lyft-grund-till-skon', 'grund'), {giv: 'lyft-grund-till-skon', spela: '1'});
  // the hand directly home to rest after a card (HEM-TILL-VILAN): the seat and the card he has chosen, and the address has the seat
  assert.equal(val('HEM-TILL-VILAN', 4, 1), 'lyft-grund-hem-till-vilan-p4-danilo'); assert.equal(val('HEM-TILL-VILAN', 4, 2, 'frasse'), 'lyft-grund-hem-till-vilan-p4c2-frasse');
  assert.equal(val('HEM-TILL-VILAN', 4, 3), null, 'after card 3 it is missing, not another card\'s');
  assert.deepEqual(schemaadress(rad('HEM-TILL-VILAN'), 'lyft-grund-hem-till-vilan-p4-danilo', 'grund'), {plats: '4', giv: 'lyft-grund-hem-till-vilan-p4-danilo', del: 'sist', spela: '1'});
});

test('the hand home after a card is that card\'s own: for cards 3 to 7 the last part of the card\'s second half, the one the collection plays, never the first card\'s way home', () => {
  const samling = las<Samling>('dockan/rorelser/samling-grund.json'), rad = (id: string) => schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser).find(r => r.id === id)!;
  const skon = rad('HEM-TILL-SKON'), bytet = rad('HEM-TILL-BYTET');
  for (let plats = 1; plats <= 7; plats++) for (let kort = 1; kort <= 7; kort++) {
    const id = `P${plats}.C${kort}`, vid = `${skon.id}, ${id}`, fil = schemaval(skon.filer, 'grund', {plats, kort, kalla: null}, samling);
    assert.ok(fil, `${vid}: the way home after the card exists`); assert.equal(kortAv(fil), kort, `${vid}: ${fil} is that card's`); assert.equal(platsAv(fil), plats, `${vid}: ${fil}`);
    // (kort 3–7: the second half the collection plays for the card, whose last part is the hand home; kort 1–2: the default give)
    const spelas = kort > 2 ? `lyft-grund-${(samling.rader?.[id]?.spelas ?? '').split(',').at(-1)}` : samling.forval[`p${plats}${kort === 2 ? 'c2' : ''}`];
    assert.equal(fil, spelas, `${vid}: the same file the collection plays for the card`);
    assert.deepEqual(schemaadress(skon, fil, 'grund'), {plats: String(plats), giv: fil, del: 'sist', spela: '1'}, `${vid}: it begins in the file's last part, where the card has landed`);
    for (const kalla of ['danilo', 'frasse']) { const egen = schemaval(skon.filer, 'grund', {plats, kort, kalla}, samling)!; assert.equal(kortAv(egen), kort, `${vid}, ${kalla}`); }
    // (the hand directly to the next handover exists only after cards 1 and 2: after card 3 it is missing, not card 1's)
    const direkt = schemaval(bytet.filer, 'grund', {plats, kort, kalla: null}, samling);
    if (kort <= 2) assert.equal(kortAv(direkt!), kort, `${bytet.id}, ${id}`); else assert.equal(direkt, null, `${bytet.id}, ${id}: missing, not another card's`);
  }
});

test('the loops through the rest, the small and the larger, are played from the list in the collection\'s written order: a click plays the first, the next click the one after it, and as many clicks as there are loops reach them all', () => {
  const samling = las<Samling>('dockan/rorelser/samling-grund.json'), rad = schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser).find(r => r.id === 'VILA-VARIANT')!, n = samling.vila?.ordning?.length ?? 0;
  assert.ok(rad.filer.filter(f => /vila-[a-z]+-[1-3]$/.test(f)).length === 6 && n > 6, 'the six small loops and the larger exist for grunddockan'); assert.ok(samling.vila?.ordning?.length, 'the collection says the order');
  // the page does not remember where in the lap it is, only which loop is playing: the lap has each loop once, so the clicks follow it all the way round
  const ordning = samling.vila!.ordning!.map(x => `lyft-grund-${x}`), spelade: string[] = []; let nu: string[] = [];
  assert.equal(new Set(ordning).size, ordning.length, 'each loop once in the lap'); assert.ok(ordning.every(fil => rad.filer.includes(fil)), 'every ordered loop is playable');
  const fonster = {id: 'VILA-VARIANT', fil: 'lyft-grund-uppmatt-vila', fran: 'A1S', till: 'A1S'};
  assert.equal(nastaSlinga([...rad.filer, fonster.fil], [], 'grund', {...samling, moment: [...samling.moment ?? [], fonster]}), ordning[0], 'källfönstren ändrar inte klickvarvet');
  for (let i = 0; i <= n; i++) { const fil = nastaSlinga(rad.filer, nu, 'grund', samling)!; assert.ok(rad.filer.includes(fil) && FINNS.has(fil), fil); assert.notEqual(fil, nu[0], 'never the same twice in a row'); spelade.push(fil); nu = [fil]; }
  assert.deepEqual(spelade.slice(0, n), ordning, 'the order is the collection\'s'); assert.equal(new Set(spelade.slice(0, n)).size, n, 'the clicks play every loop'); assert.equal(spelade[n], spelade[0], 'and the lap begins again');
  const stor = spelade.slice(0, n).map(f => !/vila-[a-z]+-[1-3]$/.test(f));
  assert.ok(!stor[0] && stor.every((s, i) => !s || !stor[(i + 1) % n]), 'a small one first, and never two larger ones in a row, round the lap');
  // a motion that is not the loops is chosen as before; a doll without the order too
  const vantor = schematFor(KATALOG, FINNS, 'grund').flatMap(s => s.rorelser).find(r => r.id === 'VILA-GRUND')!;
  assert.equal(nastaSlinga(vantor.filer, [], 'grund', samling), null); assert.equal(nastaSlinga(rad.filer, [], 'grund', {forval: {}}), null);
});
