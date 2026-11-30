// Skyddar: hans tagningar i dockans editor (dockan/editor/tagning.ts, tagningar.ts, inspelning.ts) – det han har ställt in
// ovanpå en rörelse sparas under ett namn och kommer tillbaka som det var: formen fram och tillbaka tal för tal, namnens
// regler, adressen som spelar samma rörelser vid deras namn (aldrig samlingens förval, som kan bytas), och klartext när en
// docka eller rörelse inte finns längre. Serverns vägar: en ny tagning skriver aldrig över en annan av misstag, en som står
// fast (Git har den) skrivs inte över och tas inte bort, att ta bort går lagrets väg (lagret/radera.ts, med kvitto), en text
// som inte håller skrivs aldrig, och rörelserna rörs inte. Varje film bär tagningens namn och kameran i sitt namn och har
// tagningen som den var bredvid sig, så att filmen kan göras om från en annan kamera när tagningen har ändrats.
//   node --test dockan/tester/editor-tagning.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {BREDVID, NAMN_MEST, adressAv, filmnamn, lasTagning, namnfel, saknade, sammaUppspelning, somText, tagningsnamn, type Tagning} from '../editor/tagning.ts';
import {TAGNINGAR, VEM_RADERAR, tagningar} from '../editor/tagningar.ts';
import {inspelningar, type Gor} from '../editor/inspelning.ts';
import {PLATSER, platsFor} from '../../lagret/karta.ts';

/** En tagning med allt i: en ändring med vridning, farten per del, ett uttryck som hålls och ett som står kvar på tidslinjen, små rörelser, nyckelfärger och den fria kameran. */
const full = (): Tagning => ({version: 1, namn: 'bekymrad-plats-4', titel: 'Bekymrad plats 4', docka: 'grund',
  spelas: {rorelser: ['lyft-grund-p4-danilo'], sekvens: false, plats: 4, kort: 1, kalla: 'danilo'},
  fart: [1, 1.5, 0.8],
  andringar: [{id: 'a1b2c3d', tid: 1.2333333333333334, led: 'hogerHand', flytt: [0.012, -0.0305, 0.1], vrid: [0, 0.3826834323650898, 0, 0.9238795325112867], varar: 0.4}, {id: 'zz9', tid: 0.5, led: 'blick', flytt: [0, 0.2, 0], vrid: null, varar: 1.15}],
  uttryck: {hallet: {namn: 'bekymrad', styrka: 0.85}, lagda: [{namn: 'leende', styrka: 1, fran: 0.5, till: 2, in: 0.25, ut: 0.35}, {namn: 'koncentrerad', styrka: 0.5, fran: -Infinity, till: Infinity, in: 0, ut: 0}]},
  liv: {fro: 123456789, delar: ['andning', 'hand']},
  utseende: {nyckel: true, rygg: 'rod'}, kamera: {namn: 'fri', vy: [0.1, 1.234, 2.5, 0, 0.9, -0.2]}, sparad: '2026-11-30T12:00:00.000Z'});
const medRot = async (gor: (rot: string) => Promise<void>) => { const rot = mkdtempSync(path.join(tmpdir(), 'editor-tagning-')); try { await gor(rot); } finally { rmSync(rot, {recursive: true, force: true, maxRetries: 5}); } };
const data = <X>(s: {data?: unknown}) => s.data as X;

test('a take comes back from its text as it was, number for number, and anything that is not a take is refused with a plain reason', () => {
  const t = full(), tillbaka = lasTagning(JSON.parse(somText(t)));
  assert.equal(tillbaka.fel, null);
  assert.deepEqual(tillbaka.tagning, t, 'every number, also the expression that stays on (no end) and the turn of the hand');
  assert.equal(somText(tillbaka.tagning!), somText(t), 'and the text is the same again');
  // the smallest take: a wait, nothing on top, a seat's camera
  const liten: Tagning = {version: 1, namn: '', titel: '', docka: 'viktor', spelas: {rorelser: ['lyft-viktor-vantan-danilo-1'], sekvens: false, plats: null, kort: null, kalla: null}, fart: null, andringar: [], uttryck: {hallet: null, lagda: []}, liv: null, utseende: {nyckel: false, rygg: null}, kamera: {namn: 'plats3', vy: null}, sparad: ''};
  assert.deepEqual(lasTagning(JSON.parse(somText(liten))).tagning, liten);
  // what the page sends is cleaned: fields of its own only, the small motions in their order, a view only with the free camera, a red back only with the key colours
  const stadad = lasTagning({...liten, okant: 1, liv: {fro: 7, delar: ['kropp', 'andning']}, kamera: {namn: 'plats4', vy: [1, 2, 3, 4, 5, 6]}, utseende: {nyckel: false, rygg: 'rod'}}).tagning!;
  assert.deepEqual([stadad.liv, stadad.kamera, stadad.utseende, 'okant' in stadad], [{fro: 7, delar: ['andning', 'kropp']}, {namn: 'spel', vy: null}, {nyckel: false, rygg: null}, false]);
  const fel = (andrat: object) => lasTagning({...JSON.parse(somText(full())), ...andrat}).fel ?? '';
  assert.match(fel({version: 2}), /annan form/);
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

test('a take opens the motions it names, not the collection\'s default, and says in plain words when a doll or a motion is gone', () => {
  const t = full();
  assert.deepEqual(adressAv(t), {docka: 'grund', plats: '4', giv: 'lyft-grund-p4-danilo', kalla: 'danilo', utseende: 'nyckel', rygg: 'rod', kamera: 'fri', vy: '0.100,1.234,2.500,0.000,0.900,-0.200'});
  // a later card is two motions played as a sequence, by their names after lyft-<docka>-; a seat's camera has no view
  const kort3: Tagning = {...t, spelas: {rorelser: ['lyft-grund-till-bytet-danilo', 'lyft-grund-bytet-p4c3-danilo'], sekvens: true, plats: 4, kort: 3, kalla: null}, utseende: {nyckel: false, rygg: null}, kamera: {namn: 'plats7', vy: null}};
  assert.deepEqual(adressAv(kort3), {docka: 'grund', plats: '4', sekvens: 'till-bytet-danilo,bytet-p4c3-danilo', kamera: 'plats7'});
  const finns = new Set(['lyft-grund-p4-danilo', 'lyft-grund-till-bytet-danilo']), ord = (n: string) => n === 'lyft-grund-bytet-p4c3-danilo' ? 'tredje kortet från handbytet till plats 4 (Danilo)' : n;
  assert.equal(saknade(t, ['grund', 'viktor'], finns), null);
  assert.equal(saknade(kort3, ['grund'], finns, ord), 'Tagningen ”Bekymrad plats 4” spelar tredje kortet från handbytet till plats 4 (Danilo), som inte finns längre. Inget visas i stället.');
  assert.equal(saknade({...t, docka: 'anna'}, ['grund', 'viktor'], finns), 'Tagningen ”Bekymrad plats 4” är gjord med dockan Anna, som inte finns längre. Inget visas i stället.');
  // the same playing whatever it is called and whenever it was saved; another camera is another take
  assert.ok(sammaUppspelning(t, {...t, namn: 'annat', titel: 'Annat', sparad: ''}));
  assert.ok(!sammaUppspelning(t, {...t, kamera: {namn: 'plats1', vy: null}}));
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
  assert.deepEqual(data(await t.lista()), {tagningar: [], filmer: [], trasiga: []}, 'no folder yet: an empty list, no error');
  const forsta = await t.spara('bekymrad-plats-4', {...full(), namn: '', sparad: ''}, true);
  assert.equal(forsta.kod, 200);
  const fil = path.join(rot, TAGNINGAR, 'bekymrad-plats-4.json');
  assert.deepEqual(lasTagning(JSON.parse(readFileSync(fil, 'utf8'))).tagning, {...full(), sparad: '2026-11-30T12:00:00.000Z'}, 'the file is the take, with its name and when it was saved');
  assert.deepEqual(readdirSync(path.join(rot, TAGNINGAR)), ['bekymrad-plats-4.json'], 'nothing temporary is left');
  assert.deepEqual(data<{tagning: Tagning}>(await t.las('bekymrad-plats-4')).tagning, {...full(), sparad: '2026-11-30T12:00:00.000Z'});
  // a new take with a name that exists is refused and nothing changes; saved again without `ny`, it is written over
  const krock = await t.spara('bekymrad-plats-4', {...full(), titel: 'En annan'}, true);
  assert.equal(krock.kod, 409); assert.match(krock.text ?? '', /finns redan en tagning som heter En annan/);
  assert.equal(data<{tagning: Tagning}>(await t.las('bekymrad-plats-4')).tagning.titel, 'Bekymrad plats 4');
  nu = new Date('2026-11-30T13:00:00Z');
  const om = await t.spara('bekymrad-plats-4', {...full(), liv: null}, false);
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
  await t.spara('bekymrad-plats-4', {...full(), uttryck: {hallet: null, lagda: []}, andringar: []}, false);
  const filmens = data<{tagning: Tagning}>(await t.filmens(filmer[0])).tagning;
  assert.deepEqual(filmens, {...sparad, kamera: {namn: 'plats3', vy: null}, sparad: '2026-11-30T14:00:00.000Z'}, 'with the camera of the film, and when the film was made');
  assert.ok(sammaUppspelning({...filmens, kamera: sparad.kamera}, sparad), 'everything but the camera is the take as it was');
  assert.deepEqual(data<{filmer: {film: string; titel: string; kamera: string}[]}>(await t.lista()).filmer.map(f => [f.film, f.titel, f.kamera]).sort(), filmer.map((f, i) => [f, 'Bekymrad plats 4', `plats${[3, 5][i]}`]).sort());
  // a film is never started with a take that does not hold, and a film made without one takes away the old one beside it
  assert.equal((await rec.start(filmer[0], 30, {version: 1})).kod, 400);
  const utan = await rec.start(filmer[0], 30); await rec.ruta(data<{id: string}>(utan).id, Buffer.from('ny')); await rec.klar(data<{id: string}>(utan).id);
  assert.ok(!existsSync(path.join(mapp, `${filmer[0]}${BREDVID}`)) && existsSync(path.join(mapp, `${filmer[0]}.mp4`)));
  assert.equal((await t.filmens(filmer[0])).kod, 404); assert.equal((await t.filmens('../tagningar/bekymrad-plats-4')).kod, 400);
}));
