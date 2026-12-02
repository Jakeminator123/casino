import {CARD, add, cross, dot, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import type {Doll} from '../../kropp/doll.ts';
import {BALL} from '../../kropp/lyft.ts';
import {arm, turned} from '../../kropp/body.ts';
import {thumbBends, TUMME} from '../../kropp/hand-rule.ts';
import {axesOf, nypMedTummen} from '../../kropp/hand-pose.ts';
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

/** Placera den främre kortänden under pek- och långfingrets böjda ytterleder.
 * Tumleden rundar långsidan och dynan kommer in på kortets undersida. */
function runtKanten(f: Frame, radie: number) {
  const {card, R: {p}} = f, n = unit(card.n), l = unit(card.l), a = unit(cross(n, l));
  const tum = sub(p[4], card.c), tvars = Math.abs(dot(tum, a)) / halv[0] >= Math.abs(dot(tum, l)) / halv[1];
  const kant = tvars ? a : l, ut = tvars ? l : a, bredd = halv[tvars ? 0 : 1], langd = halv[tvars ? 1 : 0];
  const fram = Math.sign(dot(sub(p[9], p[0]), ut)) || 1;
  const boj = add(mul(add(p[7], p[11]), 0.3), mul(add(p[8], p[12]), 0.2));
  const flytt = mul(ut, clamp(dot(sub(boj, card.c), ut) - fram * langd, -0.02, 0.02));
  const franMitt = sub(tum, flytt), vidKanten = dot(franMitt, kant);
  const inUnder = clamp(Math.sign(vidKanten) * (bredd - radie * 0.86) - vidKanten, -0.015, 0.015);
  const mal = add(franMitt, mul(kant, inUnder));
  const pil = (card.b?.[0] ?? 0) * (dot(mal, a) / halv[0]) ** 2 + (card.b?.[1] ?? 0) * (dot(mal, l) / halv[1]) ** 2;
  const tumflytt = add(mul(kant, inUnder), mul(n, radie * 1.45 - dot(mal, n) - pil));
  const led = sub(p[4], p[3]), langsYtan = unit(sub(led, mul(n, dot(led, n))));
  const hand = [...p];
  flyttaDyna(hand, 1, tumflytt, add(langsYtan, mul(n, -0.25)));
  const barled = sub(hand[4], hand[3]);
  // Fördela böjen mellan tummens två leder när den kommer in under kortet.
  // Spetsen stannar på samma punkt medan ytterleden rundar kanten.
  const mjukTumme = nypMedTummen(hand, hand[4], sub(hand[3], hand[1]));
  const ytter = add(mul(unit(barled), 0.25), mul(unit(sub(mjukTumme[4], mjukTumme[3])), 0.75));
  flyttaDyna(hand, 1, [0, 0, 0], ytter);
  const langsaxel = mul(l, -Math.sign(dot(tum, a)));
  return {flytt, spets: sub(hand[4], p[4]), led: sub(barled, led), rundning: sub(sub(hand[4], hand[3]), barled), langsaxel};
}

function tummeIPosen(p: Vec3[], spets: Vec3, vrid: Vec3) {
  const led = sub(p[4], p[3]);
  const prova = (del: number) => {
    const hand = [...p];
    flyttaDyna(hand, 1, mul(spets, del), add(led, mul(vrid, del)));
    return hand;
  };
  const ryms = (hand: Vec3[]) => {
    const [mellan, ytter] = thumbBends(hand);
    return mellan <= TUMME.mcp[1] && ytter <= TUMME.ip[1];
  };
  const mal = prova(1);
  if (ryms(mal)) return mal;
  let lag = 0, hog = 1;
  for (let j = 0; j < 10; j++) {
    const mitt = (lag + hog) / 2;
    if (ryms(prova(mitt))) lag = mitt;
    else hog = mitt;
  }
  return lag ? prova(lag) : p;
}

/** Efter handbytet rullar högern med kortet kring underarmen. När kortet
 * vänds leder tumdynan pappret ned till filten. */
export function barMedKanten(frames: Frame[], vand: number, plant: number, docka: Doll) {
  const sista = Math.max(1, Math.min(vand - 1, plant - 1)), forsta = Math.min(4, sista);
  const radie = docka.hand?.topp?.thumb ?? BALL(4);
  const grepp = frames.slice(forsta, sista + 1).map(f => ({...runtKanten(f, radie), axlar: axesOf(f.R.p, 1)}));
  for (let i = 1; i < plant; i++) {
    const f = frames[i], stall = grepp[clamp(i, forsta, sista) - forsta];
    const ut = mjukt((i - sista) / (plant - sista)), vikt = mjukt(i / forsta) * (1 - ut);
    const fran = stall.axlar, till = axesOf(f.R.p, 1);
    const folj = (v: Vec3) => mul(urHandensAxlar([dot(v, fran.forward), dot(v, fran.palm), dot(v, fran.across)], till, 1), vikt);
    let c = add(f.card.c, folj(stall.flytt));
    const vander = mjukt((i - sista) / 2);
    const p = [...tummeIPosen(f.R.p, folj(stall.spets), folj(add(stall.led, mul(stall.rundning, 1 - vander))))];
    const n = unit(f.card.n), l = unit(f.card.l), a = unit(cross(n, l));
    const tumled = sub(p[4], p[3]), boj = f.card.b ?? [0, 0];
    const motDynan = radie * (1.44 + vander * (clamp(1.43 + 0.78 * dot(unit(tumled), n), 0.83, 1.58) - 1.44));
    if (i >= vand) {
      const q = sub(p[4], c);
      const x = dot(q, a), z = dot(q, l), u = clamp(x, -halv[0] + radie, halv[0] - radie), v = clamp(z, -halv[1] + radie, halv[1] - radie);
      const pil = (f.card.b?.[0] ?? 0) * (u / halv[0]) ** 2 + (f.card.b?.[1] ?? 0) * (v / halv[1]) ** 2;
      const d = add(add(mul(a, x - u), mul(l, z - v)), mul(n, dot(q, n) + pil - motDynan));
      const foljer = vander * mjukt((plant - i) / 2);
      c = add(c, mul(d, foljer));
    }
    // När källans tumme kommer in från sidan kan själva ytterleden möta
    // pappret före spetsen. Fingrarna ovanpå följer med till det stödet.
    let hud = Infinity;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const q = sub(add(p[3], mul(tumled, t)), c);
      hud = Math.min(hud, stod({x: dot(q, a), y: dot(q, n), z: dot(q, l), r: motDynan, topp: 4}, 0, 0, boj, true));
    }
    const franTummen = clamp(hud, -0.006, 0) * mjukt(i / forsta) * mjukt((plant - i) / 2);
    if (franTummen < 0) {
      const d = mul(n, franTummen);
      c = add(c, d);
      for (const knoge of [5, 9, 13, 17]) flyttaDyna(p, knoge, d);
    }
    const axel = unit(sub(f.R.w, f.R.e)), vrid = (v: Vec3) => turned(v, axel, -21 * Math.PI / 180 * vikt);
    const omHandleden = (v: Vec3) => add(f.R.w, vrid(sub(v, f.R.w)));
    // Sänk den fria långsidan sju grader kring greppet. Hand och kort följs
    // åt kring tumstödet. Källans egen vändning tar sedan vid.
    const langs = unit(vrid(folj(stall.langsaxel)));
    const vinkel = dot(langs, langs) > 0 ? 7 * Math.PI / 180 * mjukt(i / forsta) * (1 - vander) : 0;
    const lut = (v: Vec3) => turned(v, langs, vinkel), vidTummen = omHandleden(p[4]);
    const punkt = (v: Vec3) => r4(add(vidTummen, lut(sub(omHandleden(v), vidTummen))));
    const w = punkt(f.R.w);
    const e = vinkel ? r4(arm(f.R.s, w, sub(f.R.e, f.R.s), docka).elbow) : f.R.e;
    frames[i] = {...f, R: {...f.R, w, e, p: p.map(punkt)}, card: {...f.card,
      c: punkt(c), l: r4(lut(vrid(f.card.l))), n: r4(lut(vrid(f.card.n)))}};
  }
}
