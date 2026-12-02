// Rörelser ur de uppmätta väntorna, fria fönstren och dealerns första giv i live-bj/data/lyft/fler.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, liveFrame, liveSee} from '../../../standarden/table-live.ts';
import {dollFrame, LIVE_DOLLS, type Doll} from '../../kropp/doll.ts';
import {turned} from '../../kropp/body.ts';
import {FINGERS, axesOf, between, local, placed, swung, type Axes} from '../../kropp/hand-pose.ts';
import {handFaults, thumbBends, TUMME} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, smooth, type Kant} from '../../kropp/lyft.ts';
import {bortvanda, lyftetsHander} from './handen.ts';
import {fyll, jamna} from './jamningen.ts';
import {armbageSvang, armbageVinkel, armbagensVag, armIBalenAv, balenI, franMalet, iRullen, lodratt, overBordet} from './armen.ts';
import {last, tillDjup} from './lyftet.ts';
import {CASINO, HK, SIDOR, T, WK, clamp01, huvudMot, lerp, medianV, mitt, punkter, r4, rad, sha, vinkel, vinkelSkillnad, vridHand, type Frame, type Hand, type Kallnamn, type Kort, type Limb, type Lyft, type Sida} from './smasaker.ts';

type Pose = {hip: Vec3; frame: Frame};
/** Var källans händer vilar (live-bj/verktyg/segment.py): H1S är högern utsträckt mot lådan för använda kort. */
type Lagen = {hoger?: string; vanster?: string};
type Matning = Lyft & {ankare?: string; lagen?: Lagen; fran?: {ankare: string | null; lagen?: Lagen}; till?: {ankare: string | null; lagen?: Lagen}; kort?: unknown; rorelser?: {hoger?: {kat: string}[]}; handkontroll?: {sida: Sida; synligaSekunder: number[]}};
type Tider = {leaves: number; vandFran: number; plan: number; ligger: number; vila: number};
type In = {a1: Pose; a23: Pose; giv?: (lyft: Lyft, kalla: Kallnamn, fil: string) => {frames: Frame[]; hip: Vec3; times: Tider; liftFrom?: number}};
export type FlerPost = {id: string; fil: string; fran: string; till: string; kalla: Kallnamn; lyft: string; rutor: number; plats?: string; kort?: number};
const skriv = (fil: string, v: unknown) => writeFileSync(fil, JSON.stringify(v) + '\n');
const kortSokvag = (fil: string) => path.relative(CASINO, fil).split(path.sep).join('/');
const handAv = (l: Limb, sida: Sida): Hand => {
  const a = axesOf(l.p, sida === 'R' ? 1 : -1);
  return {a, w: l.w, S: local(l.p, a)};
};
const kantFor = (d: Doll): Kant => ({z: LIVE.edge[2], y: 0, radie: d.forearmSkin, luft: 0.006, handen: 0.2, rulle: true});
const armMal = (d: Doll, s: Vec3, hand: Hand) => {
  const hojd = Math.max(0, -overBordet(hand) + 0.0007);
  const w = add(hand.w, [0, hojd, 0]), till = sub(w, s);
  const langd = Math.min(length(till), d.upperArm + d.forearm - 0.012);
  return {...hand, w: add(s, mul(unit(till), langd))};
};

/** Ytterlägena läggs på samma ankare för alla klipp. Inuti klippet bevaras källans uppmätta väg, inklusive
 * omvägen i ett svep. Skillnaden mellan filmens och dockans ändpunkter fördelas över klippets hela längd. */
function folj(v: Vec3[], t: number, fran: Vec3, till: Vec3): Vec3 {
  const k = smooth(t / (v.length - 1));
  return add(v[t], lerp(sub(fran, v[0]), sub(till, v[v.length - 1]), k));
}

function pack(s: Vec3, e: Vec3, hand: Hand): Limb {
  return {s: r4(s), e: r4(e), w: r4(hand.w), k: 1, p: punkter(hand).map(r4)};
}

// Fingrar som skymmer varandra i filmens bild kan hamna på samma punkt eller göra en omöjlig böjning.
// Bevara så mycket av deras uppmätta form som går, med dockans avslappnade form som referens.
function formenArFri(p: Vec3[], axlar: Axes, sign: number) {
  const [mellan, ytter] = thumbBends(p);
  if (mellan > TUMME.mcp[1] - 1 || ytter > TUMME.ip[1] - 1) return false;
  const rum = placed(p.map(q => mul(q, 0.985)), axlar, [0,1,0]);
  return !handFaults(rum,sign,null,null).some(f => f.kind === 'led' || f.kind === 'i varandra');
}

function friForm(vila: Vec3[], film: Vec3[], axlar: Axes, sign: number): Vec3[] {
  if (formenArFri(film, axlar, sign)) return film;
  for (let steg = 19; steg > 0; steg--) {
    const form = formMellan(vila, film, steg / 20);
    if (formenArFri(form, axlar, sign)) return form;
  }
  return vila;
}

// I insatsvilan kan två tillåtna tumlägen ligga på var sin sida om ett finger.
// Följ den fria vägen från vilan och tona av innan nästa ruta blir trängre.
function insatsvilansFormer(rutor: {vila: Vec3[]; film: Vec3[]; a: Axes}[], sign: number) {
  const steg = rutor.map(({vila, film, a}) => {
    for (let i = 1; i <= 20; i++) {
      if (!formenArFri(formMellan(vila, film, i / 20), a, sign)) return i - 1;
    }
    return 20;
  });
  for (let t = 1; t < steg.length; t++) steg[t] = Math.min(steg[t], steg[t - 1] + 2);
  for (let t = steg.length - 2; t >= 0; t--) steg[t] = Math.min(steg[t], steg[t + 1] + 2);
  return rutor.map(({vila, film}, t) => formMellan(vila, film, steg[t] / 20));
}

/** Tumme mot lillfinger anger handflatans synliga sida även när knogarna står på kant i källans bild.
 * Pröva handens rullning och underarmens vridning runt deras egna längdaxlar. Handledsböjningen,
 * handens storlek och fingrarnas form består. Välj en sammanhängande väg för svepets öppning. */
function svepetsHand(frames: Frame[], matt: Matning) {
  const synligt = matt.frames.map(f => f.R.p ? sub(f.R.p[4], f.R.p[20]) : null);
  if (!synligt.some(Boolean)) return;
  const tumvag = jamna(fyll(synligt, lerp), 4);
  const bildSteg = (fran: Vec3, till: Vec3): Vec3 => {
    const a = liveSee(fran)!, b = liveSee(till)!;
    return [(b.x - a.x) / LIVE.camera.focalPx, (b.y - a.y) / LIVE.camera.focalPx, 0];
  };
  const toppar = [4, 8, 12, 16, 20];
  const ommatta = new Set(matt.handkontroll?.sida === 'R' ? matt.handkontroll.synligaSekunder : []);
  const uppmatt = toppar.map(k => jamna(fyll(matt.frames.map(f => f.R.p ? bildSteg(f.R.p[0], f.R.p[k]) : null), lerp), 4));
  const sista = Math.ceil((frames.length - 1) / 2);
  type Val = {a: Axes; steg: Vec3[]; dx: number; kostnad: number; fore: number};
  const vag: Val[][] = [];
  const oga = liveFrame().position;
  const ommatt = ommatta.size > 0;
  const vinkelsteg = ommatt ? 12 : 8;

  for (let t = 0; t <= sista; t++) {
    const l = frames[t].R, h = handAv(l, 'R'), fore = unit(sub(l.w, l.e)), bas = sub(l.p[4], l.p[20]);
    const filmhand = ommatta.has(matt.frames[t].t) ? matt.frames[t].R.p : null;
    const knogplan = filmhand ? unit(cross(sub(filmhand[5], filmhand[0]), sub(filmhand[17], filmhand[0]))) : null;
    const filmvinkel = knogplan && filmhand ? dot(knogplan, unit(sub(oga, filmhand[0]))) : 0;
    const motKameran = unit(sub(oga, l.w));
    const vikt = smooth(Math.min(1, t / 6, (sista - t) / 4));
    const tum = filmhand ? 0.75 * (filmhand[4][0] - filmhand[20][0]) + 0.25 * tumvag[t][0] : tumvag[t][0];
    const x = bas[0] + vikt * (tum - bas[0]);
    const val: Val[] = [], vidd = t === 0 || t === sista ? 0 : ommatt ? 144 : 112;
    for (let r = -vidd; r <= vidd; r += vinkelsteg) {
      const roll = rad(r), palm0 = turned(h.a.palm, h.a.forward, roll);
      for (let s = -vidd; s <= vidd; s += vinkelsteg) {
        const svang = rad(s), forward = turned(h.a.forward, fore, svang), palm = turned(palm0, fore, svang);
        const a = {forward, palm, across: cross(palm, forward)};
        if ((s || r) && overBordet({...h, a}) < -0.0002) continue;
        const p = placed(h.S, a, l.w), dx = p[4][0] - p[20][0];
        const felSida = Math.max(0, Math.abs(x) * 0.5 - Math.sign(x) * dx);
        const bildFel = toppar.reduce((sum, k, j) => {
          const mal = filmhand ? bildSteg(filmhand[0], filmhand[k]) : uppmatt[j][t];
          const d = sub(bildSteg(l.w, p[k]), mal);
          return sum + dot(d, d);
        }, 0);
        const normal = knogplan ? unit(cross(sub(p[5], p[0]), sub(p[17], p[0]))) : null;
        const bildvinkel = normal ? dot(normal, motKameran) : 0;
        // Filmens knogtriangel avgör vilken sida som syns. Djupkomponenten
        // har större osäkerhet, särskilt när handen passerar genom kantläge.
        const planFel = knogplan && normal ? 0.8 * (1 - dot(knogplan, normal)) + 0.8 * (bildvinkel - filmvinkel) ** 2 : 0;
        const kostnad = planFel + (dx - x) ** 2 + (ommatt ? 3 : 36) * felSida ** 2 + 0.00001 * (roll ** 2 + svang ** 2) + (ommatt ? 35 : 0.35) * vikt * bildFel;
        val.push({a, dx, steg: toppar.map(i => sub(p[i], ommatt ? l.w : l.p[i])), kostnad, fore: 0});
      }
    }

    // Behåll tummens mätta sida där någon ställning på den sidan också går fri från bordet.
    const sammaSida = val.filter(v => Math.sign(x) * v.dx >= Math.abs(x) * (ommatt ? 0.12 : 0.6));
    const denna = (filmhand && x < 0.015) || !sammaSida.length ? val : sammaSida;
    if (t > 0) for (const kandidat of denna) {
      let bast = Infinity;
      for (const [i, forra] of vag[t - 1].entries()) {
        const tidigare = t > 1 ? vag[t - 2][forra.fore] : forra;
        let kostnad = forra.kostnad;
        // Jämför ändringen av alla fem fingertoppar. En skymd tumme får inte ge ett enrutors ryck.
        for (let k = 0; k < toppar.length; k++) for (let j = 0; j < 3; j++) {
          const fart = kandidat.steg[k][j] - forra.steg[k][j];
          const acceleration = fart - forra.steg[k][j] + tidigare.steg[k][j];
          kostnad += ommatt ? 55 * (fart ** 2 + 2.5 * acceleration ** 2) : 0.5 * fart ** 2 + 2.5 * acceleration ** 2;
        }
        if (kostnad < bast) { kandidat.fore = i; bast = kostnad; }
      }
      kandidat.kostnad += bast;
    }
    vag.push(denna);
  }

  const axlar: Axes[] = [];
  let i = 0;
  for (let t = sista; t >= 0; t--) {
    const val = vag[t][i];
    axlar[t] = val.a;
    i = val.fore;
  }
  for (let t = 1; t < sista; t++) {
    const l = frames[t].R, h = handAv(l, 'R'), fore = unit(sub(l.w, l.e));
    const mitten = between(axlar[t], between(axlar[t - 1], axlar[t + 1], 0.5), ommatt ? 0.65 : 0.6);
    const a = ommatt ? between(mitten, between(axlar[Math.max(0, t - 2)], axlar[Math.min(sista, t + 2)], 0.5), 0.32) : mitten;
    let ny = {...h, a};
    const over = vinkel(ny.a.forward, fore) - rad(48);
    if (over > 0) ny = vridHand(ny, l.w, unit(cross(ny.a.forward, fore)), over);
    const kvitto = ommatta.has(matt.frames[t].t) ? matt.frames[t].R.p : null;
    const nytt = punkter(ny), onskad = kvitto ? kvitto[4][0] - kvitto[20][0] : tumvag[t][0];
    const kallansSida = Math.sign(onskad) * (nytt[4][0] - nytt[20][0]) >= Math.abs(onskad) * (ommatt ? -0.40 : 0.45);
    l.p = (overBordet(ny) < -0.0002 || !kallansSida ? placed(h.S, axlar[t], l.w) : nytt).map(r4);
  }
}

/** Hela handens form vrids mjukt mot underarmen där den bortvända handen i filmens bild annars
 * skulle knäcka handleden. Bara de rutor som överskrider dockans arbetsvinkel rättas. */
function armOchHand(doll: Doll, s: Vec3, h: Hand, th: number, skokort?: Kort): Limb {
  const friHand = (hand: Hand) => armMal(doll, s, skokort ? framforSkon(hand, skokort) : hand);
  let hand = friHand(h), e = armbageSvang(s, hand.w, th, doll);
  for (let varv = 0; varv < 4; varv++) {
    const fore = unit(sub(hand.w, e)), fram = unit(sub(punkter(hand)[9], hand.w)), over = vinkel(fram, fore) - rad(48);
    if (over <= 0.0001) break;
    hand = friHand(vridHand(hand, hand.w, unit(cross(fram, fore)), over));
    e = armbageSvang(s, hand.w, th, doll);
  }
  return pack(s, e, hand);
}

// I en väntan bär skon kortet. Hela handen måste stanna framför dess rygg också mellan två fingerleder.
function framforSkon(h: Hand, kort: Kort): Hand {
  const p = punkter(h), tvars = cross(kort.n, kort.l);
  let flytt = 0;
  for (const finger of FINGERS) for (let k = 1; k < finger.length; k++) {
    const j = finger[k], radie = Math.max(BALL(j), BALL(j - 1));
    for (let del = 0; del <= 4; del++) {
      const v = sub(lerp(p[j - 1], p[j], del / 4), kort.c);
      const vidKant = Math.max(Math.abs(dot(v, kort.l)) - HK / 2, Math.abs(dot(v, tvars)) - WK / 2) - radie;
      const ton = smooth(clamp01(1 - Math.max(0, vidKant) / 0.025));
      flytt = Math.max(flytt, ton * (dot(v, kort.n) + radie + T / 2));
    }
  }
  return {...h, w: add(h.w, mul(kort.n, -flytt))};
}

/** Åt vilket håll källans hand pekar i en väntan: medianen av lyftets handriktning, utan rutorna där MediaPipe har vänt handen bort. */
function kallansFram(lyft: Lyft, sida: Sida): Vec3 {
  const bort = bortvanda(lyft, sida), sign = sida === 'R' ? 1 : -1;
  return unit(medianV(lyft.frames.flatMap((f, t) => f[sida].p && !bort[t] ? [axesOf(f[sida].p!, sign).forward] : [])));
}

/**
 * HÖGERN UTSTRÄCKT MOT LÅDAN (H1S, insatsvilan) ligger på filten som i vilan och pekar längs filten dit källans hand pekar:
 * handens axlar är vilans, vridna kring lodlinjen. Som i en väntan i vilan (vantan.ts) tas bara det kameran ser, handens
 * riktning tvärs synlinjen; lyftets lutning är djup, som en kamera inte skiljer från höjd, och ställde handen på
 * fingertopparna med handleden 5 cm över filten. Vilans riktning rakt fram skulle böja handleden 38° mot tummen, mer än en
 * handled kan, och vika in tummens hud mot pekfingrets knoge.
 */
function langsFilten(a: Axes, fram: Vec3): Axes {
  const plan = (v: Vec3): Vec3 => unit([v[0], 0, v[2]]), fran = plan(a.forward), till = plan(fram);
  return {forward: swung(a.forward, fran, till), palm: swung(a.palm, fran, till), across: swung(a.across, fran, till)};
}

/** Ankarets hand i H1S (langsFilten). Når armen inte källans handled på filten flyttas handleden mot axeln längs filten;
 * lyft från den skulle handen sväva (grunddockan 28 mm, Viktor 12). */
function paFiltenVidSidan(doll: Doll, l: Limb, h: Hand, fram: Vec3): Hand {
  const vilansLuft = overBordet(handAv(l, 'R')), nar = doll.upperArm + doll.forearm - 0.012;
  let hand: Hand = {...h, a: langsFilten(h.a, fram)};
  for (let varv = 0; varv < 2; varv++) {
    const w: Vec3 = [hand.w[0], hand.w[1] + vilansLuft - overBordet(hand), hand.w[2]];
    const dy = w[1] - l.s[1], bort = Math.hypot(w[0] - l.s[0], w[2] - l.s[2]), mest = Math.sqrt(Math.max(0, nar * nar - dy * dy));
    if (bort > mest) for (const i of [0, 2]) w[i] = l.s[i] + (w[i] - l.s[i]) * mest / bort;
    hand = {...hand, w};
  }
  return hand;
}

/** Det gemensamma ankaret i insatsvilan eller spelarvilan. Placeringen följer medianen i Danilos längsta
 * klara väntan i bordets egna koordinater. Höjden räknas från hans uppmätta A1 och handens avslappnade form;
 * högern utsträckt mot lådan ligger på filten som i vilan (paFiltenVidSidan). */
function stillaAnkare(doll: Doll, vila: Pose, lyft: Matning, a1Lyft: Lyft): Pose {
  const frame: Frame = structuredClone(vila.frame);
  for (const [sida] of SIDOR) {
    const l = vila.frame[sida];
    let h = handAv(l, sida);
    const mal = (klipp: Lyft) => medianV(klipp.frames.map(f => f[sida].w));
    const bord = mal(lyft), vilaY = mal(a1Lyft)[1];
    h.w = [bord[0], h.w[1] + bord[1] - vilaY, bord[2]];
    if (sida === 'R' && lyft.lagen?.hoger === 'H1S') h = paFiltenVidSidan(doll, l, h, kallansFram(lyft, sida));
    const hand = armMal(doll, l.s, h);
    const malArmbage = medianV(lyft.frames.map(f => f[sida].e));
    const th = armbageVinkel(l.s, hand, malArmbage, doll, kantFor(doll), {R: frame.R.s, L: frame.L.s, hip: vila.hip});
    frame[sida] = armOchHand(doll, l.s, hand, th);
  }
  return {hip: vila.hip, frame};
}

export function fonster(doll: Doll, m: Matning, fran: Pose, till: Pose): Frame[] {
  const z = dollFrame(doll).shoulders[0][2], q = last(m, z), n = q.n, slut = n - 1;
  const a = fran.frame, b = till.frame, centrum = q.R.s.map((s, t) => mitt(s, q.L.s[t]));
  const rikt = q.L.s.map((s, t) => unit(sub(s, q.R.s[t])));
  const aDir = unit(sub(a.L.s, a.R.s)), bDir = unit(sub(b.L.s, b.R.s));
  const svep = m.rorelser?.hoger?.some(r => r.kat === 'SVEP');
  // Högern utsträckt mot lådan (H1S) hela klippet ligger på filten som i ankaret, med filmens handled och dit filmens hand
  // pekar längs filten (langsFilten), och ankarets form: som i en väntan i vilan (vantan.ts) bär inte lyftets fingrar där.
  // Handen vänder ryggen mot livekameran och tummen ligger bakom den (lyftets tumspets under pekfingrets rot, genom
  // filten), och lyftets fingrar böjs upp till 43° i knogen, som ställde handen på fingertopparna med handloven 4 cm upp.
  const hogerVidSidan = m.lagen ? m.lagen.hoger === 'H1S' : m.fran?.lagen?.hoger === 'H1S' && m.till?.lagen?.hoger === 'H1S';
  const svang: number[] = [];
  const axel = centrum.map((_, t) => {
    const mittpunkt = folj(centrum, t, mitt(a.R.s, a.L.s), mitt(b.R.s, b.L.s));
    let halv = mul(unit(folj(rikt, t, aDir, bDir)), length(sub(a.L.s, a.R.s)) / 2);
    if (svep) {
      // När högern sveper in över dealerns mitt följer axelpartiet med runt bålen. Filmens
      // handled ligger kvar på sin bana, medan höger överarm kommer fri från bröstkorgen.
      const w = folj(q.R.w, t, a.R.w, b.R.w), overMitt = dot(sub(w, mittpunkt), unit(halv));
      const ton = smooth(Math.min(t, slut-t) / 8) * smooth((overMitt + 0.20) / 0.28);
      svang[t] = ton;
      halv = turned(halv, [0,1,0], rad(49)*ton);
    }
    return {R: sub(mittpunkt, halv), L: add(mittpunkt, halv)};
  });
  const huvud = q.h.map(v => tillDjup(v, (a.h[2] + b.h[2]) / 2));
  const vinklar = (frame: Frame): Vec3 => {
    const v = vinkelSkillnad(sub(frame.hv ?? frame.g, frame.h), sub(huvudMot(frame.h, [0, 0, 0]), frame.h));
    return [-v[0], v[1], frame.ht ?? 0];
  };
  const franH = vinklar(a), tillH = vinklar(b);
  const frames = m.frames.map((_, t): Frame => {
    const h = folj(huvud, t, a.h, b.h), v = folj(q.huvudV, t, franH, tillH), k = smooth(t / slut);
    const ogen = q.ogon[t], hv = huvudMot(h, v);
    const g = huvudMot(h, [v[0] - ogen[0], v[1] + ogen[1], v[2]]);
    const tona = Math.max(0, Math.min(1, t / 9, (slut - t) / 9));
    const min: Record<string, number> = {};
    for (const key of Object.keys(a.a)) {
      const ankarvarde = (1 - k) * a.a[key] + k * (b.a[key] ?? a.a[key]);
      const matt = q.a[t][key];
      min[key] = Math.round(1000 * (matt === undefined ? ankarvarde : ankarvarde + tona * (matt - ankarvarde))) / 1000;
    }
    return {R: a.R, L: a.L, card: a.card, h: r4(h), hv: r4(hv), g: r4(lerp(lerp(a.g, b.g, k), g, tona)), ht: Math.round(v[2] * 10) / 10, a: min};
  });
  for (const [sida] of SIDOR) {
    const A = handAv(a[sida], sida), B = handAv(b[sida], sida), sp = q[sida];
    const former = lyftetsHander(m, sida, A.S, sp.bort).S;
    const matta = m.handkontroll?.sida === sida ? m.handkontroll.synligaSekunder : [];
    const mattaHander = sp.w.map((_, t) => {
      const k = smooth(t / slut), nar = Math.min(1, t / 12, (slut - t) / 12), ton = smooth(nar);
      const vilaA = between(A.a, B.a, k), vila = formMellan(A.S, B.S, k);
      // Svepets vridning väljs längre ned mot filmens knogar, med handen fri
      // från filten. Låt inte en osäker monokulär vridning först lyfta handleden.
      const tid = m.frames[t].t;
      const kringHanden = svep && matta.length ? smooth((tid - matta[0] + 0.13) / 0.13) * smooth((matta.at(-1)! + 0.20 - tid) / 0.20) : 0;
      const friVridning = kringHanden ? 0.3 + 0.7 * smooth(((tid - matta[0]) * m.fps - 1) / 5) : 0;
      const filmensA = sida === 'R' && hogerVidSidan ? langsFilten(vilaA, sp.vinklar[t].forward) : sp.vinklar[t];
      const a = between(vilaA, filmensA, ton * (1 - friVridning * kringHanden));
      const w = folj(sp.w, t, A.w, B.w);
      // Vänstern ger plats medan axlarna följer högerhanden, innan den drar sig tillbaka till skon.
      if (svep && sida === 'L') w[0] += 0.05 * svang[t];
      const film = sida === 'R' && hogerVidSidan ? vila : formMellan(vila, former[t], ton);
      return {w, a, vila, film, vilaA, kringHanden};
    });
    const sign = sida === 'R' ? 1 : -1;
    const vilansFormer = m.ankare === 'A1S' ? insatsvilansFormer(mattaHander, sign) : null;
    const hander = mattaHander.map(({w, a, vila, film, vilaA, kringHanden}, t) => {
      const hand = {w, a, S: vilansFormer?.[t] ?? friForm(vila, film, a, sign)};
      if (kringHanden) {
        const handled = armMal(doll, axel[t][sida], {...hand, a: vilaA}).w;
        const ruta = {...hand, w: handled};
        if (overBordet(ruta) >= -0.0002) return ruta;
        let min = 0, max = 1;
        for (let j = 0; j < 10; j++) {
          const mitt = (min + max) / 2;
          if (overBordet({...ruta, a: between(vilaA, a, mitt)}) >= -0.0002) min = mitt;
          else max = mitt;
        }
        return {...ruta, a: between(vilaA, a, min)};
      }
      return armMal(doll, axel[t][sida], hand);
    });
    const armar = hander.map((h, t) => {
      const e = folj(sp.e, t, a[sida].e, b[sida].e);
      return {s: axel[t][sida], w: h.w, fram: h.a.forward, bal: {...axel[t], hip: fran.hip}, vill: (x: Vec3) => franMalet(x, e)};
    });
    const armVinkel = (l: Limb) => {
      const rak = unit(sub(l.w, l.s)), lod = lodratt(rak), mot = sub(l.e, l.s);
      return Math.atan2(dot(mot, cross(rak, lod)), dot(mot, lod));
    };
    const vag = armbagensVag(armar, doll, kantFor(doll), {forsta: armVinkel(a[sida]), sista: armVinkel(b[sida])});
    for (let t = 0; t < n; t++) {
      const s = axel[t][sida];
      const skokort = a.card.n[1] < 0 && sida === 'L' ? a.card : undefined;
      let limb = armOchHand(doll, s, hander[t], vag[t], skokort);
      // Låt handleden höja sig över relingen när armbågen ligger an. En liten ändring här
      // behåller armbågens sammanhängande väg mellan rutorna.
      for (let varv = 0; varv < 3; varv++) {
        const djup = iRullen(limb, doll).arm;
        if (djup <= 0.0007) break;
        const hand = handAv(limb, sida);
        hand.w = add(hand.w, [0, djup * 1.8 + 0.0006, 0]);
        limb = armOchHand(doll, s, hand, vag[t], skokort);
      }
      if (svep) {
        const {R,L} = axel[t], inne = balenI(R,L,fran.hip,doll);
        const fri = (q: Limb) => armIBalenAv(R,L,fran.hip,q.s,q.e,q.w,doll,inne) <= 0.004
          && iRullen(q,doll).arm <= 0.0007 && vinkel(sub(q.p[9],q.w),sub(q.w,q.e)) < rad(49.5);
        if (!fri(limb)) {
          for (let grad = 1; grad <= 90; grad++) {
            const ny = [-1,1].map(k => ({...limb,e:r4(armbageSvang(s,limb.w,vag[t]+rad(k*grad),doll))})).find(fri);
            if (ny) {limb = ny; break;}
          }
        }
      }
      frames[t][sida] = limb;
    }
  }
  if (svep) svepetsHand(frames, m);
  frames[0] = a;
  frames[slut] = b;
  return frames;
}


function moment(namn: string, m: Matning): string {
  if (m.to === 'himself') return 'GIV-EGET';
  if (namn.includes('-hem-a3d-')) return 'HEM-TILL-VILAN';
  if (namn.includes('-hem-a23-')) return 'TILL-VILAN';
  if (namn.includes('-svep-')) return 'SVEP';
  if (namn.includes('-till-skon-')) return 'TILL-SKON';
  if (m.fran?.ankare !== m.till?.ankare) return 'BYT-VILA';
  if (namn.includes('-vila-')) return 'VILA-VARIANT';
  switch (m.ankare ?? m.fran?.ankare) {
    case 'A1S': return 'INSATS-VILA';
    case 'A2.3': return 'REDO-GRUND';
    default: return 'VILA-GRUND';
  }
}

export function korFler(doll: Doll, ut: string, lyftDir: string, indata: In, baraSvep = false): FlerPost[] {
  const dir = path.join(lyftDir, 'fler');
  // De här klippen har samma slags mätningar. Andra familjer i fler/ (t.ex. markerna) har sina egna byggare.
  const filer = baraSvep ? ['danilo-svep-a1s-a23.json'] : readdirSync(dir).filter(f => /^(danilo|frasse)-(stilla-|vila-\d+\.json$|dealern-kort-1\.json$|svep-a1s-a23\.json$|till-skon-a1-a23\.json$|hem-a23-a1v\.json$|hem-a3d-a1\.json$)/.test(f) && f.endsWith('.json')).sort();
  const las = (f: string): Matning => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const poses: Record<string, Pose> = {A1: indata.a1, 'A2.3': indata.a23};
  const ankarfiler: Record<string, string> = {A1: `ankare-vila-${doll.name}`, 'A2.3': `ankare-skon-${doll.name}`};
  const bas = 'danilo-stilla-a1-1.json', franA1 = las(bas);
  for (const id of ['A1S', 'A1V']) {
    const kalla = `danilo-stilla-${id.toLowerCase()}-1.json`;
    poses[id] = stillaAnkare(doll, indata.a1, las(kalla), franA1);
    ankarfiler[id] = `ankare-fler-${doll.name}-${id.toLowerCase()}`;
    if (!baraSvep) skriv(path.join(ut, ankarfiler[id] + '.json'), {namn: id, doll: doll.name, ...poses[id],
      about: 'Handledernas läge på filten ur Danilos stilla händer. Höjden räknas från hans uppmätta vila.',
      made: {lift: kortSokvag(path.join(dir, kalla)), vila: kortSokvag(path.join(dir, bas))}});
  }
  const poster: FlerPost[] = [];
  // Givens sista ruta ger A3DC1 per källa. Skriv båda innan en väg hem använder ställningen.
  const ordning = [...filer.filter(f => f.includes('-dealern-kort-')), ...filer.filter(f => !f.includes('-dealern-kort-'))];
  for (const f of ordning) {
    const lyftFil = path.join(dir, f), m = las(f), namn = f.slice(0, -5), fil = `lyft-${doll.name}-fler-${namn}`;
    const id = moment(namn, m), lyft = kortSokvag(lyftFil), kalla = m.dealer, marke = {kalla: kalla[0].toUpperCase() + kalla.slice(1)};
    const medKort = id === 'GIV-EGET', hemMedKort = namn.endsWith('-hem-a3d-a1');
    const fran = medKort ? 'A2.3' : hemMedKort ? 'A3DC1' : m.ankare ?? m.fran?.ankare;
    const till = medKort ? 'A3DC1' : m.ankare ?? m.till?.ankare;
    if (!fran || !till) throw Error(`${lyft}: uppmätt start- eller slutankare saknas.`);
    const nyckel = (id: string) => id === 'A3DC1' ? `${id}-${kalla}` : id;
    const start = poses[nyckel(fran)];
    let frames: Frame[], times: Tider | null = null, liftFrom = 0, kortfalt: Record<string, unknown> = {};
    if (medKort) {
      if (!indata.giv) throw Error(`${lyft}: givbyggaren saknas.`);
      const giv = indata.giv(m, kalla, lyftFil);
      times = giv.times; liftFrom = giv.liftFrom ?? 0;
      if (!(times.ligger >= times.leaves && times.vila >= times.ligger && times.vila < giv.frames.length)) throw Error(`${lyft}: ingen slutruta för dealerns kort.`);
      frames = giv.frames.slice(0, times.vila + 1);
      const frame = frames.at(-1)!;
      const kod = nyckel(till);
      poses[kod] = {hip: start.hip, frame};
      ankarfiler[kod] = `ankare-fler-${doll.name}-a3dc1-${kalla}`;
      skriv(path.join(ut, ankarfiler[kod] + '.json'), {namn: till, doll: doll.name, ...poses[kod],
        about: 'Sista ställningen i källans första giv till dealern, vid handens släpp.', made: {lift: lyft, ruta: times.vila}});
      kortfalt = {leavesShoe: times.leaves, edge: [times.vandFran, times.plan], folds: times.plan, rests: times.ligger, to: ['D.C1']};
    } else {
      const end = poses[nyckel(till)];
      if (!start || !end) throw Error(`${lyft}: dockans ankare ${fran} eller ${till} saknas.`);
      frames = fonster(doll, m, start, end);
      if (hemMedKort) {
        frames = frames.map(r => ({...r, card: start.frame.card}));
        kortfalt = {rests: 0, to: ['D.C1']};
      }
    }
    const post: FlerPost = {id, fil, fran, till, kalla, lyft, rutor: frames.length, ...(medKort || hemMedKort ? {plats: 'D.C1'} : {}), ...(medKort ? {kort: 1} : {})};
    poster.push(post);
    const kind = medKort ? 'uppmätt giv till dealern, riktad till bordets standardplats med greppet anpassat till dockans fingrar och filt'
      : hemMedKort ? 'uppmätt hemväg efter dealerns sista kort, riktad från första kortets ställning'
      : id === 'SVEP' ? 'uppmätt svep där dockans axelparti vrids för att ge båda armarna plats'
      : 'uppmätt rörelse i livebordets film, passad till dockans mått och gemensamma ankare';
    const ankarfil = (id: string) => `dockan/rorelser/${ankarfiler[nyckel(id)]}.json`;
    skriv(path.join(ut, fil + '.json'), {fps: m.fps, frameCount: frames.length, ankare: {borjan: fran, slut: till}, hip: start.hip,
      doll: doll.name, marke, ...kortfalt, about: `${marke.kalla}: ${kind} (${m.film_seconds.join('–')} s).`,
      made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: lyft, liftFrom, doll: doll.name, from: ankarfil(fran), to: ankarfil(till),
        moment: {id}, sources: {[lyft]: sha(lyftFil)}, kalla: {dealer: kalla, slag: kind, ...(medKort ? {grepp: 'anpassat till dockans hand, kortet och filten'} : {}), lyft, filmensSekunder: m.film_seconds}, times, ...(m.kort ? {kortsparet: m.kort} : {})}, frames});
  }
  return poster;
}

// Samma rörelsebyggare som en hel samling. Befintliga A1 och A2.3 kommer
// från respektive docka, A1S räknas fram ur samma stilla källhand som vanligt.
if (import.meta.main) {
  const [val, ...namn] = process.argv.slice(2);
  if (val !== '--svep' || !namn.length || namn.some(n => !Object.hasOwn(LIVE_DOLLS, n))) {
    throw Error('node dockan/verktyg/lyft/fler.ts --svep grund camila viktor');
  }
  const ut = path.join(CASINO, 'dockan/rorelser'), lyft = path.join(CASINO, 'live-bj/data/lyft');
  for (const n of namn) {
    const ankare = (del: string): Pose => JSON.parse(readFileSync(path.join(ut, `ankare-${del}-${n}.json`), 'utf8'));
    korFler(LIVE_DOLLS[n], ut, lyft, {a1: ankare('vila'), a23: ankare('skon')}, true);
  }
}

