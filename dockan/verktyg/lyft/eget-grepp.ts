// Dockans grepp om sitt eget uppvända kort. Källans bana och kortets vändning kommer från givens byggare.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE} from '../../../standarden/table-live.ts';
import {turned} from '../../kropp/body.ts';
import type {Doll} from '../../kropp/doll.ts';
import {FINGERS} from '../../kropp/hand-pose.ts';
import {handFaults, handensSkala} from '../../kropp/hand-rule.ts';
import {BALL, BALL as KULA, smooth} from '../../kropp/lyft.ts';
import {armbagensVag, armbageSvang, armIBalenAv, balenI, iRullen, lodratt} from './armen.ts';
import {paKortet} from './kortet.ts';
import {dynansFlytt} from './dolt-kort.ts';
import {HK, T, WK, kortLagst, lerp, r4, rad, vinkel, type Frame, type Limb, type Sida} from './smasaker.ts';

type Tider = {meet: number; pull: number; leaves: number; vandFran: number; plan: number; ligger: number};
type Kort = Frame['card'];
const flytta = (h: Limb, d: Vec3): Limb => ({...h, w: r4(add(h.w, d)), p: h.p.map(p => r4(add(p, d)))});
const kortkoordinat = (v: Vec3, n: Vec3, l: Vec3, tv: Vec3): Vec3 => [dot(v, l), dot(v, tv), dot(v, n)];

// När kortets båda sidor är i luften sluter sig den närmaste fria dynan om ryggen. Rotationen vid
// knogen behåller fingerbenens längder. Pröva fingerregeln före valet, också där två fingrar är nära.
function slutNypet(p: Vec3[], card: Kort): Vec3[] {
  const s = handensSkala(p), avstand = (q: Vec3, j: number) => length(sub(q, paKortet(card, q, 0))) - BALL(j) * s - T/2;
  const fingrar = FINGERS.slice(1);
  const narmast = Math.min(...fingrar.flatMap(f => f.slice(1).map(j => dot(sub(p[j],card.c),card.n) < 0 ? avstand(p[j],j) : Infinity)));
  if (narmast <= 0.0004) return p;
  let best = p, kost = narmast;
  for (const finger of fingrar) {
    const rot = p[finger[0]];
    for (const j of finger.slice(1)) {
      if (dot(sub(p[j],card.c),card.n) >= 0 || avstand(p[j],j) > narmast + 0.012) continue;
      const dynan = sub(paKortet(card,p[j],0.0005),mul(card.n,BALL(j) * s + T/2));
      const axel = unit(cross(sub(p[j],rot),sub(dynan,rot)));
      for (let grad = 0.5; grad <= 15; grad += 0.5) {
        const q = [...p];
        for (const k of finger.slice(1)) q[k] = add(rot,turned(sub(p[k],rot), axel,rad(grad)));
        const luft = avstand(q[j],j);
        const ny = Math.abs(luft) + 0.00002 * grad;
        if (luft < -0.0005 || ny >= kost) continue;
        const fel = handFaults(q,1,null,card).some(f => f.fingers.includes(Math.floor((j-1)/4))
          && ['led','kortet','filten','i varandra','ordning','grannen'].includes(f.kind));
        if (!fel) {best = q; kost = ny;}
      }
    }
  }
  return best;
}

// Pröva tummens fäste längs kanten och handens vridning kring tumdynan. En förflyttning eller vridning
// av hela handen behåller den uppmätta fingerformen och alla benlängder. När kortet bärs griper en
// annan dyna om ryggen. Vid landningen kan tummen ensam pressa kortet mot filten.
function hogerGrepp(doll: Doll, h: Limb, card: Kort, villNypa: boolean, forra: Vec3[]): Limb {
  const n = unit(card.n), l = unit(card.l), tv = unit(cross(n, l));
  // (kulorna i handens egen storlek, hand-rule.ts handensSkala)
  const s = handensSkala(h.p), BALL = (j: number) => KULA(j) * s;
  const vid = paKortet(card, h.p[4], 0);
  const utgang = kortkoordinat(sub(vid, card.c), n, l, tv);
  const prova = (val: number[]) => {
    const [langs, tvars, fram, sida, roll] = val;
    const target = add(add(add(card.c, mul(l, Math.max(-HK/2, Math.min(HK/2, utgang[0] + langs)))),
      mul(tv, Math.max(-WK/2, Math.min(WK/2, utgang[1] + tvars)))), mul(n, BALL(4) + T/2 + 0.0002));
    const p = h.p.map(q => add(target, turned(turned(turned(sub(q, h.p[4]), l, fram), tv, sida), n, roll)));
    let felt = 0, intrang = 0, bakom = Infinity;
    for (const finger of FINGERS) for (let k = 1; k < finger.length; k++) {
      const j = finger[k], r = BALL(j);
      for (let b = 0; b <= 4; b++) {
        const q = lerp(p[j-1], p[j], b/4), v = kortkoordinat(sub(q, card.c), n, l, tv);
        const franLang = Math.max(0, Math.abs(v[0]) - HK/2), franTvar = Math.max(0, Math.abs(v[1]) - WK/2);
        const utanfor = Math.hypot(franLang, franTvar);
        felt = Math.max(felt, r - q[1]);
        const da = Math.hypot(utanfor, v[2]) - r;
        if (franLang < r - 0.001 && franTvar < r - 0.001) intrang = Math.max(intrang, r - (j <= 4 ? v[2] : Math.abs(v[2])));
        if ((b === 0 || b === 4) && j >= 5 && v[2] < 0) bakom = Math.min(bakom, Math.max(0, da));
      }
    }
    const flytt = length(sub(p[0], h.w)), vrid = Math.abs(fram) + Math.abs(sida) + Math.abs(roll);
    const rak = sub(p[0], h.s), avstand = length(rak);
    const boj = Math.acos(Math.max(-1, Math.min(1, (avstand**2 + doll.forearm**2 - doll.upperArm**2)/(2*avstand*doll.forearm))));
    const framHand = sub(p[9],p[0]);
    const vFel = Math.max(0, Math.abs(vinkel(rak, framHand) - boj) - rad(44), vinkel(sub(p[0],h.e), framHand) - rad(43));
    const skillnad = Math.max(...[0,4,8,12,16,20].map(j => length(sub(sub(p[j], h.p[j]), forra[j]))));
    const kost = 130 * Math.max(0, intrang - 0.0004) + 110 * Math.max(0, felt - 0.0005)
      + (villNypa ? 80 * Math.min(bakom, 0.1) : 0) + 95 * Math.max(0, avstand - doll.upperArm - doll.forearm + 0.009)
      + 3*vFel + flytt + 0.012 * vrid + 3.5 * skillnad;
    return {p, kost, bakom, skillnad};
  };
  const sok = (start: number[]) => {
    let val = start, best = prova(val);
    for (const skala of [1, 0.5, 0.25, 0.125]) for (let varv = 0; varv < 6; varv++) {
      let bytt = false;
      for (let ax = 0; ax < 5; ax++) for (const hall of [-1,1]) {
        const prov = [...val];
        prov[ax] += hall * skala * (ax < 2 ? 0.008 : rad(7));
        if (ax >= 2 && Math.abs(prov[ax]) > rad(35)) continue;
        const svar = prova(prov);
        if (svar.kost < best.kost - 1e-7) { best = svar; val = prov; bytt = true; }
      }
      if (!bytt) break;
    }
    const fel = handFaults(best.p, 1, null, card).filter(x => x.kind === 'kortet' || x.kind === 'filten');
    return {...best, kost: best.kost + 20*fel.length, fri: !fel.length && (!villNypa || best.bakom < 0.004)};
  };
  let best = sok([0,0,0,0,0]);
  if (!best.fri || best.skillnad > 0.020) {
    for (const langs of [-0.015,0.015]) for (const tvars of [-0.018,0.018]) for (const v of [-rad(15),rad(15)]) {
      const ny = sok([langs,tvars,v,-v,v]);
      if (ny.kost < best.kost) best = ny;
    }
  }
  const p = villNypa ? slutNypet(best.p, card) : best.p;
  return {...h, w: r4(p[0]), p: p.map(r4)};
}

function vinkelI(h: Limb): number {
  const linje = unit(sub(h.w, h.s)), lod = lodratt(linje), arm = sub(h.e, h.s);
  return Math.atan2(dot(arm, cross(linje, lod)), dot(arm, lod));
}

/** Armbågens möjliga cirkel krymper när högern sträcks mot handbytet. Om inget läge på
 * cirkeln ryms utanför kroppen tas minsta steg tillbaka. Efter bytet följer kortet med
 * den slutna handen längs filten, så att greppet och kortets höjd bevaras. */
function frigangVidBytet(frames: Frame[], doll: Doll, hip: Vec3, meet: number, ligger: number) {
  for (let t = 1; t < ligger; t++) {
    const f = frames[t], hand = f.R, inne = balenI(f.R.s, f.L.s, hip, doll);
    const fram = unit(sub(hand.p[9], hand.w)), hem = sub(hand.s, hand.w);
    const riktning = unit(t < meet ? hem : [hem[0], 0, hem[2]]);
    const passar = (w: Vec3) => {
      for (let g = 0; g < 360; g += 4) {
        const e = armbageSvang(hand.s, w, rad(g), doll);
        if (vinkel(sub(w, e), fram) <= rad(48.5) && armIBalenAv(f.R.s, f.L.s, hip, hand.s, e, w, doll, inne) <= 0.0007
          && iRullen({...hand, e, w}, doll).arm <= 0.0007) return true;
      }
      return false;
    };
    if (passar(hand.w)) continue;
    for (let mm = 1; mm <= 70; mm++) {
      const d = mul(riktning, mm/1000);
      if (!passar(add(hand.w, d))) continue;
      f.R = flytta(hand, d);
      if (t >= meet) {
        f.card = {...f.card, c: r4(add(f.card.c, d))};
        if (t <= meet + 2) f.L = flytta(f.L, d);
      }
      break;
    }
  }
}

export function egetGrepp(doll: Doll, ursprung: Frame[], hip: Vec3, tider: Tider, forstaKort = false): Frame[] {
  const {meet, pull, ligger, plan, vandFran} = tider;
  let forra: Vec3[] = ursprung[0].R.p.map(() => [0,0,0]);
  const frames = ursprung.map((f, t) => {
    if (!t || t === ursprung.length - 1) return {...f};
    let {L, R, card} = f;
    if (t < meet) {
      if (t >= pull) card = {...card, c: r4(add(card.c, [0, 0.0002 - kortLagst(card), 0]))};
      // Från ungefär sex graders lutning får fingret följa den resta kortkanten.
      const reserKortet = t > tider.leaves && card.n[1] > -0.995;
      L = flytta(L, mul(dynansFlytt(L.p, card, reserKortet), smooth(t / 3)));
    } else if (t <= meet + 2 && handFaults(L.p, -1, null, card).some(e => e.kind === 'kortet')) {
      const sign = Math.sign(dot(sub(L.p[9], card.c), card.n));
      for (let mm = 0; mm < 20; mm++) {
        L = flytta(L, mul(card.n, sign * 0.001));
        if (!handFaults(L.p, -1, null, card).some(e => e.kind === 'kortet')) break;
      }
    }
    if (forstaKort && t > pull && t < plan) {
      // Vänd kortet vid dealerns egen kortplats. Minska djupet på den del av
      // bågen som annars fortsätter ut mot spelaren och sedan går tillbaka.
      const framfor = Math.max(0, card.c[2] - ursprung[ligger].card.c[2]);
      const halvKortlangd = HK / 2;
      const dz = halvKortlangd * Math.tanh(framfor / halvKortlangd) - framfor;
      const d: Vec3 = [0, 0, dz];
      card = {...card, c: r4(add(card.c, d))};
      R = flytta(R, d);
      L = flytta(L, mul(d, 1 - smooth((t - meet) / 4)));
    }
    if (t > vandFran && t < plan) {
      const fall = Math.max(0, kortLagst(card) - kortLagst(ursprung[plan].card)) * smooth((t - vandFran) / 3);
      card = {...card, c: r4(add(card.c, [0, -fall, 0]))};
      R = flytta(R, [0, -fall, 0]);
    }
    if (t >= meet && t <= ligger) R = hogerGrepp(doll, R, card, t < plan && kortLagst(card) > 0.003, forra);
    else {
      const rak = sub(R.w, R.s), forLang = Math.max(0, length(rak) - doll.forearm - doll.upperArm + 0.009);
      R = flytta(R, mul(unit(rak), -forLang));
      const arm = unit(sub(R.w, R.e)), fram = unit(sub(R.p[9], R.w)), over = vinkel(fram, arm) - rad(46);
      if (over > 0) {
        const ax = unit(cross(fram, arm));
        R = {...R, p: R.p.map(p => r4(add(R.w, turned(sub(p,R.w), ax, over))))};
      }
      const lyft = Math.max(0, ...R.p.map((p,j) => BALL(j) * handensSkala(R.p) - p[1]));
      R = flytta(R, [0,lyft,0]);
    }
    forra = R.p.map((p,j) => sub(p, f.R.p[j]));
    return {...f, card, L, R};
  });
  frigangVidBytet(frames, doll, hip, meet, ligger);
  const kant = {z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: 0.006, handen: 0.2, rulle: true};
  for (const sida of ['L','R'] as Sida[]) {
    const armar = frames.map((f,t) => {
      const h = f[sida], fram = unit(sub(h.p[9], h.w)), bal = {R: f.R.s, L: f.L.s, hip};
      const inne = balenI(bal.R, bal.L, hip, doll);
      const vill = (e: Vec3) => {
        const balFel = Math.max(0, armIBalenAv(bal.R, bal.L, hip, h.s, e, h.w, doll, inne) - 0.0006);
        const vFel = Math.max(0, vinkel(sub(h.w, e), fram) - rad(47));
        return (length(sub(e, ursprung[t][sida].e))/0.03)**2 + (balFel / 0.0005)**2 + (vFel / 0.008)**2;
      };
      return {s: h.s, w: h.w, fram, bal, vill};
    });
    const vag = armbagensVag(armar, doll, kant, {forsta: vinkelI(frames[0][sida]), sista: vinkelI(frames.at(-1)![sida])});
    for (let t = 1; t < frames.length - 1; t++) {
      const f = frames[t], h = f[sida], inne = balenI(f.R.s, f.L.s, hip, doll);
      let e = armbageSvang(h.s, h.w, vag[t], doll);
      const fri = (q: Vec3) => vinkel(sub(h.w, q), armar[t].fram) <= rad(49)
        && armIBalenAv(f.R.s, f.L.s, hip, h.s, q, h.w, doll, inne) <= 0.0008 && iRullen({...h, e: q}, doll).arm <= 0.0008;
      if (!fri(e)) {
        for (let steg = 1; steg <= 180; steg++) {
          const kandidater = [-1,1].map(s => armbageSvang(h.s, h.w, vag[t] + rad(s*steg), doll));
          const forra = frames[t-1][sida].e;
          const nara = kandidater.filter(fri).sort((a,b) => length(sub(a, forra)) - length(sub(b, forra)))[0];
          if (nara) {e = nara; break;}
        }
      }
      f[sida] = {...h, e: r4(e)};
    }
  }
  return frames;
}
