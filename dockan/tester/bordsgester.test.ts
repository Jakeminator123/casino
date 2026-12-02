// Bestående kontrakt mellan rörelsebygget och uppspelaren: föremål rör sig i
// handens takt, högarna försvinner först vid insamling och omriktningen finns
// på varje persondocka. Allt i provet är tal ur Git.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {CARD, add, dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE} from '../../standarden/table-live.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {provaRorelse} from '../verktyg/kropp-prov.ts';
import {paKortet} from '../verktyg/lyft/kortet.ts';
import {armIBalenAv, BALEN, iRullen} from '../verktyg/lyft/armen.ts';
import type {Frame} from '../verktyg/lyft/smasaker.ts';
import type {Bordssak} from '../verktyg/lyft/bordsgester.ts';

type Ruta = Frame & {bord?: Bordssak[]};
type Klipp = {frames: Ruta[]; hip: Vec3; made: {moment: {id: string; plats?: string}}; insamling?: {kallplatser: string[]; allaPlatser: Ruta[]}};
const las = (docka: string, namn: string): Klipp => JSON.parse(readFileSync(new URL('../rorelser/lyft-' + docka + '-' + namn + '.json', import.meta.url), 'utf8'));
const avstand = (a: Vec3, b: Vec3) => length(sub(a, b));
const fingerAv = (f: Frame, c: Vec3) => Math.min(...[...f.R.p, ...f.L.p].map(p => avstand(p, c)));
const platser = Array.from({length: 7}, (_, i) => i + 1);

for (const [namn, docka] of Object.entries(LIVE_DOLLS)) {
  test(namn + ': bordsgesterna håller för kroppen, alla sju platser och alla sju kort', () => {
    const filer = ['byt-vila', 'vand-eget', 'kort-in', ...platser.flatMap(n =>
      ['peka-p' + n, 'peka-pekfinger-p' + n, 'marker-lyft-ut-p' + n, 'marker-lyft-in-p' + n, 'marker-ut-p' + n, 'marker-in-p' + n, ...platser.map(m => 'ratta-p' + n + 'c' + m)])];
    for (const fil of filer) {
      const klipp = las(namn, fil);
      assert.deepEqual(provaRorelse({frames: klipp.frames, hip: klipp.hip}, docka).filter(x => x.hard), [], fil);
      for (const sida of ['R', 'L'] as const) {
        const matt = (f: Frame) => {
          const h = f[sida];
          return {
            bal: armIBalenAv(f.R.s, f.L.s, klipp.hip, h.s, h.e, h.w, docka),
            handled: Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(h.w, h.e)), unit(sub(h.p[9], h.p[0])))))) * 180 / Math.PI
          };
        };
        // Rättningen börjar i givens egen handställning. Den får aldrig öka
        // ett överskridande som redan finns i den ställningen.
        const arv = fil.startsWith('ratta-') ? matt(klipp.frames[0]) : {bal: 0, handled: 0};
        for (const [t, f] of klipp.frames.entries()) {
          const m = matt(f);
          assert.ok(m.bal <= Math.max(BALEN.tol, arv.bal) + 1e-8, fil + ' ' + sida + ' bål i ruta ' + t);
          assert.ok(m.handled <= Math.max(50, arv.handled) + 0.05, fil + ' ' + sida + ' handled i ruta ' + t);
          assert.ok(iRullen(f[sida], docka).arm <= 0.001, fil + ' ' + sida + ' bordskant i ruta ' + t);
        }
      }
    }
    for (const n of platser) {
      const pekning = las(namn, 'peka-pekfinger-p' + n).frames;
      const p = pekning[19].R.p, mal = LIVE.betMarks[n - 1];
      assert.deepEqual(pekning[0].R, pekning.at(-1)!.R);
      assert.ok(p[17][1] < p[5][1], 'lillfingersidan nedåt: P' + n);
      assert.ok(avstand(p[8], p[5]) > avstand(p[12], p[9]), 'utsträckt pekfinger: P' + n);
      const platt = (v: Vec3): Vec3 => unit([v[0], 0, v[2]]);
      assert.ok(dot(platt(sub(p[8], p[5])), platt(sub(mal, p[8]))) > 0.88, 'riktat mot P' + n);
      for (const m of platser) {
        const {frames, made} = las(namn, 'ratta-p' + n + 'c' + m), start = frames[0], slut = frames.at(-1)!;
        assert.equal(made.moment.plats, 'P' + n + '.C' + m);
        assert.ok(avstand(start.card.l, slut.card.l) > 0.04, 'kortet rättas till');
        assert.deepEqual(start.R, slut.R, 'högern slutar i givens egen ställning');
      }
    }
  });

  test(namn + ': högen och markernas väg går att spela utan att ett föremål försvinner', () => {
    for (const n of platser) {
      const ut = las(namn, 'marker-ut-p' + n), in0 = las(namn, 'marker-in-p' + n);
      assert.deepEqual(ut.frames[0].bord, in0.frames.at(-1)!.bord);
      assert.deepEqual(ut.frames.at(-1)!.bord, in0.frames[0].bord);
      const lyftUt = las(namn, 'marker-lyft-ut-p' + n), lyftIn = las(namn, 'marker-lyft-in-p' + n);
      assert.deepEqual(lyftUt.frames[0].bord, lyftIn.frames.at(-1)!.bord);
      assert.deepEqual(lyftUt.frames.at(-1)!.bord, lyftIn.frames[0].bord);
      for (const lyft of [lyftUt, lyftIn]) {
        assert.ok(Math.max(...lyft.frames.map(f => f.bord![0].c[1])) > 0.05, 'markerna lyfts från filten');
        for (const f of lyft.frames.filter(f => f.bord![0].c[1] > 0)) {
          const c = f.bord![0].c, h = f[n <= 3 ? 'L' : 'R'].p;
          assert.equal(f.bord![0].antal, 3);
          for (const k of [4, 8]) {
            assert.ok(Math.abs(Math.hypot(h[k][0]-c[0], h[k][2]-c[2]) - 0.027) < 0.001, 'fingerdynan vid kanten');
            assert.ok(Math.abs(h[k][1] - c[1] - 0.0082) < 0.001, 'fingerdynan i markerns höjd');
          }
          assert.ok(dot(unit(sub(h[4], c)), unit(sub(h[8], c))) < -0.75, 'tumme och pekfinger håller om var sin sida');
        }
      }
      const satt = ut.frames.at(-1)!.bord![0];
      assert.equal(satt.slag, 'marker');
      assert.ok(avstand(satt.c, LIVE.betMarks[n - 1]) < 0.0002);
      for (const klipp of [ut, in0]) {
        klipp.frames.forEach((f, i) => {
          assert.equal(f.bord!.length, 1);
          const m = f.bord![0]; assert.equal(m.antal, 3); assert.equal(m.c[1], 0);
          if (i && avstand(m.c, klipp.frames[i - 1].bord![0].c) > 0.0002)
            assert.ok(fingerAv(f, m.c) < 0.03, 'ett finger vid markernas kant medan de skjuts');
        });
      }
    }
    const insamling = las(namn, 'kort-in');
    assert.deepEqual(insamling.insamling!.kallplatser, ['D', 'P4', 'P2', 'P1']);
    assert.equal(insamling.insamling!.allaPlatser.length, insamling.frames.length);
    for (const [samling, antal] of [[insamling.frames, 12], [insamling.insamling!.allaPlatser, 16]] as const) {
      for (const f of samling) {
        assert.equal(f.bord!.reduce((sum, h) => sum + h.antal, 0), antal);
        const buren = f.bord!.find(h => h.plats === 'hand');
        if (buren) {
          // Hela kortytan bär: tumdynan kan ligga över änden av ett 88 mm långt kort.
          const v = buren.yaw ?? 0, l: Vec3 = [Math.sin(v),0,Math.cos(v)], n: Vec3 = [0,1,0];
          const ytor = [buren.c, add(buren.c,[0,buren.antal*CARD.thickness,0])].map(c => ({c,l,n}));
          const luft = Math.min(...[...f.R.p,...f.L.p].flatMap(p => ytor.map(k => avstand(p,paKortet(k,p,0)))));
          assert.ok(luft <= 0.012, 'handen når den burna buntens papper, glapp '+luft);
        }
      }
      assert.equal(samling.at(-1)!.bord![0].plats, 'lada');
      assert.equal(samling.at(-1)!.bord![0].antal, antal);
      assert.ok(samling.some(f => f.bord!.some(h => h.plats === 'hand' && h.c[1] > LIVE.box.height)));
    }

    const v = las(namn, 'vand-eget').frames;
    assert.ok(v[0].card.n[1] < -0.99 && v.at(-1)!.card.n[1] > 0.99);
    for (const f of v.filter(f => Math.abs(f.card.n[1]) < 0.98)) {
      const kontakt = Math.min(...f.L.p.map(p => avstand(p, paKortet(f.card, p, 0))));
      assert.ok(kontakt < 0.018, 'vänsterhanden följer kortkanten vid vändningen');
    }
    assert.deepEqual(v[0].L, v.at(-1)!.L);
  });
}
