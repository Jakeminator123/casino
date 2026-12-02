// Skyddar: att ett nytt foto ger nya kroppsmått (personen/matt-ur-bilder/personmatt.py sam_svaret, som matt_ur_bilder.py
// frågar innan SAM 3D Body körs). SAM:s svar för helfiguren och halvfiguren sparas i mätningens arbete och används igen,
// men bara när det är läst ur en bild med just det innehållet (bildens sha256) och med just den versionen av läsningen
// (SAM_VERSION). Ett nytt foto under samma namn, en ny version, ett svar från före stämpeln, ett som inte går att läsa och ett
// utan sin yta läses om. SAM behövs inte för provet; utan Python hoppas det över och säger det.
//   node --test personen/tester/sam-svaret.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const python = (args: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', ...args], {cwd: CASINO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
const hasPython = python(['-c', 'import sys; sys.exit(sys.version_info < (3, 10))']).status === 0;

/** Vad personmatt.sam_svaret säger om helfigurens sparade svar i arb, för bilden bild: svaret, eller null när bilden ska läsas om; och SAM_VERSION och bildens sha256 som skydd.py räknar den. */
function fraga(arb: string, bild: string, version?: number): {svar: unknown; version: number; sha: string} {
  const kod = [
    'import json, sys', "sys.path[:0] = ['personen/matt-ur-bilder', 'personen']", 'import personmatt as p', 'from skydd import filens_sha256',
    'arb, bild = sys.argv[1], sys.argv[2]', 'sha = filens_sha256(bild)',
    "svar = p.sam_svaret(arb, 'helfigur', sha, *([int(sys.argv[3])] if len(sys.argv) > 3 else []))",
    "print(json.dumps({'svar': svar, 'version': p.SAM_VERSION, 'sha': sha}))",
  ].join('\n');
  const r = python(['-c', kod, arb, bild, ...(version === undefined ? [] : [String(version)])]);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test('a saved SAM answer is used only for the picture it was read from, and only by the same version of the reading', {skip: !hasPython && 'Python saknas'}, () => {
  const arb = mkdtempSync(path.join(tmpdir(), 'sam-svaret-'));
  try {
    const bild = path.join(arb, '2-helfigur.jpg'), sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
    writeFileSync(bild, 'det första fotot');
    const {version} = fraga(arb, bild);
    assert.equal(fraga(arb, bild).sha, sha(bild), 'the picture\'s sha256');
    // No answer yet: it is read.
    assert.equal(fraga(arb, bild).svar, null);
    // The answer as sam_bild.py writes it, with the picture and the reading it is from, and the surface beside it: it is used.
    const svar = {bild: '2-helfigur.jpg', punkter: [[0, 0, 0]], kalla_sha256: sha(bild), version};
    writeFileSync(path.join(arb, 'helfigur.json'), JSON.stringify(svar)); writeFileSync(path.join(arb, 'helfigur.yta.npy'), 'ytan');
    assert.deepEqual(fraga(arb, bild).svar, svar);
    // Another version of the reading: read again.
    assert.equal(fraga(arb, bild, version + 1).svar, null);
    // A new photo under the same name: read again, never measured with the old photo's answer.
    writeFileSync(bild, 'ett nytt foto av en annan kropp');
    assert.equal(fraga(arb, bild).svar, null);
    // An answer from before the stamp, one that cannot be read, and one without its surface: read again.
    const nu = {...svar, kalla_sha256: sha(bild)};
    writeFileSync(path.join(arb, 'helfigur.json'), JSON.stringify(nu));
    assert.deepEqual(fraga(arb, bild).svar, nu, '(the answer for the new photo)');
    writeFileSync(path.join(arb, 'helfigur.json'), JSON.stringify({bild: '2-helfigur.jpg', punkter: [[0, 0, 0]]}));
    assert.equal(fraga(arb, bild).svar, null, 'an answer from before the stamp');
    writeFileSync(path.join(arb, 'helfigur.json'), '{"halv');
    assert.equal(fraga(arb, bild).svar, null, 'an answer that cannot be read');
    writeFileSync(path.join(arb, 'helfigur.json'), JSON.stringify(nu)); rmSync(path.join(arb, 'helfigur.yta.npy'));
    assert.equal(fraga(arb, bild).svar, null, 'an answer without its surface');
  } finally { rmSync(arb, {recursive: true, force: true}); }
});
