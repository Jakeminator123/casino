// Skyddar: att studions bygge typkontrollerar först och inte bygger vid fel, att kontrollen går före första bygget
// (Nexts typer för sidorna skrivs först med next typegen), och att kontrollen väntar på ett bygge i samma mapp i stället
// för att skriva om typerna under det (bygglåset, scripts/lock.mjs). Förr föll tsc före första bygget på "Cannot find
// name 'LayoutProps'", bygget kontrollerade inte själv, och npm run types raderade .next/types mitt i någon annans bygge.
// Att Next verkligen bygger prövas med npm --prefix studion/sidor run build; här hålls ordningen i skripten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const sidor = path.resolve(import.meta.dirname, '../sidor');
const read = (rel: string) => readFileSync(path.join(sidor, rel), 'utf8');

test('the check writes Next\'s route types before it runs tsc', () => {
  const types = read('scripts/types.mjs');
  const typegen = types.indexOf("'typegen'"), tsc = types.indexOf("[compiler, '--noEmit'");
  assert.ok(typegen > 0 && tsc > 0, 'both steps are there');
  assert.ok(types.indexOf('if (!routeTypes(require)) return 1;') < tsc, 'the types first, and a failure stops the check');
});

test('the build takes the lock, runs the check and builds nothing when it fails', () => {
  const build = read('scripts/build.mjs');
  const lock = build.indexOf('await takeBuildLock()'), check = build.indexOf('check([])'), stop = build.indexOf('process.exit(1)', check), next = build.indexOf('await import(pathToFileURL(next).href)');
  assert.ok(lock > 0 && check > lock && stop > check && next > stop, 'the lock, types.mjs, then a stop on its failure, then Next');
  assert.equal(JSON.parse(read('package.json')).scripts.build, 'node scripts/build.mjs');
  assert.equal(JSON.parse(read('package.json')).scripts.types, 'node scripts/types.mjs');
});

test('the check waits for a build in the same folder, and leaves its types alone meanwhile', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bygget-')), typer = path.join(dir, '.next/types/routes.d.ts');
  mkdirSync(path.dirname(typer), {recursive: true}); writeFileSync(typer, 'byggets typer');
  // (ett bygge håller låset: ägaren är den här processen, som lever)
  mkdirSync(path.join(dir, '.next-build.lock')); writeFileSync(path.join(dir, '.next-build.lock', `owner-${process.pid}-${randomUUID()}`), '');
  const child = spawn(process.execPath, [path.join(sidor, 'scripts/types.mjs')], {cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  let said = ''; child.stdout.on('data', b => { said += b; }); child.stderr.on('data', b => { said += b; });
  const closed = new Promise(done => child.on('close', done));
  try {
    for (const start = Date.now(); !/Väntar på min tur/.test(said) && child.exitCode === null && Date.now() - start < 15_000;) await new Promise(r => setTimeout(r, 50));
    assert.match(said, /Väntar på min tur/, 'it waits for the build');
    assert.equal(readFileSync(typer, 'utf8'), 'byggets typer', "and the build's route types are where they were");
  } finally { child.kill(); await closed; rmSync(dir, {recursive: true, force: true}); }
  assert.equal(existsSync(dir), false);
});
