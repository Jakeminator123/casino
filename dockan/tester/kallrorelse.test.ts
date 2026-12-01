import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {GRUND} from '../kropp/doll.ts';
import {byggKallrorelse} from '../verktyg/lyft/kallrorelse.ts';
import type {Lyft} from '../verktyg/lyft/smasaker.ts';
import {bilden, ensam, spelbartKallsegment, takt} from '../editor/rorelse.ts';
import {adressAv, kallsegmentAv, lasTagning, saknade} from '../editor/tagning.ts';

const lyft: Lyft = JSON.parse(readFileSync(new URL('../../live-bj/data/lyft/danilo-mitten-plats-4.json', import.meta.url), 'utf8'));
const segment = {id: 'prov-mitten-plats-4', hand: 'H', kat: 'GIV'};
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));

test('källan behåller båda armarna, ansiktet, filmens tider och redovisar varje saknad fingerform', () => {
  const m = byggKallrorelse(GRUND, lyft, segment);
  assert.deepEqual(m.kallsegment.sekunder, lyft.film_seconds);
  for (const sida of ['R', 'L'] as const) {
    let saknas = 0;
    for (const [i, f] of m.frames.entries()) {
      const led = f[sida], raw = lyft.frames[i];
      assert.equal(f.t, raw.t);
      assert.equal(f.card, null);
      assert.deepEqual(f.a, raw.a);
      assert.ok(Math.abs(dist(led.s, led.e) - GRUND.upperArm) < 1e-8);
      assert.ok(Math.abs(dist(led.w, led.e) - GRUND.forearm) < 1e-8);
      assert.deepEqual(led.p[0], led.w);
      assert.equal(f.synligaFingrar[sida], raw[sida].p !== null);
      if (!raw[sida].p) saknas++;
    }
    assert.equal(m.kallsegment.saknadeHandrutor[sida], saknas);
    assert.ok(m.frames.some(f => dist(f[sida].w, m.frames[0][sida].w) > 0.1));
  }
  const bit = lyft.frames.slice(3, 11);
  const annan = byggKallrorelse(GRUND, {...lyft, frames: bit, frameCount: bit.length}, {...segment, id: 'A-V-8', hand: 'V'});
  assert.deepEqual(annan.frames, m.frames.slice(3, 11));
});

test('editorn kan spela ett mätt stycke med ojämna ändrutor, utan aktivt eller nästa skokort', () => {
  const rutor = lyft.frames.slice(0, 3).map((f, i) => ({...f, t: 10 + [0, 0.015, 0.05][i]}));
  const m = byggKallrorelse(GRUND, {...lyft, frames: rutor, frameCount: 3}, segment);
  const f = ensam(spelbartKallsegment(m), 4);
  assert.equal(takt(f).langd, m.frames.at(-1)!.t - m.frames[0].t);
  assert.ok(f.kallsegment);
  for (let i = 0; i < rutor.length; i++) {
    const b = bilden(f, rutor[i].t - rutor[0].t);
    assert.equal(b.nasta, null);
    assert.deepEqual(b.lagda, []);
    assert.deepEqual(b.frame.R.p, m.frames[i].R.p);
  }
});

test('en källtagning öppnar handens eller huvudets segment igen, med kamera och eget frö', () => {
  for (const [namn, id] of [['kallsegment-a-h-66', 'A-H-66'], ['kallsegment-b-huvud-347', 'B-huvud-347']]) {
    const {tagning: t} = lasTagning({version: 2, namn: '', titel: '', docka: 'grund',
      spelas: {rorelser: [namn], sekvens: false}, andringar: [], fart: null, uttryck: {hallet: null, lagda: []},
      liv: {delar: ['blinkning'], fro: 991}, utseende: {nyckel: false}, kamera: {namn: 'plats1'},
      synligt: {bord: true, stol: false, platser: true}});
    assert.ok(t);
    assert.deepEqual(t.liv, {fro: 991, delar: ['blinkning']});
    assert.equal(adressAv(t).kallsegment, id);
    assert.equal(kallsegmentAv(namn), id);
    assert.equal(saknade(t, ['grund'], new Set()), null);
  }
});
