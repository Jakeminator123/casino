import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {arm} from '../../kropp/body.ts';
import {punktPaKortet} from '../../kropp/korttumboj.ts';
import {dynansKontakt} from '../../kropp/kortkontakt.ts';
import type {Frame} from './smasaker.ts';

const mjukt = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

// Flytta dynan med bibehållna benlängder. Yttersta falangen kan riktas mot
// en yta som dynan ska bära. Förvalet behåller dess riktning.
export function flyttaDyna(p: Vec3[], knoge: number, flytt: Vec3, riktning?: Vec3) {
  const [a, b, c, slut] = p.slice(knoge, knoge + 4);
  const l = length(sub(b, a)),
    m = length(sub(c, b)),
    n = length(sub(slut, c));
  let topp = add(slut, flytt);
  if (length(sub(topp, a)) > l + m + n - 0.00002) topp = add(a, mul(unit(sub(topp, a)), l + m + n - 0.00002));
  let ytter = add(topp, riktning ? mul(unit(riktning), -n) : sub(c, slut));
  const radie = length(sub(ytter, a)),
    rackvidd = Math.min(l + m - 0.00001, Math.max(Math.abs(l - m) + 0.00001, radie));
  if (Math.abs(radie - rackvidd) > 0.000001) ytter = arm(topp, a, sub(ytter, topp), {upperArm: n, forearm: rackvidd}).elbow;
  p[knoge + 1] = arm(a, ytter, sub(b, a), {upperArm: l, forearm: m}).elbow;
  p[knoge + 2] = ytter;
  p[knoge + 3] = topp;
}

/** Rulla tummen mjukt ut över kortänden. När kortet ligger plant lättas
 * tumdynan 1,15 mm från filten. När den rundade kanten först kommer upp
 * möter de båda dynorna den efter avståndet på dockans synliga fingerhud. */
export function lossaTummen(ruta: Frame, fram: number, nar: number, loss: number, borjar: number, ligger: number): Frame {
  const share = mjukt((fram - nar + 4) / 4) * mjukt((loss + 1.5 - fram) / 1.5);
  if (!share) return ruta;
  const fas = (fram - borjar) / (ligger - borjar),
    plant = Math.abs(ruta.card.n[1]) ** 4;
  const rullar = mjukt((11 * fas - 2.4) / 1.5),
    ansats = mjukt(1 - Math.abs(11 * fas - 3));
  const {n, l} = ruta.card,
    tvar = cross(n, l);
  const motYtan = (x: number, y: number, z: number, mm: number) =>
    mul(add(add(mul(tvar, x), mul(n, y)), mul(l, z)), (mm * ansats) / 1000);
  const lossning = add(mul(l, -0.0012 * (1 - plant) * share * rullar), [0, 0.00115 * plant * share, 0]);
  const p = [...ruta.L.p];
  flyttaDyna(p, 1, add(lossning, motYtan(0.02, -0.49, 0.87, 2.1)));
  if (ansats) flyttaDyna(p, 9, motYtan(0.33, 0.79, 0.52, 0.7));
  const card = fas >= 0 && fas <= 1 ? {...ruta.card, tumfas: fas} : ruta.card;
  // På väg ned rundar långfingret pappershörnet tills den bortre kanten
  // åter får stöd av filten. Följ närmaste punkt i den faktiska konturen.
  const hojden = Math.abs(l[1]) * CARD.height + Math.abs(tvar[1]) * CARD.width;
  if (fas > 0.5 && fas < 1 && hojden > 0.016) {
    const gap = dynansKontakt(card, p[12], 12).gap;
    if (gap > 0.0013) {
      const rel = sub(p[12], card.c), [x, z] = punktPaKortet(dot(rel, tvar), dot(rel, l));
      const horn = add(card.c, add(mul(tvar, x), mul(l, z)));
      flyttaDyna(p, 9, mul(unit(sub(horn, p[12])), gap - 0.0013));
    }
  }
  return {...ruta, card, L: {...ruta.L, p}};
}
