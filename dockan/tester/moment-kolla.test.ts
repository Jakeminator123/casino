import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {DATA} from '../verktyg/lyft/smasaker.ts';
import {kollaMoment, type MomentMotion} from '../verktyg/moment-kolla.ts';

test('persondockans kontroll behandlar byggda klipp, mätta handbanor och ogiltiga ändlägen var för sig', t => {
  const rot = mkdtempSync(path.join(tmpdir(), 'moment-kolla-')), d = path.join(rot, 'dockan/rorelser');
  t.after(() => rmSync(rot, {recursive: true, force: true}));
  mkdirSync(d, {recursive: true}); mkdirSync(path.join(rot, 'live-bj/data'), {recursive: true});
  writeFileSync(path.join(rot, 'live-bj/data/handbanor.json'), JSON.stringify({'KORT-IN': {kalla: 'frasse', franSekund: 10, tillSekund: 12,
    punkter: [{t: 0, R: [0, 0, 0], L: [0, 0, 0]}, {t: 2, R: [0, 0, 0.1], L: [0.1, 0, 0]}]}}));
  const ank = JSON.parse(readFileSync(path.join(DATA, 'ankare-vila-grund.json'), 'utf8'));
  const poses = {A1: 'ankare-vila-grund'};
  writeFileSync(path.join(d, 'ankare-vila-grund.json'), JSON.stringify(ank));
  const f = path.join(d, 'lyft-grund-markertest.json');
  const m: MomentMotion = {doll: 'grund', fps: 30, frameCount: 2, hip: ank.hip, ankare: {borjan: 'A1', slut: 'A1'},
    made: {moment: {id: 'MARKER-UT'}, egen: 'Byggd för vårt bord.'},
    frames: [0, 1].map(() => ({...structuredClone(ank.frame), bord: [{slag: 'marker', c: [1, 0, 0], antal: 3}]}))};
  writeFileSync(path.join(d, 'samling-grund.json'), JSON.stringify({ankare: poses}));
  writeFileSync(f, JSON.stringify(m));
  const run = spawnSync(process.execPath, ['dockan/verktyg/lyft-kolla.ts', '--json', f], {encoding: 'utf8'});
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const [rapport] = JSON.parse(run.stdout);
  assert.equal(rapport.underlag, 'byggd rörelse'); assert.equal(rapport.handledMotFonstretMm, null);
  const granska = () => kollaMoment(f, m, {ankare: poses}, undefined, () => () => {});
  m.frames[1].bord![0].c = [1.1, 0, 0];
  assert.ok(granska().sparrar.some(x => x.vad.includes('utan handkontakt')));
  m.frames[1].h[0] += 0.01;
  assert.ok(granska().sparrar.some(x => x.vad.includes('skarven')));
  m.made.moment = {id: 'KORT-IN'};
  m.made.handbana = {fil: 'live-bj/data/handbanor.json', kalla: 'frasse', franSekund: 0, tillSekund: 1};
  assert.ok(granska().sparrar.some(x => x.varst.includes('Handbanans källa')));
  m.made.handbana.franSekund = 10; m.made.handbana.tillSekund = 12;
  assert.match(granska().underlag, /uppmätt handledsbana för takten, byggda grepp/);
});
