// Skyddar: kontraktet mellan filmregistret och scenens uppspelning – klippen som skärs ur originalen (filmen/klipp.ts).
// Filnamnet (radens id med snedstreck som två bindestreck, stegen efter snittet och det sista stegets ändelse) och nyckeln
// (originalets sha256, rutorna, bildtakten, stegen och skärningens version); att en färdig fil med rätt nyckel lämnas och en
// med fel nyckel, eller utan nyckel, görs om; att en rad vars efterarbete eller variant saknar verktyg står i "inte" med
// skälet och inget görs; att två anrop samtidigt gör ett klipp en gång och inte lämnar någon halv fil; att spellistan inte
// skrivs när en del saknas, och att den har den form scenen läser (scenen/spellista.ts).
// Behöver varken FFmpeg eller media: registret och originalen är påhittade i en tillfällig mapp, och skärningen är utbytt
// mot en som skriver en liten fil och räknar anropen.
//   node --test filmen/tester/klipp.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {SKARNING, duger, filnamn, forbered, laget, nyckel, spellista, type Efterarbete, type Skar} from '../klipp.ts';

const PERSON = 'viktor-berg', KAMERA = 'plats4', MAPP = `filmen/klipp/${PERSON}/${KAMERA}`;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const ORIGINALET = Buffer.from('ett påhittat original, inga riktiga rutor'), ANDRA = Buffer.from('ett annat påhittat original');
const bord = {paFilten: [], iHanden: 0, iSlasken: 0};
const klipp = (id: string, skrivs: string, original: string, rutor: [number, number], extra: object = {}) =>
  ({slag: 'klipp', id, skrivs, korten: 'i bilden', fore: bord, efter: bord, original, rutor, fps: 24, dockrutor: [0, 10], dockfps: 30,
    rorelse: 'lyft-viktor-till-skon', marke: '0123456789abcd', ...extra});
const original = (id: string, innehall: Buffer) =>
  ({slag: 'original', id, fil: `filmen/bibliotek/${PERSON}/${KAMERA}/${id}.mp4`, sha256: sha(innehall), order: id, krediter: 1, fps: 24});
const RADER = [
  original('runda', ORIGINALET), original('borta', ANDRA), original('annat', ANDRA),
  klipp('runda/01-till-skon', 'REDO A1>A2.3', 'runda', [0, 25]),
  klipp('runda/02-giv', 'GIV A2.3>A2M>A3P4C1', 'runda', [25, 48]),
  klipp('runda/03-slask', 'TILLBAKA A3P4C1>A2.3', 'runda', [48, 70], {efterarbete: {namn: 'tom-slask', version: 1}}),
  klipp('borta/01-vila', 'VILA A1V>A1', 'borta', [0, 30]),
  klipp('annat/01-vila', 'VILA A1V>A1', 'annat', [0, 30]),
];

/** En sandlåda: ett register och originalen (borta saknas på disken; annat har fel innehåll), och en skärning som räknar. */
function sandlada(t: {after: (f: () => void) => void}) {
  const rot = mkdtempSync(path.join(tmpdir(), 'klipp-'));
  t.after(() => rmSync(rot, {recursive: true, force: true}));
  mkdirSync(path.join(rot, `filmen/bibliotek/${PERSON}/${KAMERA}`), {recursive: true});
  writeFileSync(path.join(rot, `filmen/bibliotek/${PERSON}/${KAMERA}.json`), JSON.stringify({rader: RADER}));
  writeFileSync(path.join(rot, `filmen/bibliotek/${PERSON}/${KAMERA}/runda.mp4`), ORIGINALET);
  writeFileSync(path.join(rot, `filmen/bibliotek/${PERSON}/${KAMERA}/annat.mp4`), Buffer.from('inte det registret säger'));
  const skurna: string[] = [];
  const skar: Skar = async ({original: o, rutor, fps, ut}) => {
    skurna.push(`${path.basename(o)} ${rutor.join('-')}`);
    await new Promise(r => setTimeout(r, 20));
    writeFileSync(ut, `snitt ${rutor.join('-')} ${fps}`);
    return {rutor: rutor[1] - rutor[0] + 1, bild: [1280, 720]};
  };
  const fil = (namn: string) => path.join(rot, MAPP, namn);
  return {rot, skar, skurna, fil};
}

test('the file name is the row id with the slash as two hyphens, then each step after the cut and the last step\'s ending', () => {
  assert.equal(filnamn('runda56-1191-1741/037-till-skon'), 'runda56-1191-1741--037-till-skon.mp4');
  assert.equal(filnamn('beslut/01-peka', [{namn: 'tom-slask', version: 1}], 'mp4'), 'beslut--01-peka.tom-slask-1.mp4');
  assert.equal(filnamn('beslut/01-peka', [{namn: 'tom-slask', version: 1}, {namn: 'utskuren', version: 2}], 'webm'), 'beslut--01-peka.tom-slask-1.utskuren-2.webm');
  // Scenen lämnar bara ut sådana namn (scenen/spellista.ts KLIPP_NAMN): små bokstäver, siffror, punkt och bindestreck.
  for (const n of ['runda56-1191-1741--037-till-skon.mp4', 'beslut--01-peka.tom-slask-1.utskuren-2.webm']) assert.match(n, /^[a-z0-9][a-z0-9._-]*\.(?:webm|mp4)$/);
});

test('the key is the original\'s sha256, the frames, the frame rate, the steps and the cut\'s version, and nothing else', () => {
  const rad = {rutor: [10, 20] as [number, number], fps: 24};
  const n = nyckel(rad, 'a'.repeat(64));
  assert.deepEqual(n, {skarning: SKARNING, original: 'a'.repeat(64), rutor: [10, 20], fps: 24, efterarbete: []});
  const blev = {rutor: 11, bild: [1280, 720]};
  const text = (x: object) => JSON.stringify({...x, blev});
  assert.deepEqual(duger(text(n), n), blev);
  for (const annan of [nyckel(rad, 'b'.repeat(64)), nyckel({...rad, rutor: [10, 21]}, 'a'.repeat(64)), nyckel({...rad, fps: 30}, 'a'.repeat(64)),
    nyckel(rad, 'a'.repeat(64), [{namn: 'tom-slask', version: 1}]), {...n, skarning: SKARNING + 1}]) assert.equal(duger(text(annan), n), null);
  assert.equal(duger(text(nyckel(rad, 'a'.repeat(64), [{namn: 'tom-slask', version: 2}])), nyckel(rad, 'a'.repeat(64), [{namn: 'tom-slask', version: 1}])), null);
  assert.equal(duger(null, n), null);
  assert.equal(duger('inte json', n), null);
  assert.equal(duger(JSON.stringify(n), n), null, 'a key without what the file became is no key');
});

test('a finished file with the right key is left as it is; a wrong key, a missing key or a missing file makes it again', async (t) => {
  const {rot, skar, skurna, fil} = sandlada(t);
  const forst = await forbered(PERSON, KAMERA, ['runda/01-till-skon', 'runda/02-giv'], {rot, skar});
  assert.deepEqual(forst.inte, []);
  assert.deepEqual(forst.klara.map(k => [k.id, k.fil, k.gjord, k.rutor]), [
    ['runda/01-till-skon', 'runda--01-till-skon.mp4', true, 26], ['runda/02-giv', 'runda--02-giv.mp4', true, 24]]);
  assert.deepEqual(skurna, ['runda.mp4 0-25', 'runda.mp4 25-48']);
  const nyckelText = readFileSync(fil('runda--01-till-skon.mp4.nyckel'), 'utf8');
  assert.deepEqual(JSON.parse(nyckelText), {skarning: SKARNING, original: sha(ORIGINALET), rutor: [0, 25], fps: 24, efterarbete: [], blev: {rutor: 26, bild: [1280, 720]}});

  const igen = await forbered(PERSON, KAMERA, ['runda/01-till-skon', 'runda/02-giv'], {rot, skar});
  assert.deepEqual(igen.klara.map(k => k.gjord), [false, false]);
  assert.equal(skurna.length, 2, 'nothing is cut again');

  // En nyckel från en äldre skärning, en som saknas, och ett klipp som saknas: de görs om, och bara de.
  writeFileSync(fil('runda--01-till-skon.mp4.nyckel'), nyckelText.replace(`"skarning":${SKARNING}`, `"skarning":${SKARNING - 1}`));
  rmSync(fil('runda--02-giv.mp4.nyckel'));
  const tredje = await forbered(PERSON, KAMERA, ['runda/01-till-skon', 'runda/02-giv'], {rot, skar});
  assert.deepEqual(tredje.klara.map(k => k.gjord), [true, true]);
  assert.equal(readFileSync(fil('runda--01-till-skon.mp4.nyckel'), 'utf8'), nyckelText);
  rmSync(fil('runda--01-till-skon.mp4'));
  assert.deepEqual((await forbered(PERSON, KAMERA, ['runda/01-till-skon'], {rot, skar})).klara.map(k => k.gjord), [true]);
  assert.equal(skurna.length, 5);
});

test('a row whose after-work or variant has no tool is in "inte" with the reason, and nothing is made for it', async (t) => {
  const {rot, skar, skurna} = sandlada(t);
  const svar = await forbered(PERSON, KAMERA, ['runda/03-slask', 'runda/01-till-skon', 'finns/inte', 'borta/01-vila', 'annat/01-vila', 'runda'], {rot, skar, efterarbeten: {}});
  assert.deepEqual(svar.klara.map(k => k.id), ['runda/01-till-skon']);
  const varfor = Object.fromEntries(svar.inte.map(x => [x.id, x.varfor]));
  assert.match(varfor['runda/03-slask'], /efterarbetet tom-slask version 1 har inget verktyg/);
  assert.match(varfor['finns/inte'], /finns inte i registret/);
  assert.match(varfor['borta/01-vila'], /originalet borta saknas på disken/);
  assert.match(varfor['annat/01-vila'], /sha256 skiljer/);
  assert.match(varfor.runda, /inget klipp/);
  assert.deepEqual(skurna, ['runda.mp4 0-25'], 'only the row that can be made is cut');

  // En variant som bes om utan verktyg: varje rad säger det, och inget görs.
  const variant = await forbered(PERSON, KAMERA, ['runda/01-till-skon', 'runda/02-giv'], {rot, skar, efterarbeten: {}, variant: 'finns-inte'});
  assert.deepEqual(variant.klara, []);
  assert.deepEqual(variant.inte.map(x => x.varfor), ['varianten finns-inte har inget verktyg ännu (EFTERARBETEN i filmen/klipp.ts)', 'varianten finns-inte har inget verktyg ännu (EFTERARBETEN i filmen/klipp.ts)']);
  assert.equal(skurna.length, 1);
  // Ett verktyg med en annan version än radens gör inte raden.
  const fel = await forbered(PERSON, KAMERA, ['runda/03-slask'], {rot, skar, efterarbeten: {'tom-slask': {version: 2, andelse: 'mp4', gor: async () => { throw new Error('körs inte'); }}}});
  assert.match(fel.inte[0].varfor, /tom-slask är version 2, raden säger version 1/);
});

test('with its tools the steps are made in order, each a file with its own key: the cut, the row\'s after-work, the variant', async (t) => {
  const {rot, skar, skurna, fil} = sandlada(t);
  const gjort: string[] = [];
  const steg = (namn: string, andelse: 'mp4' | 'webm'): Efterarbete => ({version: 1, andelse, gor: async ({klipp: fore, ut, rad}) => {
    gjort.push(`${namn} ur ${path.basename(fore)}`);
    writeFileSync(ut, `${namn} av ${readFileSync(fore, 'utf8')}`);
    return {rutor: rad.rutor[1] - rad.rutor[0] + 1, bild: [640, 360]};
  }});
  const efterarbeten = {'tom-slask': steg('tom-slask', 'mp4'), utskuren: steg('utskuren', 'webm')};
  const svar = await forbered(PERSON, KAMERA, ['runda/03-slask', 'runda/01-till-skon'], {rot, skar, efterarbeten, variant: 'utskuren'});
  assert.deepEqual(svar.inte, []);
  assert.deepEqual(svar.klara.map(k => k.fil), ['runda--03-slask.tom-slask-1.utskuren-1.webm', 'runda--01-till-skon.utskuren-1.webm']);
  assert.deepEqual(gjort, ['tom-slask ur runda--03-slask.mp4', 'utskuren ur runda--03-slask.tom-slask-1.mp4', 'utskuren ur runda--01-till-skon.mp4']);
  assert.equal(readFileSync(fil('runda--03-slask.tom-slask-1.utskuren-1.webm'), 'utf8'), 'utskuren av tom-slask av snitt 48-70 24');
  assert.deepEqual(JSON.parse(readFileSync(fil('runda--03-slask.tom-slask-1.utskuren-1.webm.nyckel'), 'utf8')).efterarbete, [{namn: 'tom-slask', version: 1}, {namn: 'utskuren', version: 1}]);
  // En variant med försteg: försteget görs före varianten för de rader det gäller, och hoppas över för de andra.
  const medForsteg = {...efterarbeten, 'utan-kort': {...steg('utan-kort', 'mp4'), galler: (rad: {id: string}) => rad.id !== 'runda/03-slask'}, scen: {...steg('scen', 'webm'), forsteg: ['utan-kort']}};
  const kedja = await forbered(PERSON, KAMERA, ['runda/03-slask', 'runda/01-till-skon'], {rot, skar, efterarbeten: medForsteg, variant: 'scen'});
  assert.deepEqual(kedja.inte, []);
  assert.deepEqual(kedja.klara.map(k => k.fil), ['runda--03-slask.tom-slask-1.scen-1.webm', 'runda--01-till-skon.utan-kort-1.scen-1.webm']);
  const utanForsteg = await forbered(PERSON, KAMERA, ['runda/01-till-skon'], {rot, skar, efterarbeten: {scen: medForsteg.scen}, variant: 'scen'});
  assert.match(utanForsteg.inte[0].varfor, /försteget utan-kort till varianten scen har inget verktyg/);
  // Snittet och radens efterarbete står kvar som filer med nycklar: klippen som de är görs inte om.
  const somDeAr = await forbered(PERSON, KAMERA, ['runda/03-slask', 'runda/01-till-skon'], {rot, skar, efterarbeten});
  assert.deepEqual(somDeAr.klara.map(k => [k.fil, k.gjord]), [['runda--03-slask.tom-slask-1.mp4', false], ['runda--01-till-skon.mp4', false]]);
  assert.equal(skurna.length, 2);
});

test('two calls at once make a clip once, and leave no half file; a cut that fails leaves no file and no key', async (t) => {
  const {rot, skar, skurna, fil} = sandlada(t);
  const tva = ['runda/01-till-skon', 'runda/02-giv'];
  const svaren = await Promise.all([forbered(PERSON, KAMERA, tva, {rot, skar}), forbered(PERSON, KAMERA, tva, {rot, skar}), forbered(PERSON, KAMERA, [...tva].reverse(), {rot, skar})]);
  assert.deepEqual(svaren.map(s => s.inte), [[], [], []]);
  assert.deepEqual([...skurna].sort(), ['runda.mp4 0-25', 'runda.mp4 25-48']);
  assert.equal(svaren.flatMap(s => s.klara).filter(k => k.gjord).length, 2);
  assert.deepEqual(readdirSync(path.join(rot, MAPP)).sort(), ['runda--01-till-skon.mp4', 'runda--01-till-skon.mp4.nyckel', 'runda--02-giv.mp4', 'runda--02-giv.mp4.nyckel']);

  rmSync(fil('runda--01-till-skon.mp4.nyckel'));
  const faller: Skar = async ({ut}) => { writeFileSync(ut, 'halv'); throw new Error('ffmpeg: något gick fel'); };
  const svar = await forbered(PERSON, KAMERA, ['runda/01-till-skon'], {rot, skar: faller});
  assert.deepEqual(svar.inte, [{id: 'runda/01-till-skon', varfor: 'ffmpeg: något gick fel'}]);
  assert.ok(!existsSync(fil('runda--01-till-skon.mp4.nyckel')));
  assert.deepEqual(readdirSync(path.join(rot, MAPP)).filter(n => n.startsWith('.')), [], 'no temporary file is left');
  const kort: Skar = async ({ut}) => { writeFileSync(ut, 'kort'); return {rutor: 3, bild: [1280, 720]}; };
  assert.match((await forbered(PERSON, KAMERA, ['runda/01-till-skon'], {rot, skar: kort})).inte[0].varfor, /gav 3 rutor, inte 26/);
});

test('the playlist is not written while a part is missing, and says which and why', async (t) => {
  const {rot, skar} = sandlada(t);
  const svar = await spellista(PERSON, KAMERA, 'prov', ['runda/01-till-skon', 'runda/03-slask'], {rot, skar});
  assert.equal(svar.spellista, null);
  assert.deepEqual(svar.inte.map(x => x.id), ['runda/03-slask']);
  assert.ok(!existsSync(path.join(rot, MAPP, 'prov.spellista.json')));
  const variant = await spellista(PERSON, KAMERA, 'prov', ['runda/01-till-skon'], {rot, skar, variant: 'finns-inte'});
  assert.equal(variant.spellista, null);
  assert.ok(!existsSync(path.join(rot, MAPP, 'prov.spellista.json')));
  await assert.rejects(spellista(PERSON, KAMERA, '../ut', ['runda/01-till-skon'], {rot, skar}), /namn/);
});

test('the playlist has the form the scene reads, with the parts in the order asked and a clip that stands twice cut once', async (t) => {
  const {rot, skar, skurna} = sandlada(t);
  const svar = await spellista(PERSON, KAMERA, 'giv-och-tillbaka', ['runda/01-till-skon', 'runda/02-giv', 'runda/01-till-skon'], {rot, skar});
  assert.deepEqual(svar.inte, []);
  assert.equal(svar.spellista, `${MAPP}/giv-och-tillbaka.spellista.json`);
  assert.equal(skurna.length, 2);
  const lista = JSON.parse(readFileSync(path.join(rot, svar.spellista), 'utf8'));
  assert.deepEqual(lista, {
    person: PERSON, namn: 'giv-och-tillbaka', kamera: KAMERA, fps: 24, bild: [1280, 720],
    delar: [
      {fil: 'runda--01-till-skon.mp4', skrivs: 'REDO A1>A2.3', fran: 'A1', till: 'A2.3', rutor: 26, rad: 'runda/01-till-skon'},
      {fil: 'runda--02-giv.mp4', skrivs: 'GIV A2.3>A2M>A3P4C1', fran: 'A2.3', till: 'A3P4C1', rutor: 24, rad: 'runda/02-giv'},
      {fil: 'runda--01-till-skon.mp4', skrivs: 'REDO A1>A2.3', fran: 'A1', till: 'A2.3', rutor: 26, rad: 'runda/01-till-skon'},
    ],
  });
  assert.ok(!('efterarbete' in lista), 'the clips as they are say no after-work: the scene shows only a variant it can play');
  // En variant säger sitt namn överst.
  const efterarbeten = {utskuren: {version: 1, andelse: 'webm' as const, gor: async ({ut, rad}: {ut: string; rad: {rutor: [number, number]}}) => { writeFileSync(ut, 'alfa'); return {rutor: rad.rutor[1] - rad.rutor[0] + 1, bild: [1280, 720] as [number, number]}; }}};
  const utskuren = await spellista(PERSON, KAMERA, 'giv-utskuren', ['runda/01-till-skon'], {rot, skar, efterarbeten, variant: 'utskuren'});
  const v = JSON.parse(readFileSync(path.join(rot, utskuren.spellista!), 'utf8'));
  assert.equal(v.efterarbete, 'utskuren');
  assert.equal(v.delar[0].fil, 'runda--01-till-skon.utskuren-1.webm');
});

test('a playlist refuses a clip he has chosen away, and a bound neighbour that does not stand right beside its clip', async (t) => {
  const {rot, skar} = sandlada(t);
  // 01 är bundet till 02 efter sig, 02 till 01 före sig; 03 är valt bort.
  const rader = RADER.map(r => r.id === 'runda/01-till-skon' ? {...r, bundenTill: {efter: 'runda/02-giv'}} : r.id === 'runda/02-giv' ? {...r, bundenTill: {fore: 'runda/01-till-skon'}}
    : r.id === 'runda/03-slask' ? {...r, efterarbete: undefined, val: 'bort'} : r);
  writeFileSync(path.join(rot, `filmen/bibliotek/${PERSON}/${KAMERA}.json`), JSON.stringify({rader}));
  const fil = (namn: string) => path.join(rot, MAPP, `${namn}.spellista.json`);

  const hel = await spellista(PERSON, KAMERA, 'hel', ['runda/01-till-skon', 'runda/02-giv'], {rot, skar});
  assert.ok(hel.spellista && existsSync(fil('hel')), 'the bound pair in order is a playlist');

  const ensam = await spellista(PERSON, KAMERA, 'ensam', ['runda/01-till-skon'], {rot, skar});
  assert.equal(ensam.spellista, null);
  assert.match(ensam.inte[0].varfor, /bundet till runda\/02-giv, som ska följa direkt efter/);
  const omvand = await spellista(PERSON, KAMERA, 'omvand', ['runda/02-giv', 'runda/01-till-skon'], {rot, skar});
  assert.deepEqual(omvand.inte.map(x => x.id).sort(), ['runda/01-till-skon', 'runda/02-giv'], 'both say that the other is not where it must be');
  assert.match(omvand.inte.find(x => x.id === 'runda/02-giv')!.varfor, /ska stå direkt före/);

  const medBort = await spellista(PERSON, KAMERA, 'bort', ['runda/01-till-skon', 'runda/02-giv', 'runda/03-slask'], {rot, skar});
  assert.equal(medBort.spellista, null);
  assert.deepEqual(medBort.inte.map(x => [x.id, /valt bort/.test(x.varfor)]), [['runda/03-slask', true]]);
  for (const n of ['ensam', 'omvand', 'bort']) assert.ok(!existsSync(fil(n)), `${n}: no playlist is written`);
  // Klippet går fortfarande att skära och se: det är spellistan som vägrar det, inte skärningen.
  assert.deepEqual((await forbered(PERSON, KAMERA, ['runda/03-slask'], {rot, skar})).klara.map(k => k.id), ['runda/03-slask']);
});

test('the state of the rows is told without making anything: which steps lie there with a key that holds', async (t) => {
  const {rot, skar, skurna} = sandlada(t);
  const steg = (namn: string, andelse: 'mp4' | 'webm'): Efterarbete => ({version: 1, andelse, gor: async ({ut, rad}) => { writeFileSync(ut, namn); return {rutor: rad.rutor[1] - rad.rutor[0] + 1, bild: [640, 360]}; }});
  const efterarbeten = {'tom-slask': steg('tom-slask', 'mp4'), utskuren: steg('utskuren', 'webm')};
  const ider = ['runda/01-till-skon', 'runda/03-slask', 'finns/inte'];
  const fore = await laget(PERSON, KAMERA, ider, {rot, efterarbeten, variant: 'utskuren'});
  assert.deepEqual(fore.map(l => [l.id, l.fardig, l.steg.map(s => `${s.namn}:${s.finns}`)]), [
    ['runda/01-till-skon', false, ['snittet:false', 'utskuren 1:false']],
    ['runda/03-slask', false, ['snittet:false', 'tom-slask 1:false', 'utskuren 1:false']],
    ['finns/inte', false, []]]);
  assert.match(fore[2].varfor!, /finns inte i registret/);
  assert.equal(skurna.length, 0, 'nothing is cut by asking');
  // Klippen som de är görs: läget i varianten säger då att bara sista steget saknas.
  await forbered(PERSON, KAMERA, ider.slice(0, 2), {rot, skar, efterarbeten});
  const efter = await laget(PERSON, KAMERA, ider.slice(0, 2), {rot, efterarbeten, variant: 'utskuren'});
  assert.deepEqual(efter.map(l => l.steg.map(s => s.finns)), [[true, false], [true, true, false]]);
  assert.deepEqual((await laget(PERSON, KAMERA, ider.slice(0, 2), {rot, efterarbeten})).map(l => [l.fil, l.fardig]), [['runda--01-till-skon.mp4', true], ['runda--03-slask.tom-slask-1.mp4', true]]);
  // Ett verktyg i en ny version: stegets fil med den gamla versionens nyckel räknas inte längre.
  const nytt = {...efterarbeten, 'tom-slask': {...efterarbeten['tom-slask'], version: 2}};
  assert.match((await laget(PERSON, KAMERA, ['runda/03-slask'], {rot, efterarbeten: nytt}))[0].varfor!, /är version 2, raden säger version 1/);
});
