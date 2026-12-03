// Dealerns andra kort. Vänstern skjuter kortet från skon till D.C2 med ryggen upp.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {arm, turned} from '../../kropp/body.ts';
import type {Doll} from '../../kropp/doll.ts';
import {axesOf, between, local, placed} from '../../kropp/hand-pose.ts';
import {handFaults, handensSkala} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, mjuk} from '../../kropp/lyft.ts';
import {kortPaPlats, paKortet} from './kortet.ts';
import {HK, T, UP, WK, clamp01, kortHorn, kortLagst, lerp, r4, type Frame, type Limb} from './smasaker.ts';

type Punkt = {t: number; L: Vec3};

function medHand(docka: Doll, led: Limb, axel: Vec3, handled: Vec3, punkter: Vec3[], armbage: Vec3): Limb {
  const ben = arm(axel, handled, sub(armbage, axel), docka);
  const justering = sub(ben.wrist, handled);
  return {...led, s: axel, e: r4(ben.elbow), w: r4(ben.wrist), p: punkter.map(p => r4(add(p, justering)))};
}

// När filten bär kortets underkant räcker en dyna på ryggen för att skjuta det.
// Flytta handen som en helhet, så att fingrarnas uppmätta leder och ben följer med.
export function dynansFlytt(p: Vec3[], kort: Frame['card'], vidResning = false): Vec3 {
  const langs = unit(kort.l), ut = mul(unit(kort.n), -1), tvars = unit(cross(kort.n, langs));
  const fingrar = [8, 12, 16, 20];
  // (kulorna i handens egen storlek, hand-rule.ts handensSkala: den mindre handens dynor ligger an mot ryggen, inte en
  // stor hands tjocklek från den)
  const s = handensSkala(p), kula = (j: number) => BALL(j) * s;
  const tillRygg = (j: number, vid: Vec3) => sub(add(paKortet(kort, vid, 0.002), mul(ut, kula(j) + T / 2)), p[j]);
  // När kortet reser sig kan samma dyna glida en bit längs ryggen. Leta efter
  // närmaste kontakt där hela handen ryms, innan handen måste byta finger.
  if (vidResning) {
    let bast: Vec3 | null = null, minst = Infinity;
    for (const j of fingrar) {
      for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
        const vid = add(p[j], add(mul(langs, u * 0.004), mul(tvars, v * 0.004)));
        const d = tillRygg(j, vid), stracka = length(d);
        if (stracka >= minst) continue;
        const korsar = handFaults(p.map(q => add(q, d)), -1, null, kort)
          .some(f => f.kind === 'kortet' || f.kind === 'filten');
        if (!korsar) {bast = d; minst = stracka;}
      }
    }
    if (bast) return bast;
  }
  const flyttar = fingrar.map(j => {
    const d = tillRygg(j, p[j]);
    let intrang = 0;
    p.forEach((q, k) => {
      const ny = add(q, d), relativ = sub(ny, kort.c);
      intrang = Math.max(intrang, kula(k) - ny[1]);
      if (Math.abs(dot(relativ, langs)) <= HK / 2 + kula(k) && Math.abs(dot(relativ, tvars)) <= WK / 2 + kula(k)) {
        intrang = Math.max(intrang, kula(k) + T / 2 - dot(relativ, ut));
      }
    });
    return {d, kostnad: 10 * intrang + length(d)};
  });
  return flyttar.sort((a, b) => a.kostnad - b.kostnad)[0].d;
}

export function doltKort(docka: Doll, skon: Frame, uttag: Frame[], punkter: Punkt[]) {
  // Samma ruta för persondockorna: kortet har just kommit ur mynningen och ligger plant, ännu i vänsterns hand.
  const plan = uttag.findIndex(f => f.card.n[1] < -0.999 && f.card.c[1] < 0.0015);
  if (plan < 0 || punkter.length < 2) throw Error('Det dolda kortet behöver ett plant uttag och en uppmätt handledsbana.');
  const leavesShoe = uttag.findIndex(f => length(sub(f.card.c, skon.card.c)) > 0.002);
  if (leavesShoe <= 0 || leavesShoe > plan) throw Error('Det dolda kortet behöver ett uttag ur skon före glidningen.');
  const filRuta = (L: Limb, card: Frame['card'], blick: Vec3): Frame => ({...skon, L, card, g: blick});
  const utUrSkon = unit([-skon.card.n[0], 0, -skon.card.n[2]]);
  const frames = uttag.slice(0, plan + 1).map((f, i) => {
    if (i === 0) return skon;
    const kontakt = mjuk(clamp01((i - leavesShoe + 8) / 8));
    let card = f.card;
    if (i >= leavesShoe) {
      card = {...card, c: r4(add(card.c, [0, 0.0001 - kortLagst(card), 0]))};
      // Skjut längs filten utanför nästa korts lutande plan innan kortet fälls fram.
      // Hela kortet får plats också mellan de sparade rutorna när orienteringen vrids.
      const djup = Math.max(...kortHorn(card).map(p => dot(sub(p, skon.card.c), skon.card.n)));
      const flytt = Math.max(0, djup + T + 0.0007) / -dot(utUrSkon, skon.card.n);
      card = {...card, c: r4(add(card.c, mul(utUrSkon, flytt)))};
    }
    const d = mul(dynansFlytt(f.L.p, card), kontakt);
    const L = medHand(docka, f.L, skon.L.s, add(f.L.w, d), f.L.p.map(p => add(p, d)), f.L.e);
    return filRuta(L, card, skon.g);
  });
  const drag = frames[plan], mal = kortPaPlats('D.C2');
  mal.c[1] = drag.card.c[1];
  const lang = dot(mal.l, drag.card.l) < 0 ? mul(mal.l, -1) : mal.l;
  const vrid = Math.atan2(drag.card.l[2] * lang[0] - drag.card.l[0] * lang[2], dot(drag.card.l, lang));
  const forsta = punkter[0].L, sista = punkter.at(-1)!.L, stracka = sub(sista, forsta);
  const grip = sub(drag.L.w, drag.card.c);
  const centrum = (u: number) => lerp(drag.card.c, mal.c, u);
  const malblick = [...mal.c] as Vec3;
  const stodfinger = [8, 12, 16, 20].reduce((a, b) => drag.L.p[a][1] < drag.L.p[b][1] ? a : b);
  for (const punkt of punkter.slice(1)) {
    // Längs filten följer kortet den andel av sträckan filmens handled redan har gått.
    const u = clamp01(dot(sub(punkt.L, forsta), stracka) / dot(stracka, stracka));
    const c = centrum(u), yaw = vrid * mjuk(u);
    const langNu = unit(turned(drag.card.l, UP, yaw)), kortNu = {...drag.card, c: r4(c), l: r4(langNu), n: [0,-1,0] as Vec3};
    // Lägg dynan vid kortets bakre hörn på skons sida innan vänstern passerar den vilande högerhanden.
    const horn = paKortet(kortNu, add(c, [1, 0, -1]), 0.003);
    const fingertopp = add(c, turned(sub(drag.L.p[stodfinger], drag.card.c), UP, yaw));
    const flytt = sub(horn, fingertopp);
    flytt[1] = 0;
    const w = add(add(c, turned(grip, UP, yaw)), mul(flytt, mjuk(clamp01(u / 0.45))));
    const p = drag.L.p.map(q => add(w, turned(sub(q, drag.L.w), UP, yaw)));
    const L = medHand(docka, drag.L, skon.L.s, w, p, drag.L.e);
    frames.push(filRuta(L, kortNu, lerp(skon.g, malblick, mjuk(u))));
  }
  const rests = frames.length - 1, landat = frames[rests];
  const A = landat.L, B = skon.L, a = axesOf(A.p,-1), b = axesOf(B.p,-1);
  const formA = local(A.p,a), formB = local(B.p,b);
  const tillbaka = 23;
  for (let j = 1; j < tillbaka; j++) {
    const u = j / tillbaka, k = mjuk(u);
    // Efter släppet går handleden upp och in mot dealern, fri från den parkerade högertummen.
    const w = add(lerp(A.w,B.w,k), mul([0, 0.038, -0.045], Math.sin(Math.PI*u)**2));
    const p = placed(formMellan(formA,formB,k), between(a,b,k),w);
    frames.push(filRuta(medHand(docka,A,B.s,w,p,lerp(A.e,B.e,k)), landat.card, lerp(malblick,skon.g,k)));
  }
  frames.push({...skon,card:landat.card});
  return {frames, rests, leavesShoe};
}
