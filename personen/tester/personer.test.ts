// Skyddar: kontraktet mellan en ny dealers väg (personen/ny_dealer.py --lage) och studions sida Avatarer
// (personen/personer.ts, GET /api/personer): sidan läser samma filer som kommandot och säger samma sak om vad som finns, också
// för en person som saknar bilder, mått eller docka; och bara en persons tre egna bilder lämnas ut, aldrig något annat i
// hennes mapp eller utanför den. Behöver ingen media: "bilderna" är några byte text i en tillfällig mapp. Jämförelsen med
// kommandot kör Python; utan Python hoppas den över och säger det.
//   node --test personen/tester/personer.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {STEPS, person, persons, pictureFile} from '../personer.ts';

function sandbox() {
  const root = mkdtempSync(path.join(tmpdir(), 'casino-personer-'));
  const put = (rel: string, text = 'x') => { mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); writeFileSync(path.join(root, rel), text); return rel; };
  return {root, put, done: () => rmSync(root, {recursive: true, force: true})};
}
const pe = 'personen', dk = 'dockan', modeller = 'dockan/bygge/modeller', film = `${pe}/korningar/anna-lind/dockfilm`;
const none = Object.fromEntries(STEPS.map(s => [s, false]));

/** Anna Lind with everything up to the recording. Her doll has its own name (--namn), so her files are named by it. */
function anna(t: ReturnType<typeof sandbox>) {
  for (const f of ['1-portratt.jpg', '2-helfigur.jpg', '3-halvfigur.jpg']) t.put(`${pe}/bilder/anna-lind/${f}`);
  t.put(`${pe}/personer/anna-lind.json`, JSON.stringify({person: 'anna-lind', docka: {namn: 'annal', grund: 'grund', passa: {}}, kroppen: {huvud_h: {varde: 0.22}, huvud_b: {varde: 0.151}}}));
  t.put(`${pe}/korningar/anna-lind/matt-ur-bilder/matning.png`);
  t.put(`${modeller}/docka/standarddocka_annal.glb`);
  t.put(`${dk}/kropp/persondockor.ts`, 'export const PERSONDOCKOR: Record<string, PersonDocka> = {\n  annal: {"person":"anna-lind","model":"standarddocka_annal.glb"},\n};\n');
  t.put(`${dk}/rorelser/samling-annal.json`, JSON.stringify({forval: {p4: 'lyft-annal-p4-danilo', p1: 'lyft-annal-p1-frasse'}}));
  t.put(`${dk}/rorelser/lyft-annal-p4-danilo.json`, '{}'); t.put(`${dk}/rorelser/lyft-annal-p1-frasse.json`, '{}'); t.put(`${dk}/rorelser/lyft-anna-p4-danilo.json`, '{}');
  t.put(`${film}/dockfilm-p4-nyckel.mp4`); t.put(`${film}/dockans-rutor.json`, '{}');
}
/** Her prepared calls: the first take of clip 1 has come, the second (which replaces it) has not. */
function calls(t: ReturnType<typeof sandbox>) {
  t.put(`${film}/anrop/kostnad.json`, JSON.stringify({krediter: {stillbilder: 34, A_kling4: 171, A_alla: 205}}));
  t.put(`${film}/anrop/start.json`, JSON.stringify({expectCredits: 10, ut: `${film}/ut/start.png`}));
  t.put(`${film}/anrop/klipp-1.json`, JSON.stringify({expectCredits: 57, ut: `${film}/ut/klipp-1.mp4`}));
  t.put(`${film}/anrop/klipp-1-t2.json`, JSON.stringify({expectCredits: 71, ut: `${film}/ut/klipp-1-t2.mp4`}));
  t.put(`${film}/anrop/utan-ut.json`, JSON.stringify({expectCredits: 8}));
  t.put(`${film}/ut/start.png`); t.put(`${film}/ut/klipp-1.mp4`);
}

test('a person with only pictures, one with only measures and a folder that is no person', () => {
  const t = sandbox();
  try {
    for (const f of ['1-portratt.jpg', '2-helfigur.PNG', 'anteckning.txt']) t.put(`${pe}/bilder/elin-berg/${f}`);
    t.put(`${pe}/bilder/docka-standard/A1.png`); t.put(`${pe}/bilder/docka-standard/oversikt.jpg`); t.put(`${pe}/bilder/oversikt.jpg`);
    t.put(`${pe}/personer/omar.json`, JSON.stringify({person: 'omar', docka: {namn: 'omar'}, kroppen: {sw: {varde: 0.371}, ua: {varde: 0.28}, langd: {varde: 1.74}, hals: {varde: 0.1}}}));
    const all = persons(t.root);
    assert.deepEqual(all.map(p => p.name), ['elin-berg', 'omar'], 'a folder without one of the three pictures, and a loose file, are no persons');
    const [elin, omar] = all;
    assert.deepEqual(elin.pictures, {portratt: '1-portratt.jpg', helfigur: '2-helfigur.PNG'});
    assert.deepEqual([elin.measures, elin.doll, elin.steps, elin.motions, elin.calls], [null, {name: 'elin', registered: false, built: false}, none, 0, null]);
    assert.deepEqual(omar.pictures, {});
    assert.deepEqual(omar.measures, {langd: 1.74, sw: 0.371, ua: 0.28}, 'only the measures the page shows');
    assert.deepEqual(omar.steps, {...none, matt: true});
  } finally { t.done(); }
});

test('a measure file that cannot be read is no measure, and a doll whose name the command refuses is no doll', () => {
  const t = sandbox();
  try {
    // ny_dealer.py stops on a broken measure file, and refuses a doll's name that is not small letters and digits.
    t.put(`${pe}/bilder/bo/1-portratt.jpg`); t.put(`${pe}/personer/bo.json`, '{"person": ');
    const bo = person(t.root, 'bo');
    assert.deepEqual([bo.measures, bo.steps], [null, none]);
    t.put(`${pe}/bilder/ida/1-portratt.jpg`); t.put(`${pe}/personer/ida.json`, JSON.stringify({person: 'ida', docka: {namn: 'Ida'}}));
    // The model lies there under the small name, which a file system without case would find for "Ida" too.
    t.put(`${modeller}/docka/standarddocka_ida.glb`); t.put(`${dk}/rorelser/samling-ida.json`, '{}'); t.put(`${dk}/rorelser/lyft-Ida-p4.json`, '{}');
    const ida = person(t.root, 'ida');
    assert.deepEqual([ida.doll, ida.steps, ida.motions], [{name: 'Ida', registered: false, built: false}, {...none, matt: true}, 0]);
  } finally { t.done(); }
});

test('what exists of a new dealer is read from her own files, named by her doll', () => {
  const t = sandbox();
  try {
    anna(t);
    assert.deepEqual(person(t.root, 'anna-lind').steps, {...none, matt: true, ritning: true, docka: true, system: true, samling: true, giv: true, dockfilm: true, rutor: true}, 'everything but the calls');
    calls(t);
    const her = person(t.root, 'anna-lind');
    assert.deepEqual(her.doll, {name: 'annal', registered: true, built: true});
    assert.equal(her.steps.anrop, true);
    assert.equal(her.motions, 2, 'her doll\'s motions, not those of a doll whose name hers begins with');
    assert.deepEqual(her.calls, {credits: 205, placed: 1, of: 2, left: 71}, 'the latest take of a clip counts, and a call without a place for its result is not counted');
    assert.deepEqual(her.measures, {huvud_h: 0.22, huvud_b: 0.151});
    // A doll whose default deal has no file, and a row in the register for another doll.
    rmSync(path.join(t.root, dk, 'rorelser/lyft-annal-p4-danilo.json'));
    assert.equal(person(t.root, 'anna-lind').steps.giv, false);
    assert.equal(person(t.root, 'anna-lind', new Set(['anna'])).steps.system, false);
  } finally { t.done(); }
});

// The command runs with the measuring environment's Python where it is set up (live-bj/python/.venv), else with any Python.
const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const hasPython = !spawnSync(PYTHON, ['-c', 'print(1)'], {stdio: 'ignore', timeout: 60000}).error;

test('the page says what ny_dealer.py --lage says, for a person who is begun, for one who is not, and for one with measures and no pictures', {skip: !hasPython && 'Python saknas'}, () => {
  const t = sandbox();
  try {
    anna(t); calls(t);
    t.put(`${pe}/bilder/elin-berg/1-portratt.jpg`);
    for (const f of ['ny_dealer.py', 'skydd.py', 'matt-ur-bilder/personmatt.py']) {
      mkdirSync(path.dirname(path.join(t.root, pe, f)), {recursive: true}); copyFileSync(path.join(CASINO, pe, f), path.join(t.root, pe, f));
    }
    // (omar has measures in Git and no folder of pictures, as every person has in a fresh checkout: --lage only reads,
    // so it says what exists of him too, and that the pictures are not there)
    t.put(`${pe}/personer/omar.json`, JSON.stringify({person: 'omar', docka: {namn: 'omar'}, kroppen: {langd: {varde: 1.74}}}));
    for (const name of ['anna-lind', 'elin-berg', 'omar']) {
      const r = spawnSync(PYTHON, ['-X', 'utf8', '-I', 'personen/ny_dealer.py', name, '--lage'], {cwd: t.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
      assert.equal(r.status, 0, r.stderr);
      if (name === 'omar') { assert.match(r.stdout, /standardbilderna: 1-portratt, 2-helfigur, 3-halvfigur är inte gjorda/); assert.equal(existsSync(path.join(t.root, pe, 'bilder/omar')), false, '--lage writes nothing'); }
      const said = [...r.stdout.matchAll(/^  (finns|SAKNAS)\s/gm)].map(m => m[1] === 'finns'), her = person(t.root, name);
      assert.deepEqual(STEPS.map(s => her.steps[s]), said, `${name}: the same steps exist, in the order the command lists them\n${r.stdout}`);
      assert.match(r.stdout, new RegExp(`\\(dockan ${her.doll.name},`), 'the same doll name');
      assert.equal((/^  rörelserna: (.+)$/m.exec(r.stdout)?.[1].split(', ') ?? []).length, her.motions, 'the same motions');
      if (her.calls) assert.match(r.stdout, new RegExp(`med bilderna ${her.calls.credits} krediter .+ ${her.calls.placed} av ${her.calls.of} anrop har sitt resultat på plats; kvar att lägga: ${her.calls.left} krediter\\.`));
      else assert.doesNotMatch(r.stdout, /de betalda stegen/);
    }
  } finally { t.done(); }
});

test('only a person\'s three own pictures are handed out', () => {
  const t = sandbox();
  try {
    t.put(`${pe}/bilder/elin-berg/1-portratt.jpg`); t.put(`${pe}/bilder/elin-berg/hemligt.txt`); t.put(`${pe}/bilder/elin-berg/referens/3-halvfigur.jpg`);
    assert.equal(path.basename(pictureFile(t.root, 'elin-berg', 'portratt') ?? ''), '1-portratt.jpg');
    for (const [name, kind] of [['elin-berg', 'helfigur'], ['elin-berg', 'halvfigur'], ['elin-berg', 'hemligt'], ['elin-berg', '../../.env'], ['../bilder/elin-berg', 'portratt'], ['elin-berg/referens', 'halvfigur'], ['', 'portratt'], ['ingen', 'portratt']])
      assert.equal(pictureFile(t.root, name, kind), null, `${name} ${kind}`);
  } finally { t.done(); }
});
