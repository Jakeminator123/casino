// Skyddar: hans pengar i anropens namn (personen/skydd.py anropets_kannetecken, som personen/ny_dealer.py och
// personen/rundfilm.py sätter sist i varje namn). Liggaren (filmen/runway-api.ts) tar ett namn en enda gång: två olika anrop,
// till exempel samma film i 720p och i 1080p, ska aldrig få samma namn, och samma anrop alltid samma, så att ett som redan
// är lagt aldrig läggs igen. Kännetecknet är sha256 över anropets body och innehållet i filerna det skickar; en fil som ett
// annat betalt anrop gör (en ankarbild) räknas med sin sökväg, så att namnet inte byts när bilden har kommit. Rundfilmernas
// namn är desamma som innan funktionen delades. Kör Python; utan Python hoppas provet över och säger det.
//   node --test personen/tester/anropsnamn.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const CASINO = path.resolve(import.meta.dirname, '../..'), VENV = path.join(CASINO, 'live-bj/python/.venv');
const PYTHON = [path.join(VENV, 'Scripts/python.exe'), path.join(VENV, 'bin/python')].find(existsSync) ?? 'python';
const python = (args: string[]) => spawnSync(PYTHON, ['-X', 'utf8', '-I', ...args], {cwd: CASINO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000});
const hasPython = python(['-c', 'import sys; sys.exit(sys.version_info < (3, 11))']).status === 0;

/** Kännetecknet för varje body i fallen, räknat från rot, med `gors` som de sökvägar ett annat betalt anrop gör. */
function kannetecken(rot: string, fall: {body: unknown; gors?: string[]}[]): string[] {
  const kod = [
    'import json, sys', "sys.path.insert(0, 'personen')", 'from skydd import anropets_kannetecken',
    'rot, fall = sys.argv[1], json.loads(sys.argv[2])',
    "print(json.dumps([anropets_kannetecken(f['body'], rot, lambda s, g=set(f.get('gors', [])): s in g) for f in fall]))",
  ].join('\n');
  const r = python(['-c', kod, rot, JSON.stringify(fall)]);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout) as string[];
}

const film = (ratio: string, sista = 'ut/k-a3p4c1.png') => ({model: 'kling_4', ratio, duration: 5, promptText: 'The man deals one card.',
  promptImage: [{uri: '$file:ut/k-start.png', position: 'first'}, {uri: `$file:${sista}`, position: 'last'}], referenceVideos: [{uri: '$file:ref.mp4'}]});

test('two different calls never get the same name, and the same call always the same', {skip: !hasPython && 'Python 3.11 saknas'}, () => {
  const rot = mkdtempSync(path.join(tmpdir(), 'anropsnamn-'));
  try {
    writeFileSync(path.join(rot, 'ref.mp4'), 'dockans film');
    const [a, b, c, a2] = kannetecken(rot, [{body: film('auto_1080p')}, {body: film('auto_720p')}, {body: film('auto_720p', 'ut/k-a2m.png')}, {body: film('auto_1080p')}]);
    for (const x of [a, b, c]) assert.match(x, /^[0-9a-f]{10}$/);
    assert.equal(new Set([a, b, c]).size, 3, 'the film in 1080p, in 720p, and in 720p to the handover are three calls');
    assert.equal(a2, a, 'the same call written again has the same name: the ledger refuses it a second time');
    // (the content of a file it sends is part of it: a new film of the doll is a new call, under the same path)
    writeFileSync(path.join(rot, 'ref.mp4'), 'en annan film av dockan');
    const [ny] = kannetecken(rot, [{body: film('auto_1080p')}]);
    assert.notEqual(ny, a);
  } finally { rmSync(rot, {recursive: true, force: true}); }
});

test('a picture another paid call makes counts by its path: the name does not change when it has come', {skip: !hasPython && 'Python 3.11 saknas'}, () => {
  const rot = mkdtempSync(path.join(tmpdir(), 'anropsnamn-'));
  try {
    writeFileSync(path.join(rot, 'ref.mp4'), 'dockans film');
    const gors = ['ut/k-start.png', 'ut/k-a3p4c1.png'];
    const [fore] = kannetecken(rot, [{body: film('auto_1080p'), gors}]);
    // The anchor pictures are fetched (and scaled) after the call was first written; then steg 6 is written again.
    mkdirSync(path.join(rot, 'ut'));
    for (const f of gors) writeFileSync(path.join(rot, f), `bilden ${f}`);
    const [efter, utan] = kannetecken(rot, [{body: film('auto_1080p'), gors}, {body: film('auto_1080p')}]);
    assert.equal(efter, fore, 'a film already placed is never placed again under a new name');
    assert.notEqual(utan, fore, '(a file that no paid call makes is counted by its content when it is there)');
  } finally { rmSync(rot, {recursive: true, force: true}); }
});

test('the round films keep the names they had: the shared function counts as personen/rundfilm.py did', {skip: !hasPython && 'Python 3.11 saknas'}, () => {
  const rot = mkdtempSync(path.join(tmpdir(), 'anropsnamn-'));
  try {
    for (const [f, text] of [['person-0.png', 'A1'], ['person-90.png', 'A1V'], ['referens-1.mp4', 'rundan']]) writeFileSync(path.join(rot, f), text);
    const body = {model: 'kling_4', ratio: 'auto_720p', duration: 3, promptImage: [{position: 'first', uri: '$file:person-0.png'}, {position: 'last', uri: '$file:person-90.png'}],
      referenceVideos: [{uri: '$file:referens-1.mp4'}], promptText: 'Locked camera, one continuous shot.'};
    // (rundfilm.py before 2026-12-02: sha256 over the body with sorted keys, then each file's digest in the order first, last, reference)
    const kod = [
      'import hashlib, json, sys', 'from pathlib import Path', 'rot, body = Path(sys.argv[1]), json.loads(sys.argv[2])',
      'h = hashlib.sha256(json.dumps(body, sort_keys=True).encode())',
      "for f in ('person-0.png', 'person-90.png', 'referens-1.mp4'):",
      '    with (rot / f).open("rb") as x: h.update(hashlib.file_digest(x, "sha256").digest())',
      'print(json.dumps(h.hexdigest()[:10]))',
    ].join('\n');
    const r = python(['-c', kod, rot, JSON.stringify(body)]);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(kannetecken(rot, [{body}]), [JSON.parse(r.stdout)]);
  } finally { rmSync(rot, {recursive: true, force: true}); }
});
