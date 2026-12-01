import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {length, sub, type Vec3} from '../../standarden/space.ts';
import {liveSee} from '../../standarden/table-live.ts';
import {dollNamed} from '../kropp/doll.ts';
import {fonster} from '../verktyg/lyft/fler.ts';
import type {Frame, Lyft} from '../verktyg/lyft/smasaker.ts';

const las = (fil: string) => JSON.parse(readFileSync(new URL(fil, import.meta.url), 'utf8'));
const lyft: Lyft & {rorelser: {hoger: {kat: string}[]}} = las('../../live-bj/data/lyft/fler/danilo-svep-a1s-a23.json');
const bildbredd = (p: Vec3[]) => {
  const uv = p.map(x => liveSee(x)!);
  return Math.max(...uv.flatMap(a => uv.map(b => Math.hypot(a.x - b.x, a.y - b.y))));
};

test('i insatssvepet vänder den synliga högertummen inåt på alla kroppar och grundhanden har sina 19 cm', () => {
  for (const namn of ['grund', 'camila', 'viktor']) {
    const mot: {frames: Frame[]; hip: Vec3} = las(`../rorelser/lyft-${namn}-fler-danilo-svep-a1s-a23.json`);
    const fran = mot.frames[0], till = mot.frames.at(-1)!;
    const frames = fonster(dollNamed(namn), lyft, {hip: mot.hip, frame: fran}, {hip: mot.hip, frame: till});
    assert.deepEqual(frames[0], fran);
    assert.deepEqual(frames.at(-1), till);
    const kvoter: number[] = [];
    for (let t = 0; t < frames.length / 2; t++) {
      const m = lyft.frames[t].R.p, p = frames[t].R.p;
      if (!m) continue;
      if (m[4][0] - m[20][0] > 0.015) {
        assert.ok(p[4][0] > p[20][0], `${namn} ruta ${t}: tumspetsen gick ut på fel sida om lillfingret`);
      }
      if (namn === 'grund') {
        const storlek = Math.max(...p.flatMap(a => p.map(b => length(sub(a, b)))));
        assert.ok(storlek > 0.185 && storlek < 0.196, `ruta ${t}: ${storlek} m`);
        kvoter.push(bildbredd(p) / bildbredd(m));
      }
    }
    if (kvoter.length) {
      const median = kvoter.sort((a, b) => a - b)[Math.floor(kvoter.length / 2)];
      assert.ok(Math.abs(median - 1) < 0.1, `handens utsträckning i livekameran: ${median} av de mätta punkternas`);
    }
  }
});
