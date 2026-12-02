import {CARD, add, cross, dot, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import type {Doll} from '../../kropp/doll.ts';
import {BALL} from '../../kropp/lyft.ts';
import {axesOf} from '../../kropp/hand-pose.ts';
import {urHandensAxlar} from '../../kropp/handstallningar.ts';
import {punktPaKortet} from '../../kropp/korttumboj.ts';
import {clamp, r4, type Frame} from './smasaker.ts';
import {flyttaDyna} from './tumkanten.ts';

const mjukt = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const halv = [CARD.width / 2, CARD.height / 2];
type Dyna = {x: number; y: number; z: number; r: number; topp: number};

/** I det burna kortets egna axlar. Ytterleden och dynan kan båda nå en
 * långsida. Räkna på den välvda ytan och på den del av dynan som faktiskt
 * når innanför papprets kant. Radierna längs leden är passade mot dockans hud. */
function stod(d: Dyna, x: number, z: number, boj: number[], framsida: boolean) {
  const [u, v] = punktPaKortet(d.x - x, d.z - z);
  const hojd2 = d.r ** 2 - (d.x - x - u) ** 2 - (d.z - z - v) ** 2;
  if (hojd2 <= 0) return framsida ? Infinity : -Infinity;
  const mitt = d.y + boj[0] * (u / halv[0]) ** 2 + boj[1] * (v / halv[1]) ** 2;
  return mitt + (framsida ? -1 : 1) * Math.sqrt(hojd2);
}

/** Högerns bärgrepp mellan det gemensamma handbytet och vändningen.
 * Pappret dras in mot handloven tills tummen bär framsidan och fingrarna
 * stöder ryggen. */
function buret(f: Frame, docka: Doll): Frame {
  const kort = f.card, p = f.R.p, n = unit(kort.n), l = unit(kort.l), a = unit(cross(n, l));
  const lokalt = p.map(punkt => { const q = sub(punkt, kort.c); return [dot(q, a), dot(q, n), dot(q, l)]; });
  const dynor: Dyna[] = [];
  for (const topp of [4, 8, 12, 16, 20]) {
    const tumme = topp === 4, led = lokalt[topp - 1], spets = lokalt[topp];
    const lutning = dot(unit(sub(p[topp], p[topp - 1])), n);
    const tjocklek = tumme ? 1.18 + 0.26 * mjukt((lutning - 0.2) / 0.25) : 0.78;
    const matt = docka.hand?.topp;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, y, z] = led.map((v, j) => v + (spets[j] - v) * t);
      const radie = (matt ? (tumme ? matt.thumb : matt.finger) : BALL(topp)) * (tjocklek - (tumme ? 0.13 : 0.06) * t);
      dynor.push({x, y, z, r: radie, topp});
    }
  }
  const boj = kort.b ?? [0, 0], tum = lokalt[4];
  const tvars = Math.abs(tum[0]) / halv[0] >= Math.abs(tum[2]) / halv[1];
  const sida = tvars ? 0 : 1, kant = tum[tvars ? 0 : 2], hall = Math.sign(kant) || 1;
  const vidSpetsen = kant - hall * halv[sida];
  const inat = clamp(lokalt[0][tvars ? 2 : 0] * 0.22, -0.02, 0.02);
  const iPlanet = (djup: number) => tvars ? [vidSpetsen + hall * djup, inat] : [inat, vidSpetsen + hall * djup];
  const stoden = (djup: number) => {
    const [x, z] = iPlanet(djup);
    let fram = Infinity, rygg = -Infinity;
    for (const d of dynor) {
      if (d.topp === 4) fram = Math.min(fram, stod(d, x, z, boj, true));
      else rygg = Math.max(rygg, stod(d, x, z, boj, false));
    }
    return {fram, rygg};
  };
  // Sök in över den rundade tumdynan från utsidan, med papprets rygg mot fingrarna.
  let ute = -0.014, inne = 0.019;
  for (let j = 0; j < 12; j++) {
    const mitt = (ute + inne) / 2, {fram, rygg} = stoden(mitt);
    if (fram - rygg > CARD.thickness) ute = mitt;
    else inne = mitt;
  }
  const djup = (ute + inne) / 2, [x, z] = iPlanet(djup), {rygg} = stoden(djup);
  if (!Number.isFinite(rygg)) return f;
  const y = clamp(rygg + CARD.thickness / 2, -0.013, 0.013);
  const flytt = add(add(mul(a, x), mul(l, z)), mul(n, y));
  const hand = [...p];
  for (const topp of [8, 12]) {
    const mot = Math.max(...dynor.filter(d => d.topp === topp).map(d => stod(d, x, z, boj, false)));
    if (Number.isFinite(mot)) flyttaDyna(hand, topp - 3, mul(n, clamp(rygg - mot, 0, 0.003)));
  }
  return {...f, R: {...f.R, p: hand.map(r4)}, card: {...kort, c: r4(add(kort.c, flytt))}};
}

/** I handbytet och vändningen ändras kortets riktning fort, särskilt hos
 * Frasse. Gå in i och ur samma fäste i HANDEN så att kortet aldrig hoppar
 * från en kant till en annan när det råkar passera ett hörn. */
export function spelargrepp(frames: Frame[], vand: number, plant: number, docka: Doll) {
  const sista = Math.max(1, Math.min(vand - 1, plant - 1)), forsta = Math.min(4, sista);
  const fardiga = frames.slice(forsta, sista + 1).map(f => buret(f, docka));
  for (let i = 1; i < plant; i++) {
    const j = clamp(i, forsta, sista), ur = frames[j], fast = fardiga[j - forsta], f = frames[i];
    if (i === j) continue;
    const vikt = i < forsta ? mjukt(i / forsta) : 1 - mjukt((i - sista) / Math.max(1, (plant - sista) / 2));
    if (vikt === 0) continue;
    const fran = axesOf(ur.R.p, 1), till = axesOf(f.R.p, 1);
    const flytt = (v: Vec3) => mul(urHandensAxlar([dot(v, fran.forward), dot(v, fran.palm), dot(v, fran.across)], till, 1), vikt);
    const hand = [...f.R.p];
    for (const topp of [8, 12]) flyttaDyna(hand, topp - 3, flytt(sub(fast.R.p[topp], ur.R.p[topp])));
    frames[i] = {...f, R: {...f.R, p: hand.map(r4)}, card: {...f.card, c: r4(add(f.card.c, flytt(sub(fast.card.c, ur.card.c))))}};
  }
  frames.splice(forsta, fardiga.length, ...fardiga);
}
