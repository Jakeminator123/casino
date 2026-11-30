// Skyddar: kontrakten – dockornas rörelser vid livebordet kommer ur filmen av de riktiga dealrarna, inte ur den
// förra standarddockans koreografi (Jakob 2026-11-27, om vänsterhanden i bytet: "en kvarleva från gamla dockan eller förra
// standarddockans rörelsemönster"). dockan/verktyg/lyft-till-docka.ts importerar ingenting ur dockan/kropp/koreo-giv.ts
// (KOREO, nyckelgreppet, version A eller B), och i en giv står varje handled där lyftet har den i filmens bild (tvärs
// synlinjen från livebordets kamera, jämnad som verktyget jämnar det) där handen är lyftets, och högst KONTAKT därifrån där en kontakt har rättat den.
// Och: standardgiven (Jakob 2026-11-30: Danilos giv är förvalet för varje plats, Frasses en variant), och armbågen (samma
// dag, om en persondockas armbåge som gick in i bålen och hoppade tillbaka på en ruta): den följer sin förra ruta i varje
// rörelse och för varje docka, och underarmen går aldrig genom bordets kant.
//   node --test dockan/tester/lyft-till-docka.test.ts
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DATA, INTE_STANDARD, KONTAKT, KORTPLATSER, LYFT, RADKORT, STANDARDGIV, givNamn, lugna, pa, type Frame, type Lyft} from '../verktyg/lyft-till-docka.ts';
import {jamnVag, skivan, underarmLuft} from '../kropp/lyft.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {LIVE, LIVE_CAMERA} from '../../standarden/table-live.ts';

const VERKTYGET = fileURLToPath(new URL('../verktyg/lyft-till-docka.ts', import.meta.url));

test('lyft-till-docka.ts tar ingenting ur den förra standarddockans koreografi (koreo-giv.ts)', () => {
  const kod = readFileSync(VERKTYGET, 'utf8'), importer = [...kod.matchAll(/^import[^;]*from\s+'([^']+)'/gm)].map(m => m[1]);
  assert.ok(importer.length > 0, 'verktyget har importer');
  assert.deepEqual(importer.filter(x => /koreo-giv/.test(x)), [], 'lyft-till-docka.ts importerar ur koreo-giv.ts');
  assert.doesNotMatch(kod, /\bKOREO\b\s*[.[]/, 'lyft-till-docka.ts använder KOREO');
});

test('i grunddockans giv till plats 4 ur Danilos lyft står handlederna där lyftet har dem', () => {
  const fil = path.join(LYFT, 'danilo-mitten-plats-4.json'), lyft = JSON.parse(readFileSync(fil, 'utf8')) as Lyft, ut = pa(fil);
  for (const s of ['R', 'L'] as const) {
    const jamnad = lugna(lyft.frames.map(f => f[s].w)), kod = ut.handen[s];
    let lyftets = 0;
    // (tvärs synlinjen från livebordets kamera, det filmens bild visar: djupet längs den är ett lyfts osäkra led och förankras vid kontakterna)
    ut.frames.forEach((f, t) => { if (t >= lyft.frames.length) return; const q = jamnad[t], u0 = [q[0], q[1] - LIVE_CAMERA.height, q[2]], ul = Math.hypot(...u0), u = u0.map(x => x / ul);
      const dv = f[s].w.map((x, k) => x - q[k]), along = dv.reduce((sum, x, k) => sum + x * u[k], 0), d = Math.hypot(...dv.map((x, k) => x - along * u[k]));
      if (kod[t] === 'l') { lyftets++; assert.ok(d <= 0.0015, `${s} handled ${Math.round(d * 1000)} mm från lyftet tvärs synlinjen i ruta ${t}, där handen är lyftets`); }
      if (kod[t] === 'a') assert.ok(d <= ut.kvitto.andpunktMm / 1000 + KONTAKT + 0.001, `${s} handled ${Math.round(d * 1000)} mm från lyftet tvärs synlinjen i ruta ${t}, mer än ändpunktens flytt och en kontakt`);
      if (kod[t] === 'k') assert.ok(d <= KONTAKT + 0.001, `${s} handled ${Math.round(d * 1000)} mm från lyftet tvärs synlinjen i ruta ${t}, en kontakt får högst ${KONTAKT * 1000} mm`); });
    assert.ok(lyftets + [...kod].filter(k => k === 'k' || k === 'a').length > ut.frames.length / 3, `${s}: handen är lyftets i för få rutor`);
  }
});

test('standardgiven: Danilos giv är förvalet för varje kortplats hos varje docka utom där samlingen säger varför inte, och Frasses giv finns kvar som variant', () => {
  assert.equal(STANDARDGIV, 'danilo');
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const s = JSON.parse(readFileSync(path.join(DATA, `samling-${docka}.json`), 'utf8')) as {standard: {kalla: string}; forval: Record<string, string>; kortplatser: Record<string, {forval: string; varfor: string; varianter: {kalla: string; hela: string}[]}>; rader: Record<string, {kalla: string; bytet: string}>};
    assert.equal(s.standard.kalla, STANDARDGIV, `${docka}: samlingen säger vilken giv som är standard`);
    for (const id of KORTPLATSER) { const namn = givNamn(id), k = s.kortplatser[id];
      const kalla = INTE_STANDARD[id]?.kalla ?? STANDARDGIV;
      assert.equal(s.forval[namn], `lyft-${docka}-${namn}-${kalla}`, `${docka} ${id}: förvalet är standardgiven, utom där INTE_STANDARD säger annat`); assert.equal(k.forval, s.forval[namn]);
      if (INTE_STANDARD[id]) assert.match(k.varfor, /^inte standardgiven: /, `${docka} ${id}: samlingen säger varför`);
      assert.deepEqual(k.varianter.map(v => v.kalla).sort(), ['danilo', 'frasse'], `${docka} ${id}: en variant per källa`); }
    // (bara valet byttes 2026-11-30: radens senare kort har kvar sin källa och sin fil)
    for (const id of RADKORT) assert.equal(s.rader[id].bytet, `lyft-${docka}-bytet-${givNamn(id)}-${s.rader[id].kalla}`, `${docka} ${id}`);
    assert.deepEqual(Object.keys(INTE_STANDARD), ['P7.C1'], 'ett undantag, med sitt skäl');
  }
});

test('den jämnaste vägen (jamnVag): ett hinder möts i små steg över rutorna intill, aldrig med ett hopp, och ändarna står där de låses', () => {
  // (40 lägen runt en cirkel; allt vill stå i läge 10, men i rutorna 20–24 är läge 6–14 spärrat)
  const G = 40, N = 45, kost = Array.from({length: N}, (_, t) => Array.from({length: G}, (_, g) => { const d = Math.min(Math.abs(g - 10), G - Math.abs(g - 10)); return 0.05 * d * d + (t >= 20 && t <= 24 && g >= 6 && g <= 14 ? 1000 : 0); }));
  const vag = jamnVag(kost, 1, {forsta: 10, sista: 10}), steg = vag.slice(1).map((g, t) => Math.abs(g - vag[t]));
  assert.equal(vag[0], 10); assert.equal(vag[N - 1], 10);
  for (let t = 20; t <= 24; t++) assert.ok(vag[t] < 6 || vag[t] > 14, `ruta ${t} står i det spärrade läget ${vag[t]}`);
  assert.ok(Math.max(...steg) <= 2, `största steget är ${Math.max(...steg)} lägen: vägen hoppar`);
  // (ruta för ruta, utan vägen, hade steget varit fem lägen på en ruta)
  const ensam = kost.map(rad => rad.indexOf(Math.min(...rad))); assert.ok(Math.max(...ensam.slice(1).map((g, t) => Math.abs(g - ensam[t]))) >= 5);
  // (över skarven mellan sista och första läget räknas den korta vägen runt)
  const runt = jamnVag(Array.from({length: 6}, (_, t) => Array.from({length: G}, (_, g) => g === (t < 3 ? 39 : 1) ? 0 : 50)), 1); assert.deepEqual(runt, [39, 39, 39, 1, 1, 1]);
});

test('bordet under armen har rullen längs kanten, och underarmens luft räknas över den', () => {
  const kantZ = LIVE.edge[2], bord = {kantZ, skivaY: 0}, {width, above} = LIVE.rail;
  assert.equal(skivan(bord, 0, kantZ + 0.1), 0, 'över filten');
  assert.ok(Math.abs(skivan(bord, 0, kantZ - width / 2)! - above) < 1e-9, 'rullens högsta punkt mitt på den'); assert.equal(skivan(bord, 0, kantZ - width - 0.01), null, 'bakom rullen finns inget bord');
  const kant = {z: kantZ, y: 0, radie: new Array<number>(10).fill(0.03), luft: 0.01, handen: 0.2, rulle: true};
  // (en underarm som ligger vågrätt 4 cm över filten rakt över kanten går genom rullen: 3 cm tjock och 2,1 cm rulle)
  const luft = underarmLuft([0, 0.04, kantZ - 0.2], [0, 0.04, kantZ + 0.06], kant); assert.ok(luft < 0 && luft > -0.015, `luften ${luft}`);
  assert.equal(underarmLuft([0, 0.04, kantZ - 0.4], [0, 0.04, kantZ - 0.14], kant), Infinity, 'en underarm bakom bordet har inget under sig');
  // (utan rullen, som armbågen räknades förut: bara filten framför kantlinjen)
  assert.ok(Math.abs(underarmLuft([0, 0.04, kantZ - 0.2], [0, 0.04, kantZ + 0.06], {...kant, rulle: false}) - 0.01) < 1e-9);
});

test('i varje rörelse hos varje docka följer armbågen sin förra ruta, och underarmen går aldrig genom bordet', () => {
  const vinkelAv = (l: Frame['R']) => { const sub = (a: number[], b: number[]) => a.map((x, k) => x - b[k]), dot = (a: number[], b: number[]) => a.reduce((s, x, k) => s + x * b[k], 0), enhet = (a: number[]) => { const n = Math.hypot(...a); return a.map(x => x / n); };
    const line = enhet(sub(l.w, l.s)), tv = (v: number[]) => sub(v, line.map(x => x * dot(v, line))), ned = enhet(tv([0, -1, 0])), sida = enhet(tv(sub(l.e, l.s))), kryss = [line[1] * ned[2] - line[2] * ned[1], line[2] * ned[0] - line[0] * ned[2], line[0] * ned[1] - line[1] * ned[0]];
    return Math.atan2(dot(kryss, sida), dot(ned, sida)) * 180 / Math.PI; };
  for (const [docka, doll] of Object.entries(LIVE_DOLLS)) {
    const kant = {z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: 0.01, handen: 0.2, rulle: true}; let genom = 0, rutor = 0;
    for (const namn of [...KORTPLATSER.map(id => `${givNamn(id)}-danilo`), ...KORTPLATSER.map(id => `${givNamn(id)}-frasse`), 'till-skon', 'hem', 'vantan-danilo-1']) {
      const m = JSON.parse(readFileSync(path.join(DATA, `lyft-${docka}-${namn}.json`), 'utf8')) as {frames: Frame[]};
      for (const s of ['R', 'L'] as const) m.frames.forEach((f, t) => { rutor++; if (underarmLuft(f[s].e, f[s].w, kant) < -0.002) genom++;
        if (!t) return; let d = Math.abs(vinkelAv(f[s]) - vinkelAv(m.frames[t - 1][s])); if (d > 180) d = 360 - d;
        // (en nästan rak arm har ingen vinkel att tala om: armbågen står då mindre än 5 cm från linjen axel–handled)
        const rak = Math.hypot(...f[s].w.map((x, k) => x - f[s].s[k])) > 0.985 * (doll.upperArm + doll.forearm);
        assert.ok(rak || d <= 20, `${docka} ${namn}, ${s} ruta ${t}: armbågen vrids ${Math.round(d)}° kring linjen axel–handled på en ruta`); });
    }
    assert.ok(genom <= rutor * 0.002, `${docka}: underarmen går genom bordet i ${genom} av ${rutor} rutor`);
  }
});
