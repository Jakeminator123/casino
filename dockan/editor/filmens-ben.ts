import {add, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {arm} from '../kropp/body.ts';
import {axesOf, between, FINGERS, local, placed} from '../kropp/hand-pose.ts';
import {formMellan} from '../kropp/lyft.ts';
import type {Limb} from './rorelse.ts';

type Arm = Limb & {s: Vec3; e: Vec3; w: Vec3; p: Vec3[]};
const avstand = (a: Vec3, b: Vec3) => length(sub(a, b));

/** I en mellanruta kan en roterande led hamna flera mm för nära nästa led
 * om bara punkterna blandas. Armbågen väljs på sina två ben. Fria fingrar
 * böjs led för led. På grepphanden behåller dynan både läget och riktningen
 * mot kortet medan lederna närmast knogen tar upp vridningen. */
export function foljBenen(ruta: Limb, fran: Limb, till: Limb, k: number, sida: 'R' | 'L', grepphand: 'R' | 'L') {
  const h = ruta as Arm, a = fran as Arm, b = till as Arm;
  const mellan = (x: number, y: number) => x + (y - x) * k;
  const upperArm = mellan(avstand(a.s, a.e), avstand(b.s, b.e));
  const forearm = mellan(avstand(a.e, a.w), avstand(b.e, b.w));
  h.e = arm(h.s, h.w, sub(h.e, h.s), {upperArm, forearm}).elbow;
  if (sida !== grepphand) {
    const tecken = sida === 'R' ? 1 : -1;
    const A = axesOf(a.p, tecken), B = axesOf(b.p, tecken);
    h.p = placed(formMellan(local(a.p, A), local(b.p, B), k), between(A, B, k), h.w);
    return;
  }
  for (const [knoge, mellanled, ytterled, topp] of FINGERS) {
    const leder = [0, knoge, mellanled, ytterled, topp];
    const ben = leder.slice(1).map((id, i) => mellan(avstand(a.p[id], a.p[leder[i]]), avstand(b.p[id], b.p[leder[i]])));
    if (ben.every((l, i) => Math.abs(l - avstand(h.p[leder[i]], h.p[leder[i + 1]])) < 0.00025)) continue;
    const start = add(h.w, mul(unit(sub(h.p[knoge], h.w)), ben[0])), dyna = h.p[topp];
    let ytter = add(dyna, mul(unit(sub(h.p[ytterled], dyna)), ben[3]));
    const radie = avstand(ytter, start);
    const rackvidd = Math.min(ben[1] + ben[2] - 0.00001, Math.max(Math.abs(ben[1] - ben[2]) + 0.00001, radie));
    if (Math.abs(rackvidd - radie) > 0.000001)
      ytter = arm(dyna, start, sub(ytter, dyna), {upperArm: ben[3], forearm: rackvidd}).elbow;
    h.p[knoge] = start;
    h.p[mellanled] = arm(start, ytter, sub(h.p[mellanled], start), {upperArm: ben[1], forearm: ben[2]}).elbow;
    h.p[ytterled] = ytter;
  }
}
