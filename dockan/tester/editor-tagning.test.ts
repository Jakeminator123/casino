// Skyddar: hans tagningar i dockans editor (dockan/editor/tagning.ts, tagningar.ts, inspelning.ts) – det han har ställt in
// ovanpå en rörelse sparas under ett namn och kommer tillbaka som det var: formen fram och tillbaka tal för tal (också det
// som syns, den fria kamerans lins och kameran den drogs ur, och ett märke för varje rörelse den spelade), en tagning i den
// äldre formen öppnas som förut, namnens regler (också Windows egna namn), adressen som spelar samma rörelser vid deras namn
// (aldrig samlingens förval, som kan bytas) och ger den fria kameran samma bild, det som ligger ovanpå i hans ord (det ett
// byte frågar om), och klartext när en docka eller rörelse inte finns längre eller har gjorts om. Serverns vägar: en
// ny tagning skriver aldrig över en annan av misstag, inte heller två på samma gång, en äldre flik skriver aldrig över en
// nyare utan att få veta det, en som står fast (Git har den) skrivs inte över och tas inte bort, att ta bort går lagrets
// väg (lagret/radera.ts, med kvitto), en text som inte håller skrivs aldrig, och rörelserna rörs inte. Varje film bär
// tagningens namn och kameran i sitt namn och har tagningen som den var bredvid sig, så att filmen kan göras om från en
// annan kamera när tagningen har ändrats.
//   node --test dockan/tester/editor-tagning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {BREDVID, NAMN_MEST, VERSION, adressAv, filmnamn, gjordaOm, inspelningsmarken, lasTagning, namnfel, ovanpa, rorelsensMarke, saknade, sammaUppspelning, skillnader, somText, tagningsnamn, type Tagning} from '../editor/tagning.ts';
import {TAGNINGAR, VEM_RADERAR, tagningar} from '../editor/tagningar.ts';
import {inspelningar, type Gor} from '../editor/inspelning.ts';
import {PLATSER, platsFor} from '../../lagret/karta.ts';
import {bordskortsnamn} from '../editor/kortinsamling.ts';

/**
 * En tagning med allt i: en ändring med vridning, farten per del, ett uttryck som hålls och ett som står kvar på tidslinjen,
 * små rörelser, nyckelfärger, bordet och kortplatserna dolda, den fria kameran dragen ur sidans kamera med dess smala lins
 * och rörelsens märke.
 */
const full = (): Tagning => ({version: 2, namn: 'bekymrad-plats-4', titel: 'Bekymrad plats 4', docka: 'grund',
  spelas: {rorelser: ['lyft-grund-p4-danilo'], sekvens: false, plats: 4, kort: 1, kalla: 'danilo'},
  fart: [1, 1.5, 0.8],
  andringar: [{id: 'a1b2c3d', tid: 1.2333333333333334, led: 'hogerHand', flytt: [0.012, -0.0305, 0.1], vrid: [0, 0.3826834323650898, 0, 0.9238795325112867], varar: 0.4}, {id: 'zz9', tid: 0.5, led: 'blick', flytt: [0, 0.2, 0], vrid: null, varar: 1.15}],
  uttryck: {hallet: {namn: 'bekymrad', styrka: 0.85}, lagda: [{namn: 'leende', styrka: 1, fran: 0.5, till: 2, in: 0.25, ut: 0.35}, {namn: 'koncentrerad', styrka: 0.5, fran: -Infinity, till: Infinity, in: 0, ut: 0}]},
  liv: {fro: 123456789, delar: ['andning', 'hand']},
  utseende: {nyckel: true, rygg: 'rod'}, synligt: {bord: false, stol: true, platser: false},
  kamera: {namn: 'fri', vy: [0.1, 1.234, 2.5, 0, 0.9, -0.2], lins: 3.029, ur: 'sida'}, marken: {'lyft-grund-p4-danilo': '1f3a5c7e9b0d24'}, sparad: '2026-11-30T12:00:00.000Z'});
test('aktuella inspelningar kräver kamera 4 och samma innehåll i varje rörelse; arkivet går att öppna', async t => {
  const rot = mkdtempSync(path.join(tmpdir(), 'dockans-kamera4-'));
  t.after(() => rmSync(rot, {recursive:true, force:true}));
  const klipp = path.join(rot, 'dockan/inspelningar'), rorelser = path.join(rot, 'dockan/rorelser');
  for (const dir of [klipp, rorelser]) mkdirSync(dir, {recursive:true});
  const id = 'lyft-grund-p4-danilo', andra = 'lyft-grund-p2-danilo', m = {fps:30, frames:[]};
  for (const n of [id, andra]) writeFileSync(path.join(rorelser, n + '.json'), JSON.stringify(m));
  const tA = {...full(), kamera:{namn:'spel', vy:null, lins:null, ur:null}, marken:{[id]:rorelsensMarke(m)}};
  const arkiv = {...tA, spelas:{...tA.spelas, sekvens:true, rorelser:[id,andra]}, marken:{...tA.marken,[andra]:'00000000000000'}};
  for (const [namn, tagning] of Object.entries({nu:tA, aldre:arkiv, sida:{...tA,kamera:{...tA.kamera,namn:'plats1'}}, omarkt:{...tA,marken:null}})) {
    writeFileSync(path.join(klipp, namn + '.mp4'), namn);
    writeFileSync(path.join(klipp, namn + BREDVID), JSON.stringify(tagning));
  }
  const store = tagningar(rot, {git:() => new Set()});
  const svar = data<{filmer:{film:string; aktuell:boolean}[]}>(await store.lista());
  assert.deepEqual(svar.filmer.filter(f => f.aktuell).map(f => f.film), ['nu']);
  assert.equal((await store.filmens('aldre')).kod, 200);
});
test('en nyckeltagning med slask behåller sin låda och får ett eget filmnamn', () => {
  const t = full(), med = lasTagning({...t, utseende:{...t.utseende, slask:true}}).tagning!;
  assert.equal(adressAv(med).slask, '1');
  assert.equal(adressAv(lasTagning(t).tagning!).slask, undefined);
  const namn = {tagning:t.namn, rorelse:'kort-in', del:'hela', kamera:'plats-1', docka:'viktor', nyckel:true};
  assert.notEqual(filmnamn(namn),filmnamn({...namn,slask:true}));
});
test('en tagning med korten som ett lager bär det till adressen och får ett eget filmnamn; en utan det är samma text som förut', () => {
  const t = full(), utan = lasTagning(t).tagning!, med = lasTagning({...t, utseende: {...t.utseende, kortlager: true}}).tagning!;
  assert.equal(med.utseende.kortlager, true); assert.equal(adressAv(med).kortlager, '1');
  assert.deepEqual(lasTagning(JSON.parse(somText(med))).tagning, med, 'fram och tillbaka');
  assert.deepEqual(skillnader(utan, med), ['utseendet']);
  assert.equal('kortlager' in utan.utseende, false); assert.equal(adressAv(utan).kortlager, undefined);
  assert.equal(lasTagning({...t, utseende: {...t.utseende, kortlager: 'ja'}}).tagning!.utseende.kortlager, undefined, 'bara true är på');
  const namn = {tagning: null, rorelse: 'live-runda-vila-4-6-d-4-6-d-vila', del: 'hela', kamera: 'kameran', docka: 'grund', nyckel: false};
  assert.equal(filmnamn(namn), 'live-runda-vila-4-6-d-4-6-d-vila-hela-kameran-grund');
  assert.equal(filmnamn({...namn, kortlager: true}), 'live-runda-vila-4-6-d-4-6-d-vila-hela-kameran-grund-kortlager');
  // (samma film i filmmodellens 24 bilder per sekund skriver aldrig över den i rörelsens 30)
  assert.equal(filmnamn({...namn, kortlager: true, bildtakt: 24}), 'live-runda-vila-4-6-d-4-6-d-vila-hela-kameran-grund-kortlager-24bps');
});

test('en beräknad insamling får samma märke över avrundningsgränsen och känner igen sitt tidigare exakta märke', () => {
  const m = (z: number) => ({insamling:{bordskort:['P4.C1']}, frames:[{c:[0,0,z]}]});
  const franChrome = m(-0.140000005 - Number.EPSILON);
  const franNode = m(-0.140000005 + Number.EPSILON);
  assert.notEqual(rorelsensMarke(franChrome), rorelsensMarke(franNode));
  assert.equal(inspelningsmarken(franChrome)[0], inspelningsmarken(franNode)[0]);
  assert.ok(inspelningsmarken(franChrome).includes(rorelsensMarke(franChrome)));
  assert.notEqual(inspelningsmarken(franChrome)[0], inspelningsmarken(m(-0.1401))[0]);
  const fast = {frames:franChrome.frames};
  assert.deepEqual(inspelningsmarken(fast), [rorelsensMarke(fast)]);
});

/** En tagning som den sparades före 2026-11-30 (formen 1): utan det som syns, utan den fria kamerans lins och utan märken. */
const gammal = () => ({version: 1, namn: 'gammal', titel: 'Gammal', docka: 'grund', spelas: {rorelser: ['lyft-grund-p4-danilo'], sekvens: false, plats: 4, kort: 1, kalla: null},
  fart: null, andringar: [{id: 'g1', tid: 1, led: 'hogerHand', flytt: [0.02, 0, 0], vrid: null, varar: 0.4}], uttryck: {hallet: null, lagda: []}, liv: null,
  utseende: {nyckel: false, rygg: null}, kamera: {namn: 'fri', vy: [-21.33, 4.841, -11.722, 0, -0.15, -1.408]}, sparad: '2026-11-29T10:00:00.000Z'});
const medRot = async (gor: (rot: string) => Promise<void>) => { const rot = mkdtempSync(path.join(tmpdir(), 'editor-tagning-')); try { await gor(rot); } finally { rmSync(rot, {recursive: true, force: true, maxRetries: 5}); } };
const data = <X>(s: {data?: unknown}) => s.data as X;

test('uppställningen följer tagningen, också ett uttryckligen tomt bord', () => {
  const t = full(), giv = 'lyft-grund-kort-in';
  const alla = ['D','P1','P2','P3','P4','P5','P6','P7'].flatMap(s => Array.from({length:7},(_,i) => s+'.C'+(i+1)));
  const nyckel = bordskortsnamn(alla);
  assert.equal(nyckel,bordskortsnamn([...alla].reverse()));
  assert.notEqual(nyckel,bordskortsnamn(alla.slice(1)));
  const fil = filmnamn({tagning:null,rorelse:giv+'-'+nyckel,del:'allt',kamera:'plats7',docka:'grund',nyckel:false});
  assert.ok(fil.length + '.tagning.json'.length <= 255 && !/[<>:"/\\|?*]/.test(fil));
  for (const bordskort of [undefined, [], ['D.C1','D.C2','P7.C1','P7.C2'], alla]) {
    const spelas = {...t.spelas, rorelser: [giv], ...(bordskort !== undefined ? {bordskort} : {})};
    const tagning = lasTagning({...t, spelas}).tagning!;
    const igen = lasTagning(JSON.parse(somText(tagning))).tagning!;
    assert.deepEqual(igen.spelas.bordskort, bordskort);
    assert.equal(adressAv(igen).giv, giv);
    assert.equal(adressAv(igen).bordskort,bordskort?.join(','));
  }
  assert.ok(lasTagning({...t,spelas:{...t.spelas,bordskort:[]}}).fel);
});

test('a take comes back from its text as it was, number for number, and anything that is not a take is refused with a plain reason', () => {
  const t = full(), tillbaka = lasTagning(JSON.parse(somText(t)));
  assert.equal(tillbaka.fel, null);
  assert.deepEqual(tillbaka.tagning, t, 'every number, also the expression that stays on (no end) and the turn of the hand');
  assert.equal(somText(tillbaka.tagning!), somText(t), 'and the text is the same again');
  // the smallest take: a wait, nothing on top, everything shown, a seat's camera
  const liten: Tagning = {version: 2, namn: '', titel: '', docka: 'viktor', spelas: {rorelser: ['lyft-viktor-vantan-danilo-1'], sekvens: false, plats: null, kort: null, kalla: null}, fart: null, andringar: [], uttryck: {hallet: null, lagda: []}, liv: null, utseende: {nyckel: false, rygg: null}, synligt: {bord: true, stol: true, platser: true}, kamera: {namn: 'plats3', vy: null, lins: null, ur: null}, marken: null, sparad: ''};
  assert.deepEqual(lasTagning(JSON.parse(somText(liten))).tagning, liten);
  // what the page sends is cleaned: fields of its own only, the small motions in their order, a view, a lens and the camera it came from only with the free camera, a red back only with the key colours
  const stadad = lasTagning({...liten, okant: 1, liv: {fro: 7, delar: ['kropp', 'andning']}, kamera: {namn: 'plats4', vy: [1, 2, 3, 4, 5, 6], lins: 10, ur: 'topp'}, utseende: {nyckel: false, rygg: 'rod'}}).tagning!;
  assert.deepEqual([stadad.liv, stadad.kamera, stadad.utseende, 'okant' in stadad], [{fro: 7, delar: ['andning', 'kropp']}, {namn: 'spel', vy: null, lins: null, ur: null}, {nyckel: false, rygg: null}, false]);
  const fel = (andrat: object) => lasTagning({...JSON.parse(somText(full())), ...andrat}).fel ?? '';
  assert.match(fel({version: 3}), /annan form/);
  assert.match(fel({synligt: {bord: 'nej', stol: true, platser: true}}), /det som syns/);
  assert.match(fel({synligt: undefined}), /det som syns/, 'the second form always says what is shown');
  assert.match(fel({marken: {'../x': 'abc'}}), /märken/);
  assert.match(fel({marken: {'lyft-grund-p4-danilo': 7}}), /märken/);
  assert.match(fel({docka: '../x'}), /ingen docka/);
  assert.match(fel({spelas: {rorelser: [], sekvens: false}}), /vilka rörelser/);
  assert.match(fel({spelas: {rorelser: ['../../.env'], sekvens: false}}), /vilka rörelser/, 'a motion is a name, never a path');
  assert.match(fel({spelas: {rorelser: ['lyft-grund-p4-danilo', 'lyft-grund-hem'], sekvens: false}}), /bara som en sekvens/);
  assert.match(fel({spelas: {rorelser: ['lyft-grund-till-skon', 'lyft-viktor-p4-danilo'], sekvens: true}}), /dockans egna rörelser/);
  assert.match(fel({spelas: {rorelser: ['lyft-grund-p4-danilo'], sekvens: false, plats: 8}}), /1–7/);
  assert.match(fel({andringar: [{id: 'a', tid: 1, led: 'hoft', flytt: [0, 0, 0], vrid: null, varar: 0.4}]}), /ingen led/);
  assert.match(fel({andringar: [{id: 'a', tid: 1, led: 'blick', flytt: [0, 'x', 0], vrid: null, varar: 0.4}]}), /tal som inte håller/);
  assert.match(fel({uttryck: {hallet: {namn: 'arg', styrka: 1}, lagda: []}}), /inget uttryck/);
  assert.match(fel({uttryck: {hallet: null, lagda: [{namn: 'leende', styrka: 1, fran: 2, till: 1, in: 0, ut: 0}]}}), /tal som inte håller/);
  assert.match(fel({fart: [1, 0]}), /större än 0/);
  assert.match(fel({kamera: {namn: 'drönare', vy: null}}), /ingen kamera/);
  assert.match(lasTagning('text').fel ?? '', /ingen tagning/); assert.match(lasTagning(null).fel ?? '', /ingen tagning/);
});

test('the name he writes becomes a file name of small letters, digits and hyphens, and nothing else is a name', () => {
  assert.equal(tagningsnamn('Bekymrad plats 4'), 'bekymrad-plats-4');
  assert.equal(tagningsnamn('  Åsa & Örjan: första försöket!  '), 'asa-orjan-forsta-forsoket');
  assert.equal(tagningsnamn('../../.env'), 'env'); assert.equal(tagningsnamn('mapp\\fil.json'), 'mapp-fil-json'); assert.equal(tagningsnamn('!!!'), '');
  const langt = tagningsnamn('ett mycket långt namn på en tagning som aldrig tar slut någonstans');
  assert.ok(langt.length <= NAMN_MEST && !langt.endsWith('-'), langt);
  for (const bra of ['a', 'bekymrad-plats-4', '2-kort', langt]) assert.equal(namnfel(bra), null, bra);
  for (const daligt of ['', 'Bekymrad', 'a b', 'a/b', '..', '-a', 'a-', 'a--b', 'a.json', 'å', 'x'.repeat(NAMN_MEST + 1), null, 4]) assert.ok(namnfel(daligt), String(daligt));
  assert.doesNotMatch(namnfel('A')!, /json|regex|\\/, 'what he reads carries no file words');
});

test('the names Windows keeps for its devices (con, nul, com1 …) are no names for a take: a file called so cannot be written there', () => medRot(async rot => {
  // (con.json is the console on Windows, not a file: the part before the first dot is what counts)
  const enheter = ['con', 'prn', 'aux', 'nul', ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(n => [`com${n}`, `lpt${n}`])];
  for (const namn of enheter) assert.match(namnfel(namn) ?? '', /Windows/, namn);
  assert.equal(tagningsnamn('Con'), 'con'); assert.match(namnfel(tagningsnamn('NUL')) ?? '', /Windows/, 'what he writes is said in his words, not saved');
  for (const bra of ['con-1', 'console', 'com10', 'lpt', 'aux-plats-4', 'nul-0', 'con-json']) assert.equal(namnfel(bra), null, bra);
  const t = tagningar(rot, {git: () => new Set()});
  for (const namn of ['con', 'nul', 'com1', 'lpt9']) assert.equal((await t.spara(namn, full(), true)).kod, 400, namn);
  assert.ok(!existsSync(path.join(rot, TAGNINGAR)) || readdirSync(path.join(rot, TAGNINGAR)).length === 0, 'nothing was written');
}));

test('a take carries what is shown, the free camera\'s own lens and a mark of every motion it played; the mark tells a motion made again', () => {
  const t = full();
  // the lens goes in the address with the view, so that the page opens the same picture; a camera of its own has its own lens
  assert.deepEqual(adressAv(t), {docka: 'grund', plats: '4', giv: 'lyft-grund-p4-danilo', kalla: 'danilo', utseende: 'nyckel', rygg: 'rod', kamera: 'fri', vy: '0.1000,1.2340,2.5000,0.0000,0.9000,-0.2000', lins: '3.029', ur: 'sida'});
  assert.equal(adressAv({...t, kamera: {namn: 'fri', vy: t.kamera.vy, lins: null, ur: 'spel'}}).lins, undefined, 'no lens of its own: the live table\'s');
  assert.equal(lasTagning({...t, kamera: {namn: 'fri', vy: null, lins: -2, ur: 'spel'}}).tagning!.kamera.lins, null, 'a lens that is no angle is none');
  // what is shown and the lens make another playing; the marks do not (the motion is the same by name: the page says when it was made again)
  assert.ok(!sammaUppspelning(t, {...t, synligt: {bord: true, stol: true, platser: false}}));
  assert.ok(!sammaUppspelning(t, {...t, kamera: {...t.kamera, lins: 48.58}}));
  assert.ok(sammaUppspelning(t, {...t, marken: {'lyft-grund-p4-danilo': 'ffffffffffffff'}}));
  assert.deepEqual(skillnader(t, {...t, kamera: {...t.kamera, lins: 48.58}, synligt: {bord: true, stol: true, platser: true}, andringar: []}), ['ändringarna', 'det som syns', 'kameran']);
  assert.deepEqual(skillnader(t, {...t, namn: 'x', titel: 'X', sparad: '', marken: null}), [], 'the name, when it was saved and the marks are not the playing');
  // a motion's mark: what the editor plays of it, not its words about itself, not how or from which files it was made, and not how its file is written
  const rorelse = {fps: 30, frameCount: 2, frames: [{R: {w: [0.1, 0.2, 0.3]}}, {R: {w: [0.1, 0.2, 0.31]}}], about: 'Dockan ger ett kort.',
    made: {tool: 'x', sources: {'standarden/table-live.ts': 'cc16493e888a'}, filter: 'Butterworth', times: {meet: 40}, kalla: {dealer: 'danilo'}}};
  const marke = rorelsensMarke(rorelse);
  assert.match(marke, /^[0-9a-f]{14}$/);
  assert.equal(rorelsensMarke(JSON.parse(JSON.stringify(rorelse, null, 2))), marke, 'the same motion, written another way');
  assert.equal(rorelsensMarke({...rorelse, about: 'Andra ord.'}), marke, 'only its words changed');
  assert.equal(rorelsensMarke({...rorelse, made: {...rorelse.made, sources: {'standarden/table-live.ts': '000000000000'}, filter: 'andra ord', tool: 'y'}}), marke,
    'made again from a changed source file or with other words about how, with the same numbers: the same motion to play');
  assert.notEqual(rorelsensMarke({...rorelse, frames: [rorelse.frames[0], {R: {w: [0.1, 0.2, 0.32]}}]}), marke, 'a hand 1 cm elsewhere in one frame');
  assert.notEqual(rorelsensMarke({...rorelse, made: {...rorelse.made, times: {meet: 41}}}), marke, 'the card changes hands a frame later: the parts are others');
  assert.notEqual(rorelsensMarke({...rorelse, made: {...rorelse.made, kalla: {dealer: 'frasse'}}}), marke, 'another source');
  // made again since the take was saved: said by name; a take older than the marks cannot tell
  const nu = {'lyft-grund-p4-danilo': marke};
  assert.deepEqual(gjordaOm({...t, marken: {'lyft-grund-p4-danilo': marke}}, nu), []);
  assert.deepEqual(gjordaOm(t, nu), ['lyft-grund-p4-danilo']);
  assert.deepEqual(gjordaOm({...t, marken: {}}, {...nu, 'lyft-grund-hem': 'abc'}), ['lyft-grund-p4-danilo', 'lyft-grund-hem'], 'a motion it has no mark for counts as made again');
  assert.equal(gjordaOm({...t, marken: null}, nu), null);
});

test('the free camera comes back as the picture he had: the camera it was dragged from (Uppifrån is not widened in a narrow window), and where it stood to a tenth of a millimetre', () => {
  const t = full();
  // dragged from above: the take and the address say so, and where it stands and looks to 0.1 mm (a close-up with a narrow lens moves 5 px for 0.5 mm)
  const topp: Tagning = {...t, kamera: {namn: 'fri', vy: [0.0433, 2.1601, -1.1973, 0.06, 0.061, -1.251], lins: 42, ur: 'topp'}};
  assert.deepEqual(lasTagning(JSON.parse(somText(topp))).tagning!.kamera, topp.kamera);
  assert.deepEqual([adressAv(topp).ur, adressAv(topp).vy, adressAv(topp).lins], ['topp', '0.0433,2.1601,-1.1973,0.0600,0.0610,-1.2510', '42.000']);
  assert.equal(adressAv({...t, kamera: {...t.kamera, ur: 'spel'}}).ur, undefined, 'from the live table\'s camera: the address is as it always was');
  assert.deepEqual(skillnader(t, topp), ['kameran']);
  assert.deepEqual(skillnader(t, {...t, kamera: {...t.kamera, ur: 'topp'}}), ['kameran'], 'the same place and lens from above is another picture in the window');
  // a free camera that does not say where it came from (a take of the first form, a hand-written one) came from the live table's, as it always opened; a named camera has none
  for (const ur of [undefined, null, 'drönare', 'fri']) assert.equal(lasTagning({...t, kamera: {namn: 'fri', vy: t.kamera.vy, lins: null, ur}}).tagning!.kamera.ur, 'spel', String(ur));
  assert.equal(lasTagning({...t, kamera: {namn: 'plats2', vy: null, lins: null, ur: 'topp'}}).tagning!.kamera.ur, null);
  assert.equal(lasTagning({...t, kamera: {namn: 'fri', vy: t.kamera.vy, lins: null, ur: 'plats4'}}).tagning!.kamera.ur, 'spel', 'plats4 is the live table\'s camera');
});

test('what lies on top of the motion is said in his words without a take, the same words and order as what differs between two takes', () => {
  const t = full(), inget = {andringar: [], fart: null, uttryck: {hallet: null, lagda: []}, liv: null};
  assert.deepEqual(ovanpa(inget), []);
  assert.deepEqual(ovanpa(t), ['ändringarna', 'farten', 'uttrycken', 'de små egna rörelserna']);
  assert.deepEqual(ovanpa({...inget, fart: [1, 1.5]}), ['farten']);
  assert.deepEqual(ovanpa({...inget, uttryck: {hallet: {namn: 'leende', styrka: 1}, lagda: []}}), ['uttrycken']);
  assert.deepEqual(skillnader({...t, ...inget}, t), ovanpa(t));
  // (it reads only what lies on top: what plays is not asked for, so a sequence longer than a take holds still has its changes told)
  assert.deepEqual(ovanpa({...inget, andringar: t.andringar}), ['ändringarna']);
});

test('a take saved before the second form (without what is shown, the lens and the marks) opens as it opened before, and is saved in the new form', () => medRot(async rot => {
  const t = lasTagning(gammal()).tagning!;
  assert.equal(VERSION, 2);
  assert.deepEqual([t.version, t.synligt, t.kamera, t.marken, t.andringar.length, t.sparad], [2, {bord: true, stol: true, platser: true}, {namn: 'fri', vy: [-21.33, 4.841, -11.722, 0, -0.15, -1.408], lins: null, ur: 'spel'}, null, 1, '2026-11-29T10:00:00.000Z']);
  assert.deepEqual([adressAv(t).lins, adressAv(t).ur], [undefined, undefined], 'its free camera opens with the live table\'s lens and picture, as it always did');
  // on the server: listed, opened, and saved again in the new form against the version it read
  const tg = tagningar(rot, {git: () => new Set(), klocka: () => new Date('2026-11-30T15:00:00Z')});
  mkdirSync(path.join(rot, TAGNINGAR), {recursive: true}); writeFileSync(path.join(rot, TAGNINGAR, 'gammal.json'), JSON.stringify(gammal(), null, 1));
  assert.deepEqual(data<{tagningar: {namn: string}[]; trasiga: string[]}>(await tg.lista()).tagningar.map(x => x.namn), ['gammal']);
  const oppnad = data<{tagning: Tagning}>(await tg.las('gammal')).tagning;
  assert.deepEqual(oppnad, {...t, namn: 'gammal'});
  const igen = await tg.spara('gammal', {...oppnad, marken: {'lyft-grund-p4-danilo': '00000000000abc'}}, false);
  assert.equal(igen.kod, 200, JSON.stringify(igen));
  assert.equal(JSON.parse(readFileSync(path.join(rot, TAGNINGAR, 'gammal.json'), 'utf8')).version, 2);
}));

test('a take opens the motions it names, not the collection\'s default, and says in plain words when a doll or a motion is gone', () => {
  const t = full();
  assert.deepEqual(adressAv(t), {docka: 'grund', plats: '4', giv: 'lyft-grund-p4-danilo', kalla: 'danilo', utseende: 'nyckel', rygg: 'rod', kamera: 'fri', vy: '0.1000,1.2340,2.5000,0.0000,0.9000,-0.2000', lins: '3.029', ur: 'sida'});
  // a later card is two motions played as a sequence, by their names after lyft-<docka>-; a seat's camera has no view
  const kort3: Tagning = {...t, spelas: {rorelser: ['lyft-grund-till-bytet-danilo', 'lyft-grund-bytet-p4c3-danilo'], sekvens: true, plats: 4, kort: 3, kalla: null}, utseende: {nyckel: false, rygg: null}, kamera: {namn: 'plats7', vy: null, lins: null, ur: null}};
  assert.deepEqual(adressAv(kort3), {docka: 'grund', plats: '4', sekvens: 'till-bytet-danilo,bytet-p4c3-danilo', kamera: 'plats7'});
  const finns = new Set(['lyft-grund-p4-danilo', 'lyft-grund-till-bytet-danilo']), ord = (n: string) => n === 'lyft-grund-bytet-p4c3-danilo' ? 'tredje kortet från handbytet till plats 4 (Danilo)' : n;
  assert.equal(saknade(t, ['grund', 'viktor'], finns), null);
  assert.equal(saknade(kort3, ['grund'], finns, ord), 'Tagningen ”Bekymrad plats 4” spelar tredje kortet från handbytet till plats 4 (Danilo), som inte finns längre. Inget visas i stället.');
  assert.equal(saknade({...t, docka: 'anna'}, ['grund', 'viktor'], finns), 'Tagningen ”Bekymrad plats 4” är gjord med dockan Anna, som inte finns längre. Inget visas i stället.');
  // the same playing whatever it is called and whenever it was saved; another camera is another take
  assert.ok(sammaUppspelning(t, {...t, namn: 'annat', titel: 'Annat', sparad: ''}));
  assert.ok(!sammaUppspelning(t, {...t, kamera: {namn: 'plats1', vy: null, lins: null, ur: null}}));
  assert.ok(!sammaUppspelning(t, {...t, uttryck: {...t.uttryck, hallet: null}}));
});

test('every film carries the take\'s name and the camera in its name, within what the server takes', () => {
  const o = {rorelse: 'live-lyft-grund-p4-danilo', del: 'hela', docka: 'grund', nyckel: false};
  assert.equal(filmnamn({...o, tagning: null, kamera: 'kameran'}), 'live-lyft-grund-p4-danilo-hela-kameran-grund', 'without a saved take: the motion, as before');
  assert.equal(filmnamn({...o, tagning: 'bekymrad-plats-4', kamera: 'plats-3'}), 'tagning-bekymrad-plats-4-hela-plats-3-grund');
  assert.equal(filmnamn({...o, tagning: 'bekymrad-plats-4', kamera: 'plats-3', nyckel: true}), 'tagning-bekymrad-plats-4-hela-plats-3-grund-nyckel');
  assert.equal(filmnamn({...o, tagning: 'bekymrad-plats-4', eget: 'mitt-eget', kamera: 'fri'}), 'mitt-eget-fri-grund', 'a tool\'s own name stands');
  const namn = [1, 2, 3, 4, 5, 6, 7].map(p => filmnamn({...o, tagning: 'x'.repeat(NAMN_MEST), del: 'kort-7-till-plats-7-danilo-insatt', kamera: `plats-${p}`, docka: 'viktor', nyckel: true}));
  assert.equal(new Set(namn).size, 7, 'seven cameras, seven films');
  for (const n of namn) assert.ok(n.length <= 120 && /^[a-z0-9][a-z0-9-]*$/.test(n), n);
  // a long sequence is shortened with a mark of the whole, so two long names never become one
  const lang = (sist: string) => filmnamn({...o, tagning: null, rorelse: `live-sekvens-${'vantan-danilo-1-till-skon-p1-danilo-p2-danilo-p3-danilo-p4-danilo-p5-danilo-p6-danilo-'}${sist}`, kamera: 'kameran'});
  assert.ok(lang('p7-frasse').length <= 120); assert.notEqual(lang('p7-frasse'), lang('p7-danilo'));
});

test('the server\'s routes for takes: save, open, list, save again, and a new take never writes over another by mistake', () => medRot(async rot => {
  let nu = new Date('2026-11-30T12:00:00Z'); const t = tagningar(rot, {klocka: () => nu, git: () => new Set()});
  assert.deepEqual(data(await t.lista()), {version: VERSION, tagningar: [], filmer: [], trasiga: []}, 'no folder yet: an empty list, no error, and the form this server writes (a page newer than its server sees it)');
  const forsta = await t.spara('bekymrad-plats-4', {...full(), namn: '', sparad: ''}, true);
  assert.equal(forsta.kod, 200);
  const fil = path.join(rot, TAGNINGAR, 'bekymrad-plats-4.json');
  assert.deepEqual(lasTagning(JSON.parse(readFileSync(fil, 'utf8'))).tagning, {...full(), sparad: '2026-11-30T12:00:00.000Z'}, 'the file is the take, with its name and when it was saved');
  assert.deepEqual(readdirSync(path.join(rot, TAGNINGAR)), ['bekymrad-plats-4.json'], 'nothing temporary is left');
  assert.deepEqual(data<{tagning: Tagning}>(await t.las('bekymrad-plats-4')).tagning, {...full(), sparad: '2026-11-30T12:00:00.000Z'});
  // a new take with a name that exists is refused and nothing changes, and the answer says which version lies there;
  // saved again without `ny` against that version (its `sparad`), it is written over
  const krock = await t.spara('bekymrad-plats-4', {...full(), titel: 'En annan'}, true);
  assert.equal(krock.kod, 409); assert.match(data<{fel: string}>(krock).fel, /finns redan en tagning som heter En annan/);
  assert.equal(data<{sparad: string}>(krock).sparad, '2026-11-30T12:00:00.000Z');
  assert.equal(data<{tagning: Tagning}>(await t.las('bekymrad-plats-4')).tagning.titel, 'Bekymrad plats 4');
  nu = new Date('2026-11-30T13:00:00Z');
  const om = await t.spara('bekymrad-plats-4', {...full(), liv: null, sparad: data<{sparad: string}>(krock).sparad}, false);
  assert.equal(om.kod, 200); assert.deepEqual([data<{tagning: Tagning}>(om).tagning.liv, data<{tagning: Tagning}>(om).tagning.sparad], [null, '2026-11-30T13:00:00.000Z']);
  await t.spara('annan', {...full(), titel: 'Annan', docka: 'viktor', spelas: {rorelser: ['lyft-viktor-p2-danilo'], sekvens: false, plats: 2, kort: 1, kalla: null}}, true);
  assert.deepEqual(data<{tagningar: unknown[]}>(await t.lista()).tagningar, [{namn: 'annan', titel: 'Annan', docka: 'viktor', sparad: '2026-11-30T13:00:00.000Z', fast: false}, {namn: 'bekymrad-plats-4', titel: 'Bekymrad plats 4', docka: 'grund', sparad: '2026-11-30T13:00:00.000Z', fast: false}]);
  // what does not hold is never written, and a name that is no name reaches no file
  for (const [namn, varde, kod] of [['ny', {...full(), version: 9}, 400], ['ny', 'text', 400], ['../ny', full(), 400], ['Ny', full(), 400], ['a.json', full(), 400]] as const) assert.equal((await t.spara(namn, varde, true)).kod, kod, namn);
  assert.deepEqual(readdirSync(path.join(rot, TAGNINGAR)).sort(), ['annan.json', 'bekymrad-plats-4.json']);
  assert.equal((await t.las('finns-inte')).kod, 404); assert.equal((await t.las('../server')).kod, 400);
  // a file someone broke by hand is said, and does not take the list down
  writeFileSync(path.join(rot, TAGNINGAR, 'trasig.json'), '{"version": 1');
  const lista = data<{tagningar: {namn: string}[]; trasiga: string[]}>(await t.lista());
  assert.deepEqual([lista.tagningar.map(x => x.namn), lista.trasiga.length], [['annan', 'bekymrad-plats-4'], 1]);
  assert.equal((await t.las('trasig')).kod, 500); assert.match((await t.las('trasig')).text ?? '', /går inte att läsa/);
}));

test('two saves of one new name at the same moment (two tabs): one is saved, the other is told, every time', () => medRot(async rot => {
  const t = tagningar(rot, {git: () => new Set()});
  for (let i = 0; i < 10; i++) {
    const namn = `samtidig-${i}`, [a, b] = await Promise.all([t.spara(namn, {...full(), titel: 'A'}, true), t.spara(namn, {...full(), titel: 'B'}, true)]);
    assert.deepEqual([a.kod, b.kod].sort(), [200, 409], `round ${i}: ${a.kod} and ${b.kod}`);
    const vann = a.kod === 200 ? 'A' : 'B';
    assert.equal(data<{tagning: Tagning}>(await t.las(namn)).tagning.titel, vann, 'the one that was saved is the one that lies there');
  }
}));

test('an older tab never writes over a newer take without being told: a save goes against the version the tab opened', () => medRot(async rot => {
  let nu = new Date('2026-11-30T12:00:00Z'); const t = tagningar(rot, {klocka: () => nu, git: () => new Set()});
  const forsta = data<{tagning: Tagning}>(await t.spara('fem', {...full(), andringar: [full().andringar[0]]}, true)).tagning;
  // two tabs open the same take; tab B saves first (the left hand), then tab A, which still has the first version (the gaze)
  const iFlikA = data<{tagning: Tagning}>(await t.las('fem')).tagning, iFlikB = data<{tagning: Tagning}>(await t.las('fem')).tagning;
  assert.equal(iFlikA.sparad, forsta.sparad);
  nu = new Date('2026-11-30T12:05:00Z');
  const vanster = {id: 'v1', tid: 0.5, led: 'vansterHand' as const, flytt: [0, 0.03, 0] as [number, number, number], vrid: null, varar: 0.4}, blick = {...vanster, id: 'b1', tid: 2, led: 'blick' as const};
  const b = await t.spara('fem', {...iFlikB, andringar: [...iFlikB.andringar, vanster]}, false);
  assert.equal(b.kod, 200);
  nu = new Date('2026-11-30T12:06:00Z');
  const a = await t.spara('fem', {...iFlikA, andringar: [...iFlikA.andringar, blick]}, false);
  assert.equal(a.kod, 409, 'the older tab is told');
  assert.match(data<{fel: string}>(a).fel, /sparats igen/);
  assert.equal(data<{sparad: string}>(a).sparad, data<{tagning: Tagning}>(b).tagning.sparad, 'and told which version lies there now');
  assert.deepEqual(data<{tagning: Tagning}>(await t.las('fem')).tagning.andringar.map(x => x.led), ['hogerHand', 'vansterHand'], 'tab B\'s take is as it saved it');
  // when he presses again (he has been told), tab A's take is written over the version he was told about
  const igen = await t.spara('fem', {...iFlikA, andringar: [...iFlikA.andringar, blick], sparad: data<{sparad: string}>(a).sparad}, false);
  assert.equal(igen.kod, 200);
  assert.deepEqual(data<{tagning: Tagning}>(await t.las('fem')).tagning.andringar.map(x => x.led), ['hogerHand', 'blick']);
  // a take taken away in another tab is not made again by a save of the old one without a word; pressed again, it is saved as new
  await t.taBort('fem');
  const borta = await t.spara('fem', data<{tagning: Tagning}>(igen).tagning, false);
  assert.deepEqual([borta.kod, data<{sparad: null}>(borta).sparad], [409, null]); assert.match(data<{fel: string}>(borta).fel, /tagits bort/);
  assert.equal((await t.spara('fem', data<{tagning: Tagning}>(igen).tagning, true)).kod, 200);
  // two tabs that save against the same version at the same moment: one is saved, the other is told
  const bas = data<{tagning: Tagning}>(await t.las('fem')).tagning, [x, y] = await Promise.all([t.spara('fem', {...bas, titel: 'X'}, false), t.spara('fem', {...bas, titel: 'Y'}, false)]);
  assert.deepEqual([x.kod, y.kod].sort(), [200, 409]);
  // a save never has the same time as the version it replaces, also with a clock that stands still: the time is the version
  const stilla = data<{tagning: Tagning}>(await t.las('fem')).tagning, efter = data<{tagning: Tagning}>(await t.spara('fem', {...stilla, liv: null}, false)).tagning;
  assert.ok(efter.sparad > stilla.sparad, `${efter.sparad} after ${stilla.sparad}`);
}));

test('taking a take away goes the storage\'s way, with a receipt; one that stands fast (Git has it) is neither written over nor taken away', () => medRot(async rot => {
  // the takes' folder is a place in the storage's map, where a take is a thing that can be deleted, one at a time
  assert.equal(platsFor(`${TAGNINGAR}bekymrad.json`)?.plats.id, 'tagningar');
  const plats = PLATSER.find(p => p.id === 'tagningar')!;
  assert.deepEqual([`${plats.mapp}/`, plats.git, plats.radera, plats.gratis, plats.ignore], [TAGNINGAR, false, 'ja', false, null], 'made by hand: not free to make again; Git may hold them');
  const fasta = new Set<string>(), t = tagningar(rot, {git: () => fasta});
  // (a motion beside: the takes never touch the motions)
  mkdirSync(path.join(rot, 'dockan/rorelser'), {recursive: true}); writeFileSync(path.join(rot, 'dockan/rorelser/lyft-grund-p4-danilo.json'), '{"frames":[]}');
  await t.spara('min', {...full(), titel: 'Min'}, true); await t.spara('fast', {...full(), titel: 'Fast'}, true);
  fasta.add(`${TAGNINGAR}fast.json`);
  const text = readFileSync(path.join(rot, TAGNINGAR, 'fast.json'), 'utf8');
  const over = await t.spara('fast', {...full(), titel: 'Ändrad'}, false);
  assert.equal(over.kod, 423); assert.match(over.text ?? '', /står fast/); assert.match(over.text ?? '', /annat namn/);
  const bort = await t.taBort('fast');
  assert.equal(bort.kod, 423); assert.match(bort.text ?? '', /står fast/);
  assert.equal(readFileSync(path.join(rot, TAGNINGAR, 'fast.json'), 'utf8'), text, 'the one that stands fast is as it was');
  assert.deepEqual(data<{tagningar: {namn: string; fast: boolean}[]}>(await t.lista()).tagningar.map(x => [x.namn, x.fast]), [['fast', true], ['min', false]]);
  // his own goes, for good, and the receipt says it was the page
  const borta = await t.taBort('min');
  assert.equal(borta.kod, 200, borta.text);
  assert.ok(!existsSync(path.join(rot, TAGNINGAR, 'min.json')));
  const kvitton = readdirSync(path.join(rot, '.runtime/cleanup')).map(f => JSON.parse(readFileSync(path.join(rot, '.runtime/cleanup', f), 'utf8')) as {vem: string; raderat: string[]});
  assert.deepEqual(kvitton.map(k => [k.vem, k.raderat]), [[VEM_RADERAR, [`${TAGNINGAR}min.json`]]]);
  assert.equal((await t.taBort('min')).kod, 404, 'gone is gone');
  assert.equal((await t.taBort('../rorelser/lyft-grund-p4-danilo')).kod, 400);
  assert.equal(readFileSync(path.join(rot, 'dockan/rorelser/lyft-grund-p4-danilo.json'), 'utf8'), '{"frames":[]}', 'the motion is untouched');
}));

/** I stället för FFmpeg: det som kommer på ingången skrivs som det är till den tillfälliga filen. */
const kopiera: Gor = temp => spawn(process.execPath, ['-e', 'process.stdin.pipe(require("node:fs").createWriteStream(process.argv[1]))', temp], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true});

test('beside every film lies the take as it was when the film was made, so the film can be made again from another camera after the take has changed', () => medRot(async rot => {
  const rec = inspelningar(rot, {gor: kopiera, klocka: () => Date.parse('2026-11-30T14:00:00Z')}), t = tagningar(rot, {git: () => new Set()});
  await t.spara('bekymrad-plats-4', full(), true);
  const sparad = data<{tagning: Tagning}>(await t.las('bekymrad-plats-4')).tagning;
  const filmer = [3, 5].map(p => filmnamn({tagning: 'bekymrad-plats-4', rorelse: 'live-lyft-grund-p4-danilo', del: 'hela', kamera: `plats-${p}`, docka: 'grund', nyckel: true}));
  for (const [i, film] of filmer.entries()) {
    const start = await rec.start(film, 30, {...sparad, kamera: {namn: `plats${[3, 5][i]}`, vy: null}});
    assert.equal(start.kod, 200, start.text);
    const id = data<{id: string}>(start).id; await rec.ruta(id, Buffer.from('bild')); assert.equal((await rec.klar(id)).kod, 200);
  }
  const mapp = path.join(rot, 'dockan/inspelningar');
  assert.deepEqual(readdirSync(mapp).sort(), filmer.flatMap(f => [`${f}.mp4`, `${f}${BREDVID}`]).sort(), 'a film and its take, the same name before the first dot: one thing in the storage\'s map');
  // the take changes after the films were made: the film's own take is still what it was, with the film's camera
  assert.equal((await t.spara('bekymrad-plats-4', {...full(), uttryck: {hallet: null, lagda: []}, andringar: [], sparad: sparad.sparad}, false)).kod, 200);
  const filmens = data<{tagning: Tagning}>(await t.filmens(filmer[0])).tagning;
  assert.deepEqual(filmens, {...sparad, kamera: {namn: 'plats3', vy: null, lins: null, ur: null}, sparad: '2026-11-30T14:00:00.000Z'}, 'with the camera of the film, and when the film was made');
  assert.ok(sammaUppspelning({...filmens, kamera: sparad.kamera}, sparad), 'everything but the camera is the take as it was');
  assert.deepEqual(data<{filmer: {film: string; titel: string; kamera: string}[]}>(await t.lista()).filmer.map(f => [f.film, f.titel, f.kamera]).sort(), filmer.map((f, i) => [f, 'Bekymrad plats 4', `plats${[3, 5][i]}`]).sort());
  // a film is never started with a take that does not hold, and a film made without one takes away the old one beside it
  assert.equal((await rec.start(filmer[0], 30, {version: 1})).kod, 400);
  const utan = await rec.start(filmer[0], 30); await rec.ruta(data<{id: string}>(utan).id, Buffer.from('ny')); await rec.klar(data<{id: string}>(utan).id);
  assert.ok(!existsSync(path.join(mapp, `${filmer[0]}${BREDVID}`)) && existsSync(path.join(mapp, `${filmer[0]}.mp4`)));
  assert.equal((await t.filmens(filmer[0])).kod, 404); assert.equal((await t.filmens('../tagningar/bekymrad-plats-4')).kod, 400);
}));

test('listan ger varje inspelning rörelsens namn och hittar provets faktiska tagning efter ett namnbyte', async () => medRot(async rot => {
  const film = path.join(rot,'dockan/inspelningar'), prov = path.join(rot,'domen/prov/insamlingen'), original = path.join(prov,'original');
  mkdirSync(film,{recursive:true}); mkdirSync(original,{recursive:true});
  const t = tagningar(rot,{git:() => new Set()});
  const tag = {...full(), marken:{'lyft-grund-kort-in':'46c4ad241899cf'}, titel:'', namn:'', sparad:'2026-11-29T11:19:00.000Z',
    spelas:{rorelser:['lyft-grund-kort-in'],sekvens:false,plats:null,kort:null,kalla:null,bordskort:['D.C1','P7.C2']},docka:'grund'};
  assert.equal(lasTagning(JSON.parse(JSON.stringify(tag))).fel,null);
  writeFileSync(path.join(rot,'dockan/rorelsekatalog.json'), JSON.stringify({rorelser:[{namn:'Korten in i lådan',lyfta:['lyft-grund-kort-in']}]}));
  for (let n=0;n<41;n++) {
    writeFileSync(path.join(film,`kort-${n}.mp4`),`klipp-${n}`);
    writeFileSync(path.join(film,`kort-${n}${BREDVID}`), JSON.stringify(tag));
  }
  writeFileSync(path.join(film,'utan-video'+BREDVID), JSON.stringify(tag));
  writeFileSync(path.join(prov,'11-fyra-kort.mp4'),'klipp-41');
  writeFileSync(path.join(original,'tidigare-namn.mp4'),'klipp-41');
  writeFileSync(path.join(original,'tidigare-namn'+BREDVID),JSON.stringify(tag));
  writeFileSync(path.join(prov,'annat.mp4'),'annat-41');
  writeFileSync(path.join(prov,'proof.json'),JSON.stringify({labels:{'11-fyra-kort.mp4':'Fyra kort till lådan'}}));
  const {filmer} = data<{filmer:{film:string;titel:string;gjord:string;bordskort:string[];prov?:{id:string;fil:string}}[]}>(await t.lista());
  assert.equal(filmer.length,42);
  assert.equal(filmer.find(f => f.film==='kort-40')?.titel,'Korten in i lådan');
  const kopian=filmer.find(f => f.prov);
  assert.ok(kopian); assert.equal(kopian.titel,'Fyra kort till lådan');
  assert.equal(kopian.gjord,tag.sparad); assert.deepEqual(kopian.prov,{id:'insamlingen',fil:'11-fyra-kort.mp4'});
  assert.deepEqual(kopian.bordskort,['D.C1','P7.C2']);
  assert.deepEqual(data<{tagning:Tagning}>(await t.filmens(kopian.film)).tagning.spelas,tag.spelas);
  writeFileSync(path.join(original,'omtvistat.mp4'),'klipp-41');
  writeFileSync(path.join(original,'omtvistat'+BREDVID),JSON.stringify({...tag,titel:'En annan version'}));
  assert.equal((await t.filmens(kopian.film)).kod,404);
}));


test('ett länkat original utanför provet lämnar varken tagningen eller en öppningsadress', async () => medRot(async rot => {
  const prov = path.join(rot, 'domen/prov/insamlingen'), utom = path.join(rot, 'utanfors');
  mkdirSync(prov, {recursive:true}); mkdirSync(utom);
  writeFileSync(path.join(prov, 'kort.mp4'), 'klipp');
  writeFileSync(path.join(utom, 'kort' + BREDVID), JSON.stringify(full()));
  symlinkSync(utom, path.join(prov, 'original'), 'junction');
  const t = tagningar(rot, {git: () => new Set()});
  assert.deepEqual(data<{filmer: unknown[]}>(await t.lista()).filmer, []);
}));
