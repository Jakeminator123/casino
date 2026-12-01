// Den allmänna insamlingen i en runda går via C1 på varje plats. Därifrån följer
// handen de kort som verkligen ligger på filten innan den fortsätter mot lådan.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE} from '../../standarden/table-live.ts';
import {skivan, BALL} from '../kropp/lyft.ts';
import {arm, turned} from '../kropp/body.ts';
import {nypMedTummen, swung} from '../kropp/hand-pose.ts';
import type {Bordssak, Frame, Motion, Sekvens} from './rorelse.ts';

type Lage = {c: Vec3; yaw: number};
type Sida = 'L' | 'R';
const sidor = ['L', 'R'] as const;
const upp: Vec3 = [0, 1, 0];
const vinkel = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const kurs = (p: Vec3, fran: Vec3) => Math.atan2(p[0] - fran[0], p[2] - fran[2]);
const avstand = (a: Vec3, b: Vec3) => length(sub(a, b));
const vrid = (p: number[], kring: Vec3, v: number) => add(kring, turned(sub(p as Vec3, kring), upp, v));
const lage = (b: Bordssak): Lage => ({c: b.c as Vec3, yaw: b.yaw ?? 0});

function luftTillBunt(p: number[], b: Bordssak) {
  const [x, y, z] = sub(p as Vec3, b.c as Vec3), v = b.yaw ?? 0;
  return Math.hypot(Math.max(0, Math.abs(x * Math.cos(v) - z * Math.sin(v)) - CARD.width / 2),
    Math.max(0, Math.abs(x * Math.sin(v) + z * Math.cos(v)) - CARD.height / 2),
    Math.max(0, -y, y - b.antal * CARD.thickness));
}

function ledMotHand(axel: Vec3, w: Vec3, pol: Vec3, ben: {upperArm: number; forearm: number}, fram: Vec3) {
  const bas = arm(axel, w, pol, ben), linje = unit(sub(w, axel)), fore = sub(bas.elbow, axel);
  const inom = (e: Vec3) => dot(unit(sub(w, e)), fram) >= Math.cos(48.5 * Math.PI / 180);
  if (inom(bas.elbow)) return bas;
  const sida = unit(sub(fore, mul(linje, dot(linje, fore))));
  const mot = unit(sub(mul(linje, dot(linje, fram)), fram));
  const kurs = Math.atan2(dot(linje, cross(sida, mot)), dot(sida, mot));
  const bage = (u: number) => add(axel, turned(fore, linje, kurs * u));
  // Bågen ligger runt axel–handledslinjen. Första godtagbara läge bevarar
  // greppet och båda benlängderna med minsta ändring av armbågens riktning.
  let lo = 0, hi = 1;
  for (let i = 0; i < 12; i++) {
    const mitt = (lo + hi) / 2;
    if (inom(bage(mitt))) hi = mitt;
    else lo = mitt;
  }
  return {...bas, elbow: bage(hi)};
}

function underHanden(f: Frame, bunt: Bordssak, mal: Lage, hip: Vec3): Frame {
  const start = lage(bunt), d = sub(mal.c, start.c), handvinkel = vinkel(mal.yaw - start.yaw);
  if (length(d) < 1e-8 && Math.abs(handvinkel) < 1e-8) return f;
  const balvinkel = vinkel(kurs(mal.c, hip) - kurs(start.c, hip));
  const deltar = (s: Sida) => f[s].p.some(p => luftTillBunt(p, bunt) < 0.016);
  const aktiva = sidor.filter(deltar);
  if (!aktiva.length) throw Error('Insamlingsvägen saknar handkontakt vid ' + bunt.c.join(', ') + '.');
  const tillKort = (p: number[]) => add(vrid(p, start.c, handvinkel), d);
  const mitt = (p: Vec3[]) => mul(p.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / p.length);
  const fran = unit(sub(mitt(aktiva.map(s => vrid(f[s].s, hip, balvinkel))), hip));
  const till = unit(sub(mitt(aktiva.map(s => tillKort(f[s].s))), hip));
  // Vrid bålen om höften mot de aktiva axlarnas nya läge. Samma vridning
  // bevarar avståndet mellan axlarna, ryggradens längd och huvudets läge på den.
  const foljBalen = (p: number[]) => add(hip, swung(sub(vrid(p, hip, balvinkel), hip), fran, till));
  const led = (s: Sida) => {
    const h = f[s], vid = aktiva.includes(s), axel = foljBalen(h.s);
    const ben = {upperArm: avstand(h.e as Vec3, h.s as Vec3), forearm: avstand(h.w as Vec3, h.e as Vec3)};
    let punkter = h.p.map(vid ? tillKort : foljBalen);
    if (!vid) {
      // Den fria handen ger den andra handen plats och går fri över relingen.
      const fri = Math.min(0.06, length(d) * 0.45);
      const lyft = Math.max(0, ...punkter.map((p, j) => (skivan({kantZ: LIVE.edge[2], skivaY: 0}, p[0], p[2]) ?? 0)
        + (j ? BALL(j) : 0.0185) + fri - p[1]));
      punkter = punkter.map(p => add(p, [0, lyft, 0]));
    }
    const w = punkter[0], ut = unit(sub(vrid(h.s, hip, balvinkel), vrid(f[s === 'L' ? 'R' : 'L'].s, hip, balvinkel)));
    const bor = vid ? tillKort(h.e) : add(foljBalen(h.e), sub(w, foljBalen(h.w)));
    const pol = add(sub(bor, axel), mul(add(mul(ut, 0.82), [0, vid ? 0 : 0.8, 0.18]), length(d)));
    const ik = vid ? ledMotHand(axel, w, pol, ben, unit(sub(punkter[9], w))) : arm(axel, w, pol, ben);
    if (!vid) {
      const fore = unit(sub(w, ik.elbow)), fram = unit(sub(punkter[9], w));
      const extra = Math.max(0, Math.acos(Math.max(-1, Math.min(1, dot(fore, fram)))) - 48 * Math.PI / 180);
      if (extra) punkter = punkter.map(p => add(w, turned(sub(p, w), unit(cross(fram, fore)), extra)));
    }
    return {...h, s: axel, e: ik.elbow, w: ik.wrist, p: punkter.map(p => add(p, sub(ik.wrist, w)))};
  };
  return {...f, L: led('L'), R: led('R'), h: foljBalen(f.h), g: add(f.g as Vec3, d),
    ...(f.hv ? {hv: add(f.hv as Vec3, d)} : {})};
}

/** Håll ett slutet tumgrepp även när den verkliga bunten är tjockare eller tunnare. */
export function tummeVidBunt(f: Frame, bunt: Bordssak, antal: number) {
  if (!bunt.tumgrepp || !antal || antal === bunt.antal) return;
  const p = f.R.p as Vec3[], hojd = (antal - bunt.antal) * CARD.thickness * bunt.tumgrepp;
  const pol = add(sub(p[2], p[1]), mul([0, 5.4, 6.25], Math.max(0, hojd)));
  f.R = {...f.R, p: nypMedTummen(p, add(p[4], [0, hojd, 0]), pol)};
}

export function behallKortensLagen(m: Motion, lagda: Sekvens['lagda']): Frame[] | null {
  const original = m.insamling?.allaPlatser ?? m.frames;
  const hogar = original[0].bord?.filter(b => b.slag === 'kortbunt' && b.plats) ?? [];
  const stolar = hogar.map(b => b.plats);
  if (!['D', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].every(s => stolar.includes(s))) return null;
  const kvar = lagda.map(({plats, kort}, i) => {
    // Äldre egna givar kan sakna platsnamnet. Mittpunkten på filten avgör
    // vilken av de åtta ansatserna handen ska använda för just det kortet.
    const c: Vec3 = [kort.c[0], kort.c[1] - CARD.thickness / 2, kort.c[2]];
    if (!plats || !stolar.includes(plats.split('.')[0])) {
      const narmast = hogar.reduce((a, b) => avstand(a.c as Vec3, c) <= avstand(b.c as Vec3, c) ? a : b);
      plats = narmast.plats + '.egen' + i;
    }
    return {slag: 'kortbunt' as const, plats, antal: 1, c, yaw: Math.atan2(kort.l[0], kort.l[2])};
  });
  const lager: NonNullable<Bordssak['kortlagen']> = [];
  const frames: Frame[] = [], hip = m.hip as Vec3;
  const lagg = (f: Frame, bunt?: Bordssak, vid?: Lage, vidUpptag = false) => {
    const antal = lagda.length - kvar.length, frame = {...f};
    const underHand = antal + (vidUpptag ? 1 : 0);
    frame.bord = bunt && antal ? [{...bunt, ...(vid ?? {}), antal, kortlagen: [...lager]}, ...kvar] : [...kvar];
    if (bunt && underHand) {
      if (bunt.tumgrepp) tummeVidBunt(frame, bunt, underHand);
      else if (bunt.plats === 'hand') {
        const mall = {...bunt, ...(vid ?? {})};
        for (const s of sidor) {
          const h = frame[s];
          const luft = Math.min(...h.p.map(p => luftTillBunt(p, mall)));
          const foljer = Math.max(0, Math.min(1, (0.020 - luft) / 0.009));
          // Fingerdynan följer högens verkliga överkant när handen skjuter den.
          const dy = (underHand - bunt.antal) * CARD.thickness * foljer;
          if (Math.abs(dy) < 1e-8) continue;
          const p = h.p.map(q => add(q as Vec3, [0, dy, 0])), axel = h.s as Vec3;
          const ik = ledMotHand(axel, p[0], sub(h.e as Vec3, axel), {upperArm: avstand(axel, h.e as Vec3), forearm: avstand(h.e as Vec3, h.w as Vec3)}, unit(sub(p[9], p[0])));
          frame[s] = {...h, e: ik.elbow, w: ik.wrist, p: p.map(q => add(q, sub(ik.wrist, p[0])))};
        }
      }
    }
    frames.push(frame);
  };
  for (const [i, f] of original.entries()) {
    const bunt = f.bord?.find(b => b.plats === 'hand' || b.plats === 'lada');
    const fore = original[i - 1]?.bord ?? [];
    const stol = fore.find(b => stolar.includes(b.plats) && !f.bord?.some(s => s.plats === b.plats));
    lagg(f, bunt);
    if (!stol || !bunt) continue;
    const start = lage(bunt);
    let nu = start;
    const framTill = (mal: Lage) => {
      // Handen kan samla kortet från båda kortändarna. Ett tidigare lagt
      // kort med texten åt andra hållet behåller den vändningen i bunten.
      const d = sub(mal.c, nu.c), v = vinkel(2 * (mal.yaw - nu.yaw)) / 2;
      const steg = Math.ceil(m.fps * Math.max(length(d) / 0.48, Math.abs(v) / 2.8));
      for (let j = 1; j <= steg; j++) {
        const u = j / steg, k = u * u * (3 - 2 * u);
        const vid = {c: add(nu.c, mul(d, k)), yaw: nu.yaw + v * k};
        lagg(underHanden(f, bunt, vid, hip), bunt, vid);
      }
      nu = {...mal, yaw: nu.yaw + v};
    };
    const grupp = kvar.filter(b => b.plats?.split('.')[0] === stol.plats);
    while (grupp.length) {
      grupp.sort((a, b) => avstand(nu.c, a.c) - avstand(nu.c, b.c));
      const kort = grupp.shift()!;
      framTill(lage(kort));
      const stallaHanden = underHanden(f, bunt, nu, hip);
      lagg(stallaHanden, bunt, nu, true);
      const hand = frames.at(-1)!;
      const bar = hand.bord?.find(b => b.plats === 'hand') ?? kort;
      if (!sidor.some(s => hand[s].p.some(p => luftTillBunt(p, bar) <= 0.012))) {
        throw Error('Handen når inte ' + kort.plats + ' i kortets sparade läge på filten.');
      }
      // Handen/bunten står still mitt på det utlagda kortet innan det tas upp.
      // Kortet utgör nu buntens understa lager, med samma mittpunkt och vinkel.
      kvar.splice(kvar.indexOf(kort), 1);
      lager.unshift({x: 0, z: 0, yaw: vinkel(kort.yaw - nu.yaw)});
      lagg(stallaHanden, bunt, nu);
    }
    framTill(start);
  }
  return frames;
}
