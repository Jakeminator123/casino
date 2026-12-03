// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): HANDEN VÄNDER
// KORTET i bytet till platsen (Jakob 2026-12-02, anteckning 345: "Dockn vänder inte över kortet så som följer fysiska
// lagar"; domen/DOMAR.md: kortet vänds av handen och får inte stå på kant bredvid handen och falla över av sig självt).
// Givens egen vändning (handstallningar.ts hogernsGrepp, ställningarna R.vander och R.faller) ställer kortet på kant mot
// filten bredvid näven och låter det falla plant kring den yttre långsidan med bara tummen på framsidan; pek- och
// långfingret är 2–4 cm från ryggen (grunddockans giv till plats 4, de tre rutorna före landningen). Här skrivs rutorna från
// vändningens början till landningen om, sedan bytet till platsen är färdigt (lyft-till-docka.ts franBytet). Handleden,
// armbågen, axeln, kroppen och allt annat står kvar, och ändrutorna (rutan före vändningen och landningen) rörs inte, så
// handbytet (A2M), landningen och svansarna är tal för tal som förut.
//   kortet   vänds ett halvt varv kring långsidan, framsidan förbi tumsidan som källornas, i handens egna axlar (det följer
//            handen när den vrids mot platsen), jämnt över rutorna och högst VAND.mest grader på en ruta.
//   handen   rullar med kortet kring underarmen (supination) till mitten av vändningen, VAND.rull grader, och går sedan
//            till landningens ställning.
//   greppet  tumdynan ligger på framsidan och kortet i sitt plan där tummen har det, så nära tummens jämna väg över kortet
//            som det går. Pek- och långfingret vrids i knogen så att ett av deras ben ligger an mot ryggen (hand-rule.ts mått:
//            benets ritade tjocklek), och kortet glider i sitt plan så att det benet är innanför kanterna. Når inget finger
//            ryggen glider kortet ned tills kanten ligger an mot filten, som tummen trycker det mot. Inget ben får gå i
//            kortet och kortet inte under filten eller i korten som redan ligger på platsen (glider det inte fritt lyfts
//            handen); lägena jämnas över rutorna.
//   bara där det håller bättre: den nya vändningen läggs in bara där den inte har fler rutor med ett finger i kortet, med
//            kortet fritt i luften utan finger, med ett finger i filten, med hopp eller ryck i fingertopparna eller kortet
//            (som lyft-kolla.ts mäter dem) eller med kortet som glider i handen, och inte färre med ett finger på ryggen
//            (betyg). Annars står givens egen vändning kvar och filen är som förut; där den läggs in säger rörelsens
//            made.vandning det, och byggets rad för given säger det för varje giv.
//   kvar att göra: fingrarnas och handens väg från vändningens mitt till landningen hoppar och rycker i de flesta givarna
//            (2026-12-02: 8 av grunddockans 63 givar efter handbytet klarar betyget), och Frasses givar når inte ryggen.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {arm, turned} from '../../kropp/body.ts';
import type {Doll} from '../../kropp/doll.ts';
import {FINGERS, axesOf, between, local, placed, type Axes} from '../../kropp/hand-pose.ts';
import {DRAWN, handFaults} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, mjuk, smooth} from '../../kropp/lyft.ts';
import {kortOver, type Under} from './kortet.ts';
import type {Frame} from './smasaker.ts';

const HK = CARD.height, WK = CARD.width, T = CARD.thickness;
/**
 * rull: hur många grader handen rullar med kortet kring underarmen mitt i vändningen. mest: högst så många grader vänds
 * kortet på en ruta (lyft-kolla.ts spärrar över 40). filten: så högt är kortets lägsta punkt minst över filten, och över
 * korten som redan ligger på platsen, tills det landar (meter). kanten: så långt innanför kortets kanter ligger tumdynans mitt minst (meter). steg: rutnätet som kortets
 * läge under tummen prövas i (meter). fingrar: högst så många grader vrids pek- och långfingret i knogen.
 */
export const VAND = {rull: 30, mest: 36, filten: 0.0008, kanten: 0.003, steg: 0.0025, fingrar: 50};
const r4 = (v: Vec3): Vec3 => v.map(x => Math.round(x * 10000) / 10000) as Vec3;
const rad = (d: number) => d * Math.PI / 180;
type Kort = {c: Vec3; l: Vec3; n: Vec3};
const ram = (K: {l: Vec3; n: Vec3}): Axes => { const l = unit(K.l), n = unit(K.n); return {forward: l, palm: n, across: cross(n, l)}; };
/** Var punkten p är mot kortet: längs långsidan, tvärs och ut ur framsidan (meter). */
const pa = (p: Vec3, K: Kort) => { const n = unit(K.n), l = unit(K.l), a = cross(n, l), q = sub(p, K.c); return {u: dot(q, l), v: dot(q, a), w: dot(q, n)}; };
/**
 * Kortets lägsta punkt över det som ligger under det (meter): filten, och där kortet är över radens tidigare kort deras
 * ovansida (kortet.ts kortOver, samma mått som given håller kortet över dem med). Med bara filten som golv gick det vända
 * kortet i korten som redan låg på platsen (kort 2–7 på en rad; dockan/tester/kort-pa-kort.test.ts).
 */
const lagstOver = (K: Kort, under: Under) => kortOver({c: K.c, l: unit(K.l), n: unit(K.n)}, under);
/** Fingrarna (FINGERS index) som går i kortet (hand-rule.ts). */
const iKortet = (p: Vec3[], K: Kort) => new Set(handFaults(p, 1, null, K).filter(f => f.kind === 'kortet').flatMap(f => f.fingers));
/** Pek- och långfingret vridna i knogen kring axeln `ax` med vinkeln v. */
const vridna = (p: Vec3[], ax: Vec3, v: number) => { if (!v) return p; const q = [...p]; for (const f of [1, 2]) { const c = FINGERS[f], o = p[c[0]]; for (const k of c.slice(1)) q[k] = add(o, turned(sub(p[k], o), ax, v)); } return q; };
/** Hur långt pek- och långfingrets dynor (topp och ytterled) har kvar till ryggen, där de är innanför kortets kanter och 4 mm utanför (meter; minus är in i dynan), eller Infinity. */
const ryggen = (p: Vec3[], K: Kort) => { let m = Infinity; for (const j of [7, 8, 11, 12]) { const x = pa(p[j], K); if (x.w > 0 || Math.abs(x.u) > HK / 2 + 0.004 || Math.abs(x.v) > WK / 2 + 0.004) continue; m = Math.min(m, -x.w - BALL(j) - T / 2); } return m; };
/** Pek- och långfingrets ben (från, till, vilket ben i fingret). */
const LEDERNA = [[5, 6, 0], [6, 7, 1], [7, 8, 2], [9, 10, 0], [10, 11, 1], [11, 12, 2]] as const;
const leder = (p: Vec3[]) => handFaults(p, 1, null, null).some(f => f.kind === 'led' || f.kind === 'filten');

export type Vandning = {fran: number; till: number; mitt: number; lyftMm: number; rutor: {ruta: number; lutning: number; ryggenMm: number | null; tummenMm: number; lagstMm: number; fingrarGrader: number}[]};
/** Hur vändningens rutor håller: rutor med ett finger i kortet, rutor (kortet över 20° från plant) med ett finger an mot
 * ryggen, och sådana där kortet är i luften (lägsta hörnet över 3 mm) utan finger på ryggen. */
export function betyg(frames: Frame[], vand: number, plant: number, under: Under = []) {
  let fel = 0, stod = 0, fritt = 0, filten = 0, ryck = 0, glider = 0;
  for (let i = vand; i < plant; i++) { const f = frames[i], K = f.card; if (iKortet(f.R.p, K).size) fel++;
    if (handFaults(f.R.p, 1, null, null).some(x => x.kind === 'filten')) filten++;
    if (unit(K.n)[1] > Math.cos(rad(20))) continue; const r = ryggen(f.R.p, K); if (r < 0.002 && r > -0.0045) stod++; else if (lagstOver(K, under) > 0.003) fritt++; }
  // (som lyft-kolla.ts mäter hopp och ryck i fingertopparna och kortet, och kortet som glider i handen, kring vändningen)
  const a = Math.max(1, vand - 2), b = Math.min(frames.length - 2, plant + 2), steg = (p: (f: Frame) => Vec3) => frames.map((f, i) => i ? sub(p(f), p(frames[i - 1])) : [0, 0, 0] as Vec3);
  const ryckVar: number[] = [];
  for (const p of [...[4, 8, 12, 16, 20].map(k => (f: Frame) => f.R.p[k]), (f: Frame) => f.card.c]) { const v = steg(p), s = v.map(length), dv = v.map((x, i) => i ? length(sub(x, v[i - 1])) : 0); let n = 0;
    for (let i = a; i <= b; i++) if (s[i] - Math.max(s[i - 1], s[i + 1]) > 0.015 || dv[i] - Math.max(dv[i - 1], dv[i + 1]) > 0.025) n++;
    ryckVar.push(n); ryck += n; }
  const flata = (f: Frame) => length(sub(f.card.c, mul(add(add(add(add(f.R.p[0], f.R.p[5]), f.R.p[9]), f.R.p[13]), f.R.p[17]), 0.2)));
  for (let i = Math.max(1, vand - 1); i <= plant; i++) if (Math.abs(flata(frames[i]) - flata(frames[i - 1])) > 0.02) glider++;
  return {fel, stod, fritt, filten, ryck, glider, ryckVar};
}

/**
 * Vändningen i rutorna `vand` till `plant` − 1 av en färdig rörelse (bytet till platsen, rutorna räknade från A2M), med
 * landningen i `plant`: skriver om högerns punkter, handleden där den lyfts, armbågen och kortet i de rutorna, där det
 * håller bättre än det som var (betyg: inte fler rutor med ett finger i kortet eller kortet fritt i luften, inte färre med ett
 * finger på ryggen); annars står rutorna kvar, och svaret säger det. `under` är det som redan ligger på platsen (kortet.ts
 * underFor): kortet hålls över det som över filten.
 */
export function handenVanderKortet(frames: Frame[], vand: number, plant: number, docka: Doll, under: Under = []): Vandning & {lagd: boolean; fore: ReturnType<typeof betyg>; efter: ReturnType<typeof betyg>} {
  const prov = [...frames], v = vandIHanden(prov, vand, plant, docka, under), fore = betyg(frames, vand, plant, under), efter = betyg(prov, vand, plant, under);
  const lagd = efter.fel <= fore.fel && efter.fritt <= fore.fritt && efter.stod >= fore.stod && efter.filten <= fore.filten && efter.ryckVar.every((x, i) => x <= fore.ryckVar[i]) && efter.glider <= fore.glider;
  if (lagd) for (let i = vand; i < plant; i++) frames[i] = prov[i];
  return {...v, lagd, fore, efter};
}
function vandIHanden(frames: Frame[], vand: number, plant: number, docka: Doll, under: Under): Vandning {
  const fore = vand - 1, N = plant - fore, P = frames[plant], K0 = frames[fore].card, KL = P.card, lagst = (K: Kort) => lagstOver(K, under);
  // KORTETS VINKEL: ett halvt varv kring långsidan från ryggen upp till framsidan upp, framsidan förbi tumsidan
  // (i handens egna axlar, som den gamla gången har dem i varje ruta: kortet följer handen när den vrids mot platsen)
  const H = (i: number) => axesOf(frames[i].R.p, 1), M = (v: Vec3, A: Axes, B: Axes) => add(add(mul(B.forward, dot(v, A.forward)), mul(B.palm, dot(v, A.palm))), mul(B.across, dot(v, A.across)));
  const W: Axes = {forward: [1, 0, 0], palm: [0, 1, 0], across: [0, 0, 1]}, iHand = (A: Axes, h: Axes): Axes => ({forward: M(A.forward, h, W), palm: M(A.palm, h, W), across: M(A.across, h, W)});
  const A0 = iHand(ram(K0), H(fore)), tum0: Vec3 = [0, 0, -1];
  const hall = dot(turned(A0.palm, A0.forward, Math.PI / 2), tum0) >= 0 ? 1 : -1;
  const AL0 = iHand(ram(KL), H(plant)), lL = dot(AL0.forward, A0.forward) >= 0 ? AL0.forward : mul(AL0.forward, -1), AL: Axes = {forward: lL, palm: AL0.palm, across: cross(AL0.palm, lL)};
  const halvt: Axes = (() => { const n = turned(A0.palm, A0.forward, hall * Math.PI); return {forward: A0.forward, palm: n, across: cross(n, A0.forward)}; })();
  const vinkelIHanden = (s: number): Axes => { const n = turned(A0.palm, A0.forward, hall * Math.PI * s), R = {forward: A0.forward, palm: n, across: cross(n, A0.forward)}, Q = between(halvt, AL, s);
    return {forward: unit(M(R.forward, halvt, Q)), palm: unit(M(R.palm, halvt, Q)), across: unit(M(R.across, halvt, Q))}; };
  const vinkel = (s: number, i: number): Axes => { const R = vinkelIHanden(s), h = H(i); return {forward: unit(M(R.forward, W, h)), palm: unit(M(R.palm, W, h)), across: unit(M(R.across, W, h))}; };
  // (andelen i varje ruta: mjuk i ändarna, högst VAND.mest grader på en ruta)
  const jamn = Math.min(1, VAND.mest / (180 * 1.5 / N)), andel = (i: number) => { const x = (i - fore) / N; return jamn * smooth(x) + (1 - jamn) * x; };
  // HANDEN: rullar med kortet kring underarmen till mitten, och går sedan till landningens ställning
  const mitt = fore + Math.round(N / 2);
  const hand: Vec3[][] = [];
  for (let i = vand; i <= mitt; i++) { const f = frames[i], ax = unit(sub(f.R.w, f.R.e)), v = rad(VAND.rull) * smooth((i - fore) / (mitt - fore)); hand[i] = f.R.p.map(q => add(f.R.w, turned(sub(q, f.R.w), ax, v))); }
  const Am = axesOf(hand[mitt], 1), Sm = local(hand[mitt], Am), Ap = axesOf(P.R.p, 1), Sp = local(P.R.p, Ap);
  for (let i = mitt + 1; i < plant; i++) { const s = mjuk((i - mitt) / (plant - mitt)); hand[i] = placed(formMellan(Sm, Sp, s), between(Am, Ap, s), frames[i].R.w); }
  // TUMMEN PÅ FRAMSIDAN: var på kortet tumdynan ligger, och hur långt ut ur framsidan dess mitt är, från vändningens början till landningen
  const q0 = pa(frames[fore].R.p[4], K0), qL0 = pa(P.R.p[4], KL), qL = dot(AL0.forward, A0.forward) >= 0 ? qL0 : {...qL0, u: -qL0.u, v: -qL0.v};
  // KORTET VID TUMMEN: tumdynans plats på kortet (och hur långt ut ur framsidan dess mitt är) går jämnt från vändningens
  // början till landningen; kortets plan går genom dynan.
  const tumme = (i: number) => { const s = andel(i); return {u: q0.u + (qL.u - q0.u) * s, v: q0.v + (qL.v - q0.v) * s, w: q0.w + (qL.w - q0.w) * s}; };
  const kortVid = (i: number, p: Vec3[], u: number, v: number): Kort => { const A = vinkel(andel(i), i), n = A.palm, l = A.forward, a = cross(n, l), w = tumme(i).w;
    return {c: sub(sub(sub(p[4], mul(n, w)), mul(l, u)), mul(a, v)), l, n}; };
  /** Pek- eller långfingrets dyna närmast kortets plan från ryggens sida: punkten och hur långt den har kvar (meter; minus in i dynan). */
  // (som hand-rule.ts mäter fingret: benen som rör med sin ritade tjocklek, DRAWN; minus är in i fingret, över 2 mm är i kortet)
  const dynan = (p: Vec3[], K: Kort, kanter = false) => { let m = {d: Infinity, j: -1, q: p[0]};
    for (const [a, b, k] of LEDERNA) for (let t = 0; t <= 1; t += 0.25) { const q = add(p[a], mul(sub(p[b], p[a]), t)), x = pa(q, K); if (x.w > 0) continue;
      if (kanter && (Math.abs(x.u) > HK / 2 + 0.004 || Math.abs(x.v) > WK / 2 + 0.004)) continue; const d = -x.w - DRAWN.finger[k] - T / 2; if (d < m.d) m = {d, j: b, q}; }
    return m; };
  // FINGRARNA MOT RYGGEN: pek- och långfingret vrids i knogen tills en dyna ligger an mot kortets plan, jämnat över rutorna
  const raa: number[] = [];
  for (let i = vand; i < plant; i++) {
    const p = hand[i], K = kortVid(i, p, 0, 0), ax = axesOf(p, 1).across; let b = {g: 0, kost: Infinity};
    for (let g = -VAND.fingrar; g <= VAND.fingrar; g += 2) { const q = vridna(p, ax, rad(g)); if (g && leder(q)) continue; const {d} = dynan(q, K);
      // (inget av pek- och långfingrets ben får gå över kortets plan till framsidan: då går det genom kortet)
      let over = 0; for (const [a0, b0, k] of LEDERNA) for (const j of [a0, b0]) over = Math.max(over, pa(q[j], K).w + DRAWN.finger[k] - 0.002 + T / 2);
      const kost = (Number.isFinite(d) ? Math.max(0, d - 0.0008) + Math.max(0, -0.0015 - d) : 0.05) * 1000 + over * 3000 + Math.abs(g) * 0.01; if (kost < b.kost) b = {g, kost}; }
    raa[i] = b.g;
  }
  const jamna = (v: number[]) => v.map((x, i) => i <= vand || i >= plant - 1 ? x : (v[i - 1] + 2 * x + v[i + 1]) / 4);
  // (tonat till noll mot ändrutorna, där fingrarna är givens egna: annars hoppar topparna in i och ur vändningen)
  const grader = jamna(jamna(raa)).map((g, i) => g * smooth((i - fore) / 2.5) * smooth((plant - i) / 2.5));
  // KORTET I SITT PLAN: från tummens väg så lite som behövs för att dynan på ryggen ska vara innanför kanterna (eller vid
  // kanten), och upp i planet så långt filten kräver; tummen är alltid innanför kanterna. Det som ändå fattas lyfts handen.
  const kant = {u: HK / 2 - VAND.kanten, v: WK / 2 - VAND.kanten}, klam = (x: number, m: number) => Math.max(-m, Math.min(m, x));
  const flytt: {u: number; v: number}[] = [], lyftRaa: number[] = [];
  for (let i = vand; i < plant; i++) {
    const p = vridna(hand[i], axesOf(hand[i], 1).across, rad(grader[i])), t = tumme(i);
    let u = t.u, v = t.v; const K0 = kortVid(i, p, u, v), dn = dynan(p, K0);
    const haller = dn.j >= 0 && Math.abs(dn.d) < 0.004;
    if (haller) { const x = pa(dn.q, K0), ou = Math.abs(x.u) - HK / 2 - 0.002, ov = Math.abs(x.v) - WK / 2 - 0.002;
      if (ou > 0) u = klam(u - Math.sign(x.u) * ou, kant.u); if (ov > 0) v = klam(v - Math.sign(x.v) * ov, kant.v); }
    // (når inget finger ryggen glider kortet ned i sitt plan tills kanten ligger an mot filten: tummen trycker det mot den)
    else { const A = vinkel(andel(i), i), n = A.palm, l = A.forward, a = cross(n, l), upp = unit(sub([0, 1, 0], mul(n, n[1]))), sy = upp[1], over = lagst(kortVid(i, p, u, v)) - VAND.filten;
      if (sy > 0.05 && over > 0) { const d = -over / sy; u = klam(u - d * dot(upp, l), kant.u); v = klam(v - d * dot(upp, a), kant.v); } }
    flytt[i] = {u: u - t.u, v: v - t.v};
  }
  const fj = {u: jamna(flytt.map(x => x?.u ?? 0)), v: jamna(flytt.map(x => x?.v ?? 0))};
  for (let i = vand; i < plant; i++) {
    const p = vridna(hand[i], axesOf(hand[i], 1).across, rad(grader[i])), t = tumme(i);
    let u = klam(t.u + fj.u[i], kant.u), v = klam(t.v + fj.v[i], kant.v), K = kortVid(i, p, u, v), brist = VAND.filten - lagst(K);
    if (brist > 0) { const A = vinkel(andel(i), i), n = A.palm, l = A.forward, a = cross(n, l), upp = unit(sub([0, 1, 0], mul(n, n[1]))), sy = upp[1];
      if (sy > 0.05) { const d = brist / sy; u = klam(u - d * dot(upp, l), kant.u); v = klam(v - d * dot(upp, a), kant.v); K = kortVid(i, p, u, v); brist = VAND.filten - lagst(K); } }
    flytt[i] = {u, v}; lyftRaa[i] = Math.max(0, brist);
  }
  // INGET FINGER I KORTET: kortet glider i sitt plan till närmaste läge där inget ben går i det och det är över filten (pek-
  // och långfingret får öppnas upp till 20° mer), tummen innanför kanterna; lägena jämnade över rutorna
  const fri: {u: number; v: number; g: number}[] = [];
  for (let i = vand; i < plant; i++) {
    const ax = axesOf(hand[i], 1).across, kand: {u: number; v: number; k: number}[] = [];
    for (let du = -0.04; du <= 0.04 + 1e-9; du += VAND.steg) for (let dv = -0.04; dv <= 0.04 + 1e-9; dv += VAND.steg) { const u = flytt[i].u + du, v = flytt[i].v + dv; if (Math.abs(u) > kant.u || Math.abs(v) > kant.v) continue; kand.push({u, v, k: Math.hypot(du, dv)}); }
    kand.sort((x, y) => x.k - y.k);
    let val: {u: number; v: number; g: number} | null = null;
    for (const c of kand) { const K = kortVid(i, hand[i], c.u, c.v); if (lagst(K) < VAND.filten - 1e-6 - lyftRaa[i]) continue;
      for (const dg of [0, -4, 4, -8, 8, -12, 12, -16, 16, -20, 20, -26, 26, -32, 32]) { const p = vridna(hand[i], ax, rad(grader[i] + dg)); if (dg && leder(p)) continue; if (!iKortet(p, K).size) { val = {u: c.u, v: c.v, g: grader[i] + dg}; break; } }
      if (val) break; }
    fri[i] = val ?? {...flytt[i], g: grader[i]};
  }
  const sj = {u: jamna(fri.map(x => x?.u ?? 0)), v: jamna(fri.map(x => x?.v ?? 0)), g: jamna(fri.map(x => x?.g ?? 0))};
  // (lyftet jämnat: det största inom en ruta, sedan medel)
  const lyft = jamna(lyftRaa.map((x, i) => i < vand ? 0 : Math.max(x, lyftRaa[i - 1] ?? 0, lyftRaa[i + 1] ?? 0)));
  const ut: Vandning['rutor'] = [];
  for (let i = vand; i < plant; i++) {
    const f = frames[i], d: Vec3 = [0, Math.max(lyft[i], lyftRaa[i]), 0], p0 = hand[i].map(q => add(q, d)), ax = axesOf(p0, 1).across;
    const vidUv = (u: number, v: number) => { const k = kortVid(i, hand[i], u, v); return {...k, c: add(k.c, d)}; };
    let K = vidUv(sj.u[i], sj.v[i]), g = sj.g[i], p = vridna(p0, ax, rad(g));
    if (iKortet(p, K).size || lagst(K) < VAND.filten - 1e-6 || leder(p)) { K = vidUv(fri[i].u, fri[i].v); g = fri[i].g; p = vridna(p0, ax, rad(g)); }
    // (ett pek- eller långfinger som ändå går i kortet vrids ur det i sin knoge, det andra står kvar)
    for (const fi of [1, 2]) { if (!iKortet(p, K).has(fi)) continue;
      for (let k = 2; k <= 40; k += 2) { const hitta = [-1, 1].map(sg => { const c = FINGERS[fi], o = p[c[0]], q = [...p]; for (const j of c.slice(1)) q[j] = add(o, turned(sub(p[j], o), ax, rad(sg * k))); return q; }).find(q => !iKortet(q, K).has(fi) && !leder(q));
        if (hitta) { p = hitta; break; } } }
    const w = add(f.R.w, d), e = d[1] ? arm(f.R.s, w, sub(f.R.e, f.R.s), docka).elbow : f.R.e;
    frames[i] = {...f, R: {...f.R, w: r4(w), e: r4(e), p: p.map(r4)}, card: {...f.card, c: r4(K.c), l: r4(K.l), n: r4(K.n)}};
    const tt = pa(p[4], K), r = ryggen(p, K);
    ut.push({ruta: i, lutning: Math.round(Math.acos(Math.max(-1, Math.min(1, unit(K.n)[1]))) * 180 / Math.PI), ryggenMm: Number.isFinite(r) ? Math.round(r * 10000) / 10 : null, tummenMm: Math.round((tt.w - BALL(4) - T / 2) * 10000) / 10, lagstMm: Math.round(lagst(K) * 10000) / 10, fingrarGrader: Math.round(g)});
  }
  return {fran: vand, till: plant, mitt, lyftMm: Math.round(Math.max(0, ...lyft.filter(Number.isFinite), ...lyftRaa.filter(Number.isFinite)) * 10000) / 10, rutor: ut};
}
