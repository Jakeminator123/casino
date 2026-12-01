import {cross, dot, sub, unit, type Vec3} from '../../standarden/space.ts';
import {BALL} from './lyft.ts';
import {avstandTillPappret} from './korttumboj.ts';

/** Fingerpunkten ligger mitt i den runda dynan. Mät avståndet till själva kortet, inklusive dess kanter. */
export function dynansKontakt(kort: {c: Vec3; l: Vec3; n: Vec3; tumfas?: number}, p: Vec3, finger: number) {
  const d = sub(p, kort.c),
    n = unit(kort.n),
    l = unit(kort.l),
    b = unit(cross(n, l));
  const {sida, avstand} = avstandTillPappret(dot(d, b), dot(d, n), dot(d, l), kort.tumfas);
  return {sida, gap: avstand - BALL(finger)};
}
