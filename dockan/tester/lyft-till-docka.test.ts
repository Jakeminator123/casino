// Skyddar: kontrakten – dockornas rörelser vid livebordet kommer ur filmen av de riktiga dealrarna, inte ur den
// förra standarddockans koreografi (Jakob 2026-11-27, om vänsterhanden i bytet: "en kvarleva från gamla dockan eller förra
// standarddockans rörelsemönster"). dockan/verktyg/lyft-till-docka.ts och dess delar (lyft/) importerar ingenting ur dockan/kropp/koreo-giv.ts
// (KOREO, nyckelgreppet, version A eller B), och i en giv står varje handled där lyftet har den i filmens bild (tvärs
// synlinjen från livebordets kamera, jämnad som verktyget jämnar det) där handen är lyftets, och högst KONTAKT därifrån där en kontakt har rättat den.
// Och: standardgiven (Jakob 2026-11-30: Danilos giv är förvalet för varje plats, Frasses en variant), och armbågen (samma
// dag, om en persondockas armbåge som gick in i bålen och hoppade tillbaka på en ruta): den följer sin förra ruta i varje
// rörelse och för varje docka, och underarmen går aldrig genom bordets kant.
//   node --test dockan/tester/lyft-till-docka.test.ts
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DATA, INTE_STANDARD, KONTAKT, KORTPLATSER, LYFT, RADKORT, STANDARDGIV, VANTAN, VILAN, VILORDNING, VILORDNING_SMA, VILORDNING_STORA, VILSLINGOR, armbageSvang, axelnFram, givNamn, iRullen, lugna, pa, urRullen, type Frame, type Kallnamn, type Lyft} from '../verktyg/lyft-till-docka.ts';
import {BALL, jamnVag, skivan, underarmLuft} from '../kropp/lyft.ts';
import {LIVE_DOLLS} from '../kropp/doll.ts';
import {LIVE, LIVE_CAMERA, liveObstacles, liveSee} from '../../standarden/table-live.ts';

/** Verktyget och dess delar (dockan/verktyg/lyft/). */
const VERKTYGET = fileURLToPath(new URL('../verktyg/lyft-till-docka.ts', import.meta.url)), DELARNA = fileURLToPath(new URL('../verktyg/lyft/', import.meta.url));
/** Slingorna genom vilan: de sex små, och de större bredvid dem. */
const SMA = VILSLINGOR.filter(v => !v.stor), STORA = VILSLINGOR.filter(v => v.stor);

test('lyft-till-docka.ts och dess delar tar ingenting ur den förra standarddockans koreografi (koreo-giv.ts), och en del importerar aldrig ur verktyget', () => {
  for (const fil of [VERKTYGET, ...readdirSync(DELARNA).filter(f => f.endsWith('.ts')).map(f => path.join(DELARNA, f))]) {
    const kod = readFileSync(fil, 'utf8'), importer = [...kod.matchAll(/^import[^;]*from\s+'([^']+)'/gm)].map(m => m[1]), namn = path.basename(fil);
    assert.ok(importer.length > 0, `${namn} har importer`);
    assert.deepEqual(importer.filter(x => /koreo-giv/.test(x)), [], `${namn} importerar ur koreo-giv.ts`);
    assert.doesNotMatch(kod, /\bKOREO\b\s*[.[]/, `${namn} använder KOREO`);
    // (en del som importerade ur lyft-till-docka.ts vore en cirkel, där en del kan köra kod innan det den läser finns)
    if (fil !== VERKTYGET) assert.deepEqual(importer.filter(x => /lyft-till-docka/.test(x)), [], `${namn} importerar ur lyft-till-docka.ts`);
  }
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
      // (typen skriven ut: assert.equal nedan smalnar av i slingan, och utan den räknar typkontrollen källan i en cirkel)
      const kalla: Kallnamn = INTE_STANDARD[id]?.kalla ?? STANDARDGIV;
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

test('insatsvilan (A1S): högern vilar mot lådan med armbågen böjd och handen lätt böjd mot lillfingret (Jakob 2026-12-03, nr 351: armen nästan rak "ser bara inte normalt ut")', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) {
    const {R} = (JSON.parse(readFileSync(path.join(DATA, `ankare-fler-${docka}-a1s.json`), 'utf8')) as {frame: Frame}).frame;
    const d = (a: number[], b: number[]) => Math.hypot(...a.map((x, k) => x - b[k])), ua = d(R.s, R.e), fa = d(R.e, R.w), sw = d(R.s, R.w);
    const armbage = Math.acos((ua * ua + fa * fa - sw * sw) / (2 * ua * fa)) * 180 / Math.PI;
    assert.ok(armbage < 125 && armbage > 100, `${docka}: armbågen ${armbage.toFixed(0)}° (rak arm 180°)`);
    const kurs = (a: number[], b: number[]) => Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI;
    // (högerhandens lillfinger är åt dealerns höger: handen vriden dit har mindre kurs än underarmen; aldrig mot tummen)
    let motLillfingret = kurs(R.e, R.w) - kurs(R.p[0], R.p[9]); if (motLillfingret > 180) motLillfingret -= 360; if (motLillfingret < -180) motLillfingret += 360;
    assert.ok(motLillfingret > 10 && motLillfingret < 30, `${docka}: handen ${motLillfingret.toFixed(0)}° mot lillfingret från underarmen längs filten`);
    assert.ok(R.w[2] - LIVE.edge[2] >= 0.075, `${docka}: handleden ${((R.w[2] - LIVE.edge[2]) * 100).toFixed(1)} cm in på filten`);
  }
});

test('vilan (A1) är Jakobs val B: händerna ligger på filten lika långt från kroppens mitt, fria från dealerns två första kort, och underarmarna ligger an mot rullen', () => {
  for (const [docka, doll] of Object.entries(LIVE_DOLLS)) {
    const f = (JSON.parse(readFileSync(path.join(DATA, `ankare-vila-${docka}.json`), 'utf8')) as {frame: Frame}).frame, mitt = (f.R.s[0] + f.L.s[0]) / 2;
    assert.ok(Math.abs((mitt - f.R.w[0]) - (f.L.w[0] - mitt)) < 0.001 && Math.abs(f.R.w[2] - f.L.w[2]) < 0.001, `${docka}: handlederna lika långt från kroppens mitt och lika långt fram`);
    assert.ok(Math.abs(f.R.w[2] - (LIVE.edge[2] + VILAN.framfor)) < 0.001 && f.L.w[0] - mitt > VILAN.isar - 0.001, `${docka}: handlederna där VILAN säger`);
    for (const s of ['R', 'L'] as const) { const l = f[s];
      // (liggande: handloven, den lägsta knogen och varje fingertopp högst 3 mm över filten, och ingenting i den)
      const under = (k: number) => l.p[k][1] - BALL(k), lagst = Math.min(l.w[1] - 0.0185, ...l.p.map((_, k) => under(k)));
      assert.ok(lagst > 0.0005 && l.w[1] - 0.0185 < 0.003 && Math.min(...[5, 9, 13, 17].map(under)) < 0.003, `${docka} ${s}: handloven och knogarna ligger på filten (lägst ${lagst})`);
      for (const k of [4, 8, 12, 16, 20]) assert.ok(under(k) < 0.003, `${docka} ${s}: fingertoppen ${k} ligger an mot filten (${under(k)})`);
      // (fri från hans två första kort, D.C1 och D.C2, med minst en knapp centimeter i filtens plan, handens tjocklek räknad)
      for (const id of ['D.C1', 'D.C2']) { const c = LIVE.cards[id].at; l.p.forEach((q, k) => { const dx = Math.abs(q[0] - c[0]) - 0.0315 - BALL(k), dz = Math.abs(q[2] - c[2]) - 0.044 - BALL(k);
        assert.ok(Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) > 0.009, `${docka} ${s}: handens punkt ${k} går fri från ${id}`); }); }
      // (underarmen ligger an mot rullen: varken genom den eller mer än 6 mm över, och handleden högst cirka 30° från underarmen)
      const luft = -iRullen(l, doll).arm; assert.ok(luft >= 0 && luft < 0.006, `${docka} ${s}: underarmens luft över rullen ${luft}`);
      const u = l.w.map((x, k) => x - l.e[k]), h = l.p[9].map((x, k) => x - l.w[k]), v = Math.acos(u.reduce((a, x, k) => a + x * h[k], 0) / Math.hypot(...u) / Math.hypot(...h)) * 180 / Math.PI;
      assert.ok(v <= 32, `${docka} ${s}: handleden ${v.toFixed(1)}° från underarmen`); }
  }
});

test('ingen hand, handled eller underarm går genom rullen vid dealerns kant, i någon rörelse hos någon docka', () => {
  // (Jakob 2026-11-30: händerna får aldrig gå genom hans egen reling vid magen. Alla rörelser: givarna och deras halvor, där
  // högern går hem över kanten efter ett kort nära dealern (bytet till plats 2 kort 7 gick 2,7 mm i den), svansarna (också
  // vägen direkt hem till vilan, där underarmen kommer an mot rullen), väntorna, slingorna, till skon och hem)
  const vilan = KORTPLATSER.flatMap(id => ['danilo', 'frasse'].map(k => `hem-till-vilan-${givNamn(id)}-${k}`));
  for (const [docka, doll] of Object.entries(LIVE_DOLLS)) {
    const filer = readdirSync(DATA).filter(f => f.startsWith(`lyft-${docka}-`) && f.endsWith('.json'));
    for (const namn of ['vantan-danilo-1', 'till-skon', 'hem', 'p4-danilo', 'bytet-p2c7-danilo', 'hem-till-skon-p4-danilo', ...vilan, ...VILSLINGOR.map(v => `vila-${v.kalla}-${v.nr}`)]) assert.ok(filer.includes(`lyft-${docka}-${namn}.json`), `${docka}: ${namn} finns`);
    for (const fil of filer) { const m = JSON.parse(readFileSync(path.join(DATA, fil), 'utf8')) as {frames: Frame[]};
      m.frames.forEach((f, t) => { for (const s of ['R', 'L'] as const) { const {hand, arm} = iRullen(f[s], doll);
        assert.ok(hand <= 0.001, `${docka} ${fil}, ${s} ruta ${t}: handen ${(hand * 1000).toFixed(1)} mm i rullen`); assert.ok(arm <= 0.001, `${docka} ${fil}, ${s} ruta ${t}: underarmen ${(arm * 1000).toFixed(1)} mm i rullen eller filten`); } }); }
  }
});

test('i en väntan lever händerna: handleden håller sig nära vilan, fingrarna lyfter och går aldrig under den, och väntan börjar och slutar exakt i vilan', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) { const vila = (JSON.parse(readFileSync(path.join(DATA, `ankare-vila-${docka}.json`), 'utf8')) as {frame: Frame}).frame;
    for (const namn of ['vantan-danilo-1', 'vantan-danilo-2', 'vantan-frasse-1', 'vantan-frasse-2']) { const f = (JSON.parse(readFileSync(path.join(DATA, `lyft-${docka}-${namn}.json`), 'utf8')) as {frames: Frame[]}).frames;
      for (const s of ['R', 'L'] as const) {
        for (const t of [0, f.length - 1]) f[t][s].p.forEach((p, k) => assert.ok(Math.hypot(...p.map((x, i) => x - vila[s].p[k][i])) < 1e-9, `${docka} ${namn}, ${s}: ruta ${t} är vilan`));
        let mestLyft = 0;
        f.forEach((x, t) => { const l = x[s], d = Math.hypot(...l.w.map((v, i) => v - vila[s].w[i]));
          assert.ok(d <= VANTAN.handled + 0.0005 && Math.abs(l.w[1] - vila[s].w[1]) < 0.0005, `${docka} ${namn}, ${s} ruta ${t}: handleden ${(d * 1000).toFixed(1)} mm från vilan, längs filten`);
          for (const k of [4, 8, 12, 16, 20]) { const lyft = (l.p[k][1] - l.w[1]) - (vila[s].p[k][1] - vila[s].w[1]); mestLyft = Math.max(mestLyft, lyft);
            assert.ok(lyft > -0.0003 && lyft < 0.012, `${docka} ${namn}, ${s} ruta ${t}: fingertoppen ${k} ${(lyft * 1000).toFixed(1)} mm över vilans`); } });
        assert.ok(mestLyft > 0.001, `${docka} ${namn}, ${s}: något finger lyfter mer än en millimeter (${(mestLyft * 1000).toFixed(1)})`); }
    }
  }
});

test('spärren mot relingen i bygget (urRullen): en underarm som skulle gå i rullen vrids till det närmaste läge där den ligger an, och ankarena rörs inte', () => {
  const doll = LIVE_DOLLS.grund, l = (JSON.parse(readFileSync(path.join(DATA, 'ankare-vila-grund.json'), 'utf8')) as {frame: Frame}).frame.R;
  const kant = {z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: 0, handen: 0.2, rulle: true}, luft = (v: number) => underarmLuft(armbageSvang(l.s, l.w, v, doll), l.w, kant);
  // (vilans arm med armbågen vriden dit underarmen går en halv centimeter eller mer genom rullen, i nio rutor)
  const genom = Array.from({length: 360}, (_, g) => g * Math.PI / 180).find(v => luft(v) < -0.005 && luft(v) > -0.02)!; assert.ok(genom !== undefined, 'det finns ett läge genom rullen att pröva med');
  const vag = Array<number>(9).fill(genom), rattade = urRullen(Array(9).fill(l), vag, doll, kant);
  assert.equal(rattade, 7, 'alla rutor utom ankarena rättas'); assert.equal(vag[0], genom); assert.equal(vag[8], genom);
  for (let t = 1; t < 8; t++) assert.ok(luft(vag[t]) >= 0, `ruta ${t}: underarmens luft ${luft(vag[t])}`);
});

test('axeln som skjuts fram mot handen (axelnFram) rör sig jämnt, täcker det armen saknar i varje ruta och är noll i ändarna', () => {
  // (det armen saknar i en giv: växer till 6 cm medan handen går ut, med mätningens brus på ett par millimeter, och tillbaka)
  const N = 60, brus = (t: number) => 0.002 * Math.sin(t * 2.4) + 0.0015 * Math.sin(t * 5.1 + 1), behov = Array.from({length: N}, (_, t) => t < 10 || t > 48 ? 0 : Math.max(0, 0.06 * Math.sin(Math.PI * (t - 10) / 38) + brus(t)));
  const fram = axelnFram(behov), andra = (v: number[]) => Math.max(...v.slice(2).map((x, i) => Math.abs(x - 2 * v[i + 1] + v[i])));
  assert.equal(fram[0], 0); assert.equal(fram[N - 1], 0);
  fram.forEach((x, t) => assert.ok(x >= behov[t] - 1e-12 && x <= 0.09 + 1e-12, `ruta ${t}: axeln ${x} täcker behovet ${behov[t]}`));
  // (jämnt: axeln byter fart högst en millimeter på en ruta, där behovet självt byter fem)
  assert.ok(andra(fram) < 0.001 && andra(behov) > 0.004, `axeln byter fart ${(andra(fram) * 1000).toFixed(2)} mm på en ruta, behovet ${(andra(behov) * 1000).toFixed(2)}`);
  // (och håll: aldrig fram och tillbaka från en ruta till nästa medan armen är utsträckt)
  const steg = fram.slice(1).map((x, t) => x - fram[t]), vander = steg.slice(1).filter((d, i) => d * steg[i] < 0 && Math.abs(d) > 0.0002 && Math.abs(steg[i]) > 0.0002).length;
  assert.ok(vander <= 1, `axeln vänder ${vander} gånger`);
  assert.deepEqual(axelnFram(Array<number>(30).fill(0)), Array<number>(30).fill(0), 'ingen arm som saknar något: axeln står still');
});

test('när kortet faller plant, medan tummen vilar på det och när handen lyfter rycker högerns handled inte mer än dealerns (lyft-kolla.ts: 8 mm över)', () => {
  // (Jakob 2026-11-30: dockan "småskakar lite för t.ex. plats 1 och C5". Handleden tog tumtoppens 21 mm när kortet föll plant
  // med djupet längs synlinjen, fartbytet 24 mm mot dealerns 0,9; följde sedan tumtoppen ruta för ruta, 27,6 mot 3,8; och
  // drogs 31 mm längs synlinjen där handen lyfte från kortet, i plats 2 kort 2.)
  const andra = (v: number[][], x: number) => Math.hypot(...[0, 1, 2].map(k => v[x + 1][k] + v[x - 1][k] - 2 * v[x][k]));
  for (const namn of ['danilo-vanster-plats-1', 'danilo-plats-2-kort-2']) {
    const fil = path.join(LYFT, `${namn}.json`), lyft = JSON.parse(readFileSync(fil, 'utf8')) as Lyft, ut = pa(fil), t = ut.tider!;
    const dockans = ut.frames.map(f => f.R.w), dealerns = lyft.frames.map(f => f.R.w);
    for (let x = t.plan - 1; x <= t.vila + 1; x++) {
      const ref = Math.max(...[-2, -1, 0, 1, 2].map(j => x + j).filter(j => j > 0 && j < dealerns.length - 1).map(j => andra(dealerns, j)));
      const d = andra(dockans, x);
      assert.ok(d <= ref + 0.008, `${namn} ruta ${x} (kortet plant ${t.plan}, ligger ${t.ligger}, handen lyfter ${t.vila}): fartbytet ${(d * 1000).toFixed(1)} mm mot dealerns ${(ref * 1000).toFixed(1)}`); }
  }
});

test('grunddockans högra fingertoppar hoppar inte från att kortet ligger och hem (lyft-kolla.ts: ett steg 15 mm längre än båda grannarnas)', () => {
  // (2026-11-30: en fri hand som skulle vridas mot underarmen fick stå som den var i rutor där vridningen gick i filten eller
  // kortet och vreds i rutan bredvid: fingertopparna hoppade 27–55 mm på en ruta i plats 2 kort 4–6, och efter en ändring
  // 31–38 mm i plats 2 kort 4–5, där tummen fick vridas under sitt lyft första gången)
  const fel: string[] = [];
  for (const fil of readdirSync(DATA).filter(f => /^lyft-grund-(p\d|bytet-p\d)[^/]*\.json$/.test(f))) {
    const m = JSON.parse(readFileSync(path.join(DATA, fil), 'utf8')) as {rests: number; frames: Frame[]}, F = m.frames;
    for (const k of [4, 8, 12, 16, 20]) for (let x = Math.max(2, m.rests); x < F.length - 1; x++) {
      const steg = (t: number) => Math.hypot(...[0, 1, 2].map(i => F[t].R.p[k][i] - F[t - 1].R.p[k][i]));
      if (steg(x) > Math.max(steg(x - 1), steg(x + 1)) + 0.015) fel.push(`${fil} fingertopp ${k} ruta ${x}: ${(steg(x) * 1000).toFixed(0)} mm`); }
  }
  assert.deepEqual(fel, []);
});

test('grunddockans högra tumme glider inte längs kortet medan den vilar på det, och går inte ned mot filten på vägen hem', () => {
  // (2026-11-30: när handleden bara hölls ifrån tumtoppen och aldrig in mot den gled toppen 14–20 mm längs kortet i Frasses
  // plats 3–5 innan handen gick; när handens vridning tonades bort på hela vägen hem, eller handen vreds mot underarmen så
  // långt filten tillät, gick tummen ned till 1–3 mm över kortet mitt i svepet hem)
  const fel: string[] = [];
  for (const fil of readdirSync(DATA).filter(f => /^lyft-grund-(p\d|bytet-p\d)[^/]*\.json$/.test(f))) {
    const m = JSON.parse(readFileSync(path.join(DATA, fil), 'utf8')) as {rests: number; frames: Frame[]; made: {times?: {ligger: number; vila: number}; egen?: {R: [number, number]}; hand: {R: string}}}, F = m.frames;
    const ligger = m.made.times?.ligger ?? m.rests, vila = m.made.times?.vila ?? m.made.egen!.R[1], p0 = F[ligger].R.p[4];
    for (let x = ligger + 1; x <= vila; x++) { const p = F[x].R.p[4], glid = Math.hypot(p[0] - p0[0], p[2] - p0[2]);
      if (p[1] - p0[1] < 0.003 && glid > 0.01) fel.push(`${fil} ruta ${x}: tumtoppen glider ${(glid * 1000).toFixed(1)} mm på kortet`); }
    for (let x = vila + 4; x < F.length - 1 && m.made.hand.R[x] !== 'v'; x++) { const y = F[x].R.p[4][1] - p0[1];
      if (y < 0.008) fel.push(`${fil} ruta ${x}: tumtoppen ${(y * 1000).toFixed(1)} mm över kortet på vägen hem`); }
  }
  assert.deepEqual(fel, []);
});

test('de korta slingorna genom vilan: var och en börjar och slutar exakt i vilan, är 0,8–1,9 s, och händerna rör sig så att det syns genom livebordets kamera', () => {
  for (const docka of Object.keys(LIVE_DOLLS)) { const vila = (JSON.parse(readFileSync(path.join(DATA, `ankare-vila-${docka}.json`), 'utf8')) as {frame: Frame}).frame, gester: string[] = [];
    for (const v of SMA) { const namn = `lyft-${docka}-vila-${v.kalla}-${v.nr}`, m = JSON.parse(readFileSync(path.join(DATA, `${namn}.json`), 'utf8')) as {ankare: {borjan: string; slut: string}; frames: Frame[]; made: {slinga: {vartEget: string}}}, f = m.frames;
      assert.deepEqual(m.ankare, {borjan: 'A1', slut: 'A1'}, namn); assert.equal(f.length, v.rutor[1] - v.rutor[0] + 1, `${namn}: lyftets rutor`);
      assert.ok(f.length >= 24 && f.length <= 57, `${namn}: ${f.length} rutor är 0,8–1,9 s`);
      // (första och sista rutan är vilan i varje punkt: händerna, armarna och huvudet)
      for (const t of [0, f.length - 1]) { assert.ok(Math.hypot(...f[t].h.map((x, i) => x - vila.h[i])) < 1e-9, `${namn}: huvudet i ruta ${t} är vilans`);
        for (const s of ['R', 'L'] as const) for (const [led, p] of [['axeln', f[t][s].s], ['armbågen', f[t][s].e], ['handleden', f[t][s].w], ...f[t][s].p.map((q, k) => [`handens punkt ${k}`, q] as [string, number[]])] as [string, number[]][]) {
          const q = led === 'axeln' ? vila[s].s : led === 'armbågen' ? vila[s].e : led === 'handleden' ? vila[s].w : vila[s].p[Number(led.split(' ')[2])];
          assert.ok(Math.hypot(...p.map((x, i) => x - q[i])) < 1e-9, `${namn}, ${s}: ${led} i ruta ${t} är vilans`); } }
      // (händerna rör sig: någon punkt på en hand kommer minst 8 mm från vilan, i bilden minst 7 bildpunkter, och ingen punkt går under vilans höjd eller mer än 3 cm bort)
      let mest = 0, mestPx = 0;
      f.forEach((x, t) => { for (const s of ['R', 'L'] as const) [x[s].w, ...x[s].p].forEach((p, k) => { const q = k ? vila[s].p[k - 1] : vila[s].w, d = Math.hypot(...p.map((v2, i) => v2 - q[i])); mest = Math.max(mest, d);
        const a = liveSee(p as [number, number, number]), b = liveSee(q as [number, number, number]); if (a && b) mestPx = Math.max(mestPx, Math.hypot(a.x - b.x, a.y - b.y));
        assert.ok(d < 0.03 && p[1] > q[1] - 0.0005, `${namn}, ${s} ruta ${t}: punkt ${k} ${(d * 1000).toFixed(1)} mm från vilan, ${((p[1] - q[1]) * 1000).toFixed(1)} mm i höjd`); }); });
      assert.ok(mest >= 0.008 && mestPx >= 7, `${namn}: händerna rör sig ${(mest * 1000).toFixed(1)} mm, ${mestPx.toFixed(1)} bildpunkter`);
      gester.push(m.made.slinga.vartEget); }
    assert.equal(new Set(gester).size, SMA.length, `${docka}: varje slinga har sin egen gest`);
  }
});

test('de större slingorna genom vilan (Jakob 2026-11-30: händerna ska "röra en del saker för att komma tillbaka"): var och en börjar och slutar exakt i vilan med farten noll, är 1,0–3,0 s, syns genom livebordets kamera, och går aldrig i filten, över hans två första kortplatser längs filten eller i skon', () => {
  assert.ok(STORA.length >= 2 && STORA.length <= SMA.length, `${STORA.length} större slingor: fler än en, och högst lika många som de små, så att de sprids bland dem`);
  assert.ok(STORA.filter(v => v.egen.some(g => g.slag === 'flytt' || g.slag === 'till') || v.handled).length >= 2, 'minst två rör armen, inte bara fingrarna');
  assert.ok(STORA.some(v => new Set(v.egen.map(g => g.hand)).size === 2), 'minst en använder båda händerna');
  const kortRuta = (id: string) => { const c = LIVE.cards[id].at; return (p: number[], r: number) => Math.hypot(Math.max(0, Math.abs(p[0] - c[0]) - 0.0315 - r), Math.max(0, Math.abs(p[2] - c[2]) - 0.044 - r)); };
  const iPolygon = (p: number[], poly: number[][]) => { let inne = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[2] > p[2]) !== (b[2] > p[2]) && p[0] < (b[0] - a[0]) * (p[2] - a[2]) / (b[2] - a[2]) + a[0]) inne = !inne; } return inne; };
  const skon = liveObstacles().find(h => h.name === 'skon')!.outline;
  for (const docka of Object.keys(LIVE_DOLLS)) { const vila = (JSON.parse(readFileSync(path.join(DATA, `ankare-vila-${docka}.json`), 'utf8')) as {frame: Frame}).frame, gester: string[] = [];
    for (const v of STORA) { const namn = `lyft-${docka}-vila-${v.kalla}-${v.nr}`, m = JSON.parse(readFileSync(path.join(DATA, `${namn}.json`), 'utf8')) as {ankare: {borjan: string; slut: string}; frames: Frame[]; made: {slinga: {vartEget: string; storlek: string}}}, f = m.frames, n = f.length;
      assert.deepEqual(m.ankare, {borjan: 'A1', slut: 'A1'}, namn); assert.equal(m.made.slinga.storlek, 'stor', namn); assert.equal(n, v.rutor[1] - v.rutor[0] + 1, `${namn}: lyftets rutor`);
      assert.ok(n >= 30 && n <= 90, `${namn}: ${n} rutor är 1,0–3,0 s`);
      // (första och sista rutan är vilan i varje punkt, och rutan intill högst 1 mm därifrån: farten är noll i ändarna, så nästa klipp
      // kan börja direkt. Armbågen får 3 mm: dess väg väljs för hela rörelsen (armbagensVag) och lägger sig 2 mm från vilans redan i
      // rutan intill, i varje slinga, också de små)
      for (const [t, intill] of [[0, 1], [n - 1, n - 2]]) { assert.ok(Math.hypot(...f[t].h.map((x, i) => x - vila.h[i])) < 1e-9, `${namn}: huvudet i ruta ${t} är vilans`);
        for (const s of ['R', 'L'] as const) { const led = (l: Frame['R']) => [l.s, l.e, l.w, ...l.p];
          led(f[t][s]).forEach((p, k) => assert.ok(Math.hypot(...p.map((x, i) => x - led(vila[s])[k][i])) < 1e-9, `${namn}, ${s}: punkt ${k} i ruta ${t} är vilans`));
          led(f[intill][s]).forEach((p, k) => { const d = Math.hypot(...p.map((x, i) => x - led(vila[s])[k][i])); assert.ok(d < (k === 1 ? 0.003 : 0.001), `${namn}, ${s}: ${k === 1 ? 'armbågen' : `punkt ${k}`} i ruta ${intill} är ${(d * 1000).toFixed(1)} mm från vilan`); }); } }
      let mest = 0, mestPx = 0;
      f.forEach((x, t) => { for (const s of ['R', 'L'] as const) x[s].p.forEach((p, k) => { const q = vila[s].p[k]; mest = Math.max(mest, Math.hypot(...p.map((c, i) => c - q[i])));
        const a = liveSee(p as [number, number, number]), b = liveSee(q as [number, number, number]); if (a && b) mestPx = Math.max(mestPx, Math.hypot(a.x - b.x, a.y - b.y));
        const lag = p[1] - BALL(k);
        // (aldrig i filten; över hans två första kortplatser bara högre än 25 mm, där handen inte kan svepa bort ett kort; aldrig i skons fot)
        assert.ok(lag > 0.001, `${namn}, ${s} ruta ${t}: punkt ${k} ${(lag * 1000).toFixed(1)} mm över filten`);
        if (lag < 0.025) for (const id of ['D.C1', 'D.C2']) assert.ok(kortRuta(id)(p, BALL(k)) > 0.005, `${namn}, ${s} ruta ${t}: punkt ${k} lågt över ${id}`);
        assert.ok(!iPolygon(p, skon), `${namn}, ${s} ruta ${t}: punkt ${k} i skon`); }); });
      // (det syns: någon punkt på en hand kommer minst 15 mm från vilan och 14 bildpunkter i livebordets bild, dubbelt mot de smås krav)
      assert.ok(mest >= 0.015 && mestPx >= 14, `${namn}: händerna rör sig ${(mest * 1000).toFixed(1)} mm, ${mestPx.toFixed(1)} bildpunkter`);
      gester.push(m.made.slinga.vartEget); }
    assert.equal(new Set(gester).size, STORA.length, `${docka}: varje större slinga har sin egen gest`);
  }
});

test('slingornas ordning är skriven, inte slumpad: de större jämnt spridda bland de små, varje slinga en gång per varv så att ingen följer på sig själv och editorns klick når alla, och samlingen säger samma ordning', () => {
  const sma = SMA.map(v => `${v.kalla}-${v.nr}`), stora = STORA.map(v => `${v.kalla}-${v.nr}`), namn = VILSLINGOR.map(v => `${v.kalla}-${v.nr}`), n = VILORDNING.length;
  assert.deepEqual([...new Set(VILORDNING)].sort(), [...namn].sort(), 'varje slinga är med i ordningen, och inget annat');
  assert.deepEqual(VILORDNING.filter(x => sma.includes(x)), VILORDNING_SMA, 'de små går sitt eget varv'); assert.deepEqual(VILORDNING.filter(x => stora.includes(x)), VILORDNING_STORA, 'de större sitt');
  // (regeln: de större jämnt spridda bland de små, aldrig två i rad, varvet runt; varvet börjar med en liten, förvalet)
  const platser = VILORDNING.flatMap((x, i) => stora.includes(x) ? [i] : []), luckor = platser.map((p, j) => (platser[(j + 1) % platser.length] - p - 1 + n) % n);
  assert.ok(luckor.every(l => l >= 1), `två större i rad (små mellan dem: ${luckor})`); assert.ok(Math.max(...luckor) - Math.min(...luckor) <= 1, `de större jämnt spridda (små mellan dem: ${luckor})`);
  assert.ok(sma.includes(VILORDNING[0]), 'varvet börjar med en liten');
  // (en gång per varv: editorns lista minns bara vilken slinga som spelas och tar den som följer efter dess första plats, så en
  // slinga som kom två gånger skulle låta klicken gå runt bland dem före den andra gången och aldrig nå resten; ingen följer
  // då heller på sig själv, inte ens över varvets skarv)
  assert.equal(n, namn.length); for (const x of namn) assert.equal(VILORDNING.filter(y => y === x).length, 1, `${x} en gång per varv`);
  // (källorna turas om inom de små och inom de större, och samma ensamma hand gör aldrig två större i följd)
  for (const varv of [VILORDNING_SMA, VILORDNING_STORA]) varv.forEach((x, i) => assert.notEqual(x.split('-')[0], varv[(i + 1) % varv.length].split('-')[0], `källorna turas om (${x})`));
  const hander = VILORDNING_STORA.map(x => [...new Set(STORA.find(v => `${v.kalla}-${v.nr}` === x)!.egen.map(g => g.hand))].sort().join(''));
  hander.forEach((h, i) => assert.ok(h.length === 2 || h !== hander[(i + 1) % hander.length], `${VILORDNING_STORA[i]} och nästa görs av samma ensamma hand (${h})`));
  for (const docka of Object.keys(LIVE_DOLLS)) { const s = JSON.parse(readFileSync(path.join(DATA, `samling-${docka}.json`), 'utf8')) as {vila: {slingor: {rorelse: string; storlek: string; vartEget: string}[]; ordning: string[]; forval: string}};
    assert.deepEqual(s.vila.ordning, VILORDNING.map(x => `vila-${x}`), `${docka}: samlingens ordning`); assert.deepEqual(s.vila.slingor.map(x => x.rorelse), namn.map(x => `lyft-${docka}-vila-${x}`), `${docka}: samlingens slingor`);
    assert.deepEqual(s.vila.slingor.map(x => x.storlek), VILSLINGOR.map(v => v.stor ? 'stor' : 'liten'), `${docka}: samlingen säger vilka som är större`); assert.ok(s.vila.slingor.every(x => x.vartEget.length > 10), `${docka}: varje slinga säger i ord vad händerna gör`);
    assert.equal(s.vila.forval, `lyft-${docka}-vila-${VILORDNING[0]}`); }
});
