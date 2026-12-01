import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CARD, add, cross, dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {platsensKamera} from '../../standarden/kameror.ts';
import {liveSee} from '../../standarden/table-live.ts';
import {bilden, ensam, type Motion} from '../editor/rorelse.ts';
import {BALL} from '../kropp/lyft.ts';
import {paKortet} from '../verktyg/lyft/kortet.ts';
import type {Lyft} from '../verktyg/lyft/smasaker.ts';

const film: Lyft = JSON.parse(readFileSync(new URL('../../live-bj/data/lyft/handmoment/kort-in.json', import.meta.url), 'utf8'));
const oga = platsensKamera(1), upp = cross(unit(cross(oga.forward, [0, 1, 0])), oga.forward);
const bildhojd = (p: Vec3) => {
  const d = sub(p, oga.position);
  return dot(d, upp) / dot(d, oga.forward);
};

for (const namn of ['grund', 'camila', 'viktor']) {
  test(namn + ' skjuter sista bunten med låg högerarm före avlyftet', () => {
    const m: Motion = JSON.parse(readFileSync(new URL('../rorelser/lyft-' + namn + '-kort-in.json', import.meta.url), 'utf8'));
    const foljd = ensam(m, 1);
    // Rutor 120–126: armbågen ligger under axeln i livekameran medan
    // handleden sveper längs filten. Höjden ökar först på vägen över lådan.
    for (let steg = 120 * 8; steg <= 137 * 8; steg++) {
      const ruta = steg / 8, f = bilden(foljd, ruta / m.fps).frame, arm = f.R;
      const bunt = f.bord!.find(b => b.plats === 'hand')!;
      assert.equal(bunt.antal, 12);
      if (ruta <= 126) {
        const kallarm = film.frames[Math.round(ruta)].R;
        assert.ok(liveSee(kallarm.e)!.y > liveSee(kallarm.s)!.y);
        assert.ok(arm.s[1] - arm.e[1] > 0.10, 'armbågen under axeln i ruta ' + ruta);
        assert.ok(bildhojd(arm.e as Vec3) < bildhojd(arm.s as Vec3), 'armbågen under axeln från plats 1');
        assert.ok(bunt.c[1] <= CARD.thickness, 'bunten kvar på filten i ruta ' + ruta);
      }
      const yaw = bunt.yaw ?? 0, l: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)], n: Vec3 = [0, 1, 0];
      for (const [finger, hojd] of [[4, bunt.antal * CARD.thickness], [8, 0]]) {
        const kort = {c: add(bunt.c as Vec3, [0, hojd, 0]), l, n}, p = arm.p[finger] as Vec3;
        assert.ok(length(sub(p, paKortet(kort, p, 0))) <= BALL(finger) + 0.002, 'grepp om bunten i ruta ' + ruta);
      }
    }
  });
}
