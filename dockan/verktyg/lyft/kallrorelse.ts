// Mätta källsegment spelas i filmens tid. Rutan räknas likadant oavsett vilket segment som bad om den.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE} from '../../../standarden/table-live.ts';
import {dollFrame, type Doll} from '../../kropp/doll.ts';
import {arm} from '../../kropp/body.ts';
import {axesOf, local, placed, type Axes} from '../../kropp/hand-pose.ts';
import type {Kallrorelse} from '../../editor/rorelse.ts';
import {paDockan} from './handen.ts';
import {huvudMot, KAMERA, mitt, type Lyft, type LyftLimb, type Sida} from './smasaker.ts';
import {tillDjup} from './lyftet.ts';

/** Placera en mätt handled så nära dess uppmätta djup som dockans arm når på kamerans synlinje. */
function inomRackvidd(s: Vec3, w: Vec3, rackvidd: number): Vec3 {
  if (length(sub(s, w)) <= rackvidd) return w;
  const ray = unit(sub(w, KAMERA)), mittdjup = dot(sub(s, KAMERA), ray);
  const mittpunkt = add(KAMERA, mul(ray, mittdjup));
  const halv = Math.sqrt(Math.max(0, rackvidd ** 2 - length(sub(s, mittpunkt)) ** 2));
  const djup = Math.max(mittdjup - halv, Math.min(mittdjup + halv, length(sub(w, KAMERA))));
  const p = add(KAMERA, mul(ray, djup));
  if (w[1] >= 0 && p[1] < w[1]) {
    // Handen över filten har en känd höjd. Lägg dess horisontella väg inom räckvidden på samma höjd.
    const dy = Math.max(-rackvidd, Math.min(rackvidd, w[1] - s[1]));
    const plan = unit([w[0] - s[0], 0, w[2] - s[2]]);
    return add(add(s, [0, dy, 0]), mul(plan, Math.sqrt(Math.max(0, rackvidd ** 2 - dy ** 2))));
  }
  return p;
}

function armFranKallan(docka: Doll, sida: Sida, s: Vec3, matt: LyftLimb) {
  const nr = sida === 'R' ? 0 : 1, egen = docka.hand!, namn = nr === 0 ? 'right' : 'left';
  const mal = inomRackvidd(s, matt.w, docka.upperArm + docka.forearm - 0.0001);
  const pol = sub(matt.e, s), riktning = unit(sub(mal, s));
  const tydligPol = length(cross(pol, riktning)) > 1e-5 ? pol : docka.elbowPoles[nr];
  const {elbow: e, wrist: w} = arm(s, mal, tydligPol, docka);
  const punkter = matt.p;
  const syns = !!punkter && punkter.length === 21 && length(cross(sub(punkter[5], punkter[0]), sub(punkter[17], punkter[0]))) > 1e-8;
  let axlar: Axes, form: Vec3[];
  if (syns) {
    axlar = axesOf(punkter!, nr === 0 ? 1 : -1);
    form = paDockan(local(punkter!, axlar), egen[namn]);
  } else {
    // Bara fingerformen saknas. Handleden följer fortfarande rutan och handen följer underarmens riktning.
    const fram = unit(sub(w, e)), upp: Vec3 = Math.abs(fram[1]) > 0.96 ? [0, 0, 1] : [0, -1, 0];
    const handflata = unit(sub(upp, mul(fram, dot(upp, fram))));
    axlar = {forward: fram, palm: handflata, across: cross(handflata, fram)};
    form = (egen.rest ?? egen)[namn];
  }
  return {limb: {s, e, w, k: 1, p: placed(form, axlar, w)}, syns};
}

export function byggKallrorelse(docka: Doll, lyft: Lyft, segment: {id: string; kat: string; hand: string}): Kallrorelse {
  if (!lyft.frames.length || lyft.frameCount !== lyft.frames.length || !(lyft.fps > 0)) throw Error(`Källsegment ${segment.id} saknar fullständiga rutor eller bildfrekvens.`);
  const grund = dollFrame(docka), referens = LIVE.dealer.styles[lyft.dealer].shouldersMiddle;
  const mittGrund = mitt(...grund.shoulders), handfel = {R: 0, L: 0};
  const frames = lyft.frames.map((f, i) => {
    if (!Number.isFinite(f.t) || (i > 0 && f.t <= lyft.frames[i - 1].t)) throw Error(`Källsegment ${segment.id} har ogiltig tid vid ruta ${i}.`);
    const mittKalla = tillDjup(mitt(f.R.s, f.L.s), referens[2]);
    const mitt0 = add(mittGrund, sub(mittKalla, referens)), halv = mul(unit(sub(f.L.s, f.R.s)), docka.place.shouldersApart / 2);
    // Lyftets axlar ligger i ett skattat fast djuplan. För en utsträckt arm bestämmer handleden hur långt bålen behöver luta fram.
    const behov = (s: Vec3, w: Vec3) => w[2] - s[2] - Math.sqrt(Math.max(0, (docka.upperArm + docka.forearm - 0.0001) ** 2 - (w[0] - s[0]) ** 2 - (w[1] - s[1]) ** 2));
    const fram = Math.min(docka.place.trunk * Math.sin(docka.mostLean), Math.max(0, behov(sub(mitt0, halv), f.R.w), behov(add(mitt0, halv), f.L.w)));
    const axelmitt = add(mitt0, [0, Math.sqrt(docka.place.trunk ** 2 - fram ** 2) - docka.place.trunk, fram]);
    const R = armFranKallan(docka, 'R', sub(axelmitt, halv), f.R), L = armFranKallan(docka, 'L', add(axelmitt, halv), f.L);
    if (!R.syns) handfel.R++;
    if (!L.syns) handfel.L++;
    const h = f.h ? tillDjup(f.h, grund.head[2] + fram) : add(grund.head, sub(axelmitt, mittGrund));
    const hv = f.h && f.hv ? add(h, sub(f.hv, f.h)) : f.huvud ? huvudMot(h, f.huvud) : undefined;
    const g = f.h && f.g ? add(h, sub(f.g, f.h)) : hv ?? KAMERA;
    return {t: f.t, R: R.limb, L: L.limb, h, g, ...(hv ? {hv} : {}), ...(f.huvud ? {ht: f.huvud[2]} : {}),
      ...(f.a ? {a: {...f.a}} : {}), card: null, synligaFingrar: {R: R.syns, L: L.syns}};
  });
  return {fps: lyft.fps, frameCount: frames.length, hip: grund.hip, doll: docka.name, frames, leavesShoe: -1, edge: [], folds: -1, rests: -1,
    kallsegment: {id: segment.id, kat: segment.kat, hand: segment.hand, dealer: lyft.dealer, sekunder: [frames[0].t, frames.at(-1)!.t], antalRutor: frames.length, saknadeHandrutor: handfel},
    made: {kalla: {dealer: lyft.dealer}}};
}
