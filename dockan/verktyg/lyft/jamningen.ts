// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): jämningen av
// lyftets vägar (lagpass, och lugna: hårt där handen är stilla och lätt där den rör sig), luckorna fyllda (fyll), och en
// mjuk väg mellan två lägen (brygga, bryggTid).
import {add, length, mul, sub, type Vec3} from '../../../standarden/space.ts';
import {smooth} from '../../kropp/lyft.ts';
import {FPS, clamp01, lerp} from './smasaker.ts';

// ---- jämningen --------------------------------------------------------------------------------------------------------
/** Butterworth av andra ordningen, `fc` Hz vid 30 rutor/s, framåt och bakåt (nollfas), med udda spegling i ändarna. */
export function lagpass(x: number[], fc = 6, fs = FPS): number[] {
  const n = x.length; if (n < 4) return x.slice();
  const K = Math.tan(Math.PI * fc / fs), q = Math.SQRT2, nrm = 1 / (1 + q * K + K * K), b0 = K * K * nrm, b1 = 2 * b0, b2 = b0, a1 = 2 * (K * K - 1) * nrm, a2 = (1 - q * K + K * K) * nrm;
  const pad = Math.min(n - 1, 15), ext = [...Array.from({length: pad}, (_, i) => 2 * x[0] - x[pad - i]), ...x, ...Array.from({length: pad}, (_, i) => 2 * x[n - 1] - x[n - 2 - i])];
  const kor = (v: number[]) => { const y: number[] = []; let x1 = v[0], x2 = v[0], y1 = v[0], y2 = v[0]; for (const xi of v) { const y0 = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y0; y.push(y0); } return y; };
  return kor(kor(ext).reverse()).reverse().slice(pad, pad + n);
}
export const jamna = (v: Vec3[], fc = 6): Vec3[] => { const k = [0, 1, 2].map(i => lagpass(v.map(p => p[i]), fc)); return v.map((_, t) => [k[0][t], k[1][t], k[2][t]] as Vec3); };
/**
 * Lugnt men inte suddigt (Jakob 2026-11-27: "han var lite skakig"): där handen i stort är stilla (farten under LUGN.stilla)
 * jämnat hårt (LUGN.lag Hz), där den rör sig (över LUGN.rorlig) lätt (LUGN.hog Hz), så att rörelsens toppar står kvar. Den
 * lätta jämningen gäller fyra rutor före och efter en rörelse. Båda är nollfas; vikten själv är mjukad. Ger också vikten.
 */
export const LUGN = {lag: 1.5, hog: 6, stilla: 0.05, rorlig: 0.25};
export function lugnVikt(v: Vec3[]): number[] {
  const b = jamna(v, LUGN.hog), n = v.length, fart = b.map((_, t) => length(sub(b[Math.min(n - 1, t + 1)], b[Math.max(0, t - 1)])) * FPS / 2);
  const w0 = fart.map(x => smooth((x - LUGN.stilla) / (LUGN.rorlig - LUGN.stilla))), w1 = w0.map((_, t) => Math.max(...w0.slice(Math.max(0, t - 4), t + 5)));
  return lagpass(w1, 3).map(clamp01);
}
export const lugnaMed = (v: Vec3[], w: number[]): Vec3[] => { const a = jamna(v, LUGN.lag), b = jamna(v, LUGN.hog); return v.map((_, t) => lerp(a[t], b[t], w[t])); };
export const lugna = (v: Vec3[]): Vec3[] => lugnaMed(v, lugnVikt(v));
/** Luckorna (null) fyllda mellan närmaste kända rutor; före den första och efter den sista som den. */
export function fyll<X>(v: (X | null | undefined)[], blanda: (a: X, b: X, t: number) => X): X[] {
  const ok = v.flatMap((x, i) => x == null ? [] : [i]); if (!ok.length) throw Error('lyftet saknar det helt');
  return v.map((x, i) => { if (x != null) return x; const fore = ok.filter(j => j < i).at(-1), efter = ok.find(j => j > i);
    if (fore === undefined) return v[efter!]!; if (efter === undefined) return v[fore]!; return blanda(v[fore]!, v[efter]!, (i - fore) / (efter - fore)); });
}
/** En mjuk väg från p0 (farten v0) till p1 (farten v1) på T rutor, i rutan t (femtegradspolynom, accelerationen noll i ändarna). */
export const brygga = (p0: Vec3, v0: Vec3, p1: Vec3, v1: Vec3, Tr: number, t: number): Vec3 => {
  const s = clamp01(t / Tr), s3 = s * s * s, s4 = s3 * s, s5 = s4 * s;
  return add(add(mul(p0, 1 - 10 * s3 + 15 * s4 - 6 * s5), mul(v0, (s - 6 * s3 + 8 * s4 - 3 * s5) * Tr)), add(mul(v1, (-4 * s3 + 7 * s4 - 3 * s5) * Tr), mul(p1, 10 * s3 - 15 * s4 + 6 * s5)));
};
/** Hur många rutor en brygga på `d` meter tar i farten `v` (m/s som mest, en mjuk rörelses topp är 1,875 gånger medlet), minst 8. */
export const bryggTid = (d: number, v: number) => Math.max(8, Math.round(FPS * 1.875 * d / v));
