import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {cross, dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {liveFrame, liveSee} from '../../standarden/table-live.ts';
import {bilden, ensam, type Motion} from '../editor/rorelse.ts';
import {dollNamed} from '../kropp/doll.ts';
import {axesOf, local} from '../kropp/hand-pose.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {BALL} from '../kropp/lyft.ts';
import {fonster} from '../verktyg/lyft/fler.ts';
import type {Frame, Lyft, Sida} from '../verktyg/lyft/smasaker.ts';

const las = (fil: string) => JSON.parse(readFileSync(new URL(fil, import.meta.url), 'utf8'));
const lyft: Lyft & {rorelser: {hoger: {kat: string}[]}; handkontroll: {sida: Sida; synligaSekunder: number[]}} = las('../../live-bj/data/lyft/fler/danilo-svep-a1s-a23.json');
const ommatta = new Set(lyft.handkontroll.synligaSekunder);
const bildbredd = (p: Vec3[]) => {
  const uv = p.map(x => liveSee(x)!);
  return Math.max(...uv.flatMap(a => uv.map(b => Math.hypot(a.x - b.x, a.y - b.y))));
};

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
        // Mät från handleden längs långfingrets ben även när de synliga
        // fingrarna kröks in mot handflatan på vägen över bordet.
        const leder = [0, 9, 10, 11, 12];
        const storlek = leder.slice(1).reduce((summa, led, i) => summa + length(sub(p[led], p[leder[i]])), 0);
        assert.ok(storlek > 0.185 && storlek < 0.196, `ruta ${t}: ${storlek} m från handled genom långfingrets leder`);
        // Storleken jämförs i rutorna där handen mättes om (handkontrollen). Före dem är lyftets hand i vilan
        // för liten i bilden: dess utsträckning växer 24 % på rutan där ommätningen börjar.
        if (ommatta.has(lyft.frames[t].t)) kvoter.push(bildbredd(p) / bildbredd(m));
      }
    }
    if (kvoter.length) {
      const median = kvoter.sort((a, b) => a - b)[Math.floor(kvoter.length / 2)];
      assert.ok(Math.abs(median - 1) < 0.12, `handens utsträckning i livekameran: ${median} av de mätta punkternas`);
    }
  }
});

test('knogarna vid den verifierade högerhandleden bestämmer handens synliga sida i mellanrutorna', () => {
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
  const plan = (p: number[][]) => unit(cross(sub(p[5] as Vec3, p[0] as Vec3), sub(p[17] as Vec3, p[0] as Vec3)));
  const oga = liveFrame().position;
  for (const namn of ['grund', 'camila', 'viktor']) {
    const m: Motion = las(`../rorelser/lyft-${namn}-fler-danilo-svep-a1s-a23.json`), foljd = ensam(m, 4);
    for (const tid of [0.24, 0.59]) {
      const {p, w} = bilden(foljd, tid).frame.R;
      assert.ok(dot(plan(p), unit(sub(oga, w as Vec3))) < 0, namn + ' visar handryggen vid ' + tid);
    }
    let fore = plan(bilden(foljd, 5 / m.fps).frame.R.p);
    for (let steg = 5 * 8 + 1; steg <= 21 * 8; steg++) {
      const ny = plan(bilden(foljd, steg / (8 * m.fps)).frame.R.p);
      assert.ok(dot(fore, ny) > Math.cos(8 * Math.PI / 180), namn + ' tvärvrider handflatan i ruta ' + steg / 8);
      fore = ny;
    }
  }
});
