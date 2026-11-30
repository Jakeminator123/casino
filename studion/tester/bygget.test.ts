// Skyddar: att studions bygge typkontrollerar först och inte bygger vid fel, och att kontrollen går före första bygget
// (Nexts typer för sidorna skrivs först med next typegen). Förr föll tsc före första bygget på "Cannot find name
// 'LayoutProps'", och bygget kontrollerade inte själv. Att det verkligen är så prövas med npm --prefix studion/sidor run
// types och run build; här hålls ordningen i skripten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const sidor = path.resolve(import.meta.dirname, '../sidor');
const read = (rel: string) => readFileSync(path.join(sidor, rel), 'utf8');

test('the check writes Next\'s route types before it runs tsc', () => {
  const types = read('scripts/types.mjs');
  const typegen = types.indexOf("'typegen'"), tsc = types.indexOf("[compiler, '--noEmit'");
  assert.ok(typegen > 0 && tsc > 0, 'both steps are there');
  assert.ok(types.indexOf('if (!routeTypes(require)) return 1;') < tsc, 'the types first, and a failure stops the check');
});

test('the build runs the check first and builds nothing when it fails', () => {
  const build = read('scripts/build.mjs');
  const check = build.indexOf("resolve('scripts/types.mjs')"), stop = build.indexOf('process.exit(1)', check), next = build.indexOf('await import(pathToFileURL(next).href)');
  assert.ok(check > 0 && stop > check && next > stop, 'types.mjs, then a stop on its failure, then Next');
  assert.equal(JSON.parse(read('package.json')).scripts.build, 'node scripts/build.mjs');
  assert.equal(JSON.parse(read('package.json')).scripts.types, 'node scripts/types.mjs');
});
