import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CARD, add, cross, dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {platsensKamera} from '../../standarden/kameror.ts';
import {liveSee} from '../../standarden/table-live.ts';
import {bilden, ensam, type Motion} from '../editor/rorelse.ts';
import {BALL} from '../kropp/lyft.ts';
import {boneLengths, handFaults} from '../kropp/hand-rule.ts';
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

  test(namn + ' följer Danilos handled till lådkanten och öppnar nypet efter släppet', () => {
    const m: Motion = JSON.parse(readFileSync(new URL('../rorelser/lyft-' + namn + '-kort-in.json', import.meta.url), 'utf8'));
    const foljd = ensam(m, 1);
    for (let i = 130; i <= 141; i++) {
      const arm = m.frames[i].R, kallarm = film.frames[i].R;
      assert.ok(Math.abs(arm.e[1] - kallarm.e[1]) < 0.015, 'armbågens höjd över samma filt i ruta ' + i);
      assert.ok(arm.e[1] < arm.s[1], 'armbågen under axeln som i filmen i ruta ' + i);
    }
    for (let i = 133; i <= 135; i++) {
      const arm = m.frames[i].R, kallarm = film.frames[i].R;
      assert.ok(Math.abs(arm.w[1] - kallarm.w[1]) < 0.010, 'mätt handledshöjd före lådkanten i ruta ' + i);
    }
    let fore = bilden(foljd, 131 / m.fps).frame.R;
    const riktning = (h: typeof fore) => unit(sub(h.p[9] as Vec3, h.w as Vec3));
    for (let steg = 131*8 + 1; steg <= 139*8; steg++) {
      const nu = bilden(foljd, steg / (8*m.fps)).frame.R;
      assert.ok(dot(riktning(fore), riktning(nu)) > Math.cos(2.5 * Math.PI / 180), 'greppet vrids jämnt i ruta ' + steg/8);
      assert.ok(length(sub(nu.e as Vec3, fore.e as Vec3)) < 0.005, 'sammanhängande armbåge i ruta ' + steg/8);
      fore = nu;
    }
    const fingerben = boneLengths(m.frames[0].R.p as Vec3[]);
    const slapp = m.frames.findIndex(f => f.bord?.some(b => b.plats === 'lada' && !b.tumgrepp));
    assert.ok(slapp > 0);
    for (let steg = slapp*8; steg <= (m.frames.length-1)*8; steg++) {
      const hand = bilden(foljd, steg / (8*m.fps)).frame.R;
      assert.deepEqual(handFaults(hand.p as Vec3[], 1, fingerben, null), [], 'den fria handen efter släppet i ruta ' + steg/8);
    }
  });
}
