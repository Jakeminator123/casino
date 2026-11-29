// Skyddar: beställningarnas förlaga – en dockas film förs bara in på en docka som finns (tools/doll-reference-put.ts --doll:
// grunddockan eller en persons docka, standarden/standard.ts dockor och dockan/kropp/persondockor.ts), och prövas innan något
// skrivs: en film på en docka som inte finns syns aldrig i Karta.
//   node --test tools/doll-reference-put.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const BJ = path.resolve(import.meta.dirname, '..');
const kor = (...args: string[]) => spawnSync(process.execPath, ['tools/doll-reference-put.ts', ...args], {cwd: BJ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});

test('a doll film is put only on a doll that exists, before anything is read or written', () => {
  const register = readFileSync(path.join(BJ, 'data/rendered-references.json'), 'utf8');
  for (const doll of ['danilo', 'frasse', 'nisse']) {
    const r = kor('finns-inte.mp4', '--id', 'docka-prov-doll', '--from', 'READY-C', '--to', 'P5.C1', '--doll', doll, '--dry');
    assert.notEqual(r.status, 0, doll); assert.match(r.stderr, new RegExp(`--doll ${doll}: ingen docka heter så\\. Dockorna är grund`), doll);
  }
  // grunddockan passes the doll and stops first at the film, which is not there
  const r = kor('finns-inte.mp4', '--id', 'docka-prov-doll', '--from', 'READY-C', '--to', 'P5.C1', '--doll', 'grund', '--dry');
  assert.notEqual(r.status, 0); assert.match(r.stderr, /finns-inte\.mp4 är ingen film som finns/);
  assert.equal(readFileSync(path.join(BJ, 'data/rendered-references.json'), 'utf8'), register, 'the register is untouched');
});
