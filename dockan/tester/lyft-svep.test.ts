import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {liveSee} from '../../standarden/table-live.ts';
import {dollNamed} from '../kropp/doll.ts';
import {axesOf, local} from '../kropp/hand-pose.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {BALL} from '../kropp/lyft.ts';
import {fonster} from '../verktyg/lyft/fler.ts';
import type {Frame, Lyft} from '../verktyg/lyft/smasaker.ts';

const las = (fil: string) => JSON.parse(readFileSync(new URL(fil, import.meta.url), 'utf8'));
const lyft: Lyft & {rorelser: {hoger: {kat: string}[]}} = las('../../live-bj/data/lyft/fler/danilo-svep-a1s-a23.json');

test('i insatsvilan följer vänstertummen en sammanhängande väg förbi pekfingret', () => {
  for (const namn of ['grund', 'viktor', 'camila']) {
    const ankare = las('../rorelser/ankare-fler-' + namn + '-a1s.json');
    for (const nummer of [1, 2]) {
      const mot = las('../rorelser/lyft-' + namn + '-fler-danilo-stilla-a1s-' + nummer + '.json');
      const frames: Frame[] = mot.frames;
      assert.deepEqual(frames[0], ankare.frame);
      assert.deepEqual(frames.at(-1), ankare.frame);
      const tumspetsar = frames.map(({L}) => local(L.p, axesOf(L.p, -1))[4]);
      for (let t = 1; t < frames.length; t++) {
        const fel = handFaults(frames[t].L.p, -1, null, null).filter(f => f.kind === 'i varandra' && f.fingers.includes(0));
        assert.deepEqual(fel, [], namn + ' tumkontakt i ruta ' + t);
        assert.ok(length(sub(tumspetsar[t], tumspetsar[t - 1])) < 0.006,
          namn + ': tummen hoppar inom handflatan i ruta ' + t + ', Danilos väntan ' + nummer);
      }
    }
  }
});

test('i insatsvilan ligger högerhanden på filten mot lådan med tummen bredvid pekfingret', () => {
  const vantor = ['danilo-stilla-a1s-1', 'danilo-stilla-a1s-2', 'frasse-stilla-a1s-1', 'frasse-stilla-a1s-2', 'danilo-vila-2', 'danilo-vila-3', 'frasse-vila-3', 'frasse-vila-6'];
  for (const namn of ['grund', 'viktor', 'camila']) {
    for (const vantan of vantor) {
      const frames: Frame[] = las(`../rorelser/lyft-${namn}-fler-${vantan}.json`).frames;
      frames.forEach(({R}, t) => {
        const a = axesOf(R.p, 1), fore = unit(sub(R.w, R.e)), tumme = local(R.p, a)[4];
        // Handleden böjs mot lillfingret som källans, aldrig mot tummen (dit kan en handled knappt 20°).
        const motTummen = -Math.sign(tumme[2]) * Math.atan2(dot(fore, a.across), dot(fore, a.forward)) * 180 / Math.PI;
        assert.ok(motTummen < 0, `${namn} ${vantan} ruta ${t}: handleden böjd ${motTummen.toFixed(0)}° mot tummen`);
        assert.ok(R.p[4][1] - BALL(4) < 0.012, `${namn} ${vantan} ruta ${t}: tumtoppen ${((R.p[4][1] - BALL(4)) * 1000).toFixed(0)} mm över filten`);
        const tillPekfingret = Math.min(...[5, 6, 7, 8].map(k => length(sub(R.p[4], R.p[k]))));
        assert.ok(tillPekfingret > 0.02, `${namn} ${vantan} ruta ${t}: tumtoppen ${(tillPekfingret * 1000).toFixed(0)} mm från pekfingret`);
      });
    }
  }
});

test('i insatssvepet går högern lugnt och lågt med handflatan ned på alla kroppar och grundhanden har sin egen storlek', () => {
  // Jakob 2026-12-02 (anteckning 343): grunddockan behöver inte följa källans hand i svepet. Vägen över bordet och
  // takten är filmens; handen visar ryggen, vrids lugnt och går nära filten.
  for (const namn of ['grund', 'camila', 'viktor']) {
    const mot: {frames: Frame[]; hip: Vec3} = las(`../rorelser/lyft-${namn}-fler-danilo-svep-a1s-a23.json`);
    const fran = mot.frames[0], till = mot.frames.at(-1)!;
    const frames = fonster(dollNamed(namn), lyft, {hip: mot.hip, frame: fran}, {hip: mot.hip, frame: till});
    assert.deepEqual(frames[0], fran);
    assert.deepEqual(frames.at(-1), till);
    frames.forEach(({R}, t) => {
      const a = axesOf(R.p, 1), grader = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * 180 / Math.PI;
      assert.ok(grader(-a.palm[1]) < 15, `${namn} ruta ${t}: handflatan ${grader(-a.palm[1]).toFixed(0)}° från nedåt`);
      const luft = Math.min(...R.p.map((p, k) => p[1] - BALL(k)));
      assert.ok(luft < 0.025, `${namn} ruta ${t}: handen ${(luft * 1000).toFixed(0)} mm över filten`);
      if (t) {
        const b = axesOf(frames[t - 1].R.p, 1), vrid = grader((dot(a.forward, b.forward) + dot(a.palm, b.palm) + dot(a.across, b.across) - 1) / 2);
        assert.ok(vrid < 8, `${namn} ruta ${t}: handen vrids ${vrid.toFixed(1)}° på en ruta`);
      }
      if (namn === 'grund') {
        // (handen i storleken mellan, bygg_docka.py HANDEN: som grunddockans egen hand, inte förstorad eller krympt i svepet)
        const leder = [0, 9, 10, 11, 12], kedja = (p: Vec3[]) => leder.slice(1).reduce((summa, led, i) => summa + length(sub(p[led], p[leder[i]])), 0);
        const storlek = kedja(R.p), egen = kedja(dollNamed('grund').hand!.right);
        assert.ok(Math.abs(storlek - egen) < 0.004 && egen < 0.185, `ruta ${t}: ${storlek} m från handled genom långfingrets leder (handen ${egen} m)`);
      }
    });
  }
});

test('den ommätta högerhanden i insatssvepet stämmer med lyftets hand och handled', () => {
  const ommatt: {rutor: {f: number; t: number; kroppshandledPx: number[]; hand: {bildPx: number[][]; utsnitt: number[]} | null}[]} =
    las('../../live-bj/data/handkontroll/danilo-svep-a1s-a23.json');
  for (const r of ommatt.rutor) {
    const film = lyft.frames.find(f => f.t === r.t)!;
    if (!r.hand) { assert.equal(film.R.p, null); continue; }
    const p = r.hand.bildPx;
    assert.ok(r.hand.utsnitt.length >= 2);
    assert.ok(Math.hypot(p[0][0] - r.kroppshandledPx[0], p[0][1] - r.kroppshandledPx[1]) <= 35);
    const v = (q: number[][]) => (q[5][0] - q[0][0]) * (q[17][1] - q[0][1]) - (q[5][1] - q[0][1]) * (q[17][0] - q[0][0]);
    const tillbaka = film.R.p!.map(p => {const k = liveSee(p)!; return [k.x, k.y];});
    assert.equal(Math.sign(v(tillbaka)), Math.sign(v(p)), 'knogsidan i originalfilm ' + r.f);
  }
});
