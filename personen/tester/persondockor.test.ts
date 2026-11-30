// Skyddar: registret över persondockorna (dockan/kropp/persondockor.ts), som steg 3 i personen/ny_dealer.py skriver. Läsningen,
// prövningen av namnet och skrivningen är ett steg under samma skrivlås som lagret har (lagret/write-lock.ts: samma låsfil
// och samma regler), så att Python och TypeScript utesluter varandra och ingen docka försvinner när två skriver samtidigt;
// en rad som inte går att läsa stoppar steget i stället för att tappas; och dockans mått ur verktyget
// (dockan/verktyg/docka-matt.ts) läses som JSON, aldrig körs som kod. Kör steg 3 i en tillfällig mapp, där mätverktyget är
// ett litet skript som svarar det testet säger. Utan Python hoppas testerna över och säger det.
//   node --test personen/tester/persondockor.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {withLock} from '../../lagret/write-lock.ts';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = spawnSync(PYTHON, ['-c', 'import sys; sys.exit(sys.version_info < (3, 12))'], {stdio: 'ignore', timeout: 60000}).status === 0;
const skip = !hasPython && 'Python 3.12 saknas';
const REGISTER = 'dockan/kropp/persondockor.ts';
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

const HEAD = '// Persondockorna (ett register som personen/ny_dealer.py skriver).\nimport type {DollHand} from \'./doll.ts\';\n\n';
const CAMILA = '  camila: {"person":"camila-herrera","model":"standarddocka_camila.glb","shouldersApart":0.33},';
/** What the measuring tool says of Vera's model, as docka-matt.ts prints it: JSON. */
const MEASURES = JSON.stringify({name: 'vera', upperArm: 0.27, forearm: 0.26, hand: {bones: [1, 2]}, place: {shouldersApart: 0.33, head: [0, 0.22, 0.08], headRadius: 0.11, trunk: 0.43, neck: [0, 0.1, -0.006]}});

/** A repo in a temporary folder with what steg 3 reads: the command, Vera Holm, her doll's model, the register and the measuring tool as a small script. */
function sandbox(register = `${HEAD}export const PERSONDOCKOR: Record<string, PersonDocka> = {\n${CAMILA}\n};\n`) {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-persondockor-'));
  const put = (rel: string, data = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), data); };
  for (const f of ['personen/ny_dealer.py', 'personen/skydd.py', 'personen/matt-ur-bilder/personmatt.py', 'dockan/bygge/bygg_docka.py', 'live-bj/data/kroppar.json', 'filmen/fullmakt.json']) {
    if (!existsSync(path.join(CASINO, f))) continue;
    mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); copyFileSync(path.join(CASINO, f), path.join(root, f));
  }
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) put(`personen/bilder/vera-holm/${f}`);
  put('personen/personer/vera-holm.json', JSON.stringify({person: 'vera-holm', docka: {namn: 'vera', grund: 'grund', passa: {sw: 0.33}}, utseende: 'a woman with short red hair'}));
  put('dockan/bygge/modeller/docka/standarddocka_vera.glb');
  put(REGISTER, register);
  put('svar.txt', MEASURES);
  put('dockan/verktyg/docka-matt.ts', `import {readFileSync} from 'node:fs'; const fil = process.argv[process.argv.indexOf('--fil') + 1]; console.log('axlarna 330 mm isär'); console.log(\`DOCKAN (\${fil}) i doll.ts form: \${readFileSync('svar.txt', 'utf8')}\`);`);
  const args = ['-X', 'utf8', '-I', 'personen/ny_dealer.py', 'vera-holm', '--steg', '3'];
  /** Steg 3 started beside the test: what it says as it goes, and its end. */
  const start = () => { const c = spawn(PYTHON, args, {cwd: root, stdio: ['ignore', 'pipe', 'pipe']}); const said = {text: ''};
    c.stdout.on('data', d => { said.text += d; }); c.stderr.on('data', d => { said.text += d; });
    return {said, end: new Promise<number | null>(done => c.on('close', done))}; };
  const run = () => { const r = spawnSync(PYTHON, args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000}); return {status: r.status, said: `${r.stdout}${r.stderr}`}; };
  const text = () => readFileSync(path.join(root, REGISTER), 'utf8');
  return {root, put, start, run, text, has: (rel: string) => existsSync(path.join(root, rel)), done: () => rmSync(root, {recursive: true, force: true})};
}

/** Holds the store's lock on the register (as a TypeScript writer would) until steg 3 says it waits for it, at most 15 s, and does `meanwhile` then. */
async function holdWhileItWaits(t: ReturnType<typeof sandbox>, meanwhile: () => void = () => {}) {
  const r = t.start(); let waited = false, during = '';
  await withLock(t.root, REGISTER, async () => {
    for (let i = 0; i < 150 && !/väntar på skrivlåset/.test(r.said.text); i++) await sleep(100);
    waited = /väntar på skrivlåset/.test(r.said.text);
    during = t.text();
    meanwhile();
  });
  return {waited, during, status: await r.end, said: r.said};
}

test('steg 3 writes the register under the store\'s write lock: while TypeScript holds it, Python waits and writes nothing, and then every doll stays', {skip}, async () => {
  const t = sandbox(), before = t.text();
  try {
    const r = await holdWhileItWaits(t);
    assert.ok(r.waited, `steg 3 waited for the lock: ${r.said.text}`);
    assert.equal(r.during, before, 'nothing was written while the lock was held');
    assert.equal(r.status, 0, r.said.text);
    assert.match(t.text(), /^ {2}camila: \{"person":"camila-herrera".+\},\n {2}vera: \{"person":"vera-holm","model":"standarddocka_vera\.glb".+"upperArm":0\.27.+\},\n\};\n$/ms, 'her row is written, and camila\'s stays');
    assert.ok(t.text().startsWith(HEAD), 'what stands before the dolls stays');
  } finally { t.done(); }
});

test('the name is tried again under the lock: a doll another person got meanwhile is not written over', {skip}, async () => {
  const t = sandbox();
  try {
    // (another run gave a doll named vera to Vera Lind after this run tried the name and before it wrote: it holds the lock while it writes)
    const theirs = '  vera: {"person":"vera-lind","model":"standarddocka_vera.glb"},';
    const r = await holdWhileItWaits(t, () => writeFileSync(path.join(t.root, REGISTER), `${HEAD}export const PERSONDOCKOR: Record<string, PersonDocka> = {\n${CAMILA}\n${theirs}\n};\n`));
    assert.notEqual(r.status, 0, r.said.text);
    assert.match(r.said.text, /dockan vera finns redan och hör till vera-lind/);
    assert.ok(t.text().includes(theirs), 'her doll stays');
  } finally { t.done(); }
});

test('Python holds the same lock file under the same rules: a TypeScript writer waits until it is let go', {skip}, async () => {
  const t = sandbox();
  try {
    t.put('hall.py', ['import sys, time', 'from pathlib import Path', "sys.path.insert(0, str(Path('personen').resolve()))", 'from skydd import skrivlas',
      `with skrivlas(Path('.').resolve(), '${REGISTER}'):`, "    print('har låset', flush=True)", '    time.sleep(2)'].join('\n'));
    const c = spawn(PYTHON, ['-X', 'utf8', '-I', 'hall.py'], {cwd: t.root, stdio: ['ignore', 'pipe', 'pipe']});
    let said = ''; c.stdout.on('data', d => { said += d; }); c.stderr.on('data', d => { said += d; });
    const end = new Promise<number | null>(done => c.on('close', done));
    for (let i = 0; i < 150 && !said.includes('har låset') && c.exitCode === null; i++) await sleep(100);
    assert.ok(said.includes('har låset'), said);
    const asked = Date.now(); let got = 0;
    await withLock(t.root, REGISTER, async () => { got = Date.now(); });
    assert.equal(await end, 0, said);
    assert.ok(got - asked > 1000, `the TypeScript writer waited ${got - asked} ms for Python's lock`);
    assert.ok(t.has(`.runtime/locks/${REGISTER.replace(/\//g, '--')}.sqlite`), 'one lock file, where lagret/write-lock.ts has it');
  } finally { t.done(); }
});

test('the register is written only while it still holds what was read: a hand edit meanwhile is never written over', {skip}, () => {
  // (as lagret/write-lock.ts replaceText: a hand edit takes no lock)
  const t = sandbox();
  try {
    t.put('skriv.py', ['import sys', 'from pathlib import Path', "sys.path.insert(0, str(Path('personen').resolve()))", 'from skydd import skriv_over',
      "f = Path('registret.ts')", "f.write_text('för hand\\n', encoding='utf-8')",
      'try:', "    skriv_over(f, 'nytt\\n', 'som det lästes\\n')", "    print('skrev')", 'except SystemExit as e:', '    print(e)',
      "print(repr(f.read_text(encoding='utf-8')))", "skriv_over(f, 'nytt\\n', 'för hand\\n')", "print(repr(f.read_text(encoding='utf-8')))",
      "print(sorted(p.name for p in Path('.').glob('.*.tmp')))"].join('\n'));
    const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'skriv.py'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
    assert.equal(r.status, 0, r.stderr);
    const [stopp, kvar, skrivet, tmp] = r.stdout.trim().split(/\r?\n/);
    assert.match(stopp, /registret\.ts ändrades av någon annan medan den skrevs .+: inget skrevs/);
    assert.equal(kvar, '\'för hand\\n\'', 'the hand edit stays');
    assert.equal(skrivet, '\'nytt\\n\'', 'with the text as read, it is written');
    assert.equal(tmp, '[]', 'no temporary file is left');
  } finally { t.done(); }
});

test('the doll\'s measures are read as JSON: what the measuring tool prints is never run as code', {skip}, () => {
  const t = sandbox(), before = t.text();
  try {
    t.put('svar.txt', `(require('fs').writeFileSync('kord.txt', 'x'), ${MEASURES})`);
    const r = t.run();
    assert.notEqual(r.status, 0, r.said);
    assert.match(r.said, /docka-matt\.ts gav inte dockans mått som JSON/);
    assert.equal(t.has('kord.txt'), false, 'the tool\'s answer was not run');
    assert.equal(t.text(), before);
  } finally { t.done(); }
});

test('a row of the register that cannot be read stops steg 3, and nothing around the dolls is lost', {skip}, () => {
  for (const [what, rows, after] of [
    ['a quoted name', `${CAMILA}\n  "anna": {"person":"anna-berg","model":"standarddocka_anna.glb"},`, ''],
    ['a row that is no JSON', `${CAMILA}\n  anna: {"person":"anna-berg",},`, ''],
    ['a doll twice', `${CAMILA}\n${CAMILA}`, ''],
  ]) {
    const t = sandbox(`${HEAD}export const PERSONDOCKOR: Record<string, PersonDocka> = {\n${rows}\n};\n${after}`), before = t.text();
    try {
      const r = t.run();
      assert.notEqual(r.status, 0, `${what}: ${r.said}`);
      assert.match(r.said, /dockan\/kropp\/persondockor\.ts: raden .+ går inte att läsa/, what);
      assert.equal(t.text(), before, `${what}: the register is untouched`);
    } finally { t.done(); }
  }
  // What follows the dolls in the file stays where it is.
  const tail = '\nexport const FORVALD = \'camila\';\n';
  const t = sandbox(`${HEAD}export const PERSONDOCKOR: Record<string, PersonDocka> = {\n${CAMILA}\n};\n${tail}`);
  try {
    const r = t.run();
    assert.equal(r.status, 0, r.said);
    assert.ok(t.text().endsWith(`};\n${tail}`), t.text());
    assert.match(t.text(), /^ {2}vera: \{"person":"vera-holm"/m);
  } finally { t.done(); }
});
