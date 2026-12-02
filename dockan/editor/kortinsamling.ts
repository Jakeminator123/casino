// Den allmänna insamlingen i en runda går via C1 på varje plats. Därifrån följer
// handen de kort som verkligen ligger på filten innan den fortsätter mot lådan.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE, liveCardCorners, liveCardHeading, liveCardOutline, liveOverlap} from '../../standarden/table-live.ts';
import {skivan, BALL} from '../kropp/lyft.ts';
import {arm, turned} from '../kropp/body.ts';
import {dollNamed, type Doll} from '../kropp/doll.ts';
import {armIBalenAv, BALEN, iRullen} from '../kropp/armkontakt.ts';
import {oppnaBartummen, tumstodPaBunten} from '../kropp/bartumme.ts';
import {nypMedTummen, nypPaKortytan} from '../kropp/hand-pose.ts';
import {handFaults} from '../kropp/hand-rule.ts';
import {foljBenen} from './filmens-ben.ts';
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

/** Ett uttryckligt bord får vara tomt. Varje stol eller dealer har sju
 * adresserade kort och varje kort kan ligga på bordet en gång. */
export function arBordskort(v: unknown): v is string[] {
  return Array.isArray(v) && v.length <= 56 && v.every(k => typeof k === 'string' && /^(D|P[1-7])\.C[1-7]$/.test(k)) && new Set(v).size === v.length;
}

/** Kort filnamn för samma uppställning i alla kameror. En bit per kort på
 * varje plats räcker även för samtliga 56. Tagningen bär de fulla namnen. */
export function bordskortsnamn(kort: readonly string[]): string {
  const mask = new Map<string, number>();
  for (const id of kort) {
    const [plats, nr] = id.split('.C');
    mask.set(plats, (mask.get(plats) ?? 0) | 1 << (Number(nr)-1));
  }
  return 'bord-' + ([...mask.keys()].sort().map(p => p.toLowerCase() + mask.get(p)!.toString(16)).join('-') || 'tomt');
}

/** Fristående insamling använder standardens kortplatser. I en spelad
 * sekvens tar behallKortensLagen i stället kortens verkliga slutlägen. */
export function insamlingForUppstallning(m: Motion, kort: readonly string[]): Motion {
  if (m.made?.moment?.id !== 'KORT-IN') throw Error('Bordskort kan väljas för rörelsen Samla in korten.');
  if (!arBordskort(kort)) throw Error('Välj unika kort från D.C1–D.C7 eller P1.C1–P7.C7.');
  const ytor: {horn: Vec3[]; lager: number}[] = [];
  const lagda = [...kort].sort().map(plats => {
    const p = LIVE.cards[plats], horn = liveCardCorners(plats)!;
    const lager = ytor.reduce((hogst, q) => liveOverlap(horn, q.horn) ? Math.max(hogst, q.lager + 1) : hogst, 0);
    ytor.push({horn, lager});
    const yaw = -liveCardHeading(p);
    return {ruta: 0, plats, kort: {c: [p.at[0], (lager + 0.5) * CARD.thickness, p.at[2]], l: [Math.sin(yaw), 0, Math.cos(yaw)], n: [0, 1, 0]}};
  });
  const frames = behallKortensLagen(m, lagda);
  if (!frames) throw Error('Rörelsen saknar insamlingsväg för de valda kortplatserna.');
  const om = !kort.length ? 'Tom filt. Dockan går från A1 direkt till A1S.'
    : 'Kort på valda platser. Kroppens väg och greppet anpassas till filten och buntens tjocklek. Vid slasken följer rörelsen Danilos slutspår och dess återgång till A1S.';
  return {...m, frames, frameCount: frames.length, about: om,
    ...(m.insamling ? {insamling: {...m.insamling, bordskort: [...kort]}} : {})};
}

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

function underHanden(f: Frame, bunt: Bordssak, mal: Lage, hip: Vec3, docka: Doll, medBunt: (r: Frame) => Frame = r => r): Frame {
  const start = lage(bunt), d = sub(mal.c, start.c), handvinkel = vinkel(mal.yaw - start.yaw);
  if (length(d) < 1e-8 && Math.abs(handvinkel) < 1e-8) return medBunt(f);
  const balvinkel = vinkel(kurs(mal.c, hip) - kurs(start.c, hip));
  const deltar = (s: Sida) => f[s].p.some(p => luftTillBunt(p, bunt) < 0.016);
  const aktiva = sidor.filter(deltar);
  if (!aktiva.length) throw Error('Insamlingsvägen saknar handkontakt vid ' + bunt.c.join(', ') + '.');
  const tillKort = (p: number[]) => add(vrid(p, start.c, handvinkel), d);
  const mitt = (p: Vec3[]) => mul(p.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / p.length);
  const fran = unit(sub(mitt(aktiva.map(s => vrid(f[s].s, hip, balvinkel))), hip));
  const till = unit(sub(mitt(aktiva.map(s => tillKort(f[s].s))), hip));
  // Vid samma spelares hög kan armen oftast nå nästa kort själv. Låt bålen
  // följa en liten del av handen, och luta mer först när armens räckvidd kräver det.
  const axel = cross(fran, till), norm = length(axel), vridaxel = unit(axel);
  const lutning = Math.atan2(norm, dot(fran, till));
  const bal = (p: number[], andel: number) => {
    const kringHoften = sub(vrid(p, hip, andel * balvinkel), hip);
    return norm < 1e-9 ? add(hip, kringHoften) : add(hip, turned(kringHoften, vridaxel, andel * lutning));
  };
  const nar = (andel: number) => aktiva.every(s => {
    const h = f[s], rackvidd = length(sub(h.e as Vec3,h.s as Vec3)) + length(sub(h.w as Vec3,h.e as Vec3));
    return length(sub(tillKort(h.p[0]),bal(h.s,andel))) <= rackvidd - 0.006;
  });
  let andel = 0.15;
  if (!nar(andel)) {
    let lo = andel, hi = 1;
    for (let i=0; i<10; i++) {
      const mitt = (lo + hi) / 2;
      if (nar(mitt)) hi = mitt; else lo = mitt;
    }
    andel = hi;
  }
  const foljBalen = (p: number[]) => bal(p, andel);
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
    const w = punkter[0], ut = unit(vrid(sub(h.s as Vec3, f[s === 'L' ? 'R' : 'L'].s as Vec3), [0,0,0], andel * balvinkel));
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
  const stallning = () => medBunt({...f, L: led('L'), R: led('R'), h: foljBalen(f.h), g: add(f.g as Vec3, d),
    ...(f.hv ? {hv: add(f.hv as Vec3, d)} : {})});
  const fria = (pose: Frame) => sidor.every(s => {
    const h = pose[s], rulle = iRullen({e: h.e as Vec3, w: h.w as Vec3, p: h.p as Vec3[]}, docka);
    return rulle.arm < 0.0007 && rulle.hand < 0.0007 &&
      armIBalenAv(pose.R.s as Vec3, pose.L.s as Vec3, hip, h.s as Vec3, h.e as Vec3, h.w as Vec3, docka) < BALEN.tol - 0.0004;
  });
  let pose = stallning();
  if (!fria(pose)) {
    let lo = andel, hi = 1;
    for (let i=0; i<10; i++) {
      andel = (lo + hi) / 2;
      if (fria(stallning())) hi = andel; else lo = andel;
    }
    andel = hi;
    pose = stallning();
  }
  return pose;
}

/** Håll ett slutet tumgrepp även när den verkliga bunten är tjockare eller tunnare. */
export function tummeVidBunt(f: Frame, bunt: Bordssak, antal: number) {
  if (!bunt.tumgrepp || !antal || antal === bunt.antal) return;
  const p = f.R.p as Vec3[], tjocklek = (antal - bunt.antal) * CARD.thickness;
  // En tunn bunt böjer tummen längre under handflatan. Under den första
  // uppvridningen flyttas kontaktpunkten från dynans kant mot dess mitt.
  const iVridningen = f.kallruta === undefined ? Math.max(0, Math.min(1, bunt.c[1]/0.040, (0.198-bunt.c[1])/0.045)) : 0;
  const hojd = (tjocklek + Math.min(0, Math.max(-0.0012,tjocklek/3)) * iVridningen) * bunt.tumgrepp;
  const pol = f.kallruta === undefined ? add(sub(p[2], p[1]), mul([0, 5.4, 6.25], Math.max(0, hojd))) : sub(p[2], p[1]);
  const dyna = add(p[4], [0, hojd, 0]);
  const mal = hojd > 0 ? tumstodPaBunten(p, dyna, bunt.c as Vec3, bunt.yaw ?? 0, bunt.tumgrepp, true) : dyna;
  f.R = {...f.R, p: anpassatNyp(p, mal, pol, bunt)};
  f.anpassadTumme = true;
}

export function anpassatNyp(p: Vec3[], mal: Vec3, pol: Vec3, bunt?: Bordssak) {
  const grepp = bunt ? nypPaKortytan(p, mal, pol, bunt.c as Vec3, bunt.yaw ?? 0, CARD.width, CARD.height) : nypMedTummen(p, mal, pol);
  const skaver = (q: Vec3[]) => handFaults(q, 1, null, null).some(e => e.fingers.includes(0));
  if (!skaver(grepp)) return grepp;
  function runtRoten(punkt: Vec3, steg: number) {
    const axel = unit(sub(punkt, p[1]));
    for (let grader = 0; grader <= 45; grader += steg) {
      for (const tecken of grader ? [1,-1] : [1]) {
        const q = nypMedTummen(p, punkt, turned(pol, axel, tecken * grader * Math.PI / 180));
        if (!skaver(q) && avstand(q[4], punkt) < 0.0007) return q;
      }
    }
  }
  const fast = runtRoten(mal, 1);
  if (fast || !bunt) return fast ?? grepp;
  // En tjock bunt flyttar även tumdynans naturliga kontaktpunkt. Låt
  // dynan rulla högst sin egen radie längs översta kortets yta.
  const yaw = bunt.yaw ?? 0;
  for (let mm = 1; mm <= BALL(4) * 1000; mm++) {
    for (let n = 0; n < 8; n++) {
      const v = yaw + n * Math.PI / 4;
      const punkt = add(mal, [mm / 1000 * Math.sin(v), 0, mm / 1000 * Math.cos(v)]);
      if (luftTillBunt([punkt[0], bunt.c[1], punkt[2]], bunt) > 0) continue;
      const fri = runtRoten(punkt, 3);
      if (fri) return fri;
    }
  }
  return grepp;
}

/** Kort som redan lagts i slasken syns under nästa rörelse. En andra bunt
 * faller mot deras överkant och blir de översta lagren vid första kontakt. */
export function medKortenISlasken(f: Frame, gamla: Bordssak): Frame {
  const saker = f.bord ?? [], ny = saker.find(b => b.plats === 'lada');
  if (!ny) return {...f, bord: [...saker, gamla]};
  const andra = saker.filter(b => b !== ny);
  if (ny.c[1] > gamla.c[1] + gamla.antal * CARD.thickness)
    return {...f, bord: [...andra, gamla, {...ny, plats: 'overLadan'}]};
  const lagen = (b: Bordssak) => b.kortlagen ?? Array.from({length: b.antal}, (_, id) => ({id, x: 0, z: 0, yaw: 0}));
  const fore = lagen(gamla), efter = lagen(ny);
  const yaw = (ny.yaw ?? 0) - (gamla.yaw ?? 0);
  const dv = turned(sub(ny.c as Vec3, gamla.c as Vec3), upp, -(gamla.yaw ?? 0));
  const start = 1 + Math.max(-1, ...fore.map((p, i) => p.id ?? i));
  const kortlagen = fore.concat(efter.map((p, i) => {
    const v = add(turned([p.x, 0, p.z], upp, yaw), dv);
    return {...p, id: start + i, yaw: yaw + p.yaw, x: v[0], z: v[2]};
  }));
  return {...f, bord: [...andra, {...gamla, antal: gamla.antal + ny.antal, kortlagen}]};
}

const mellan = (a: number[], b: number[], k: number): Vec3 => add(a as Vec3, mul(sub(b as Vec3, a as Vec3), k));
const buren = (f: Frame) => f.bord?.find(b => b.plats === 'hand');

/** Gå utan stopp mellan två bevarade ställningar. När bunten ligger under
 * fingrarna följer den samma linje över filten. */
function genvag(a: Frame, b: Frame, fps: number, bar: boolean): Frame[] {
  const A = buren(a), B = buren(b);
  const stracka = Math.max(...sidor.map(s => avstand(a[s].w as Vec3, b[s].w as Vec3)),
    A && B ? avstand(A.c as Vec3, B.c as Vec3) : 0);
  const steg = Math.max(2, Math.ceil(fps * stracka / 0.62)), frames: Frame[] = [];
  for (let i = 1; i < steg; i++) {
    const u = i / steg, k = u * u * (3 - 2 * u);
    const f: Frame = {...a, h: mellan(a.h, b.h, k), g: mellan(a.g, b.g, k)};
    if (a.hv || b.hv) f.hv = mellan(a.hv ?? a.g, b.hv ?? b.g, k);
    if (a.ht !== undefined || b.ht !== undefined) f.ht = (a.ht ?? 0) * (1 - k) + (b.ht ?? 0) * k;
    for (const s of sidor) {
      const led = a[s], slut = b[s];
      const luft = bar ? 0 : Math.min(0.055, 0.22 * avstand(led.w as Vec3, slut.w as Vec3)) * Math.sin(Math.PI * u);
      const upp: Vec3 = [0, luft, 0];
      const hand = {...led, s: mellan(led.s, slut.s, k), e: mellan(led.e, slut.e, k), w: add(mellan(led.w, slut.w, k), upp),
        p: led.p.map((p, j) => add(mellan(p, slut.p[j], k), upp)), k: led.k * (1 - k) + slut.k * k};
      const deltar = bar && A && B && led.p.some(p => luftTillBunt(p, A) < 0.016) && slut.p.some(p => luftTillBunt(p, B) < 0.016);
      // En längre förflyttning kan vrida handflatan nästan ett kvarts varv.
      // Blanda då själva ledernas vinklar och behåll bara stöddynans bana.
      foljBenen(hand, led, slut, k, s, s === 'L' ? 'R' : 'L');
      if (deltar && A && B) {
        const toppar = [4, 8, 12, 16, 20];
        const gap = (j: number) => luftTillBunt(led.p[j], A) + luftTillBunt(slut.p[j], B);
        const topp = toppar.reduce((a,b) => gap(a) <= gap(b) ? a : b);
        const till = sub(mellan(led.p[topp], slut.p[topp], k), hand.p[topp]);
        hand.w = add(hand.w, till); hand.p = hand.p.map(p => add(p, till));
      }
      hand.e = ledMotHand(hand.s, hand.w, sub(hand.e, hand.s), {upperArm: avstand(led.s as Vec3, led.e as Vec3), forearm: avstand(led.e as Vec3, led.w as Vec3)}, unit(sub(hand.p[9], hand.w))).elbow;
      f[s] = hand;
    }
    if (A && B) {
      const bunt = {...A, c: mellan(A.c, B.c, k), yaw: (A.yaw ?? 0) + vinkel((B.yaw ?? 0) - (A.yaw ?? 0)) * k};
      f.bord = a.bord!.map(obj => obj === A ? bunt : obj);
    }
    frames.push(f);
  }
  return frames;
}

/** De åtta ställningarna är mall för samma bord. Behåll de upptag som
 * används, överlämningen mitt på bordet om vänstern samlar, och högertummens
 * upptag på vägen in i lådan. Inga kort på bordet ger enbart A1 → A1S. */
function vagForPlatser(m: Motion, original: Frame[], valda: Set<string>): Frame[] {
  const fps = m.fps;
  if (!valda.size) {
    const a = {...original[0], bord: []}, b = {...original.at(-1)!, bord: []};
    return [a, ...genvag(a, b, fps, false), b];
  }
  if (valda.size === 8) return original;
  const bar = new Set<number>([0, original.length - 1]);
  const filmd = valda.has('D') && ['P1','P2','P3','P4'].every(p => !valda.has(p))
    ? filmensDealerupptag(m, original) : null;
  const harVanster = !filmd && [...valda].some(p => ['D', 'P1', 'P2', 'P3', 'P4'].includes(p));
  let forstaUpptag = Infinity;
  let dealer = -1;
  for (let i = 1; i < original.length; i++) {
    const fore = original[i-1].bord ?? [], nu = original[i].bord ?? [];
    const stol = fore.find(s => s.plats && /^(D|P[1-7])$/.test(s.plats) && !nu.some(b => b.plats === s.plats))?.plats;
    if (!stol) continue;
    if (stol === 'D') dealer = i;
    if (valda.has(stol)) { bar.add(i); forstaUpptag = Math.min(forstaUpptag, i); }
    if (stol === 'P4' && harVanster) for (let f = i - Math.ceil(fps * 0.35); f <= i + Math.ceil(fps * 0.30); f++) bar.add(f);
    if (stol === 'P7') for (let f = i - (forstaUpptag < i ? Math.ceil(fps * 0.36) : 0); f < original.length; f++) bar.add(f);
  }
  const val = [...bar].sort((a,b) => a-b), rutor = [original[0]];
  const mall = (i: number) => i === dealer && filmd ? filmd : original[i];
  for (let i = 1; i < val.length; i++) {
    const a = val[i-1], b = val[i];
    if (b-a > 1) rutor.push(...genvag(mall(a), mall(b), fps, a >= forstaUpptag));
    rutor.push(mall(b));
  }
  return rutor;
}

/** I Danilos runda tar högern dealerns egna kort. När bara högra delen av
 * bordet återstår kan samma hand fortsätta hela vägen till slasken. Välj
 * det observerade D-upptag som ligger närmast vår kortplats och behåll
 * dess fingerställning när de få centimeternas skillnad passas till filten. */
function filmensDealerupptag(m: Motion, original: Frame[]): Frame | null {
  const d = original[0].bord?.find(o => o.plats === 'D');
  if (!d || !m.insamling) return null;
  let bast: Frame | null = null, minst = Infinity;
  for (const f of m.frames) {
    const b = buren(f), kvar = f.bord?.find(o => o.plats === 'D');
    if (b && avstand(b.c as Vec3, d.c as Vec3) < minst && sidor.every(s =>
      !handFaults(f[s].p as Vec3[], s === 'R' ? 1 : -1, null, null).length)) {
      bast = f; minst = avstand(b.c as Vec3, d.c as Vec3);
    }
    if (!kvar) break;
  }
  const mal = original.find(f => !f.bord?.some(o => o.plats === 'D')), b = bast && buren(bast);
  if (!bast || !b || !mal) return null;
  const riktad = underHanden(bast, b, lage(d), m.hip as Vec3, dollNamed(m.doll ?? 'grund'));
  return {...riktad, bord: mal.bord!.map(obj => obj.plats === 'hand' ? {...obj, c: [...d.c], yaw: d.yaw} : obj)};
}

/** I Danilos segment och i den omriktade vägen förs bunten in genom samma
 * öppning. Följ filmspårets kropp, hand och lådans egna faser från det
 * gemensamma läget, sedan dess befintliga återgång till A1S. */
function tillKallansSlut(m: Motion, vag: Frame[]): Frame[] {
  if (!m.insamling || !vag.some(buren)) return vag;
  const slut = (f: Frame) => f.bord?.find(b => b.plats === 'lada');
  const oppning = slut(m.frames.at(-1)!);
  if (!oppning) return vag;
  const axel = (f: Frame) => {
    const b = buren(f);
    return !!b && b.c[1] > LIVE.box.height && Math.hypot(b.c[0]-oppning.c[0], b.c[2]-oppning.c[2]) < 0.006;
  };
  const fran = vag.findIndex(axel), till = m.frames.findIndex(axel);
  if (fran < 0 || till < 0) return vag;
  return [...vag.slice(0, fran + 1), ...genvag(vag[fran], m.frames[till], m.fps, true),
    ...m.frames.slice(till).map((f, j) => ({...f, kallruta: till + j}))];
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
    const id = i, rygg = kort.n[1] < 0;
    return {slag: 'kortbunt' as const, plats, antal: 1, c, yaw: Math.atan2(kort.l[0], kort.l[2]),
      kortlagen: [{id, kortplats: plats, x: 0, z: 0, yaw: 0, ...(rygg ? {rygg: true} : {})}]};
  });
  const lager: NonNullable<Bordssak['kortlagen']> = [];
  const kontur = (b: Bordssak, fri = 0) => liveCardOutline(b.c as Vec3, (b.yaw ?? 0) * 180 / Math.PI, fri);
  const konturer = new Map(kvar.map(k => [k, kontur(k)]));
  const valda = new Set(kvar.map(k => k.plats!.split('.')[0]));
  const vag = tillKallansSlut(m, vagForPlatser(m, original, valda));
  const frames: Frame[] = [], hip = m.hip as Vec3, docka = dollNamed(m.doll ?? 'grund');
  const medBunt = (f: Frame, bunt?: Bordssak, vid?: Lage, vidUpptag = false, nyssUpptaget = false) => {
    const antal = lagda.length - kvar.length, frame = {...f};
    const mall = bunt && {...bunt, ...(vid ?? {})};
    frame.filmgrepp = mall && !mall.tumgrepp && Math.min(...f.L.p.map(p => luftTillBunt(p, mall))) < Math.min(...f.R.p.map(p => luftTillBunt(p, mall))) ? 'L' : 'R';
    const underHand = antal + (vidUpptag ? 1 : 0);
    let lyft = 0;
    if (mall?.plats === 'hand' && antal && kvar.length && mall.c[1] < CARD.thickness * 7) {
      // Bunten går upp på de liggande korten innan deras papper överlappar.
      // Vid själva upptaget ligger det nyaste kortet kvar på sin starthöjd.
      const horn = kontur(mall, nyssUpptaget ? 0 : 0.012);
      lyft = kvar.reduce((n,k) => liveOverlap(horn, konturer.get(k)!) ? Math.max(n, k.c[1] + CARD.thickness - mall.c[1]) : n, 0);
    }
    frame.bord = mall && antal ? [{...mall, c: add(mall.c as Vec3,[0,lyft,0]), antal, kortlagen: [...lager]}, ...kvar] : [...kvar];
    if (bunt && mall && underHand) {
      if (bunt.tumgrepp) tummeVidBunt(frame, mall, underHand);
      if (bunt.plats === 'hand' && (!bunt.tumgrepp || lyft)) {
        for (const s of sidor) {
          const h = frame[s];
          const luft = Math.min(...h.p.map(p => luftTillBunt(p, mall)));
          const foljer = Math.max(0, Math.min(1, (0.020 - luft) / 0.009));
          // Fingerdynan följer högens verkliga överkant när handen skjuter den.
          const dy = (lyft + (bunt.tumgrepp ? 0 : (underHand - bunt.antal) * CARD.thickness)) * foljer;
          if (Math.abs(dy) < 1e-8) continue;
          const p = h.p.map(q => add(q as Vec3, [0, dy, 0])), axel = h.s as Vec3;
          const ik = ledMotHand(axel, p[0], sub(h.e as Vec3, axel), {upperArm: avstand(axel, h.e as Vec3), forearm: avstand(h.e as Vec3, h.w as Vec3)}, unit(sub(p[9], p[0])));
          frame[s] = {...h, e: ik.elbow, w: ik.wrist, p: p.map(q => add(q, sub(ik.wrist, p[0])))};
        }
      }
    }
    return frame;
  };
  for (const [i, f] of vag.entries()) {
    const bunt = f.bord?.find(b => b.plats === 'hand' || b.plats === 'lada');
    const fore = vag[i - 1]?.bord ?? [];
    const stol = fore.find(b => b.plats && valda.has(b.plats) && !f.bord?.some(s => s.plats === b.plats));
    frames.push(medBunt(f, bunt));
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
        frames.push(underHanden(f, bunt, vid, hip, docka, r => medBunt(r, bunt, vid)));
      }
      nu = {...mal, yaw: nu.yaw + v};
    };
    const grupp = kvar.filter(b => b.plats?.split('.')[0] === stol.plats);
    while (grupp.length) {
      // Två kort som överlappar ligger i bestämd höjdordning. Nå det
      // översta först; andra fria kort kan tas i närhetsordning.
      const fria = grupp.filter(k => !grupp.some(b => b.c[1] > k.c[1] + 0.00005 && liveOverlap(konturer.get(k)!, konturer.get(b)!)));
      const kort = fria.reduce((a, b) => avstand(nu.c, a.c) <= avstand(nu.c, b.c) ? a : b);
      grupp.splice(grupp.indexOf(kort), 1);
      framTill(lage(kort));
      frames.push(underHanden(f, bunt, nu, hip, docka, r => medBunt(r, bunt, nu, true)));
      const hand = frames.at(-1)!;
      const bar = hand.bord?.find(b => b.plats === 'hand') ?? kort;
      if (!sidor.some(s => hand[s].p.some(p => luftTillBunt(p, bar) <= 0.012))) {
        throw Error('Handen når inte ' + kort.plats + ' i kortets sparade läge på filten.');
      }
      // Handen/bunten står still mitt på det utlagda kortet innan det tas upp.
      // Kortet utgör nu buntens understa lager, med samma mittpunkt och vinkel.
      kvar.splice(kvar.indexOf(kort), 1);
      lager.unshift({...kort.kortlagen[0], x: 0, z: 0, yaw: vinkel(kort.yaw - nu.yaw)});
      frames.push(underHanden(f, bunt, nu, hip, docka, r => medBunt(r, bunt, nu, false, true)));
    }
    framTill(start);
  }
  const slapp = frames.findIndex(f => f.bord?.some(b => b.plats === 'lada'));
  if (slapp > 0 && frames[slapp-1].anpassadTumme) {
    oppnaBartummen(frames,slapp);
    for (const f of frames.slice(slapp)) delete f.anpassadTumme;
  }
  return frames;
}
