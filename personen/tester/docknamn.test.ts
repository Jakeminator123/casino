// Skyddar: grunddockans samling och en annan persons docka mot en ny dealers namn (personen/ny_dealer.py och
// personen/matt-ur-bilder/personmatt.py namnet_upptaget). Varje fil en docka får heter efter hennes namn (standarddocka_<namn>.glb,
// lyft-<namn>-*.json, samling-<namn>.json), så ett namn med fel form stannar innan något körs, och ett upptaget namn (grund,
// man, de riktiga dealrarna, en docka i MATT, en annan persons) är upptaget också med stora bokstäver. Kör Python; utan
// Python hoppas provet över och säger det (Pythons utskrift läses som UTF-8, -X utf8).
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
