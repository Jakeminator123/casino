// Skyddar: spärren i personen/ny_dealer.py steg 4 (Jakob 2026-11-30: dealrar ska kunna skapas generellt, "tänk om nästa
// person är tjock/smal/lång/kort/kvinna"). Kroppsprovet (dockan/verktyg/kropp-prov.ts --docka) prövar den nya dockans
// rörelser mot hennes egen kropp; hittar det ett hårt fel, en armbåge som hoppar eller en hand som inte når, i en rörelse
// som körningen filmar (givens till --plats, med --fran-vilan sekvensens, och med steg 6 för sig omgångens), säger
// kommandot i klartext vad och stannar före dockfilmen och de betalda anropen (steg 5–6), om inte --trots-kroppen säger
// att det ska gå ändå. Ett hårt fel i en rörelse som inte filmas, och de andra fynden, sägs och stoppar inte: en
// beställning för plats 4 stannar inte på en dålig giv till plats 7. Steg 6 ensamt läser det sparade svaret, och kör
// provet själv när inget finns sparat: inget betalt anrop skrivs för en docka som ingen har prövat.
// Kör kommandot i en tillfällig mapp där verktygen i Node är ersatta av små skript som svarar som de riktiga (bygget av en
// samling tar en minut, och provets räkning prövas i dockan/tester/kropp-prov.test.ts). Utan Python hoppas testerna över.
//   node --test personen/tester/kroppssparr.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = spawnSync(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))'], {stdio: 'ignore', timeout: 60000}).status === 0;

/** Kroppsprovets svar för en docka, som dockan/verktyg/kropp-prov.ts --docka --json skriver det (ett svar i en lista). */
const svar = (harda: {rorelse: string; ord: string}[], mjuka: Partial<Record<string, {rorelser: number; rutor: number}>> = {}, utanfor: string[] = []) => [{kropp: 'vera', ord: 'en persons docka', rorelser: 99, rutor: 6241, utanforGranserna: utanfor, harda,
  summa: Object.fromEntries(['armbagen-hoppar', 'handen-nar-inte', 'armen-i-balen', 'handleden-knackt', 'armen-utstrackt'].map(k => [k, {rorelser: 0, rutor: 0, varst: 0, varstI: '', ...mjuka[k]}])), platser: {}, fynd: []}];
const HOPPAR = {rorelse: 'lyft-vera-hem', ord: 'höger armbåge hoppar 5,5 cm på en ruta medan handen och axeln nästan står still (ruta 32)'};
const NAR_INTE = {rorelse: 'lyft-vera-p7-danilo', ord: 'höger hand når inte: armen är 2,1 cm för kort som mest (6 rutor, värst ruta 44)'};
const I_GIVEN = {rorelse: 'lyft-vera-p4-danilo', ord: 'höger armbåge hoppar 4,0 cm på en ruta medan handen och axeln nästan står still (ruta 51)'};

/** Steg 5 har börjat: i sandlådan stannar det på att dockan inte har någon giv att filma (editorn och Chrome behövs inte för det). */
const FILMSTEGET = /steg 5: dockan vera har ingen lyft giv till plats \d/;

/** Samlingens förval i sandlådan: givarna till plats 4 och 7, och vägen till skon och hem (rörelsefilerna finns inte: steg 5 stannar på det). */
const FORVAL = {'till-skon': 'lyft-vera-till-skon', p4: 'lyft-vera-p4-danilo', p7: 'lyft-vera-p7-danilo', hem: 'lyft-vera-hem'};

/** Ett repo i en tillfällig mapp med kommandot, personen och hennes docka, och verktygen i Node som små skript: bygget skriver samlingen, och kroppsprovet svarar `prov`. */
function sandbox(prov: unknown) {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-kroppssparr-'));
  const put = (rel: string, data = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json', 'standarden/table-live.ts', 'standarden/space.ts']) {
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {}}, utseende: 'a woman with short red hair'}));
  put('personen/korningar/vera-holm/matt-ur-bilder/svar.json', '{}');
  put('dockan/verktyg/lyft-till-docka.ts', `import {mkdirSync, writeFileSync} from 'node:fs'; mkdirSync('dockan/rorelser', {recursive: true}); writeFileSync('dockan/rorelser/samling-vera.json', JSON.stringify({standard: {kalla: 'danilo'}, forval: ${JSON.stringify(FORVAL)}}));`);
  put('dockan/verktyg/lyft-kolla.ts', `console.log('grön');`);
  put('dockan/verktyg/kropp-prov.ts', `if (!process.argv.includes('--docka') || !process.argv.includes('vera') || !process.argv.includes('--json')) process.exit(2); console.log(${JSON.stringify(JSON.stringify(prov))});`);
  const run = (...flags: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', ...flags], {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
  return {root, put, run, has: (rel: string) => existsSync(path.join(root, rel)), json: (rel: string) => JSON.parse(readFileSync(path.join(root, rel), 'utf8')), done: () => rmSync(root, {recursive: true, force: true})};
}

test('a doll whose elbow jumps or whose hand does not reach in what is filmed stops before the film and the paid calls, in plain words', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(svar([HOPPAR, NAR_INTE], {'armbagen-hoppar': {rorelser: 1, rutor: 1}, 'handen-nar-inte': {rorelser: 1, rutor: 6}, 'handleden-knackt': {rorelser: 30, rutor: 400}}));
  try {
    const r = t.run('--ankarklipp', '--steg', '4-6', '--plats', '7');
    assert.notEqual(r.status, 0, 'the command stops');
    assert.match(r.stdout, /kroppsprovet: HÅRDA FEL för vera i 2 rörelser:/);
    assert.match(r.stdout, /lyft-vera-hem: höger armbåge hoppar 5,5 cm på en ruta/); assert.match(r.stdout, /lyft-vera-p7-danilo: höger hand når inte: armen är 2,1 cm för kort/);
    assert.match(r.stdout, /kroppsprovet: handleden är knäckt i 30 av 99 rörelser \(400 rutor\): det stoppar inte/, 'the soft findings are said too');
    assert.match(r.stderr, /Stannar före steg 5: dockan vera klarar inte rörelserna med sin kropp i det som filmas nu \(lyft-vera-p7-danilo;/); assert.match(r.stderr, /--trots-kroppen/);
    assert.doesNotMatch(r.stderr, /lyft-vera-hem/, 'the way home is not filmed with the deal alone');
    assert.doesNotMatch(r.stderr + r.stdout, FILMSTEGET, 'the film step is not begun');
    assert.deepEqual(t.json('personen/korningar/vera-holm/kropp-prov.json').harda, [HOPPAR, NAR_INTE], 'the answer is kept beside the run');
    // (steg 4 ensamt säger felen och slutar utan fel: det är steg 5–6 som stoppas)
    const bara = t.run('--steg', '4'); assert.equal(bara.status, 0, bara.stderr); assert.match(bara.stdout, /HÅRDA FEL för vera/);
    // (steg 5 för sig prövar själv, och stannar på samma sätt; steg 6 för sig läser det sparade svaret)
    const fem = t.run('--ankarklipp', '--steg', '5', '--plats', '7'); assert.notEqual(fem.status, 0); assert.match(fem.stderr, /Stannar före steg 5/); assert.doesNotMatch(fem.stderr, FILMSTEGET);
    const sex = t.run('--ankarklipp', '--steg', '6', '--plats', '7'); assert.notEqual(sex.status, 0); assert.match(sex.stderr, /Stannar före steg 6/);
    // (med flaggan går det vidare: steg 5 börjar, och stannar här på att sandlådan inte har någon giv att filma)
    const trots = t.run('--ankarklipp', '--steg', '4-5', '--plats', '7', '--trots-kroppen');
    assert.match(trots.stdout, /--trots-kroppen: går vidare trots de hårda felen i lyft-vera-p7-danilo/); assert.match(trots.stderr, FILMSTEGET, 'the film step is reached');
  } finally { t.done(); }
});

test('a hard fault in a motion this run does not film is said and does not stop it: an order for seat 4 does not stop on the deal to seat 7', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(svar([HOPPAR, NAR_INTE], {'armbagen-hoppar': {rorelser: 1, rutor: 1}, 'handen-nar-inte': {rorelser: 1, rutor: 6}}));
  try {
    // The deal to seat 4 alone: neither the way home nor the deal to seat 7 is filmed.
    const r = t.run('--ankarklipp', '--steg', '4-6', '--plats', '4');
    assert.match(r.stdout, /kroppsprovet: HÅRDA FEL för vera i 2 rörelser:/, 'the faults are still said');
    assert.match(r.stdout, /kroppsprovet: inget av de hårda felen är i en rörelse som filmas nu \(lyft-vera-p4-danilo\): de stoppar inte/);
    assert.doesNotMatch(r.stderr, /Stannar före steg/); assert.match(r.stderr, FILMSTEGET, 'the film step is reached');
    // From rest to rest the way home is filmed too, and its jumping elbow stops the run.
    const vilan = t.run('--ankarklipp', '--fran-vilan', '--steg', '4-6', '--plats', '4');
    assert.notEqual(vilan.status, 0);
    assert.match(vilan.stderr, /Stannar före steg 5: dockan vera klarar inte rörelserna med sin kropp i det som filmas nu \(lyft-vera-hem;/);
    assert.doesNotMatch(vilan.stderr, /lyft-vera-p7-danilo/);
    // Step 6 alone stops on what the round's film of the doll holds (dockans-rutor.json), not on the arguments.
    const omg = 'personen/korningar/vera-holm/dockfilm/dockans-rutor.json';
    t.put(omg, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p4-danilo', sekvens: {rorelser: ['lyft-vera-till-skon', 'lyft-vera-p4-danilo', 'lyft-vera-hem']}}));
    const sekvens = t.run('--ankarklipp', '--steg', '6');
    assert.notEqual(sekvens.status, 0); assert.match(sekvens.stderr, /Stannar före steg 6: .*\(lyft-vera-hem;/);
    t.put(omg, JSON.stringify({lage: 'ankarklipp', giv: 'lyft-vera-p4-danilo'}));
    const given = t.run('--ankarklipp', '--steg', '6');
    assert.match(given.stdout, /inget av de hårda felen är i en rörelse som filmas nu \(lyft-vera-p4-danilo\)/); assert.doesNotMatch(given.stderr, /Stannar före steg/);
    assert.equal(t.has('personen/korningar/vera-holm/dockfilm/anrop/kostnad.json'), false, '(the sandbox has no round to write calls for)');
  } finally { t.done(); }
});

test('step 6 alone with no saved answer runs the proof itself: no paid call is written for a doll nobody has tried', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  // (a run from before the proof, or one whose answer was removed: there is no kropp-prov.json for step 6 to read)
  const t = sandbox(svar([I_GIVEN], {'armbagen-hoppar': {rorelser: 1, rutor: 1}}));
  try {
    t.put('dockan/rorelser/samling-vera.json', JSON.stringify({standard: {kalla: 'danilo'}, forval: FORVAL}));   // (steg 4 byggde samlingen förut)
    for (const flags of [['--ankarklipp', '--steg', '6'], ['--steg', '6'], ['--ankarklipp', '--steg', '6', '--om-klipp', '1']]) {
      assert.equal(t.has('personen/korningar/vera-holm/kropp-prov.json'), false);
      const r = t.run(...flags);
      assert.notEqual(r.status, 0);
      assert.match(r.stdout, /kroppsprovet: HÅRDA FEL för vera i 1 rörelser:/, flags.join(' '));
      assert.match(r.stderr, /Stannar före steg 6: dockan vera klarar inte rörelserna med sin kropp/, flags.join(' '));
      assert.deepEqual(t.json('personen/korningar/vera-holm/kropp-prov.json').harda, [I_GIVEN], 'the answer is kept beside the run');
      assert.equal(t.has('personen/korningar/vera-holm/dockfilm/anrop'), false, 'no call file was written');
      rmSync(path.join(t.root, 'personen/korningar/vera-holm/kropp-prov.json'));
    }
    // (with the flag the proof is still run and said, and step 6 goes on: here it stops on the sandbox having no film to write calls for)
    const trots = t.run('--ankarklipp', '--steg', '6', '--trots-kroppen');
    assert.match(trots.stdout, /HÅRDA FEL för vera/); assert.match(trots.stdout, /--trots-kroppen: går vidare trots de hårda felen/); assert.doesNotMatch(trots.stderr, /Stannar före steg/);
  } finally { t.done(); }
  const sound = sandbox(svar([]));
  try {
    const r = sound.run('--ankarklipp', '--steg', '6');
    assert.match(r.stdout, /kroppsprovet: inga hårda fel för vera/); assert.doesNotMatch(r.stderr, /Stannar före steg/);
    assert.deepEqual(sound.json('personen/korningar/vera-holm/kropp-prov.json').harda, []);
  } finally { sound.done(); }
});

test('a doll without hard faults goes on, and what does not stop her is said', {skip: !hasPython && 'Python 3.12 saknas'}, () => {
  const t = sandbox(svar([], {'armen-utstrackt': {rorelser: 70, rutor: 990}, 'armen-i-balen': {rorelser: 2, rutor: 9}}, ['axlarna 42,5 cm (provet är gjort för 28,0–41,0)']));
  try {
    const r = t.run('--ankarklipp', '--steg', '4-5');
    assert.match(r.stdout, /kroppsprovet: inga hårda fel för vera: ingen armbåge hoppar, och handen når överallt/);
    assert.match(r.stdout, /kroppsprovet: armen är fullt utsträckt \(rak\) i 70 av 99 rörelser \(990 rutor\)/); assert.match(r.stdout, /kroppsprovet: armen går in i bålen i 2 av 99 rörelser/);
    assert.match(r.stdout, /kroppsprovet: OBS axlarna 42,5 cm \(provet är gjort för 28,0–41,0\): kroppen ligger utanför det provet är prövat för/);
    assert.doesNotMatch(r.stderr, /Stannar före steg/); assert.match(r.stderr, FILMSTEGET, 'the film step is reached');
  } finally { t.done(); }
});
