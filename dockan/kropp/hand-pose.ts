// A hand as a rigid shape in its own axes, and the ways a modelled film moves it: placed somewhere, turned from one set
// of axes to another in a single turn, its fingers bent at their own joints. Pure: no I/O and no three.js.
// Used by the motions lifted out of the live table's film (tools/lyft-till-docka.ts). A shape is the
// hand's 21 points against its wrist as [along the hand, the way the palm looks, across]; bending a finger turns the
// points beyond a joint about that joint in the plane of the first two, so every bone keeps its length.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {turned} from './body.ts';

/** The hand's 21 points finger by finger, thumb to little finger, from the palm outward (0 is the wrist). */
export const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

export type Axes = {forward: Vec3; palm: Vec3; across: Vec3};
// Tummens tre ben böjs i planet mellan målet och den valda riktningen. Bestäm först
// böjningen som når målet och rikta sedan hela kedjan från tumroten till dynan.
export function nypMedTummen(p: Vec3[], mal: Vec3, pol: Vec3): Vec3[] {
  const mot = sub(mal, p[1]), avstand = length(mot), fram = unit(mot);
  const ut = unit(sub(pol, mul(fram, dot(pol, fram))));
  const ben = [2, 3, 4].map(k => length(sub(p[k], p[k - 1])));
  // Vid största böjningen är lederna 54° och 75°. En rak tumme når längst.
  const lage = (boj: number) => {
    const vinklar = [0, 0.94 * boj, 2.25 * boj];
    const x = vinklar.reduce((summa, v, i) => summa + ben[i] * Math.cos(v), 0);
    const y = vinklar.reduce((summa, v, i) => summa + ben[i] * Math.sin(v), 0);
    return {vinklar, x, y};
  };
  let min = 0, max = 1;
  for (let i = 0; i < 16; i++) {
    const mitt = (min + max) / 2, {x, y} = lage(mitt);
    if (Math.hypot(x, y) > avstand) min = mitt;
    else max = mitt;
  }
  const {vinklar, x, y} = lage((min + max) / 2), grundvinkel = Math.atan2(y, x);
  const hand = [...p];
  for (const [i, v] of vinklar.entries()) {
    const a = grundvinkel - v, riktning = add(mul(fram, Math.cos(a)), mul(ut, Math.sin(a)));
    hand[i + 2] = add(hand[i + 1], mul(riktning, ben[i]));
  }
  return hand;
}

/** Rulla tummen längs kortets plana yta om avståndet till den önskade
 * kontaktpunkten kräver kortare eller längre ben än handen har. */
export function nypPaKortytan(p: Vec3[], mal: Vec3, pol: Vec3, c: Vec3, yaw: number, bredd: number, langd: number) {
  const grepp = nypMedTummen(p, mal, pol), rot = p[1];
  if (length(sub(grepp[4], mal)) < 0.00015) return grepp;
  const r = length(sub(grepp[4], rot)), dy = mal[1] - rot[1];
  if (Math.abs(dy) >= r) return grepp;
  const plan = Math.sqrt(r*r - dy*dy), kurs = Math.atan2(mal[0] - rot[0], mal[2] - rot[2]);
  const co = Math.cos(yaw), si = Math.sin(yaw);
  for (let grader = 0; grader <= 180; grader += 2) {
    for (const tecken of grader ? [1,-1] : [1]) {
      const v = kurs + tecken * grader * Math.PI / 180;
      const punkt: Vec3 = [rot[0] + plan * Math.sin(v), mal[1], rot[2] + plan * Math.cos(v)];
      const dx = punkt[0] - c[0], dz = punkt[2] - c[2];
      if (Math.abs(dx*co - dz*si) < bredd/2 - 0.001 && Math.abs(dx*si + dz*co) < langd/2 - 0.001)
        return nypMedTummen(p, punkt, pol);
    }
  }
  return grepp;
}

/** A hand's own axes: along wrist to middle knuckle, the way its palm looks (`sign` as in the read deals: +1 her right, -1 her left), and across. */
export const axesOf = (p: Vec3[], sign: number): Axes => { const forward = unit(sub(p[9], p[0])), raw = mul(unit(cross(sub(p[5], p[0]), sub(p[17], p[0]))), sign), palm = unit(sub(raw, mul(forward, dot(raw, forward)))); return {forward, palm, across: cross(palm, forward)}; };
/** The hand's points against its wrist, in its own axes. */
export const local = (p: Vec3[], a: Axes): Vec3[] => p.map(q => { const d = sub(q, p[0]); return [dot(d, a.forward), dot(d, a.palm), dot(d, a.across)]; });
/** One point of a shape, in the room, as a step from the wrist. */
export const outOf = (q: Vec3, a: Axes): Vec3 => add(add(mul(a.forward, q[0]), mul(a.palm, q[1])), mul(a.across, q[2]));
/** A shape in the room: its wrist at `wrist`, its axes `a`. */
export const placed = (shape: Vec3[], a: Axes, wrist: Vec3): Vec3[] => shape.map(q => add(wrist, outOf(q, a)));
/** The single turn from one set of axes to another, and the axes a share of the way along it. */
export function between(a: Axes, b: Axes, t: number): Axes {
  const A = [a.forward, a.palm, a.across], B = [b.forward, b.palm, b.across], R = [0, 1, 2].map(r => [0, 1, 2].map(c => A.reduce((s, ak, k) => s + B[k][r] * ak[c], 0)));
  const angle = Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2))), anti: Vec3 = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]]; if (length(anti) < 1e-9) return a;
  const axis = unit(anti), forward = turned(a.forward, axis, angle * t), palm = turned(a.palm, axis, angle * t); return {forward, palm, across: cross(palm, forward)};
}

const rad = (d: number) => d * Math.PI / 180;
/**
 * A shape with fingers bent further. `bends[f]` is the three joints of finger f (1 forefinger to 4 little finger) from
 * the knuckle outward, degrees toward the palm, on top of how the shape already has them.
 */
export function curled(shape: Vec3[], bends: Record<number, number[]>): Vec3[] {
  const p = shape.map(q => [...q] as Vec3);
  for (const [finger, angles] of Object.entries(bends)) { const c = FINGERS[Number(finger)];
    angles.forEach((deg, j) => { const cos = Math.cos(rad(deg)), sin = Math.sin(rad(deg)), pivot = p[c[j]];
      for (let m = j + 1; m <= 3; m++) { const d = sub(p[c[m]], pivot); p[c[m]] = [pivot[0] + d[0] * cos - d[1] * sin, pivot[1] + d[0] * sin + d[1] * cos, pivot[2] + d[2]]; } }); }
  return p;
}
/**
 * A shape with its thumb brought toward `target` (the shape's own axes): each joint in turn, from the tip inward, turns
 * what lies beyond it the shortest way toward the target, the two outer joints by a share at a time and never bent more
 * than `mostBend` degrees. The thumb's bones keep their lengths; it ends as near the target as it can come.
 */
export function thumbToward(shape: Vec3[], target: Vec3, mostBend = 50): Vec3[] {
  let p = shape.map(q => [...q] as Vec3); const c = FINGERS[0], bend = (q: Vec3[], j: number) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(q[c[j]], q[c[j - 1]])), unit(sub(q[c[j + 1]], q[c[j]])))))) * 180 / Math.PI;
  for (let pass = 0; pass < 60; pass++) for (const j of [2, 1, 0]) { const pivot = p[c[j]], a = unit(sub(p[c[3]], pivot)), b = unit(sub(target, pivot)), axis = cross(a, b), s = length(axis); if (s < 1e-9) continue;
    const angle = Math.atan2(s, dot(a, b)) * (j === 0 ? 0.6 : 0.3), q = p.map(v => [...v] as Vec3); for (let m = j + 1; m <= 3; m++) q[c[m]] = add(pivot, turned(sub(p[c[m]], pivot), unit(axis), angle));
    if (j > 0 && bend(q, j) > mostBend) continue; p = q; }
  return p;
}
/** A shape a share of the way from one to another: every bone a share of the way round, at its own length (those of `a`). */
export function shapeBetween(a: Vec3[], b: Vec3[], t: number): Vec3[] {
  const mix = (k: number): Vec3 => [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t, a[k][2] + (b[k][2] - a[k][2]) * t], p = a.map(q => [...q] as Vec3);
  for (const c of FINGERS) for (let j = 1; j <= 3; j++) p[c[j]] = add(p[c[j - 1]], mul(unit(sub(mix(c[j]), mix(c[j - 1]))), length(sub(a[c[j]], a[c[j - 1]]))));
  return p;
}
/** `v` turned as the shortest turn takes unit `a` to unit `b`. */
export const swung = (v: Vec3, a: Vec3, b: Vec3): Vec3 => { const axis = cross(a, b), s = length(axis); return s < 1e-9 ? v : turned(v, mul(axis, 1 / s), Math.atan2(s, dot(a, b))); };
/**
 * One hand's shape carried to another hand (a doll's own, dockan/kropp/doll.ts): `shape` is the first hand now, `from` the
 * same hand at a moment both are known, `to` the other hand at that moment. Every bone of `to` is turned as the first
 * hand's bone has turned since that moment and keeps its own length, so the other hand is `to` itself at that moment and
 * bends its fingers as the first one does from there.
 */
export function carried(shape: Vec3[], from: Vec3[], to: Vec3[]): Vec3[] {
  const p = to.map(q => [...q] as Vec3), bone = (s: Vec3[], a: number, b: number) => unit(sub(s[b], s[a]));
  for (const c of FINGERS) { let before = 0; for (const k of c) { p[k] = add(p[before], mul(swung(bone(to, before, k), bone(from, before, k), bone(shape, before, k)), length(sub(to[k], to[before])))); before = k; } }
  return p;
}
/**
 * A value that goes through the keys given ([time, value], times rising), at rest at the first and the last, never
 * beyond the keys on the way between two of them (a monotone cubic: no overshoot).
 */
export function track(keys: [number, number][]): (t: number) => number {
  const n = keys.length, h = keys.slice(1).map((k, i) => k[0] - keys[i][0]), d = keys.slice(1).map((k, i) => (k[1] - keys[i][1]) / h[i]);
  const m = keys.map((_, i) => i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return t => { if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (t > keys[i + 1][0]) i++;
    const u = (t - keys[i][0]) / h[i], u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h[i] * m[i + 1]; };
}
