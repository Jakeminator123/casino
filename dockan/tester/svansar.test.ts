// Skyddar: kontraktet för svansarna (Jakob 2026-11-30, om handens sväng på vägen hem efter varje kort: den "ska kunna
// finnas, men om den ska finnas så ska den varieras med andra"; och en grundsekvens ändras inte av en justering, justeringar
// blir varianter bredvid). En svans är en egen fil som börjar i givens ruta där handen lämnar kortet, tal för tal, och
// slutar exakt i sitt ankare: källans vridning i A2.3, direkt till nästa kort i källans handbyte A2M, så att nästa klipp
// kan ta vid utan skarv. Given själv står kvar som den är. Samlingen säger vilka svansar varje kortplats har och mönstret
// som väljer (dockan/kropp/svans.ts), och rörelseschemat nämner filerna. Läser bara det som finns i dockan/rorelser/.
//   node --test dockan/tester/svansar.test.ts
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DATA, KORTPLATSER, SVANS, givNamn, type Frame} from '../verktyg/lyft-till-docka.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {SVANSMONSTER, SVANSSLAG, svansFor} from '../kropp/svans.ts';

type Rorelse = {frameCount: number; ankare: {borjan: string; slut: string}; rests?: number; leavesShoe?: number; to?: string[]; lagt?: {plats: string; card: Frame['card']}; frames: Frame[];
  made: {from: string; to: string; times?: {vila: number} | null; svans?: {slag: string; schema: string; giv: string; ruta: number; bytet: string; rutaIBytet: number}; hogern?: {framme?: number}; sedan?: string}};
const las = <X = Rorelse>(namn: string): X => JSON.parse(readFileSync(path.join(DATA, `${namn}.json`), 'utf8')) as X;
const KALLOR = ['danilo', 'frasse'], utanKort = (f: Frame) => ({...f, card: null});
/** Hur många grader högerhanden vrids mellan två rutor (hela handens vridning, av handflatans tre riktningar). */
function vridning(a: Frame, b: Frame): number {
  const ax = (f: Frame) => { const p = f.R.p, sub = (x: number[], y: number[]) => x.map((v, k) => v - y[k]), enhet = (x: number[]) => { const n = Math.hypot(...x); return x.map(v => v / n); }, kryss = (x: number[], y: number[]) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], dot = (x: number[], y: number[]) => x.reduce((s, v, k) => s + v * y[k], 0);
    const fram = enhet(sub(p[9], p[0])), ra = kryss(sub(p[5], p[0]), sub(p[17], p[0])), palm = enhet(sub(ra, fram.map(v => v * dot(ra, fram)))); return [fram, palm, kryss(palm, fram)]; };
  const A = ax(a), B = ax(b), spar = A.reduce((s, v, k) => s + v.reduce((t, x, i) => t + x * B[k][i], 0), 0);
  return Math.acos(Math.max(-1, Math.min(1, (spar - 1) / 2))) * 180 / Math.PI;
}

test('varje svans börjar i givens ruta där handen lämnar kortet och slutar exakt i sitt ankare', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const skon = las<{frame: Frame}>(`ankare-skon-${docka}`).frame;
    for (const kalla of KALLOR) {
      const byte = las<{frame: Frame}>(`ankare-byte-${docka}-${kalla}`).frame, forsta = las(`lyft-${docka}-till-bytet-${kalla}`);
      for (const id of KORTPLATSER) {
        const namn = givNamn(id), vem = `${docka} ${id} ${kalla}`, giv = las(`lyft-${docka}-${namn}-${kalla}`), halva = las(`lyft-${docka}-bytet-${namn}-${kalla}`), v = giv.made.times!.vila, kod = `A3P${id[1]}C${id[4]}`;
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

test('samlingen säger vilka svansar varje kortplats har, från varje källa, och mönstret som väljer', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const s = las<{svansar: {slag: unknown; monster: unknown; forval: Record<string, string>; kortplatser: Record<string, Record<string, {giv: string; ruta: number; bytet: string; rutaIBytet: number; grund: {vridMest: number}; vridning: {rorelse: string; rutor: number; vridMest: number}; direkt: {rorelse: string; rutor: number; hogern: string; sedan: string}}>>}}>(`samling-${docka}`).svansar;
    assert.deepEqual(s.slag, JSON.parse(JSON.stringify(SVANSSLAG)), `${docka}: slagen är de i svans.ts`); assert.deepEqual(s.monster, JSON.parse(JSON.stringify(SVANSMONSTER)), `${docka}: mönstret är det i svans.ts`);
    assert.deepEqual(s.forval, {kort: 'direkt', paus: 'vridning'});
    for (const id of KORTPLATSER) { assert.deepEqual(Object.keys(s.kortplatser[id]).sort(), KALLOR, `${docka} ${id}: svansar från båda källorna`);
      for (const kalla of KALLOR) { const x = s.kortplatser[id][kalla], namn = givNamn(id), giv = las(x.giv);
        assert.equal(x.giv, `lyft-${docka}-${namn}-${kalla}`); assert.equal(x.ruta, giv.made.times!.vila, `${docka} ${id} ${kalla}: rutan där handen lämnar kortet`);
        assert.equal(x.vridning.rorelse, `lyft-${docka}-hem-till-skon-${namn}-${kalla}`); assert.equal(x.direkt.rorelse, `lyft-${docka}-hem-till-bytet-${namn}-${kalla}`);
        for (const r of [x.vridning, x.direkt]) assert.equal(las(r.rorelse).frameCount, r.rutor, `${docka} ${id} ${kalla}: ${r.rorelse} finns, med så många rutor`);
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
});

test('rörelseschemat nämner svansarna: HEM-TILL-SKON har varianten bredvid givarna, och HEM-TILL-BYTET finns', () => {
  const katalog = JSON.parse(readFileSync(path.join(DATA, '../rorelsekatalog.json'), 'utf8')) as {rorelser: {id: string; fran: string; till: string; status: string; lyfta?: string[]}[]};
  const skon = katalog.rorelser.find(r => r.id === 'HEM-TILL-SKON')!, bytet = katalog.rorelser.find(r => r.id === 'HEM-TILL-BYTET')!;
  assert.equal(bytet.status, 'finns'); assert.equal(bytet.fran, 'A3PnCm'); assert.equal(bytet.till, 'A2M'); assert.equal(skon.till, 'A2.3');
  for (const kalla of KALLOR) for (const id of KORTPLATSER) { const namn = givNamn(id);
    assert.ok(skon.lyfta!.includes(`lyft-grund-${namn}-${kalla}`), `HEM-TILL-SKON har kvar grunden, givens fil till ${id} från ${kalla}`);
    assert.ok(skon.lyfta!.includes(`lyft-grund-hem-till-skon-${namn}-${kalla}`), `HEM-TILL-SKON nämner källans vridning från ${id}, ${kalla}`);
    assert.ok(bytet.lyfta!.includes(`lyft-grund-hem-till-bytet-${namn}-${kalla}`), `HEM-TILL-BYTET nämner svansen från ${id}, ${kalla}`); }
  for (const namn of [...skon.lyfta!, ...bytet.lyfta!]) assert.ok(existsSync(path.join(DATA, `${namn}.json`)), `${namn} finns`);
});
