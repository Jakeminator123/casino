// Rummens grundljus (Jakob 2026-12-02: "varje bakgrund eller miljö får ett litet manifest som faktiskt berättar vilket grundljus
// och riktningar och annat"): varje rums ljus i dockstudions form (standarden/standard.ts Grundljus), uträknat ur rummet självt
// och skrivet i rumsregistret bredvid rummet: `grundljus` i varje rum i scenen/rum.json, och de byggda rummens under
// `builtRooms` där. Dockstudion filmar i det med ?ljus=<rum> (dockan/editor/scen.ts), och scenen får det med rummet
// (readRegister i rum.ts). De byggda rummen, som saknar bild, har också ljuset de ger dealerns framsida och bildens två sidor
// (`dealern`, paDealern nedan), och dealern i scenen tar det vid grundljusets nivå (film.ts lightOnDealer och lightLevel).
//   node scenen/rumsljus.ts           räknar ut alla rums ljus igen och skriver dem i rum.json
//   node scenen/rumsljus.ts --kolla   säger om rum.json har det som verktyget skulle skriva (slutar med 1 annars)
// Körs från repots rot, med FFmpeg i sökvägen (bilderna avkodas med den). Ett rums ljus nämner bilden det är uträknat ur med
// dess SHA-256 (`bild`), så scenen/tester/rumsljus.test.ts säger till när en bild har bytts utan att ljuset gjorts om, och när
// de byggda rummens lampor har ändrats.
//
// Så räknas det. Rummet ses från dockans plats som scenens sfär visar det (vridet och speglat som där: scen.ts
// DEFAULTS.panoramaTurn, rummets turn och mirror, som roomGlow i film.ts läser det), och varje bit av det ger ljus från sitt
// håll: bildens punkter (linjärt ljus gånger rymdvinkeln), en lampas ljus vid dockan.
//  - Huvudljuset: det område där mest ljus står över rummets medel (en lob som är halvstark 20° från sin mitt), aldrig under
//    horisonten: dess riktning och höjd, dess färg och dess ljus. Det blir lampan som kastar skuggorna (tak), på samma avstånd
//    från samma punkt på filten som standardens taklampa.
//  - Himlen och marken: resten av ljuset, som three.js HemisphereLight lägger det: ljuset på en yta som vetter uppåt och nedåt,
//    med medlet över alla håll behållet. Inga riktade ljus.
//  - Nivån: hela ljuset på dockan (medlet över alla håll, medelljus i standarden/standard.ts) är standardens gånger rummets nivå,
//    och filmlagret ger dealern den nivån i rummet (film.ts lightLevel). Ett panoramarums nivå är den dess bild ger (film.ts
//    pictureLevel: rummets ljus framför och vid sidorna av dealern, vid rummets exponering, mot DEALER_LIGHT.ref och inom lo och
//    hi). Ett byggt rum har ingen bild att läsa den ur, och båda är mörka: bakom dealern syns de lika mörka som de mörkaste
//    panoramorna eller mörkare (scenens bild ovanför bordskanten, linjär luminans som geometriskt medel, mätt 2026-12-03:
//    3D-salongen 0,019, Spelhallen 0,034, Las Vegas 0,028, Saloonen 0,036), och de bilderna ger 0,56 och 0,61, under
//    filmlagrets lägsta nivå. Deras nivå är därför den lägsta (BYGGD_NIVA). Omgivningen är standardens gånger nivån och
//    exponeringen standardens: kameran är densamma.
//  - Panoramabilderna är tonmappade (Poly Havens JPEG) eller genererade, och det ljusaste är kapat vid vitt: huvudljuset är
//    snarare för svagt än för starkt mot resten.
//  - 3D-salongen: dess egna lampor (rum.ts), som three.js lyser med dem på dockans plats i rummets meter: punktljusen med
//    sitt avtagande, det jämna ljuset och himlen. Spelhallen har inga lampor (spelhall.ts): dess ljus är skenet i luften under
//    taklamporna och framför automaterna, vart och ett så starkt som det är stort och ljust.
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {GRUNDLJUS, medelljus, type Grundljus} from '../standarden/standard.ts';
import {LIVE} from '../standarden/table-live.ts';
import type {Vec3} from '../standarden/space.ts';
import {DEALER_LIGHT, pictureLevel, roomGlow} from './film.ts';
import {DEFAULTS} from './scen.ts';
import {BUILT_ROOMS} from './nycklar.ts';
import {createRooms} from './rum.ts';
import {buildHall} from './spelhall.ts';

type RGB = [number, number, number];
/** Ljus från ett håll: riktningen från dockan mot det (linsvärldens axlar, längd 1), ljuset det ger en yta som vetter mot det (linjärt RGB) och det av det som står över rummets medel. */
export type Ljusbit = {d: Vec3; e: RGB; over: RGB};
/** Det jämna ljuset i ett rum (three.js AmbientLight och HemisphereLight): på en yta som vetter uppåt, på en som vetter nedåt, och medlet över alla håll. */
export type Jamnt = {upp: RGB; ned: RGB; medel: RGB};
/** Rummets ljus fördelat: huvudljusets riktning och ljus, och resten som himmel och mark (ljuset på en yta som vetter uppåt och nedåt). Linjärt RGB, i rummets egna enheter. */
export type Fordelat = {riktning: Vec3; huvud: RGB; himmel: RGB; mark: RGB};
/** Ett rums grundljus som det står i rum.json: dess bilds SHA-256 (null för ett byggt rum) och nivån bredvid ljuset. */
export type Rumsljus = Grundljus & {bild: string | null; niva: number};

const CASINO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), REGISTER = path.join(CASINO, 'scenen/rum.json');
/** Bilderna läses i den här storleken (FFmpeg, medel över ytan). */
const BILD = {w: 256, h: 128};
/** Dockans plats i ett byggt rums meter (från mitten av dealerns bordskant): mitt emellan axlarna och ögonen, där han står bakom kanten. */
const stilar = Object.values(LIVE.dealer.styles);
export const DOCKAN: Vec3 = [0, stilar.reduce((s, d) => s + (d.shouldersMiddle[1] + d.eyesOverFelt) / 2, 0) / stilar.length, -LIVE.dealer.behindEdge];

const luma = (v: readonly number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const enhet = (v: readonly number[]): Vec3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Huvudljusets lob, `c` cosinus för vinkeln från dess mitt: cos¹¹, halvstark vid 20° (utan potens: den prövas i många håll). */
const lob = (c: number) => { if (c <= 0) return 0; const c2 = c * c, c4 = c2 * c2, c8 = c4 * c4; return c8 * c2 * c; };
const LINJART = Array.from({length: 256}, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** Linjärt RGB (0 till 1) som det sRGB-tal three.js tar. */
const hexAv = (v: readonly number[]) => v.map(c => { const x = Math.min(1, Math.max(0, c)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)); }).reduce((s, c) => s * 256 + c, 0);
const NOLL: Jamnt = {upp: [0, 0, 0], ned: [0, 0, 0], medel: [0, 0, 0]};

/** Ljuset ur en panoramabild (RGBA-byte, `w` × `h`, 2:1 som filen har den) som scenens sfär visar den: vriden `vridning` radianer och läst baklänges tvärs över om inte `spegel` (som roomGlow i film.ts). */
export function panoramansBitar(rgba: ArrayLike<number>, w: number, h: number, vridning: number, spegel: boolean): Ljusbit[] {
  const ca = Math.cos(vridning), sa = Math.sin(vridning), bitar: Ljusbit[] = [], y: number[] = [];
  let summa = 0;
  for (let j = 0; j < h; j++) {
    const theta = (j + 0.5) / h * Math.PI, st = Math.sin(theta), rymd = 2 * Math.PI / w * Math.PI / h * st;
    for (let i = 0; i < w; i++) {
      const phi = (spegel ? (i + 0.5) / w : 1 - (i + 0.5) / w) * 2 * Math.PI, lx = -Math.cos(phi) * st, lz = Math.sin(phi) * st, k = (j * w + i) * 4;
      const e: RGB = [LINJART[rgba[k]] * rymd, LINJART[rgba[k + 1]] * rymd, LINJART[rgba[k + 2]] * rymd];
      bitar.push({d: [lx * ca + lz * sa, Math.cos(theta), -lx * sa + lz * ca], e, over: [0, 0, 0]}); y.push(luma(e) / rymd); summa += luma(e);
    }
  }
  const medel = summa / (4 * Math.PI); // rummets medelljus (luminans) över alla håll
  bitar.forEach((b, i) => { const del = y[i] > medel ? 1 - medel / y[i] : 0; b.over = [b.e[0] * del, b.e[1] * del, b.e[2] * del]; });
  return bitar;
}

/**
 * Huvudljuset där mest ljus står över medlet, aldrig under horisonten, och resten som himmel och mark (se överst). Himlen och
 * marken är den bästa raka linjen mellan ljuset på en yta som vetter nedåt och en som vetter uppåt (HemisphereLight blandar dem
 * så), räknad över alla håll; skulle en av dem bli mindre än noll är den noll och den andra bär hela medlet.
 */
export function fordela(bitar: readonly Ljusbit[], jamnt: Jamnt = NOLL): Fordelat {
  // bara det som står över medlet väger när huvudljuset söks: dess håll och luminans i en rad
  const lysande = bitar.filter(b => luma(b.over) > 0), n = lysande.length, dx = new Float64Array(n), dy = new Float64Array(n), dz = new Float64Array(n), vikt = new Float64Array(n);
  lysande.forEach((b, i) => { dx[i] = b.d[0]; dy[i] = b.d[1]; dz[i] = b.d[2]; vikt[i] = luma(b.over); });
  const varde = (r: readonly number[]) => { let s = 0; for (let i = 0; i < n; i++) s += vikt[i] * lob(r[0] * dx[i] + r[1] * dy[i] + r[2] * dz[i]); return s; };
  let riktning: Vec3 = [0, 1, 0], bast = varde(riktning);
  for (let hojd = 0; hojd < 90; hojd += 5) for (let vinkel = 0; vinkel < 360; vinkel += 5) {
    const a = hojd * Math.PI / 180, b = vinkel * Math.PI / 180, r: Vec3 = [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)], v = varde(r);
    if (v > bast) { bast = v; riktning = r; }
  }
  // mitten av ljuset inom loben, några steg
  for (let steg = 0; steg < 6 && bast > 0; steg++) {
    const s = [0, 0, 0]; for (let i = 0; i < n; i++) { const w = vikt[i] * lob(riktning[0] * dx[i] + riktning[1] * dy[i] + riktning[2] * dz[i]); s[0] += w * dx[i]; s[1] += w * dy[i]; s[2] += w * dz[i]; }
    riktning = enhet([s[0], Math.max(0, s[1]), s[2]]);
  }
  const huvud: RGB = [0, 0, 0], upp: RGB = [...jamnt.upp], ned: RGB = [...jamnt.ned], medel: RGB = [...jamnt.medel];
  for (const b of bitar) {
    const l = lob(dot(riktning, b.d));
    for (let c = 0; c < 3; c++) { const h = b.over[c] * l, m = b.e[c] - h; huvud[c] += h; upp[c] += m * Math.max(0, b.d[1]); ned[c] += m * Math.max(0, -b.d[1]); medel[c] += m / 4; }
  }
  const himmel: RGB = [0, 0, 0], mark: RGB = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const lutning = (upp[c] - ned[c]) / 2;
    [himmel[c], mark[c]] = medel[c] - lutning < 0 ? [2 * medel[c], 0] : medel[c] + lutning < 0 ? [0, 2 * medel[c]] : [medel[c] + lutning, medel[c] - lutning];
  }
  return {riktning, huvud, himmel, mark};
}

/** Ett panoramarums nivå, den filmlagret ger dealern för dess bild (film.ts pictureLevel): ljuset framför och vid sidorna av dealern vid rummets exponering, mot DEALER_LIGHT.ref. */
export const nivaAv = (rgba: ArrayLike<number>, w: number, h: number, vridning: number, spegel: boolean, exponering: number): number =>
  pictureLevel(roomGlow(rgba, w, h, vridning, spegel), exponering);
/** De byggda rummens nivå: filmlagrets lägsta, för de är lika mörka som de mörkaste panoramorna (överst). */
export const BYGGD_NIVA = DEALER_LIGHT.lo;

const runda = (v: number, n = 4) => { if (v === 0) return 0; const k = 10 ** (n - 1 - Math.floor(Math.log10(Math.abs(v)))); return Math.round(v * k) / k; };
const mm = (v: number) => Math.round(v * 10000) / 10000;
const tal = (v: number, n = 2) => v.toFixed(n).replace('.', ',');
/** Varifrån ett ljus faller, i ord: dealerns framsida vetter mot kameran (+z), bildens höger är +x (dealerns vänster). */
function hall(r: Vec3): string {
  const hojd = Math.asin(Math.min(1, r[1])) * 180 / Math.PI, a = Math.atan2(r[0], r[2]) * 180 / Math.PI, sida = a >= 0 ? 'bildens höger' : 'bildens vänster', b = Math.abs(a);
  const fran = hojd > 70 ? 'nästan rakt ovanifrån' : b < 22.5 ? 'framifrån' : b < 67.5 ? `framifrån från ${sida}` : b < 112.5 ? `från ${sida}` : b < 157.5 ? `bakifrån från ${sida}` : 'bakifrån';
  return hojd > 70 ? fran : `${fran}, ${Math.round(hojd)}° över horisonten`;
}
function fargord(hex: number): string {
  const r = (hex >> 16 & 255) / 255, b = (hex & 255) / 255;
  return `${r - b > 0.12 ? 'varmt' : b - r > 0.08 ? 'kallt' : 'nästan vitt'} (#${hex.toString(16).padStart(6, '0')})`;
}

/**
 * Rummets fördelade ljus som ett grundljus: hela ljuset standardens gånger `niva`, huvudljuset som lampan som kastar skuggorna
 * (på taklampans avstånd från samma punkt), resten som himlen; omgivningen standardens gånger nivån, exponeringen standardens.
 */
export function somGrundljus(f: Fordelat, niva: number, namn: string, varifran: string, bild: string | null): Rumsljus {
  const s = GRUNDLJUS, t = s.tak, D = Math.hypot(t.fran[0] - t.mot[0], t.fran[1] - t.mot[1], t.fran[2] - t.mot[2]);
  const ra = luma(f.huvud) / 4 + (luma(f.himmel) + luma(f.mark)) / 2, k = ra > 0 ? medelljus(s) * niva / ra : 0;
  const huvud = f.huvud.map(v => v * k), himmel = f.himmel.map(v => v * k), mark = f.mark.map(v => v * k);
  const E = Math.max(...huvud), I = Math.max(...himmel, ...mark), farg = E > 0 ? hexAv(huvud.map(v => v / E)) : 0xffffff;
  const hh = I > 0 ? hexAv(himmel.map(v => v / I)) : 0xffffff, hm = I > 0 ? hexAv(mark.map(v => v / I)) : 0x000000, andel = ra > 0 ? luma(f.huvud) / 4 / ra : 0;
  const om = `${varifran} Huvudljuset faller ${hall(f.riktning)}, ${fargord(farg)}, och är ${Math.round(andel * 100)} % av ljuset; resten kommer `
    + `ovanifrån (#${hh.toString(16).padStart(6, '0')}) och nedifrån (#${hm.toString(16).padStart(6, '0')}). Hela ljuset är ${tal(niva)} av standardens.`;
  return {namn, om, bild, niva: runda(niva), mittZ: mm(s.mittZ), himmel: {himmel: hh, mark: hm, styrka: runda(I)}, omgivning: runda(s.omgivning * niva), exponering: s.exponering,
    tak: {fran: t.mot.map((m, i) => mm(m + f.riktning[i] * D)) as Vec3, mot: t.mot.map(mm) as Vec3, styrka: runda(E * D * D), vinkel: t.vinkel, mjukhet: t.mjukhet, avtagande: t.avtagande, farg}, riktade: []};
}

/** Ljuset ett byggt rum ger dealern, som filmlagret tar det (film.ts RoomGlow): framsidan mot kameran och bildens vänster och höger. */
export type PaDealern = {fram: RGB; vanster: RGB; hoger: RGB};
/**
 * Ljuset på dealerns framsida och bildens två sidor ur rummets bitar och jämna ljus, som roomGlow i film.ts ger det ur en bild:
 * varje bit ger en yta som vetter dit sitt ljus gånger hur rakt det faller, det jämna ljuset en stående yta medlet av upp och
 * ned. Linjärt RGB, skalat så att det hela (framsidan till hälften, sidorna en fjärdedel var, som filmlagret väger dem) har
 * luminansen 1: färgen och sidorna, inte nivån, som är rummets (niva). Ur bitarna själva och inte ur grundljuset: där blir
 * ljuset ett huvudljus och en himmel som är lika åt alla sidor, så ljuset från rummets andra sida går förlorat (Spelhallen:
 * bitarna ger bildens vänster 0,96 av dess höger, grundljuset 0,43).
 */
export function paDealern(bitar: readonly Ljusbit[], jamnt: Jamnt = NOLL): PaDealern {
  const sidor: [RGB, Vec3][] = [[[0, 0, 0], [0, 0, 1]], [[0, 0, 0], [-1, 0, 0]], [[0, 0, 0], [1, 0, 0]]];
  for (const [summa, n] of sidor) {
    for (const b of bitar) { const rakt = dot(b.d, n); if (rakt > 0) for (let c = 0; c < 3; c++) summa[c] += b.e[c] * rakt; }
    for (let c = 0; c < 3; c++) summa[c] += (jamnt.upp[c] + jamnt.ned[c]) / 2;
  }
  const [fram, vanster, hoger] = sidor.map(([s]) => s), hela = luma([0, 1, 2].map(c => 0.5 * fram[c] + 0.25 * (vanster[c] + hoger[c]))), k = hela > 0 ? 1 / hela : 0;
  const ut = (v: RGB): RGB => v.map(c => runda(c * k)) as RGB;
  return {fram: ut(fram), vanster: ut(vanster), hoger: ut(hoger)};
}

/** Kör `gor` med ett låtsat dokument, vars ritytor ritar ingenting: de byggda rummen målar sina bilder i en rityta när de byggs. */
function utanSida<V>(gor: () => V): V {
  const tyst: unknown = new Proxy(() => {}, {get: () => tyst, set: () => true, apply: () => tyst});
  const forut = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {value: {createElement: () => ({width: 0, height: 0, getContext: () => tyst})}, configurable: true, writable: true});
  try { return gor(); } finally { if (forut) Object.defineProperty(globalThis, 'document', forut); else delete (globalThis as {document?: unknown}).document; }
}

/** 3D-salongens lampor (rum.ts) vid dockan, i rummets meter: punktljusen som three.js lyser med dem, det jämna ljuset och himlen. */
export function salongensLjus(): {bitar: Ljusbit[]; jamnt: Jamnt} {
  const rummen = utanSida(() => createRooms(new T.Scene(), {panorama: '', la: '', skog: ''}, () => {}, [])), salong = rummen.rooms.salong.group, bitar: Ljusbit[] = [];
  const jamnt: Jamnt = {upp: [0, 0, 0], ned: [0, 0, 0], medel: [0, 0, 0]}, lagg = (v: RGB, c: T.Color, k: number) => { v[0] += c.r * k; v[1] += c.g * k; v[2] += c.b * k; };
  salong.updateMatrixWorld(true);
  salong.traverse(o => {
    if ((o as T.PointLight).isPointLight) {
      const l = o as T.PointLight, p = l.getWorldPosition(new T.Vector3()), v = [p.x - DOCKAN[0], p.y - DOCKAN[1], p.z - DOCKAN[2]], d = Math.hypot(v[0], v[1], v[2]);
      // three.js: 1 / d^decay, och inom `distance` ett mjukt slut
      const avtar = 1 / Math.max(d ** l.decay, 0.01) * (l.distance > 0 ? Math.min(1, Math.max(0, 1 - (d / l.distance) ** 4)) ** 2 : 1), e: RGB = [l.color.r * l.intensity * avtar, l.color.g * l.intensity * avtar, l.color.b * l.intensity * avtar];
      bitar.push({d: enhet(v), e, over: [...e]});
    } else if ((o as T.HemisphereLight).isHemisphereLight) {
      const l = o as T.HemisphereLight; lagg(jamnt.upp, l.color, l.intensity); lagg(jamnt.ned, l.groundColor, l.intensity); lagg(jamnt.medel, l.color, l.intensity / 2); lagg(jamnt.medel, l.groundColor, l.intensity / 2);
    } else if ((o as T.AmbientLight).isAmbientLight) { const l = o as T.AmbientLight; for (const v of [jamnt.upp, jamnt.ned, jamnt.medel]) lagg(v, l.color, l.intensity); }
  });
  rummen.dispose();
  if (!bitar.length) throw Error('3D-salongen har inga lampor att räkna ljuset ur (rum.ts).');
  return {bitar, jamnt};
}

/** Spelhallens sken i luften (spelhall.ts, "light in the air"): under varje taklampa och framför varje automat, vid dockan, vart och ett så starkt som det är stort och ljust. */
export function hallensLjus(): {bitar: Ljusbit[]} {
  const hall = utanSida(() => buildHall()), bitar: Ljusbit[] = [];
  hall.group.updateMatrixWorld(true);
  hall.group.traverse(o => {
    const g = (o as T.Mesh).geometry as T.BufferGeometry | undefined, form = g?.getAttribute('shape'), farg = g?.getAttribute('colour'), p = g?.getAttribute('position');
    if (!form || !farg || !p) return;
    for (let i = 0; i < p.count; i += 6) { // sex hörn per sken, alla i dess mitt
      const v = [p.getX(i) - DOCKAN[0], p.getY(i) - DOCKAN[1], p.getZ(i) - DOCKAN[2]], d2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, k = form.getX(i) * form.getY(i) / d2;
      const e: RGB = [farg.getX(i) * k, farg.getY(i) * k, farg.getZ(i) * k]; bitar.push({d: enhet(v), e, over: [...e]});
    }
  });
  if (!bitar.length) throw Error('Spelhallen har inget sken att räkna ljuset ur (spelhall.ts).');
  return {bitar};
}

/** Bilderna avkodade till RGBA-byte i storleken BILD (FFmpeg, medel över ytan), alla i ett anrop: FFmpeg tar en stund att starta. */
function avkoda(filer: readonly string[]): Uint8Array[] {
  const {w, h} = BILD, n = filer.length, skalor = filer.map((_, i) => `[${i}:v]scale=${w}:${h}:flags=area,format=rgba[b${i}]`).join(';');
  const graf = n > 1 ? `${skalor};${filer.map((_, i) => `[b${i}]`).join('')}vstack=inputs=${n}[ut]` : skalor.replace('[b0]', '[ut]');
  const r = spawnSync('ffmpeg', ['-v', 'error', ...filer.flatMap(f => ['-i', f]), '-filter_complex', graf, '-map', '[ut]', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 << 20});
  if (r.error || r.status !== 0) throw Error(`FFmpeg kunde inte läsa bilderna: ${r.error?.message ?? r.stderr.toString().trim()}`);
  if (r.stdout.length !== n * w * h * 4) throw Error(`FFmpeg gav ${r.stdout.length} byte för ${n} bilder, inte ${n * w * h * 4}.`);
  return filer.map((_, i) => new Uint8Array(r.stdout.buffer, r.stdout.byteOffset + i * w * h * 4, w * h * 4));
}

type Rum = {id: string; label: string; file: string; sha256: string; exposure: number; turn: number; mirror: boolean; grundljus?: unknown};
/** Panoramarummens grundljus ur deras bilder, i samma ordning; varje bild måste vara den registret nämner. */
export function panoramornasLjus(rummen: readonly Rum[]): Rumsljus[] {
  const filer = rummen.map(rum => {
    const fil = path.join(CASINO, 'scenen', rum.file), sha = createHash('sha256').update(readFileSync(fil)).digest('hex');
    if (sha !== rum.sha256) throw Error(`${rum.id}: bilden ${rum.file} är inte den rum.json nämner (SHA-256 ${sha}, registret ${rum.sha256}).`);
    return fil;
  });
  const bilder = rummen.length ? avkoda(filer) : [];
  return rummen.map((rum, i) => {
    const rgba = bilder[i], vridning = (DEFAULTS.panoramaTurn + rum.turn) * Math.PI / 180, f = fordela(panoramansBitar(rgba, BILD.w, BILD.h, vridning, rum.mirror));
    return somGrundljus(f, nivaAv(rgba, BILD.w, BILD.h, vridning, rum.mirror, rum.exposure), rum.label, 'Uträknat ur bilden.', rum.sha256);
  });
}

/** De byggda rummens grundljus, i BUILT_ROOMS ordning (nycklar.ts), ur deras egna lampor, och ljuset de ger dealern (paDealern). */
export function byggdaRummensLjus(): {id: string; label: string; grundljus: Rumsljus; dealern: PaDealern}[] {
  return BUILT_ROOMS.map(({value: id, label}) => {
    if (id === 'salong') { const s = salongensLjus(); return {id, label, grundljus: somGrundljus(fordela(s.bitar, s.jamnt), BYGGD_NIVA, label, 'Uträknat ur rummets lampor.', null), dealern: paDealern(s.bitar, s.jamnt)}; }
    if (id === 'hall') { const s = hallensLjus(); return {id, label, grundljus: somGrundljus(fordela(s.bitar), BYGGD_NIVA, label, 'Uträknat ur skenet under taklamporna och framför automaterna.', null), dealern: paDealern(s.bitar)}; }
    throw Error(`Det byggda rummet ${id} har inget sätt att räkna sitt ljus här.`);
  });
}

/** rum.json som den är skriven: en lista eller ett objekt av bara enkla värden på en rad, allt annat en nyckel eller ett värde per rad. */
export function somText(v: unknown, indrag = ''): string {
  const enkel = (x: unknown) => x === null || typeof x !== 'object', inne = indrag + '  ';
  if (enkel(v)) return JSON.stringify(v);
  if (Array.isArray(v)) return v.every(enkel) ? `[${v.map(x => JSON.stringify(x)).join(', ')}]` : `[\n${v.map(x => inne + somText(x, inne)).join(',\n')}\n${indrag}]`;
  const par = Object.entries(v as object);
  if (par.every(([, x]) => enkel(x))) return `{${par.map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(', ')}}`;
  return `{\n${par.map(([k, x]) => `${inne}${JSON.stringify(k)}: ${somText(x, inne)}`).join(',\n')}\n${indrag}}`;
}

/** Registret med varje rums grundljus uträknat igen, som text. Ett byggt rums andra fält (dess horisont) står kvar efter ljuset. */
export function nyttRegister(text: string): string {
  const register = JSON.parse(text) as {rooms: Rum[]; builtRooms?: Record<string, unknown>[]};
  panoramornasLjus(register.rooms).forEach((ljus, i) => { register.rooms[i].grundljus = ljus; });
  const forut = new Map((Array.isArray(register.builtRooms) ? register.builtRooms : []).map(b => [b?.id, b]));
  register.builtRooms = byggdaRummensLjus().map(b => ({...b, ...Object.fromEntries(Object.entries(forut.get(b.id) ?? {}).filter(([k]) => !(k in b)))}));
  return somText(register) + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  const forut = readFileSync(REGISTER, 'utf8'), nu = nyttRegister(forut);
  if (process.argv.includes('--kolla')) {
    if (nu !== forut) { console.error('scenen/rum.json har inte rummens grundljus som de räknas ut i dag: kör node scenen/rumsljus.ts'); process.exit(1); }
    console.log('scenen/rum.json har rummens grundljus som de räknas ut i dag.');
  } else if (nu === forut) console.log('Rummens grundljus är oförändrade.');
  else { writeFileSync(REGISTER, nu); console.log('Rummens grundljus skrivna i scenen/rum.json.'); }
  const register = JSON.parse(nu) as {rooms: {id: string; grundljus: Rumsljus}[]; builtRooms: {id: string; grundljus: Rumsljus}[]};
  for (const r of [...register.rooms, ...register.builtRooms]) console.log(`  ${r.id}: ${r.grundljus.om}`);
}
