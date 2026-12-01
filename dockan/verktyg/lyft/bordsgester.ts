// Bordsgester som byggs på varje persondockas egna ankare. Handbanorna mäter handleder,
// inte kort eller marker. Föremålen har därför egna, öppet angivna kontaktbanor på livebordet.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE} from '../../../standarden/table-live.ts';
import {arm, turned} from '../../kropp/body.ts';
import {dollFrame, type Doll} from '../../kropp/doll.ts';
import {axesOf, between, local, placed, shapeBetween, swung, type Axes} from '../../kropp/hand-pose.ts';
import {formAv, stallning} from '../../kropp/handstallningar.ts';
import {BALL, formMellan, mjuk} from '../../kropp/lyft.ts';
import {bordetUnder, iRullen} from './armen.ts';
import {frigoraArmar} from './fria-armar.ts';
import {kortPaPlats, paKortet} from './kortet.ts';
import {clamp01, lerp, r4, UP, type Frame, type Limb, type Sida} from './smasaker.ts';

export type Handbana = {kalla: string; franSekund: number; tillSekund: number; punkter: {t: number; R: Vec3; L: Vec3}[]};
export type Handbanor = Record<'RATTA' | 'VAND-EGET' | 'KORT-IN', Handbana>;
type Moment = 'RATTA' | 'VAND-EGET' | 'PEKA' | 'MARKER-UT' | 'MARKER-IN' | 'KORT-IN' | 'BYT-VILA';
export type Bordssak = {slag: 'marker' | 'kortbunt'; c: Vec3; antal: number; yaw?: number; plats?: string};
type Ruta = Frame & {bord?: Bordssak[]};
type Underlag = {docka: Doll; a1: Frame; a1s: Frame; a1v: Frame; giv: (platsId: string) => Frame; handbanor: Handbanor};
type Omdrag = {text: string; bana?: Handbana};
type Bordsklipp = {
  id: Moment; namn: string; fran: string; till: string; plats?: string; frames: Ruta[]; about: string;
  made: {moment: {id: Moment; plats?: string}; egen: string; handbana?: {fil: string; kalla: string; franSekund: number; tillSekund: number}; hand: {R: string; L: string}};
};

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

type Handlage = 'ta' | 'marker' | 'peka';

// Utgångspunkten är fingerkontaktens läge, inte en osynlig punkt vid handleden.
// Tummen och fingrarna formas på dockans hand. Framåtlutningen följer räckvidden.
function na(doll: Doll, A: Frame, sida: Sida, kontakt: Vec3, lage: Handlage, vidLadan = 0): Frame {
  const aktiv = A[sida], riktning = unit(plant(sub(kontakt, aktiv.s)));
  const lutning = lage === 'peka' ? 0.06 : lage === 'marker' ? -0.40 : -0.22;
  const forward = unit([riktning[0], lutning - 0.14 * vidLadan, riktning[2] + 0.40 * vidLadan]);
  const palm = unit(sub([0, -1, 0], mul(forward, -forward[1])));
  const a: Axes = {forward, palm, across: cross(palm, forward)};
  const bas = doll.hand?.[sida === 'R' ? 'right' : 'left'] ?? handensForm(aktiv, sida).q;
  const st = lage === 'peka' ? 'vilar' : sida === 'R' ? 'vantar' : 'drar';
  const form = formAv(bas, stallning(sida, st)), punkter = placed(form, a, [0, 0, 0]);
  const fingertopp = [4, 8, 12, 16, 20].reduce((i, j) => punkter[i][1] - BALL(i) <= punkter[j][1] - BALL(j) ? i : j);
  let w = sub(lyft(kontakt, BALL(fingertopp)), punkter[fingertopp]);
  const luft = Math.max(0, bordetUnder(w) + 0.0185 - w[1], ...punkter.map((q, i) => {
    const p = add(q, w); return bordetUnder(p) + BALL(i) - p[1];
  }));
  w = lyft(w, luft);
  const led = sub(w, aktiv.s), extra = Math.max(0, length(led) - (doll.upperArm + doll.forearm - 0.035));
  const luta = mul(unit(led), extra), andra: Sida = sida === 'R' ? 'L' : 'R';
  const s = add(aktiv.s, luta), passiv = A[andra], pForm = handensForm(passiv, andra);
  const passivW = add(passiv.w, mul(plant(luta), 0.67));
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

// Tummens tre ben böjs i ett plan utanför kortets kortsida. Bestäm först
// böjningen som når målet och rikta sedan hela kedjan från tumroten till dynan.
function nypMedTummen(p: Vec3[], mal: Vec3): Vec3[] {
  const mot = sub(mal, p[1]), avstand = length(mot), fram = unit(mot);
  const pol: Vec3 = [0.2, 0.78, -1.31];
  const ut = unit(sub(pol, mul(fram, dot(pol, fram))));
  const ben = [2, 3, 4].map(k => length(sub(p[k], p[k - 1])));
  // Vid största böjningen är lederna 54° och 75°. En rak tumme når längst.
  const lage = (boj: number) => {
    const vinklar = [0, 0.94 * boj, 2.25 * boj];
    const x = vinklar.reduce((summa, v, i) => summa + ben[i] * Math.cos(v), 0);
    const y = vinklar.reduce((summa, v, i) => summa + ben[i] * Math.sin(v), 0);
    return {vinklar, x, y};
  };
  let min = 0, max = 1;
  for (let i = 0; i < 16; i++) {
    const mitt = (min + max) / 2, {x, y} = lage(mitt);
    if (Math.hypot(x, y) > avstand) min = mitt;
    else max = mitt;
  }
  const {vinklar, x, y} = lage((min + max) / 2), grundvinkel = Math.atan2(y, x);
  const hand = [...p];
  for (const [i, v] of vinklar.entries()) {
    const a = grundvinkel - v, riktning = add(mul(fram, Math.cos(a)), mul(ut, Math.sin(a)));
    hand[i + 2] = add(hand[i + 1], mul(riktning, ben[i]));
  }
  return hand;
}

function vandEget(o: Underlag): Bordsklipp {
  const b = o.handbanor['VAND-EGET'], A = o.a1, kort = kortPaPlats('D.C2');
  const lang = kort.l, tvars = unit(cross(UP, lang));
  const langd = b.punkter.at(-1)!.t, borjar = langd * 0.43, ligger = borjar + 0.36;
  const st = stallning('R', 'bar'), bas = o.docka.hand?.left ?? handensForm(A.L, 'L').q;
  const q = formAv(bas, {...st, fingrar: [[76, 52, 33], st.fingrar[1], st.fingrar[2], st.fingrar[3]]});
  // Fram från vänster axel mot kortet, med handflatan snett nedåt. Den böjda
  // pekfingerdynan styr handleden under hela vändningen.
  const grad = Math.PI / 180, kurs = -41 * grad, lut = 25.5 * grad;
  const forward: Vec3 = [Math.sin(kurs) * Math.cos(lut), Math.sin(lut), Math.cos(kurs) * Math.cos(lut)];
  const ned: Vec3 = [0, -1, 0], palm = turned(unit(sub(ned, mul(forward, dot(ned, forward)))), forward, 23 * grad);
  const axlar = {forward, palm, across: cross(palm, forward)}, handform = placed(q, axlar, [0, 0, 0]);
  const kontakt = (t: number): Frame => {
    const v = Math.PI * franTill(t, borjar, ligger), n = turned(ned, lang, v), sida = mul(turned(tvars, lang, v), -1);
    // Den nedre långkanten följer filten medan den andra hålls i vänstern.
    const c = lyft(kort.c, Math.sin(v) * CARD.width / 2);
    const horn = add(add(c, mul(sida, -CARD.width / 2 + 0.006)), mul(lang, -CARD.height / 2));
    const dyna = 0.0068, franMitt = dyna + CARD.thickness / 2;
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
    const pek = finger(-1), tumme = finger(1), w = sub(pek, handform[8]);
    const p = nypMedTummen(handform.map(punkt => add(w, punkt)), tumme);
    const L = stallArm(o.docka, A.L.s, w, [0.65, -0.48, 0.1], axlar, local(p, axlar), A.L.k);
    return {...A, L, g: r4(pek), hv: r4(lerp(A.hv ?? A.g, pek, 0.82)), card: {c: r4(c), l: lang, n: r4(n), id: A.card.id}};
  };
  const tar = kontakt(borjar), slapper = kontakt(ligger);
  const frames = b.punkter.map(({t}) => {
    if (t <= borjar) return {...mellanRuta(o.docka, A, tar, mjuk(mattGang(b, 'L', 0, borjar, t)), 'L', formMellan), card: tar.card};
    if (t >= ligger) return {...mellanRuta(o.docka, slapper, A, mjuk(mattGang(b, 'L', ligger, langd, t)), 'L', formMellan), card: slapper.card};
    return kontakt(t);
  });
  return klipp('VAND-EGET', 'vand-eget', 'A1', 'A1', frames,
    {text: 'Danilos vänstra handled styr ansats och återgång. Vänster tumme och pekfinger vänder kortet över långsidan under 0,36 s. Greppet och kortets vridning är byggda.', bana: b}, 'D.C2');
}

function peka(o: Underlag, plats: number): Bordsklipp {
  const A = o.a1v, p = LIVE.betMarks[plats - 1], hand = A.R;
  const mal = lyft(lerp(hand.p[12], p, 0.62), 0.095);
  // Spelarna på vänster sida visas från andra sidan mitten. Handen behöver
  // inte korsa bröstet för att peka dit, blicken går hela vägen ut till platsen.
  mal[0] = Math.min(mal[0], A.R.s[0] + 0.20);
  const ute = {...na(o.docka, A, 'R', mal, 'peka'), g: p}, F = delar(43, t => mellanRuta(o.docka, A, ute, franTill(t, 0, 17) * (1 - franTill(t, 21, 42)), 'R'));
  return klipp('PEKA', 'peka-p' + plats, 'A1V', 'A1V', F,
    {text: 'Byggd gest enligt Jakobs önskemål. Högern visar platsen med öppen hand och går tillbaka till väntan.'}, 'P' + plats);
}

// Vår tillagda markerbricka (dockan/bygge/standard.yaml, markerbricka): tio cm
// djup vid dealerkanten. Här ligger markerna plant vid brickans främre kant.
const BRICKAN: Vec3 = [-0.03, 0, LIVE.edge[2] + 0.08];
const MARKERHOJD = 0.003145;
function marker(o: Underlag, plats: number, ut: boolean): Bordsklipp {
  const A = o.a1, mal = LIVE.betMarks[plats - 1], fran = ut ? BRICKAN : mal, till = ut ? mal : BRICKAN;
  const sida: Sida = plats <= 3 ? 'L' : 'R', antal = 3;
  const bakom = mul(unit(sub(fran, till)), 0.016);
  const kontakt = (c: Vec3) => na(o.docka, A, sida, lyft(add(c, bakom), antal * MARKERHOJD), 'marker');
  const fore = kontakt(fran), efter = kontakt(till);
  const F = delar(91, t => {
    const u = franTill(t, 23, 66), c = lerp(fran, till, u);
    const hand = t < 23 ? mellanRuta(o.docka, A, fore, franTill(t, 0, 23)) : t > 66 ? mellanRuta(o.docka, efter, A, franTill(t, 66, 90)) : kontakt(c);
    return {...hand, bord: [{slag: 'marker', c: r4(c), antal}]};
  });
  return klipp(ut ? 'MARKER-UT' : 'MARKER-IN', (ut ? 'marker-ut-p' : 'marker-in-p') + plats, 'A1', 'A1', F,
    {text: 'Byggd för vårt bord. Handen skjuter tre marker längs filten mellan den tillagda brickan och spelarens insatsmärke. Livebordet har inga fysiska marker.'}, 'P' + plats);
}


function kortIn(o: Underlag): Bordsklipp {
  const b = o.handbanor['KORT-IN'], A = o.a1, N = b.punkter.length;
  const platser = ['D', ...Array.from({length: 7}, (_, i) => 'P' + (i + 1))];
  const hogar = platser.map(plats => {
    const kort = kortPaPlats(plats + '.C1');
    return {slag: 'kortbunt' as const, c: plant(kort.c), antal: 2, yaw: Math.atan2(kort.l[0], kort.l[2]), plats};
  });
  const mitten = mul(add(LIVE.box.foot[0], LIVE.box.foot[2]), 0.5);
  const fri = lyft(mitten, LIVE.box.height + 0.04), botten = lyft(mitten, LIVE.box.pile);
  const sista = b.punkter.at(-1)!.t;
  // Vänstern samlar de närmaste platserna vid skon och hjälper till vid mitten.
  // Högern tar över och för hela högen till öppningen på sin sida.
  const tur = [0.09, 0.21, 0.31, 0.40, 0.50, 0.61, 0.70, 0.78].map(s => s * sista);
  const bytet = tur[4], lift = 0.86 * sista, fall = 0.9 * sista;
  const pad = (c: Vec3, n: number, sida: Sida) => {
    // Högern går in i lådan från dealerhållet, så den kan sänka högen
    // lodrätt utan att armbågen måste byta sida om handleden.
    const vidLadan = sida === 'R' ? mjuk(1 - length(plant(sub(c, mitten))) / 0.28) : 0;
    return na(o.docka, A, sida, lyft(c, n * CARD.thickness), 'ta', vidLadan);
  };
  // Vid handbytet möts båda händerna på var sin kortsida, den ena går medan den andra håller.
  const vidByte = hogar[4].c;
  const hoger = pad(add(vidByte, [-0.017, 0, 0]), 10, 'R');
  const vanster = pad(add(vidByte, [0.023, 0, -0.006]), 10, 'L');
  const overlamning = mellanRuta(o.docka, hoger, vanster, 0.5);
  for (const sida of Sidor) {
    const hand = (sida === 'R' ? hoger : vanster)[sida], q = handensForm(hand, sida);
    overlamning[sida] = stallArm(o.docka, overlamning[sida].s, hand.w, sub(hand.e, hand.s), q.a, q.q, hand.k);
  }
  const F = delar(N, i => {
    const t = b.punkter[i].t;
    let nasta = tur.findIndex(s => s > t + 1e-8);
    if (nasta < 0) nasta = hogar.length;
    const bord: Bordssak[] = hogar.slice(nasta);
    if (nasta === 0) {
      return {...mellanRuta(o.docka, A, pad(hogar[0].c, 2, 'L'), franTill(t, 0, tur[0])), bord};
    }
    const antal = nasta * 2, start = hogar[nasta - 1].c;
    if (nasta < hogar.length) {
      const sida: Sida = nasta <= 4 ? 'L' : 'R', fran = tur[nasta - 1], till = tur[nasta], rak = (t - fran) / (till - fran);
      const u = mjuk(clamp01(0.75 * rak + 0.25 * mattGang(b, sida, fran, till, t)));
      const c = lerp(start, hogar[nasta].c, u);
      // Hela högen stannar på filten tills högern lyfter den. Håll den fri
      // från nästa hög fram till kontakten genom att lyfta främre kanten lite.
      c[1] = Math.sin(Math.PI * u) * 0.005;
      let hand = pad(c, antal, sida);
      if (nasta === 4) {
        const av = franTill(t, till - 0.35, till);
        hand = mellanRuta(o.docka, hand, overlamning, av);
      }
      if (nasta === 5) {
        hand = mellanRuta(o.docka, overlamning, hand, franTill(t, bytet, bytet + 0.30));
      }
      bord.push({slag: 'kortbunt', plats: 'hand', c: r4(c), antal, yaw: hogar[nasta - 1].yaw * (1 - u) + hogar[nasta].yaw * u});
      return {...hand, bord};
    }
    const u = franTill(t, tur[7], lift);
    // Över lådans kant före inskjutningen. Lägg ned högen från öppningen till
    // den gamla högen; efter släppet följer fingrarna upp ur den öppna lådan.
    const ingangen = lyft(lerp(start, mitten, u), (LIVE.box.height + 0.04) * franTill(u, 0, 0.62));
    const neder = franTill(t, lift, fall);
    const c = t <= lift ? ingangen : lerp(fri, botten, neder);
    let hand = pad(c, antal, 'R');
    if (t > fall) {
      const upp = fall + 0.28;
      hand = t < upp ? mellanRuta(o.docka, pad(botten, antal, 'R'), pad(fri, antal, 'R'), franTill(t, fall, upp))
        : mellanRuta(o.docka, pad(fri, antal, 'R'), o.a1s, franTill(t, upp, sista));
    }
    bord.push({slag: 'kortbunt', plats: t >= fall ? 'lada' : 'hand', c: r4(c), antal, yaw: hogar[7].yaw * (1 - u)});
    return {...hand, bord};
  });
  return klipp('KORT-IN', 'kort-in', 'A1', 'A1S', F,
    {text: 'Danilos uppmätta handledstakt och längd, riktad till en full provrunda. Vänstern hjälper högern. Kortens samling och släppet i den uppmätta lådan är byggda.', bana: b});
}

/** Ger färdiga klipp för byggaren. Ankarens ställningar och varje kortplats
 * hämtas ur samma docka som ska spela klippen. Inga nät- eller filanrop. */
export function byggBordsgester(o: Underlag): Bordsklipp[] {
  const byte = delar(38, t => mellanRuta(o.docka, o.a1s, o.a1, franTill(t, 0, 37)));
  const klippen = [klipp('BYT-VILA', 'byt-vila', 'A1S', 'A1', byte, {text: 'Egen brygga mellan dockans båda viloställen, från sidan till framför kroppen.'}),
    vandEget(o), kortIn(o)];
  for (let n = 1; n <= 7; n++) {
    klippen.push(peka(o, n), marker(o, n, true), marker(o, n, false));
    for (let m = 1; m <= 7; m++) klippen.push(ratta(o, 'P' + n + '.C' + m));
  }
  const hip = dollFrame(o.docka).hip;
  for (const g of klippen) if (g.id !== 'RATTA') {
    frigoraArmar(g.frames, o.docka, hip);
  }
  return klippen;
}
