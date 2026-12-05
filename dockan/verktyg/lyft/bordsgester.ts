// Bordsgester som byggs på varje persondockas egna ankare. Handbanorna mäter handleder,
// inte kort eller marker. Föremålen har därför egna, öppet angivna kontaktbanor på livebordet.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, liveBox, liveOnFelt} from '../../../standarden/table-live.ts';
import {arm, turned} from '../../kropp/body.ts';
import {oppnaBartummen, tumstodPaBunten} from '../../kropp/bartumme.ts';
import {dollFrame, type Doll} from '../../kropp/doll.ts';
import {axesOf, between, local, nypMedTummen, nypPaKortytan, placed, shapeBetween, swung, type Axes} from '../../kropp/hand-pose.ts';
import {formAv, stallning} from '../../kropp/handstallningar.ts';
import {handFaults, handensSkala} from '../../kropp/hand-rule.ts';
import {BALL, formMellan, mjuk} from '../../kropp/lyft.ts';
import {bordetUnder, iRullen} from './armen.ts';
import {frigoraArmar} from './fria-armar.ts';
import {sattHandmoment} from './handmoment.ts';
import {lossaTummen} from './tumkanten.ts';
import {kortPaPlats, paKortet} from './kortet.ts';
import {clamp01, lerp, medianV, r4, UP, type Frame, type Limb, type Lyft, type Sida} from './smasaker.ts';

export type Handbana = {kalla: string; franSekund: number; tillSekund: number; kroppslyft?: string; punkter: {t: number; R: Vec3; L: Vec3}[]};
export type Handbanor = Record<'RATTA' | 'VAND-EGET' | 'KORT-IN', Handbana>;
type Moment = 'RATTA' | 'VAND-EGET' | 'PEKA' | 'MARKER-UT' | 'MARKER-IN' | 'KORT-IN' | 'BYT-VILA';
export type Bordssak = {slag: 'marker' | 'kortbunt'; c: Vec3; antal: number; yaw?: number; plats?: string; tumgrepp?: number; kortlagen?:{id:number;x:number;z:number;yaw:number}[]};
type Ruta = Frame & {bord?: Bordssak[]};
type Filmgest = 'VAND-EGET' | 'KORT-IN';
type Sparpunkt={t:number; mFilt?: number[]|null; mittPx?:number[]; sida?:string};
type SparadPlats={plats:string;id:number[];antalKonturer:number;sistVidPlats:number};
type ObserveradRuta={f:number;t:number;kort:{id:number;mFilt?:number[];hornPx?:number[][]}[]};
export type Kortkontakter = Partial<Record<Filmgest,{
  fas?:Record<string,number|number[]|string|null>; ankarpunkter?:Sparpunkt[]; platser?:SparadPlats[];basruta?:number;rutor?:ObserveradRuta[];
}>>;
type Underlag = {docka: Doll; a1: Frame; a1s: Frame; a1v: Frame; giv: (platsId: string) => Frame; handbanor: Handbanor; helkropp?: Partial<Record<Filmgest, Lyft>>; kortkontakt?:Kortkontakter};
type Omdrag = {text: string; bana?: Handbana};
type Bordsklipp = {
  id: Moment; namn: string; fran: string; till: string; plats?: string; frames: Ruta[]; about: string;
  rests?:number;
  insamling?:{kallplatser:string[];allaPlatser:Ruta[];underlag:string};
  made: {moment: {id: Moment; plats?: string}; egen: string; handbana?: {fil: string; kalla: string; franSekund: number; tillSekund: number};
    helkropp?:{fil:string; kortspar?:string; synliga:Record<Sida,number>; andel:Record<Sida,number[]>; handledandel:Record<Sida,number[]>; axelandel:number[]; hemrutor:number};
    kontakt?:{hand:Sida; topp:number; mot:number; underlag:string}; hand: {R: string; L: string}};
};

/**
 * Greppets mått i dockans egen hand (Jakob 2026-12-03, nr 351: handen i tre storlekar): fingerdynans och tumdynans
 * tjocklek på hennes hud (doll.ts hand.topp, en tiondels millimeter till godo, som greppen var satta för den stora handen:
 * 6,8 och 8,0 mm) och handens storlek mot den stora (hand-rule.ts handensSkala) för de längder handen sluter om kortkanten.
 */
const greppMatt = (d: Doll) => ({dyna: (d.hand?.topp?.finger ?? 0.0067) + 0.0001, tumme: (d.hand?.topp?.thumb ?? 0.0079) + 0.0001, s: d.hand ? handensSkala(d.hand.right) : 1});
const Sidor: readonly Sida[] = ['R', 'L'];
const sidorTecken = (s: Sida) => s === 'R' ? 1 : -1;
const franTill = (t: number, fran: number, till: number) => mjuk((t - fran) / (till - fran));
const lyft = (p: Vec3, y: number): Vec3 => [p[0], p[1] + y, p[2]];
const plant = (p: Vec3): Vec3 => [p[0], 0, p[2]];
const delar = (antal: number, bygg: (ruta: number) => Ruta): Ruta[] => Array.from({length: antal}, (_, i) => bygg(i));

function klipp(id: Moment, namn: string, fran: string, till: string, frames: Ruta[], {text, bana}: Omdrag, plats?: string): Bordsklipp {
  const N = frames.length;
  return {id, namn, fran, till, ...(plats ? {plats} : {}), frames, about: text,
    made: {moment: {id, ...(plats ? {plats} : {})}, egen: text,
      ...(bana ? {handbana: {fil: 'live-bj/data/handbanor.json', kalla: bana.kalla, franSekund: bana.franSekund, tillSekund: bana.tillSekund}} : {}),
      hand: {R: 'b'.repeat(N), L: 'b'.repeat(N)}}};
}

function handensForm(limb: Limb, sida: Sida) {
  const a = axesOf(limb.p, sidorTecken(sida));
  return {a, q: local(limb.p, a)};
}

// Handen följer den begärda handleden. Armbågen löses mellan dockans båda ben.
function stallArm(doll: Doll, s: Vec3, w: Vec3, pol: Vec3, a: Axes, q: Vec3[], k: number): Limb {
  const ik = arm(s, w, pol, doll);
  const limb = {s: r4(s), e: r4(ik.elbow), w: r4(ik.wrist), k, p: placed(q, a, ik.wrist).map(r4)};
  // Även den vilande armens armbåge behöver följa med upp när kroppen
  // lutar över den vadderade kanten. Vrid kring samma axel–handledslinje.
  if (iRullen(limb, doll).arm > 0) {
    const linje = unit(sub(ik.wrist, s)), fore = sub(ik.elbow, s);
    const tecken = cross(linje, fore)[1] < 0 ? -1 : 1;
    for (let v = 0.0175; v <= Math.PI; v += 0.0175) {
      limb.e = r4(add(s, turned(fore, linje, tecken * v)));
      if (iRullen(limb, doll).arm <= 0) break;
    }
  }
  return limb;
}

function mellanRuta(doll: Doll, A: Frame, B: Frame, u: number, lyftArm?: Sida, blandaForm = shapeBetween): Frame {
  if (u <= 0) return A;
  if (u >= 1) return B;
  const limbs = {} as Record<Sida, Limb>;
  for (const sida of Sidor) {
    const a = A[sida], b = B[sida], formA = handensForm(a, sida), formB = handensForm(b, sida);
    const hojd = lyftArm === sida ? 0.11 * Math.sin(Math.PI * u) : 0;
    const s = lerp(a.s, b.s, u), w = lyft(lerp(a.w, b.w, u), hojd);
    // Transportera armbågens riktning runt axel–handledslinjen. Ett rakt
    // medelvärde av armbågarna går genom linjen när Viktors arm korsar kroppen.
    const linjeA = unit(sub(a.w, a.s)), linjeB = unit(sub(b.w, b.s));
    const sidoA = unit(sub(sub(a.e, a.s), mul(linjeA, dot(sub(a.e, a.s), linjeA))));
    const sidoB = swung(unit(sub(sub(b.e, b.s), mul(linjeB, dot(sub(b.e, b.s), linjeB)))), linjeB, linjeA);
    const vinkel = Math.atan2(dot(linjeA, cross(sidoA, sidoB)), dot(sidoA, sidoB));
    const pol = swung(turned(sidoA, linjeA, vinkel * u), linjeA, unit(sub(w, s)));
    limbs[sida] = stallArm(doll, s, w, pol, between(formA.a, formB.a, u), blandaForm(formA.q, formB.q, u), a.k + (b.k - a.k) * u);
  }
  return {...A, ...limbs, h: r4(lerp(A.h, B.h, u)), g: r4(lerp(A.g, B.g, u)),
    hv: r4(lerp(A.hv ?? A.g, B.hv ?? B.g, u)), ht: (A.ht ?? 0) + ((B.ht ?? 0) - (A.ht ?? 0)) * u,
    a: Object.fromEntries([...new Set([...Object.keys(A.a), ...Object.keys(B.a)])].map(k => [k, (A.a[k] ?? 0) * (1 - u) + (B.a[k] ?? 0) * u]))};
}

type Handlage = 'ta' | 'marker' | 'barmarker' | 'peka';

// Utgångspunkten är fingerkontaktens läge, inte en osynlig punkt vid handleden.
// Tummen och fingrarna formas på dockans hand. Framåtlutningen följer räckvidden.
function na(doll: Doll, A: Frame, sida: Sida, kontakt: Vec3, lage: Handlage, vidLadan = 0): Frame {
  const aktiv = A[sida], riktning = unit(plant(sub(kontakt, aktiv.s)));
  const lutning = lage === 'peka' ? 0.06 : (lage === 'marker' || lage === 'barmarker') ? -0.40 : -0.22;
  const forward = unit([riktning[0], lutning - 0.14 * vidLadan, riktning[2] + 0.40 * vidLadan]);
  const palm = unit(sub([0, -1, 0], mul(forward, -forward[1])));
  const a: Axes = {forward, palm, across: cross(palm, forward)};
  const bas = doll.hand?.[sida === 'R' ? 'right' : 'left'] ?? handensForm(aktiv, sida).q;
  const st = lage === 'peka' ? 'vilar' : sida === 'R' ? 'vantar' : 'drar';
  let form = formAv(bas, stallning(sida, st));
  let punkter = placed(form, a, [0, 0, 0]);
  if (lage === 'barmarker') {
    form = formAv(bas, {...stallning(sida, 'vilar'), fingrar: [[50, 60, 45], [67, 83, 45], [69, 84, 48], [68, 80, 46]]});
    punkter = placed(form, a, [0, 0, 0]);
    const motTummen = turned(unit(plant(sub(punkter[4], punkter[8]))), UP, sidorTecken(sida) * 65 * Math.PI / 180);
    const dyna = 0.0195 + BALL(8) - 0.0007;
    punkter = nypMedTummen(punkter, add(punkter[8], mul(motTummen, 2 * dyna)), sub(punkter[2], punkter[1]));
    form = local(punkter, a);
    kontakt = sub(kontakt, mul(motTummen, dyna));
  }
  const fingertopp = lage === 'barmarker' ? 8 : [4, 8, 12, 16, 20].reduce((i, j) => punkter[i][1] - BALL(i) <= punkter[j][1] - BALL(j) ? i : j);
  let w = sub(lyft(kontakt, BALL(fingertopp)), punkter[fingertopp]);
  const luft = Math.max(0, bordetUnder(w) + 0.0185 - w[1], ...punkter.map((q, i) => {
    const p = add(q, w); return bordetUnder(p) + BALL(i) - p[1];
  }));
  w = lyft(w, luft);
  const led = sub(w, aktiv.s), extra = Math.max(0, length(led) - (doll.upperArm + doll.forearm - 0.035));
  const luta = mul(unit(led), extra), andra: Sida = sida === 'R' ? 'L' : 'R';
  const s = add(aktiv.s, luta), passiv = A[andra], pForm = handensForm(passiv, andra);
  const passivW = lage === 'barmarker'
    ? add(add(add(passiv.w, plant(luta)), mul(unit(plant(sub(passiv.s, aktiv.s))), extra * 0.35)), [0, extra * 0.50, extra * 0.30])
    : add(passiv.w, mul(plant(luta), 0.67));
  const p = stallArm(doll, add(passiv.s, luta), passivW, sub(passiv.e, passiv.s), pForm.a, pForm.q, passiv.k);
  // Håll armbågen utåt och en bit från filten även när fingrarna ligger långt ute på bordet.
  const pol: Vec3 = [sida === 'R' ? -0.65 : 0.65, -0.54, 0.1];
  return {...A, [sida]: stallArm(doll, s, w, pol, a, form, aktiv.k), [andra]: p,
    h: r4(add(A.h, luta)), g: r4(kontakt), hv: r4(lerp(A.hv ?? A.g, kontakt, 0.82))};
}

function matpunkt(b: Handbana, sida: Sida, sek: number): Vec3 {
  const p = b.punkter, t = Math.max(0, Math.min(sek, p[p.length - 1].t));
  const i = p.findIndex(x => x.t >= t);
  if (i <= 0) return p[0][sida];
  return lerp(p[i - 1][sida], p[i][sida], (t - p[i - 1].t) / (p[i].t - p[i - 1].t));
}

// Källans tidsförlopp i steget mellan två mätpunkter. Använd gången längs banan,
// också när handleden går tillbaka lite innan den är framme.
function mattGang(b: Handbana, sida: Sida, fran: number, till: number, sek: number): number {
  const a = matpunkt(b, sida, fran), d = sub(matpunkt(b, sida, till), a), dist = dot(d, d);
  return dist > 0.000025 ? clamp01(dot(sub(matpunkt(b, sida, sek), a), d) / dist) : franTill(sek, fran, till);
}

function ratta(o: Underlag, plats: string): Bordsklipp {
  const A = o.giv(plats), b = o.handbanor.RATTA, kort = A.card, hand = A.R;
  // Rättningen börjar vid ett lite snett kort; handen börjar och slutar i just
  // den här givens A3, inklusive hos korten längre upp i raden.
  const pivot = paKortet(kort, hand.p[4], 0.001), diff = sub(b.punkter.at(-1)!.R, b.punkter[0].R);
  const vinkel = Math.min(0.25, length(plant(diff)) / 0.19) * (dot(diff, kort.l) < 0 ? -1 : 1);
  const F = delar(b.punkter.length, t => {
    const u = mattGang(b, 'R', 0, b.punkter.at(-1)!.t, b.punkter[t].t);
    const angle = vinkel * (1 - u);
    const c = add(pivot, turned(sub(kort.c, pivot), UP, angle)), l = turned(kort.l, UP, angle);
    // Handen vrids mot samma tumdyna som kortet vilar under.
    // Vrid handflatan åt det håll där handleden rätas ut. Även en giv
    // vars ankare har en kraftigt böjd handled behåller sin egen gräns.
    const fram = sub(hand.p[9], hand.p[0]), underarm = sub(hand.w, hand.e);
    const rak = Math.atan2(cross(fram, underarm)[1], dot(plant(fram), plant(underarm)));
    const vrid = Math.sin(Math.PI * u) * Math.min(Math.abs(vinkel), Math.abs(rak)) * Math.sign(rak);
    const R = t === 0 || t === b.punkter.length - 1 ? hand : {...hand,
      p: hand.p.map(p => r4(add(hand.w, turned(sub(p, hand.w), UP, vrid))))};
    return {...A, R, card: {...kort, c: r4(c), l: r4(l)}};
  });
  return klipp('RATTA', 'ratta-' + plats.toLowerCase().replace('.', ''), 'A3' + plats.replace('.', ''), 'A3' + plats.replace('.', ''), F,
    {text: 'Frasses uppmätta handled ger rättningens takt. Ett snett kort riktas till givens plats kring tummens kontaktpunkt.', bana: b}, plats);
}


function vandEget(o: Underlag, stod = 8): Bordsklipp {
  const b = o.handbanor['VAND-EGET'], A = o.a1, kort = kortPaPlats('D.C2');
  const lang = kort.l, tvars = unit(cross(UP, lang));
  const langd = b.punkter.at(-1)!.t, spar=stod===12?o.kortkontakt?.['VAND-EGET']:undefined;
  const tid=(fas:string,reserv:number)=>{const vid=spar?.fas?.[fas];return typeof vid==='number'?vid-b.franSekund:reserv;};
  const borjar=tid('borjarVanda',langd*0.43), ligger=tid('liggerFramsida',borjar+0.36);
  const tarTid=tid('glidStart',borjar), slappTid=tid('slapper',ligger);
  const sparat=(spar?.ankarpunkter??[]).filter(p=>Array.isArray(p.mFilt)&&p.mFilt.length>=2&&p.t<=slappTid+b.franSekund).sort((a,b)=>a.t-b.t);
  const sattAn = sparat.findLast(p=>p.t<tarTid+b.franSekund)?.t;
  const anTid = sattAn===undefined ? tarTid : sattAn-b.franSekund;
  const sparlage=(t:number):Vec3=>{
    if(!sparat.length)return kort.c;
    const tid=b.franSekund+t, j=sparat.findIndex(p=>p.t>=tid), a=sparat[j<0?sparat.length-1:Math.max(0,j-1)], z=sparat[j<0?sparat.length-1:j];
    const plan=(p:Sparpunkt):Vec3=>[p.mFilt![0],0,-p.mFilt![1]];
    const u=a.t===z.t?0:mjuk((tid-a.t)/(z.t-a.t));
    return add(kort.c,sub(lerp(plan(a),plan(z),u),plan(sparat[0])));
  };
  const st = stallning('R', 'bar'), bas = o.docka.hand?.left ?? handensForm(A.L, 'L').q;
  const langfinger=stod===12;
  const q = formAv(bas, langfinger ? {...st,spret:[0,3.4,0,0], fingrar:[[47.5,59,41],[80,40,17.5],st.fingrar[2],st.fingrar[3]]}
    : {...st, fingrar:[[76,52,33],st.fingrar[1],st.fingrar[2],st.fingrar[3]]});
  // Fram från vänster axel mot kortet, med handflatan snett nedåt. Den böjda
  // pekfingerdynan styr handleden under hela vändningen.
  const grad = Math.PI / 180, kurs = (langfinger ? -40 : -41) * grad, lut = (langfinger ? 22.5 : 25.5) * grad;
  const forward: Vec3 = [Math.sin(kurs) * Math.cos(lut), Math.sin(lut), Math.cos(kurs) * Math.cos(lut)];
  const ned: Vec3 = [0, -1, 0], palm = turned(unit(sub(ned, mul(forward, dot(ned, forward)))), forward, (langfinger?25:23) * grad);
  const axlar = {forward, palm, across: cross(palm, forward)}, handform = placed(q, axlar, [0, 0, 0]);
  const kontakt = (t: number): Frame => {
    const v = Math.PI * franTill(t, borjar, ligger), n = turned(ned, lang, v), sida = mul(turned(tvars, lang, v), -1);
    // Den nedre långkanten följer filten medan den andra hålls i vänstern.
    const c = lyft(sparlage(t), Math.sin(v) * CARD.width / 2);
    const horn = add(add(c, mul(sida, -CARD.width / 2 + 0.006)), mul(lang, -CARD.height / 2));
    const dyna = greppMatt(o.docka).dyna, franMitt = dyna + CARD.thickness / 2;
    const finger = (tecken: number): Vec3 => {
      // Dynorna ligger på motsatta sidor, 12 mm isär längs den närmaste
      // kortsidan. Nära plant rullar den undre dynan runt kanten över filten.
      const punkt = add(add(horn, mul(sida, tecken * 0.006)), mul(n, tecken * franMitt));
      const fritt = mjuk(clamp01((punkt[1] - franMitt) / 0.010));
      const mitt = lyft(punkt, Math.max(0, franMitt - punkt[1]));
      const motYtan = Math.abs(dot(sub(mitt, c), n));
      const runtKanten = Math.sqrt(Math.max(0, franMitt * franMitt - motYtan * motYtan));
      const vidFilt = n[1] * tecken > 0 ? 0.003 : -runtKanten;
      const vidKort = vidFilt * (1 - fritt) - 0.002 * fritt;
      const franPlant = tecken > 0 ? v : Math.PI - v;
      // Behåll utrymme för den runda dynan också mellan två 30-fps-rutor.
      const rullar = mjuk(franPlant / 0.01) * (1 - mjuk((franPlant - 0.37) / 0.32));
      return add(mitt, mul(lang, vidKort + (Math.min(vidKort, -dyna) - vidKort) * rullar));
    };
    const pek = finger(-1), tumme = finger(1), w = sub(pek, handform[stod]);
    const p = nypMedTummen(handform.map(punkt => add(w, punkt)), tumme, langfinger ? [0.05,1.13,-2.2] : [0.2, 0.78, -1.31]);
    const L = stallArm(o.docka, A.L.s, w, [0.65, -0.48, 0.1], axlar, local(p, axlar), A.L.k);
    return {...A, L, g: r4(pek), hv: r4(lerp(A.hv ?? A.g, pek, 0.82)), card: {c: r4(c), l: lang, n: r4(n), id: A.card.id}};
  };
  const tar = kontakt(anTid), slapper = kontakt(slappTid);
  const frames = b.punkter.map(({t}) => {
    if (t <= anTid) return {...mellanRuta(o.docka, A, tar, mjuk(mattGang(b, 'L', 0, anTid, t)), 'L', formMellan), card: tar.card};
    if (t >= slappTid) return {...mellanRuta(o.docka, slapper, A, mjuk(mattGang(b, 'L', slappTid, langd, t)), 'L', formMellan), card: slapper.card};
    return kontakt(t);
  });
  return klipp('VAND-EGET', 'vand-eget', 'A1', 'A1', frames,
    {text: 'Danilos vänstra handled styr ansats och återgång. Vänster tumme och pekfinger vänder kortet över långsidan under 0,36 s. Greppet och kortets vridning är byggda.', bana: b}, 'D.C2');
}

function peka(o: Pick<Underlag, 'docka' | 'a1v'>, plats: number, pekfinger = false): Bordsklipp {
  const A = o.a1v, p = LIVE.betMarks[plats - 1], hand = A.R;
  const mal = lyft(lerp(hand.p[12], p, 0.62), 0.095);
  // Spelarna på vänster sida visas från andra sidan mitten. Handen behöver
  // inte korsa bröstet för att peka dit, blicken går hela vägen ut till platsen.
  mal[0] = Math.min(mal[0], A.R.s[0] + 0.20);
  const ute = {...na(o.docka, A, 'R', mal, 'peka'), g: p}, F = delar(43, t => mellanRuta(o.docka, A, ute, franTill(t, 0, 17) * (1 - franTill(t, 21, 42)), 'R'));
  return klipp('PEKA', (pekfinger ? 'peka-pekfinger-p' : 'peka-p') + plats, 'A1V', 'A1V', F,
    {text: pekfinger ? 'Högern visar spelaren med utsträckt pekfinger och lillfingersidan nedåt och går tillbaka till väntan.' : 'Byggd gest enligt Jakobs önskemål. Högern visar platsen med öppen hand och går tillbaka till väntan.'}, 'P' + plats);
}

/** Kroppen och armen följer den öppna pekningen. Byt handform gradvis,
 * rikta pekfingret mot spelaren och håll handleden inom sitt rörelseomfång. */
export function visaMedPekfingret(frames: Frame[], docka: Doll, mal: Vec3) {
  const bas = docka.hand?.right ?? handensForm(frames[0].R, 'R').q;
  const pekform = formAv(bas, {...stallning('R', 'vilar'), spret: [14, 0, 0, 0], fingrar: [[4, 5, 3], [40, 56, 32], [43, 58, 34], [46, 60, 36]]});
  for (let t = 1; t < frames.length - 1; t++) {
    const u = franTill(t, 0, 17) * (1 - franTill(t, 21, 42)), h = frames[t].R;
    const nu = handensForm(h, 'R'), linje = unit(plant(sub(mal, h.w))), fore = unit(sub(h.w, h.e));
    const forward = unit([linje[0], Math.max(-0.55, Math.min(0.35, fore[1])), linje[2]]);
    const ned = unit(sub([0, -1, 0], mul(forward, -forward[1])));
    const palm = turned(ned, forward, -Math.sign(bas[5][2] - bas[17][2]) * Math.PI / 5);
    const a = between(nu.a, {forward, palm, across: cross(palm, forward)}, u);
    let p = placed(shapeBetween(nu.q, pekform, u), a, h.w);
    const fram = unit(sub(p[9], h.w)), extra = Math.acos(Math.max(-1, Math.min(1, dot(fram, fore)))) - 48 * Math.PI / 180;
    if (extra > 0) p = p.map(q => add(h.w, turned(sub(q, h.w), unit(cross(fram, fore)), extra)));
    h.p = p.map(r4);
  }
}

// Vår tillagda markerbricka (dockan/bygge/standard.yaml, markerbricka): tio cm
// djup vid dealerkanten. Här ligger markerna plant vid brickans främre kant.
const BRICKAN: Vec3 = [-0.03, 0, LIVE.edge[2] + 0.08];
const MARKERHOJD = 0.003145;
export function marker(o: Pick<Underlag, 'docka' | 'a1'>, plats: number, ut: boolean, buren = false): Bordsklipp {
  const A = o.a1, mal = LIVE.betMarks[plats - 1], fran = ut ? BRICKAN : mal, till = ut ? mal : BRICKAN;
  const sida: Sida = plats <= 3 ? 'L' : 'R', antal = 3;
  const bakom = mul(unit(sub(fran, till)), 0.016);
  const kontakt = (c: Vec3) => buren
    ? na(o.docka, A, sida, c, 'barmarker')
    : na(o.docka, A, sida, lyft(add(c, bakom), antal * MARKERHOJD), 'marker');
  const fore = kontakt(fran), efter = kontakt(till);
  const F = delar(91, t => {
    const u = buren ? franTill(t, 28, 61) : franTill(t, 23, 66);
    const hojd = buren ? 0.055 * franTill(t, 23, 31) * (1 - franTill(t, 58, 66)) : 0;
    const c = lyft(lerp(fran, till, u), hojd);
    const hand = t < 23 ? mellanRuta(o.docka, A, fore, franTill(t, 0, 23)) : t > 66 ? mellanRuta(o.docka, efter, A, franTill(t, 66, 90)) : kontakt(c);
    return {...hand, bord: [{slag: 'marker', c: r4(c), antal}]};
  });
  return klipp(ut ? 'MARKER-UT' : 'MARKER-IN', (buren ? 'marker-lyft-' : 'marker-') + (ut ? 'ut-p' : 'in-p') + plats, 'A1', 'A1', F,
    {text: buren ? 'Dealern griper tre marker om kanten mellan tumme och pekfinger, lyfter stapeln över filten och ställer ner den på sin nya plats.' : 'Byggd för vårt bord. Handen skjuter tre marker längs filten mellan den tillagda brickan och spelarens insatsmärke. Livebordet har inga fysiska marker.'}, 'P' + plats);
}


function kortIn(o: Underlag, spar?:NonNullable<Kortkontakter['KORT-IN']>, hemrutor=0): Bordsklipp {
  const b = o.handbanor['KORT-IN'], A = o.a1, N = b.punkter.length+hemrutor;
  const observationer=spar?.platser?.toSorted((a,b)=>a.sistVidPlats-b.sistVidPlats), startruta=spar?.rutor?.find(r=>r.f===spar.basruta);
  const standardplatser = ['D', ...Array.from({length: 7}, (_, i) => 'P' + (i + 1))];
  const standardhogar = standardplatser.map(plats => {
    const kort=kortPaPlats(plats+'.C1');
    return {slag:'kortbunt' as const, c:plant(kort.c), antal:2, yaw:Math.atan2(kort.l[0],kort.l[2]),plats};
  });
  const enskilda=(observationer??[]).flatMap(obs=>obs.id.map(id=>{
    const bas=startruta?.kort.find(k=>k.id===id);
    if(!bas?.mFilt)throw Error('Kort '+id+' saknar ett uppmätt startläge');
    const c:Vec3=[bas.mFilt[0],0,-bas.mFilt[1]];
    const horn=(bas.hornPx??[]).map(([x,y])=>liveOnFelt({x,y})).filter((p):p is Vec3=>!!p);
    const v=horn.map((p,j)=>sub(horn[(j+1)%horn.length],p)).toSorted((a,b)=>length(b)-length(a))[0];
    const yaw=v?Math.atan2(v[0],v[2]):0;
    const sista=spar!.rutor!.findLast(r=>r.t<=obs.sistVidPlats+0.001&&r.kort.some(k=>k.id===id&&k.mFilt&&Math.hypot(k.mFilt[0]-c[0],k.mFilt[1]+c[2])<0.025));
    return {id,plats:obs.plats,c,yaw,t:(sista?.t??obs.sistVidPlats)-b.franSekund};
  })).sort((a,b)=>a.t-b.t);
  const event: {c:Vec3;yaw:number;plats:string;t:number;kort:typeof enskilda}[]=[];
  for(const k of enskilda){
    const sist=event.at(-1);
    if(sist && k.plats===sist.plats && k.t-sist.t<0.04 && length(sub(k.c,sist.c))<CARD.width){
      sist.kort.push(k);
      sist.c=mul(sist.kort.reduce<Vec3>((v,i)=>add(v,i.c),[0,0,0]),1/sist.kort.length);
    }else event.push({c:k.c,yaw:k.yaw,plats:k.plats,t:k.t,kort:[k]});
  }
  const sistaKonturen = spar?.fas?.sistaPlats;
  if(event.length && typeof sistaKonturen === 'number')event.at(-1)!.t=Math.max(event.at(-1)!.t,sistaKonturen-b.franSekund);
  const hogar = event.length ? event.map(e=>({slag:'kortbunt' as const,c:e.c,yaw:e.yaw,plats:e.plats,antal:e.kort.length})) : standardhogar;
  const laget=(p:Vec3,yaw:number,c:Vec3,vrid:number,id:number)=>{
    const d=sub(p,c), l:Vec3=[Math.sin(vrid),0,Math.cos(vrid)], rak=yaw-vrid;
    return {id,x:dot(d,cross(UP,l)),z:dot(d,l),yaw:Math.atan2(Math.sin(rak*2),Math.cos(rak*2))/2};
  };
  const visaKallkort=(t:number,nasta:number,hand?:Bordssak):Bordssak[]=>{
    const vantar=event.slice(nasta).flatMap(e=>e.kort), resultat:Bordssak[]=[];
    for(const obs of observationer!){
      const kvar=vantar.filter(k=>k.plats===obs.plats);
      if(!kvar.length)continue;
      const start=enskilda.filter(k=>k.plats===obs.plats);
      const c=mul(start.reduce<Vec3>((v,k)=>add(v,k.c),[0,0,0]),1/start.length);
      resultat.push({slag:'kortbunt',c,antal:kvar.length,plats:obs.plats,yaw:0,kortlagen:kvar.map(k=>laget(k.c,k.yaw,c,0,k.id))});
    }
    if(hand){
      const yaw=hand.yaw??0;
      const kortlagen=event.slice(0,nasta).flatMap(e=>e.kort.map(k=>{
        // Vid första beröringen ligger varje kort kvar där det syntes. Därefter förs
        // det med högen och läggs kant i kant med de kort som redan bär det.
        const kvar=1-mjuk((t-e.t)/0.28);
        const vinkel=Math.atan2(Math.sin(2*(k.yaw-yaw)),Math.cos(2*(k.yaw-yaw)))/2;
        return laget(add(hand.c,mul(sub(k.c,e.c),kvar)),yaw+vinkel*kvar,hand.c,yaw,k.id);
      }));
      resultat.push({...hand,kortlagen});
    }
    return resultat;
  };
  const mitten = mul(add(LIVE.box.foot[0], LIVE.box.foot[2]), 0.5);
  const ladYaw = liveBox().turn;
  const fri = lyft(mitten, LIVE.box.height + 0.04), botten = lyft(mitten, LIVE.box.pile);
  const mattslut = b.punkter.at(-1)!.t, sista=mattslut+hemrutor/30;
  // Vänstern samlar de närmaste platserna vid skon och hjälper till vid mitten.
  // Högern tar över och för hela högen till öppningen på sin sida.
  const tur = event.length?event.map(k=>k.t):[0.09, 0.21, 0.31, 0.40, 0.50, 0.61, 0.70, 0.78].map(s => s * mattslut);
  const sistaYaw=hogar.at(-1)!.yaw??0;
  const buntYaw=observationer?Math.atan2(Math.sin(2*sistaYaw),Math.cos(2*sistaYaw))/2:sistaYaw;
  const byteVid=Math.min(4,hogar.length-1), bytet=tur[byteVid], overLadan=spar?.fas?.overLadan;
  const oppnarVidKanten = hemrutor > 0;
  const lift = Array.isArray(overLadan)?overLadan[0]-b.franSekund:0.86*mattslut;
  // Mät förflyttning och avlyft var för sig. En höjd som återgår till
  // filten är ännu inte det slutliga lyftet mot lådans öppning.
  const borjan = b.punkter.findIndex(p => p.t >= tur.at(-1)! - 0.0001);
  const slut = b.punkter.findIndex(p => p.t >= lift - 0.0001);
  let gang: {fram: number; upp: number}[] | null = null;
  let skjutriktning: Vec3 | null = null;
  const film = o.helkropp?.['KORT-IN'];
  const overKanten = o.kortkontakt?.['KORT-IN']?.fas?.overLadan;
  const kantRuta = Array.isArray(overKanten) && film ? Math.round((overKanten[0] - b.franSekund) * film.fps) : -1;
  const riktningar = kantRuta < 0 ? [] : film!.frames.slice(kantRuta, kantRuta + 10).flatMap(f =>
    f.R.p ? [unit(sub(f.R.p[9], f.R.w))] : []);
  const handVidLadan = riktningar.length ? unit(medianV(riktningar)) : null;
  if (observationer && borjan >= 0 && slut > borjan) {
    const fran = b.punkter[borjan].R, till = b.punkter[slut].R, d = plant(sub(till, fran));
    const paFilten = Math.min(...b.punkter.slice(borjan, slut + 1).map(p => p.R[1]));
    const plan = dot(d, d), hojd = till[1] - paFilten;
    if (plan > 0.001 ** 2 && hojd > 0.001) {
      gang = b.punkter.map(({R: w}) => ({
        fram: clamp01(dot(plant(sub(w, fran)), d) / plan),
        upp: clamp01((w[1] - paFilten) / hojd)
      }));
      for (let j = slut - 1; j >= borjan; j--) {
        gang[j].fram = Math.min(gang[j].fram, gang[j + 1].fram);
        gang[j].upp = Math.min(gang[j].upp, gang[j + 1].upp);
      }
      gang[borjan] = {fram: 0, upp: 0};
    }
    const paFilt = film?.frames.slice(borjan, slut).flatMap(f => {
      if (!f.R.p || f.R.w[1] > 0.06) return [];
      const led = unit(sub(f.R.p[9], f.R.w));
      return Math.abs(led[1]) < 0.25 ? [led] : [];
    });
    if (paFilt?.length) skjutriktning = unit(medianV(paFilt));
  }
  const upp = Array.isArray(overLadan)?overLadan[1]-b.franSekund
    : oppnarVidKanten?Math.max(0.9*mattslut+0.035,lift+0.62):0.9*mattslut+0.035;
  const slappRuta = b.punkter.findIndex(p => p.t >= lift + (oppnarVidKanten?0.25:0.12));
  const innanfor = b.punkter[slappRuta - 1].t, slapp = b.punkter[slappRuta].t;
  const lamnat = lyft(mitten, LIVE.box.height + (oppnarVidKanten?0.017:-0.002));
  const pad = (c: Vec3, n: number, sida: Sida) => {
    // Högern går in i lådan från dealerhållet, så den kan sänka högen
    // lodrätt utan att armbågen måste byta sida om handleden.
    const vidLadan = sida === 'R' ? mjuk(1 - length(plant(sub(c, mitten))) / 0.28) : 0;
    const f=na(o.docka, A, sida, lyft(c, n * CARD.thickness), 'ta', vidLadan);
    if(observationer&&sida==='R'&&c[0]>0){
      const mitt=mul(add(f.R.s,f.L.s),0.5),vinkel=mjuk(c[0]/0.36)*0.72;
      for(const s of Sidor){const h=f[s],q=handensForm(h,s);
        f[s]=stallArm(o.docka,add(mitt,turned(sub(h.s,mitt),UP,vinkel)),h.w,sub(h.e,h.s),q.a,q.q,h.k);}
    }
    return f;
  };
  // Vid handbytet möts båda händerna på var sin kortsida, den ena går medan den andra håller.
  const vidByte = hogar[byteVid].c;
  const antalByte=hogar.slice(0,byteVid+1).reduce((s,h)=>s+h.antal,0);
  const hoger = pad(add(vidByte, [-0.017, 0, 0]), antalByte, 'R');
  const vanster = pad(add(vidByte, [0.023, 0, -0.006]), antalByte, 'L');
  const overlamning = mellanRuta(o.docka, hoger, vanster, 0.5);
  for (const sida of Sidor) {
    const hand = (sida === 'R' ? hoger : vanster)[sida], q = handensForm(hand, sida);
    overlamning[sida] = stallArm(o.docka, overlamning[sida].s, hand.w, sub(hand.e, hand.s), q.a, q.q, hand.k);
  }
  const form = stallning('R', 'bar'), bas = o.docka.hand?.right ?? handensForm(A.R, 'R').q;
  const fingrar = formAv(bas, {...form, spret: [0, 5, 6, 6], fingrar: [[46, 28, 61], [72, 81, 52], [66, 75, 50], form.fingrar[3]]});
  const kantform = formAv(bas, {...form, spret: [-25, 5, 6, 6], fingrar: [[54, 75, 70], [40, 96, 70], [66, 75, 50], form.fingrar[3]]});
  const barform = formAv(bas, {...form, spret: [0, 5, 6, 6], fingrar: [[36, 68, 72], [40, 96, 70], [66, 75, 50], form.fingrar[3]]});
  const oppen = formAv(bas, stallning('R', 'vilar'));
  const oppnarPeket = formMellan(barform, oppen, 0.45);
  const slappForm = barform.map((q, i) => i <= 4 ? oppen[i] : i <= 8 && handVidLadan ? oppnarPeket[i] : q);
  const friHand = handensForm(A.L, 'L'), rad = Math.PI / 180;
  type Barhand = {slapper?: boolean; skjuter?: number; tumstod?: number; motLadan?: number; oppnarTummen?: number; vikForeLyftet?: number};
  const barBunt = (c: Vec3, antal: number, yaw: number, bild: Barhand = {}): Frame => {
    const {slapper = false, skjuter = 0, tumstod = 0, motLadan = 0, oppnarTummen = 0, vikForeLyftet = 0} = bild;
    const lang: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)], ut = cross(lang, UP);
    const kant = add(add(c, mul(lang, 0.005)), mul(ut, CARD.width / 2)), {dyna, s: hs} = greppMatt(o.docka);
    // Pekfingret får fäste längs långkanten på filten. När bunten lyfts
    // rullar dynan in under den. Tummen ligger på översta kortets framsida.
    const under = mjuk((c[1] - 0.009) / 0.021);
    const pekY = Math.max(dyna - c[1], -0.0085 * hs) + (gang ? 0 : 0.0014 * franTill(c[1], 0.007, 0.016) * (1-motLadan));
    const runt = Math.sqrt(Math.max(0, (0.0099 * hs)**2 - pekY**2));
    const radial = dyna + (runt-dyna)*vikForeLyftet;
    const pek = lyft(add(kant, mul(ut, radial * (1 - under) - 0.002 * under)), pekY);
    // När handflatan följer svepet vilar tummen längre in på översta kortet.
    // Fingerdynorna får plats att vrida sig på var sin sida av långkanten.
    const motFilten = tumstod * (1 - under) * (1-vikForeLyftet);
    const tumme = lyft(add(add(kant, mul(ut, -0.009 - 0.018 * motFilten - 0.012 * oppnarTummen)), mul(lang, 0.005 + 0.005 * under - 0.018 * motFilten)), antal * CARD.thickness + dyna + 0.0014 - 0.0002 * under + 0.014 * oppnarTummen);
    // Handen riktas längs buntens väg från sista platsen mot lådan.
    const over=observationer?mjuk(c[0]/0.36):0;
    const [kurs2,lut2,rull2,bal2]=[22.6,-11.3,44.2,65.6];
    const mot = sub(c, A.R.s), kurs = Math.atan2(mot[0], mot[2]) + (-47+kurs2*over) * rad, lut = (-33.5+lut2*over) * rad;
    const skillnad = skjutriktning ? Math.atan2(skjutriktning[0], skjutriktning[2]) - kurs : 0;
    let handkurs = kurs + skjuter * Math.atan2(Math.sin(skillnad), Math.cos(skillnad));
    let handlut = lut + skjuter * (Math.asin(skjutriktning?.[1] ?? Math.sin(lut)) - lut);
    if (handVidLadan && motLadan) {
      const vrid = Math.atan2(handVidLadan[0], handVidLadan[2]) - handkurs;
      handkurs += motLadan * Math.atan2(Math.sin(vrid), Math.cos(vrid));
      handlut += motLadan * (Math.asin(handVidLadan[1]) - handlut);
    }
    const forward: Vec3 = [Math.sin(handkurs) * Math.cos(handlut), Math.sin(handlut), Math.cos(handkurs) * Math.cos(handlut)];
    const ned: Vec3 = [0, -1, 0], palm = turned(unit(sub(ned, mul(forward, dot(ned, forward)))), forward, (-13.5+rull2*over-20*skjuter*(1-motLadan)) * rad);
    const axlar = {forward, palm, across: cross(palm, forward)};
    const kringKanten = formMellan(fingrar, kantform, vikForeLyftet);
    const rel = placed(formMellan(kringKanten, barform, mjuk((c[1] - 0.005) / 0.010)), axlar, [0, 0, 0]), w = sub(pek, rel[8]);
    const lagda = rel.map(q => add(w, q)), tumriktning: Vec3 = [1.39, 1.75, -0.51];
    const p = slapper ? placed(slappForm, axlar, w)
      : gang ? nypMedTummen(lagda, tumme, tumriktning) : nypPaKortytan(lagda, tumme, tumriktning, c, yaw, CARD.width, CARD.height);
    if (p[7][1] < BALL(7) && !slapper) {
      // Fingertoppen stannar vid kortkanten. Så länge bunten ligger lågt
      // måste ytterleden rulla längs filten innan den kan krökas under.
      const spets = p[8], ytterben = sub(p[7], spets), uppat = BALL(7) - spets[1];
      const mellanben = length(sub(p[7], p[6]));
      const sida = mul(unit(plant(ytterben)), Math.sqrt(Math.max(0, dot(ytterben, ytterben) - uppat**2)));
      const ben = {upperArm: length(sub(p[6], p[5])), forearm: mellanben}, pol = sub(p[6], p[5]);
      let basta = Infinity, punkter = [p[6], p[7]];
      for (let v = -60; v <= 60; v += 3) {
        if (v*v >= basta) continue;
        const led = add(spets, turned(sida, UP, v*rad));
        led[1] = BALL(7);
        const axel = unit(sub(led, p[5]));
        for (let vrid = -75; vrid <= 75; vrid += 3) {
          const kost = v*v + vrid*vrid;
          if (kost >= basta) continue;
          const ik = arm(p[5], led, turned(pol, axel, vrid*rad), ben);
          if (!ik.reached) continue;
          p[6] = ik.elbow;
          p[7] = ik.wrist;
          if (!handFaults(p, 1, null, null).some(e => e.fingers.includes(1))) {
            basta = kost;
            punkter = [p[6], p[7]];
          }
        }
      }
      [p[6], p[7]] = punkter;
    }
    if (!slapper && handFaults(p, 1, null, null).some(e => e.kind === 'i varandra' && e.fingers.includes(0))) {
      // Samma väg runt peket i intilliggande rutor. Två godtagbara
      // slutlägen på var sin sida skulle dra tumleden genom peket emellan.
      const axel = unit(sub(p[4], p[1])), pol = sub(p[2], p[1]);
      for (let steg = 1; steg <= 72; steg++) {
        const grader = steg <= 36 ? -3*steg : 3*(steg-36);
        const runt = nypMedTummen(p, p[4], turned(pol, axel, grader*rad));
        if (!handFaults(runt, 1, null, null).some(e => e.fingers.includes(0))) {
          p[2] = runt[2];
          p[3] = runt[3];
          break;
        }
      }
    }
    const kroppMitt=mul(add(A.R.s,A.L.s),0.5), frama=add(kroppMitt,turned(sub(A.R.s,kroppMitt),UP,over*bal2*rad));
    const vana=add(kroppMitt,turned(sub(A.L.s,kroppMitt),UP,over*bal2*rad));
    const led = sub(w, frama), extra = Math.max(0, length(led) - o.docka.upperArm - o.docka.forearm + 0.035);
    const luta = mul(unit(led), extra), s = add(frama, luta);
    const friTon=observationer?mjuk((c[0]+0.18)/0.38):0;
    const friW=add(add(A.L.w,mul(plant(luta),0.67)),[friTon*0.06,friTon*0.11,-friTon*0.20]);
    const L = stallArm(o.docka, add(vana, luta), friW, sub(A.L.e, A.L.s), friHand.a, friHand.q, A.L.k);
    return {...A, L, R: stallArm(o.docka, s, w, [-0.65, -0.54, 0.1], axlar, local(p, axlar), A.R.k),
      h: r4(add(A.h, luta)), g: r4(pek), hv: r4(lerp(A.hv ?? A.g, pek, 0.82))};
  };
  const antalKort = hogar.reduce((sum, h) => sum + h.antal, 0);
  const handOverBunten = gang ? barBunt(fri, antalKort, ladYaw, {motLadan: 1}).R.w[1] - fri[1] : 0;
  const F = delar(N, i => {
    const t = b.punkter[i]?.t??mattslut+(i-b.punkter.length+1)/30;
    let nasta = tur.findIndex(s => s > t + 1e-8);
    if (nasta < 0) nasta = hogar.length;
    const bord: Bordssak[] = observationer ? visaKallkort(t,nasta) : hogar.slice(nasta);
    if (nasta === 0) {
      return {...mellanRuta(o.docka, A, pad(hogar[0].c, hogar[0].antal, observationer?'R':'L'), franTill(t, 0, tur[0])), bord};
    }
    const antal = hogar.slice(0,nasta).reduce((sum,h)=>sum+h.antal,0), start = hogar[nasta - 1].c;
    const vikForeLyftet = gang ? franTill(t, tur.at(-1)! + 0.33, tur.at(-1)! + 0.50)
      : franTill(t, tur.at(-1)! - 0.18, tur.at(-1)! + 0.035);
    if (nasta < hogar.length) {
      const sida: Sida = !observationer && nasta <= byteVid ? 'L' : 'R', fran = tur[nasta - 1], till = tur[nasta], rak = (t - fran) / (till - fran);
      const u = mjuk(clamp01(0.75 * rak + 0.25 * mattGang(b, sida, fran, till, t)));
      const c = lerp(start, hogar[nasta].c, u);
      // Hela högen stannar på filten tills högern lyfter den. Håll den fri
      // från nästa hög fram till kontakten genom att lyfta främre kanten lite.
      c[1] = observationer ? 0 : Math.sin(Math.PI * u) * 0.005;
      let hand = pad(c, antal, sida);
      if (!observationer && nasta === byteVid) {
        const av = franTill(t, till - 0.35, till);
        hand = mellanRuta(o.docka, hand, overlamning, av);
      }
      if (!observationer && nasta === byteVid+1) {
        hand = mellanRuta(o.docka, overlamning, hand, franTill(t, bytet, bytet + 0.30));
      }
      const yaw = observationer ? buntYaw*mjuk(c[0]/hogar.at(-1)!.c[0]) : hogar[nasta - 1].yaw! * (1 - u) + hogar[nasta].yaw! * u;
      const sistaPlats = tur.at(-1)!;
      const tumgrepp = observationer ? franTill(t, sistaPlats-0.44, sistaPlats)
        : nasta === hogar.length-1 ? franTill(t, till - 0.36, till) : 0;
      if (tumgrepp > 0) {
        hand = mellanRuta(o.docka, hand, barBunt(c, antal, yaw, {vikForeLyftet}), tumgrepp, undefined, gang ? formMellan : shapeBetween);
        const h = hand.R, kortyta = observationer ? antal*CARD.thickness : 0;
        const luft = Math.max(0, 0.0185 - h.w[1], ...h.p.map((p, j) => kortyta*(1-franTill(tumgrepp,0.82,1))+BALL(j) - p[1]));
        // Pekdynan glider längs ovansidan innan den rullar av kanten. Under
        // handens vridning behåller den några millimeter stöd inne på kortet.
        const inPaKortet = observationer ? 0.008*franTill(tumgrepp,0.5,0.9)*(1-franTill(tumgrepp,0.86,0.99)) : 0;
        if (luft > 0 || inPaKortet > 0) {
          const {a, q} = handensForm(h, 'R');
          const w=add(h.w,[Math.cos(yaw)*inPaKortet,luft,-Math.sin(yaw)*inPaKortet]);
          hand.R = stallArm(o.docka, h.s, w, sub(h.e, h.s), a, q, h.k);
        }
        if (!gang && tumgrepp > 0.5) {
          // Handflatan lyfter över filten när pekfingret kommer runt
          // kortkanten. Låt tumdynan vila kvar på den översta framsidan.
          const p = hand.R.p, mal = [...p[4]] as Vec3;
          mal[1] += (c[1] + antal * CARD.thickness + greppMatt(o.docka).tumme - mal[1]) * franTill(tumgrepp, 0.5, 1);
          hand.R = {...hand.R, p: nypPaKortytan(p, mal, sub(p[2], p[1]), c, yaw, CARD.width, CARD.height).map(r4)};
        }
      }
      bord.push({slag: 'kortbunt', plats: 'hand', c: r4(c), antal, yaw, ...(tumgrepp > 0 ? {tumgrepp} : {})});
      return {...hand, bord:observationer?visaKallkort(t,nasta,bord.at(-1)):bord};
    }
    const u = gang && t <= lift ? gang[i].fram : franTill(t, tur.at(-1)!, lift);
    // Lägg bunten innanför öppningen och håll kvar en ruta. Efter släppet
    // faller den på den befintliga högen och högern dras upp över lådväggen.
    const stiger = gang && t <= lift ? gang[i].upp : franTill(u, 0, 0.62);
    // Den första filmrutan med handen över lådan avser kanten. Hela bunten
    // förs innanför öppningen under de följande rutorna före släppet.
    const kant = gang ? add(mitten, mul(unit(plant(sub(start, mitten))), (LIVE.box.width + CARD.width)/2 + CARD.width/2)) : mitten;
    const topp = gang ? LIVE.box.height + 0.025 : fri[1];
    const planlage = lerp(start, lerp(mitten, kant, stiger), u);
    const tillMitten = length(plant(sub(planlage, mitten)));
    const tillKanten = tillMitten - (LIVE.box.width + CARD.width)/2;
    const passera = 1 - franTill(tillKanten, 0, CARD.height);
    const kallHojd = Math.max(0, (b.punkter[i]?.R[1] ?? topp) - handOverBunten);
    const uppTillKant = gang ? Math.max(Math.min(topp * stiger, kallHojd), Math.min(topp * stiger / 3, 0.014)) : topp * stiger;
    const ingangen = lyft(planlage, gang ? uppTillKant * (1-passera) + topp * passera : uppTillKant);
    const mittVid = gang ? slapp - 1/30 : oppnarVidKanten ? innanfor - 0.09 : innanfor;
    const c = t <= lift ? ingangen : t <= slapp ? lerp(lyft(kant, ingangen[1]), lamnat, franTill(t, lift, mittVid))
      : lyft(botten, Math.max(0, lamnat[1] - botten[1] - 4.905 * (t - slapp) ** 2));
    const yaw = buntYaw * (1 - u) + ladYaw*u, tumgrepp = 1 - franTill(t, slapp, oppnarVidKanten?slapp+0.12:upp);
    // Gripa under → dra ut pekfingret åt sidan → falla i den fria öppningen.
    // Lådan är bara 13 mm bredare än kortet. Båda fingertopparna behöver
    // därför passera dess överkant innan handen kan dras upp på samma sida.
    const motKanten=oppnarVidKanten?-0.018*franTill(t,slapp-0.012,slapp+0.052):0;
    const skjutgrepp = gang && skjutriktning ? franTill(t, tur.at(-1)!, tur.at(-1)! + 0.20) : 0;
    const skjuter = handVidLadan ? skjutgrepp : skjutgrepp * (1 - franTill(stiger, 0, 1));
    // Riktningen över lådan är medianen av tio synliga källrutor. Handen
    // når den kring fönstrets mitt när den har passerat kanten.
    const vidKanten = handVidLadan ? franTill(t, tur.at(-1)! + (gang ? 0.46 : 0), lift + (gang ? 4/30 : 0)) : 0;
    const tumstod = skjutgrepp * (1 - franTill(t, lift - 0.10, lift));
    const bar = barBunt(add(t <= slapp ? c : lamnat, [motKanten, 0, 0]), antal, yaw,
      {skjuter, tumstod, motLadan: vidKanten, oppnarTummen: franTill(t, slapp, slapp + 0.12), vikForeLyftet});
    const oppnad = () => barBunt(fri, antal, ladYaw, {slapper: true, motLadan: vidKanten});
    const hand = t <= slapp ? bar : t < upp
      ? mellanRuta(o.docka, bar, oppnad(), franTill(t, slapp+(oppnarVidKanten?0.10:0), upp), undefined, formMellan)
      : mellanRuta(o.docka, oppnad(), o.a1s, franTill(t, upp, sista), 'R', formMellan);
    bord.push({slag: 'kortbunt', plats: t >= slapp ? 'lada' : 'hand', c: r4(c), antal, yaw, ...(tumgrepp > 0 ? {tumgrepp} : {})});
    return {...hand, bord:observationer?visaKallkort(t,nasta,bord.at(-1)):bord};
  });
  return klipp('KORT-IN', 'kort-in', 'A1', 'A1S', F,
    {text: 'Danilos handledstakt och längd är uppmätta. Vänstern hjälper högern över filten. Höger tumme och pekfinger nyper bunten och släpper den i lådans öppning. Insamlingen, nypet och nedläggningen är byggda för bordet.', bana: b});
}

// Avstånd från GLB-tummens verkliga ytterhud till översta kortets ovansida
// i tolvsamlingen, i mm vid 30 Hz från 16 rutor före släpp. En positiv
// rest sänker dynan. Personmodellernas gemensamma form har något tjockare hud. Grundens sista tolv mätta om 2026-12-03 och personernas 2026-12-05 (medel av Camilas och Viktors),
// efter att lyftet av insamlingen inte längre tar in händer som MediaPipe läst som den andra handen (live-bj/verktyg/lyft.py
// own_hands). Tabellerna gäller handens storlek stor (dockan/bygge/bygg_docka.py HANDEN): en annan storlek mäts för sig.
const tumhudForeSlapp = {
  grund: [0,-0.47,-1.03,-0.84,-0.63,-0.12,0.19,0.28,0.23,0.32,0.46,0.50,0.42,0.32,0.41,0.39],
  person:[0,-0.72,-1.01,-0.86,-0.78,-0.38,0.15,0.05,0.10,0.20,0.14,0.10,0.22,0.10,0.22,0.24],
};

function formaBartummen(frames: Ruta[], hudglapp?: readonly number[]) {
  const slapp = frames.findIndex(f => f.bord?.some(b => b.plats === 'lada'));
  if (slapp < 1) return;
  for (let i=0; i<slapp; i++) {
    const f = frames[i];
    const bunt = f.bord?.find(b => b.plats === 'hand' && b.tumgrepp);
    if (!bunt) continue;
    const p = f.R.p, stod = tumstodPaBunten(p, p[4], bunt.c, bunt.yaw ?? 0, bunt.tumgrepp!);
    const mm = hudglapp?.[i-slapp+hudglapp.length] ?? 0;
    const mal = mm ? lyft(stod,-mm/1000) : stod;
    if (mal === p[4]) continue;
    const grepp = nypMedTummen(p, mal, sub(p[2],p[1]));
    f.R = {...f.R, p:grepp.map((q,i) => i>=2 && i<=4 ? r4(q) : q)};
  }

  oppnaBartummen(frames,slapp,r4);
}

/** Ger färdiga klipp för byggaren. Ankarens ställningar och varje kortplats
 * hämtas ur samma docka som ska spela klippen. Inga nät- eller filanrop. */
export function byggBordsgester(o: Underlag, baraHandmoment = false): Bordsklipp[] {
  const kallinsamling=o.helkropp?.['KORT-IN']?o.kortkontakt?.['KORT-IN']:undefined;
  const hemrutor=kallinsamling?21:0;
  const klippen = [vandEget(o,o.helkropp?.['VAND-EGET']?12:8), kortIn(o,kallinsamling,hemrutor)];
  if (!baraHandmoment) {
    const byte = delar(38, t => mellanRuta(o.docka, o.a1s, o.a1, franTill(t, 0, 37)));
    klippen.unshift(klipp('BYT-VILA', 'byt-vila', 'A1S', 'A1', byte, {text: 'Egen brygga mellan dockans båda viloställen, från sidan till framför kroppen.'}));
    for (let n = 1; n <= 7; n++) {
      klippen.push(peka(o, n), peka(o, n, true), marker(o, n, true, true), marker(o, n, false, true), marker(o, n, true), marker(o, n, false));
      for (let m = 1; m <= 7; m++) klippen.push(ratta(o, 'P' + n + '.C' + m));
    }
  }
  const hip = dollFrame(o.docka).hip;
  for (const g of klippen) if (g.id !== 'RATTA') {
    frigoraArmar(g.frames, o.docka, hip);
    if (g.namn.startsWith('peka-pekfinger-')) visaMedPekfingret(g.frames, o.docka, LIVE.betMarks[Number(g.plats!.slice(1)) - 1]);
    if(g.id!=='VAND-EGET'&&g.id!=='KORT-IN')continue;
    const film=o.helkropp?.[g.id];
    if(!film)continue;
    const b=o.handbanor[g.id], spar=o.kortkontakt?.[g.id];
    const tar=g.id==='VAND-EGET'&&typeof spar?.fas?.glidStart==='number'?Math.round((spar.fas.glidStart-b.franSekund)*film.fps)-1:g.frames.findIndex(f=>f.bord?.some(h=>h.plats==='hand'));
    const lamnar=typeof spar?.fas?.slapper==='number'?Math.round((spar.fas.slapper-b.franSekund)*film.fps):g.frames.length-1;
    const matt=sattHandmoment(g.id,g.frames,film,o.docka,{tar,lamnar});
    g.frames=matt.frames;
    const andel=(v:number[])=>v.map(x=>Math.round(x*100)/100);
    g.made.helkropp={fil:b.kroppslyft!,...(spar?{kortspar:'live-bj/data/kortkontakt.json'}:{}),
      synliga:{R:film.frames.filter(f=>f.R.p).length,L:film.frames.filter(f=>f.L.p).length},
      andel:{R:andel(matt.val.R),L:andel(matt.val.L)},handledandel:{R:andel(matt.handleder.R),L:andel(matt.handleder.L)},axelandel:andel(matt.kropp),hemrutor:g.frames.length-film.frames.length};
    for(const sida of Sidor)g.made.hand[sida]=matt.val[sida].map((k,i)=>i===0||i===g.frames.length-1?'v':i>=film.frames.length?'b':k>=0.999&&film.frames[i][sida].p?'l':'k').join('');
    if(g.id==='VAND-EGET'){
      if(typeof spar?.fas?.slapper==='number')g.rests=lamnar;
      if(typeof spar?.fas?.borjarVanda==='number' && typeof spar.fas.liggerFramsida==='number'){
        const borjar=Math.round((spar.fas.borjarVanda-b.franSekund)*film.fps), ligger=Math.round((spar.fas.liggerFramsida-b.franSekund)*film.fps);
        g.frames=g.frames.map((f,i)=>lossaTummen(f,i,tar,lamnar,borjar,ligger));
      }
      g.made.kontakt={hand:'L',topp:12,mot:4,underlag:'Vänster långfinger täcker kortet i filmens bild. Motstödet och vridningen i djup är härledda. Vit kortkant böjs lokalt upp till 1,4 mm efter tumdynans hud när den rullar ut över änden.'};
      g.about=g.made.egen='Danilos uppmätta kropp och händer. Kortets synliga planlägen och vändningens tid styr. Vänster långfinger följer kortet. Motstödet och kortets lutning där det skymdes är beräknade.';
    }else if(kallinsamling?.platser){
      const alla=kortIn(o,undefined,hemrutor);
      frigoraArmar(alla.frames,o.docka,hip);
      g.insamling={kallplatser:kallinsamling.platser.map(p=>p.plats),allaPlatser:alla.frames,underlag:'Åtta platser omriktade till vår spelrunda. Handriktningen över lådväggen kommer från Danilos synliga hand. Greppet och kortens bana är byggda.'};
      g.made.kontakt={hand:'R',topp:4,mot:8,underlag:'Höger handled och riktningen till långfingrets knoge är mätta när Danilo för bunten över lådan. Buntens fästen mot tumme och pekfinger, frigången över lådkanten och själva släppet är härledda.'};
      g.about=g.made.egen='Danilos kropp, synliga handform och tolv synliga konturer på fyra platser styr. Konturernas sista bildlägen avgränsar samlingen. Buntens fysiska nyp och släpp i lådan är beräknade. Vägen hem till A1S fortsätter efter filmfönstret.';
    }
  }
  const insamling = klippen.find(g => g.id === 'KORT-IN')!;
  const hudglapp = o.docka.name === 'grund' ? tumhudForeSlapp.grund : tumhudForeSlapp.person;
  formaBartummen(insamling.frames,kallinsamling?.platser ? hudglapp : undefined);
  if (insamling.insamling) formaBartummen(insamling.insamling.allaPlatser);
  return klippen;
}
