// Skyddar: kontraktet för svansarna (Jakob 2026-11-30, om handens sväng på vägen hem efter varje kort: den "ska kunna
// finnas, men om den ska finnas så ska den varieras med andra"; och en grundsekvens ändras inte av en justering, justeringar
// blir varianter bredvid). En svans är en egen fil som börjar i givens ruta där handen står stillast vid kortet, tal för tal, och
// slutar exakt i sitt ankare: källans vridning i A2.3, direkt till nästa kort i källans handbyte A2M, och direkt hem till
// vilan i A1 (Jakob 2026-11-30: "en skarv/tillbakaankare som går från respektive plats giv tillbaka till VILA/A1"), så att
// nästa klipp kan ta vid utan skarv. Given själv står kvar som den är. Samlingen säger vilka svansar varje kortplats har och
// mönstret som väljer (dockan/kropp/svans.ts), och rörelseschemat nämner filerna. Läser bara det som finns i dockan/rorelser/.
//   node --test dockan/tester/svansar.test.ts
import {franTill} from '../rorelseschema.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DATA, KORTPLATSER, RADKORT, SVANS, givNamn, svansensRuta, type Frame} from '../verktyg/lyft-till-docka.ts';
import {armIBalenAv, BALEN} from '../verktyg/lyft/armen.ts';
import {provaRorelse} from '../verktyg/kropp-prov.ts';
import type {Vec3} from '../../standarden/space.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {SVANSMONSTER, SVANSSLAG, svansFor} from '../kropp/svans.ts';

type Rorelse = {frameCount: number; ankare: {borjan: string; slut: string}; rests?: number; leavesShoe?: number; to?: string[]; lagt?: {plats: string; card: Frame['card']}; frames: Frame[];
  made: {from: string; to: string; times?: {vila: number; ligger: number} | null; svans?: {slag: string; schema: string; giv: string; ruta: number; bytet: string; rutaIBytet: number}; hogern?: {framme?: number; hemPa?: number}; sedan?: string}};
const las = <X = Rorelse>(namn: string): X => JSON.parse(readFileSync(path.join(DATA, `${namn}.json`), 'utf8')) as X;
const KALLOR = ['danilo', 'frasse'], utanKort = (f: Frame) => ({...f, card: null});
type Rad = {giv: string; ruta: number; bytet: string; rutaIBytet: number; handledInMm: number; grund: {vridMest: number}; vridning: {rorelse: string; rutor: number; vridMest: number}; direkt: {rorelse: string; rutor: number; hogern: string; gar: number; sedan: string};
  vilan: {rorelse: string; rutor: number; hemPa: number; vanstern: number; efter: number; hogern: string; vridMest: number}};
const svansarna = (docka: string) => las<{svansar: {slag: unknown; monster: unknown; forval: Record<string, string>; kortplatser: Record<string, Record<string, Rad>>}}>(`samling-${docka}`).svansar;
test('radkortens vägar hem har jämna armar, även in i Frasses handbyte', () => {
  for (const [namn, docka] of Object.entries(LIVE_DOLLS)) {
    const rader = svansarna(namn).kortplatser;
    for (const id of RADKORT) for (const [kalla, rad] of Object.entries(rader[id])) for (const slag of ['direkt', 'vilan'] as const) {
      const m = las<Rorelse & {hip: Vec3}>(rad[slag].rorelse);
      assert.deepEqual(provaRorelse({frames: m.frames, hip: m.hip}, docka).filter(x => x.hard), [], rad[slag].rorelse);
      if (namn !== 'grund' || slag !== 'direkt' || kalla !== 'frasse' || !['P5.C6', 'P7.C3'].includes(id)) continue;
      const djup = m.frames.map(f => armIBalenAv(f.R.s, f.L.s, m.hip, f.R.s, f.R.e, f.R.w, docka));
      const ankare = Math.max(BALEN.tol, djup[0], djup.at(-1)!);
      assert.ok(Math.max(...djup) <= ankare + 0.001, id + ' passerar bröstet utan att gå djupare än handbytet');
    }
  }
});
type V = number[];
const sub = (x: V, y: V) => x.map((v, k) => v - y[k]), len = (x: V) => Math.hypot(...x), dot = (x: V, y: V) => x.reduce((s, v, k) => s + v * y[k], 0);
const kryss = (x: V, y: V) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], enhet = (x: V) => { const n = len(x); return x.map(v => v / n); };
/** Högerhandens tre riktningar (handflatans), som rader. */
const riktningar = (f: Frame) => { const p = f.R.p, fram = enhet(sub(p[9], p[0])), ra = kryss(sub(p[5], p[0]), sub(p[17], p[0])), palm = enhet(sub(ra, fram.map(v => v * dot(ra, fram)))); return [fram, palm, kryss(palm, fram)]; };
/** Högerhandens vridning från ruta a till b som en vektor i rummet: axeln gånger vinkeln i grader. */
function vridvektor(a: Frame, b: Frame): V {
  const A = riktningar(a), B = riktningar(b), R = [0, 1, 2].map(i => [0, 1, 2].map(j => A.reduce((s, _, k) => s + B[k][i] * A[k][j], 0)));
  const th = Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2))); if (th < 1e-9) return [0, 0, 0];
  const k = th / (2 * Math.sin(th)) * 180 / Math.PI; return [(R[2][1] - R[1][2]) * k, (R[0][2] - R[2][0]) * k, (R[1][0] - R[0][1]) * k];
}
/** Hur många grader högerhanden vrids mellan två rutor (hela handens vridning, av handflatans tre riktningar). */
const vridning = (a: Frame, b: Frame) => len(vridvektor(a, b));

test('varje svans börjar i givens ruta där handen står stillast vid kortet och slutar exakt i sitt ankare', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const skon = las<{frame: Frame}>(`ankare-skon-${docka}`).frame, rader = svansarna(docka).kortplatser;
    for (const kalla of KALLOR) {
      const byte = las<{frame: Frame}>(`ankare-byte-${docka}-${kalla}`).frame, forsta = las(`lyft-${docka}-till-bytet-${kalla}`);
      for (const id of KORTPLATSER) {
        const namn = givNamn(id), vem = `${docka} ${id} ${kalla}`, giv = las(`lyft-${docka}-${namn}-${kalla}`), halva = las(`lyft-${docka}-bytet-${namn}-${kalla}`), v = rader[id][kalla].ruta, kod = `A3P${id[1]}C${id[4]}`;
        // (rutan är en där kortet ligger och handen inte har gått än: från givens ligger till dess vila)
        assert.ok(v >= giv.made.times!.ligger && v <= giv.made.times!.vila, `${vem}: svansen tar vid i ruta ${v}, mellan att kortet ligger (${giv.made.times!.ligger}) och att handen går (${giv.made.times!.vila})`);
        // KÄLLANS VRIDNING: givens ruta, och givens sista ruta (A2.3 med kortet kvar på platsen)
        const V = las(`lyft-${docka}-hem-till-skon-${namn}-${kalla}`);
        assert.deepEqual(V.frames[0], giv.frames[v], `${vem}, vridning: första rutan är givens ruta ${v}`);
        assert.deepEqual(V.frames.at(-1), giv.frames.at(-1), `${vem}, vridning: sista rutan är givens sista`);
        assert.deepEqual(utanKort(V.frames.at(-1)!), utanKort(skon), `${vem}, vridning: sista rutan är ankaret vid skon`);
        assert.deepEqual(V.ankare, {borjan: kod, slut: 'A2.3'}); assert.equal(V.frameCount, V.frames.length); assert.deepEqual(V.to, [id]);
        assert.deepEqual(V.made.svans, {slag: 'vridning', schema: 'HEM-TILL-SKON', giv: `lyft-${docka}-${namn}-${kalla}`, ruta: v, bytet: `lyft-${docka}-bytet-${namn}-${kalla}`, rutaIBytet: v - (giv.frames.length - halva.frames.length)});
        assert.equal(V.made.from, `dockan/rorelser/lyft-${docka}-${namn}-${kalla}.json#${v}`);
        for (const f of V.frames) assert.deepEqual(f.card, giv.frames[v].card, `${vem}, vridning: det lagda kortet ligger stilla`);
        // DIREKT TILL NÄSTA KORT: givens ruta utom kortet (nästa kort, i skon), och källans handbyte, där bytet till platsen börjar
        const D = las(`lyft-${docka}-hem-till-bytet-${namn}-${kalla}`), tar = SVANS.tar;
        assert.deepEqual(utanKort(D.frames[0]), utanKort(giv.frames[v]), `${vem}, direkt: första rutan är givens ruta ${v}`);
        assert.deepEqual(D.lagt, {plats: id, card: giv.frames[v].card}, `${vem}, direkt: det givna kortet ligger kvar på platsen`);
        assert.deepEqual(D.frames[0].card, skon.card, `${vem}, direkt: svansens kort är nästa kort, i skon`);
        assert.deepEqual(D.frames.at(-1), byte, `${vem}, direkt: sista rutan är handbytet`);
        assert.deepEqual(D.frames.at(-1), halva.frames[0], `${vem}, direkt: där börjar bytet till platsen`);
        assert.deepEqual(D.ankare, {borjan: kod, slut: 'A2M'}); assert.equal(D.frameCount, D.frames.length); assert.equal(D.made.sedan, `bytet-p<plats>-${kalla}`);
        assert.equal(D.made.svans!.ruta, v); assert.equal(D.made.svans!.slag, 'direkt');
        // (de sista rutorna är första halvans egna: där tar högern kortet ur vänstern)
        for (let i = 1; i <= tar; i++) for (const s of ['R', 'L'] as const) assert.deepEqual(D.frames.at(-1 - i)![s], forsta.frames.at(-1 - i)![s], `${vem}, direkt: ruta ${i} före bytet är första halvans`);
        for (let i = 1; i <= tar; i++) assert.deepEqual(D.frames.at(-1 - i)!.card, forsta.frames.at(-1 - i)!.card, `${vem}, direkt: kortet ${i} rutor före bytet är första halvans`);
      }
    }
  }
});

test('i svansarna vrids handen lugnt: högst SVANS.vridMest grader per ruta hem, och SVANS.vridMestDirekt direkt till nästa kort', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) for (const kalla of KALLOR) for (const id of KORTPLATSER) {
    const namn = givNamn(id), V = las(`lyft-${docka}-hem-till-skon-${namn}-${kalla}`), D = las(`lyft-${docka}-hem-till-bytet-${namn}-${kalla}`);
    const mest = (F: Frame[], till: number) => Math.max(...F.slice(1, till + 1).map((f, i) => vridning(F[i], f)));
    assert.ok(mest(V.frames, V.frames.length - 1) <= SVANS.vridMest + 0.5, `${docka} ${id} ${kalla}: hem vrids handen ${mest(V.frames, V.frames.length - 1).toFixed(1)}° på en ruta`);
    // (fram till att högern är framme; de sista rutorna är första halvans egna)
    assert.ok(mest(D.frames, D.made.hogern!.framme!) <= SVANS.vridMestDirekt + 0.5, `${docka} ${id} ${kalla}: direkt vrids handen ${mest(D.frames, D.made.hogern!.framme!).toFixed(1)}° på en ruta`);
  }
});

// FARTEN I SKARVEN (2026-11-30): läget i skarven var lika tal för tal, men inte farten. Svansen tog vid där lyftet säger att
// handen går, så handen gick upp till 17 mm per ruta in i skarven och stod sedan still i svansen eller fick en egen fart,
// och huvudet tvärstannade. Svansens första steg är nu givens steg in i rutan: handleden inom 1,5 mm, handens vridning
// inom 1,5° och huvudet inom 1 mm, som vektorer (riktningen räknas). Därefter ändras handledens steg högst cirka 3 mm
// (3,5) per ruta: i två rutor till direkt till nästa kort (där följer handen sedan källans egen start när den går, som
// ändras upp till 7 mm per ruta och ruta i Danilos giv till plats 1, eller vår egen brygga), och hela tiden arvet varar
// hem till skon (SVANS.arv.rutor). Hem till vilan i två rutor till, och sedan, medan arvet varar, högst som källans egen
// start i lyftet där handen går hem (danilo-plats-2-kort-2 och frasse-plats-1-kort-2: steget växer 7–8 mm per ruta), med
// en millimeter till där handen lyfts ur kortet.
const SKARVEN = {handledMm: 1.5, vridGrader: 1.5, huvudMm: 1, sedanMm: 3.5, kallansStartMm: 9};
test('farten i skarven: svansens första steg är givens steg in i rutan, och steget ändras sedan lugnt', () => {
  const fel: string[] = [];
  for (const docka of Object.keys(LIVE_DOLLS)) { const rader = svansarna(docka).kortplatser;
    for (const id of KORTPLATSER) for (const kalla of KALLOR) { const x = rader[id][kalla], G = las(x.giv).frames, v = x.ruta;
      for (const [slag, till, sedan] of [['vridning', SVANS.arv.rutor, SVANS.arv.rutor], ['direkt', 3, 3], ['vilan', 3, SVANS.arv.rutor]] as const) { const S = las(x[slag].rorelse).frames, K = [G[v - 1], ...S], vem = `${x[slag].rorelse} (ruta ${v} i given)`;
        const steg = (q: (f: Frame) => V) => K.slice(1).map((f, i) => sub(q(f), q(K[i]))), w = steg(f => f.R.w), h = steg(f => f.h), r = K.slice(1).map((f, i) => vridvektor(K[i], f));
        const hopp = {handledMm: len(sub(w[1], w[0])) * 1000, vridGrader: len(sub(r[1], r[0])), huvudMm: len(sub(h[1], h[0])) * 1000};
        for (const k of ['handledMm', 'vridGrader', 'huvudMm'] as const) if (hopp[k] > SKARVEN[k]) fel.push(`${vem}: första steget skiljer ${k} ${hopp[k].toFixed(1)} från givens`);
        for (let i = 2; i <= Math.min(sedan, w.length - 1); i++) { const a = len(sub(w[i], w[i - 1])) * 1000, tak = i <= till ? SKARVEN.sedanMm : SKARVEN.kallansStartMm; if (a > tak) fel.push(`${vem}: handledens steg ändras ${a.toFixed(1)} mm i svansens ruta ${i}`); }
      }
    }
  }
  assert.deepEqual(fel, []);
});

// HÖGER AXEL DIREKT TILL NÄSTA KORT (2026-11-30): givens axel står 30–160 mm fram över bordet, och svansen drar den tillbaka
// till handbytets. Drogs den tillbaka i tid medan armen var sträckt mot en hand som stod vid kortet, sköts den fram igen mot
// handen (upp till 42 mm) och drogs sedan med i handens fart, 17 mm per ruta. Nu dras den tillbaka först när armen når
// handen, högst SVANS.axelMest per ruta (vägens takt dras annars ut); med första halvans egen axel och arvet högst 2,5 mm till.
const AXELN = {mestMm: SVANS.axelMest * 1000 + 2.5, framMm: 15};
test('höger axel dras inte med i handens fart direkt till nästa kort', () => {
  const fel: string[] = [];
  for (const docka of Object.keys(LIVE_DOLLS)) for (const id of KORTPLATSER) for (const kalla of KALLOR) {
    const D = las(`lyft-${docka}-hem-till-bytet-${givNamn(id)}-${kalla}`), F = D.frames, J = D.made.hogern!.framme!, vem = `${docka} ${id} ${kalla}`;
    const mest = Math.max(...F.slice(1, J + 1).map((f, i) => len(sub(f.R.s, F[i].R.s)) * 1000)), fram = (D.made.hogern as {axelFramMm?: number}).axelFramMm ?? 0;
    if (mest > AXELN.mestMm) fel.push(`${vem}: höger axel går ${mest.toFixed(1)} mm på en ruta`);
    if (fram > AXELN.framMm) fel.push(`${vem}: höger axel skjuts ${fram} mm fram mot handen`);
  }
  assert.deepEqual(fel, []);
});

test('samlingen säger vilka svansar varje kortplats har, från varje källa, och mönstret som väljer', () => {
  const grunden = svansarna('grund').kortplatser;
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const s = svansarna(docka);
    assert.deepEqual(s.slag, JSON.parse(JSON.stringify(SVANSSLAG)), `${docka}: slagen är de i svans.ts`); assert.deepEqual(s.monster, JSON.parse(JSON.stringify(SVANSMONSTER)), `${docka}: mönstret är det i svans.ts`);
    assert.deepEqual(s.forval, {kort: 'direkt', paus: 'vridning', vila: 'vilan'});
    for (const id of KORTPLATSER) { assert.deepEqual(Object.keys(s.kortplatser[id]).sort(), KALLOR, `${docka} ${id}: svansar från båda källorna`);
      for (const kalla of KALLOR) { const x = s.kortplatser[id][kalla], namn = givNamn(id), giv = las(x.giv), halva = las(x.bytet), m = giv.frames.length - halva.frames.length;
        // (rutan där svansen tar vid: för grunddockan den där högerns handled går minst in i rutan från att kortet ligger
        // till att handen går (inom filernas avrundning), och en persons docka tar grunddockans, så att hennes svans är lika lång)
        const valt = svansensRuta(halva.frames, giv.made.times!.ligger - m, giv.made.times!.vila - m), inMm = len(sub(giv.frames[x.ruta].R.w, giv.frames[x.ruta - 1].R.w)) * 1000;
        assert.equal(x.giv, `lyft-${docka}-${namn}-${kalla}`); assert.equal(x.rutaIBytet, x.ruta - m);
        if (docka === 'grund') assert.ok(inMm <= valt.inM * 1000 + 0.2, `${docka} ${id} ${kalla}: handleden går ${inMm.toFixed(1)} mm in i ruta ${x.ruta}, och bara ${(valt.inM * 1000).toFixed(1)} in i ${valt.ruta + m}`);
        else assert.equal(x.ruta, grunden[id][kalla].ruta, `${docka} ${id} ${kalla}: grunddockans ruta`);
        assert.ok(Math.abs(x.handledInMm - inMm) < 0.2, `${docka} ${id} ${kalla}: handledInMm`);
        assert.equal(x.vridning.rorelse, `lyft-${docka}-hem-till-skon-${namn}-${kalla}`); assert.equal(x.direkt.rorelse, `lyft-${docka}-hem-till-bytet-${namn}-${kalla}`); assert.equal(x.vilan.rorelse, `lyft-${docka}-hem-till-vilan-${namn}-${kalla}`);
        for (const r of [x.vridning, x.direkt, x.vilan]) assert.equal(las(r.rorelse).frameCount, r.rutor, `${docka} ${id} ${kalla}: ${r.rorelse} finns, med så många rutor`);
        // (en persons docka går i grunddockans takt: lika många rutor, och handen hemma i samma ruta)
        if (docka !== 'grund') { assert.equal(x.vilan.rutor, grunden[id][kalla].vilan.rutor, `${docka} ${id} ${kalla}: vilan lika lång som grunddockans`); assert.equal(x.vilan.hemPa, grunden[id][kalla].vilan.hemPa); }
        assert.ok(['lyftets egna rutor', 'eget bygge'].includes(x.direkt.hogern)); assert.equal(x.direkt.sedan, `bytet-p<plats>-${kalla}`); } }
  }
});

test('mönstret: direkt när nästa kort följer från samma källa, källans vridning före en paus, grunden bara där den väljs, och ingen slump', () => {
  assert.deepEqual(svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'danilo'}).slag, 'direkt');
  assert.deepEqual(svansFor({nasta: 'paus', kalla: 'danilo'}).slag, 'vridning');
  // (handbytet är ett per källa: ges nästa kort av en annan källa går handen hem först)
  assert.deepEqual(svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'frasse'}).slag, 'vridning');
  for (const nasta of ['kort', 'paus'] as const) assert.equal(svansFor({nasta, kalla: 'frasse', nastaKalla: 'frasse', vald: 'grund'}).slag, 'grund');
  assert.equal(svansFor({nasta: 'paus', kalla: 'frasse', vald: 'direkt'}).slag, 'direkt', 'ett val vid namn går före');
  // (en giv utan svansar, som radens senare kort: grunden, med skälet sagt)
  const utan = svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'danilo'}, {}); assert.equal(utan.slag, 'grund'); assert.match(utan.varfor, /ingen svans/);
  // (samma läge ger samma svar, och koden slumpar inte)
  for (let i = 0; i < 5; i++) assert.deepEqual(svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'danilo'}), svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'danilo'}));
  assert.doesNotMatch(readFileSync(fileURLToPath(new URL('../kropp/svans.ts', import.meta.url)), 'utf8'), /Math\.random|randomInt|crypto/, 'svans.ts slumpar inte');
  assert.equal(SVANSSLAG.vridning.till, 'A2.3'); assert.equal(SVANSSLAG.direkt.till, 'A2M'); assert.equal(SVANSSLAG.grund.schema, 'HEM-TILL-SKON');
  // VILAN: före en vila och efter rundans sista kort går handen direkt hem till vilan; utan den svansen hem till skon, med skälet
  assert.equal(SVANSSLAG.vilan.till, 'A1'); assert.equal(SVANSSLAG.vilan.schema, 'HEM-TILL-VILAN');
  assert.equal(svansFor({nasta: 'vila', kalla: 'danilo'}).slag, 'vilan');
  const utanVilan = svansFor({nasta: 'vila', kalla: 'frasse'}, {vridning: true, direkt: true}); assert.equal(utanVilan.slag, 'vridning'); assert.match(utanVilan.varfor, /hem till vilan/);
  assert.equal(svansFor({nasta: 'paus', kalla: 'danilo'}, {vridning: true, direkt: true, vilan: true}).slag, 'vridning', 'en paus i spelet: hem till skon, inte till vilan');
  assert.equal(svansFor({nasta: 'kort', kalla: 'danilo', nastaKalla: 'danilo'}, {vridning: true, direkt: true, vilan: true}).slag, 'direkt');
  assert.equal(svansFor({nasta: 'vila', kalla: 'danilo', vald: 'vridning'}).slag, 'vridning', 'ett val vid namn går före vilan');
  assert.deepEqual(SVANSMONSTER.regler.map(r => r.nar), ['vald', 'kort', 'vila', 'paus'], 'reglerna prövas i den ordningen');
});

test('rörelseschemat nämner svansarna: HEM-TILL-SKON har varianten bredvid givarna, och HEM-TILL-BYTET och HEM-TILL-VILAN finns', () => {
  const katalog = JSON.parse(readFileSync(path.join(DATA, '../rorelsekatalog.json'), 'utf8')) as {rorelser: {id: string; skrivs: string; status: string; lyfta?: string[]}[]};
  const skon = katalog.rorelser.find(r => r.id === 'HEM-TILL-SKON')!, bytet = katalog.rorelser.find(r => r.id === 'HEM-TILL-BYTET')!, vilan = katalog.rorelser.find(r => r.id === 'HEM-TILL-VILAN')!;
  // (var en rörelse börjar och slutar står i dess skrivna form, dockan/rorelseschema.ts franTill)
  assert.equal(bytet.status, 'finns'); assert.deepEqual(franTill(bytet.skrivs), {fran: 'A3PnCm', till: 'A2M'}); assert.equal(franTill(skon.skrivs)?.till, 'A2.3');
  assert.equal(vilan.status, 'finns'); assert.deepEqual(franTill(vilan.skrivs), {fran: 'A3PnCm', till: 'A1'});
  assert.equal(vilan.lyfta!.filter(f => f.startsWith('lyft-grund-hem-till-vilan-p')).length, 63, '28 svansar för kort 1–2 och 35 för kort 3–7');
  assert.ok(vilan.lyfta!.includes('lyft-grund-fler-danilo-hem-a3d-a1'), 'vägen hem från dealerns kort finns också');
  for (const kalla of KALLOR) for (const id of KORTPLATSER) { const namn = givNamn(id);
    assert.ok(skon.lyfta!.includes(`lyft-grund-${namn}-${kalla}`), `HEM-TILL-SKON har kvar grunden, givens fil till ${id} från ${kalla}`);
    assert.ok(skon.lyfta!.includes(`lyft-grund-hem-till-skon-${namn}-${kalla}`), `HEM-TILL-SKON nämner källans vridning från ${id}, ${kalla}`);
    assert.ok(bytet.lyfta!.includes(`lyft-grund-hem-till-bytet-${namn}-${kalla}`), `HEM-TILL-BYTET nämner svansen från ${id}, ${kalla}`);
    assert.ok(vilan.lyfta!.includes(`lyft-grund-hem-till-vilan-${namn}-${kalla}`), `HEM-TILL-VILAN nämner svansen från ${id}, ${kalla}`); }
  for (const namn of [...skon.lyfta!, ...bytet.lyfta!, ...vilan.lyfta!]) assert.ok(existsSync(path.join(DATA, `${namn}.json`)), `${namn} finns`);
});

// VÄGEN DIREKT HEM TILL VILAN (HEM-TILL-VILAN, Jakobs idé 2026-11-30): en tredje svans per giv till kort 1 och 2, från samma
// ruta som de två andra svansarna (där handen står stillast vid kortet, tal för tal) till dockans vila A1 exakt, med det
// givna kortet kvar på platsen i varje ruta. Högern i källans takt och form, vänstern hem från skon samtidigt (vårt eget, i
// vägen hem från skon), och axlarna och huvudet med handen, som källorna gör.
const hemTillVilan = (docka: string, id: string, kalla: string) => las(`lyft-${docka}-hem-till-vilan-${givNamn(id)}-${kalla}`);
test('vägen direkt hem till vilan börjar i samma ruta som de andra svansarna, tal för tal, och slutar exakt i vilan med kortet kvar på platsen', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const vila = las<{frame: Frame}>(`ankare-vila-${docka}`).frame, rader = svansarna(docka).kortplatser;
    for (const kalla of KALLOR) for (const id of KORTPLATSER) {
      const x = rader[id][kalla], vem = `${docka} ${id} ${kalla}`, giv = las(x.giv), v = x.ruta, kod = `A3P${id[1]}C${id[4]}`, S = hemTillVilan(docka, id, kalla);
      for (const andra of [x.vridning.rorelse, x.direkt.rorelse]) assert.equal(las(andra).made.svans!.ruta, v, `${vem}: ${andra} tar vid i samma ruta`);
      assert.deepEqual(S.made.svans, {slag: 'vilan', schema: 'HEM-TILL-VILAN', giv: x.giv, ruta: v, bytet: x.bytet, rutaIBytet: x.rutaIBytet}, vem);
      assert.equal(S.made.from, `dockan/rorelser/${x.giv}.json#${v}`); assert.equal(S.made.to, `dockan/rorelser/ankare-vila-${docka}.json`);
      assert.deepEqual(S.ankare, {borjan: kod, slut: 'A1'}); assert.equal(S.rests, 0); assert.deepEqual(S.to, [id]); assert.equal(S.frameCount, S.frames.length); assert.equal(S.leavesShoe, undefined);
      assert.deepEqual(S.frames[0], giv.frames[v], `${vem}: första rutan är givens ruta ${v}, tal för tal`);
      assert.deepEqual(utanKort(S.frames.at(-1)!), utanKort(vila), `${vem}: sista rutan är vilan`);
      S.frames.forEach((f, t) => assert.deepEqual(f.card, giv.frames[v].card, `${vem}, ruta ${t}: det givna kortet ligger kvar på platsen`));
    }
  }
});

/** Handen mot underarmen (grader): underarmens riktning mot handens, handleden till långfingrets knoge. */
const handledsVinkel = (l: Frame['R']) => { const a = sub(l.w, l.e), b = sub(l.p[9], l.w); return Math.acos(Math.max(-1, Math.min(1, dot(a, b) / len(a) / len(b)))) * 180 / Math.PI; };
// (handen högst 50° från underarmen, lyft-kolla.ts spärr; i de första SVANS.handledIn rutorna högst en halv grad mer än i
// givens ruta, som svansen ärver och tar in mjukt: Danilos giv till plats 7 har handen 52° från underarmen i rutorna före
// och 51,7° i rutan där svansen tar vid, och vägen hem till vilan har den under 33° efter åtta rutor. De tre sista stegen
// in i vilan under 1 mm för huvudet, axlarna, handlederna och händernas punkter; armbågen går 1–2,6 mm per ruta in i vilan
// i varje rörelse dit, också hem och slingorna, där armbågens väg läggs an mot rullen, lyft-till-docka.ts urRullen)
test('vägen direkt hem till vilan: handen vrids lugnt och hålls nära underarmen, och allt kommer stilla till vilan', () => {
  const fel: string[] = [];
  for (const docka of Object.keys(LIVE_DOLLS)) for (const kalla of KALLOR) for (const id of KORTPLATSER) {
    const F = hemTillVilan(docka, id, kalla).frames, vem = `${docka} ${id} ${kalla}`, arvt = handledsVinkel(F[0].R);
    F.slice(1).forEach((f, i) => { const g = vridning(F[i], f); if (g > SVANS.vridMest + 0.5) fel.push(`${vem}: handen vrids ${g.toFixed(1)}° i ruta ${i + 1}`); });
    F.forEach((f, t) => { const g = handledsVinkel(f.R), tak = t <= SVANS.handledIn ? Math.max(50.5, arvt + 0.5) : 50.5; if (g > tak) fel.push(`${vem}: handen ${g.toFixed(1)}° från underarmen i ruta ${t}`); });
    const punkterna = (f: Frame) => [f.h, ...(['R', 'L'] as const).flatMap(s => [f[s].s, f[s].w, ...f[s].p])];
    for (let t = F.length - 3; t < F.length; t++) { const a = punkterna(F[t - 1]), b = punkterna(F[t]), mest = Math.max(...a.map((p, k) => len(sub(b[k], p)))) * 1000; if (mest >= 1) fel.push(`${vem}: ${mest.toFixed(1)} mm i ruta ${t}, nära vilan`); }
  }
  assert.deepEqual(fel, []);
});

// ARMARNA KORSAR INTE VARANDRA (Jakob om Frasses väg till handbytet: händerna korsar inte varandra): sedda uppifrån håller sig
// höger och vänster underarm och hand minst två underarmars tjocklek vid handleden och VILAN_SVANS.armarIsar isär. Från plats 1
// ligger högerns underarm över vänsterns väg hem från skon, så där väntar vänstern tills den har passerat.
test('vägen direkt hem till vilan: armarna korsar inte varandra, sedda uppifrån', () => {
  const fel: string[] = [], pts = (l: Frame['R']) => [0, 0.25, 0.5, 0.75, 1].flatMap(k => [l.e.map((v, i) => v + (l.w[i] - v) * k), l.w.map((v, i) => v + (l.p[9][i] - v) * k)]);
  for (const [docka, doll] of Object.entries(LIVE_DOLLS)) { const krav = 2 * Math.min(...doll.forearmSkin) + SVANS.vilan.armarIsar - 0.0005;
    for (const kalla of KALLOR) for (const id of KORTPLATSER) { const F = hemTillVilan(docka, id, kalla).frames;
      // (från ruta 1: ruta 0 är givens)
      let minst = Infinity, vid = 0; F.forEach((f, t) => { if (t) for (const p of pts(f.L)) for (const q of pts(f.R)) { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d < minst) { minst = d; vid = t; } } });
      if (minst < krav) fel.push(`${docka} ${id} ${kalla}: armarna ${(minst * 1000).toFixed(0)} mm isär i ruta ${vid}`); } }
  assert.deepEqual(fel, []);
});

// KROPPEN FÖLJER KÄLLAN: i båda källornas lyfta vägar hem rör sig axlarna och huvudet medan handen går, och har gått det mesta
// när den stannar (live-bj/data/lyft/danilo-plats-2-kort-2 och frasse-plats-1-kort-2). Det går emot en äldre regel för
// vägen från skon (kroppen först när händerna är hemma), som saknade förlaga. Huvudet går högst SVANS.huvudMest per ruta.
test('vägen direkt hem till vilan: axlarna och huvudet följer handen och har gått det mesta av vägen när högern är hemma', () => {
  const fel: string[] = [];
  for (const docka of Object.keys(LIVE_DOLLS)) for (const kalla of KALLOR) for (const id of KORTPLATSER) {
    const S = hemTillVilan(docka, id, kalla), F = S.frames, T = S.made.hogern!.hemPa!, vem = `${docka} ${id} ${kalla}`, sist = F.at(-1)!;
    const gatt = (q: (f: Frame) => V) => 1 - len(sub(q(F[T]), q(sist))) / Math.max(1e-9, len(sub(q(F[0]), q(sist))));
    for (const [vad, q] of [['höger axel', (f: Frame) => f.R.s], ['huvudets mitt', (f: Frame) => f.h]] as const) if (gatt(q) < 0.6) fel.push(`${vem}: ${vad} har gått ${Math.round(gatt(q) * 100)} % när handen är hemma`);
    F.slice(1).forEach((f, i) => { const h = len(sub(f.h, F[i].h)); if (h > SVANS.huvudMest + 0.0005) fel.push(`${vem}: huvudet ${(h * 1000).toFixed(1)} mm i ruta ${i + 1}`); });
  }
  assert.deepEqual(fel, []);
});

// HÖGER ARMBÅGE HÄNGER UNDER AXELN (granskaren 2026-12-01, sett i bild: från Danilos plats 1–3 stod armbågen upp till 75 mm över
// axeln, överarmen vågrät och underarmen hängande, mot källornas 191–251 mm under). Givens bål är vriden mot platsen så långt armen
// behövde för att nå kortet, och där handen går tvärs framför bröstet kommer bålen nu hem i tid (lyft/vilan.ts balensBehov,
// balensVag): armbågen minst SVANS.vilan.armbageUnder under axeln i varje ruta, som givens egen de sista 40 rutorna före svansen
// (45–89 mm). Axlarna går ändå högst SVANS.axelMest per ruta, med arvet som direkt till nästa kort (AXELN): de dras inte med i
// handens fart. En persons docka går i grunddockans takt, också bålens, så hennes axlar går lite fortare där hon är större.
test('vägen direkt hem till vilan: höger armbåge hänger under axeln, och axlarna dras inte med i handens fart', () => {
  const fel: string[] = [];
  for (const docka of Object.keys(LIVE_DOLLS)) for (const kalla of KALLOR) for (const id of KORTPLATSER) {
    const F = hemTillVilan(docka, id, kalla).frames, vem = `${docka} ${id} ${kalla}`, over = F.map(f => f.R.e[1] - f.R.s[1]), mest = Math.max(...over);
    if (mest > -SVANS.vilan.armbageUnder) fel.push(`${vem}: armbågen ${Math.round(mest * 1000)} mm från axelns höjd i ruta ${over.indexOf(mest)}`);
    const axel = Math.max(...F.slice(1).map((f, i) => Math.max(len(sub(f.R.s, F[i].R.s)), len(sub(f.L.s, F[i].L.s)))));
    if (axel * 1000 > AXELN.mestMm) fel.push(`${vem}: en axel går ${(axel * 1000).toFixed(1)} mm på en ruta`);
  }
  assert.deepEqual(fel, []);
});
