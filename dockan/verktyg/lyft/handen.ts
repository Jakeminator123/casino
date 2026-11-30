// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): handens form och
// vinkel ur lyftet lagda på dockans hand (paDockan, lyftetsHander, lyftetsVinklar), och rutorna där MediaPipe har vänt
// handen bort (bortvanda).
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {FINGERS, axesOf, between, local, placed, type Axes} from '../../kropp/hand-pose.ts';
import {LIMITS, bendsOf, fingerFrom, handFaults} from '../../kropp/hand-rule.ts';
import {formMellan} from '../../kropp/lyft.ts';
import {lerp, medianV, rad, vinkel, type Lyft, type Sida} from './smasaker.ts';
import {fyll, jamna, lugnaMed} from './jamningen.ts';

// ---- handens form ur lyftet ---------------------------------------------------------------------------------------------
/**
 * Lyftets handform (`q`, i handens egna axlar) lagd på dockans hand `bas`: dockans handflata (handleden, tummens rot och
 * knogarna), varje fingerben pekande som lyftets med dockans längd, och fingrarnas leder hållna inom LIMITS (en grad till godo).
 */
export function paDockan(q: Vec3[], bas: Vec3[]): Vec3[] {
  const S = bas.map(v => [...v] as Vec3);
  for (const c of FINGERS) for (let j = 1; j < 4; j++) S[c[j]] = add(S[c[j - 1]], mul(unit(sub(q[c[j]], q[c[j - 1]])), length(sub(bas[c[j]], bas[c[j - 1]]))));
  const b = bendsOf(S), J = [LIMITS.mcp, LIMITS.pip, LIMITS.dip];
  for (let f = 1; f <= 4; f++) { const c = FINGERS[f], x = b[f - 1], lens = [1, 2, 3].map(j => length(sub(bas[c[j]], bas[c[j - 1]])));
    const flex = x.flex.map((v, j) => Math.max(J[j].flex[0] + 1, Math.min(J[j].flex[1] - 1, v))) as [number, number, number], side = x.side.map((v, j) => Math.max(-J[j].side + 1, Math.min(J[j].side - 1, v))) as [number, number, number];
    fingerFrom(S, f, {flex, side}, lens).forEach((p, j) => { S[c[j + 1]] = p; }); }
  return S;
}
/** Handens egna axlar som rummets (across är cross(palm, forward), som hand-pose.ts har dem). */
const ID: Axes = {forward: [1, 0, 0], palm: [0, 1, 0], across: [0, 0, -1]};
/** Fingrar i varandra i formen (hand-rule.ts handFaults 'i varandra'). */
const iVarandra = (S: Vec3[], sign: number) => handFaults(placed(S, ID, [0, 0, 0]), sign, null, null).some(f => f.kind === 'i varandra');

/**
 * Rutor där MediaPipe har vänt handen bort: handens framåt mer än 50 grader eller handflatan mer än 60 från medianen av
 * rutorna omkring (sju åt var sida, rutan själv oräknad: så syns också fyra bortvända rutor i följd). Där räknas handen som
 * inte funnen, och vinkeln och formen fylls från grannrutorna.
 */
export function bortvanda(lyft: Lyft, side: Sida): boolean[] {
  const sign = side === 'R' ? 1 : -1, A = lyft.frames.map(f => f[side].p ? axesOf(f[side].p!, sign) : null);
  return A.map((a, t) => { if (!a) return false; const nb = [...A.slice(Math.max(0, t - 7), t), ...A.slice(t + 1, t + 8)].filter(Boolean) as Axes[]; if (nb.length < 5) return false;
    return vinkel(a.forward, medianV(nb.map(x => x.forward))) > rad(50) || vinkel(a.palm, medianV(nb.map(x => x.palm))) > rad(60); });
}
/** Lyftets handform ruta för ruta på dockans ben: jämnad, inom lederna, fylld där den saknas, är bortvänd eller fingrarna går i varandra. */
export function lyftetsHander(lyft: Lyft, side: Sida, bas: Vec3[], bort: boolean[]) {
  const sign = side === 'R' ? 1 : -1, P = lyft.frames.map((f, t) => bort[t] ? null : f[side].p);
  const Q = fyll(P.map(p => p ? local(p, axesOf(p, sign)) : null), (a, b, t) => a.map((v, k) => lerp(v, b[k], t)));
  // (fingrarna lugna: lyftets fingrar darrar 14–24 mm mot handleden och byter håll 9–14 gånger i sekunden, så formen jämnas hårt, 2 och 1,5 Hz)
  const Qj = Array.from({length: 21}, (_, k) => jamna(Q.map(q => q[k]), 2)), q = Q.map((_, t) => Qj.map(v => v[t]));
  const S0 = q.map(x => { const S = paDockan(x, bas); return iVarandra(S, sign) ? null : S; });
  const godkand = S0.filter(Boolean).length / S0.length;
  const S1 = S0.some(Boolean) ? fyll(S0, (a, b, t) => formMellan(a, b, t)) : S0.map(() => bas);
  // (jämnat en gång till efter fyllningen, 1,5 Hz, och åter på dockans ben inom lederna)
  const S1j = Array.from({length: 21}, (_, k) => jamna(S1.map(s => s[k]), 1.5)), S = S1.map((_, t) => paDockan(S1j.map(v => v[t]), bas));
  return {S, godkand, saknas: P.filter(p => !p).length / P.length};
}
/** Lyftets handvinkel ruta för ruta: de bortvända rutorna fyllda från grannarna, jämnad som handleden (vikten `w`, lugnaMed). */
export function lyftetsVinklar(lyft: Lyft, side: Sida, bort: boolean[], w: number[]): Axes[] {
  const sign = side === 'R' ? 1 : -1, A = fyll(lyft.frames.map((f, t) => f[side].p && !bort[t] ? axesOf(f[side].p!, sign) : null), (a, b, t) => between(a, b, t));
  const fw = lugnaMed(A.map(a => a.forward), w), pm = lugnaMed(A.map(a => a.palm), w);
  return fw.map((f, t) => { const F = unit(f), P = unit(sub(pm[t], mul(F, dot(pm[t], F)))); return {forward: F, palm: P, across: cross(P, F)}; });
}
