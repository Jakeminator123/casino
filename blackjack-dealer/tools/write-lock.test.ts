// Skyddar: hans domar och data – låset som registren hans ord står i skrivs under (tools/write-lock.ts): ett skadat
// låsfil gör inte varje skrivning omöjlig, och en ändring för hand medan bytet av filen väntar skrivs aldrig över.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import fsp from 'node:fs/promises';
import {syncBuiltinESMExports} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {lockFile, replaceText, withLock} from './write-lock.ts';

test('a damaged lock file is made again, and a lock file stays empty', async (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'write-lock-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const file = lockFile(root, 'data/register.json');
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, 'inte en databas, men den är lång nog att se ut som en: '.repeat(4));
  assert.equal(await withLock(root, 'data/register.json', async () => 'skrivet'), 'skrivet', 'a file with content in its place');
  assert.equal(statSync(file).size, 0, 'the lock writes nothing in its file');
  rmSync(file); mkdirSync(path.join(file, 'inuti'), {recursive: true});
  assert.equal(await withLock(root, 'data/register.json', async () => 'skrivet'), 'skrivet', 'a folder in its place');
  assert.equal(await withLock(root, 'data/register.json', async () => 'igen'), 'igen', 'and the made one holds');
});

test('a hand edit while the rename waits is never written over', async (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'write-lock-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const file = path.join(root, 'register.json');
  writeFileSync(file, 'som det lästes');
  // A reader holds the file at the first rename (EPERM on Windows), and a hand edit lands in that moment.
  const rename = fsp.rename;
  let first = true;
  fsp.rename = (async (from: string, to: string) => {
    if (first) { first = false; writeFileSync(file, 'ändrat för hand'); throw Object.assign(new Error('EPERM: operation not permitted, rename'), {code: 'EPERM'}); }
    return rename(from, to);
  }) as typeof fsp.rename;
  syncBuiltinESMExports();
  try { assert.equal(await replaceText(file, 'det nya', 'som det lästes'), false, 'refused: the file changed'); }
  finally { fsp.rename = rename; syncBuiltinESMExports(); }
  assert.equal(readFileSync(file, 'utf8'), 'ändrat för hand');
  assert.deepEqual(readdirSync(root), ['register.json'], 'no temporary file is left');
});
