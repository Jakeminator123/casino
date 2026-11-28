// Skyddar: kontraktet för en persons docka (Jakob 2026-11-28: en persons docka är grunddockan skalad efter personen, och
// den ärver hela samlingen). doll.ts persondocka bygger dockan ur personens egna mått och sätter henne där grunddockan
// sitter; lyft-till-docka.ts korSamling ger henne samma samling som grunddockan har (dealer3d/data/samling-grund.json):
// varje ankare, väntan, giv och väg, med samma förval, under hennes namn och räknad på hennes egen kropp. Personen här är
// påhittad och rörelserna skrivs till en tillfällig mapp; dealer3d/data rörs inte.
//   node --test dealer3d/tests/persondocka.test.ts
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {GRUND, persondocka} from '../src/doll.ts';
import type {PersonDocka} from '../src/persondockor.ts';
import {DATA, korSamling} from '../tools/lyft-till-docka.ts';
import type {Vec3} from '../../src/space.ts';

/** En påhittad person, bredare och med längre armar än grunddockan: modellens mått som docka-matt.ts skriver dem. */
const PERSON: PersonDocka = {person: 'prov-person', model: 'standarddocka_prov.glb', shouldersApart: 0.362, head: [0, 0.232, 0.085], headRadius: 0.112,
  upperArm: 0.286, forearm: 0.27, trunk: 0.44, neck: [0, 0.105, -0.006], hand: GRUND.hand!, about: {}};
const avstand = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
type Limb = {s: Vec3; e: Vec3; w: Vec3};
type Ruta = {R: Limb; L: Limb};

test('en persons docka är grunddockan skalad efter personen: hennes egna mått, där grunddockan sitter', () => {
  const d = persondocka('prov', PERSON);
  assert.equal(d.name, 'prov');
  for (const k of ['kind', 'behindEdge', 'shoulderHeight', 'x', 'edge'] as const) assert.equal(d.place[k], GRUND.place[k], `platsen: ${k}`);
  assert.deepEqual([d.upperArm, d.forearm, d.place.shouldersApart, d.place.trunk, d.place.headRadius], [0.286, 0.27, 0.362, 0.44, 0.112]);
  assert.deepEqual(d.shape, GRUND.shape, 'samma former kring lederna som grunddockan');
  assert.equal(d.hipBelowFelt, Math.round((0.44 - GRUND.place.shoulderHeight) * 10000) / 10000, 'höften under filten följer av hennes bål');
});

test('en persons docka ärver grunddockans hela samling, räknad på hennes kropp', () => {
  const ut = mkdtempSync(path.join(tmpdir(), 'persondocka-'));
  try {
    const d = persondocka('prov', PERSON);
    korSamling(d, ut);
    const somHennes = (namn: string) => namn.replace(/(^|-)grund(-|$|\.)/, '$1prov$2');
    const grundens = readdirSync(DATA).filter(n => /(?:^|-)grund(?:-|\.json$)/.test(n)).sort(), hennes = readdirSync(ut).sort();
    assert.ok(grundens.length > 60, `grunddockans samling finns: ${grundens.length} filer`);
    assert.deepEqual(hennes, grundens.map(somHennes).sort(), 'samma filer som grunddockans, under hennes namn');
    const samling = (dir: string, namn: string) => JSON.parse(readFileSync(path.join(dir, `samling-${namn}.json`), 'utf8')) as {docka: string; forval: Record<string, string>; kortplatser: Record<string, {varianter: {hela: string}[]}>};
    const g = samling(DATA, 'grund'), h = samling(ut, 'prov');
    assert.equal(h.docka, 'prov');
    assert.deepEqual(h.forval, Object.fromEntries(Object.entries(g.forval).map(([k, v]) => [k, somHennes(v)])), 'samma förval för varje plats och väntan');
    assert.deepEqual(Object.keys(h.kortplatser), Object.keys(g.kortplatser), 'varianter till samma kortplatser');
    for (const [id, p] of Object.entries(h.kortplatser)) assert.deepEqual(p.varianter.map(v => v.hela), g.kortplatser[id].varianter.map(v => somHennes(v.hela)), id);
    // varje rörelse och ankare är hennes: hennes namn, hennes axlar och hennes överarm i första och sista rutan
    for (const fil of hennes.filter(n => n !== 'samling-prov.json')) {
      const m = JSON.parse(readFileSync(path.join(ut, fil), 'utf8')) as {doll: string; frame?: Ruta; frames?: Ruta[]};
      assert.equal(m.doll, 'prov', fil);
      for (const f of m.frames ? [m.frames[0], m.frames.at(-1)!] : [m.frame!]) {
        assert.ok(Math.abs(avstand(f.R.s, f.L.s) - PERSON.shouldersApart) < 0.001, `${fil}: axlarna ${avstand(f.R.s, f.L.s).toFixed(4)} m isär`);
        assert.ok(Math.abs(avstand(f.R.s, f.R.e) - PERSON.upperArm) < 0.001 && Math.abs(avstand(f.L.s, f.L.e) - PERSON.upperArm) < 0.001, `${fil}: överarmen`);
      }
    }
  } finally { rmSync(ut, {recursive: true, force: true}); }
});
