import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ensam, rutaVid, type Motion} from '../editor/rorelse.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {boneLengths} from '../kropp/hand-rule.ts';
import {length, sub, type Vec3} from '../../standarden/space.ts';

for (const [namn, docka] of Object.entries(LIVE_DOLLS)) {
  for (const id of ['vand-eget', 'kort-in'])
    test(namn + ' behåller ben och grepp mellan filmrutorna i ' + id, () => {
      const m: Motion = JSON.parse(
        readFileSync(new URL('../rorelser/lyft-' + namn + '-' + id + '.json', import.meta.url), 'utf8')
      );
      const foljd = ensam(m, 4),
        grepp = id === 'vand-eget' ? 'L' : 'R';
      const utan = {...foljd, frames: foljd.frames.map(({filmgrepp, ...ruta}) => ruta)};
      const ben = {L: boneLengths(m.frames[0].L.p as Vec3[]), R: boneLengths(m.frames[0].R.p as Vec3[])};
      assert.equal(foljd.frames[0].filmgrepp, grepp);
      for (let i = 0; i <= (m.frameCount - 1) * 8; i++) {
        const t = i / (8 * m.fps),
          fr = rutaVid(foljd, t).frame,
          lin = rutaVid(utan, t).frame;
        if (i % 8 === 0) {
          assert.deepEqual(fr.L, lin.L);
          assert.deepEqual(fr.R, lin.R);
        }
        for (const j of [4, 8, 12, 16, 20]) assert.deepEqual(fr[grepp].p[j], lin[grepp].p[j]);
        for (const s of ['L', 'R'] as const) {
          const h = fr[s],
            d = (a: number[], b: number[]) => length(sub(a as Vec3, b as Vec3));
          assert.ok(
            Math.abs(d(h.e, h.s) - docka.upperArm) < 0.00015 && Math.abs(d(h.w, h.e) - docka.forearm) < 0.00015,
            s + ' arm i ruta ' + i / 8
          );
          assert.ok(
            boneLengths(h.p as Vec3[]).every((v, k) => Math.abs(v - ben[s][k]) < 0.0005),
            s + ' hand i ruta ' + i / 8
          );
        }
      }
    });
}
