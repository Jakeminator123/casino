// Skyddar: att studion går på den Node som är prövad. Ett intervall (rotens package.json engines.node), samma i
// studions sidor, med Voltas version inne i det, och en kontroll som start.ts och servern gör innan något annat.
// Före 2026-11-30 frågade start.ts bara efter huvudversionen (24.0 och 25 släpptes igenom), och sidornas intervall
// var ett annat än rotens.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {NODE_RANGE, nodeFits, nodeProblem} from '../server/node-version.ts';

const repo = path.resolve(import.meta.dirname, '../..');
const pkg = (rel: string) => JSON.parse(readFileSync(path.join(repo, rel), 'utf8'));

test('one interval for Node: the root\'s, the same in the studio\'s pages and their lock file, with Volta\'s version in it', () => {
  const root = pkg('package.json'), sidor = pkg('studion/sidor/package.json');
  assert.equal(NODE_RANGE, root.engines.node);
  assert.equal(sidor.engines.node, NODE_RANGE, 'studion/sidor/package.json');
  assert.equal(pkg('studion/sidor/package-lock.json').packages[''].engines.node, NODE_RANGE, 'studion/sidor/package-lock.json');
  for (const volta of [root.volta.node, sidor.volta.node]) assert.ok(nodeFits(volta), `Volta's ${volta}`);
});

test('the check lets in only what the interval says: not 24.0, not 25', () => {
  for (const v of ['24.0.0', '24.2.0', '24.22.2', '25.0.0', '25.3.1', '22.18.0', '26.0.0', 'v23.11.0', 'x']) assert.equal(nodeFits(v, '>=24.22.3 <25'), false, v);
  for (const v of ['24.22.3', 'v24.22.3', '24.23.0', '24.99.99']) assert.equal(nodeFits(v, '>=24.22.3 <25'), true, v);
  assert.equal(nodeProblem('24.22.3', '>=24.22.3 <25'), null);
  assert.match(nodeProblem('25.0.0', '>=24.22.3 <25') ?? '', /Studion behöver Node >=24\.22\.3 <25 \(den här datorn har 25\.0\.0\)/);
  assert.throws(() => nodeFits('24.22.3', '^24'), /går inte att läsa/, 'an interval this check cannot read is said, never passed');
  assert.equal(nodeProblem(), null, 'this run of the tests is on a Node inside the interval');
});

test('start.ts and the server ask nodeProblem before anything else', () => {
  const start = readFileSync(path.join(repo, 'start.ts'), 'utf8'), server = readFileSync(path.join(repo, 'studion/server/server.ts'), 'utf8');
  assert.ok(start.indexOf('nodeProblem()') > 0 && start.indexOf('nodeProblem()') < start.indexOf('spawnSync(process.execPath'), 'start.ts');
  assert.doesNotMatch(start, /process\.versions\.node/, 'no second check of its own');
  const main = server.indexOf('if(import.meta.main!==false){');
  assert.ok(main > 0 && server.indexOf('nodeProblem()', main) - main < 120, 'the server, first in its commands');
});
