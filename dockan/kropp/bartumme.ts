import {CARD, add, length, mul, sub, type Vec3} from '../../standarden/space.ts';
import {axesOf, local, placed, shapeBetween} from './hand-pose.ts';
import {mjuk} from './lyft.ts';

// Tumdynan kan ta stöd på kortets bredd. Ett fäste för nära tumroten
// tvingar de två yttersta lederna att dubbelvika trots att underlaget är fritt.
export function tumstodPaBunten(p: Vec3[], dyna: Vec3, mitt: Vec3, yaw: number, andel: number, langskant = false): Vec3 {
  const rot = p[1], ben = [2,3,4].map(i => length(sub(p[i], p[i-1])));
  // Med den modellerade handens ben ger detta ungefär 25°/34° i tummens leder.
  const rackvidd = 0.925 * ben.reduce((summa, l) => summa + l, 0);
  const riktning = sub(dyna, rot), innan = Math.hypot(riktning[0], riktning[2]);
  const ut = Math.sqrt(Math.max(0, rackvidd ** 2 - riktning[1] ** 2));
  if (ut <= innan + 0.0002) return dyna;

  // Öppna över papperet, snett bort från pekfingret som kommer underifrån.
  const u = Math.min(1, (ut-innan)/0.014), v = Math.atan2(riktning[0], riktning[2]) + (20*Math.PI/180)*u*u*(3-2*u);
  const dx = rot[0] + ut*Math.sin(v) - mitt[0], dz = rot[2] + ut*Math.cos(v) - mitt[2];
  const co = Math.cos(yaw), si = Math.sin(yaw);
  const innanfor = (v: number, spann: number) => Math.max(-spann/2+0.003, Math.min(spann/2-0.003, v));
  const z = innanfor(dx*si+dz*co, CARD.height);
  let x = innanfor(dx*co-dz*si, CARD.width);
  if (langskant) {
    // En tjock bunt kommer närmare tumroten. Ta stöd längre ut längs
    // kortänden redan medan pekfingret rullar under papperet.
    const rx = (rot[0]-mitt[0])*co - (rot[2]-mitt[2])*si;
    const rz = (rot[0]-mitt[0])*si + (rot[2]-mitt[2])*co;
    const kant = Math.min(1, Math.max(0, Math.abs(z)/(CARD.height/2-0.003)));
    const langs = innanfor(rx-Math.sqrt(Math.max(0, ut*ut-(z-rz)**2)), CARD.width);
    x += (langs-x)*kant*kant*(3-2*kant);
  }
  const mal: Vec3 = [mitt[0] + co*x + si*z, dyna[1], mitt[2] - si*x + co*z];
  return add(dyna, mul(sub(mal,dyna),andel));
}

// Börja vid det grepp som faktiskt höll den sista bunten. Öppna sedan mot
// den befintliga fria tummen i handens egna axlar, med fasta benlängder.
export function oppnaBartummen(frames: {R: {p: number[][]}}[], slapp: number, avrunda = (p: Vec3) => p) {
  const fri = Math.min(slapp + 8, frames.length - 1);
  const form = (i: number) => {
    const p = frames[i].R.p as Vec3[];
    return local(p, axesOf(p, 1));
  };
  const barform = form(slapp - 1), friform = form(fri);
  for (let i=slapp; i<fri; i++) {
    const h = frames[i].R, p = h.p as Vec3[];
    const k = mjuk((i-slapp+1)/(fri-slapp+1));
    const oppnad = placed(shapeBetween(barform, friform, k), axesOf(p, 1), p[0]);
    const flytt = sub(p[1],oppnad[1]);
    frames[i].R = {...h, p:p.map((q,j) => j>=2 && j<=4 ? avrunda(add(oppnad[j],flytt)) : q)};
  }
}
