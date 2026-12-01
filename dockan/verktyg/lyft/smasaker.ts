// En del av dockan/verktyg/lyft-till-docka.ts, som säger överst vad verktyget gör och vilka delar som bor var: typerna (en
// ruta, ett lyft, en hand), repots mappar (DATA, LYFT), och småsakerna alla delar räknar med: vektorer och vinklar,
// huvudets vinklar och blick, handens och kortets punkter, och de tal en giv tar sin tid efter (KONTAKT, KROPP_HEM).
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, LIVE_CAMERA} from '../../../standarden/table-live.ts';
import {turned} from '../../kropp/body.ts';
import {placed, type Axes} from '../../kropp/hand-pose.ts';
import {BALL} from '../../kropp/lyft.ts';

export const CASINO = fileURLToPath(new URL('../../../', import.meta.url)); // repots rot, hittad från verktygets egen plats
export const DATA = path.join(CASINO, 'dockan/rorelser'), LYFT = path.join(CASINO, 'live-bj/data/lyft');

// ---- typerna --------------------------------------------------------------------------------------------------------
export type Kort = {c: Vec3; l: Vec3; n: Vec3};
export type Hand = {a: Axes; w: Vec3; S: Vec3[]};
export type Limb = {s: Vec3; e: Vec3; w: Vec3; k: number; p: Vec3[]};
/** En ruta: card.b (om den finns) är kortets böjning, pilhöjden i meter tvärs kortet (böjt kring långsidan) och längs det, mitten ut åt framsidan positivt; ett kort utan b är plant. g är blickpunkten (ögonen), hv (om den finns) punkten huvudet vänds mot, ht (om den finns) huvudets tippning i grader (toppen mot dockans egen höger positiv): då bär ögonen blicken och huvudet rör sig som dealerns. */
export type Frame = {card: Kort & {id: number; b?: [number, number]; tumfas?: number}; R: Limb; L: Limb; h: Vec3; g: Vec3; hv?: Vec3; ht?: number; a: Record<string, number>};
export type LyftLimb = {s: Vec3; e: Vec3; w: Vec3; p: Vec3[] | null};
export type LyftRuta = {t: number; blick?: string; R: LyftLimb; L: LyftLimb; h: Vec3 | null; g: Vec3 | null; hv?: Vec3 | null; huvud?: Vec3 | null; ansikte?: Vec3 | null; a: Record<string, number> | null; card?: {c: Vec3 | null; l: Vec3 | null; n: Vec3 | null; seen: boolean} | null};
/** En av de riktiga dealrarna i filmen, källorna, vid namn (LIVE.dealer.styles): danilo eller frasse. Ett lyft heter efter honom (live-bj/data/lyft/<källa>-…). */
export type Kallnamn = keyof typeof LIVE.dealer.styles;
export type Lyft = {dealer: Kallnamn; to?: string; kind?: string; left_at?: string; right_at?: string; film_seconds: number[]; fps: number; frameCount: number; leavesShoe?: number; rests?: number; hands?: string; frames: LyftRuta[]};
export type Stil = {face: {shapes: Record<string, {verdict: string; usual: number}>}; speed: Record<string, {top_m_s?: {best?: {median: number}}}>};
export type Sida = 'R' | 'L';
/** Vad en hand gör i en ruta, i rörelsens made.hand: v vilan (ankaret), b en brygga mellan ankaret och lyftet, l lyftet, k lyftet med en kontakträttning. */
export type Kalla = 'v' | 'b' | 'l' | 'k' | 'a';
export type Fas = {fran: number; till: number; vad: string; kalla: 'ankaret' | 'brygga' | 'lyftet'};

// ---- småsaker -------------------------------------------------------------------------------------------------------
export const FPS = 30, UP: Vec3 = [0, 1, 0], HK = CARD.height, WK = CARD.width, T = CARD.thickness;
/** Det största en kontakt får flytta en hand från lyftet (meter): behövs mer är det ett fynd om lyftet eller bordet. */
export const KONTAKT = 0.02;
/** Hur många rutor kroppen tar på sig att resa sig från skon till vilan, sedan händerna är hemma (domaren: minst en halv sekund; dealerns huvud är 6–7 cm lägre medan han ger). */
export const KROPP_HEM = 24;
/** Hur många rutor kroppen minst tar på sig att resa sig ur givens lutning till ankaret vid skon, sedan högern har lämnat kortet. */
export const KROPP_GIV = 24;
export const SIDOR: [Sida, number][] = [['R', 1], ['L', -1]];
export const r4 = (v: Vec3): Vec3 => v.map(x => Math.round(x * 10000) / 10000) as Vec3;
export const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, mul(sub(b, a), t));
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const rad = (d: number) => d * Math.PI / 180, grad = (r: number) => r * 180 / Math.PI;
/**
 * Huvudets vinklar som dealerns i lyftet (live-bj/verktyg/lyft.py huvud): nick (ned positivt), vridning (mot dealerns egen
 * vänster positivt) och tippning (toppen mot hans egen höger positivt), i grader från vilan där han ser in i kameran.
 * huvudMot ger punkten huvudet i h vänds mot med de vinklarna, räknad som lyft.py räknar dealerns: från hållet mot
 * livebordets kamera, på kamerans avstånd (så att vinklarna noll är kameran själv, som i vilan).
 */
export const KAMERA: Vec3 = [0, LIVE_CAMERA.height, 0];
export const huvudMot = (h: Vec3, v: Vec3): Vec3 => { const c = sub(KAMERA, h), a = Math.atan2(c[0], c[2]) + rad(v[1]), low = Math.atan2(-c[1], Math.hypot(c[0], c[2])) + rad(v[0]);
  return add(h, mul([Math.sin(a) * Math.cos(low), -Math.sin(low), Math.cos(a) * Math.cos(low)], length(c))); };
/** En ton 0–1 med jämn fart i mitten (en fjärdedel upp i fart, en fjärdedel ned): högsta farten är 4/3 av medelfarten. */
export const jamnTon = (u: number) => { const x = clamp01(u), a = 0.25, v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) ** 2 / (2 * a) : v * (a / 2 + x - a); };
export const r1 = (x: number) => Math.round(x * 10) / 10;
/** En riktnings höjd (upp positivt) och sida (mot bildens höger, dealerns vänster, positivt) i grader, och riktningen ur dem. */
const hojdSida = (d: Vec3): [number, number] => { const u = unit(d); return [grad(Math.asin(clamp(u[1], -1, 1))), grad(Math.atan2(u[0], u[2]))]; };
const ritningAv = (hojd: number, sida: number): Vec3 => [Math.cos(rad(hojd)) * Math.sin(rad(sida)), Math.sin(rad(hojd)), Math.cos(rad(hojd)) * Math.cos(rad(sida))];
/** Hur riktningen a ligger mot riktningen b: höjd och sida i grader (sidan inom ±180), som en Vec3 med noll sist. */
export const vinkelSkillnad = (a: Vec3, b: Vec3): Vec3 => { const x = hojdSida(a), y = hojdSida(b); let s = x[1] - y[1]; while (s > 180) s -= 360; while (s < -180) s += 360; return [x[0] - y[0], s, 0]; };
/** Blickpunkten för ett huvud i h som vetter mot hv, med ögonen vridna `ogon` (höjd, sida i grader) i huvudet: en meter ut. */
export const blickAv = (h: Vec3, hv: Vec3, ogon: Vec3): Vec3 => { const [p, s] = hojdSida(sub(hv, h)); return add(h, ritningAv(p + ogon[0], s + ogon[1])); };
/**
 * Dockans nick mot kameran (huvudMot, grader) och vad ansiktsnätet läser på hennes film genom livebordets kamera
 * (live-bj/verktyg/lyft.py dockhuvud; mätt 2026-11-27 med huvudet låst i Danilos ankare vid skon). Dealerns nick läses av
 * samma nät (lyftets ansikte), så dockans nick är den som ger samma tal: domaren ser med nätet och ögat, inte med lyftets
 * vila. Över 40° tar halsen inte mer (figure-model.ts HEAD.most).
 */
const NICK_NAT: [number, number][] = [[0, 11.0], [10, 18.9], [20, 27.2], [30, 33.5], [40, 41.4]];
export const nickFranNat = (m: number) => { const k = NICK_NAT, i = m <= k[1][1] ? 0 : m >= k[k.length - 2][1] ? k.length - 2 : k.findIndex((p, j) => j < k.length - 1 && m >= p[1] && m <= k[j + 1][1]);
  const [a, b] = [k[i], k[i + 1]]; return a[0] + (m - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); };
/** Huvudets ton till och från ankaret: högst så många grader per ruta vrider tonen själv huvudet, tillbaka till ankaret i slutet och (ovanpå dealerns egen rörelse) från det i början. */
export const HUVUD_UT = 1.0, HUVUD_IN = 0.45;
export const huvudTonLangd = (grader: number, fart: number) => Math.max(16, Math.ceil(4 / 3 * grader / fart));
/**
 * Var huvudet i slutet börjar gå från dealerns till ankarets (e0: inte före rutan fran, inte efter lyftets sista) och hur
 * lång rörelsen då blir (N, minst N0): så sent som möjligt utan att rörelsen blir längre än den måste, och tonen vrider
 * huvudet högst HUVUD_UT grader per ruta eller dealerns egen högsta fart i lyftet om den är större. Får rörelsen inte bli
 * längre (en väntan) är det rutan som behöver minst, och tonen får gå fortare.
 */
export function huvudetsSlut(HV: Vec3[], A: Vec3, fran: number, N0: number, forlang: boolean) {
  const fart = Math.max(HUVUD_UT, ...HV.slice(1).map((x, i) => length(sub(x, HV[i])))), sist = Math.min(HV.length - 1, forlang ? HV.length - 1 : N0 - 2);
  let bast = {e0: Math.min(fran, sist), N: Infinity};
  for (let e = Math.min(fran, sist); e <= sist; e++) { const N = Math.max(N0, e + huvudTonLangd(length(sub(HV[e], A)), fart) + 1); if (N <= bast.N) bast = {e0: e, N}; }
  return forlang ? bast : {e0: bast.e0, N: N0};
}
export const flat = (v: Vec3): Vec3 => unit([v[0], 0, v[2]]);
export const mitt = (a: Vec3, b: Vec3): Vec3 => mul(add(a, b), 0.5);
export const vinkel = (a: Vec3, b: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b)))));
export const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const medianV = (v: Vec3[]): Vec3 => [0, 1, 2].map(k => median(v.map(p => p[k]))) as Vec3;
export const begrans = (v: Vec3, m: number): Vec3 => length(v) > m ? mul(unit(v), m) : v;
export const punkter = (h: Hand) => placed(h.S, h.a, h.w);
export const toppMitt = (h: Hand) => { const p = punkter(h); return mitt(p[8], p[12]); };
const kring = (v: Vec3, o: Vec3, ax: Vec3, x: number) => add(o, turned(sub(v, o), ax, x));
export const vridAxlar = (A: Axes, ax: Vec3, x: number): Axes => ({forward: turned(A.forward, ax, x), palm: turned(A.palm, ax, x), across: turned(A.across, ax, x)});
export const vridHand = (h: Hand, o: Vec3, ax: Vec3, x: number): Hand => ({a: vridAxlar(h.a, ax, x), w: kring(h.w, o, ax, x), S: h.S});
export const flyttHand = (h: Hand, d: Vec3): Hand => ({...h, w: add(h.w, d)});
export const flyttKort = (k: Kort, d: Vec3): Kort => ({...k, c: add(k.c, d)});
export const kortHorn = (k: Kort): Vec3[] => { const a = cross(k.n, k.l); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => add(add(k.c, mul(k.l, u * HK / 2)), mul(a, v * WK / 2))); };
export const kortLagst = (k: Kort) => Math.min(...kortHorn(k).map(p => p[1])) - T / 2;
export const sha = (fil: string) => createHash('sha256').update(readFileSync(fil)).digest('hex').slice(0, 12);
/** Handens lägsta fingertopp (pek-, lång- eller ringfingrets undersida), höjden över filten: den som ligger an när fingrarna vilar på något. */
export const lagstaTopp = (h: Hand) => { const p = punkter(h); return Math.min(...[8, 12, 16].map(k => p[k][1] - BALL(k))); };
/**
 * Var vänsterns fingertoppar (mitten mellan pek- och långfingrets toppar) är mot kortet `K` medan det reses i bytet (andelen
 * s: 0 plant med ryggen upp, 1 rest): på ryggen nära den övre kortsidan medan kortet ligger, runt kortsidan medan det reses,
 * och bakom kortet mot framsidans övre del när det står (spårningen: långfingret mot framsidan 24 mm över kortets mitt i
 * ruta 8336–8339). Så går fingrarna runt kortets kant och aldrig genom det. Ett kort som knappt reses (`rest` falskt,
 * Frasses) har fingrarna kvar på ryggen, nära den kortsida som är längst från högerns fingrar: den nedre (långsidan pekar
 * där åt högerns lillfinger, handstallningar.ts liggande).
 */
/** Hur långt från kortets kant och framsida vänsterns fingertoppar hålls medan kortet reses och står (meter): fingrarna är olika långa och krökta, så med topparnas mitt an mot ytan gick en av dem genom kortet (ruta 27–28 av given till plats 4). */
const FRI_VID_RESNINGEN = 0.012;
export const vanstersTopp = (K: Kort, s: number, rest: boolean): Vec3 => { const topp = add(K.c, mul(K.l, HK / 2)), r = BALL(8) + T / 2 + 0.0005, pa = add(sub(topp, mul(K.l, 0.012)), mul(K.n, -r)); if (!rest) return add(sub(K.c, mul(K.l, HK / 2 - 0.012)), mul(K.n, -r));
  const fri = r + FRI_VID_RESNINGEN, runt = add(topp, mul(K.l, fri)), bakom = add(sub(topp, mul(K.l, 0.022)), mul(K.n, fri)), u = clamp01(s); return add(add(mul(pa, (1 - u) * (1 - u)), mul(runt, 2 * u * (1 - u))), mul(bakom, u * u)); };
/** Fingertopparnas trampdynor: mitt emellan pek- och långfingrets toppar, en topps radie ut åt handflatans sida. */
export const dynor = (h: Hand) => add(toppMitt(h), mul(h.a.palm, BALL(8)));
