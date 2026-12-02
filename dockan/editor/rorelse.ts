// Rörelsen i editorn: en rörelse lyft ur filmen av livebordet som den är (ensam), eller flera efter varandra från ankare
// till ankare (sekvens), och ändringarna, de små egna rörelserna och uttrycken i ansiktet ovanpå. Rent: ingen three.js och
// ingen I/O, så att sidan, ett verktyg och ett test räknar likadant.
//
// Formatet är dockans (dockan/rorelser/*.json, läst av dockan/kropp/stage.ts): lägen i meter i dockans
// linsvärld (y upp, filten på y = 0, kameran mot -z), per ruta `L`/`R` (`s` axel, `e` armbåge, `w` handled, `p` handens
// 21 punkter i MediaPipes ordning), `h` huvudet, `g` blicken och `card` (`c` mitt, `l` långsida, `n` normal). R är
// dealerns högra sida, L hans vänstra.
import {brott, hallInom, type Granser, type Slag, type Stopp} from './kroppens-granser.ts';
import {liveShoeCard} from '../../standarden/table-live.ts';
import {CARD, cross as kryss3} from '../../standarden/space.ts';
import {arm, turned} from '../kropp/body.ts';
import {anpassatNyp, behallKortensLagen, medKortenISlasken, tummeVidBunt} from './kortinsamling.ts';
import type {Livsdel} from './livsdelar.ts';
export {LIVSDELAR, type Livsdel} from './livsdelar.ts';
import {foljBenen} from './filmens-ben.ts';
import {tumbojensDjup} from '../kropp/korttumboj.ts';

export type V3 = [number, number, number];
/** En vridning som kvaternion: x, y, z, w. */
export type Q = [number, number, number, number];
export type Limb = {s: number[]; e: number[]; w: number[]; k: number; p: number[][]};
/** Kortets mitt c, långsida l och framsidans normal n. b ger pilhöjd i meter
 * tvärs och längs kortet. tumfas anger tiden 0–1 för den vita kortändens
 * lokala böjning över tummen vid dealerns kortvändning. */
export type Card = {c: number[]; l: number[]; n: number[]; id?: number; b?: number[]; tumfas?: number};
/**
 * Ansiktet i en ruta: hur mycket av var ansiktsform som är på, 0–1 efter formens namn (dockorna har 30, med ARKits namn:
 * eyeBlinkLeft, browInnerUp, mouthSmileRight …; ARKIT_KARTA i dockan/bygge/bygg_docka.py). En form som inte står är i vila.
 * De lyfta rörelserna bär den riktiga dealerns min; uttrycken (medUttryck) läggs ovanpå i bilden.
 */
export type Ansikte = Record<string, number>;
/** tumgrepp är andelen av höger tumgrepp som ligger mot buntens översta kort. */
export type Bordssak = {slag: 'marker' | 'kortbunt'; c: number[]; antal: number; yaw?: number; plats?: string; tumgrepp?: number; kortlagen?: {id?: number; kortplats?: string; x: number; z: number; yaw: number; rygg?: boolean}[]};
/** kallruta är den fristående insamlingens ruta som ger kropp och hand vid
 * slasken. Fingergreppet kan fortfarande vara anpassat till nya kortantalet. */
export type Frame = {t?: number; filmgrepp?: 'R' | 'L'; kallruta?: number; anpassadTumme?: true; card: Card; bord?: Bordssak[]; L: Limb; R: Limb; h: number[]; g: number[]; hv?: number[]; ht?: number; a?: Ansikte};
/** Ett mätt avsnitt av filmen. Saknade handpunkter har en neutral fingerform på dockan. */
export type Kallsegment = {id: string; kat: string; hand: string; dealer: string; sekunder: [number, number]; antalRutor: number; saknadeHandrutor: {R: number; L: number}};
export type Kallrorelse = Omit<Motion, 'frames' | 'kallsegment'> & {kallsegment: Kallsegment; frames: (Omit<Frame, 'card'> & {card: null; t: number; synligaFingrar: {R: boolean; L: boolean}})[]};
/** Interpolatorn delar matematik med givarna. Skons kort är här bara dess interna koordinater. Källfilen och bilden saknar kort. */
export function spelbartKallsegment(m: Kallrorelse): Motion {
  const sko = kortetISkon();
  return {...m, frames: m.frames.map(f => ({...f, card: sko}))};
}
/** En lyft rörelse som den ligger i dockan/rorelser (bara det editorn läser). */
export type Motion = {about?: string; kallsegment?: Kallsegment; fps: number; frameCount: number; hip: number[]; frames: Frame[]; leavesShoe: number; edge: number[]; folds: number; rests: number; doll?: string; film?: string;
  insamling?: {kallplatser: string[]; allaPlatser: Frame[]; underlag: string; bordskort?: string[]};
  /** Ankaret rörelsen börjar och slutar i (rörelseschemats namn: A1, A2.3, A2M), i de lyfta rörelserna vid livebordet. */
  ankare?: {borjan: string; slut: string};
  /**
   * Hur en lyft rörelse är gjord (dockan/verktyg/lyft-till-docka.ts); editorn läser bara rutan där kortet byter hand och,
   * i grunddockans rörelser, källan (`kalla.dealer`: den riktiga dealern rörelsen är lyft ur).
   */
  made?: {from?: string; to?: string; egen?: string; kontakt?: {hand: 'R' | 'L'; topp: number; mot: number}; moment?: {id: string; plats?: string}; times?: {meet?: number; vila?: number; ligger?: number} | null; kalla?: {dealer?: string; /** Rutorna i lyftet, när rörelsen är ett stycke ur det (en kort slinga genom vilan). */ lyftetsRutor?: number[]} | null;
    /**
     * En svans (dockan/kropp/svans.ts): rörelsen börjar i given `giv`s ruta `ruta`, där högern lämnar kortet (rörelseschemats
     * A3PnCm), tal för tal; i givens andra halva `bytet` är det rutan `rutaIBytet`. `slag`: källans vridning hem till skon,
     * direkt till nästa handbyte, eller direkt hem till vilan.
     */
    svans?: {slag: string; giv: string; ruta: number; bytet: string; rutaIBytet: number} | null};
  /** Kortet som redan ligger på sin plats när rörelsen börjar (svansen direkt till nästa kort: rörelsens eget kort är nästa kort, i skon). */
  lagt?: {plats: string; card: Card};
  /** Kortplatsen given går till (P<plats>.C<kort>), i de lyfta rörelserna vid livebordet en lista med en. */
  to?: string | string[];
  /**
   * Givens märke (skrivet av dockan/verktyg/lyft-till-docka.ts, fältet marke): vilken hand som ger, hur kortet vänds och hur det sätts
   * ned; i grunddockans rörelser också källan som syns (`kalla`: "Danilo", "Frasse, omriktad från plats 2"), som en
   * väntan bär ensam.
   */
  marke?: {hander?: 'tva' | 'vanster'; vands?: 'pa-vagen' | 'vid-platsen' | 'ande-over-ande'; satts?: 'langsida' | 'kortsida' | 'plant'; kalla?: string}};
/** Givens märke i vanliga ord, för statusraden: tomt för en giv utan märke (de äldre); källan först när rörelsen har en. */
export const markeText = (m: Motion, plats: number): string => !m.marke ? '' : (m.marke.kalla ? `Källan: ${m.marke.kalla}. ` : '') + (!m.marke.hander ? '' : m.marke.hander === 'vanster' ? `Plats ${plats} ges med vänsterhanden ensam: kortet vänds ände över ände på platsen. `
  : `Plats ${plats} ges med handbyte, version ${m.marke.vands === 'vid-platsen' ? 'B: kortet vänds vid platsen' : 'A: kortet vänds på vägen'}${m.marke.satts === 'plant' ? ' och sätts ned plant' : ' och sätts ned kring sin långsida'}. `);

/** Lederna en ändring kan flytta. Höger och vänster är dealerns egna. */
export type Led = 'hogerHand' | 'vansterHand' | 'hogerArmbage' | 'vansterArmbage' | 'blick';
export const LEDER: Led[] = ['hogerHand', 'vansterHand', 'hogerArmbage', 'vansterArmbage', 'blick'];
export const LEDNAMN: Record<Led, string> = {hogerHand: 'Höger hand', vansterHand: 'Vänster hand', hogerArmbage: 'Höger armbåge', vansterArmbage: 'Vänster armbåge', blick: 'Blicken'};
/**
 * En ändring: leden förskjuts `flytt` meter (och en hand vrids `vrid` kring handleden, en kvaternion med längden 1) mot
 * grundrörelsen vid tiden `tid` (grundrörelsens sekunder), helt just då och mjukt in och ut `varar` sekunder åt varje håll
 * (filmens sekunder, de han ser).
 */
export type Andring = {id: string; tid: number; led: Led; flytt: V3; vrid: Q | null; varar: number};

/**
 * De små egna rörelserna (Jakob 2026-11-26: "5 autonoma mikrorörelser med den andra handen, eller huvudet och/eller små
 * rörelser med kroppen … som man också kan randomisera"): han andas, huvudet rör sig lätt, ett finger på en hand som
 * vilar lyfter, och kroppen väger över. `fro` är slumpens frö (samma frö ger samma rörelser), `delar` vilka som är på.
 * De tonar ut helt i varje dels början och slut, så att klippen möts i ankaren. (Blicken mot en spelare är inte en av
 * dem: i en lyft rörelse är blicken den riktiga dealerns hela tiden.)
 */
export type Liv = {fro: number; delar: Livsdel[]};

/** Förvalet för hur länge en ny ändring tonas in och ut, åt varje håll (Jakob 2026-11-26 via claude-dockan: 0,4 s). */
export const VARAR = 0.4;

// ---- små räknesätt -------------------------------------------------------------------------------------------
const add = (a: number[], b: number[]): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: number[], b: number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: number[], k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: readonly number[], b: readonly number[], k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const kryss = (a: number[], b: number[]): V3 => kryss3(a as V3, b as V3);
const norm = (a: number[]): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: number[], b: number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Kvaternionens vridning av en vektor. */
export function qrot(q: Q, v: number[]): V3 {
  const [x, y, z, w] = q, u: V3 = [x, y, z], t = mul(cross(u, v), 2);
  return add(add(v, mul(t, w)), cross(u, t));
}
/** En vridning som en vektor: axeln gånger vinkeln (radianer), den kortaste vägen. Vridningar kring samma punkt läggs ihop så. */
export function qlog(q: Q): V3 {
  let [x, y, z, w] = q; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = Math.hypot(x, y, z); if (s < 1e-9) return [0, 0, 0];
  const v = 2 * Math.atan2(s, w); return [x / s * v, y / s * v, z / s * v];
}
/** Vridningen ur en sådan vektor. */
export function qexp(r: readonly number[]): Q {
  const v = Math.hypot(r[0], r[1], r[2]); if (v < 1e-12) return [0, 0, 0, 1];
  const s = Math.sin(v / 2) / v; return [r[0] * s, r[1] * s, r[2] * s, Math.cos(v / 2)];
}
const kopia = (f: Frame): Frame => JSON.parse(JSON.stringify(f));
const kopiaKort = (c: Card): Card => JSON.parse(JSON.stringify(c));

/** Filmens tid ur grundrörelsens (Takt.ut): farten per del gör dem olika. Utan takt är de samma. */
export type Ut = (grundtid: number) => number;
const RAK: Ut = t => t;
/** Takten som spelas, så mycket som det tonade behöver: filmens tid, som en ändrings toning räknas i. */
export type Tider = {ut: Ut};
const RAKA: Tider = {ut: RAK};
/**
 * Hur mycket av en ändring som gäller vid tiden t (grundrörelsens tid): 1 vid dess tid, mjukt ned till 0 `varar`
 * sekunder därifrån, räknat i filmens tid (`ut`: Takt.ut), så att det han ser och ställer in är filmens sekunder.
 */
export const vikt = (a: Andring, t: number, ut: Ut = RAK) => smooth(1 - Math.abs(ut(t) - ut(a.tid)) / Math.max(1e-3, a.varar));
/** Ändringarnas ordning: efter tid och sedan id. Summan beror inte på den, men samma ordning ger exakt samma tal. */
const iOrdning = (a: Andring, b: Andring) => a.tid - b.tid || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// ---- följden --------------------------------------------------------------------------------------------------
export type Del = {namn: string; fran: number; till: number};
/**
 * Kortets tider i en rörelse som spelas, i följdens rutor: `fran` är rutan där rörelsen börjar, `lamnar` rutan där dess kort
 * lämnar skon och `ligger` rutan där det har lagts. `lamnar` är -Infinity när kortet redan är ur skon i rörelsens första
 * ruta (ett klipp som börjar i handbytet, eller med kortet på sin plats), och Infinity när det aldrig lämnar skon (en väntan,
 * vägen till skon och hem); `ligger` är Infinity när kortet inte läggs i rörelsen (ett klipp som slutar i handbytet har
 * det kvar i handen i sin sista ruta). `slapps` är rutan där handen lämnar kortet på sin plats (rörelseschemats A3PnCm och
 * A3DCm, där svansarna tar vid): `fran` när kortet redan ligger i rörelsens första ruta, Infinity när handen inte lämnar
 * det i rörelsen.
 */
export type Korttid = {fran: number; lamnar: number; ligger: number; slapps: number};
/**
 * Det editorn spelar: rutorna efter varandra och deras delar (sekunder i grundrörelsens tid). `held`: hur mycket var hand
 * håller kortet i varje ruta; `stilla`: hur stilla var hand ligger (1: handleden rör sig inte). `kort`: kortets tider,
 * en per rörelse som spelas (Korttid): rutan där dess kort lämnar skon och rutan där det ligger; en ändring som flyttar en
 * hand drar kortet med sig bara däremellan (greppVid). `kortTecken`: åt vilket håll kortets långsida räknas i varje ruta (1 eller -1, kortTeckenAv). `sekvens`
 * finns när flera rörelser spelas efter varandra.
 */
type Livstycke = {fran: number; till: number; verksam?: 'L' | 'R'; ankare: number[]};
export type Foljd = {kalltider?: number[]; kallsegment?: Kallsegment; livstycken?: Livstycke[]; fps: number; frames: Frame[]; hip: V3; delar: Del[]; held: {R: number; L: number}[]; stilla: {R: number; L: number}[]; kort: Korttid[]; kortTecken: number[]; sekvens?: Sekvens;
  /** Kortet som ligger på sin plats genom hela rörelsen, när den spelas ensam och inte bär det själv (Motion.lagt). */
  lagt?: Card};
/** En lyft rörelse med sitt filnamn (utan .json). */
export type Namngiven = {namn: string; rorelse: Motion};
/** En väg som sattes in mellan två rörelser i en sekvens (till skon eller hem): dess namn och de två den går mellan. */
export type Bro = {namn: string; efter: string; fore: string};
/**
 * En sekvens av lyfta rörelser vid livebordet (sekvens nedan): `rorelser` är rörelsernas namn som de spelas, med vägarna
 * som sattes in (`broar`). `borjar` är rutorna där en ny rörelse tar över med ett nytt kort i skon (det förra ligger på sin
 * plats och glider inte tillbaka till skon mellan två rutor), `lagda` korten som ligger kvar på sin plats från rutan där
 * de lades, och `skarvar` hur långt dockan hoppar där två rörelser möts (millimeter, bålen, armarna, händerna och huvudet).
 * `klipp` är, per rörelse, rutan där en giv lämnas för svansen som följer (klippFor), eller null för en som spelas till sitt slut.
 * Ett lagt kort har `filmensTill` när det ligger i ankaret som nästa rörelse börjar i (A3PnCm, A3DCm): den rörelsens sista
 * ruta, nästa ankare, dit kortet hör till filmen när korten är ett lager (bilden).
 */
export type Sekvens = {rorelser: string[]; broar: Bro[]; borjar: number[]; lagda: {ruta: number; tillRuta?: number; filmensTill?: number; plats?: string; kort: Card}[]; skarvar: {fran: string; till: string; mm: number}[]; klipp: (number | null)[]};

// ---- kortet i skon -------------------------------------------------------------------------------------------
/**
 * Kortet i skons mynning, som livebordets standard har det (standarden/table-live.ts liveShoeCard): mitten,
 * långsidan tvärs skon och framsidan in mot skon (ryggen ut). Det är kortet i ankaret vid skon (A2.3), där varje giv
 * börjar (dockan/verktyg/lyft/kortet.ts kortISkon räknar det likadant).
 */
export const kortetISkon = (): Card => { const s = liveShoeCard(); return {c: [...s.centre], l: norm(s.long), n: mul(norm(s.out), -1)}; };
/**
 * Nästa kort i skons mynning när rörelsens eget kort `kort` inte står där (mer än 2 mm därifrån): kortet i skon som
 * standarden har det, aldrig ett kort ur en rörelses första ruta (ett klipp som börjar i handbytet, A2M, har kortet i
 * handen där). null när rörelsens kort står i skon själv, så att skon aldrig visar två kort.
 */
export function nastaKortet(kort: Card, sko: Card = kortetISkon()): Card | null {
  return dist(kort.c, sko.c) > 0.002 ? sko : null;
}

/**
 * Hur mycket en hand är vid ett kort med mitten `c` (0–1): fingrarna (tummen och fingertopparna, och fingrarnas leder)
 * närmast kortets mitt, helt inom 5,5 cm och inte alls bortom 8 cm.
 */
const FINGRAR = [2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16, 18, 19, 20];
const vidKortet = (l: Limb, c: number[]) => smooth((0.08 - Math.min(...FINGRAR.map(j => dist(l.p[j], c)))) / 0.025);

/**
 * Vilken hand som håller kortet i varje ruta (vidKortet); delas mellan händerna när båda håller (när det lämnas över).
 * Från rutan `ligger`, där kortet har lagts, håller ingen det.
 */
function heldAv(frames: Frame[], ligger: number): {R: number; L: number}[] {
  return frames.map((f, i) => { if (i >= ligger) return {R: 0, L: 0};
    let R = vidKortet(f.R, f.card.c), L = vidKortet(f.L, f.card.c); const sum = R + L; if (sum > 1) { R /= sum; L /= sum; } return {R, L}; });
}
/** Var en hand ligger stilla: handleden rör sig mindre än 1,5 mm per ruta i de sju rutorna omkring. */
function stillaAv(frames: Frame[]): {R: number; L: number}[] {
  const steg = (i: number, s: 'R' | 'L') => dist(frames[i][s].w, frames[i - 1][s].w);
  return frames.map((_, i) => { const lugn = (s: 'R' | 'L') => { let mest = 0; for (let j = Math.max(1, i - 3); j <= Math.min(frames.length - 1, i + 3); j++) mest = Math.max(mest, steg(j, s)); return smooth(1 - mest / 0.0015); }; return {R: lugn('R'), L: lugn('L')}; });
}
/**
 * Kortets långsida åt samma håll i varje ruta, räknat bakåt från sista rutan (där kortet ligger med långsidan mot
 * dealern): ett kort och samma kort med ändarna bytta är ett, och en grundrörelse kan ge långsidan åt vilket håll som
 * helst. Utan det vändes kortets bild ett halvt varv på en ruta där grundrörelsen byter håll (givarna till plats 1 och 2, närmast skon,
 * gör det vid ruta 21). Bildens överkant ritas åt långsidans håll (scen.ts).
 */
function kortTeckenAv(frames: Frame[]): number[] {
  const kortTecken = frames.map(() => 1);
  for (let i = frames.length - 2; i >= 0; i--) kortTecken[i] = kortTecken[i + 1] * (dot(frames[i].card.l, frames[i + 1].card.l) < 0 ? -1 : 1);
  return kortTecken;
}
/**
 * En rörelse ensam, som den är, ruta för ruta: en rörelse lyft ur livebordets film (dockan/rorelser/lyft-<docka>-*.json,
 * dockan/verktyg/lyft-till-docka.ts) går från sitt ankare till sitt ankare i en och samma fil (en väntan i vilan, A1; en giv
 * från redo vid skon, A2.3, till A2.3), och ingen skarv jämnas ut. En giv delas som rörelseschemat: kortet ur skon till
 * handbytet (A2.3 till A2M, till rutan där kortet byter hand), handbytet till platsen (A2M till A3PnCm, tills kortet
 * ligger) och handen hem till skon (A3PnCm till A2.3); ett klipp som bara är en av dem har bara sina delar. En väntan, där
 * kortet står kvar i skon, är en enda del, och så är en svans (från rutan där handen lämnar kortet): i svansen direkt till
 * nästa kort ligger det givna kortet kvar på sin plats (`lagt`). Takten och blicken är rörelsens egna. `plats` är
 * kortplatsen (1–7) i delens namn för en giv utan ankare. `slapps` är rutan där handen lämnar kortet i en giv som går hem i
 * sin egen fil, när den som spelar vet den (dockval.ts slapprutor; kortetsTider).
 */
function livstycke(m: Motion, off: number, n: number): Livstycke {
  const id = m.made?.moment?.id, sista = n - 1;
  const verksam = id === 'VAND-EGET' || id === 'GIV-EGET' && [m.to ?? []].flat()[0] === 'D.C2' ? 'L'
    : id === 'RATTA' || id === 'PEKA' ? 'R' : undefined;
  const landat = m.frames[n - 1].card;
  const vant = id === 'VAND-EGET' ? m.frames.findIndex(r => dot(r.card.n, landat.n) > 0.99999 && dist(r.card.c, landat.c) < 0.0001) : -1;
  const rutor = [0, sista, m.made?.times?.meet, m.rests, m.made?.times?.vila, m.made?.times?.ligger, vant];
  const ankare = [...new Set(rutor.filter((r): r is number => typeof r === 'number' && Number.isInteger(r) && r >= 0 && r <= sista))].map(r => (off + r) / m.fps);
  return {fran: off / m.fps, till: (off + sista) / m.fps, verksam, ankare};
}

export function ensam(m: Motion, plats: number, slapps?: number): Foljd {
  const frames = m.frames.map(kopia), n = frames.length, fps = m.fps;
  const kalltider = m.kallsegment ? frames.map(f => f.t! - frames[0].t!) : undefined;
  const slut = kalltider?.at(-1) ?? (n - 1) / fps, giv = arGiv(m), tider = kortetsTider(m, slapps);
  if (m.made && 'helkropp' in m.made) {
    const id = m.made.moment?.id;
    const griphand = id === 'VAND-EGET' ? 'L' : id === 'KORT-IN' && frames[0].bord?.some(b => b.kortlagen && !b.plats?.includes('.')) ? 'R' : undefined;
    if (griphand) for (const ruta of frames) ruta.filmgrepp = griphand;
  }
  // (delarna: en giv delas vid rutan där kortet lämnar skon och där det ligger; en rörelse utan giv är en del)
  const lamnar = giv ? m.leavesShoe : n, ligger = giv ? m.rests : n;
  // (ett kort som aldrig lämnar skon håller ingen hand; annars håller händerna det tills det ligger)
  return {fps, frames, ...(m.kallsegment ? {kallsegment: m.kallsegment, kalltider} : {}), livstycken: [kalltider ? {fran: 0, till: slut, ankare: [0, slut]} : livstycke(m, 0, n)], hip: [m.hip[0], m.hip[1], m.hip[2]], held: heldAv(frames, tider.lamnar === Infinity ? 0 : tider.ligger), stilla: stillaAv(frames), kort: [{fran: 0, ...tider}], delar: delarAv(m, plats, giv, lamnar, ligger, slut), kortTecken: kortTeckenAv(frames),
    ...(m.lagt ? {lagt: kopiaKort(m.lagt.card)} : {})};
}
/**
 * Kortets tider i rörelsen `m`, i dess egna rutor (Korttid utan `fran`), ur det rörelsen säger om sitt kort: `leavesShoe`
 * (rutan där det lämnar skon) och `rests` (rutan där det ligger). En hel giv har båda. Klippet från skon till handbytet och
 * svansen direkt till nästa kort har bara den första: kortet är kvar i handen när klippet slutar. Givens andra halva börjar
 * med kortet i handen (dess första ruta har det inte i skon), så där har det lämnat skon före klippet. Svansen hem till skon
 * och svansen direkt hem till vilan har bara `rests` 0: kortet ligger från första rutan. En väntan och vägarna mellan vilan
 * och skon har ingetdera.
 *
 * Rutan där handen lämnar kortet (`slapps`, Korttid) står inte i givens fil: i en giv som läggs är den `slapps` när den
 * som spelar säger den (samlingens ruta där svansarna tar vid, dealerns kort ur sitt ankare: dockval.ts slapprutor),
 * annars sista rutan i en giv som slutar i sitt ankare (dealerns första kort, A3DC1), annars rutan där kortet ligger. Den
 * är 0 där kortet ligger från första rutan (svansarna hem och handen hem från dealerns kort), och aldrig i en rörelse som
 * inte lägger kortet (också vändningen av dealerns kort och rättningen, som håller ett kort som redan ligger).
 */
function kortetsTider(m: Motion, slapps?: number): {lamnar: number; ligger: number; slapps: number} {
  const n = m.frames.length, ur = Number.isInteger(m.leavesShoe) && m.leavesShoe >= 0 && m.leavesShoe < n, laggs = Number.isInteger(m.rests) && m.rests >= 0 && m.rests < n;
  if (!ur) return laggs ? {lamnar: -Infinity, ligger: m.rests, slapps: liggerKvar(m) ? 0 : Infinity} : {lamnar: Infinity, ligger: Infinity, slapps: Infinity};
  const iHanden = dist(m.frames[0].card.c, kortetISkon().c) > 0.002, ligger = laggs && m.rests > m.leavesShoe ? m.rests : Infinity;
  return {lamnar: iHanden ? -Infinity : m.leavesShoe, ligger,
    slapps: ligger === Infinity ? Infinity : Number.isInteger(slapps) && slapps! >= ligger && slapps! < n ? slapps! : /^A3/.test(m.ankare?.slut ?? '') ? n - 1 : ligger};
}
/** Lägger rörelsen ett kort: det lämnar skon (eller handbytet) och ligger på sin plats innan rörelsen är slut. */
const arGiv = (m: Motion) => Number.isInteger(m.leavesShoe) && Number.isInteger(m.rests) && m.leavesShoe >= 0 && m.rests > m.leavesShoe && m.rests < m.frames.length;
/** Rörelsens kort ligger på sin plats i varje ruta (svansen med källans vridning hem och den direkt hem till vilan: kortet är det givna, och ingen hand håller det). */
const liggerKvar = (m: Motion) => !arGiv(m) && m.rests === 0 && [m.to ?? []].flat().length > 0;
/** Svansarna i hans ord (dockan/kropp/svans.ts): vad högern gör från rutan där den lämnar kortet. */
const SVANSORD: Record<string, string> = {vridning: 'Handen lugnt hem till skon', direkt: 'Handen direkt till nästa kort', vilan: 'Handen hem till vilan'};
/** En rörelse utan kort i hans ord, efter ankarena: vägen till skon, vägen hem och skon till handbytet. */
const VAGORD: Record<string, string> = {'A1>A2.3': 'Ur vilan till skon', 'A2.3>A1': 'Från skon hem till vilan', 'A2.3>A2M': 'Kortet ur skon till handbytet'};
/** En kort slinga genom vilan: från vilan till vilan, ett stycke ur en väntan i filmen (lyft-<docka>-vila-<källa>-<n>). */
const arSlinga = (m: Motion) => m.ankare?.borjan === 'A1' && m.ankare.slut === 'A1' && Array.isArray(m.made?.kalla?.lyftetsRutor);
/** Vad en rörelse som inte lägger ett kort är, i hans ord: en svans, en väg mellan två ankare, en kort slinga genom vilan, eller null (en väntan i vilan). */
const utanKortOrd = (m: Motion): string | null => SVANSORD[m.made?.svans?.slag ?? ''] ?? VAGORD[`${m.ankare?.borjan}>${m.ankare?.slut}`] ?? (arSlinga(m) ? 'Slinga genom vilan' : null);
/** Platsen en lyft giv går till (fältet `to`, P<plats>.C<kort>), eller null för en rörelse som inte lägger ett kort. */
export const platsFor = (m: Motion) => Number(/^P(\d)\./.exec([m.to ?? []].flat()[0] ?? '')?.[1]) || null;
/** Vilket av platsens kort (1–7) en lyft giv lägger (fältet `to`, P<plats>.C<kort>), eller null för en rörelse som inte lägger ett kort. */
export const kortFor = (m: Motion) => Number(/^(?:P\d|D)\.C(\d)$/.exec([m.to ?? []].flat()[0] ?? '')?.[1]) || null;
/**
 * En rörelses delar (ensam ovan): en lyft giv efter rörelseschemat och sina egna tider; en giv utan ankare: till skon, kortet
 * till platsen och tillbaka. Delen där kortet läggs säger platsen och vilket av platsens kort det är. En svans och en väg
 * mellan två ankare är en del med sitt eget ord (utanKortOrd), och en kort slinga genom vilan likaså; bara en väntan heter Väntan.
 */
function delarAv(m: Motion, plats: number, giv: boolean, lamnar: number, ligger: number, slut: number): Del[] {
  const fps = m.fps, byte = m.made?.times?.meet, a = m.ankare, kort = kortFor(m), SKON = 'Kortet ur skon till handbytet', PLATSEN = kort ? `Handbytet till plats ${platsFor(m) ?? plats}, kort ${kort}` : 'Handbytet till platsen', HEM = 'Handen hem till skon';
  if (m.kallsegment) return [{namn: `Källsegment ${m.kallsegment.id} · ${m.kallsegment.kat}`, fran: 0, till: slut}];
  if (m.made?.moment) {
    const ord: Record<string, string> = {'GIV-EGET': 'Ge eget kort', 'REDO-GRUND': 'Vänta vid skon', 'TILL-SKON': 'Till skon', 'TILL-VILAN': 'Till vilan',
      'HEM-TILL-VILAN': 'Handen från kortet till vilan', 'HEM-TILL-SKON': 'Handen från kortet till skon',
      'INSATS-VILA': 'Vänta på insatserna', 'VILA-GRUND': 'Vila', 'VILA-VARIANT': 'Slinga genom vilan', 'BYT-VILA': 'Byt viloställning', 'SVEP': 'Svep bordet', 'RATTA': 'Rätta till kortet', 'VAND-EGET': 'Vänd eget kort', 'PEKA': 'Peka på spelaren', 'MARKER-IN': 'Ta in marker', 'MARKER-UT': 'Betala ut marker', 'KORT-IN': 'Samla in korten'};
    return [{namn: ord[m.made.moment.id] ?? 'Rörelse', fran: 0, till: slut}];
  }
  if (a?.borjan === 'A2.3' && a.slut === 'A2M') return [{namn: SKON, fran: 0, till: slut}];
  if (a?.borjan === 'A2M' && giv) return [{namn: PLATSEN, fran: 0, till: ligger / fps}, {namn: HEM, fran: ligger / fps, till: slut}];
  if (a?.borjan === 'A2.3' && giv && Number.isInteger(byte)) return [{namn: SKON, fran: 0, till: byte! / fps}, {namn: PLATSEN, fran: byte! / fps, till: ligger / fps}, {namn: HEM, fran: ligger / fps, till: slut}];
  return giv ? [{namn: 'Till skon', fran: 0, till: lamnar / fps}, {namn: `Kortet till plats ${plats}`, fran: lamnar / fps, till: ligger / fps}, {namn: 'Tillbaka till vilan', fran: ligger / fps, till: slut}] : [{namn: utanKortOrd(m) ?? 'Väntan', fran: 0, till: slut}];
}
// ---- sekvensen ---------------------------------------------------------------------------------------------------
/**
 * Ett ankare en rörelse börjar eller slutar i: rörelseschemats namn (A1, A2.3, A2M; null när rörelsen inte säger det),
 * och för handbytet källan, eftersom A2M är ett per källa (Danilos och Frasses handbyte är olika ställningar).
 */
export type Ankaret = {namn: string | null; kalla: string | null};
/** Källan, den riktiga dealern rörelsen är lyft ur: grunddockans rörelser säger den (made.kalla.dealer); Danilos och Frasses egna dockor är sin egen dealers. */
const kallaAv = (m: Motion) => m.made?.kalla?.dealer ?? m.doll ?? null;
export const ankaret = (m: Motion, vid: 'borjan' | 'slut'): Ankaret => {
  const namn = m.ankare?.[vid] ?? null;
  return {namn, kalla: namn === 'A2M' || namn === 'A3DC1' ? kallaAv(m) : null};
};
/** Två rörelser möts där den förra slutar i samma ankare som nästa börjar i (handbytet: hos samma källa). */
const passar = (slut: Ankaret, borjan: Ankaret) => slut.namn !== null && slut.namn === borjan.namn && slut.kalla === borjan.kalla;
/** Ankarena i hans ord (rörelseschemats namn, dockan/rorelsekatalog.json). */
const ANKARORD: Record<string, string> = {A1: 'vilan', 'A2.3': 'redo vid skon', A2M: 'handbytet'};
/** Ankaret där ett kort har landat (A3P<plats>C<kort>), i hans ord. */
const landat = (namn: string) => { const m = /^A3P(\d)C(\d)$/.exec(namn); return m ? `kortet på plats ${m[1]}, där handen lämnar det` : null; };
const sagt = (a: Ankaret) => a.namn === null ? 'ett ankare den inte säger' : `${ANKARORD[a.namn] ?? landat(a.namn) ?? a.namn} (${a.namn})${a.kalla ? ` hos ${a.kalla.charAt(0).toUpperCase()}${a.kalla.slice(1)}` : ''}`;
/**
 * Rutan där given `fore` lämnas när svansen `x` följer den i en sekvens: svansen börjar i givens ruta där högern lämnar
 * kortet, tal för tal (made.svans: `ruta` i den hela given, `rutaIBytet` i givens andra halva), så given spelas till och
 * med den rutan och svansen tar vid. null när `x` inte är en svans till just den given, eller kortet inte ligger där än.
 */
export function klippFor(fore: Namngiven, x: Namngiven): number | null {
  const byggd = x.rorelse.made, s = byggd?.svans, m = fore.rorelse;
  let ruta: number | null = null;
  if (s) ruta = s.giv === fore.namn ? s.ruta : s.bytet === fore.namn ? s.rutaIBytet : null;
  else if (byggd?.moment?.id === 'RATTA') {
    const ref = /(?:^|\/)([^/]+)\.json#(\d+)$/.exec(byggd.from ?? '');
    if (ref?.[1] === fore.namn) ruta = Number(ref[2]);
  }
  return ruta !== null && Number.isInteger(ruta) && arGiv(m) && ruta >= m.rests && ruta < m.frames.length ? ruta : null;
}
/**
 * Flera lyfta rörelser efter varandra i en tagning vid livebordet (en väntan, vägen till skon, givar till några platser, vägen
 * hem, en väntan). Var och en slutar i det ankare nästa börjar i (två halvor av en giv i handbytet hos samma källa); passar
 * två inte ihop sätts den enda av `broar` (vägen till skon, A1 till A2.3, och hem, A2.3 till A1) som passar emellan in, och
 * står i `sekvens.broar`. Passar ingen, eller flera, stannar det med ett fel i vanliga ord som säger de två rörelserna och
 * deras ankare. Där två möts tas nästa rörelses första ruta (samma ankare) bort, så att de går i ett svep utan stopp.
 * Varje rörelse spelas som den är (ensam), och är en del. Ett kort som har lagts ligger kvar på sin plats resten av
 * tagningen (`sekvens.lagda`), medan nästa kort står i skon från nästa rörelses första ruta. Hur väl rörelserna möts står i
 * `sekvens.skarvar` (0 mm när ankarena är samma).
 *
 * En giv följd av sin svans (dockan/kropp/svans.ts) lämnas i rutan där högern lämnar kortet (klippFor; `sekvens.klipp`), ett
 * ankare mitt i givens fil (A3PnCm), och svansen tar vid där: källans vridning hem till skon eller direkt hem till vilan, med
 * det givna kortet kvar i sina egna rutor, eller direkt till källans handbyte, där svansens kort är nästa kort (det givna ligger kvar genom
 * `sekvens.lagda`) och nästa rörelse måste vara kortet från det handbytet till en plats. En svans spelas bara efter sin
 * egen giv, eller först i sekvensen.
 *
 * Varje rörelse behåller sitt eget grepp om kortet och sina egna tider för det (`kort`, en Korttid per rörelse, räknad till
 * sekvensens rutor): en hand som flyttas drar kortet med sig i en sekvens precis som i rörelsen ensam (greppVid). Handen
 * lämnar kortet där given lämnas för sin svans, och i en giv som går hem i sin egen fil i rutan `slapprutor` säger för den
 * (rörelsens namn och ruta, dockval.ts slapprutor; ensam).
 */
export function sekvens(onskade: readonly Namngiven[], broar: readonly Namngiven[] = [], slapprutor: Readonly<Record<string, number>> = {}): Foljd {
  if (!onskade.length) throw Error('En sekvens har minst en rörelse.');
  const rorelser: Namngiven[] = [onskade[0]], insatta: Bro[] = [], insattVid = new Set<number>();
  for (const x of onskade.slice(1)) {
    const fore = rorelser[rorelser.length - 1], borjan = ankaret(x.rorelse, 'borjan'), slut = klippFor(fore, x) !== null ? borjan : ankaret(fore.rorelse, 'slut');
    const franRuta = x.rorelse.made?.from, tillRuta = fore.rorelse.made?.to;
    const annanGiv = /^A3P/.test(borjan.namn ?? '') && franRuta?.includes('#') && tillRuta?.includes('#') && franRuta !== tillRuta;
    if (annanGiv || !passar(slut, borjan)) {
      const passande = broar.filter(b => passar(slut, ankaret(b.rorelse, 'borjan')) && passar(ankaret(b.rorelse, 'slut'), borjan));
      if (passande.length !== 1) {
        const varfor = slut.namn === 'A2M' && borjan.namn === 'A2M' ? 'Två halvor av en giv möts i handbytet, som är ett per källa: de paras bara inom samma källa.'
          : x.rorelse.made?.svans ? `En svans börjar i rutan där handen lämnar kortet i sin egen giv (${x.rorelse.made.svans.giv}), och spelas bara efter den.`
          : fore.rorelse.made?.svans?.slag === 'direkt' ? 'Efter handen direkt till nästa kort följer kortet från handbytet till en plats, från samma källa.'
          : passande.length > 1 ? `Flera vägar passar emellan (${passande.map(b => b.namn).join(', ')}): skriv den som ska gå där.`
          : broar.length ? `Ingen väg passar emellan (${broar.map(b => `${b.namn} går från ${sagt(ankaret(b.rorelse, 'borjan'))} till ${sagt(ankaret(b.rorelse, 'slut'))}`).join('; ')}).`
          : 'Ingen väg till skon eller hem finns att sätta emellan.';
        throw Error(`Sekvensen går inte ihop: ${fore.namn} slutar i ${sagt(slut)}, men ${x.namn} börjar i ${sagt(borjan)}. ${varfor}`);
      }
      insattVid.add(rorelser.length); rorelser.push(passande[0]); insatta.push({namn: passande[0].namn, efter: fore.namn, fore: x.namn});
    }
    rorelser.push(x);
  }
  const m0 = rorelser[0].rorelse, fps = m0.fps;
  for (const x of rorelser) if (x.rorelse.fps !== fps || dist(x.rorelse.hip, m0.hip) > 1e-6) throw Error(`Sekvensens rörelser är inte gjorda för samma docka: ${x.namn} och ${rorelser[0].namn} har olika höft eller antal rutor per sekund.`);
  // (rutan där en giv lämnas för svansen som följer den; null: rörelsen spelas till sitt slut)
  const klipp = rorelser.map((x, k) => k + 1 < rorelser.length ? klippFor(x, rorelser[k + 1]) : null);
  const livstycken: Livstycke[] = [], frames: Frame[] = [], held: {R: number; L: number}[] = [], kortTecken: number[] = [], delar: Del[] = [], kort: Korttid[] = [], s: Sekvens = {rorelser: rorelser.map(x => x.namn), broar: insatta, borjar: [], lagda: [], skarvar: [], klipp};
  const kropp = (f: Frame) => [f.h, f.g, ...(['R', 'L'] as const).flatMap(k => [f[k].s, f[k].e, f[k].w, ...f[k].p])];
  let slask: Bordssak | undefined;
  // (det kort den förra rörelsen lade i sitt slutankare: det hör till filmen genom rörelsen som börjar där, se Sekvens)
  let iAnkaret: Sekvens['lagda'][number] | null = null;
  rorelser.forEach((x, k) => {
    const r = x.rorelse, plats = platsFor(r);
    // I en spelad runda ligger de faktiskt utdelade korten på vårt bords kortplatser.
    const insamling = k > 0 && r.made?.moment?.id === 'KORT-IN'
      ? behallKortensLagen(r, s.lagda.filter(c => c.tillRuta === undefined)) : null;
    const spelad = insamling ? {...r, frames: insamling, frameCount: insamling.length} : r;
    const e = ensam(spelad, plats ?? 0, slapprutor[x.namn]), off = k ? frames.length - 1 : 0, bort = k ? 1 : 0, vila = /-(vantan|vila)-(?:[a-z]+-)?(\d+)$/.exec(x.namn), giv = arGiv(r);
    // (så många av rörelsens rutor spelas: alla, eller till och med rutan där svansen tar vid)
    const n = klipp[k] === null ? e.frames.length : klipp[k]! + 1;
    // (grunddockans rörelser säger sin dealer i delens namn: "Kort 1 till plats 4: Danilo", "Väntan 1: Frasse", "Slinga genom vilan 2: Danilo")
    const kalla = r.marke?.kalla ? `: ${r.marke.kalla.split(',')[0]}` : '', insatt = insattVid.has(k) ? ' (insatt)' : '';
    if (k && klipp[k - 1] !== null && r.made?.moment?.id === 'RATTA') {
      // I en tagning börjar rättningen med kortet precis där given lade det. Behåll handens rörelse och
      // tona in rättningens egen kortställning under dess ansats. Ensam kan den börja med ett snett kort.
      const fore = frames[off].card, start = e.frames[0].card;
      const dc = sub(fore.c, start.c), dl = sub(fore.l, start.l);
      for (let t = 0; t < n; t++) {
        const kvar = 1 - smooth(t / Math.min(n - 1, Math.max(2, Math.round(0.2 * fps))));
        const c = e.frames[t].card;
        c.c = add(c.c, mul(dc, kvar)); c.l = norm(add(c.l, mul(dl, kvar)));
      }
    }
    if (k) { const a = kropp(frames[off]), b = kropp(e.frames[0]); s.skarvar.push({fran: rorelser[k - 1].namn, till: x.namn, mm: Math.round(Math.max(...a.map((p, i) => dist(p, b[i]))) * 10000) / 10});
      // (ett nytt kort i skon: det förra ligger kvar och glider inte dit; i handbytet och där kortet står kvar i skon är det samma kort)
      if (dist(frames[off].card.c, e.frames[0].card.c) > 0.002) s.borjar.push(off + 1); }
    // (en svans direkt till nästa kort som inte följer sin giv, först i sekvensen: det givna kortet ligger från första rutan)
    if (iAnkaret) { iAnkaret.filmensTill = off + n - 1; iAnkaret = null; }
    if (r.lagt && !(k && klipp[k - 1] !== null) && !s.lagda.some(c => c.plats === r.lagt!.plats && c.tillRuta === undefined)) s.lagda.push({ruta: off, filmensTill: off + n - 1, plats: r.lagt.plats, kort: kopiaKort(r.lagt.card)});
    const moment = r.made?.moment, platsId = moment?.plats ?? [r.to ?? []].flat()[0];
    const tarKort = moment?.id === 'RATTA' || moment?.id === 'VAND-EGET', samlar = moment?.id === 'KORT-IN';
    if (tarKort || samlar) {
      const upptagna = s.lagda.filter(c => c.tillRuta === undefined && (samlar || c.plats === platsId));
      for (const c of upptagna) c.tillRuta = off + bort;
      if (samlar && k > 0 && !insamling) {
        const antal = new Map<string, number>();
        for (const c of upptagna) if (c.plats) { const stol = c.plats.split('.')[0]; antal.set(stol, (antal.get(stol) ?? 0) + 1); }
        for (const frame of e.frames) if (frame.bord) {
          const kvar = frame.bord.filter(b => b.slag === 'kortbunt' && b.plats && antal.has(b.plats)).reduce((sum, b) => sum + antal.get(b.plats!)!, 0);
          frame.bord = frame.bord.map(b => {
            if (b.slag !== 'kortbunt' || !b.plats) return b;
            const nu = antal.get(b.plats) ?? (b.plats === 'hand' || b.plats === 'lada' ? upptagna.length - kvar : 0);
            tummeVidBunt(frame, b, nu);
            return {...b, antal: nu};
          }).filter(b => b.antal > 0);
        }
      }
    }
    if (slask) {
      const gamla = slask;
      e.frames = e.frames.map(f => medKortenISlasken(f, gamla));
    }
    slask = e.frames[n - 1].bord?.find(b => b.plats === 'lada');
    livstycken.push(livstycke(spelad, off, n));
    frames.push(...e.frames.slice(bort, n)); held.push(...e.held.slice(bort, n)); kortTecken.push(...e.kortTecken.slice(bort, n));
    // (kortets tider är rörelsens egna, flyttade till dess plats i sekvensen; det som aldrig händer står kvar som oändligt.
    // En giv som lämnas för sin svans lämnas där handen lämnar kortet: den rutan är ankaret svansen börjar i.)
    kort.push({fran: off, lamnar: off + e.kort[0].lamnar, ligger: off + e.kort[0].ligger, slapps: off + (klipp[k] ?? e.kort[0].slapps)});
    // (det lagda kortet tar över först i nästa rörelses första ruta: till och med rörelsens sista ruta ligger dess eget kort
    // där, så att exakt ett kort ligger på platsen i varje ruta. Följer svansen med källans vridning, eller den direkt hem till
    // vilan, bär den kortet vidare i sina egna rutor, och det lagda tar över efter den.)
    const nasta = rorelser[k + 1]?.rorelse;
    const barVidare = nasta && liggerKvar(nasta) && (klipp[k] !== null || (platsId && [nasta.to ?? []].flat().includes(platsId)));
    if (!barVidare && (giv || liggerKvar(r) || tarKort)) {
      const lagt: Sekvens['lagda'][number] = {ruta: off + n, plats: platsId, kort: kopiaKort(e.frames[n - 1].card)};
      s.lagda.push(lagt);
      // (rörelsen slutar i kortets ankare: en giv lämnad för sin svans, eller en fil som slutar där, som dealerns första kort och rättningen)
      if (klipp[k] !== null || /^A3/.test(r.ankare?.slut ?? '')) iAnkaret = lagt;
    }
    delar.push({namn: (moment ? e.delar[0].namn : giv ? `Kort ${kortFor(r) ?? 1} till plats ${plats}${kalla}` : vila ? `${vila[1] === 'vila' ? 'Slinga genom vilan' : 'Väntan'} ${vila[2]}${kalla}` : utanKortOrd(r) ? `${utanKortOrd(r)}${kalla}` : x.namn) + insatt, fran: off / fps, till: (off + n - 1) / fps});
  });
  return {fps, frames, livstycken, hip: [m0.hip[0], m0.hip[1], m0.hip[2]], held, stilla: stillaAv(frames), kort, delar, kortTecken, sekvens: s};
}
export const langd = (f: Foljd) => f.kalltider?.at(-1) ?? (f.frames.length - 1) / f.fps;

/** Var i rutorna tiden t är. I en sekvens är en tid som är en hel ruta, sånär som på räkningens avrundning, den rutan: där byter kortet rörelse mellan två rutor (rutaVid). */
const rutplats = (f: Foljd, t: number) => {
  const tider = f.kalltider;
  if (tider) {
    if (t <= 0 || tider.length === 1) return 0;
    if (t >= tider[tider.length - 1]) return tider.length - 1;
    let a = 0, b = tider.length - 1;
    while (b - a > 1) { const i = Math.floor((a + b) / 2); if (tider[i] <= t) a = i; else b = i; }
    return a + (t - tider[a]) / (tider[b] - tider[a]);
  }
  const at = Math.max(0, Math.min(f.frames.length - 1, t * f.fps)), hel = Math.round(at); return f.sekvens && Math.abs(at - hel) < 1e-6 ? hel : at; };

// ---- takten ----------------------------------------------------------------------------------------------------
/** Hur mycket fortare eller långsammare än grundrörelsen en del får gå. */
export const FART = {minst: 0.25, mest: 4};
/**
 * Delarna som de blir i den färdiga filmen, och omräkningen mellan filmens tid (`ut`) och grundrörelsens (`grund`).
 * `spann` är den del av grundrörelsen som varje del spelar (följdens delar); `forval` säger att farten är rörelsens egen
 * och inte hans val.
 */
export type Takt = {fart: number[]; delar: Del[]; spann: Del[]; langd: number; forval: boolean; grund(t: number): number; ut(grundtid: number): number};
const inom = (k: number) => Math.max(FART.minst, Math.min(FART.mest, k));
/**
 * Takten (Jakob 2026-11-26: "Kan jag snabba upp eller korta av en rörelse?"): varje del av följden går med sin egen
 * fart, jämnt genom hela delen. Delarna börjar och slutar i ett ankare, där händerna står stilla, så bytet av fart
 * syns inte. Allt annat (ändringarna, vem som håller kortet) räknas i grundrörelsens tid, och en ändrings toning i
 * filmens. Utan fart (`fart` tom) spelas rörelsen i sin egen takt, ruta för ruta.
 */
export function takt(f: Foljd, fart: readonly number[] = [], forval = !fart.length): Takt {
  const spann = f.delar, k = spann.map((_, i) => inom(Number(fart[i]) || 1)), delar: Del[] = []; let t = 0;
  spann.forEach((d, i) => { const l = (d.till - d.fran) / k[i]; delar.push({namn: d.namn, fran: t, till: t + l}); t += l; });
  const del = (lista: readonly Del[], x: number) => { const i = lista.findIndex(d => x < d.till); return i < 0 ? lista.length - 1 : i; };
  const mellan = (x: number, d: Del) => Math.max(d.fran, Math.min(d.till, x));
  return {fart: k, delar, spann: [...spann], langd: t, forval,
    grund: x => { const i = del(delar, x); return mellan(spann[i].fran + (x - delar[i].fran) * k[i], spann[i]); },
    ut: x => { const i = del(spann, x); return mellan(delar[i].fran + (x - spann[i].fran) / k[i], delar[i]); }};
}

/** Avståndet nedåt från mitten till kortets undersida, med samma böjning som scenen ritar. */
function kortdjup(k: Card): number {
  const acrossY = k.n[2] * k.l[0] - k.n[0] * k.l[2];
  return Math.abs(acrossY) * CARD.width / 2 + Math.abs(k.l[1]) * CARD.height / 2
    + Math.max(0, k.n[1] * (k.b?.[0] ?? 0)) + Math.max(0, k.n[1] * (k.b?.[1] ?? 0))
    + CARD.thickness / 2;
}

/**
 * Korten som ligger på bordet vid rutan. `baraFilmens`: bara de som hör till filmen när korten är ett lager (bilden), alltså
 * kortet i ankaret som rörelsen började i, till och med rörelsens sista ruta.
 */
function lagdaVid(f: Foljd, ruta: number, baraFilmens = false): Card[] {
  const lagda = (f.sekvens?.lagda ?? []).filter(x => ruta >= x.ruta - 1e-6 && (x.tillRuta === undefined || ruta < x.tillRuta - 1e-6)
    && (!baraFilmens || (x.filmensTill !== undefined && ruta <= x.filmensTill + 1e-6))).map(x => x.kort);
  return f.lagt ? [f.lagt, ...lagda] : lagda;
}

/** Kortens projektioner på filten överlappar om ingen av deras fyra kantriktningar skiljer dem åt. */
function kortOverlappar(a: Card, b: Card): boolean {
  const dx = a.c[0] - b.c[0], dz = a.c[2] - b.c[2];
  const kanter = (k: Card) => [mul(k.l, CARD.height / 2), mul(cross(k.n, k.l), CARD.width / 2)];
  const [al, ax] = kanter(a), [bl, bx] = kanter(b);
  // En böjd kant flyttas en bit längs normalen. Ta med den biten när kortet lutar.
  const boj = Math.abs(a.b?.[0] ?? 0) + Math.abs(a.b?.[1] ?? 0) + tumbojensDjup(a.tumfas) + CARD.thickness / 2;
  for (const kant of [al, ax, bl, bx]) {
    const proj = (v: number[]) => Math.abs(v[0] * kant[2] - v[2] * kant[0]);
    if (Math.abs(dx * kant[2] - dz * kant[0]) > proj(al) + proj(ax) + proj(bl) + proj(bx) + boj * proj(a.n)) return false;
  }
  return true;
}

/** Grundrörelsen vid tiden t, mellan två rutor (som dockan/kropp/stage.ts setTime), och hur mycket var hand håller kortet. */
export function rutaVid(f: Foljd, t: number): {frame: Frame; held: {R: number; L: number}; stilla: {R: number; L: number}} {
  if (f.frames.length === 1) return {frame: kopia(f.frames[0]), held: f.held[0], stilla: f.stilla[0]};
  const at = rutplats(f, t), i = Math.min(f.frames.length - 2, Math.floor(at)), k = at - i, a = f.frames[i], b = f.frames[i + 1];
  const limb = (s: 'R' | 'L'): Limb => ({s: mix(a[s].s, b[s].s, k), e: mix(a[s].e, b[s].e, k), w: mix(a[s].w, b[s].w, k), k: a[s].k, p: a[s].p.map((p, j) => mix(p, b[s].p[j], k))});
  // I en sekvens glider kortet inte från sin plats tillbaka till skon där nästa rörelse tar ett nytt kort: det ligger kvar
  // till nästa rörelses första ruta och står då i skon (kk är 0 mellan de två rutorna; annars blandas kortet som resten).
  const kk = f.sekvens?.borjar.includes(i + 1) ? 0 : k;
  // Ett kort och samma kort med ändarna bytta är ett: långsidan tas åt samma håll i båda rutorna innan de blandas.
  const al = f.kortTecken[i] < 0 ? mul(a.card.l, -1) : a.card.l, bl = dot(al, b.card.l) < 0 ? mul(b.card.l, -1) : b.card.l, long = norm(mix(al, bl, kk)), toward = mix(a.card.n, b.card.n, kk), d = dot(toward, long);
  const card: Card = {c: mix(a.card.c, b.card.c, kk), l: long, n: norm(sub(toward, mul(long, d))), ...(a.card.b || b.card.b ? {b: [0, 1].map(j => (a.card.b?.[j] ?? 0) + ((b.card.b?.[j] ?? 0) - (a.card.b?.[j] ?? 0)) * kk)} : {})};
  if (a.card.tumfas !== undefined || b.card.tumfas !== undefined) {
    const start = a.card.tumfas ?? 0, slut = b.card.tumfas ?? 1;
    card.tumfas = start + (slut - start) * kk;
  }
  const hi = f.held[i], hj = f.held[i + 1], si = f.stilla[i], sj = f.stilla[i + 1];
  const held = {R: hi.R + (hj.R - hi.R) * k, L: hi.L + (hj.L - hi.L) * k};
  const R = limb('R'), L = limb('L');
  // När kortet fälls plant går dess kant i en båge. Låt undersidan följa höjden mellan rutorna
  // och över kort som redan ligger där. Handen som håller det följer med lika långt.
  const djup = kortdjup(card);
  const kantFran = a.card.c[1] - kortdjup(a.card), kantTill = b.card.c[1] - kortdjup(b.card);
  let botten = kantFran + (kantTill - kantFran) * kk;
  for (const kort of lagdaVid(f, at)) {
    const topp = kort.c[1] + CARD.thickness / 2 + 1e-8;
    if (topp > botten && kortOverlappar(card, kort)) botten = topp;
  }
  const hojning = botten + djup - card.c[1];
  if (hojning > 1e-8) {
    card.c[1] += hojning;
    for (const [s, hand] of [['R', R], ['L', L]] as const) if (held[s] > 0) {
      hand.w[1] += hojning;
      for (const p of hand.p) p[1] += hojning;
    }
  }
  if (b.filmgrepp && k > 1e-8 && k < 1 - 1e-8) {
    foljBenen(R, a.R, b.R, k, 'R', b.filmgrepp);
    foljBenen(L, a.L, b.L, k, 'L', b.filmgrepp);
  }
  // Ansiktet, där rörelsen har ett (de lyfta rörelserna vid livebordet bär dealerns min i fältet a): varje form blandad
  // mellan de två rutorna. En rörelse utan ansikte får inget.
  const ansikte = a.a || b.a ? Object.fromEntries([...new Set([...Object.keys(a.a ?? {}), ...Object.keys(b.a ?? {})])].map(n => [n, (a.a?.[n] ?? 0) + ((b.a?.[n] ?? 0) - (a.a?.[n] ?? 0)) * k])) : null;
  // (huvudets eget mål och tippning, där rörelsen har dem (de lyfta rörelserna: hv och ht), blandade som blicken; en ruta
  // utan hv har huvudet mot blicken. Utan dem siktar dockans huvud på blicken g och inte på dealerns huvud: så föll fjärde
  // och femte försöket av lyftet 2026-11-27)
  const huvud = a.hv || b.hv ? {hv: mix(a.hv ?? a.g, b.hv ?? b.g, k)} : {}, tipp = a.ht !== undefined || b.ht !== undefined ? {ht: (a.ht ?? 0) + ((b.ht ?? 0) - (a.ht ?? 0)) * k} : {};
  let bord = k === 1 ? b.bord : a.bord?.map((sak, j) => {
    const nasta = sak.plats ? b.bord?.find(s => s.plats === sak.plats && s.slag === sak.slag) : b.bord?.[j];
    if (!nasta || sak.slag !== nasta.slag || sak.plats !== nasta.plats) return sak;
    const vinkel = (nasta.yaw ?? 0) - (sak.yaw ?? 0);
    const kortlagen=sak.kortlagen?.map((q,i)=>{
      const r=(q.id===undefined?nasta.kortlagen?.[i]:nasta.kortlagen?.find(s=>s.id===q.id))??q;
      const vinkel=r.yaw-q.yaw;
      return {...q,x:q.x+(r.x-q.x)*k,z:q.z+(r.z-q.z)*k,yaw:q.yaw+Math.atan2(Math.sin(2*vinkel),Math.cos(2*vinkel))*k/2};
    });
    const c = mix(sak.c, nasta.c, k), nederst = sak.kortlagen?.[0]?.id;
    if (sak.plats === 'hand' && nasta.antal > sak.antal && nederst !== undefined) {
      // Före upptagsrutan syns bara gamla lager: deras botten ligger ovanpå
      // det nya kortet som fortfarande syns utlagt i denna mellanruta.
      const upp = nasta.kortlagen?.findIndex(q => q.id === nederst) ?? 0;
      c[1] += Math.max(0, upp) * CARD.thickness * k;
    }
    return {...sak, c, yaw: (sak.yaw ?? 0) + Math.atan2(Math.sin(vinkel), Math.cos(vinkel)) * k,...(kortlagen?{kortlagen}:{})};
  });
  if (k > 0 && k < 1 && bord && b.filmgrepp) {
    const hand = bord.find(s => s.plats === 'hand'), kvar = bord.filter(s => s.plats?.includes('.'));
    if (a.anpassadTumme || b.anpassadTumme) {
      // Vid tjocka buntar kan tumdynan behöva rulla även mellan rutorna.
      const pol = sub(mix(a.R.p[2], b.R.p[2], k), R.p[1]) as V3;
      R.p = anpassatNyp(R.p as V3[], mix(a.R.p[4], b.R.p[4], k), pol, hand ?? bord.find(s => s.plats === 'lada'));
    }
    if (hand && kvar.length) {
      const kortyta = (s: Bordssak): Card => ({c:s.c, l:[Math.sin(s.yaw ?? 0),0,Math.cos(s.yaw ?? 0)], n:[0,1,0]});
      const botten = kortyta(hand);
      const dy = kvar.reduce((h,s) => kortOverlappar(botten,kortyta(s)) ? Math.max(h,s.c[1]+CARD.thickness-hand.c[1]) : h, 0);
      if (dy > 1e-8) {
        bord = bord.map(s => s === hand ? {...s,c:add(s.c,[0,dy,0])} : s);
        const led = b.filmgrepp === 'R' ? R : L;
        const ben = {upperArm:dist(led.s,led.e), forearm:dist(led.e,led.w)};
        led.w = add(led.w,[0,dy,0]); led.p = led.p.map(p => add(p,[0,dy,0]));
        led.e = arm(led.s as V3,led.w as V3,sub(led.e,led.s),ben).elbow;
      }
    }
  }
  return {frame: {card, ...(bord ? {bord} : {}), R, L, h: mix(a.h, b.h, k), g: mix(a.g, b.g, k), ...huvud, ...tipp, ...(ansikte ? {a: ansikte} : {})}, held,
    stilla: {R: si.R + (sj.R - si.R) * k, L: si.L + (sj.L - si.L) * k}};
}

/**
 * Ändringarna lagda på en ruta vid tiden t. Rutan ändras på plats och lämnas tillbaka. `grepp`: hur mycket kortet följer
 * var hand (greppVid). Ordningen spelar ingen roll: en hands ändringar läggs ihop, flyttarna (gånger sin vikt) och
 * vridningarna (som vektorer, gånger sin vikt), och handen flyttas och vrids en gång kring handleden i grundrörelsen. Det
 * han ser, det som mäts och det som spelas in blir då samma rörelse, hur listan än ligger.
 */
export function medAndringar(frame: Frame, grepp: {R: number; L: number}, t: number, andringar: readonly Andring[], ut: Ut = RAK): Frame {
  const hand = {R: {d: [0, 0, 0] as V3, v: [0, 0, 0] as V3, n: 0}, L: {d: [0, 0, 0] as V3, v: [0, 0, 0] as V3, n: 0}};
  for (const a of [...andringar].sort(iOrdning)) {
    const w = vikt(a, t, ut); if (w <= 0) continue;
    if (a.led === 'blick') { frame.g = add(frame.g, mul(a.flytt, w)); continue; }
    const s = a.led === 'hogerHand' || a.led === 'hogerArmbage' ? 'R' : 'L';
    if (a.led === 'hogerArmbage' || a.led === 'vansterArmbage') { frame[s].e = add(frame[s].e, mul(a.flytt, w)); continue; }
    const h = hand[s]; h.d = add(h.d, mul(a.flytt, w)); if (a.vrid) h.v = add(h.v, mul(qlog(a.vrid), w)); h.n++;
  }
  // En hand: handleden flyttas, handens punkter följer den och vrids kring den; armbågen går halva vägen med, så att
  // armen böjs åt samma håll som förut. Kortet följer handen så mycket som den håller det.
  for (const s of ['R', 'L'] as const) {
    const h = hand[s]; if (!h.n) continue;
    const limb = frame[s], pivot = [...limb.w], flytta = (k: number) => { const q = qexp(mul(h.v, k)), d = mul(h.d, k); return (p: number[]) => add(add(pivot, d), qrot(q, sub(p, pivot))); };
    limb.p = limb.p.map(flytta(1)); limb.w = add(pivot, h.d); limb.e = add(limb.e, mul(h.d, 0.5));
    const g = grepp[s]; if (g > 0) { const q = qexp(mul(h.v, g)); frame.card.c = flytta(g)(frame.card.c); frame.card.l = qrot(q, frame.card.l); frame.card.n = qrot(q, frame.card.n); }
  }
  return frame;
}
/**
 * Hur mycket kortet följer var hand när en ändring flyttar den: lika mycket som handen håller kortet (Foljd.held), men
 * inte alls medan kortet står i skon och inte alls när det har lagts, och däremellan tonat in efter skon och ut före
 * landningen, GREPP sekunder åt var sitt håll. Kortet har ingen egen fysik; så lämnar det skon där det står och landar
 * på sin plats på filten, och hoppar inte på en ruta när handen släpper det. Tiderna är de för rörelsen som spelas vid t
 * (Foljd.kort): i en sekvens den del tiden står i, och i rutan där två delar möts den som slutar där. Ett kort som redan
 * är i handen när rörelsen börjar, eller är kvar i handen när den slutar, tonas inte där: det följer handen fullt.
 */
export const GREPP = 0.25;
export function greppVid(f: Foljd, t: number, held: {R: number; L: number}): {R: number; L: number} {
  const at = t * f.fps; let d = f.kort[0]; for (const x of f.kort) if (at > x.fran + 1e-9) d = x;
  const k = (d.lamnar === -Infinity ? 1 : smooth((t - d.lamnar / f.fps) / GREPP)) * (d.ligger === Infinity ? 1 : smooth((d.ligger / f.fps - t) / GREPP));
  return {R: held.R * k, L: held.L * k};
}
/**
 * Ställningen vid tiden t: grundrörelsen, med sin egen blick, och ändringarna ovanpå. Med `granser` (kroppens mått och
 * bordet) hålls det ändringarna gör inom kroppen, bordet och lederna (kroppens-granser.ts); grundrörelsen själv rörs aldrig.
 * `tider` är takten som spelas (en Takt): en ändrings toning räknas i den.
 */
export function stallning(f: Foljd, t: number, andringar: readonly Andring[], liv?: Liv, granser?: Granser, tider: Tider = RAKA): Frame {
  return stallningOchStopp(f, t, andringar, liv, granser, tider).frame;
}
/** Vilken arm en led hör till. */
const ARM: Record<Led, 'R' | 'L' | null> = {hogerHand: 'R', hogerArmbage: 'R', vansterHand: 'L', vansterArmbage: 'L', blick: null};
/**
 * Som `stallning`, och vad spärren höll emot. Den verkar bara på en arm som en ändring rör vid tiden t, och jämför med
 * samma ställning utan ändringar: där ingen ändring verkar på en arm är rutan exakt som utan spärren. Armarna prövas i
 * samma ordning (höger, sedan vänster) vilken ordning ändringarna än har.
 */
export function stallningOchStopp(f: Foljd, t: number, andringar: readonly Andring[], liv?: Liv, granser?: Granser, tider: Tider = RAKA): {frame: Frame; stopp: Stopp[]} {
  const {frame, held, stilla} = rutaVid(f, t), grepp = greppVid(f, t, held);
  const sidor = granser ? (['R', 'L'] as const).filter(s => andringar.some(a => ARM[a.led] === s && vikt(a, t, tider.ut) > 0)) : [];
  const utan = sidor.length ? medLiv(kopia(frame), t, f, liv, held, stilla) : null, med = medLiv(medAndringar(frame, grepp, t, andringar, tider.ut), t, f, liv, held, stilla);
  return utan && granser ? hallInom(utan, med, grepp, f.hip, granser, sidor) : {frame: med, stopp: []};
}
/**
 * Det scenen visar vid tiden t (grundrörelsens tid), som editorn ritar det (editor.ts stall): dockans ställning och vad
 * spärren höll emot (stallningOchStopp), nästa kort i skons mynning (nastaKortet: där standarden har kortet i skon, och
 * bara när rörelsens eget kort inte står där) och korten som har lagts och ligger kvar: i en sekvens, och i en svans direkt
 * till nästa kort som spelas ensam (det givna kortet, Foljd.lagt).
 *
 * KORTEN SOM ETT LAGER (`kortlager`, editor.ts ?kortlager=1; Jakob 2026-12-02: "Vi ska ju sedan lägga på som ett lager av
 * kort ändå", och samma kväll: "låta kortet ligga så pass länge att skugga från arm och överlappande händer etc lyckas
 * försvinna ... lika gärna försvinna när t.ex. P3C2 -> 'nästa ankare'"): ett kort hör till filmen från att det delas ut
 * till och med rutan där handen har nått nästa ankare, och ritas inte därefter. Rörelsens eget kort ritas alltså som
 * förut (given med sitt kort, svansen som bär det givna kortet på dess plats, rättningen och vändningen med kortet de
 * håller), och av de lagda korten bara det som ligger i ankaret rörelsen började i (svansen direkt till nästa kort), till
 * och med dess sista ruta. En giv, en väg och en väntan börjar då på tom filt, i vilken runda de än sätts in, och ett
 * klipp som börjar i ett kortankare har just det kortet; vändningen och insamlingen har korten de tar i. Kortet i skon
 * ritas som förut. Dockan rör sig likadant: bara vilka lagda kort som ritas skiljer.
 */
export function bilden(f: Foljd, t: number, andringar: readonly Andring[] = [], liv?: Liv, granser?: Granser, tider: Tider = RAKA, kortlager = false): {frame: Frame; stopp: Stopp[]; nasta: Card | null; lagda: Card[]} {
  const {frame, stopp} = stallningOchStopp(f, t, andringar, liv, granser, tider);
  return {frame, stopp, nasta: f.kallsegment ? null : nastaKortet(frame.card), lagda: lagdaVid(f, t * f.fps, kortlager)};
}
/** Vridningen som för en hand (21 punkter) till en annan, kring handleden: ur handens egna axlar (mot långfingrets knoge och tvärs knogarna) i båda. */
function handvridning(fran: number[][], till: number[][]): Q {
  const axlar = (p: number[][]) => { const f = norm(sub(p[9], p[0])), t = sub(p[5], p[17]), s = norm(sub(t, mul(f, dot(t, f)))); return [f, s, cross(f, s)]; };
  const A = axlar(fran), B = axlar(till), R = [0, 1, 2].map(i => [0, 1, 2].map(j => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j]));
  const sp = R[0][0] + R[1][1] + R[2][2];
  if (sp > 0) { const S = Math.sqrt(sp + 1) * 2; return [(R[2][1] - R[1][2]) / S, (R[0][2] - R[2][0]) / S, (R[1][0] - R[0][1]) / S, S / 4]; }
  if (R[0][0] > R[1][1] && R[0][0] > R[2][2]) { const S = Math.sqrt(1 + R[0][0] - R[1][1] - R[2][2]) * 2; return [S / 4, (R[0][1] + R[1][0]) / S, (R[0][2] + R[2][0]) / S, (R[2][1] - R[1][2]) / S]; }
  if (R[1][1] > R[2][2]) { const S = Math.sqrt(1 + R[1][1] - R[0][0] - R[2][2]) * 2; return [(R[0][1] + R[1][0]) / S, S / 4, (R[1][2] + R[2][1]) / S, (R[0][2] - R[2][0]) / S]; }
  const S = Math.sqrt(1 + R[2][2] - R[0][0] - R[1][1]) * 2; return [(R[0][2] + R[2][0]) / S, (R[1][2] + R[2][1]) / S, S / 4, (R[1][0] - R[0][1]) / S];
}
/**
 * Det en ändring faktiskt gjorde där spärren höll emot vid dess tid: läget med den (spärrat) minus läget utan den, och
 * för en hand som spärren vred tillbaka också vridningen. Skrivs in i ändringen när han släpper, så att nästa drag börjar
 * där armen står. null när inget hölls emot på den armen; då står ändringen som den är. En armbåge skrivs alltid om:
 * kroppen läser bara åt vilket håll kring linjen axel–handled den står (figure-model.ts), så den läggs på sin cirkel,
 * lika långt längs och ut från linjen som utan ändringen, åt det håll den står. Det av draget som inte syns (in mot linjen
 * eller längs den) ligger då inte kvar i ändringen, och nästa drag börjar där armbågen står.
 */
export function somDenBlev(f: Foljd, a: Andring, andringar: readonly Andring[], liv: Liv | undefined, granser: Granser, tider: Tider = RAKA): {flytt: V3; vrid: Q | null} | null {
  const s = ARM[a.led]; if (!s) return null;
  const armbage = a.led === 'hogerArmbage' || a.led === 'vansterArmbage';
  const med = stallningOchStopp(f, a.tid, andringar, liv, granser, tider), egna = med.stopp.filter(x => ARM[x.led] === s); if (!egna.length && !armbage) return null;
  const utan = stallning(f, a.tid, andringar.filter(x => x !== a), liv, granser, tider)[s], ny = med.frame[s], w = vikt(a, a.tid, tider.ut) || 1;
  if (armbage) {
    const linje = norm(sub(ny.w, ny.s)), r = sub(ny.e, ny.s), ut = sub(r, mul(linje, dot(r, linje)));
    const linje0 = norm(sub(utan.w, utan.s)), r0 = sub(utan.e, utan.s), langs = dot(r0, linje0), radie = Math.hypot(...sub(r0, mul(linje0, langs)));
    const e = Math.hypot(...ut) > 1e-4 ? add(add(ny.s, mul(linje, langs)), mul(norm(ut), radie > 0.01 ? radie : Math.hypot(...ut))) : ny.e;
    return {flytt: mul(sub(e, utan.e), 1 / w), vrid: a.vrid};
  }
  return {flytt: mul(sub(ny.w, utan.w), 1 / w), vrid: egna.some(x => x.orsak === 'handleden') ? handvridning(utan.p, ny.p) : a.vrid};
}
/**
 * Var grundrörelsen själv (utan ändringar) går utanför gränserna, per arm och slag (kroppens-granser.ts brott: millimeter eller
 * grader): i hur många rutor, värst hur mycket och i vilken ruta, och första och sista rutan. `tid` räknar en ruta om
 * till filmens tid. Rättar ingenting; till för den som ritar om grundrörelserna.
 */
export function grundensBrott(f: Foljd, granser: Granser, tid: (grundtid: number) => number = t => t) {
  type Fynd = {rutor: number; varst: number; ruta: number; tid: number; fran: number; till: number};
  const ut: Record<'R' | 'L', Partial<Record<Slag, Fynd>>> = {R: {}, L: {}}, sek = (i: number) => Math.round(tid(i / f.fps) * 100) / 100;
  f.frames.forEach((frame, i) => { const b = brott(frame, f.hip, granser); for (const s of ['R', 'L'] as const) for (const [slag, v] of Object.entries(b[s]) as [Slag, number][]) { if (!(v > 0)) continue;
    const x = ut[s][slag] ??= {rutor: 0, varst: 0, ruta: i, tid: 0, fran: i, till: i}; x.rutor++; x.till = i; if (v > x.varst) { x.varst = v; x.ruta = i; } } });
  for (const s of ['R', 'L'] as const) for (const x of Object.values(ut[s])) { x.tid = sek(x.ruta); x.fran = sek(x.fran); x.till = sek(x.till); }
  return {rutor: f.frames.length, enheter: 'millimeter, utom armbagen och handleden i grader; tid, fran och till i filmens sekunder', hoger: ut.R, vanster: ut.L};
}

// ---- de små egna rörelserna ------------------------------------------------------------------------------------
/** Slumptal ur ett frö, samma följd varje gång. */
export const slump =(fro: number) => { let a = (Math.round(fro) >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
/** En mjuk vandring kring noll: tre långsamma svängningar med frekvens (Hz) och fas ur fröet, tillsammans högst 1. */
type Vag = [styrka: number, hz: number, fas: number][];
const vag = (v: Vag, t: number) => v.reduce((s, [a, hz, fas]) => s + a * Math.sin(2 * Math.PI * hz * t + fas), 0);
type Livsplan = {fas: number; kroppX: Vag; kroppZ: Vag; huvudX: Vag; huvudY: Vag; blink: number[]; lyft: {t: number; finger: number}[]};
const planer = new WeakMap<Foljd, {fro: number; plan: Livsplan}>();
/** Vad fröet ger för den här följden: svängningarna och när ett finger lyfter. */
function livsplan(f: Foljd, fro: number): Livsplan {
  const finns = planer.get(f); if (finns?.fro === fro) return finns.plan;
  const r = slump(fro), T = langd(f), mellan = (a: number, b: number) => a + (b - a) * r();
  const ny = (lagst: number, hogst: number): Vag => [[0.55, mellan(lagst, hogst), mellan(0, 6.28)], [0.3, mellan(lagst, hogst) * 1.7, mellan(0, 6.28)], [0.15, mellan(lagst, hogst) * 2.9, mellan(0, 6.28)]];
  const plan: Livsplan = {fas: mellan(0, 6.28), kroppX: ny(0.12, 0.3), kroppZ: ny(0.1, 0.25), huvudX: ny(0.15, 0.4), huvudY: ny(0.15, 0.4),
    blink: [], lyft: Array.from({length: 2 + Math.round(r() * Math.max(1, T / 3))}, () => ({t: mellan(0.08, 0.92) * T, finger: Math.floor(r() * 2)}))};
  const mattaBlink = f.frames.flatMap((x, i) => Math.max(x.a?.eyeBlinkLeft ?? 0, x.a?.eyeBlinkRight ?? 0) > 0.3 ? [i / f.fps] : []);
  for (let t = mellan(0.35, Math.min(1.4, Math.max(0.35, T * 0.66))); t + 0.15 < T; t += mellan(2.4, 5.2)) {
    if (!mattaBlink.some(m => Math.abs(m - t) < 0.35)) plan.blink.push(t);
  }
  planer.set(f, {fro, plan}); return plan;
}
/** Fingrar som vilar mot kortet, marker eller kortbuntar ska ligga kvar mot föremålet. */
function handensFrihet(x: Frame, sida: 'L' | 'R', stycke: Livstycke | undefined, held: number) {
  if (stycke?.verksam === sida || held >= 0.04) return 0;
  const p = x[sida].p, c = x.card, ax = kryss(c.n, c.l);
  let luft = Infinity;
  for (const j of p) {
    const d = sub(j, c.c);
    luft = Math.min(luft, Math.hypot(Math.max(0, Math.abs(dot(d,c.n)) - 0.022),
      Math.max(0, Math.abs(dot(d,c.l)) - CARD.height/2 - 0.015), Math.max(0, Math.abs(dot(d,ax)) - CARD.width/2 - 0.015)));
  }
  for (const b of x.bord ?? []) {
    const radie = b.slag === 'marker' ? 0.038 : Math.hypot(CARD.width, CARD.height)/2 + 0.015;
    const topp = b.c[1] + b.antal * (b.slag === 'marker' ? 0.003 : CARD.thickness);
    const yaw = b.yaw ?? 0, cos = Math.cos(yaw), sin = Math.sin(yaw);
    for (const punkt of b.kortlagen?.length ? b.kortlagen : [{x: 0, z: 0}]) {
      const x = b.c[0] + punkt.x*cos + punkt.z*sin, z = b.c[2] - punkt.x*sin + punkt.z*cos;
      for (const j of p) luft = Math.min(luft, Math.hypot(Math.max(0, Math.hypot(j[0]-x,j[2]-z) - radie),
        Math.max(0, j[1] - topp - 0.028, b.c[1]-j[1]-0.016)));
    }
  }
  return smooth(luft/0.015) * (1-smooth(held/0.04));
}

/** Diskreta förflyttningar kring grundrörelsens hand, huvud och axel. När handen håller något bevaras hela armen. */
export function medLiv(frame: Frame, t: number, f: Foljd, liv: Liv | undefined, held: {R: number; L: number}, stilla: {R: number; L: number}): Frame {
  if (!liv?.delar.length) return frame;
  const del = f.delar.find(x => t <= x.till) ?? f.delar[f.delar.length - 1];
  const stycke = f.livstycken?.find(x => t <= x.till);
  const franAnkare = Math.min(t - del.fran, del.till - t, ...(stycke?.ankare ?? []).map(a => Math.abs(t-a)));
  if (franAnkare < 1e-8) return frame;
  const ton = smooth(franAnkare / 0.22), p = livsplan(f, liv.fro), har = (x: Livsdel) => liv.delar.includes(x);
  const andetag = har('andning') ? 0.0022 * Math.sin(2 * Math.PI * 0.25 * t + p.fas) * ton : 0;
  const bal: V3 = har('kropp') ? [0.0028 * vag(p.kroppX, t) * ton, andetag, 0.002 * vag(p.kroppZ,t) * ton] : [0, andetag, 0];
  const livHand = har('hand');
  for (const sida of ['R', 'L'] as const) {
    if (!livHand && !bal.some(v => v !== 0)) continue;
    const fri = handensFrihet(frame, sida, stycke, held[sida]);
    if (!fri) continue;
    const h = frame[sida], lyft = livHand ? fri * stilla[sida] * ton * (0.0012 + 0.0009*vag(p.huvudY, t)) : 0;
    const w = add(h.w, [0, lyft, 0]), axel = add(h.s, mul(bal, fri));
    if (lyft || bal.some(v => v !== 0)) {
      const ben = arm(axel, w, sub(h.e, h.s), {upperArm: dist(h.s,h.e), forearm: dist(h.e,h.w)});
      if (ben.reached) {
        h.s = axel; h.e = ben.elbow; h.w = w;
        if (lyft) h.p = h.p.map(j => add(j, [0, lyft, 0]));
      }
    }
    if (livHand && stilla[sida]) for (const l of p.lyft) {
      const vinkel = 0.045 * smooth(1 - Math.abs(t-l.t)/0.28) * ton * fri * stilla[sida];
      if (!vinkel) continue;
      const led = l.finger ? 9 : 5, pivot = h.p[led], ax = norm(kryss(sub(h.p[led+3],pivot), [0,1,0]));
      if (!ax.some(v => v !== 0)) continue;
      for (let j = led+1; j <= led+3; j++) h.p[j] = add(pivot, turned(sub(h.p[j],pivot), ax, vinkel));
    }
  }
  if (bal.some(v => v !== 0)) {
    frame.h = add(frame.h,bal); frame.g = add(frame.g,bal); if (frame.hv) frame.hv = add(frame.hv,bal);
  }
  if (har('huvud')) {
    const yaw = 0.026 * vag(p.huvudX,t) * ton, pitch = 0.016 * vag(p.huvudY,t) * ton;
    const vrid = (punkt: number[]) => add(frame.h, turned(turned(sub(punkt,frame.h), [0,1,0], yaw), [1,0,0], pitch));
    frame.g = vrid(frame.g); if (frame.hv) frame.hv = vrid(frame.hv);
  }
  if (har('blinkning')) {
    const start = p.blink.find(b => b <= t && t <= b + BLINK.stang + BLINK.stangd + BLINK.oppna);
    if (start !== undefined) {
      const tid = t-start, styrka = ton * Math.min(smooth(tid / BLINK.stang), smooth((BLINK.stang+BLINK.stangd+BLINK.oppna-tid)/BLINK.oppna));
      if (styrka > 0) {
        const a = frame.a ??= {};
        for (const sida of ['Left','Right']) {
          const key = 'eyeBlink'+sida;
          a[key] = Math.max(a[key] ?? 0, styrka);
        }
      }
    }
  }
  return frame;
}

// ---- uttrycken i ansiktet ----------------------------------------------------------------------------------------
/**
 * En blinkning: ögat stängs på 0,05 s, är stängt 0,02 s och öppnas på 0,08 s, 0,15 s i allt (en människas tar 0,1–0,2 s
 * och öppnas långsammare än den stängs).
 */
export const BLINK = {stang: 0.05, stangd: 0.02, oppna: 0.08};
/** Mjukt från 0 till 1 utan fart och utan fartändring i ändarna, så att det som tonas varken börjar eller slutar med ett ryck. */
const mjuk = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * k * (10 - 15 * k + 6 * k * k); };
/**
 * Namngivna uttryck i ansiktet (Jakob 2026-11-27, om de små egna rörelserna: "huvudrörelser är inte samma sak som
 * ansiktsrörelser såsom att 'rynka pannan' eller liknande"). Vart och ett är en blandning av dockans ansiktsformer
 * (ARKIT_KARTA i dockan/bygge/bygg_docka.py), varje forms vikt som mest. Ett uttryck ändrar bara ansiktet (rutans `a`),
 * aldrig huvudet, blicken, kroppen, händerna eller kortet, så det läggs ovanpå vilken rörelse som helst (medUttryck) och
 * rörelsens punkter är desamma med och utan. `text` är namnet han ser, och `tider` (sekunder) ett uttrycks egna tider
 * in, kvar och ut där de förvalda inte passar: blinkningen tar en blinknings (BLINK). Modellen saknar kinder som lyfts
 * (cheekSquint) och läppar som sluts, rullas och formar ljud (mouthClose, mouthRoll*, mouthShrug*): leendet lyfter
 * ögonens nederkant med eyeSquint i stället för kinderna, och talet är en öppen mun, inga ljud.
 */
export type Uttrycksnamn = 'neutral' | 'svagt-leende' | 'leende' | 'rynkad-panna' | 'lyfta-bryn' | 'forvanad' | 'skeptisk' | 'bekymrad' | 'koncentrerad' | 'blinkning' | 'tal';
export type Uttrycket = {text: string; former: Ansikte; tider?: {in: number; kvar: number; ut: number}};
/** Samma vikt på formens vänstra och högra halva (dockans egna sidor, som ARKit räknar dem). */
const bada = (form: string, vikt: number): Ansikte => ({[`${form}Left`]: vikt, [`${form}Right`]: vikt});
export const UTTRYCK: Record<Uttrycksnamn, Uttrycket> = {
  'neutral': {text: 'Neutral', former: {}},
  'svagt-leende': {text: 'Svagt leende', former: {...bada('mouthSmile', 0.55), ...bada('eyeSquint', 0.15), ...bada('mouthDimple', 0.1)}},
  'leende': {text: 'Leende', former: {...bada('mouthSmile', 0.9), ...bada('eyeSquint', 0.4), ...bada('mouthDimple', 0.2), ...bada('mouthUpperUp', 0.25), ...bada('mouthLowerDown', 0.12), jawOpen: 0.05}},
  'rynkad-panna': {text: 'Rynkad panna', former: {...bada('browDown', 0.9), ...bada('eyeSquint', 0.25), ...bada('noseSneer', 0.2), ...bada('mouthPress', 0.2)}},
  'lyfta-bryn': {text: 'Lyfta ögonbryn', former: {browInnerUp: 0.75, ...bada('browOuterUp', 0.75)}},
  'forvanad': {text: 'Förvånad', former: {browInnerUp: 0.9, ...bada('browOuterUp', 0.9), ...bada('eyeWide', 0.75), jawOpen: 0.32, mouthFunnel: 0.15}},
  'skeptisk': {text: 'Skeptisk (ett bryn upp)', former: {browOuterUpLeft: 1, browInnerUp: 0.1, browDownRight: 0.75, eyeSquintRight: 0.45, mouthSmileLeft: 0.3, mouthDimpleLeft: 0.2, mouthPressRight: 0.3}},
  'bekymrad': {text: 'Bekymrad', former: {browInnerUp: 1, ...bada('mouthFrown', 0.6), ...bada('mouthStretch', 0.3), ...bada('mouthPress', 0.15), ...bada('eyeWide', 0.1)}},
  'koncentrerad': {text: 'Koncentrerad', former: {...bada('eyeSquint', 0.5), ...bada('browDown', 0.45), ...bada('mouthPress', 0.55)}},
  'blinkning': {text: 'Blinkning', former: bada('eyeBlink', 1), tider: {in: BLINK.stang, kvar: BLINK.stangd, ut: BLINK.oppna}},
  'tal': {text: 'Munnen öppen som i tal', former: {jawOpen: 0.28, ...bada('mouthLowerDown', 0.3), ...bada('mouthUpperUp', 0.1)}},
};
export const UTTRYCKEN = Object.keys(UTTRYCK) as Uttrycksnamn[];
/** Så länge ett uttryck tonas in och ut som förval (sekunder), och står kvar med full styrka när inget slut är givet. */
export const UTTRYCKSTON = {in: 0.25, kvar: 0.6, ut: 0.35};
/**
 * Ett uttryck lagt i tiden (filmens sekunder): det tonas in från `fran` under `in` sekunder, står kvar med `styrka`
 * (0–1, gånger varje forms vikt) och tonas ut under `ut` sekunder, så att det är borta vid `till`.
 */
export type LagtUttryck = {namn: Uttrycksnamn; styrka: number; fran: number; till: number; in: number; ut: number};
/**
 * Lägger ett uttryck i tiden. Utan `till` står det kvar uttryckets egen tid (förval UTTRYCKSTON.kvar); är tiden kortare än
 * in och ut tillsammans krymps båda lika mycket, så att det ändå börjar och slutar mjukt. Med `fran` -Infinity och `till`
 * Infinity är det på hela tiden (editorns uttryck som hålls).
 */
export function lagUttryck(namn: Uttrycksnamn, styrka = 1, fran = 0, till?: number, tider: {in?: number; ut?: number} = {}): LagtUttryck {
  const u = UTTRYCK[namn]; if (!u) throw Error(`Inget uttryck heter ${namn}. De som finns: ${UTTRYCKEN.join(', ')}.`);
  if (!Number.isFinite(styrka) || !(fran < Infinity) || (till !== undefined && !(till > fran))) throw Error('Ett uttryck tar en styrka 0–1 och en tid där det börjar före den där det är borta.');
  const inn = Math.max(0, tider.in ?? u.tider?.in ?? UTTRYCKSTON.in), ut = Math.max(0, tider.ut ?? u.tider?.ut ?? UTTRYCKSTON.ut), slut = till ?? fran + inn + (u.tider?.kvar ?? UTTRYCKSTON.kvar) + ut;
  const k = Math.min(1, (slut - fran) / Math.max(1e-6, inn + ut));
  return {namn, styrka: Math.max(0, Math.min(1, styrka)), fran, till: slut, in: inn * k, ut: ut * k};
}
/** Hur mycket av ett lagt uttryck som är på vid tiden t, 0 till dess styrka: mjukt in och ut, utan fart i ändarna. */
export const uttrycketsVikt = (u: LagtUttryck, t: number) => t <= u.fran || t >= u.till ? 0 : Math.min(u.in > 0 ? mjuk((t - u.fran) / u.in) : 1, u.ut > 0 ? mjuk((u.till - t) / u.ut) : 1) * u.styrka;
/** Det uttryck som ligger vid tiden t (det senast lagda av dem som har börjat och inte är borta), eller null. */
export const uttryckVid = (lagda: readonly LagtUttryck[], t: number) => [...lagda].reverse().find(u => t > u.fran && t < u.till) ?? null;
/**
 * Uttrycken lagda på en ruta vid tiden t: en ny ruta med nytt ansikte, allt annat är rörelsens eget. Varje forms vikt
 * summeras över uttrycken som är på (två som tonas i varandra), högst 1. Där rutan redan har en form (dealerns egen min
 * ur filmen) gäller den större vikten, och en blinkning stänger ögat också i ett uttryck med vidöppna ögon.
 */
export function medUttryck(frame: Frame, lagda: readonly LagtUttryck[], t: number): Frame {
  const a: Ansikte = {...frame.a}, summa: Ansikte = {}; let nagot = false;
  for (const u of lagda) { const w = uttrycketsVikt(u, t); if (w <= 0) continue; for (const [namn, mest] of Object.entries(UTTRYCK[u.namn].former)) summa[namn] = Math.min(1, (summa[namn] ?? 0) + mest * w); }
  for (const [namn, v] of Object.entries(summa)) { if (v > (a[namn] ?? 0)) { a[namn] = v; nagot = true; } }
  if (!nagot) return frame;
  for (const sida of ['Left', 'Right']) { const blink = a[`eyeBlink${sida}`] ?? 0; if (blink > 0 && a[`eyeWide${sida}`]) a[`eyeWide${sida}`] *= 1 - blink; }
  return {...frame, a};
}
/**
 * Uttrycken ett i taget från tiden `fran`, `per` sekunder vart (förval 1,5 s): tonat in och ut med de förvalda tiderna,
 * blinkningen två gånger i sin tid. `skyltar` är uttryckens namn med deras tider, för en film med namnet i bild.
 */
export function uttrycksserie(namn: readonly Uttrycksnamn[] = UTTRYCKEN, fran = 0, per = 1.5) {
  const lagda: LagtUttryck[] = [], skyltar: {fran: number; till: number; text: string}[] = [];
  namn.forEach((n, i) => { const a = fran + i * per, b = a + per; skyltar.push({fran: a, till: b, text: UTTRYCK[n].text});
    if (n === 'blinkning') for (const s of [0.3, 0.9]) lagda.push(lagUttryck(n, 1, a + s * per / 1.5));
    else if (n !== 'neutral') lagda.push(lagUttryck(n, 1, a + 0.05, b - 0.05)); });
  return {lagda, skyltar, langd: namn.length * per};
}
