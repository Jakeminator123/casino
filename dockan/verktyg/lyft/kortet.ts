// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): kortet i skon, på
// kortplatsen och där den riktiga dealern lade det (kortetIFilmen), kortet i handen och fingrarnas stöd (stod, iKortet), och
// kortet på korten under det (kortetsHojd, kortOver).
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {add, cross, dot, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, liveCardOutline, liveOverlap, liveShoeCard} from '../../../standarden/table-live.ts';
import {turned} from '../../kropp/body.ts';
import {between, type Axes} from '../../kropp/hand-pose.ts';
import {handFaults} from '../../kropp/hand-rule.ts';
import {CASINO, HK, T, UP, WK, clamp, clamp01, flat, grad, kortHorn, kortLagst, lerp, median, punkter, rad, type Hand, type Kort, type Lyft} from './smasaker.ts';

// ---- kortet -----------------------------------------------------------------------------------------------------------
/** Kortet i skon: i skons front som liveShoeCard() har det, framsidan in mot skon (ryggen ut, där fingrarna tar det). */
export const kortISkon = (): Kort => { const s = liveShoeCard(); return {c: s.centre, l: unit(s.long), n: mul(unit(s.out), -1)}; };
/** Kortet på platsen `id` (LIVE.cards): plant på filten, framsidan upp, långsidan som platsen har den, pekande mot spelaren. */
export function kortPaPlats(id: string): Kort {
  const p = LIVE.cards[id], l: Vec3 = [Math.sin(rad(p.turn)), 0, Math.cos(rad(p.turn))];
  return {c: [p.at[0], T / 2, p.at[2]], l: l[2] >= 0 ? l : mul(l, -1), n: UP};
}
/**
 * KORTET DÄR DEN RIKTIGA DEALERN LADE DET (Jakob 2026-11-27: kortet "ska inte automatiskt läggas i rätt vinkel bara för det
 * inte kom exakt rätt"): lyftets kort när det först syns liggande på filten (live-bj/verktyg/kort.py, kortets hörn i
 * filmens bild lagda på filten), medianen av läget och långsidans vinkel över de åtta första rutorna, med långsidan som
 * kortPaPlats har den (mot spelaren); null om lyftet aldrig ser det ligga. Danilos giv till plats 4: 0,0114 / -1,0225
 * och 174,4°, 5 mm och 3,3° från kortplatsen P4.C1, som själv ligger inom 2 mm och 1° från medianen av de åtta kort till
 * plats 4 som filmen ser lämna skon.
 */
export function kortetIFilmen(lyft: Lyft): Kort | null {
  // (bara kortet som landar i just den här given: live-bj/data/givar.json har varje kort som landade, med sekunden och
  // stället. Ligger ett kort redan på platsen ser kortsökningen det i stället för det nya (domaren 2026-11-27, Danilos giv
  // till plats 6, som då hette plats 2: spader nio i stället för hjärter sju, 110 bildpunkter fel), så lyftets syn räknas bara inom 4 cm
  // från givens landning; ser lyftet det aldrig där ligger kortet där givar.json har det, långsidan som platsens)
  const landat = givensKort(lyft), nara = (c: Vec3) => !landat || Math.hypot(c[0] - landat[0], c[2] - landat[2]) < 0.04;
  const sedd = lyft.frames.flatMap(f => f.card?.seen && f.card.c && f.card.l && nara(f.card.c) ? [{c: f.card.c, l: f.card.l}] : []).slice(0, 8);
  if (!sedd.length) { if (!landat) return null; const seat = /seat (\d)/.exec(lyft.to ?? '')?.[1], id = seat ? Object.keys(LIVE.cards).filter(k => k.startsWith(`P${seat}.`)).sort((x, y) => Math.hypot(LIVE.cards[x].at[0] - landat[0], LIVE.cards[x].at[2] - landat[2]) - Math.hypot(LIVE.cards[y].at[0] - landat[0], LIVE.cards[y].at[2] - landat[2]))[0] : null;
    const l = id ? kortPaPlats(id).l : [0, 0, 1] as Vec3; return {c: [landat[0], T / 2, landat[2]], l, n: UP}; }
  // (vinkeln från z mot x, mot spelaren, och varje ruta inom ett kvarts varv från den första: ett kort är lika åt båda håll)
  const mot = (l: Vec3) => { let a = Math.atan2(l[0], l[2]); if (Math.cos(a) < 0) a += a > 0 ? -Math.PI : Math.PI; return a; }, a0 = mot(sedd[0].l);
  const a = median(sedd.map(x => { let d = mot(x.l) - a0; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return a0 + d; }));
  const l: Vec3 = [Math.sin(a), 0, Math.cos(a)];
  return {c: [median(sedd.map(x => x.c[0])), T / 2, median(sedd.map(x => x.c[2]))], l: l[2] >= 0 ? l : mul(l, -1), n: UP};
}
/** Var kortet som landar i lyftets giv ligger på filten enligt live-bj/data/givar.json (det kort som landar inom lyftets sekunder på lyftets plats; m är x och avståndet fram, z = −m[1]), eller null. */
function givensKort(lyft: Lyft): Vec3 | null {
  const seat = /seat (\d)/.exec(lyft.to ?? '')?.[1], sek = lyft.film_seconds; if (!seat || !sek) return null;
  let g: {cards: unknown}; try { g = JSON.parse(readFileSync(path.join(CASINO, 'live-bj/data/givar.json'), 'utf8')); } catch { return null; }
  const alla = (Array.isArray(g.cards) ? g.cards : Object.values(g.cards as object).flat()) as {landed: number; to: {place: string; m: [number, number]}}[];
  const k = alla.filter(x => x.landed >= sek[0] && x.landed <= sek[1] && x.to?.place === `seat${seat}`).sort((a, b) => b.landed - a.landed)[0];
  return k ? [k.to.m[0], T / 2, -k.to.m[1]] : null;
}
/** Långsidans vinkel på filten i grader, 0 till 180 från z mot x (som LIVE.cards turn). */
export const kortVinkel = (l: Vec3) => { let a = grad(Math.atan2(l[0], l[2])); while (a < 0) a += 180; while (a >= 180) a -= 180; return a; };
/** Hur långt två vinklar 0–180 ligger ifrån varandra (grader, högst 90). */
export const vinkelMellan = (a: number, b: number) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
/** Kortet i handens egna axlar (läget mot handleden), och tillbaka i rummet. */
export type Grepp = {c: Vec3; l: Vec3; n: Vec3};
export const inn = (h: Hand, v: Vec3): Vec3 => [dot(v, h.a.forward), dot(v, h.a.palm), dot(v, h.a.across)];
const ut = (h: Hand, q: Vec3): Vec3 => add(add(mul(h.a.forward, q[0]), mul(h.a.palm, q[1])), mul(h.a.across, q[2]));
export const iHanden = (h: Hand, k: Kort): Grepp => ({c: inn(h, sub(k.c, h.w)), l: inn(h, k.l), n: inn(h, k.n)});
export const urHanden = (h: Hand, g: Grepp): Kort => ({c: add(h.w, ut(h, g.c)), l: unit(ut(h, g.l)), n: unit(ut(h, g.n))});
const ram = (k: {l: Vec3; n: Vec3}): Axes => ({forward: k.l, palm: k.n, across: cross(k.n, k.l)});
/** Mjukt från ett läge till ett annat (läget rakt, vinkeln längs den kortaste vridningen). */
export const mellan = <K extends Kort | Grepp>(a: K, b: K, t: number): K => { const A = between(ram(a), ram(b), t); return {...a, c: lerp(a.c, b.c, t), l: A.forward, n: A.palm}; };
/**
 * Kortet på väg upp i bytet: bytets kort `K` fällt bakåt kring sin nedre kortsida till plant med ryggen upp (andelen 0) och
 * rest till `K` (andelen 1), den kortaste vridningen emellan. Svaret är långsidan och framsidans normal.
 */
export function resning(K: Kort): (s: number) => {l: Vec3; n: Vec3} {
  const aK = cross(K.n, K.l), ned: Vec3 = [0, -1, 0], fall = Math.atan2(dot(cross(K.n, ned), aK), dot(K.n, ned)), A = ram({l: flat(turned(K.l, aK, fall)), n: ned}), B = ram(K);
  return s => { const R = between(A, B, clamp01(s)); return {l: R.forward, n: R.palm}; };
}
/** Närmaste punkt på kortets yta (mittplanet) till p, `inset` innanför kanterna. */
export const paKortet = (k: Kort, p: Vec3, inset = 0.012): Vec3 => { const a = cross(k.n, k.l), d = sub(p, k.c), u = clamp(dot(d, k.l), -(HK / 2 - inset), HK / 2 - inset), v = clamp(dot(d, a), -(WK / 2 - inset), WK / 2 - inset); return add(add(k.c, mul(k.l, u)), mul(a, v)); };

/** Fingrarnas leder och toppar (tummens med), som lyft-kolla.ts prövar stödet med. */
const FINGRAR = [2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16, 18, 19, 20];
/** Var en punkt är mot kortet, ut ur framsidan; null om den inte rör det (inom 1 cm från kanten och 16 mm från ytan): lyft-kolla.ts mot. */
const motKortet = (k: Kort, p: Vec3) => { const d = sub(p, k.c), u = dot(d, k.l), v = dot(d, cross(k.n, k.l)), w = dot(d, k.n); return Math.abs(u) < HK / 2 + 0.01 && Math.abs(v) < WK / 2 + 0.01 && Math.abs(w) < 0.016 ? w : null; };
/** Kortet har stöd av händerna `hs`: fingrar på var sin sida, eller mot filten med ett finger på det, eller liggande (som lyft-kolla.ts). */
export const stod = (k: Kort, hs: Hand[]) => { const horn = kortHorn(k); if (horn.every(p => p[1] < 0.004)) return true; const w = hs.flatMap(h => { const p = punkter(h); return FINGRAR.map(j => motKortet(k, p[j])).filter((x): x is number => x !== null); });
  return (w.some(x => x > 0) && w.some(x => x < 0)) || (Math.min(...horn.map(p => p[1])) < 0.004 && w.length > 0); };
/** Hur djupt handens fingrar går i kortet (hand-rule.ts handFaults 'kortet', millimeter sammanlagt, plus en per fel). */
export const iKortet = (h: Hand, k: Kort, sign: number) => handFaults(punkter(h), sign, null, k).filter(f => f.kind === 'kortet').reduce((s, f) => s + f.by + 1, 0);

/** Den riktiga dealerns kort ligger på kortplatsen när det är så här nära (meter och grader): då lägger handen det där han lade det (Jakob 2026-11-27: kortet läggs inte till rätta), annars på kortplatsen. */
export const PA_PLATSEN = {m: 0.01, grader: 5};

// ---- kortet på korten under det ---------------------------------------------------------------------------------------
// KORTET LIGGER PÅ KORTEN DET TÄCKER. Radens senare kort läggs delvis över de tidigare (standardens regel: ett steg mot
// spelarens höger och mot dealern, LIVE.cardRule), och kort 2 lades förut plant på filten, i samma plan som kort 1, som det
// täcker till 24–36 %: de två ritade korten gick i varandra (dockan/tester/editor-sekvens.test.ts). Nu ligger kort m plant en
// korttjocklek och lite luft (KORT_PA_KORT) över det högsta av korten det täcker, och kort 1, och ett kort som inte täcker
// något, på filten (kortetsHojd). Kortet i handen går aldrig i dem (kortOver): där det kommer ned över dem bär handen det
// över deras ovansida i stället för över filten (bygg golvTill, franBytet). Vilka kort som ligger under säger kortplatserna
// (LIVE.cards) och marginalen LANDAR_INOM, så att det gäller vilken källas giv kortet under än är; var i filtens plan kortet
// landar ändras inte.
/**
 * Mellan mitten av ett kort och mitten av kortet det ligger på (meter): en korttjocklek, som på ett riktigt bord, och
 * 0,15 mm luft så att två kort aldrig ritas i varandra när rörelsefilernas tal avrundas till 0,1 mm (r4). Kort 7, på sex
 * kort, har då mitten 2,85 mm över filten.
 */
export const KORT_PA_KORT = T + 0.00015;
/**
 * Hur långt ett landat korts hörn högst ligger från sin kortplats (meter): handen lägger det där den riktiga dealerns kort
 * låg när det är inom PA_PLATSEN från kortplatsen (läget, och vinkeln som vrider hörnen), annars på kortplatsen, och siktar
 * in det inom en millimeter (siktat). Grunddockans givar 2026-11-30: högst 4,6 mm.
 */
const LANDAR_INOM = PA_PLATSEN.m + Math.hypot(HK, WK) / 2 * Math.sin(rad(PA_PLATSEN.grader)) + 0.001;
/** Kortplatsens ram på filten, växt med LANDAR_INOM: där ett kort som har landat på den kan ligga. */
const landatRam = (id: string) => { const p = LIVE.cards[id]; return liveCardOutline(p.at, p.turn, LANDAR_INOM); };
/** Radens kortplatser före `id` (P<n>.C<m>): P<n>.C1 till P<n>.C<m−1>, de kort som redan ligger när kort m ges; inga för kort 1. */
const radenFore = (id: string) => { const x = /^(P\d)\.C(\d)$/.exec(id); return x ? Array.from({length: Number(x[2]) - 1}, (_, k) => `${x[1]}.C${k + 1}`) : []; };
/** Radens tidigare kort som ett kort på kortplatsen `id` täcker: de vars ram (landatRam) skär dess. */
export const tacker = (id: string): string[] => { const ram = landatRam(id); return radenFore(id).filter(k => liveOverlap(ram, landatRam(k))); };
const HOJD_PA = new Map<string, number>();
/**
 * Kortets mitt över filten när det ligger på kortplatsen `id` (meter): T/2 på filten, och över radens tidigare kort som det
 * täcker (tacker) KORT_PA_KORT över mitten på det högsta av dem. Kort m på en rad ligger så (m − 1) · KORT_PA_KORT över
 * kort 1, eftersom varje kort i standardens rader täcker kortet före.
 */
export function kortetsHojd(id: string): number {
  if (!HOJD_PA.has(id)) { const under = tacker(id); HOJD_PA.set(id, under.length ? Math.max(...under.map(kortetsHojd)) + KORT_PA_KORT : T / 2); }
  return HOJD_PA.get(id)!;
}
/** Det som ligger på filten när ett kort ges till kortplatsen: radens tidigare kort, vart och ett som sin ram (landatRam) och höjden på sin ovansida. */
export type Under = {ram: Vec3[]; topp: number}[];
export const underFor = (id: string | null): Under => id ? radenFore(id).map(k => ({ram: landatRam(k), topp: kortetsHojd(k) + T / 2})) : [];
/** Om punkten p är innanför ramen (ett konvext hörntåg på filten), sedd uppifrån. */
const inomRam = (ram: Vec3[], p: Vec3) => { let tecken = 0;
  for (let i = 0; i < ram.length; i++) { const a = ram[i], b = ram[(i + 1) % ram.length], x = (b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0]); if (Math.abs(x) < 1e-12) continue; if (tecken && Math.sign(x) !== tecken) return false; tecken = Math.sign(x); }
  return true; };
/** Var sträckan a–b korsar sträckan c–d sedd uppifrån: andelen längs a–b (0–1), eller null. */
const korsar = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): number | null => { const rx = b[0] - a[0], rz = b[2] - a[2], sx = d[0] - c[0], sz = d[2] - c[2], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-12) return null;
  const qx = c[0] - a[0], qz = c[2] - a[2], s = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den; return s >= 0 && s <= 1 && u >= 0 && u <= 1 ? s : null; };
/**
 * Kortets lägsta avstånd över det som ligger under det (meter; under noll är det i det): över filten som kortLagst, och där
 * kortet är över ett av korten `under` över dess ovansida. Kortet är plant, så dess lägsta punkt över ett liggande kort är i
 * ett hörn av ytan de delar sedd uppifrån: kortets hörn innanför ramen, ramens hörn under kortet, och där kanterna korsar.
 * Utan kort under, eller utanför dem, är svaret kortLagst.
 */
export function kortOver(k: Kort, under: Under): number {
  let m = kortLagst(k); if (!under.length) return m;
  const h = kortHorn(k), n = unit(k.n), a = cross(n, k.l);
  for (const u of under) { const y: number[] = [];
    for (const p of h) if (inomRam(u.ram, p)) y.push(p[1]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = korsar(h[i], h[(i + 1) % 4], u.ram[j], u.ram[(j + 1) % 4]); if (s !== null) y.push(h[i][1] + s * (h[(i + 1) % 4][1] - h[i][1])); }
    if (Math.abs(n[1]) > 1e-6) for (const q of u.ram) { const yq = k.c[1] - (n[0] * (q[0] - k.c[0]) + n[2] * (q[2] - k.c[2])) / n[1], d = sub([q[0], yq, q[2]], k.c);
      if (Math.abs(dot(d, k.l)) <= HK / 2 && Math.abs(dot(d, a)) <= WK / 2) y.push(yq); }
    if (y.length) m = Math.min(m, Math.min(...y) - T / 2 - u.topp); }
  return m;
}
