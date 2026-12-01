import {CARD, cross, dot, sub, unit, type Vec3} from '../../standarden/space.ts';
import {BALL} from './lyft.ts';

/** Fingerpunkten ligger mitt i den runda dynan. Mät avståndet till själva kortet, inklusive dess kanter. */
export function dynansKontakt(kort: {c: Vec3; l: Vec3; n: Vec3}, p: Vec3, finger: number) {
  const d = sub(p, kort.c), n = unit(kort.n), l = unit(kort.l), b = unit(cross(n, l));
  const sida = dot(d, n), x = Math.max(0, Math.abs(dot(d, b)) - CARD.width / 2);
  const z = Math.max(0, Math.abs(dot(d, l)) - CARD.height / 2);
  const gap = Math.hypot(x, z, Math.max(0, Math.abs(sida) - CARD.thickness / 2)) - BALL(finger);
  return {sida, gap};
}
