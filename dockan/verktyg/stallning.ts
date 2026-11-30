// Visar en av handbytets handställningar (dockan/kropp/handstallningar.ts) i tal, för den som justerar den för hand:
// handens punkter i handens egna axlar, hur nära tumtoppen är varje fingertopp, och, där handen håller kortet, var varje
// led och topp är mot kortet och hur långt från dess yta. Skriver inget till disk.
//
//   node dockan/verktyg/stallning.ts                       alla ställningar, en rad var: fel mot lederna och mot kortet
//   node dockan/verktyg/stallning.ts R tar                 en ställning i detalj (hand R eller L, namn)
//        [--docka grund] [--kalla danilo|frasse] [--gir 10]   dockans hand, källans variant, och kortets vinkel i handen
//                                                          när det läggs (grader; given bestämmer den: −10 till 38 över platserna)
// Axlarna är [fram längs handen, dit handflatan ser, åt tumsidan], i millimeter från handleden. Mot kortet: u längs
// långsidan och v tvärs från kortets mitt, och avståndet från ytan (plus: på framsidans sida; minus: på ryggens; en topp
// som ligger an står vid 0). Kortet är 88 × 63 mm, så |u| under 44 och |v| under 31,5 är på kortet.
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {dollNamed} from '../kropp/doll.ts';
import {placed, type Axes} from '../kropp/hand-pose.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {BALL} from '../kropp/lyft.ts';
import {STALLNINGAR, formAv, hogernsGrepp, kortINypet, riktad, stallning, utanforLederna, type Stallning} from '../kropp/handstallningar.ts';

type Kort = {c: Vec3; l: Vec3; n: Vec3};
const val = (namn: string, annars: string) => { const i = process.argv.indexOf(namn); return i > 0 ? process.argv[i + 1] : annars; };
const doll = dollNamed(val('--docka', 'grund')), kalla = val('--kalla', 'danilo'), gir = Number(val('--gir', '10')) * Math.PI / 180, LUFT = 0.0006, T = CARD.thickness;
const mm = (x: number) => (Math.round(x * 10000) / 10).toFixed(1).padStart(6), NAMN = ['tummen', 'pekfingret', 'långfingret', 'ringfingret', 'lillfingret'];
/** Handen i rummet som ställningen har den, med lyftets riktning rakt fram mot spelarna och handleden i origo. */
export function iRummet(sida: 'R' | 'L', st: Stallning) {
  const bas = sida === 'R' ? doll.hand!.right : doll.hand!.left, ts = sida === 'R' ? -1 : 1, fram: Vec3 = [0, 0, 1], ned: Vec3 = [0, -1, 0];
  const a = riktad({forward: fram, palm: ned, across: cross(ned, fram)}, {...st, hand: st.hand ?? {lut: 0, rull: 0}}, ts), S = formAv(bas, st);
  return {a, S, p: placed(S, a, [0, 0, 0]), ts};
}
const inn = (a: Axes, v: Vec3): Vec3 => [dot(v, a.forward), dot(v, a.palm), dot(v, a.across)];
/** Kortet i handen för ställningen, i rummet; null om handen inte håller det. */
export function kortet(sida: 'R' | 'L', namn: string, st = stallning(sida, namn, kalla), andra: Record<string, Stallning> = {}): Kort | null {
  const k = st.kort; if (!k) return null;
  const h = iRummet(sida, st);
  if (k.slag === 'nyp') return kortINypet(h.p, h.a, h.ts, k, BALL(4) + LUFT);
  // (buret, på kant och plant: som lyft-till-docka.ts lägger det, med kortet lagt `gir` från handens riktning längs filten)
  const sL = namn === 'lagger' ? st : andra.lagger ?? stallning('R', 'lagger', kalla), lg = iRummet('R', sL), fr = sL.kort; if (fr?.slag !== 'tummen') throw Error('R.lagger ska ha kortet under tummen.');
  const F = unit([lg.a.forward[0], 0, lg.a.forward[2]]), l: Vec3 = [F[0] * Math.cos(gir) - F[2] * Math.sin(gir), 0, F[2] * Math.cos(gir) + F[0] * Math.sin(gir)], n: Vec3 = [0, 1, 0], a = unit(cross(n, l));
  const E = sub(lg.p[4], mul(n, BALL(4) + LUFT + T / 2)), c = sub(sub(E, mul(l, -(CARD.height / 2 - fr.fran[0]))), mul(a, CARD.width / 2 - fr.fran[1]));
  if (k.slag === 'tummen') return {c, l, n};
  const land = {c: inn(lg.a, c), l: inn(lg.a, l), n: inn(lg.a, n), a: inn(lg.a, cross(n, l)), tumme: [-(CARD.height / 2 - fr.fran[0]), CARD.width / 2 - fr.fran[1]] as [number, number]};
  const sB = namn === 'bar' ? st : andra.bar ?? stallning('R', 'bar', kalla), sV = namn === 'vander' ? st : andra.vander ?? stallning('R', 'vander', kalla), sT = stallning('R', 'tar', kalla), hT = iRummet('R', sT);
  const kT = kortINypet(hT.p, hT.a, hT.ts, sT.kort as never, BALL(4) + LUFT), nyp = {c: inn(hT.a, kT.c), l: inn(hT.a, kT.l), n: inn(hT.a, kT.n), a: inn(hT.a, cross(kT.n, kT.l))};
  const hand = doll.hand!.right, G = hogernsGrepp({tar: formAv(hand, sT), bar: formAv(hand, sB), vander: formAv(hand, sV)}, {bar: sB.kort, vander: sV.kort}, nyp, land, BALL, LUFT), g = G.vand(k.slag === 'under' ? 0 : namn === 'faller' ? 0.75 : 0.5, h.S);
  const ut = (v: Vec3): Vec3 => add(add(mul(h.a.forward, v[0]), mul(h.a.palm, v[1])), mul(h.a.across, v[2]));
  return {c: ut(g.c), l: unit(ut(g.l)), n: unit(ut(g.n))};
}
/** Vad som är fel i ställningen: leder bortom gränserna, fingrar i varandra, fingrar i kortet. */
function fel(sida: 'R' | 'L', namn: string): string[] {
  const st = stallning(sida, namn, kalla), h = iRummet(sida, st), k = kortet(sida, namn);
  return [...utanforLederna(st), ...handFaults(h.p.map(q => add(q, [0, 0.3, 0])), sida === 'R' ? 1 : -1, null, k ? {...k, c: add(k.c, [0, 0.3, 0])} : null).filter(f => f.kind === 'led' || f.kind === 'i varandra' || f.kind === 'kortet').map(f => f.what)];
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
const [sida, namn] = process.argv.slice(2).filter(x => !x.startsWith('--') && x !== process.argv[process.argv.indexOf('--docka') + 1] && x !== process.argv[process.argv.indexOf('--kalla') + 1] && x !== process.argv[process.argv.indexOf('--gir') + 1]) as ['R' | 'L' | undefined, string | undefined];
if (!sida || !namn) {
  for (const s of ['R', 'L'] as const) for (const n of Object.keys(STALLNINGAR[s])) { const f = fel(s, n); console.log(`${s}.${n}`.padEnd(12), f.length ? `FEL: ${f.join('; ')}` : 'håller', `– ${STALLNINGAR[s][n].vad.split(':')[0]}`); }
} else {
  const st = stallning(sida, namn, kalla), h = iRummet(sida, st), k = kortet(sida, namn), a = h.a;
  console.log(`${sida}.${namn} (${doll.name}, ${kalla}): ${st.vad}`);
  console.log(`fingrar ${JSON.stringify(st.fingrar)} tumme ${JSON.stringify(st.tumme)} hand ${JSON.stringify(st.hand ?? 'lyftets')}`);
  const iHand = (q: Vec3): Vec3 => { const v = inn(a, q); return [v[0], v[1], v[2] * h.ts]; }, aK = k ? cross(k.n, k.l) : null;
  const motKortet = (q: Vec3, r: number) => { if (!k || !aK) return ''; const d = sub(q, k.c), w = dot(d, k.n), yta = Math.abs(w) - T / 2 - r; return `   mot kortet u ${mm(dot(d, k.l))} v ${mm(dot(d, aK))}  ${w >= 0 ? 'framsidan' : 'ryggen   '} ${mm(yta)} mm från ytan`; };
  console.log('punkt                fram  handfl  tumsid (mm)');
  [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].forEach((c, f) => c.forEach((p, j) => { const q = iHand(h.p[p]); console.log(`${(j === 3 ? `${NAMN[f]} topp` : `${NAMN[f]} ${j}`).padEnd(17)} ${mm(q[0])} ${mm(q[1])} ${mm(q[2])}${j ? motKortet(h.p[p], BALL(p)) : ''}`); }));
  console.log(`tumtoppen till topparna (mm): ${[8, 12, 16, 20].map(p => mm(length(sub(h.p[4], h.p[p]))).trim()).join(', ')} (pek, lång, ring, lill)`);
  console.log(`lägsta punkt under handleden ${mm(-Math.min(...h.p.map((q, i) => q[1] - BALL(i))))} mm (handflatan nedåt: så högt står handleden när handen vilar på det lägsta)`);
  if (k) { const horn = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => add(add(k.c, mul(k.l, u * CARD.height / 2)), mul(aK!, v * CARD.width / 2)));
    console.log(`kortet (${st.kort!.slag}): mitten ${iHand(k.c).map(mm).join(' ')}, långsidan ${iHand(k.l).map(x => x.toFixed(2)).join(' ')}, framsidan ${iHand(k.n).map(x => x.toFixed(2)).join(' ')} (handens axlar); lutar ${Math.round(Math.acos(Math.max(-1, Math.min(1, k.n[1]))) * 180 / Math.PI)}° från framsidan upp; lägsta hörn ${mm(Math.min(...horn.map(q => q[1])) - Math.min(...h.p.map((q, i) => q[1] - BALL(i))))} mm över handens lägsta punkt`); }
  const f = fel(sida, namn); console.log(f.length ? `FEL: ${f.join('; ')}` : 'inga fel mot lederna, fingrarna eller kortet');
}
}
