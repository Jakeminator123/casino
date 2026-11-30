// Skyddar: kortet följer en hand som flyttas (dockan/editor/rorelse.ts greppVid och medAndringar) lika mycket hur rörelsen än
// spelas: en giv ensam, samma giv i en sekvens, en giv följd av sin svans, och kort 3–7 som två halvor (källans väg från skon
// till handbytet följd av givens andra halva). Varje del av en sekvens har sitt eget grepp och sina egna tider för kortet:
// när det lämnar skon och när det ligger. Ett klipp som börjar i handbytet har kortet i handen från första rutan, och ett
// som slutar där har det kvar i handen i den sista. Ett kort som står i skon eller ligger på sin plats följer ingen hand.
// Felet det håller borta (2026-11-30): i en sekvens följde kortet aldrig handen (0 mm av 20), och inte heller i klippet
// från skon till handbytet, ensamt.
//   node --test dockan/tester/editor-grepp.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ensam, sekvens, stallning, type Andring, type Foljd, type Led, type Motion, type Namngiven} from '../editor/rorelse.ts';

const DATA = new URL('../rorelser/', import.meta.url);
const last = new Map<string, Motion>();
const las = (namn: string): Motion => last.get(namn) ?? (last.set(namn, JSON.parse(readFileSync(new URL(`${namn}.json`, DATA), 'utf8')) as Motion), last.get(namn)!);
const mm = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000;
const HANDER: Led[] = ['hogerHand', 'vansterHand'], FLYTT = 20;
/** Handen `led` flyttad 20 mm i rutan `ruta`: hur långt handleden och kortet flyttar sig, i mm. */
function flyttat(f: Foljd, ruta: number, led: Led): {hand: number; kort: number} {
  const t = ruta / f.fps, a: Andring = {id: 'prov', tid: t, led, flytt: [FLYTT / 1000, 0, 0], vrid: null, varar: 0.4}, utan = stallning(f, t, []), med = stallning(f, t, [a]), s = led === 'hogerHand' ? 'R' : 'L';
  return {hand: mm(med[s].w, utan[s].w), kort: mm(med.card.c, utan.card.c)};
}
/** En sekvens av dockans rörelser (namnen efter lyft-<docka>-), och rutan där var och en börjar. */
function spelad(docka: string, ...delar: string[]): {f: Foljd; borjar: number[]; rorelser: Namngiven[]} {
  const rorelser = delar.map(x => ({namn: `lyft-${docka}-${x}`, rorelse: las(`lyft-${docka}-${x}`)})), f = sekvens(rorelser);
  return {f, borjar: f.delar.map(d => Math.round(d.fran * f.fps)), rorelser};
}
/** Kortet följer handen lika i sekvensens del `del` (från dess ruta `fran` till `till`) som i rörelsen `ensamt` (från dess ruta `skift` + samma), för båda händerna. */
function lika(s: ReturnType<typeof spelad>, del: number, ensamt: Foljd, vad: string, o: {fran?: number; till?: number; skift?: number} = {}) {
  const sista = Math.round(s.f.delar[del].till * s.f.fps) - s.borjar[del], fran = o.fran ?? 0, till = o.till ?? sista, skift = o.skift ?? 0; let mest = 0;
  for (let r = fran; r <= till; r++) for (const led of HANDER) { const i = flyttat(s.f, s.borjar[del] + r, led), e = flyttat(ensamt, skift + r, led); mest = Math.max(mest, e.kort);
    assert.ok(Math.abs(i.hand - FLYTT) < 0.01 && Math.abs(e.hand - FLYTT) < 0.01, `${vad}, ruta ${r}: handen flyttas ${FLYTT} mm`);
    assert.ok(Math.abs(i.kort - e.kort) < 0.01, `${vad}, ruta ${r}, ${led}: kortet flyttas ${i.kort.toFixed(2)} mm i sekvensen och ${e.kort.toFixed(2)} mm i rörelsen ensam`); }
  return mest;
}

test('en giv ensam: kortet följer handen som håller det, hela vägen från skon till platsen, och inte när det står i skon eller ligger', () => {
  const m = las('lyft-grund-p4-danilo'), f = ensam(m, 4), byte = m.made!.times!.meet!;
  assert.ok(Math.abs(flyttat(f, byte + 2, 'hogerHand').kort - FLYTT) < 0.01, 'två rutor efter handbytet följer kortet högern helt');
  assert.ok(flyttat(f, byte - 3, 'vansterHand').kort > 5, 'före handbytet följer kortet vänstern');
  for (const led of HANDER) { assert.equal(flyttat(f, 0, led).kort, 0, 'i skon följer det ingen hand'); assert.equal(flyttat(f, m.frames.length - 1, led).kort, 0, 'när det ligger följer det ingen hand'); }
});

test('samma giv i en sekvens: kortet följer handen ruta för ruta som i given ensam, för grunddockan och en persons docka', () => {
  for (const docka of ['grund', 'camila']) {
    const s = spelad(docka, 'till-skon', 'p4-danilo', 'p6-danilo', 'hem'), giv = las(`lyft-${docka}-p4-danilo`);
    assert.ok(Math.abs(flyttat(s.f, s.borjar[1] + giv.made!.times!.meet! + 2, 'hogerHand').kort - FLYTT) < 0.01, `${docka}: två rutor efter handbytet följer kortet högern helt, också i sekvensen`);
    assert.ok(lika(s, 1, ensam(giv, 4), `${docka}, given till plats 4`) > 19); assert.ok(lika(s, 2, ensam(las(`lyft-${docka}-p6-danilo`), 6), `${docka}, given till plats 6`) > 19);
    // (vägen till skon och hem: kortet står i skon och följer ingen hand)
    for (const del of [0, 3]) assert.equal(lika(s, del, ensam(s.rorelser[del].rorelse, 4), `${docka}, ${s.rorelser[del].namn}`), 0);
  }
});

test('en giv följd av sin svans: given som ensam fram till rutan där den lämnas, nästa kort följer handen i svansen direkt, och nästa giv från handbytet som den hela given', () => {
  const s = spelad('grund', 'till-skon', 'p4-danilo', 'hem-till-bytet-p4-danilo', 'bytet-p6-danilo', 'hem-till-skon-p6-danilo', 'hem');
  assert.ok(lika(s, 1, ensam(las('lyft-grund-p4-danilo'), 4), 'given till plats 4, till svansens ruta') > 19);
  // (svansen direkt till nästa kort: nästa kort lämnar skon i vänstern och är i händerna när svansen slutar i handbytet)
  const svans = las('lyft-grund-hem-till-bytet-p4-danilo'), sv = ensam(svans, 4), sist = svans.frames.length - 1;
  assert.ok(lika(s, 2, sv, 'svansen direkt till nästa kort') > 8);
  assert.ok(Math.max(...HANDER.map(led => flyttat(sv, sist, led).kort)) > 8, 'i svansens sista ruta, handbytet, är kortet kvar i handen (delat mellan händerna)');
  assert.equal(flyttat(sv, 0, 'vansterHand').kort, 0, 'i svansens första ruta står nästa kort i skon');
  // (kortet från handbytet till plats 6: som i den hela given till plats 6, från rutan efter handbytet)
  const hel = las('lyft-grund-p6-danilo'), halva = las('lyft-grund-bytet-p6-danilo'), skift = hel.frames.length - halva.frames.length;
  assert.ok(lika(s, 3, ensam(hel, 6), 'kortet från handbytet till plats 6', {fran: 1, skift}) > 19);
  assert.ok(Math.abs(flyttat(s.f, s.borjar[3] + 2, 'hogerHand').kort - FLYTT) < 0.01, 'två rutor efter handbytet följer kortet högern helt');
  // (svansen hem till skon: det givna kortet ligger på sin plats och följer ingen hand)
  assert.equal(lika(s, 4, ensam(las('lyft-grund-hem-till-skon-p6-danilo'), 6), 'svansen hem till skon'), 0);
});

test('kort 3–7 som två halvor: från skon till handbytet som i den hela given, och från handbytet följer kortet högern från första rutan, också i halvan ensam', () => {
  const s = spelad('grund', 'till-bytet-danilo', 'bytet-p4c3-danilo'), hel = ensam(las('lyft-grund-p4-danilo'), 4), forsta = las('lyft-grund-till-bytet-danilo'), andra = las('lyft-grund-bytet-p4c3-danilo');
  // (källans väg från skon till handbytet är den hela givens första rutor: kortet följer vänstern lika i båda, också i klippet ensamt)
  assert.ok(lika(s, 0, hel, 'från skon till handbytet, mot den hela given') > 8);
  assert.ok(lika(s, 0, ensam(forsta, 4), 'från skon till handbytet, mot klippet ensamt') > 8);
  assert.ok(flyttat(ensam(forsta, 4), forsta.frames.length - 4, 'vansterHand').kort > 5, 'i klippet från skon till handbytet, ensamt, följer kortet vänstern');
  // (givens andra halva: kortet är i handen från första rutan)
  assert.ok(lika(s, 1, ensam(andra, 4), 'från handbytet till platsen, mot halvan ensam', {fran: 1}) > 19);
  for (const f of [s.f, ensam(andra, 4)]) { const fran = f === s.f ? s.borjar[1] : 0; assert.ok(Math.abs(flyttat(f, fran + 2, 'hogerHand').kort - FLYTT) < 0.01, 'två rutor efter handbytet följer kortet högern helt'); }
  assert.ok(Math.max(...HANDER.map(led => flyttat(ensam(andra, 4), 0, led).kort)) > 8, 'halvan ensam: i handbytet, dess första ruta, är kortet redan i handen (delat mellan händerna)');
});

test('en väntan och en slinga genom vilan: kortet står i skon och följer ingen hand', () => {
  for (const namn of ['lyft-grund-vantan-danilo-1', 'lyft-grund-vila-frasse-2', 'lyft-grund-till-skon', 'lyft-grund-hem']) { const m = las(namn), f = ensam(m, 4);
    for (let r = 0; r < m.frames.length; r += 3) for (const led of HANDER) assert.equal(flyttat(f, r, led).kort, 0, `${namn}, ruta ${r}`); }
});
