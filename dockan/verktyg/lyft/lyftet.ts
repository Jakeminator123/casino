// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): lyftet läst som
// det ska läggas på dockan (last: lugnat, luckorna fyllda, axlarna i dockans djup), och källans medel för axlarna och
// huvudet (kallansMedel).
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE_CAMERA} from '../../../standarden/table-live.ts';
import {LYFT, clamp, lerp, medianV, mitt, nickFranNat, vinkelSkillnad, type Kallnamn, type Lyft, type Sida} from './smasaker.ts';
import {fyll, jamna, lugnVikt, lugna, lugnaMed} from './jamningen.ts';
import {bortvanda, lyftetsVinklar} from './handen.ts';

// ---- lyftet läst --------------------------------------------------------------------------------------------------------
/** En punkt längs lyftets synlinje (kameran står över origo) flyttad till djupet z: samma bildpunkt. */
export const tillDjup = (p: Vec3, z: number): Vec3 => { const k = z / p[2]; return [p[0] * k, LIVE_CAMERA.height + (p[1] - LIVE_CAMERA.height) * k, z]; };
/** Lyftet läst som det ska läggas: lugnat (handlederna, axlarna, huvudet), luckorna fyllda; axlarna i dockans djup. */
export function last(lyft: Lyft, zAxlar: number) {
  const f = lyft.frames, n = f.length;
  const sida = (s: Sida) => {
    const w0 = f.map(x => x[s].w), vikt = lugnVikt(w0), bort = bortvanda(lyft, s);
    const grepp = fyll(f.map(x => x[s].p ? mitt(x[s].p![4], x[s].p![8]) : null), lerp);
    return {s: lugna(f.map(x => tillDjup(x[s].s, zAxlar))), w: lugnaMed(w0, vikt), e: lugna(f.map(x => x[s].e)), vikt, bort, grepp: jamna(grepp), vinklar: lyftetsVinklar(lyft, s, bort, vikt)};
  };
  // (blickens riktning, hårt jämnad: den används bara där en väntan ser på bordet, för var blicken möter filten; målen, blickMal)
  const h = lugna(fyll(f.map(x => x.h), lerp)), riktning = jamna(fyll(f.map(x => x.h && x.g ? unit(sub(x.g, x.h)) : null), lerp), 1).map(unit);
  const a = fyll(f.map(x => x.a), (x, y, t) => Object.fromEntries(Object.keys(x).map(k => [k, x[k] + ((y[k] ?? x[k]) - x[k]) * t])));
  // (huvudets egna vinklar, utan ögonen: lyftets huvud, live-bj/verktyg/lyft.py huvud; saknas de, huvudet i vila)
  // (nicken ur ansiktsnätets egen vinkel mot kameran (lyftets ansikte), omräknad till dockans genom NICK_NAT: så läser nätet
  // samma nick på dockan som på dealern i samma ruta; vridning och tippning som lyftets huvud. Bara Danilos
  // lyft: NICK_NAT är mätt med huvudet i hans ankare vid skon, som dockornas ankare är; Frasses nick är lyftets huvud)
  const huvudV = f.some(x => x.huvud) ? fyll(f.map(x => x.huvud ? (x.ansikte && lyft.dealer === 'danilo' ? [nickFranNat(x.ansikte[0]), x.huvud[1], x.huvud[2]] as Vec3 : x.huvud) : null), lerp) : f.map((): Vec3 => [0, 0, 0]);
  // (ögonen mot huvudet: dealerns blick (h mot g) mot hans huvud (h mot hv), höjd och sida i grader; en ruta där de skiljer
  // mer än 25° är brus och fylls från grannarna; hårt jämnad (1 Hz) och högst ±10°, som ögon kan)
  const ogon0 = f.map(x => { if (!x.h || !x.g || !x.hv) return null; const d = vinkelSkillnad(sub(x.g, x.h), sub(x.hv, x.h)); return Math.abs(d[0]) > 25 || Math.abs(d[1]) > 25 ? null : d; });
  const ogon = jamna(ogon0.some(Boolean) ? fyll(ogon0, lerp) : f.map((): Vec3 => [0, 0, 0]), 1).map(v => [clamp(v[0], -10, 10), clamp(v[1], -10, 10), 0] as Vec3);
  return {n, R: sida('R'), L: sida('L'), h, riktning, huvudV, ogon, a, zAxlar};
}
export type Last = ReturnType<typeof last>;
export const axelMitt = (L: Last, t: number) => mitt(L.R.s[t], L.L.s[t]);

/**
 * Stilens medel (dealerns, källans) för axlarnas mitt och huvudet mot axlarna, över hans väntor och de tre givar som lyftes
 * först (till mitten och till de två yttersta platserna, `<källa>-mitten|vanster|hoger-plats-<n>`, där vanster och hoger är
 * dealerns egna sidor: vanster vid skon): rörelsen räknas mot dem. Givarna till de
 * andra kortplatserna (`<källa>-plats-<n>-kort-<m>`) räknas inte, så att dealerns hållning i de givar han redan har sett
 * inte flyttas av att fler lyft kommer till. Huvudet ligger på sin synlinje i dockans huvuds djup (`zHuvud`): där bilden
 * har det, så att dealerns hållning följer med i rörelsen.
 */
export function kallansMedel(dealer: Kallnamn, zAxlar: number, zHuvud: number, dir = LYFT) {
  const filer = readdirSync(dir).filter(f => new RegExp(`^${dealer}-(mitten|vanster|hoger|vantan)-.*\\.json$`).test(f));
  const mitten: Vec3[] = [], huvud: Vec3[] = [], bredd: number[] = [];
  for (const fil of filer) { const ly = JSON.parse(readFileSync(path.join(dir, fil), 'utf8')) as Lyft;
    for (const f of ly.frames) { const R = tillDjup(f.R.s, zAxlar), L = tillDjup(f.L.s, zAxlar), m = mitt(R, L); mitten.push(m); bredd.push(Math.hypot(L[0] - R[0], L[1] - R[1])); if (f.h) huvud.push(sub(tillDjup(f.h, zHuvud), m)); } }
  // (axlarnas fulla bredd i bilden, i dockans djup: där nio av tio rutor är smalare)
  bredd.sort((a, b) => a - b);
  return {mitt: medianV(mitten), huvud: medianV(huvud), bredd: bredd[Math.floor(bredd.length * 0.9)]};
}
