// Skyddar: kontraktet för en persons docka (Jakob 2026-11-28: en persons docka är grunddockan skalad efter personen, och
// den ärver hela samlingen). doll.ts persondocka bygger dockan ur personens egna mått (axlarna, armarna, bålen, halsen,
// huvudet och handen) och sätter henne där grunddockan sitter; lyft-till-docka.ts korSamling ger henne samma samling som
// grunddockan har (dockan/rorelser/samling-grund.json): varje ankare, väntan, giv och väg, med samma förval, under hennes namn
// och räknad på hennes egen kropp, i varje ruta. Rörelsens rutor bär armarnas leder och handens punkter, och axlarna rör sig
// som i grunddockans rörelse med hennes bredd; huvudets och halsens storlek bär dockan (och modellen), och i rutorna går
// huvudet som i grunddockans. Personen här är påhittad, med en hand 4 % större än grunddockans, och rörelserna skrivs till
// en tillfällig mapp; dockan/rorelser rörs inte.
//   node --test dockan/tester/persondocka.test.ts
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {GRUND, dollFrame, persondocka, type DollHand} from '../kropp/doll.ts';
import type {PersonDocka} from '../kropp/persondockor.ts';
import {DATA, korSamling} from '../verktyg/lyft-till-docka.ts';
import type {Vec3} from '../../standarden/space.ts';

const r4 = (x: number) => Math.round(x * 10000) / 10000;
const storre = (p: Vec3[], k: number) => p.map(q => q.map(x => r4(x * k)) as Vec3);
/** Grunddockans hand gjord 4 % större: formerna, greppet, vilan och den naturliga vänstern; lägena (at) är var de mättes. */
const G = GRUND.hand!, K = 1.04;
const HAND: DollHand = {...G, right: storre(G.right, K), left: storre(G.left, K), grip: {right: storre(G.grip!.right, K), left: storre(G.grip!.left, K)},
  rest: {...G.rest!, right: storre(G.rest!.right, K), left: storre(G.rest!.left, K)}, natural: {...G.natural!, left: storre(G.natural!.left, K)}};
/** En påhittad person, bredare, med längre armar, större huvud och större hand än grunddockan: modellens mått som docka-matt.ts skriver dem. */
const PERSON: PersonDocka = {person: 'prov-person', model: 'standarddocka_prov.glb', shouldersApart: 0.362, head: [0, 0.232, 0.085], headRadius: 0.112,
  upperArm: 0.286, forearm: 0.27, trunk: 0.44, neck: [0, 0.105, -0.006], hand: HAND, about: {}};
const avstand = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mitt = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** Handens ben: från handleden till varje fingers första led och vidare ut (MediaPipes 21 punkter). */
const BEN = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20]];
const benen = (p: Vec3[]) => BEN.map(([a, b]) => avstand(p[a], p[b]));
type Limb = {s: Vec3; e: Vec3; w: Vec3; p: Vec3[]};
type Ruta = {R: Limb; L: Limb; h: Vec3};

test('en persons docka är grunddockan skalad efter personen: hennes egna mått, där grunddockan sitter', () => {
  const d = persondocka('prov', PERSON), f = dollFrame(d), m = mitt(f.shoulders[0], f.shoulders[1]);
  assert.equal(d.name, 'prov');
  for (const k of ['kind', 'behindEdge', 'shoulderHeight', 'x', 'edge'] as const) assert.equal(d.place[k], GRUND.place[k], `platsen: ${k}`);
  assert.deepEqual([d.upperArm, d.forearm, d.place.shouldersApart, d.place.trunk, d.place.headRadius], [0.286, 0.27, 0.362, 0.44, 0.112]);
  // hennes huvud och hals, från axlarnas mitt där grunddockan har sin
  const fran = (p: Vec3) => p.map((x, i) => r4(x - m[i]) || 0);
  assert.deepEqual(fran(f.head), PERSON.head, 'huvudets mitt'); assert.equal(f.headRadius, PERSON.headRadius);
  assert.deepEqual(fran(f.neck), PERSON.neck, 'halsen');
  assert.notDeepEqual(PERSON.head, GRUND.place.head, 'ett annat huvud än grunddockans');
  assert.equal(d.hand, HAND, 'hennes hand');
  assert.deepEqual(d.shape, GRUND.shape, 'samma former kring lederna som grunddockan');
  assert.equal(d.hipBelowFelt, r4(0.44 - GRUND.place.shoulderHeight), 'höften under filten följer av hennes bål');
});

// (Det här testet bygger en hel persons samling och tar flera minuter. Kontrollen före push säger i miljön när pushen inte
// rör något av det testet läser (.githooks/check.ts DOLL_BUILD): då hoppas det över med ett ord. För hand körs det alltid.)
const UTAN_BYGGET = process.env.CASINO_PUSH_UTAN_DOCKBYGGET === '1';
test('en persons docka ärver grunddockans hela samling, räknad på hennes kropp i varje ruta', {skip: UTAN_BYGGET ? 'pushen rör inget av dockans bygge' : false}, () => {
  const ut = mkdtempSync(path.join(tmpdir(), 'persondocka-'));
  try {
    const d = persondocka('prov', PERSON);
    korSamling(d, ut);
    const somHennes = (namn: string) => namn.replace(/(^|-)grund(-|$|\.)/, '$1prov$2'), somGrundens = (namn: string) => namn.replace(/(^|-)prov(-|$|\.)/, '$1grund$2');
    const grundens = readdirSync(DATA).filter(n => /(?:^|-)grund(?:-|\.json$)/.test(n)).sort(), hennes = readdirSync(ut).sort();
    assert.ok(grundens.length > 60, `grunddockans samling finns: ${grundens.length} filer`);
    assert.deepEqual(hennes, grundens.map(somHennes).sort(), 'samma filer som grunddockans, under hennes namn');
    const samling = (dir: string, namn: string) => JSON.parse(readFileSync(path.join(dir, `samling-${namn}.json`), 'utf8')) as {docka: string; forval: Record<string, string>; kortplatser: Record<string, {varianter: {hela: string}[]}>};
    const g = samling(DATA, 'grund'), h = samling(ut, 'prov');
    assert.equal(h.docka, 'prov');
    assert.deepEqual(h.forval, Object.fromEntries(Object.entries(g.forval).map(([k, v]) => [k, somHennes(v)])), 'samma förval för varje plats och väntan');
    assert.deepEqual(Object.keys(h.kortplatser), Object.keys(g.kortplatser), 'varianter till samma kortplatser');
    for (const [id, p] of Object.entries(h.kortplatser)) assert.deepEqual(p.varianter.map(v => v.hela), g.kortplatser[id].varianter.map(v => somHennes(v.hela)), id);
    // varje rörelse och ankare är hennes, i varje ruta: hennes namn, hennes axlar, över- och underarm och handens ben, och
    // huvudet går som i grunddockans rörelse (dealerns huvud lagt på hennes kropp)
    const handR = benen(HAND.right), handL = benen(HAND.left);
    let rutor = 0;
    for (const fil of hennes.filter(n => n !== 'samling-prov.json')) {
      const m = JSON.parse(readFileSync(path.join(ut, fil), 'utf8')) as {doll: string; namn?: string; ankare?: {borjan: string; slut: string}; frame?: Ruta; frames?: Ruta[]};
      const gm = JSON.parse(readFileSync(path.join(DATA, somGrundens(fil)), 'utf8')) as {frame?: Ruta; frames?: Ruta[]};
      assert.equal(m.doll, 'prov', fil);
      const fr = m.frames ?? [m.frame!], gr = gm.frames ?? [gm.frame!];
      assert.equal(fr.length, gr.length, `${fil}: lika många rutor som grunddockans`);
      fr.forEach((f, t) => {
        rutor++;
        const var_ = `${fil} ruta ${t}`, bredd = avstand(f.R.s, f.L.s), grundens = avstand(gr[t].R.s, gr[t].L.s);
        // (axlarna: i ankaret, första och sista rutan, hennes bredd. Handbytet A2M är ett ankare mitt i rörelsen: kroppen är
        // där dealerns i samma ruta, lutad och vriden, och axeln skjuts fram mot handen när armen annars inte når
        // (lyft-till-docka.ts AXEL_FRAM), så bredden är inte hennes på millimetern där (1,1 mm ifrån i Frasses byte
        // 2026-11-30). Där, och emellan, rör de sig som dealerns, och avståndet mellan dem
        // följer grunddockans i samma ruta med hennes extra bredd: bålens lutning och vridning flyttar det några millimeter)
        const ankare = t === 0 ? m.ankare?.borjan ?? m.namn : t === fr.length - 1 ? m.ankare?.slut ?? m.namn : 'A2M';
        // (en svans börjar i A3PnCm, givens ruta där handen lämnar kortet: också ett ankare mitt i rörelsen, med armen sträckt mot platsen)
        if (ankare !== 'A2M' && !/^A3P/.test(ankare ?? '')) assert.ok(Math.abs(bredd - PERSON.shouldersApart) < 0.001, `${var_}: axlarna ${bredd.toFixed(4)} m isär i ankaret`);
        assert.ok(Math.abs(bredd - grundens - (PERSON.shouldersApart - GRUND.place.shouldersApart)) < 0.02, `${var_}: axlarna ${bredd.toFixed(4)} m isär mot grunddockans ${grundens.toFixed(4)}`);
        for (const s of ['R', 'L'] as const) {
          assert.ok(Math.abs(avstand(f[s].s, f[s].e) - PERSON.upperArm) < 0.001, `${var_}: överarmen ${s}`);
          assert.ok(Math.abs(avstand(f[s].e, f[s].w) - PERSON.forearm) < 0.001, `${var_}: underarmen ${s}`);
          const egna = s === 'R' ? handR : handL;
          benen(f[s].p).forEach((b, i) => assert.ok(Math.abs(b - egna[i]) < 0.001, `${var_}: handens ben ${i} (${s}) ${b.toFixed(4)} mot hennes ${egna[i].toFixed(4)}`));
        }
        const hm = avstand(f.h, mitt(f.R.s, f.L.s)), gh = avstand(gr[t].h, mitt(gr[t].R.s, gr[t].L.s));
        assert.ok(Math.abs(hm - gh) < 0.01, `${var_}: huvudet ${hm.toFixed(4)} m från axlarnas mitt mot grunddockans ${gh.toFixed(4)}`);
      });
    }
    assert.ok(rutor > 4000, `alla rutor prövade: ${rutor}`);
  } finally { rmSync(ut, {recursive: true, force: true}); }
});
