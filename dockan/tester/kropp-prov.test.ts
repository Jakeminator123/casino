// Skyddar: kroppsprovets räkning (dockan/verktyg/kropp-prov.ts), det som stoppar en ny dealer före dockfilmen
// (personen/ny_dealer.py steg 4; Jakob 2026-11-30: "Tänk om nästa person är tjock/smal/lång/kort/kvinna"). En rörelse
// som håller för kroppen ger inga fynd; en armbåge som hoppar och en hand som inte når är hårda fel och sägs i vanliga
// ord; en arm i bålen, en knäckt handled och en rak arm sägs men stoppar inte. Ytterkantskropparna ligger inom sina
// gränser, och en docka utanför dem sägs. Bygget av en hel samling för en påhittad kropp prövas inte här (en minut per
// kropp): det gör verktyget självt, och dockan/tester/persondocka.test.ts för en kropp.
//   node --test dockan/tester/kropp-prov.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {arm} from '../kropp/body.ts';
import {GRUND, dollFrame} from '../kropp/doll.ts';
import {FEL, GRANSER, HARDA, KROPPAR, armbagenIBalen, iOrd, kroppAv, provaRorelse, provaSamling, utanfor, type Fynd, type Provad} from '../verktyg/kropp-prov.ts';
import type {Frame} from '../verktyg/lyft-till-docka.ts';
import type {Vec3} from '../../standarden/space.ts';

const FR = dollFrame(GRUND), [SR, SL] = FR.shoulders, L = GRUND.upperArm + GRUND.forearm;
const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], enhet = (a: Vec3): Vec3 => { const n = Math.hypot(...a); return [a[0] / n, a[1] / n, a[2] / n]; };
/** En arm från axeln till handleden med armbågen åt `pol`, och handen längs underarmen vriden `vrid` grader kring lodlinjen: som en ruta bär den. */
function lem(s: Vec3, w: Vec3, pol: Vec3, vrid = 0): Frame['R'] {
  const a = arm(s, w, pol, GRUND), e = a.elbow, u = enhet([w[0] - e[0], w[1] - e[1], w[2] - e[2]]), v = vrid * Math.PI / 180, f: Vec3 = [u[0] * Math.cos(v) + u[2] * Math.sin(v), u[1], -u[0] * Math.sin(v) + u[2] * Math.cos(v)];
  return {s, e, w, k: 1, p: Array.from({length: 21}, (_, i) => i === 9 ? plus(w, [f[0] * 0.1, f[1] * 0.1, f[2] * 0.1]) : w)};
}
/** En ruta: högern med handleden i `w` och armbågen åt `pol`, vänstern stilla framför kroppen. */
const ruta = (w: Vec3, pol: Vec3 = [-1, -0.6, 0], vrid = 0): Frame => ({card: {c: [0, 0, 0], l: [0, 0, 1], n: [0, 1, 0], id: 0}, R: lem(SR, w, pol, vrid), L: lem(SL, plus(SL, [0.05, -0.25, 0.3]), [1, -0.6, 0]), h: FR.head, g: [0, 0.6, 0], a: {}});
const rorelse = (frames: Frame[], franMaletMm = 0): Provad => ({frames, hip: FR.hip, made: {chosen: {landning: {franMaletMm}}}});
const slag = (f: Fynd[]) => f.map(x => `${x.arm} ${x.slag}`).sort();
/** Högerns handled framför kroppen, och samma väg framåt över bordet i små steg. */
const HEMMA: Vec3 = plus(SR, [0.1, -0.25, 0.3]), framat = (n: number, steg = 0.004) => Array.from({length: n}, (_, t) => ruta(plus(HEMMA, [0, 0, steg * t])));

test('en rörelse som håller för kroppen ger inga fynd', () => {
  assert.deepEqual(provaRorelse(rorelse(framat(20)), GRUND), []);
});

test('en armbåge som flyttar sig på en ruta medan handen står still är ett hårt fel, sagt i vanliga ord', () => {
  // (armbågen ut och upp i tio rutor, och sedan ut och ned i nästa: handen och axeln står där de stod)
  const f = [...Array.from({length: 10}, () => ruta(HEMMA, [-1, 1, 0])), ...Array.from({length: 10}, () => ruta(HEMMA, [-1, -1, 0]))], fynd = provaRorelse(rorelse(f), GRUND);
  assert.deepEqual(slag(fynd), ['höger armbagen-hoppar']);
  const [x] = fynd; assert.equal(x.hard, true); assert.equal(x.vid, 10); assert.equal(x.rutor, 1);
  assert.match(x.ord, /^höger armbåge hoppar \d+(,\d)? cm på en ruta medan handen och axeln nästan står still \(ruta 10\)$/);
  // (en armbåge som följer en hand i fart hoppar inte: den går inte längre än handen)
  assert.deepEqual(slag(provaRorelse(rorelse(framat(12, 0.03)), GRUND)).filter(s => /hoppar/.test(s)), []);
  // (samma sväng spridd över tjugo rutor är ingen hopp)
  const mjuk = Array.from({length: 21}, (_, t) => ruta(HEMMA, [-1, 1 - 2 * t / 20, 0])); assert.deepEqual(slag(provaRorelse(rorelse(mjuk), GRUND)).filter(s => /hoppar/.test(s)), []);
});

test('en hand längre bort än armen är lång når inte, och det är ett hårt fel; en rak arm som når sägs för sig', () => {
  const ut = (andel: number) => ruta(plus(SR, [0, -L * andel * 0.5, L * andel * Math.sqrt(0.75)]));
  const langt = provaRorelse(rorelse([ut(0.9), ut(1.02), ut(1.04), ut(0.9)]), GRUND).filter(x => x.slag === 'handen-nar-inte');
  assert.equal(langt.length, 1); assert.equal(langt[0].hard, true); assert.equal(langt[0].rutor, 2); assert.equal(langt[0].vid, 2);
  assert.match(langt[0].ord, /^höger hand når inte: armen är 2,1 cm för kort som mest \(2 rutor, värst ruta 2\)$/);
  // (99,4 % av armens längd, där bygget håller en arm som sträcks: rak, men den når)
  const rak = provaRorelse(rorelse([ut(0.95), ut(0.975), ut(0.988), ut(0.994), ut(0.988), ut(0.975)]), GRUND);
  assert.deepEqual(slag(rak), ['höger armen-utstrackt']); assert.equal(rak[0].hard, false); assert.match(rak[0].ord, /höger arm är fullt utsträckt, rak, i 1 rutor/);
  // (kortet som inte landar på sitt mål: handen kom inte dit)
  const landar = provaRorelse(rorelse(framat(5), 12), GRUND); assert.deepEqual(slag(landar), ['höger handen-nar-inte']); assert.match(landar[0].ord, /kortet landar 12 mm från sitt mål/);
  assert.deepEqual(provaRorelse(rorelse(framat(5), FEL.landar), GRUND), [], 'inom det som räknas som på målet');
});

test('en knäckt handled och en arm i bålen sägs, men stoppar inte', () => {
  // (handen vriden 80 grader åt sidan från underarmens linje)
  const knackt = provaRorelse(rorelse([ruta(HEMMA), ruta(HEMMA, [-1, -0.6, 0], 80), ruta(HEMMA)]), GRUND);
  assert.deepEqual(slag(knackt), ['höger handleden-knackt']); assert.equal(knackt[0].hard, false); assert.match(knackt[0].ord, /höger handled är knäckt, \d+° från underarmens linje \(1 rutor, värst ruta 1\)/);
  // (handen framför magen med armbågen dragen in mot kroppens mitt: underarmen går genom bålen)
  const inne = ruta([FR.hip[0], 0.1, FR.hip[2] + 0.12], [1, -0.2, -0.6]);
  assert.ok(armbagenIBalen(inne, FR.hip, 'R', GRUND) > 0.03, `djupet ${armbagenIBalen(inne, FR.hip, 'R', GRUND)}`);
  const bal = provaRorelse(rorelse([inne, inne]), GRUND).filter(x => x.slag === 'armen-i-balen');
  assert.equal(bal.length, 1); assert.equal(bal[0].hard, false); assert.match(bal[0].ord, /höger arm går \d+(,\d)? cm in i bålen \(2 rutor/);
  assert.ok(armbagenIBalen(ruta(HEMMA), FR.hip, 'R', GRUND) < FEL.balen, 'en arm framför kroppen med armbågen ut är fri');
  assert.deepEqual([...HARDA].sort(), ['armbagen-hoppar', 'handen-nar-inte']);
});

test('ytterkantskropparna ligger inom gränserna för en vuxen, och en docka utanför dem sägs', () => {
  assert.ok(Object.keys(KROPPAR).length >= 10);
  for (const [namn, k] of Object.entries(KROPPAR)) { const d = kroppAv(namn.replace(/[^a-z0-9]/g, ''), k.matt);
    assert.deepEqual(utanfor(d), [], namn); assert.equal(d.upperArm, k.matt.upperArm); assert.equal(d.place.shouldersApart, k.matt.shouldersApart); assert.equal(d.place.trunk, k.matt.trunk);
    assert.equal(d.place.shoulderHeight, GRUND.place.shoulderHeight, 'sitter där grunddockan sitter'); assert.equal(d.hand, GRUND.hand); }
  // (varje mått har en kropp i sin nedre och en i sin övre kant)
  for (const m of Object.keys(GRANSER) as (keyof typeof GRANSER)[]) for (const kant of GRANSER[m]) assert.ok(Object.values(KROPPAR).some(k => k.matt[m] === kant), `${m} ${kant}`);
  assert.deepEqual(utanfor(GRUND), []);
  const jatte = kroppAv('jatte', {...KROPPAR.stor.matt, upperArm: 0.36}); assert.equal(utanfor(jatte).length, 1); assert.match(utanfor(jatte)[0], /^överarmen 36,0 cm \(provet är gjort för 23,0–30,0\)$/);
});

test('grunddockans egen samling har inga hårda fel, och svaret säger det i ord', () => {
  const s = provaSamling(new URL('../rorelser/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), GRUND, 'grunddockan');
  assert.deepEqual(s.harda, []); assert.ok(s.rorelser > 90);
  assert.deepEqual(Object.keys(s.platser).sort(), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']); for (const [plats, p] of Object.entries(s.platser)) { assert.equal(p.nar, true); assert.match(p.rorelse, plats === 'p7' ? /-frasse$/ : /-danilo$/); }
  assert.equal(s.summa['armen-i-balen'].rutor, 0, 'ingen armbåge eller underarm i bålen');
  const ord = iOrd(s); assert.match(ord, /Inga hårda fel: ingen armbåge hoppar, och handen når överallt\./); assert.match(ord, /första kortet till varje plats \(standardgiven\): p1 når/);
});
