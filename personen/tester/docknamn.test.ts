// Skyddar: grunddockans samling och en annan persons docka mot en ny dealers namn (personen/ny_dealer.py och
// personen/matt-ur-bilder/personmatt.py namnet_upptaget). Varje fil en docka får heter efter hennes namn (standarddocka_<namn>.glb,
// lyft-<namn>-*.json, samling-<namn>.json), så ett namn med fel form stannar innan något körs, och ett upptaget namn (grund,
// man, de riktiga dealrarna, en docka i MATT, en annan persons) är upptaget också med stora bokstäver. En annan persons fil
// som inte går att läsa stoppar prövningen: den tolkas aldrig som en person utan docka, så två dockor får aldrig samma
// namn. Kör Python; utan Python hoppas provet över och säger det (Pythons utskrift läses som UTF-8, -X utf8).
//   node --test personen/tester/docknamn.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

// From the repo root, as the command is written; with the measuring environment's Python where it is set up, else any Python.
const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const python = (args: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', ...args], {cwd: CASINO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
const harPython = !python(['-c', 'print(1)']).error;

test('a dealer\'s doll name of the wrong form stops ny_dealer.py before anything runs', {skip: !harPython && 'Python saknas'}, () => {
  for (const namn of ['Grund', 'GRUND', '1anna', 'anna-berg', 'Anna']) {
    const r = python(['personen/ny_dealer.py', 'ingen-sadan-person', '--namn', namn, '--steg', '3-6']);
    assert.notEqual(r.status, 0, namn);
    assert.match(r.stderr + r.stdout, /små bokstäver och siffror och börjar med en bokstav/, `${namn}: ${r.stderr}`);
  }
  // (ett namn med rätt form går förbi formen och stannar först på att personens bilder saknas)
  const r = python(['personen/ny_dealer.py', 'ingen-sadan-person', '--namn', 'anna', '--steg', '3-6']);
  assert.notEqual(r.status, 0); assert.match(r.stderr + r.stdout, /personen\/bilder\/ingen-sadan-person\/ finns inte/);
});

test('a taken doll name is taken whatever its capitals: grunddockan, the man, the real dealers, MATT and another person', {skip: !harPython && 'Python saknas'}, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'docknamn-'));
  try {
    mkdirSync(path.join(dir, 'personer'));
    writeFileSync(path.join(dir, 'personer', 'anna-berg.json'), JSON.stringify({docka: {namn: 'anna', grund: 'grund', passa: {}}}));
    const kod = [
      'import json, sys', 'from pathlib import Path', "sys.path.insert(0, 'personen/matt-ur-bilder')", 'import personmatt as p',
      'M = p.las_matt(); p.las_matt = lambda: M; p.ROT = Path(sys.argv[1])',
      "fall = [('Grund', 'x'), ('GRUND', 'x'), ('grund', 'x'), ('Man', 'x'), ('Danilo', 'x'), ('FRASSE', 'x'), ('Anna', 'annan'), ('anna', 'anna-berg'), ('Bo', 'bo'), ('Kim', 'x')]",
      "print(json.dumps([p.namnet_upptaget(n, person, {'kim': 'kim-lind'}) for n, person in fall], ensure_ascii=False))",
    ].join('\n');
    const r = python(['-c', kod, dir]);
    assert.equal(r.status, 0, r.stderr);
    const svar = JSON.parse(r.stdout) as (string | null)[];
    const [grund, GRUND, grundLiten, man, danilo, frasse, anna, egen, bo, kim] = svar;
    for (const s of [grund, GRUND, grundLiten]) assert.match(s ?? '', /grunddockans namn/);
    assert.match(man ?? '', /mannens namn/); assert.match(danilo ?? '', /riktiga dealrarna/); assert.match(frasse ?? '', /riktiga dealrarna/);
    assert.match(anna ?? '', /hör redan till anna-berg/, 'another person\'s doll, written with a capital');
    assert.equal(egen, null, 'her own name is hers'); assert.equal(bo, null, 'a free name is free');
    assert.match(kim ?? '', /hör till kim-lind/, 'a doll in persondockor.ts');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('a person\'s file that cannot be read stops the name\'s check: it is never taken to hold no doll', {skip: !harPython && 'Python saknas'}, () => {
  // (anna-berg's doll is anna: with her file broken, a new person asking for anna would get the same name as she has)
  const dir = mkdtempSync(path.join(tmpdir(), 'docknamn-'));
  try {
    mkdirSync(path.join(dir, 'personer'));
    const kod = [
      'import json, sys', 'from pathlib import Path', "sys.path.insert(0, 'personen/matt-ur-bilder')", 'import personmatt as p',
      'M = p.las_matt(); p.las_matt = lambda: M; p.ROT = Path(sys.argv[1])',
      'try:', "    svar = {'svar': p.namnet_upptaget('anna', 'annan')}", 'except SystemExit as e:', "    svar = {'stopp': str(e)}",
      'print(json.dumps(svar, ensure_ascii=False))',
    ].join('\n');
    for (const [what, text] of [['half a file', '{"person": "anna-berg", "docka": {"namn": "an'], ['a list', '[1, 2]'], ['a doll that is no object', '{"docka": "anna"}'], ['a name that is no text', '{"docka": {"namn": 7}}']]) {
      writeFileSync(path.join(dir, 'personer', 'anna-berg.json'), text);
      const r = python(['-c', kod, dir]);
      assert.equal(r.status, 0, r.stderr);
      const svar = JSON.parse(r.stdout) as {svar?: string | null; stopp?: string};
      assert.equal(svar.svar, undefined, `${what}: not read as free (${JSON.stringify(svar)})`);
      assert.match(svar.stopp ?? '', /personen\/personer\/anna-berg\.json går inte att läsa/, what);
    }
    // (a person without a doll yet, and her own broken file, stop nothing: there is no other doll's name to read)
    writeFileSync(path.join(dir, 'personer', 'anna-berg.json'), JSON.stringify({person: 'anna-berg'}));
    writeFileSync(path.join(dir, 'personer', 'annan.json'), '{"halv');
    assert.deepEqual(JSON.parse(python(['-c', kod, dir]).stdout), {svar: null});
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
