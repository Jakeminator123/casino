// Skyddar: repot och hans sparade saker mot namnen och platserna i personens verktyg (personen/ny_dealer.py,
// personen/nyckelbilder.py och personen/matt-ur-bilder/matt_ur_bilder.py). En person, ett prov och en omgång heter som repots
// andra register (små bokstäver, siffror och bindestreck), så att ett namn aldrig blir en väg: ../ in i .git/, en enhet
// eller ett snedstreck stannar innan något skrivs, också --lage. Varje mapp och fil verktygen skriver i ligger på verklig
// plats i sin egen mapp: en körnings mapp eller ett provs mapp som är en länk eller junction ut ur personen/korningar/ eller
// domen/prov/, eller en personfil med två namn på disken (en hård länk till filmen/fullmakt.json), stannar också. Personens
// fil skrivs bara där den hör hemma (matt_ur_bilder.py har inget --ut). Kör kommandona i en tillfällig mapp, med verktygen
// i Node som små skript; ingenting frågas av Runway. Utan Python hoppas testerna över och säger det.
//   node --test personen/tester/skrivplatser.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const has = (code: string) => spawnSync(PYTHON, ['-c', code], {stdio: 'ignore', timeout: 60000}).status === 0;
const hasPython = has('import sys; sys.exit(sys.version_info < (3, 12))'), hasMediapipe = hasPython && has('import cv2, numpy, mediapipe');
const FORM = /tar små bokstäver, siffror och bindestreck/;

/** A repo in a temporary folder with the person's tools, the person Vera Holm and her doll, and the tools in Node as small scripts. */
function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-skrivplatser-'));
  const put = (rel: string, data = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/nyckelbilder.py', 'personen/skydd.py', 'personen/matt-ur-bilder/matt_ur_bilder.py', 'personen/matt-ur-bilder/personmatt.py',
    'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json', 'standarden/table-live.ts', 'standarden/space.ts']) {
    if (!existsSync(path.join(CASINO, f))) continue;
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}, utseende: 'a woman with short red hair'}));
  put('dockan/rorelser/samling-vera.json', JSON.stringify({standard: {kalla: 'danilo'}, forval: {p4: 'lyft-vera-p4-danilo'}}));
  put('dockan/verktyg/lyft-till-docka.ts', `import {mkdirSync, writeFileSync} from 'node:fs'; const namn = process.argv[process.argv.indexOf('--docka') + 1]; mkdirSync('dockan/rorelser', {recursive: true}); writeFileSync(\`dockan/rorelser/samling-\${namn}.json\`, JSON.stringify({standard: {kalla: 'danilo'}, forval: {p4: \`lyft-\${namn}-p4-danilo\`}}));`);
  put('dockan/verktyg/lyft-kolla.ts', `console.log('grön');`);
  put('dockan/verktyg/kropp-prov.ts', `console.log(JSON.stringify([{kropp: 'vera', rorelser: 1, rutor: 1, utanforGranserna: [], harda: [], summa: {}}]));`);
  // (a folder inside .git/, and things a name with ../ in it would reach there: the tools must never get that far)
  put('.git/x/finns');
  put('.git/x.json', JSON.stringify({person: 'x', docka: {namn: 'vera'}}));
  const run = (script: string, ...args: string[]) => {
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', script, ...args], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
    return {status: r.status, said: `${r.stdout}${r.stderr}`};
  };
  return {root, put, run, has: (rel: string) => existsSync(path.join(root, rel)), done: () => rmSync(root, {recursive: true, force: true})};
}

/** Every file and folder under a folder, from it, sorted: what a run may not add to (Python's own __pycache__ aside). */
function tree(dir: string, from = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, {withFileTypes: true}).filter(e => e.name !== '__pycache__').flatMap(e => { const p = path.join(dir, e.name), rel = path.relative(from, p).split(path.sep).join('/');
    return e.isDirectory() ? [`${rel}/`, ...tree(p, from)] : [rel]; }).sort();
}

/** The steps' round as steg 5 leaves it, small: what steg 6 reads to write the calls of one deal. */
const ROUND = JSON.stringify({rutor: 82, tider: {plan: 50}, bilder: [{fil: 'docka-ruta-00.png', ruta: 0, text: 'Ready at the shoe.'}, {fil: 'docka-ruta-81.png', ruta: 81, text: 'Ready again.'}]});
/** The round of the films out of the anchor pictures (personen/nyckelbilder.py), small: rest, the shoe, the handover and the card at seat 2. */
const KEYS = [['A1', 0, 'a1.png'], ['A2.3', 25, 'start.png'], ['A2M', 54, 'a2m.png'], ['A3P2C1', 68, 'a3p2c1.png']] as const;
function keyRound(t: ReturnType<typeof sandbox>, dir: string) {
  t.put(`${dir}/dockans-rutor.json`, JSON.stringify({lage: 'ankarklipp', rutor: 150, fps: 30, rygg: 'rod', sekvens: {rorelser: ['a', 'b', 'c'], borjar: [0, 25, 106]},
    bilder: KEYS.map(([ankare, ruta, ut]) => ({ankare, ruta, ut, fil: `docka-ruta-${ruta}.png`})),
    steg: KEYS.slice(1).map(([till], i) => ({nr: i + 1, namn: ['vilan-till-skon', 'skon-till-bytet', 'bytet-till-platsen'][i], fran: KEYS[i][0], till, gor: 'A step.'}))}));
  t.put(`${dir}/anrop/kostnad.json`, JSON.stringify({ankarbilder: Object.fromEntries(KEYS.map(([ankare, , ut]) => [ankare, {bild: `${dir}/ut/${ut}`}]))}));
}

test('a person\'s, a proof\'s or a round\'s name that is no register name stops ny_dealer.py before anything is written, --lage too', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox();
  try {
    t.put('.git/x/original/dockans-rutor.json', ROUND);
    const before = tree(t.root);
    const wrong = ['../../.git/x', '..\\..\\.git\\x', path.join(t.root, '.git', 'x'), 'Vera-holm', 'vera/holm', 'vera holm', '.', '..', 'vera.holm', '-vera'];
    for (const person of wrong) {
      // (a doll's name of its own, free: what stops the run is the person's name, not the doll's)
      for (const flags of [['--steg', '4'], ['--lage']]) {
        const r = t.run('personen/ny_dealer.py', '--namn', 'xyz', ...flags, '--', person);
        assert.notEqual(r.status, 0, `${person} ${flags.join(' ')}: ${r.said}`);
        assert.match(r.said, FORM, `${person} ${flags.join(' ')}`);
      }
    }
    for (const [flag, value] of [['--prov', '../../.git/x'], ['--prov', 'C:/Windows/Temp/x'], ['--prov', 'Provet'], ['--omgang', '../x'], ['--omgang', '-']]) {
      const r = t.run('personen/ny_dealer.py', 'vera-holm', '--steg', '6', `${flag}=${value}`);
      assert.notEqual(r.status, 0, `${flag} ${value}: ${r.said}`);
      assert.match(r.said, FORM, `${flag} ${value}`);
    }
    assert.deepEqual(tree(t.root), before, 'nothing was written anywhere');
    // (a name of the right form goes past the form: the run of steg 4 writes in her own run's folder)
    const good = t.run('personen/ny_dealer.py', 'vera-holm', '--steg', '4');
    assert.equal(good.status, 0, good.said);
    assert.ok(t.has('personen/korningar/vera-holm/kropp-prov.json'));
  } finally { t.done(); }
});

test('a run\'s or a proof\'s folder that really lies outside its own folder stops ny_dealer.py, and so does a person\'s file with two names on the disk', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(), out = mkdtempSync(path.join(tmpdir(), 'casino-utanfor-'));
  try {
    // A junction from her run's folder to a folder outside the repo: steg 4 would write the body proof's answer there.
    mkdirSync(path.join(t.root, 'personen/korningar'), {recursive: true});
    mkdirSync(path.join(out, 'korning'));
    symlinkSync(path.join(out, 'korning'), path.join(t.root, 'personen/korningar/vera-holm'), 'junction');
    const run = t.run('personen/ny_dealer.py', 'vera-holm', '--steg', '4');
    assert.notEqual(run.status, 0, run.said);
    assert.match(run.said, /personen\/korningar\/vera-holm ligger inte i personen\/korningar\/ på disken/);
    assert.deepEqual(tree(out), ['korning/'], 'nothing was written outside the repo');
    // A junction from a proof's folder to outside the repo: steg 6 would write and delete calls there.
    mkdirSync(path.join(out, 'prov/original'), {recursive: true}); writeFileSync(path.join(out, 'prov/original/dockans-rutor.json'), ROUND);
    mkdirSync(path.join(t.root, 'domen/prov'), {recursive: true});
    symlinkSync(path.join(out, 'prov'), path.join(t.root, 'domen/prov/provet'), 'junction');
    rmSync(path.join(t.root, 'personen/korningar/vera-holm'));
    t.put('personen/korningar/vera-holm/kropp-prov.json', JSON.stringify({harda: [], summa: {}, utanforGranserna: []}));
    const proof = t.run('personen/ny_dealer.py', 'vera-holm', '--steg', '6', '--prov', 'provet');
    assert.notEqual(proof.status, 0, proof.said);
    assert.match(proof.said, /domen\/prov\/provet\/original ligger inte i domen\/prov\/ på disken/);
    assert.equal(existsSync(path.join(out, 'prov/original/anrop')), false, 'no call was written outside the repo');
    // Her file as a second name of the price table: writing her looks in it would write the price table.
    const table = readFileSync(path.join(t.root, 'filmen/fullmakt.json'), 'utf8');
    rmSync(path.join(t.root, 'personen/personer/vera-holm.json'));
    linkSync(path.join(t.root, 'filmen/fullmakt.json'), path.join(t.root, 'personen/personer/vera-holm.json'));
    const looks = t.run('personen/ny_dealer.py', 'vera-holm', '--namn', 'vera', '--steg', '3', '--utseende', 'a woman');
    assert.notEqual(looks.status, 0, looks.said);
    assert.match(looks.said, /personen\/personer\/vera-holm\.json har fler än ett namn på disken/);
    assert.equal(readFileSync(path.join(t.root, 'filmen/fullmakt.json'), 'utf8'), table, 'the price table is untouched');
  } finally { t.done(); rmSync(out, {recursive: true, force: true}); }
});

test('personen/nyckelbilder.py writes its calls only in a round of her own: a wrong name or a round outside its folder stops it', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(), out = mkdtempSync(path.join(tmpdir(), 'casino-utanfor-'));
  try {
    keyRound(t, '.git/x/dockfilm');
    for (const args of [['../../.git/x'], ['Vera-holm'], ['vera-holm', '--prov', '../x'], ['vera-holm', '--omgang', 'a/b']]) {
      const r = t.run('personen/nyckelbilder.py', ...args);
      assert.notEqual(r.status, 0, `${args.join(' ')}: ${r.said}`);
      assert.match(r.said, FORM, args.join(' '));
    }
    assert.equal(t.has('.git/x/dockfilm/anrop/nyckelbilder'), false, 'no call was written inside .git/');
    // Her round in a proof whose folder is a junction to outside the repo.
    keyRound(t, 'domen/prov/riktigt/original');
    mkdirSync(path.join(out, 'original'), {recursive: true});
    for (const f of ['dockans-rutor.json', 'anrop/kostnad.json']) { mkdirSync(path.dirname(path.join(out, 'original', f)), {recursive: true}); copyFileSync(path.join(t.root, 'domen/prov/riktigt/original', f), path.join(out, 'original', f)); }
    symlinkSync(out, path.join(t.root, 'domen/prov/provet'), 'junction');
    const r = t.run('personen/nyckelbilder.py', 'vera-holm', '--prov', 'provet');
    assert.notEqual(r.status, 0, r.said);
    assert.match(r.said, /domen\/prov\/provet\/original ligger inte i domen\/prov\/ på disken/);
    assert.equal(existsSync(path.join(out, 'original/anrop/nyckelbilder')), false);
    // (her own round in the repo goes)
    const good = t.run('personen/nyckelbilder.py', 'vera-holm', '--prov', 'riktigt', '--modell', 'kling_4');
    assert.equal(good.status, 0, good.said);
    assert.ok(t.has('domen/prov/riktigt/original/anrop/nyckelbilder/kling_4-film.json'));
  } finally { t.done(); rmSync(out, {recursive: true, force: true}); }
});

test('the measuring writes the person\'s file only where it belongs: no --ut, and a wrong name stops it before any folder is made', {skip: !hasMediapipe && 'Python med MediaPipe saknas (live-bj/python/.venv)'}, () => {
  const t = sandbox();
  try {
    const table = readFileSync(path.join(t.root, 'filmen/fullmakt.json'), 'utf8');
    const ut = t.run('personen/matt-ur-bilder/matt_ur_bilder.py', 'vera-holm', '--ut', 'filmen/fullmakt.json');
    assert.notEqual(ut.status, 0); assert.match(ut.said, /unrecognized arguments: --ut/);
    for (const person of ['../../.git/x', 'Vera', 'vera/holm']) {
      const r = t.run('personen/matt-ur-bilder/matt_ur_bilder.py', '--namn', 'xyz', '--', person);
      assert.notEqual(r.status, 0, `${person}: ${r.said}`);
      assert.match(r.said, FORM, person);
    }
    assert.deepEqual(tree(path.join(t.root, '.git')), ['x.json', 'x/', 'x/finns'], 'no folder was made inside .git/');
    // Her file as a second name of the price table: the measuring would write her measures over it.
    const hers = readFileSync(path.join(t.root, 'personen/personer/vera-holm.json'), 'utf8');
    rmSync(path.join(t.root, 'personen/personer/vera-holm.json'));
    linkSync(path.join(t.root, 'filmen/fullmakt.json'), path.join(t.root, 'personen/personer/vera-holm.json'));
    const linked = t.run('personen/matt-ur-bilder/matt_ur_bilder.py', 'vera-holm', '--namn', 'vera');
    assert.notEqual(linked.status, 0, linked.said);
    assert.match(linked.said, /personen\/personer\/vera-holm\.json har fler än ett namn på disken/);
    assert.equal(readFileSync(path.join(t.root, 'filmen/fullmakt.json'), 'utf8'), table);
    // (her own file in its place: the sandbox's pictures are no pictures, which is said by name before anything is measured or written)
    rmSync(path.join(t.root, 'personen/personer/vera-holm.json')); writeFileSync(path.join(t.root, 'personen/personer/vera-holm.json'), hers);
    const r = t.run('personen/matt-ur-bilder/matt_ur_bilder.py', 'vera-holm', '--namn', 'vera');
    assert.notEqual(r.status, 0, r.said);
    assert.match(r.said, /personen\/bilder\/vera-holm\/1-portratt\.jpg går inte att läsa som en bild \(porträttet\)/);
    assert.doesNotMatch(r.said, /Traceback/);
    assert.equal(readFileSync(path.join(t.root, 'personen/personer/vera-holm.json'), 'utf8'), hers);
  } finally { t.done(); }
});
