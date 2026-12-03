// Skyddar: kontraktet mellan mapparna – filmregistret (lagret/filmregister.ts) som spelets uppspelning läser: formen håller
// (giltiga rader går igenom, varje slags fel fångas i ord och inget kastar), varje register under filmen/bibliotek/ håller mot
// dagens rörelseschema och varje "skrivs" finns där, "aktuell" räknas om när en rörelse har ändrats, skrivaren skriver hel
// text under lagrets lås och vägrar ett register som inte håller, kartan räknar det registret nämner som använt, så att
// ett prov registret pekar in i kräver hans andra klick för att raderas, och det automatiska förvalet: reglerna i tur och
// ordning, att hans eget val alltid vinner (också Bort), det osäkra, och att inget av det skrivs i registret.
// Behöver ingen media: filerna registret pekar på finns inte i sandlådan, och prövningen läser dem aldrig.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {rorelsensMarke} from '../../dockan/editor/tagning.ts';
import {allaFilmregister, arAktuell, bedomningAv, katalogAv, klassAv, lasFilmregister, lasKatalog, provaRegister, registretsFil, sekvensAv, sekvenser, skrivFilmregister, skrivsFel, somText, sparaAnkarbild, valjKlipp,
  type Bedomning, type Klipp, type OriginalNu, type Register} from '../filmregister.ts';
import {CASINO, anvandningAv, pekarTexter} from '../karta.ts';
import {fraga} from '../radera.ts';
import {StoreError} from '../write-lock.ts';

/** Ett litet rörelseschema med samma slags former som dockan/rorelsekatalog.json. */
const SCHEMA = {
  stadier: ['VILA', 'INSATSER', 'REDO', 'GIV', 'TILLBAKA', 'DEALERNS TUR', 'SPELARENS TUR', 'AVSLUT'].map(id => ({id})),
  ankare: ['A1', 'A1S', 'A1V', 'A2.3', 'A2M', 'A3PnCm', 'A3DCm', 'A4D', 'A4Pn'].map(id => ({id})),
  rorelser: [
    {id: 'TILL-SKON', skrivs: 'REDO A1>A2.3', lyfta: ['lyft-grund-till-skon']},
    {id: 'GIV-KORT-1', skrivs: 'GIV A2.3>A2M>A3PnC1', lyfta: ['lyft-grund-p4-danilo']},
    {id: 'GIV-FRAN-BYTET', skrivs: 'GIV A2M>A3PnCm', lyfta: ['lyft-grund-bytet-p4c3-danilo']},
    {id: 'HEM-TILL-SKON', skrivs: 'TILLBAKA A3PnCm>A2.3, TILLBAKA A3DCm>A2.3', lyfta: ['lyft-grund-p4-danilo', 'lyft-grund-bytet-p4c3-danilo']},
    {id: 'HEM-TILL-BYTET', skrivs: 'TILLBAKA A3PnCm>A2M', lyfta: ['lyft-grund-hem-till-bytet-p4-danilo']},
    {id: 'GIV-EGET', skrivs: 'GIV A2.3>A3DCm, GIV A2.3>A2.3', lyfta: ['lyft-grund-fler-danilo-dealern-kort-1']},
    {id: 'PEKA', skrivs: 'SPELARENS TUR Pn A1V>A1V', lyfta: ['lyft-grund-peka-p4']},
    {id: 'MARKER-UT', skrivs: 'AVSLUT Pn ut A1>A1', lyfta: ['lyft-grund-marker-lyft-ut-p4']},
    {id: 'KORT-IN', skrivs: 'AVSLUT A1>A1S', lyfta: ['lyft-grund-kort-in']},
  ],
};
const KATALOG = katalogAv(SCHEMA);
const SHA = (c: string) => c.repeat(64);
const bord = (paFilten: string[] = [], iHanden = 0, iSlasken = 0) => ({paFilten, iHanden, iSlasken});
const klipp = (id: string, skrivs: string, rorelse: string, rutor: [number, number], extra: object = {}) =>
  ({slag: 'klipp', id: `film-1/${id}`, skrivs, ...extra, korten: 'i bilden', fore: bord(), efter: bord(), original: 'film-1', rutor, fps: 24,
    dockrutor: [Math.round(rutor[0] * 1.25), Math.round(rutor[1] * 1.25)], dockfps: 30, rorelse, marke: '0123456789abcd'});
/** Ett register med varje slags rad: original, ankarbilder, och klipp med plats, källa, riktning, kedja, bitar och bunden skarv. */
const giltigt = (): Register => JSON.parse(JSON.stringify({rader: [
  {slag: 'original', id: 'film-1', fil: 'domen/prov/ett-prov/01-film.mp4', sha256: SHA('a'), order: 'viktor-film-1', krediter: 339,
    dockinspelning: 'domen/prov/ett-prov/original/referens.mp4', tagning: 'domen/prov/ett-prov/original/viktor.tagning.json', fps: 24, omdome: [299]},
  {slag: 'ankarbild', id: 'a1v', ankare: 'A1V', fil: 'domen/prov/ett-prov/original/a1v.png', sha256: SHA('b'), order: 'viktor-a1v', krediter: 9, bord: bord()},
  {slag: 'ankarbild', id: 'a3p4c1', ankare: 'A3P4C1', fil: 'domen/prov/ett-prov/original/a3.png', sha256: SHA('c'), order: 'viktor-a3', krediter: 8, bord: bord(['P4.C1'])},
  klipp('till-skon', 'REDO A1>A2.3', 'lyft-viktor-till-skon', [0, 25]),
  klipp('giv', 'GIV A2.3>A2M>A3P4C1', 'lyft-viktor-p4-danilo', [25, 60], {plats: 4, kalla: 'danilo'}),
  {...klipp('hem-till-bytet', 'TILLBAKA A3P4C1>A2M', 'lyft-viktor-hem-till-bytet-p4-danilo', [60, 80], {plats: 4, kalla: 'danilo'}), fore: bord(['P4.C1']), efter: bord(['P4.C1'], 1),
    bundenTill: {efter: 'film-1/bytet'}},
  {...klipp('bytet', 'GIV A2M>A3P4C3>A2.3', 'lyft-viktor-bytet-p4c3-danilo', [80, 110], {plats: 4, kalla: 'danilo'}), fore: bord(['P4.C1'], 1),
    efter: {...bord(['P4.C1', 'P4.C3', 'D.C2']), kortMedRyggUpp: ['D.C2'], bordslageOkant: true}, bundenTill: {fore: 'film-1/hem-till-bytet'}},
  klipp('peka', 'SPELARENS TUR P4 A1V>A1V', 'lyft-viktor-peka-p4', [110, 140], {plats: 4}),
  {...klipp('marker', 'AVSLUT P4 ut A1>A1', 'lyft-viktor-marker-lyft-ut-p4', [140, 210], {plats: 4, riktning: 'ut'}), fore: {...bord(), treMarker: 'brickan'}, efter: {...bord(), treMarker: 'P4'}},
  klipp('upptag-d', 'AVSLUT A1>A4D', 'lyft-viktor-kort-in', [210, 230], {plats: 'D'}),
  klipp('upptag-p4', 'AVSLUT A4D>A4P4', 'lyft-viktor-kort-in', [230, 250], {plats: 4}),
  {...klipp('slask', 'AVSLUT A4P4>A1S', 'lyft-viktor-kort-in', [250, 280], {plats: 4}), efterarbete: {namn: 'tom-slask', version: 1}, fil: 'domen/prov/ett-prov/original/klipp/slask.mp4'},
  {...klipp('i-lagret', 'REDO A1>A2.3', 'lyft-viktor-till-skon', [280, 300]), korten: 'lager', fore: undefined, efter: undefined},
]}));
const rad = (r: Register, id: string) => r.rader.find(x => x.id === id) as unknown as Record<string, unknown>;

test('a register with every kind of row holds, and its text is one line per row', () => {
  const r = giltigt();
  assert.deepEqual(provaRegister(r, KATALOG), []);
  const text = somText(r), rader = text.trimEnd().split('\n');
  assert.equal(rader.length, r.rader.length + 2, 'the opening line, one line per row, the closing line');
  assert.deepEqual(JSON.parse(text), r, 'the text is the register');
  assert.ok(rader[1].startsWith('{"slag":"original","id":"film-1","fil":'), 'the fields in the form\'s order');
});

test('every kind of fault is caught in words, and nothing throws', () => {
  const fall: [string, (r: Register) => void, RegExp][] = [
    ['a field the form does not have', r => { rad(r, 'film-1').extra = 1; }, /fältet extra finns inte/],
    ['the same id twice', r => { rad(r, 'a1v').id = 'film-1'; }, /id film-1 finns redan/],
    ['a sha256 that is none', r => { rad(r, 'film-1').sha256 = 'abc'; }, /sha256 ska vara 64 tecken/],
    ['a path into the live table\'s film', r => { rad(r, 'film-1').fil = 'live-bj/video/film.mp4'; }, /riktiga människor/],
    ['a path out of the repo', r => { rad(r, 'a1v').fil = '../a.png'; }, /fil: sökvägen går utanför kartan/],
    ['no order', r => { delete rad(r, 'a1v').order; }, /order ska vara/],
    ['an anchor image of an anchor the schema lacks', r => { rad(r, 'a1v').ankare = 'A9'; }, /ankaret A9 finns inte/],
    ['a skrivs without the form', r => { rad(r, 'film-1/till-skon').skrivs = 'till skon'; }, /har inte formen/],
    ['a stadium the schema lacks', r => { rad(r, 'film-1/till-skon').skrivs = 'GÅ A1>A2.3'; }, /har inte formen/],
    ['an anchor the schema lacks', r => { rad(r, 'film-1/till-skon').skrivs = 'REDO A1>A7'; }, /ankaret A7/],
    ['a form the schema lacks', r => { rad(r, 'film-1/till-skon').skrivs = 'REDO A2.3>A1'; }, /”REDO A2.3>A1” finns inte i rörelseschemat/],
    ['a form of another motion than the file\'s', r => { Object.assign(rad(r, 'film-1/peka'), {skrivs: 'REDO A1>A2.3', plats: undefined}); }, /finns inte i rörelseschemat för lyft-viktor-peka-p4/],
    ['a piece outside its form', r => { Object.assign(rad(r, 'film-1/upptag-d'), {skrivs: 'AVSLUT A4D>A1', plats: 'D'}); }, /”AVSLUT A4D>A1” finns inte/],
    ['the wrong place', r => { rad(r, 'film-1/giv').plats = 5; }, /plats ska vara 4/],
    ['a place where the skrivs says none', r => { rad(r, 'film-1/till-skon').plats = 4; }, /plats står bara när/],
    ['no source at the handover', r => { delete rad(r, 'film-1/giv').kalla; }, /kalla ska vara danilo eller frasse/],
    ['a source where no anchor is one per source', r => { rad(r, 'film-1/till-skon').kalla = 'danilo'; }, /kalla står bara där/],
    ['no direction for a marker', r => { delete rad(r, 'film-1/marker').riktning; }, /riktning ska vara ut/],
    ['a direction that is not a marker\'s', r => { rad(r, 'film-1/peka').riktning = 'in'; }, /riktning står bara för marker/],
    ['cards in the picture but no table', r => { delete rad(r, 'film-1/peka').fore; }, /bordet före saknas/],
    ['a table beside the cards as a layer', r => { rad(r, 'film-1/i-lagret').fore = bord(); }, /bordet står bara när korten är i bilden/],
    ['a card place that is none', r => { rad(r, 'film-1/peka').efter = bord(['P8.C1']); }, /paFilten ska vara kortplatser/],
    ['a face-down card that is not on the felt', r => { rad(r, 'film-1/peka').efter = {...bord(), kortMedRyggUpp: ['D.C2']}; }, /kortMedRyggUpp ska vara kort som ligger på filten/],
    ['more than 56 cards', r => { rad(r, 'film-1/peka').efter = bord([], 50, 10); }, /fler än 56 kort/],
    ['an original that is not in the register', r => { rad(r, 'film-1/peka').original = 'film-9'; }, /originalet film-9 finns inte/],
    ['frames the other way round', r => { rad(r, 'film-1/peka').rutor = [140, 110]; }, /rutor ska vara \[första, sista\]/],
    ['another frame rate than the original\'s', r => { rad(r, 'film-1/peka').fps = 30; }, /fps 30 är inte originalets 24/],
    ['a mark that is none', r => { rad(r, 'film-1/peka').marke = 'x'; }, /marke ska vara rörelsens märke/],
    ['a motion file that is none', r => { rad(r, 'film-1/peka').rorelse = 'peka.json'; }, /rorelse ska vara rörelsefilens namn/],
    ['a frame sum that is none', r => { rad(r, 'film-1/peka').bild = ['a', 'b']; }, /bild ska vara två sha256/],
    ['an aftertreatment without a version', r => { rad(r, 'film-1/slask').efterarbete = {namn: 'tom-slask'}; }, /efterarbete ska vara \{namn, version\}/],
    ['his verdict as words', r => { rad(r, 'film-1').omdome = ['bra']; }, /omdome ska vara numren/],
    ['a seam bound one way only', r => { delete rad(r, 'film-1/bytet').bundenTill; }, /film-1\/bytet är inte bundet tillbaka/],
    ['a seam bound to a clip that is not there', r => { rad(r, 'film-1/hem-till-bytet').bundenTill = {efter: 'film-1/borta'}; }, /klippet film-1\/borta finns inte/],
    ['a bound seam with no shared frame', r => { rad(r, 'film-1/bytet').rutor = [81, 110]; }, /delar ingen skarvruta/],
    ['a bound seam between other anchors', r => { Object.assign(rad(r, 'film-1/hem-till-bytet'), {skrivs: 'TILLBAKA A3P4C1>A2.3', rorelse: 'lyft-viktor-p4-danilo', kalla: undefined}); }, /slutar i A2.3 men film-1\/bytet börjar i A2M/],
    ['a kind of row the form does not have', r => { (r.rader as unknown[]).push({slag: '__proto__', id: 'x'}); }, /slaget __proto__ finns inte/],
  ];
  for (const [vad, andra, svar] of fall) {
    const r = giltigt(); andra(r);
    const fel = provaRegister(JSON.parse(JSON.stringify(r)), KATALOG);
    assert.ok(fel.some(e => svar.test(e)), `${vad}: ${fel.join(' | ') || 'inget fel'}`);
  }
  for (const skrap of [null, 7, 'text', [], {rader: 'inga'}, {rader: [null, 7, [], {slag: 'klipp'}, {slag: 'original', id: 'Ä'}]}, {rader: [], extra: 1}])
    assert.ok(provaRegister(skrap, KATALOG).length > 0, `${JSON.stringify(skrap)} is no register`);
});

test('every register under filmen/bibliotek/ holds against today\'s schema, and every skrivs is in it', async () => {
  const alla = await allaFilmregister(CASINO), katalog = await lasKatalog(CASINO);
  assert.ok(alla.some(r => r.fil === registretsFil('viktor-berg', 'plats4')), 'Viktor\'s register from camera 4 is there');
  for (const r of alla) {
    assert.deepEqual(r.fel, [], r.fil);
    for (const k of r.rader) if (k.slag === 'klipp') assert.equal(skrivsFel(k.skrivs, k.rorelse ?? null, katalog), null, `${r.fil} ${k.id}`);
    assert.equal(readFileSync(path.join(CASINO, r.fil), 'utf8'), somText({rader: r.rader.map(x => { const {aktuell: _a, ...rest} = x as typeof x & {aktuell?: boolean}; return rest; })}),
      `${r.fil} is written as the writer writes it`);
  }
});

/** En sandlåda med rörelseschemat, en rörelsefil och ett register. */
function sandlada() {
  const root = mkdtempSync(path.join(tmpdir(), 'filmregister-'));
  const put = (rel: string, text: string) => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), text); };
  put('dockan/rorelsekatalog.json', JSON.stringify(SCHEMA));
  return {root, put, klar: () => rmSync(root, {recursive: true, force: true})};
}

test('aktuell is the mark of today\'s motion file: a motion made again with other numbers is no longer aktuell', async (t) => {
  const s = sandlada(); t.after(s.klar);
  const rorelse = {fps: 30, frameCount: 2, frames: [{R: {w: [0.1, 0.2, 0.3]}}, {R: {w: [0.1, 0.2, 0.31]}}], about: 'Ur vilan till skon.', made: {times: {meet: 1}, filter: 'x'}};
  s.put('dockan/rorelser/lyft-viktor-till-skon.json', JSON.stringify(rorelse));
  const r = giltigt();
  for (const x of r.rader) if (x.slag === 'klipp') x.marke = rorelsensMarke(rorelse);
  s.put(registretsFil('viktor-berg', 'plats4'), somText(r));
  const lasta = async () => new Map((await lasFilmregister('viktor-berg', 'plats4', s.root)).rader.filter(x => x.slag === 'klipp').map(x => [x.id, (x as {aktuell: boolean}).aktuell]));
  let nu = await lasta();
  assert.equal(nu.get('film-1/till-skon'), true, 'the same motion');
  assert.equal(nu.get('film-1/peka'), false, 'a motion file that is not there');
  s.put('dockan/rorelser/lyft-viktor-till-skon.json', JSON.stringify({...rorelse, about: 'Andra ord om samma rörelse.', made: {...rorelse.made, filter: 'y'}}));
  assert.equal((await lasta()).get('film-1/till-skon'), true, 'only its words changed');
  s.put('dockan/rorelser/lyft-viktor-till-skon.json', JSON.stringify({...rorelse, frames: [rorelse.frames[0], {R: {w: [0.1, 0.2, 0.32]}}]}));
  nu = await lasta();
  assert.equal(nu.get('film-1/till-skon'), false, 'a hand 1 cm elsewhere in one frame');
  assert.equal(await arAktuell({rorelse: '../hemlig', marke: 'x'}, s.root), false, 'no path out of the motions');
  const saknas = await lasFilmregister('anna', 'plats4', s.root);
  assert.deepEqual([saknas.rader, saknas.fel.length], [[], 1], 'a register that is not there: no rows and the words');
  s.put(registretsFil('anna', 'plats4'), '{"rader": [');
  assert.match((await lasFilmregister('anna', 'plats4', s.root)).fel.join(' '), /inte giltig JSON/, 'a broken register is said, not thrown');
});

test('the writer writes the whole text under the lock, refuses a register that does not hold, and two writers both get theirs', async (t) => {
  const s = sandlada(); t.after(s.klar);
  const fil = path.join(s.root, registretsFil('viktor-berg', 'plats4'));
  await skrivFilmregister('viktor-berg', 'plats4', () => giltigt(), s.root);
  const text = readFileSync(fil, 'utf8');
  assert.equal(text, somText(giltigt()));
  await assert.rejects(skrivFilmregister('viktor-berg', 'plats4', r => ({rader: [...r.rader, {...r.rader[0], id: 'film-2', fps: 0} as never]}), s.root),
    (e: unknown) => e instanceof StoreError && e.status === 422 && /fps ska vara ett tal över 0/.test(e.message));
  assert.equal(readFileSync(fil, 'utf8'), text, 'nothing is written');
  const ny = (id: string) => (r: Register) => ({rader: [...r.rader, {slag: 'ankarbild' as const, id, ankare: 'A1', fil: `domen/prov/ett-prov/${id}.png`, sha256: SHA('d'), order: id, krediter: 9, bord: bord()}]});
  await Promise.all([skrivFilmregister('viktor-berg', 'plats4', ny('a1-ett'), s.root), skrivFilmregister('viktor-berg', 'plats4', ny('a1-tva'), s.root)]);
  const ider = JSON.parse(readFileSync(fil, 'utf8')).rader.map((r: {id: string}) => r.id);
  assert.ok(ider.includes('a1-ett') && ider.includes('a1-tva'), 'one writer at a time: neither write is lost');
  await assert.rejects(skrivFilmregister('Viktor Berg', 'plats4', r => r, s.root), (e: unknown) => e instanceof StoreError && e.status === 400);
});

test('an anchor picture is saved with the doll\'s frame it was made from and its base expression, replaced under its id with his word kept, and a bad one is refused', async (t) => {
  const s = sandlada(); t.after(s.klar);
  const fil = path.join(s.root, registretsFil('viktor-berg', 'plats4'));
  await skrivFilmregister('viktor-berg', 'plats4', () => giltigt(), s.root);
  const rad = {slag: 'ankarbild' as const, id: 'ny-dealer-a23-0123456789', ankare: 'A2.3', fil: 'filmen/bibliotek/viktor-berg/plats4/ny-dealer-a23-0123456789.png', sha256: SHA('e'),
    order: 'viktor-ny-dealer-a23-0123456789', krediter: 10, bord: bord(), docka: 'filmen/bibliotek/viktor-berg/plats4/ny-dealer-a23-0123456789.docka.png', min: 'allvarlig'};
  await sparaAnkarbild('viktor-berg', 'plats4', rad, s.root);
  const rader = () => JSON.parse(readFileSync(fil, 'utf8')).rader as Record<string, unknown>[];
  assert.deepEqual(rader().at(-1), rad);
  assert.deepEqual(Object.keys(rader().at(-1)!), ['slag', 'id', 'ankare', 'fil', 'sha256', 'order', 'krediter', 'bord', 'docka', 'min'], 'the fields in the form\'s order');
  // (his word on the row stays when the picture under the same id is saved again)
  await skrivFilmregister('viktor-berg', 'plats4', r => ({rader: r.rader.map(x => x.id === rad.id ? {...x, omdome: [367]} : x)}), s.root);
  await sparaAnkarbild('viktor-berg', 'plats4', {...rad, sha256: SHA('f')}, s.root);
  assert.deepEqual([rader().filter(x => x.id === rad.id).length, rader().at(-1)!.sha256, rader().at(-1)!.omdome], [1, SHA('f'), [367]]);
  for (const [fel, ord] of [[{min: 'Vänlig Min'}, /min ska vara grundminens namn/], [{docka: '../utanfor.png'}, /docka:/], [{docka: 'live-bj/rutor/a.png'}, /riktiga människor/]] as [object, RegExp][])
    await assert.rejects(sparaAnkarbild('viktor-berg', 'plats4', {...rad, ...fel}, s.root), (e: unknown) => e instanceof StoreError && e.status === 422 && ord.test(e.message));
  await assert.rejects(sparaAnkarbild('viktor-berg', 'plats4', {...rad, id: 'film-1'}, s.root), (e: unknown) => e instanceof StoreError && e.status === 409);
});

test('his choice stands on the clip: one förval per sekvens, a variant is kept, and a new förval makes the old one a variant', async (t) => {
  // The sekvens is how the clip is written, what its film shows that the writing does not say, and the film's class.
  const r = giltigt();
  type K = Parameters<typeof sekvensAv>[0];
  const hemDanilo = rad(r, 'film-1/hem-till-bytet') as never as K & {kalla?: 'danilo' | 'frasse'}, hem = {...hemDanilo, kalla: undefined}, upptag = rad(r, 'film-1/upptag-d') as never as K;
  assert.equal(sekvensAv(rad(r, 'film-1/i-lagret') as never), 'REDO A1>A2.3', 'cards as a layer: the writing is the whole sekvens');
  // The handover is one anchor per source: Danilo's way back to it is no take of Frasse's, for the clip after it starts in
  // one hand's position.
  assert.equal(sekvensAv(hemDanilo), 'TILLBAKA A3P4C1>A2M | källa danilo');
  assert.notEqual(sekvensAv({...hemDanilo, kalla: 'frasse'}), sekvensAv(hemDanilo));
  assert.equal(sekvensAv(hem), 'TILLBAKA A3P4C1>A2M');
  assert.equal(sekvensAv({...hem, fore: bord(['P4.C1', 'P6.C1']), efter: bord(['P4.C1', 'P6.C1'], 1)}), sekvensAv(hem),
    'cards that only lie there are taken out of the film by the after-work: the same writing from another table is the same sekvens');
  assert.notEqual(sekvensAv({...upptag, fore: bord(['D.C1', 'D.C2'])}), sekvensAv(upptag), 'the collection keeps its cards in the film: another table is another sekvens');
  assert.equal(sekvensAv({...hem, skrivs: 'GIV A2.3>A2.3', fore: bord(['P4.C1']), efter: bord(['P4.C1', 'D.C3'])}), 'GIV A2.3>A2.3 | lägger D.C3', 'a card the clip lays that the writing does not name');
  assert.equal(sekvensAv({...hem, skrivs: 'GIV A2M>A3P4C2', fore: bord(['P4.C1'], 1), efter: bord(['P4.C1', 'P4.C2'])}), 'GIV A2M>A3P4C2', 'the card the writing names is said by it');
  assert.equal(sekvensAv({...hem, fore: bord(['P4.C1'], 0, 16)}), 'TILLBAKA A3P4C1>A2M | slask 16', 'the pile in the tray stays in the film');
  assert.equal(sekvensAv(rad(r, 'film-1/marker') as never), 'AVSLUT P4 ut A1>A1 | marker brickan', 'and so do the chips');
  // The class: the film's model and height. Clips of films of different classes are never each other's variants; how the
  // film was steered (the doll's film, or the anchor pictures alone) does not part them.
  assert.equal(klassAv({modell: 'kling_4', hojd: 720}), 'kling_4 · 720p');
  assert.equal(klassAv({modell: 'klingO3_4k', hojd: 2160}), 'klingO3_4k · 2160p');
  assert.equal(klassAv({modell: 'kling_4'}), null, 'a film that does not say both has no class');
  assert.equal(sekvensAv(hem, 'klingO3_4k · 2160p'), 'TILLBAKA A3P4C1>A2M | klass klingO3_4k · 2160p');
  {
    const tva = giltigt();
    Object.assign(rad(tva, 'film-1'), {modell: 'kling_4', hojd: 720, styrd: 'dockans-film'});
    // A film in 4K made from the anchor pictures alone: its clip has no motion, mark or doll frames, and a name of his own.
    const {dockrutor: _d, dockfps: _f, rorelse: _r, marke: _m, ...utanDocka} = rad(tva, 'film-1/till-skon');
    tva.rader.push({...rad(tva, 'film-1'), id: 'film-4k', sha256: SHA('d'), order: 'viktor-film-4k', modell: 'klingO3_4k', hojd: 2160, styrd: 'ankarbilder', dockinspelning: undefined, tagning: undefined} as never,
      {...utanDocka, id: 'film-4k/till-skon', namn: 'lugn', original: 'film-4k', val: 'forval'} as never,
      // and one in the usual class from the anchor pictures alone: a variant among the clips the doll's film steered
      {...rad(tva, 'film-1'), id: 'film-ankare', sha256: SHA('e'), order: 'viktor-film-ankare', modell: 'kling_4', hojd: 720, styrd: 'ankarbilder', dockinspelning: undefined, tagning: undefined} as never,
      {...utanDocka, id: 'film-ankare/till-skon', namn: 'tveksam', original: 'film-ankare', val: 'variant'} as never);
    rad(tva, 'film-1/till-skon').val = 'forval';
    assert.deepEqual(provaRegister(tva, KATALOG), [], 'a förval in each class holds: they are two sekvenser');
    const redon = sekvenser(tva.rader).filter(s => s.skrivs === 'REDO A1>A2.3');
    assert.deepEqual(redon.map(s => [s.klass, s.forval?.id, s.varianter.map(k => k.id)]), [['kling_4 · 720p', 'film-1/till-skon', ['film-ankare/till-skon']], ['klingO3_4k · 2160p', 'film-4k/till-skon', []]]);
    assert.ok(somText(tva).includes('"id":"film-ankare/till-skon","namn":"tveksam"'), 'his name for the clip is written on its row');
    const medRorelse = JSON.parse(JSON.stringify(tva)) as Register; rad(medRorelse, 'film-4k/till-skon').rorelse = 'lyft-viktor-till-skon';
    assert.match(provaRegister(medRorelse, KATALOG).join(' '), /rorelse står bara för ett klipp ur en film som dockans film styrde/);
    const utanRorelse = giltigt(); delete rad(utanRorelse, 'film-1/till-skon').rorelse;
    assert.match(provaRegister(utanRorelse, KATALOG).join(' '), /rorelse ska vara rörelsefilens namn/, 'a clip of a film the doll steered still names its motion');
    const langtNamn = JSON.parse(JSON.stringify(tva)) as Register; rad(langtNamn, 'film-4k/till-skon').namn = 'x'.repeat(61);
    assert.match(provaRegister(langtNamn, KATALOG).join(' '), /namn ska vara hans namn på klippet/);
    for (const [falt, varde, ord] of [['modell', 'kling 4', /modell ska vara Runways modell-id/], ['hojd', 0, /hojd ska vara filmens höjd/], ['styrd', 'text', /styrd ska vara dockans-film eller ankarbilder/]] as const) {
      const fel = giltigt(); rad(fel, 'film-1')[falt] = varde;
      assert.match(provaRegister(fel, KATALOG).join(' '), ord);
    }
  }
  // Two clips of one sekvens (cards as a layer in both): none chosen, then one förval and one variant.
  rad(r, 'film-1/till-skon').korten = 'lager'; delete rad(r, 'film-1/till-skon').fore; delete rad(r, 'film-1/till-skon').efter;
  const redo = () => sekvenser(r.rader).find(s => s.sekvens === 'REDO A1>A2.3')!;
  assert.deepEqual([redo().forval, redo().varianter.length, redo().oklassade.length], [null, 0, 2]);
  rad(r, 'film-1/till-skon').val = 'forval'; rad(r, 'film-1/i-lagret').val = 'variant';
  assert.deepEqual(provaRegister(r, KATALOG), []);
  assert.deepEqual([redo().forval?.id, redo().varianter.map(k => k.id), redo().oklassade.length], ['film-1/till-skon', ['film-1/i-lagret'], 0]);
  assert.ok(somText(r).includes('"val":"forval"'), 'the choice is written on the row');
  rad(r, 'film-1/i-lagret').val = 'forval';
  assert.match(provaRegister(r, KATALOG).join(' '), /har redan förvalet film-1\/till-skon/, 'two förval in one sekvens do not hold');
  rad(r, 'film-1/i-lagret').val = 'kanske';
  assert.match(provaRegister(r, KATALOG).join(' '), /val ska vara forval, variant eller bort/);
  // Chosen away: the row stays, with its frames, in a group of its own; it is neither a variant nor unclassified.
  rad(r, 'film-1/i-lagret').val = 'bort';
  assert.deepEqual(provaRegister(r, KATALOG), []);
  assert.deepEqual([redo().forval?.id, redo().varianter.length, redo().bort.map(k => k.id), redo().oklassade.length], ['film-1/till-skon', 0, ['film-1/i-lagret'], 0]);

  // Written under the lock: a new förval makes the former one a variant, and null takes the choice away.
  const s = sandlada(); t.after(s.klar);
  const start = giltigt();
  rad(start, 'film-1/till-skon').korten = 'lager'; delete rad(start, 'film-1/till-skon').fore; delete rad(start, 'film-1/till-skon').efter;
  await skrivFilmregister('viktor-berg', 'plats4', () => start, s.root);
  const valen = async () => Object.fromEntries((await lasFilmregister('viktor-berg', 'plats4', s.root)).rader.filter(x => x.slag === 'klipp' && x.skrivs === 'REDO A1>A2.3').map(x => [x.id, (x as {val?: string}).val ?? null]));
  await valjKlipp('viktor-berg', 'plats4', 'film-1/till-skon', 'forval', s.root);
  assert.deepEqual(await valen(), {'film-1/till-skon': 'forval', 'film-1/i-lagret': null});
  await valjKlipp('viktor-berg', 'plats4', 'film-1/i-lagret', 'forval', s.root);
  assert.deepEqual(await valen(), {'film-1/till-skon': 'variant', 'film-1/i-lagret': 'forval'}, 'what he once chose is kept as a variant');
  await valjKlipp('viktor-berg', 'plats4', 'film-1/till-skon', 'bort', s.root);
  assert.deepEqual(await valen(), {'film-1/till-skon': 'bort', 'film-1/i-lagret': 'forval'}, 'chosen away: the row stays in the register');
  await valjKlipp('viktor-berg', 'plats4', 'film-1/till-skon', null, s.root);
  assert.deepEqual(await valen(), {'film-1/till-skon': null, 'film-1/i-lagret': 'forval'}, 'and the choice can be taken back');
  await assert.rejects(valjKlipp('viktor-berg', 'plats4', 'film-1/finns-inte', 'variant', s.root), (e: unknown) => e instanceof StoreError && e.status === 404);
  await assert.rejects(valjKlipp('viktor-berg', 'plats4', 'film-1', 'variant', s.root), (e: unknown) => e instanceof StoreError && e.status === 404, 'an original is no clip');
});

// ---- the automatic förval
/** An original in register order; tagning: the doll's recording it was made from, bedomning: his word on it as the reader gives it. */
const org = (id: string, extra: Partial<OriginalNu> = {}): OriginalNu => ({slag: 'original', id, fil: `filmen/bibliotek/viktor-berg/plats4/${id}.mp4`, sha256: SHA('a'), order: id, krediter: 1, fps: 24, ...extra});
/** A take of the way to the shoe (cards as a layer: one sekvens whatever the table), with aktuell and his word on the clip as the reader gives them. */
const tag = (id: string, original: string, extra: Partial<Klipp> & {aktuell?: boolean; bedomning?: Bedomning | null} = {}) =>
  ({slag: 'klipp' as const, id, skrivs: 'REDO A1>A2.3', korten: 'lager' as const, original, rutor: [0, 24] as [number, number], fps: 24, aktuell: true, bedomning: null, ...extra});
const enda = <T extends Klipp>(rader: Parameters<typeof sekvenser<T>>[0], utskurna?: Set<string>) => { const s = sekvenser<T>(rader, {utskurna}); assert.equal(s.length, 1); return s[0]; };
const spelas = (s: {spelas: {id: string} | null; automatiskt: boolean; osakert: boolean}) => [s.spelas?.id ?? null, s.automatiskt, s.osakert];

test('where he has chosen no förval one is chosen when the register is read, by his rules in turn, and never written', () => {
  // The rules in turn: Inte bra last; made for today's motion; his Bra; the newest film; and the cut-out file in today's version.
  const O = [org('gammal', {bedomning: 'bra'}), org('ny'), org('nyast', {bedomning: 'inte-bra'})];
  assert.deepEqual(spelas(enda([...O, tag('a', 'gammal'), tag('b', 'ny'), tag('c', 'nyast')])), ['a', true, false], 'his Bra before a newer film');
  assert.deepEqual(spelas(enda([...O, tag('a', 'gammal', {aktuell: false}), tag('b', 'ny'), tag('c', 'nyast')])), ['b', true, false], 'made for today\'s motion before his Bra');
  assert.deepEqual(spelas(enda([...O, tag('b', 'ny', {aktuell: false}), tag('c', 'nyast')])), ['b', true, false],
    'a film he called Inte bra comes last, also before one made for an older motion');
  assert.deepEqual(spelas(enda([...O, tag('c', 'nyast')])), ['c', true, false], 'but it is not hidden: alone it plays');
  assert.deepEqual(spelas(enda([...O, tag('a', 'gammal', {bedomning: 'inte-bra'}), tag('b', 'ny')])), ['b', true, false], 'his word on the clip goes before his word on the film');
  assert.deepEqual(spelas(enda([...O, tag('b1', 'ny'), tag('b2', 'nyast', {bedomning: 'bra'})])), ['b2', true, false]);
  assert.deepEqual(spelas(enda([org('o1'), org('o2'), tag('x', 'o1'), tag('y', 'o2')])), ['y', true, false], 'the newer film: later in the register');
  // Two takes the rules cannot part: the förval is the first in the register, and uncertain; the cut-out file parts them.
  const lika = [org('o1'), tag('x', 'o1'), tag('y', 'o1')];
  assert.deepEqual(spelas(enda(lika)), ['x', true, true]);
  assert.deepEqual(spelas(enda(lika, new Set(['y']))), ['y', true, false], 'only y is cut out in today\'s version');
  assert.deepEqual(spelas(enda(lika, new Set(['x', 'y']))), ['x', true, true]);
  // The parts of one round, made from the same recording of the doll, are as new as each other.
  const delar = [org('del-1', {tagning: 'domen/prov/runda/t.json'}), org('del-2', {tagning: 'domen/prov/runda/t.json'}), org('annan')];
  assert.deepEqual(spelas(enda([...delar, tag('x', 'del-1'), tag('y', 'del-2')])), ['x', true, true], 'parts of a round are equally new');
  assert.deepEqual(spelas(enda([...delar, tag('x', 'del-1'), tag('z', 'annan')])), ['z', true, false]);
  assert.deepEqual(spelas(enda([org('annan'), ...delar.slice(0, 2), tag('z', 'annan'), tag('x', 'del-1')])), ['x', true, false], 'the round\'s newest part counts for every part');
});

test('his own choice always wins: his förval plays, his Bort is never chosen, and his variants are takes like the rest', () => {
  const O = [org('o1'), org('o2', {bedomning: 'bra'})];
  const hans = enda([...O, tag('a', 'o1', {val: 'forval', aktuell: false}), tag('b', 'o2')]);
  assert.deepEqual(spelas(hans), ['a', false, false], 'his förval, even where the rules would take another');
  assert.equal(hans.forval?.id, 'a');
  assert.deepEqual(spelas(enda([...O, tag('a', 'o1'), tag('b', 'o2', {val: 'bort'})])), ['a', true, false], 'chosen away: never the förval');
  const alla = enda([...O, tag('a', 'o1', {val: 'bort'}), tag('b', 'o2', {val: 'bort'})]);
  assert.deepEqual(spelas(alla), [null, false, false], 'all chosen away: nothing plays');
  assert.deepEqual(spelas(enda([...O, tag('a', 'o1', {val: 'variant'}), tag('b', 'o2', {val: 'variant'})])), ['b', true, false]);
  // Additive: his förval, variants and the unclassified are as before, and the automatic one stays in its own list.
  const auto = enda([...O, tag('a', 'o1'), tag('b', 'o2', {val: 'variant'})]);
  assert.deepEqual([auto.forval, auto.varianter.map(k => k.id), auto.oklassade.map(k => k.id), auto.spelas?.id], [null, ['b'], ['a'], 'b']);
  // Nothing of it is written: the register has only his own choices.
  const rader = [...O, tag('a', 'o1'), tag('b', 'o2')];
  sekvenser(rader);
  assert.ok(!somText({rader: rader as never}).includes('"val"'), 'no choice on any row');
  // Danilo's way to the handover and Frasse's are two sekvenser, each with its own förval.
  const tva = sekvenser([org('o1'), tag('d', 'o1', {skrivs: 'GIV A2.3>A2M', kalla: 'danilo'}), tag('f', 'o1', {skrivs: 'GIV A2.3>A2M', kalla: 'frasse'})]);
  assert.deepEqual(tva.map(s => [s.kalla, s.spelas?.id, s.osakert]), [['danilo', 'd', false], ['frasse', 'f', false]]);
});

test('his word on a film or a clip is the latest of his notes with a choice, read with the register', async (t) => {
  const anteckningar = new Map<number, {choice: Bedomning | null; at: string}>([[1, {choice: 'inte-bra', at: '2026-12-01T10:00:00.000Z'}],
    [2, {choice: 'bra', at: '2026-12-02T10:00:00.000Z'}], [3, {choice: null, at: '2026-12-03T10:00:00.000Z'}]]);
  assert.equal(bedomningAv([1, 2, 3], anteckningar), 'bra', 'the latest with a choice; a text without one is no verdict');
  assert.equal(bedomningAv([2, 1], anteckningar), 'bra', 'by time, not by the order on the row');
  assert.equal(bedomningAv([1], anteckningar), 'inte-bra');
  assert.equal(bedomningAv([3, 9], anteckningar), null, 'no choice, and a note that is not there');
  assert.equal(bedomningAv(undefined, anteckningar), null);
  const s = sandlada(); t.after(s.klar);
  const r = giltigt();
  rad(r, 'film-1/till-skon').omdome = [2];
  s.put(registretsFil('viktor-berg', 'plats4'), somText(r));
  s.put('domen/anteckningar.json', JSON.stringify({schemaVersion: 1, notes: [{id: 299, proof: 'ett-prov', file: null, choice: 'bra', text: '', at: '2026-12-02T00:55:51.678Z'},
    {id: 2, proof: 'ett-prov', file: '01-film.mp4', choice: 'inte-bra', text: 'tummen', at: '2026-12-02T01:00:00.000Z'}]}));
  const lasta = await lasFilmregister('viktor-berg', 'plats4', s.root);
  const ord = new Map(lasta.rader.filter(x => x.slag !== 'ankarbild').map(x => [x.id, (x as {bedomning?: Bedomning | null}).bedomning]));
  assert.deepEqual([ord.get('film-1'), ord.get('film-1/till-skon'), ord.get('film-1/peka')], ['bra', 'inte-bra', null]);
  s.put('domen/anteckningar.json', '{');
  const utan = await lasFilmregister('viktor-berg', 'plats4', s.root);
  assert.deepEqual([utan.fel, utan.rader.length, (utan.rader.find(x => x.id === 'film-1') as {bedomning?: unknown}).bedomning], [[], r.rader.length, null],
    'notes that do not read: no verdicts, and the register is read as before');
});

test('the map counts what a register names as used, so a proof it points into asks for his second click', () => {
  const s = sandlada();
  try {
    s.put('domen/prov/ett-prov/proof.json', '{"title":"Ett prov"}'); s.put('domen/prov/ett-prov/01-film.mp4', 'en betald film');
    s.put('domen/prov/annat-prov/proof.json', '{"title":"Annat"}'); s.put('domen/prov/annat-prov/01-film.mp4', 'en betald film');
    s.put('domen/anteckningar.json', JSON.stringify({schemaVersion: 1, notes: [{id: 1, proof: 'ett-prov', file: null, choice: 'inte-bra', text: ''}, {id: 2, proof: 'annat-prov', file: null, choice: 'inte-bra', text: ''}]}));
    s.put(registretsFil('viktor-berg', 'plats4'), somText(giltigt()));
    const texter = pekarTexter(s.root);
    assert.ok(anvandningAv('domen/prov/ett-prov', texter).some(a => a.ord === 'Filmregistret' && !a.kod), 'the register names the proof');
    assert.ok(!anvandningAv('domen/prov/annat-prov', texter).some(a => a.ord === 'Filmregistret'), 'and not another');
    const pekad = fraga(s.root, 'domen/prov/ett-prov');
    assert.equal(pekad.niva, 'skyddad'); assert.ok(pekad.orsaker.some(o => o.skyddar && /Filmregistret nämner den/.test(o.text)));
    assert.equal(fraga(s.root, 'domen/prov/annat-prov').niva, 'fri', 'judged Inte bra and named by no register: one click');
  } finally { s.klar(); }
});
