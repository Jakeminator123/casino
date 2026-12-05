// Rörelser ur de uppmätta väntorna, fria fönstren och dealerns första giv i live-bj/data/lyft/fler.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE} from '../../../standarden/table-live.ts';
import {dollFrame, LIVE_DOLLS, type Doll} from '../../kropp/doll.ts';
import {turned} from '../../kropp/body.ts';
import {FINGERS, axesOf, between, local, placed, swung, type Axes} from '../../kropp/hand-pose.ts';
import {handFaults, thumbBends, TUMME} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, smooth, type Kant} from '../../kropp/lyft.ts';
import {bortvanda, lyftetsHander} from './handen.ts';
import {armbageSvang, armbageVinkel, armbagensVag, armIBalenAv, balenI, franMalet, iRullen, lodratt, overBordet} from './armen.ts';
import {last, tillDjup} from './lyftet.ts';
import {CASINO, HK, SIDOR, T, WK, clamp01, huvudMot, lerp, median, medianV, mitt, punkter, r4, rad, sha, vinkel, vinkelSkillnad, vridHand, type Frame, type Hand, type Kallnamn, type Kort, type Limb, type Lyft, type Sida} from './smasaker.ts';

type Pose = {hip: Vec3; frame: Frame};
/** Var källans händer vilar (live-bj/verktyg/segment.py): H1S är högern utsträckt mot lådan för använda kort. */
type Lagen = {hoger?: string; vanster?: string};
type Matning = Lyft & {ankare?: string; lagen?: Lagen; fran?: {ankare: string | null; lagen?: Lagen}; till?: {ankare: string | null; lagen?: Lagen}; kort?: unknown; rorelser?: {hoger?: {kat: string}[]}};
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

/**
 * SVEPET ÖVER BORDET, VÅRT EGET (Jakob 2026-12-02, anteckning 343: "Om detta är grunddockan så behöver vi här inte
 * följa den dealer ... helt"). Filmens handled ger vägen över bordet och takten. Handen är en lugn hand med handflatan
 * ned: ankarnas form (vilans platta hand som går över i den lätt krökta vid skon), vilans läge mot filten, och den pekar
 * som armen från axeln till handleden gör. Vilans avvikelse från armen tonas bort under svepets första SVEP_TONA och
 * skons tonas in under dess sista, så att fingrarna pekar framåt över bordet medan handen går tvärs det; pekar den åt
 * sidan tvärs kamerans bild ser den en tredjedel längre ut. Den lyfts högst SVEP_LUFT över filten mitt i svepet. Filmens
 * egen vridning följs inte: den vände handflatan mot kameran, vred handen 39° på en ruta, krökte fingrarna och spretade
 * dem, och lyfte handleden 8 cm.
 */
const SVEP_LUFT = 0.015, SVEP_TONA = 0.4;
const kurs = (v: Vec3) => Math.atan2(v[0], v[2]);
const runt = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
function lugnSvepande(doll: Doll, A: Hand, B: Hand, sA: Vec3, sB: Vec3) {
  const fran = runt(kurs(A.a.forward) - kurs(sub(A.w, sA))), till = runt(kurs(B.a.forward) - kurs(sub(B.w, sB)));
  const luftA = overBordet(A), luftB = overBordet(B);
  return (w: Vec3, s: Vec3, k: number, mitten: number, S: Vec3[]): Hand => {
    const mal = kurs(sub(w, s)) + fran * (1 - smooth(mitten / SVEP_TONA)) + till * smooth((mitten - 1 + SVEP_TONA) / SVEP_TONA);
    const a = langsFilten(between(A.a, B.a, k), [Math.sin(mal), 0, Math.cos(mal)]);
    return paFiltenInomRackhall(doll, s, {w, a, S}, luftA + (luftB - luftA) * k + SVEP_LUFT * Math.sin(Math.PI * mitten) ** 2);
  };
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

/** Handen `luft` över filten (overBordet). Når armen från axeln `s` inte dit flyttas handleden mot axeln längs filten;
 * lyft från den (armMal) skulle handen sväva: grunddockan 28 mm i insatsvilan och 4 cm mitt i svepet, Viktor 12 mm. */
function paFiltenInomRackhall(doll: Doll, s: Vec3, hand: Hand, luft: number): Hand {
  const nar = doll.upperArm + doll.forearm - 0.012;
  for (let varv = 0; varv < 2; varv++) {
    const w: Vec3 = [hand.w[0], hand.w[1] + luft - overBordet(hand), hand.w[2]];
    const dy = w[1] - s[1], bort = Math.hypot(w[0] - s[0], w[2] - s[2]), mest = Math.sqrt(Math.max(0, nar * nar - dy * dy));
    if (bort > mest) for (const i of [0, 2]) w[i] = s[i] + (w[i] - s[i]) * mest / bort;
    hand = {...hand, w};
  }
  return hand;
}

/** Ankarets hand i H1S (langsFilten), på filten som i vilan. */
function paFiltenVidSidan(doll: Doll, l: Limb, h: Hand, fram: Vec3): Hand {
  return paFiltenInomRackhall(doll, l.s, {...h, a: langsFilten(h.a, fram)}, overBordet(handAv(l, 'R')));
}

/**
 * VAR HÖGERN VILAR MOT LÅDAN I INSATSVILAN (Jakob 2026-12-03, nr 351 och 352: insatsvilan med armen nästan rak "ser bara
 * inte normalt ut"; DOMAR: vilan är avslappnad, armbågarna inte utsträckta). Lyftets handled ligger där filmens hand låg på
 * filten, men dockans axlar står längre från bordets kant än lyftets (som har dealerns djup antaget), så att dockan
 * sträckte armen till 155° i armbågen för att nå dit, och mer än så i svepet. Handen läggs i stället där en böjd arm lägger
 * den: i riktningen från axeln dit källans hand ligger, med armbågen INSATSVILAN.armbage (grader mellan överarm och
 * underarm), och minst INSATSVILAN.paFilten framför filtens kant (vilan A1: 10 cm); räcker armen inte dit åt sidan vrids
 * riktningen mot rakt fram. Handen pekar längs underarmen, böjd INSATSVILAN.utat grader mot lillfingret, som en avslappnad
 * hand på ett bord (aldrig mot tummen).
 */
const INSATSVILAN = {armbage: 120, paFilten: 0.08, utat: 20};
function vidLadan(doll: Doll, s: Vec3, lyft: Lyft, y: number): Vec3 {
  const ks = medianV(lyft.frames.map(f => f.R.s)), kw = medianV(lyft.frames.map(f => f.R.w));
  const ua = doll.upperArm, fa = doll.forearm, c = Math.cos(rad(INSATSVILAN.armbage));
  const rack = Math.sqrt(ua * ua + fa * fa - 2 * ua * fa * c), dy = y - s[1], plan = Math.sqrt(Math.max(0, rack * rack - dy * dy));
  let kurs = Math.atan2(kw[0] - ks[0], kw[2] - ks[2]);
  const framat = LIVE.edge[2] + INSATSVILAN.paFilten - s[2];
  if (plan * Math.cos(kurs) < framat) kurs = Math.sign(kurs) * Math.acos(Math.min(1, framat / plan));
  return [s[0] + plan * Math.sin(kurs), y, s[2] + plan * Math.cos(kurs)];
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
    const vidSidan = sida === 'R' && lyft.lagen?.hoger === 'H1S';
    if (vidSidan) h = paFiltenVidSidan(doll, l, {...h, w: vidLadan(doll, l.s, lyft, h.w[1])}, kallansFram(lyft, sida));
    let hand = armMal(doll, l.s, h);
    const malArmbage = medianV(lyft.frames.map(f => f[sida].e)), bal = {R: frame.R.s, L: frame.L.s, hip: vila.hip};
    let th = armbageVinkel(l.s, hand, malArmbage, doll, kantFor(doll), bal);
    // (högern mot lådan längs underarmen, lätt böjd mot lillfingret, INSATSVILAN.utat: källans hand pekade 30–40° ut från
    // underarmen, och på dockans böjda arm blev det en handled knäckt utåt; armbågen väljs om mot den handen)
    if (vidSidan) for (let varv = 0; varv < 2; varv++) {
      const k = kurs(sub(hand.w, armbageSvang(l.s, hand.w, th, doll))) - rad(INSATSVILAN.utat);
      hand = armMal(doll, l.s, paFiltenVidSidan(doll, l, hand, [Math.sin(k), 0, Math.cos(k)]));
      th = armbageVinkel(l.s, hand, malArmbage, doll, kantFor(doll), bal);
    }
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
    const lugn = svep && sida === 'R' ? lugnSvepande(doll, A, B, a.R.s, b.R.s) : null;
    // (högern mot lådan pekar som ankaret, i underarmens riktning, och vrids längs filten så som källans hand vrids från sin
    // egen mitt i stycket: inte dit källans hand pekar, 30–40° ut från dockans underarm)
    const kurs0 = sp.vinklar.length ? kurs(sp.vinklar[0].forward) : 0, kursMitt = kurs0 + median(sp.vinklar.map(v => runt(kurs(v.forward) - kurs0)));
    const sasomKallan = (vilaA: Axes, t: number): Vec3 => { const k = kurs(vilaA.forward) + runt(kurs(sp.vinklar[t].forward) - kursMitt); return [Math.sin(k), 0, Math.cos(k)]; };
    const mattaHander = sp.w.map((_, t) => {
      const k = smooth(t / slut), nar = Math.min(1, t / 12, (slut - t) / 12), ton = smooth(nar);
      const vilaA = between(A.a, B.a, k), vila = formMellan(A.S, B.S, k);
      const w = folj(sp.w, t, A.w, B.w);
      if (lugn) { const hand = lugn(w, axel[t][sida], k, t / slut, vila); return {w: hand.w, a: hand.a, vila, film: vila}; }
      const filmensA = sida === 'R' && hogerVidSidan ? langsFilten(vilaA, sasomKallan(vilaA, t)) : sp.vinklar[t];
      const a = between(vilaA, filmensA, ton);
      // Vänstern ger plats medan axlarna följer högerhanden, innan den drar sig tillbaka till skon.
      if (svep && sida === 'L') w[0] += 0.05 * svang[t];
      const film = sida === 'R' && hogerVidSidan ? vila : formMellan(vila, former[t], ton);
      return {w, a, vila, film};
    });
    const sign = sida === 'R' ? 1 : -1;
    const vilansFormer = m.ankare === 'A1S' ? insatsvilansFormer(mattaHander, sign) : null;
    const hander = mattaHander.map(({w, a, vila, film}, t) =>
      armMal(doll, axel[t][sida], {w, a, S: vilansFormer?.[t] ?? friForm(vila, film, a, sign)}));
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

