// The table of the 3D scene. Felt, lines, card places and logo are one flat image seen from straight above,
// so a new logo or felt colour is a texture change. Sizes are metres, counted from the dealer's edge.
// The players' rail is a padded leather roll, the live table's (LIVE.rail), with a stitched seam on each shoulder, a brass bead
// against the felt and a lacquered walnut apron under its outer side. It goes on straight along the dealer's edge, behind it,
// and frames a shelf there at his right (LIVE.shelf), as the Blender build of the doll's table has it; the dealer's film is cut
// at that roll, so it hides his body below its top as in the film (the dealer's side, alongEdge and shelfPlan below). Its sheen comes from a small painted room that only the rail's own materials
// reflect (an environment map of their own), so the scene's lights, the film and everything in the home view stay as they were.
// The cup holders set into the roll are mugghallare.ts; they are built on the roll as it is drawn here (railPoint) and take the
// roll's leather and the room's light from the table's group (userData.rail).
import * as T from 'three';
import {BET, type BetSpot, type Spot} from './geometri.ts';
import {LIVE} from '../standarden/table-live.ts';

export const FELTS: Record<string, [string, string]> = {green: ['#134232', '#0a2a20'], blue: ['#16325e', '#0b1c38'], vin: ['#571a26', '#330d15'], svart: ['#23272a', '#101214']};
// The drawn table's own oval, which a size given as one number multiplies, and which the legs are laid against: half width, depth
// toward the players and rail width (the live table's, LIVE.rail). The table that stands is the live table's (tableUnder,
// LIVE_FELT) in its place.
export const TABLE = {a: 0.95, b: 0.6, rail: LIVE.rail.width};
// The table's size (state key tableSize): how many times its felt's width and depth the felt is. The dealer's edge stays where the
// film has it (the felt grows sideways and toward the players), the rail keeps its own width, and the print stays where the film
// deals: a larger table has more plain felt round it. Below 1 the outer bet rings reach the rail; above 1.4 the felt image ends.
export const TABLE_SIZE = {min: 0.9, max: 1.4};
/**
 * The felt's edge toward the players: the arc of an oval round (x, s), a across and b toward the players, as far as it lies in
 * front of the dealer's edge (s = 0), where it is cut by that straight edge. Table metres: x across, s from the dealer's edge.
 */
export type Oval = {x: number; s: number; a: number; b: number};
/**
 * The live table's felt (standarden/table-live.ts LIVE.felt, mätt): a half circle whose middle lies 1.56 cm behind the dealer's
 * edge and 2 mm toward his left, so that it meets that edge a little short of its widest point (scenen/tester/bordet.test.ts).
 */
export const LIVE_FELT: Oval = {x: LIVE.felt.centre[0] - LIVE.edge[0], s: LIVE.felt.centre[2] - LIVE.edge[2], a: LIVE.felt.radius, b: LIVE.felt.radius};
// A size is one number for TABLE's oval, or the oval's width and depth each by itself, in real metres. `base`: another table's
// felt in TABLE's place (the live table's, LIVE_FELT), which the size multiplies about the middle of the dealer's edge.
export type TableSize = number | {wide: number; deep: number; base?: Oval};
/** The felt's edge at a size (held within TABLE_SIZE; anything that is no number is 1). */
export function sized(size: TableSize = 1): Oval {
  const within = (v: number) => Number.isFinite(v) ? Math.min(TABLE_SIZE.max, Math.max(TABLE_SIZE.min, v)) : 1;
  if (typeof size === 'number') { const k = within(size); return {x: 0, s: 0, a: TABLE.a * k, b: TABLE.b * k}; }
  const base = size.base ?? {x: 0, s: 0, a: TABLE.a, b: TABLE.b}, k = within(size.wide), deep = size.deep > 0 ? size.deep : 1;
  return {x: base.x * k, s: base.s * k * deep, a: base.a * k, b: base.b * k * deep};
}
/** The table that stands: the live table's felt (LIVE_FELT), as wide as `size` asks. */
export const tableUnder = (size: number): TableSize => ({wide: size, deep: 1, base: LIVE_FELT});
/** How far the felt reaches toward the players from the dealer's edge. */
export const feltDepth = (o: Oval) => o.s + o.b;
// The angle round the oval's middle where its arc leaves the dealer's edge at his left (the arc runs from there over the players
// to π less it, at his right).
const leaves = (o: Oval) => Math.asin(Math.max(-1, Math.min(1, -o.s / o.b)));
/**
 * The felt's edge at t, from 0 where it leaves the dealer's edge at his left (+x, the shoe) over the players to π where it
 * meets that edge at his right: the point (x, s), the outward normal (nx, ns) and the direction along the edge toward his
 * right (tx, ts). Every part of the table that follows the edge (the felt, the rail's sweep, railPoint, the print's shade
 * of the rail, the cup holders) takes it from here.
 */
export function edgeAt(o: Oval, t: number) {
  const q0 = leaves(o), q = q0 + (Math.PI - 2 * q0) * t / Math.PI, c = Math.cos(q), s = Math.sin(q), n = Math.hypot(o.b * c, o.a * s), m = Math.hypot(o.a * s, o.b * c);
  return {x: o.x + o.a * c, s: o.s + o.b * s, nx: o.b * c / n, ns: o.a * s / n, tx: -o.a * s / m, ts: o.b * c / m};
}
/** The t of edgeAt for the angle q round the oval's middle (the inverse of its mapping). */
const tOfAngle = (o: Oval, q: number) => { const q0 = leaves(o); return (q - q0) * Math.PI / (Math.PI - 2 * q0); };
/** The t of edgeAt in the direction of a point of the plan as seen from the oval's middle (x across, s from the dealer's edge). */
export const edgeT = (o: Oval, x: number, s: number) => tOfAngle(o, Math.atan2((s - o.s) / o.b, (x - o.x) / o.a));
// What the table stands on. column: the first base, one thick leg on a brass foot; it was never meant to be seen, and from a
// camera that has backed away it is ugly (Jakob, 2026-11-11). legs: two tapered legs of photographed wood on brass plinths with
// a stretcher between them, a brass foot rail on the players' side, a board that closes the underside, and the table's shadow
// on the floor; the recipe of the room study of 2026-11-07 (photographed materials, real legs, contact with the ground).
export type TableBase = 'column' | 'legs';
// How the table's surfaces are made. painted: the felt is the flat print, unlit, and the table reflects a room painted for it;
// that is the table as it was. photo: the room study's "photographed material on 3D": the felt is a lit cloth with a
// photographed weave for its relief, and every surface of the table takes its light and its reflections from the room that
// is showing (the panorama itself), so that the table stands in that room's light and not in a light of its own.
// natur, natur-2 ...: the photographed surface with two things more (a lab trial of 2026-11-13, NATURES below): the rail's leather
// is a picture of a real hide, with the seams and stitches still drawn on it, and the felt has the soft sheen of a napped cloth
// at low angles. Each is one line of NATURES: which hide, and how the leather is finished.
// skannat, skannat-2: the photographed surface in materials scanned from real ones, from the free libraries (SCANS below).
export type TableSurface = 'painted' | 'photo' | Nature | ScanSurface;
// What the felt's own colour and weave are. print: the colour of FELTS with a painted pool of light and a fine noise, as it was.
// runway, runway-2 ...: the felt of a generated photograph of this table (RUNWAY_CLOTHS below), its colour and its nap, evenly
// lit; the light across it is then the lamp's (LAMP). Each is one line of RUNWAY_CLOTHS.
export type TableCloth = 'print' | RunwayCloth;
// The kinds of print on the felt, each its own switch. The state key holds them as one word: "all", "none" or a comma list.
// trim: the dark list along the dealer's edge and its gold line; arc: the gold arc in front of the card places; text: BLACKJACK
// PAYS 3 TO 2; logo: the logo text and its two lines; rings: the bet rings; numbers: the seat numbers in them. The card places
// have no frames: the live table has none, and they never show in the scene (domen/DOMAR.md); a word that names them
// (boxes, until 2026-11-30) is read past (feltMarks, and RETIRED_MARKS in nycklar.ts).
export const FELT_MARKS = ['trim', 'arc', 'text', 'logo', 'rings', 'numbers'] as const;
export type FeltMark = typeof FELT_MARKS[number];
export function feltMarks(text: string | null | undefined): Set<FeltMark> {
  const words = (text ?? 'all').trim().toLowerCase(); if (words === 'all') return new Set(FELT_MARKS);
  return new Set(words.split(/[\s,+]+/).filter((w): w is FeltMark => (FELT_MARKS as readonly string[]).includes(w)));
}
/** The word the state keeps for a set of marks: "all", "none" or the marks in their order. */
export const marksText = (marks: Iterable<FeltMark>): string => { const on = new Set(marks); return FELT_MARKS.every(m => on.has(m)) ? 'all' : FELT_MARKS.filter(m => on.has(m)).join(',') || 'none'; };

// ---- the felt and the hide of a generated photograph ------------------------------------------------------------------------------
// A lab trial of 2026-11-13 (Jakob: the table as it is, "men göra det mer naturalistiskt"). The scene's home view with a plain felt
// was given to an image model, which made it a photograph of a wool felt and kept the camera. A tool, removed since, laid a band
// of that picture's felt flat through the film camera (x within ±`x`, from `s0` to `s1` in front of the dealer's edge, metres; the band
// starts in front of the shoe and the hands and is as wide as the frame is at its near end), divided out the light larger than `flat` metres (the lamp's pool, not
// the nap's soft clouds, which are smaller) and scattered pieces of it into a larger tile that repeats; the tile is stored at the
// print's own pixels per metre, so the page draws it as it is. Its colour is the picture's: lighter than the print's green and
// more saturated.
export const RUNWAY_CLOTH = {x: 0.35, s0: 0.19, s1: 0.4, flat: 0.12};
// The cloths made that way, by the word the state key `cloth` holds: the tile, and the name the lab's menu shows. Each has an
// entry under "generated" in material.json and a line here. A new cloth needs the tool that made the tile written
// anew.
const MATERIALS = 'media/materials/';
export const RUNWAY_CLOTHS = {
  'runway': {url: `${MATERIALS}runway_felt-diffuse.webp`, name: 'Runway-filten'},
  'runway-2': {url: `${MATERIALS}runway_felt_2-diffuse.webp`, name: 'Runway-filten 2: tät kamgarnsduk'},
  'runway-3': {url: `${MATERIALS}runway_felt_3-diffuse.webp`, name: 'Runway-filten 3: borstad boj'},
} as const;
export type RunwayCloth = keyof typeof RUNWAY_CLOTHS;
export const isRunwayCloth = (cloth: string | undefined): cloth is RunwayCloth => !!cloth && Object.hasOwn(RUNWAY_CLOTHS, cloth);
// The surfaces "natur", by the word the state key `surface` holds: a hide and a finish for the rail's leather.
// hide: a generated flat picture of leather, its light divided out and made to repeat (by the same removed tool), laid `repeat`
// times each way in the leather's tile, which goes once round the rail's roll (27 cm): the picture then shows about the 15 cm it
// was ordered as, and its grain is about as fine as a real hide's. depth: how deep its grain is taken to be, millimetres from its
// darkest crease to its lightest crown. grain: the size, in tile pixels, below which its brightness is read as relief.
// rough: the roughness of the leather's crowns (its creases are 0.22 duller). coat: a clear finish over it, 0 to 1, as on polished
// leather. folds: how deep, in millimetres, the soft puckers are that run across the roll where the leather is drawn over the
// padding (0: none). light: how much of the room's light the leather takes. duk: the felt is no lit cloth but the cloth as it
// is drawn, in its own even light (as on the painted table), laid over this table: only the rail, the wood and the metal take the
// room's light. (Jakob 2026-11-13: a cloth he liked, over the table that answers to light. Lit by a dim warm room a cloth
// loses its green; drawn as it is, it keeps it.)
// Such a cloth still follows how bright the room is, not its colour (DUK_LIGHT): drawn at one level it sat nearly black under a
// bright rail in a daylight room.
export type Finish = {hide: string; repeat: number; depth: number; grain: number; rough: number; coat: number; folds: number; light: number; duk?: boolean; name: string};
export const NATURES = {
  'natur': {hide: `${MATERIALS}runway_leather-diffuse.webp`, repeat: 2, depth: 0.05, grain: 4, rough: 0.34, coat: 0, folds: 0, light: 1.6, name: 'Naturmaterial: Runway-läder, filt med lyster'},
  'natur-2': {hide: `${MATERIALS}runway_leather-diffuse.webp`, repeat: 2, depth: 0.05, grain: 4, rough: 0.18, coat: 0.9, folds: 0.5, light: 2, name: 'Naturmaterial 2: samma läder, blankt och med veck'},
  'natur-3': {hide: `${MATERIALS}runway_leather_2-diffuse.webp`, repeat: 2, depth: 0.035, grain: 4, rough: 0.2, coat: 0.7, folds: 0.4, light: 1.5, name: 'Naturmaterial 3: slätt polerat läder med veck'},
  'natur-duk': {hide: `${MATERIALS}runway_leather-diffuse.webp`, repeat: 2, depth: 0.05, grain: 4, rough: 0.18, coat: 0.9, folds: 0.5, light: 2, duk: true, name: 'Duken på naturbordet: blankt läder, filten som duk i eget ljus'},
} as const satisfies Record<string, Finish>;
export type Nature = keyof typeof NATURES;
// The cloth of a surface "duk" and the room's light. light: what the room throws on a level table as it is shown (lightFromAbove
// of its panorama, times the exposure it is shown with, times the key roomLight). At `ref`, the Las Vegas room it was judged in, the
// cloth is as it is drawn; in a brighter room it is lifted by the square root of how much brighter, at most to `hi`, and in a
// darker one lowered, at most to `lo`. Only its level: the cloth keeps its own colour in every room.
export const DUK_LIGHT = {ref: 0.046, gamma: 0.5, lo: 0.7, hi: 1.8};
// How many times its print colour a lit cloth's albedo is (the surface photo's cloth, the surfaces "natur"'s wool; the scanned
// felts have theirs in SCANS): set so that under the base light in the salon the felt is about as bright as the painted felt
// (measured in the scene's picture, 2026-12-03). Until then the felt faced down and was lit from below (feltGeometry), at 2.1.
export const LIT_CLOTH = {photo: 0.68, natur: 0.4};
/** How many times its drawn brightness the cloth of a surface "duk" is shown at, for the room's light on the table (DUK_LIGHT); 1 without a room's light. */
export function dukLevel(light?: number): number { return light !== undefined && light > 0 ? Math.min(DUK_LIGHT.hi, Math.max(DUK_LIGHT.lo, (light / DUK_LIGHT.ref) ** DUK_LIGHT.gamma)) : 1; }
/**
 * The light a room throws on a level table: the mean linear luminance of its panorama's upper half (rgba bytes, 2:1, rows from the
 * top), each row weighted by how squarely its light falls on the table and by how much of the sky lies at that height.
 */
export function lightFromAbove(rgba: ArrayLike<number>, width: number, height: number): number {
  const linear = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; let sum = 0, weight = 0;
  for (let y = 0; y < height / 2; y++) { const theta = (y + 0.5) / height * Math.PI, w = Math.cos(theta) * Math.sin(theta);
    for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; sum += w * (0.2126 * linear(rgba[i]) + 0.7152 * linear(rgba[i + 1]) + 0.0722 * linear(rgba[i + 2])); weight += w; } }
  return weight > 0 ? sum / weight : 0;
}
export const isNature = (surface: string | undefined): surface is Nature => !!surface && Object.hasOwn(NATURES, surface);

// ---- the surfaces "skannat" and "skannat-2": materials scanned from real ones ------------------------------------------------------
// The table in photographed (scanned) materials from the free libraries Poly Haven and ambientCG, CC0 (material.json "scanned": each
// map with its source, its licence and its SHA-256). Each surface is one line of SCANS: a felt, a leather, a wood and a metal.
// The felt is laid under the print, which keeps the felt's colour (the panel's felt colour or Runway cloth) and its marks: the
// felt's nap as relief (`relief`, the normal map's strength) and roughness, its fine tone over the print's colour (`tone`, how much
// of it; `luma`: its brightness only, for a cloth whose own colour is not grey), and the soft sheen of a napped cloth at low angles
// in the felt's own colour (`sheen`, `sheenRough`); `specular`: how much plain reflection the fibres give (1 is a smooth dielectric's,
// three.js specularIntensity). The rail is the leather (its colour, grain and roughness) under a clear coat (`coat`, `coatRough`);
// `seams`: the roll's two sewn seams with their stitches laid over the scan (seamLayer), the thread in the colour `seams` gives
// (sRGB). The apron and the foot are the wood under a clear lacquer. The bead along the felt, the foot's metal and the cup holders
// are a brushed metal in brass's colour (`colour`, sRGB), fully metallic (neither library has a brushed brass); `anisotropy`: how
// much more the brushing spreads a highlight across its lines than along them (three.js anisotropy, 0 to 1). (Brass's measured
// reflectance, linear 0.91, 0.78, 0.42, drew the bead as a white line along the felt in the salon: the scene's darker brass is kept.)
// All take the room's light and reflections as the surface photo does (setEnvironment; `light`: how much of the room). `tile`: the
// metres one picture covers, as the library gives it (ambientCG gives none for these, so theirs are read off their grain). `ext`:
// the files' kind.
export type ScanFelt = {id: string; ext: 'jpg' | 'webp'; tile: number; relief: number; tone: number; luma?: boolean; sheen: number; sheenRough: number; sheenLight?: number; specular?: number; albedo: number; light: number};
export type ScanLeather = {id: string; ext: 'jpg' | 'webp'; tile: number; relief: number; coat: number; coatRough: number; seams?: number; light: number};
export type ScanWood = {id: string; ext: 'jpg' | 'webp'; tile: number; relief: number; coat: number; coatRough: number; light: number};
export type ScanMetal = {id: string; ext: 'jpg' | 'webp'; tile: number; colour: number; relief: number; rough: number; anisotropy?: number; light: number};
export type Scan = {name: string; felt: ScanFelt; leather: ScanLeather; wood: ScanWood; brass: ScanMetal};
export const SCANS = {
  // the first (2026-12-03): a grey craft felt, a dark pebbled leather, Poly Haven's dark wood and a brushed steel in brass's colour
  'skannat': {name: 'Skannat material',
    felt: {id: 'fabric034', ext: 'jpg', tile: 0.3, relief: 0.6, tone: 0.55, sheen: 0.9, sheenRough: 0.5, sheenLight: 0.18, specular: 0.25, albedo: 0.6, light: 0.6},
    leather: {id: 'leather021', ext: 'jpg', tile: 0.25, relief: 0.8, coat: 0.25, coatRough: 0.35, light: 2.4},
    wood: {id: 'dark_wood', ext: 'webp', tile: 2, relief: 0.5, coat: 0.85, coatRough: 0.1, light: 1.4},
    brass: {id: 'metal009', ext: 'jpg', tile: 0.3, colour: 0xd8b46c, relief: 0.35, rough: 0.9, light: 1.5}},
  // the second (2026-12-03, after the painted table Jakob liked, filmen/MALAT-RUM.md): a felted wool scanned from several angles
  // (Poly Haven's caban, the dense even nap of a baize), a chestnut upholstery leather with its pebbled full grain (Poly Haven's
  // leather_red_02, semi-gloss) and the roll's seams stitched in a light tan thread (as on the painted table), the dark mahogany
  // under a clear lacquer, and the brushed brass with its highlight drawn out across the brushing.
  'skannat-2': {name: 'Skannat material 2: ullfilt, narvläder med söm, lackat trä',
    felt: {id: 'caban', ext: 'webp', tile: 0.274, relief: 0.8, tone: 0.5, luma: true, sheen: 0.6, sheenRough: 0.4, sheenLight: 0.18, specular: 0.25, albedo: 0.7, light: 0.6},
    leather: {id: 'leather_red_02', ext: 'webp', tile: 0.6, relief: 1.2, coat: 0.2, coatRough: 0.35, seams: 0xc4a480, light: 2},
    wood: {id: 'dark_wood', ext: 'webp', tile: 2, relief: 0.8, coat: 1, coatRough: 0.06, light: 1.4},
    brass: {id: 'metal009', ext: 'jpg', tile: 0.3, colour: 0xd8b46c, relief: 0.3, rough: 1, anisotropy: 0.5, light: 1.2}},
} as const satisfies Record<string, Scan>;
export type ScanSurface = keyof typeof SCANS;
export const isScan = (surface: string | undefined): surface is ScanSurface => !!surface && Object.hasOwn(SCANS, surface);
export type ScannedMap = 'diffuse' | 'nor_gl' | 'rough';
export const SCANNED_MAPS: readonly ScannedMap[] = ['diffuse', 'nor_gl', 'rough'];
/** The file of one map of a scanned material, from the page's folder (scenen/media/materials/<id>-<map>.<ext>). */
export const scannedMap = (part: {id: string; ext: string}, map: ScannedMap) => `${MATERIALS}${part.id}-${map}.${part.ext}`;
/** The mean colour of a picture, linear (the picture read small): what a map's tone is divided by, so that it changes no colour on average. */
function meanLinear(image: CanvasImageSource): T.Vector3 {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', {willReadFrequently: true})!; g.drawImage(image, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data, sum = [0, 0, 0], linear = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += linear(d[i + k]);
  return new T.Vector3(...sum.map(s => Math.max(1e-3, s / 256)));
}
/**
 * The soft puckers across the rail's roll, as a depth from 0 to 1 at a point of the leather's tile (u along the rail, v round the
 * roll, both 0 to 1 and repeating in u): five shallow valleys per tile, unevenly spaced, each wandering a little as it goes
 * round, deepest on the roll's inner shoulder (v `shoulder`) where the leather is drawn tight and fading toward the underside.
 */
export function foldDepth(u: number, v: number, shoulder: number): number {
  const reach = 0.3 + 0.7 * Math.exp(-(((v - shoulder) / 0.22) ** 2)); let deep = 0;
  for (const [at, wide, sway, phase] of FOLDS) { let d = Math.abs(u - at - sway * Math.sin(2 * Math.PI * (v + phase))) % 1; if (d > 0.5) d = 1 - d; deep = Math.max(deep, Math.exp(-((d / wide) ** 2))); }
  return reach * deep;
}
const FOLDS = [[0.07, 0.013, 0.012, 0.1], [0.24, 0.017, 0.016, 0.55], [0.46, 0.012, 0.01, 0.3], [0.63, 0.018, 0.014, 0.8], [0.86, 0.014, 0.012, 0.45]]; // where along the tile, how wide, how far it wanders, where in its wander it starts
/**
 * The relief of a square photographed surface read from its brightness: each pixel's brightness less the mean within `radius`
 * pixels round it (the picture repeats, so the mean wraps), over 2.5 standard deviations and held within -1 to 1. Creases and
 * pores are darker than what lies round them and come out low; an even light or a slow change of tone comes out as nothing.
 */
export function reliefOf(rgba: ArrayLike<number>, size: number, radius: number): Float32Array {
  const lum = new Float32Array(size * size); for (let i = 0; i < lum.length; i++) lum[i] = 0.2126 * rgba[4 * i] + 0.7152 * rgba[4 * i + 1] + 0.0722 * rgba[4 * i + 2];
  const blur = (from: Float32Array, alongX: boolean) => { const out = new Float32Array(from.length), at = (line: number, t: number) => { const c = ((t % size) + size) % size; return from[alongX ? line * size + c : c * size + line]; };
    for (let line = 0; line < size; line++) { let sum = 0; for (let t = -radius; t <= radius; t++) sum += at(line, t);
      for (let t = 0; t < size; t++) { out[alongX ? line * size + t : t * size + line] = sum / (2 * radius + 1); sum += at(line, t + radius + 1) - at(line, t - radius); } }
    return out; };
  const low = blur(blur(lum, true), false), out = new Float32Array(lum.length); let sq = 0;
  for (let i = 0; i < out.length; i++) { out[i] = lum[i] - low[i]; sq += out[i] * out[i]; }
  const span = 2.5 * Math.sqrt(sq / out.length) || 1; for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] / span));
  return out;
}

// ---- a lamp above the dealer ------------------------------------------------------------------------------------------------------
// The light on the table can come partly from a lamp hanging above the dealer instead of evenly from the room: a point in the room
// (dealer metres: x across, y above the felt, s from the dealer's edge), aimed down at the felt toward the players, with the cone
// of a three.js spot of that angle and penumbra 1, and light that falls off with the square of the distance and the cosine to the
// felt's normal. `strength` is the share of the table's light that comes from it: 0 is the table as it was, 1 all from the lamp.
// Where the dealer's hands rest (x 0, s 0) the table stays as it was; away from there it darkens as the lamp's light falls off.
export const LAMP = {x: 0, y: 0.9, s: -0.15, aim: 0.3, angle: 70 * Math.PI / 180};
const lampIrradiance = (p: number[], at: number[], axis: number[], cone: number) => {
  const l = [at[0] - p[0], at[1] - p[1], at[2] - p[2]], d2 = l[0] * l[0] + l[1] * l[1] + l[2] * l[2], d = Math.sqrt(d2), c = -(l[0] * axis[0] + l[1] * axis[1] + l[2] * axis[2]) / d;
  const t = Math.min(1, Math.max(0, (c - cone) / (1 - cone))); return Math.max(l[1], 0) / d / d2 * t * t * (3 - 2 * t);
};
const LAMP_AXIS = (() => { const v = [0, -LAMP.y, LAMP.aim - LAMP.s], l = Math.hypot(v[0], v[1], v[2]); return v.map(c => c / l); })();
// The lamp's share of the light on the felt, as the factor the table's colour is multiplied by, in the table's shaders, in
// world coordinates.
const LAMP_GLSL = `uniform vec3 lampAt, lampAxis; uniform float lampCone, lampRef, lampOn; varying vec3 vLampAt;
float lampLight(vec3 p){
  if (lampOn <= 0.) return 1.;
  vec3 l = lampAt - p; float d2 = dot(l, l), d = sqrt(d2);
  return 1. - lampOn + lampOn * min(1., max(l.y, 0.) / d / d2 * smoothstep(lampCone, 1., dot(-l / d, lampAxis)) * lampRef);
}`;
// What the table stands on: heights above the felt (floor, the underside of the top, where the rail's apron ends) and where the
// two legs stand (legX from the middle, legZ from the dealer's edge toward the players), dealer metres. Ours: no film shows them;
// the floor is the live table's (LIVE.floor, slutlett), and the built rooms stand on it (rum.ts FLOOR).
export const BASE = {floor: -LIVE.floor.feltOverFloor, under: -0.15, legX: 0.58, legZ: 0.25, rail: -0.72};
// The felt image covers width x depth metres and starts `back` behind the dealer edge, its pixels square: from 2026-12-02 it
// reaches back over the shelf behind the edge at the dealer's right (shelfPlan), whose floor is the felt going on.
export const PRINT = {width: 2.8, depth: 2340 / (4096 / 2.8), back: 0.3, pxW: 4096, pxH: 2340};
export const FELT_PX_PER_M = PRINT.pxW / PRINT.width; // what a cloth tile is stored at, to be drawn into the felt image as it is
const GOLD = '#d8b665';
// The print, real metres: a card's length, how far the logo's middle lies past the near edge of the dealer's cards,
// the logo's and the text's letter heights, and how far past the arc the text's middle lies.
const REAL_PRINT = {card: 0.088, logoClear: 0.022, logo: 0.03, text: 0.02, textClear: 0.022};

// ---- the rail's cross-sections, dealer metres: [out from the felt edge, height above the felt] ------------------------------------
// `shade(v)` is how open a point of the section is (1) or how deep in a crease (toward 0), with v the fraction of the way round it.
// It goes into texture data, not vertex colours: textures stay in range where the GPU extrapolates at silhouettes, colours do not.
export type Section = {points: number[][]; v: number[]; length: number; shade: (v: number) => number};
export function section(points: number[][], shade: (o: number, y: number) => number): Section {
  const d = [0]; for (let i = 1; i < points.length; i++) d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = d[d.length - 1], v = d.map(x => x / length);
  return {points, v, length, shade: (at: number) => { let i = 1; while (i < v.length - 1 && v[i] < at) i++; const f = Math.min(1, Math.max(0, (at - v[i - 1]) / (v[i] - v[i - 1] || 1)));
    return shade(points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f); }};
}
// The leather roll: the live table's (LIVE.rail in standarden/table-live.ts, measured on the film), two half ellipses round CORE: the roll's
// middle width/2 out from the felt edge at the felt's level, rising `above` over the felt and turning in `below` under it, with a
// shallow groove on each shoulder where the top panel is sewn to the sides. Sampled densely at the seams and sparsely on the underside
// that nothing sees. The points run from the middle of the underside up the inner face, over the top and back round, so the faces
// point outward; the shade darkens the crease at the felt and the underside of its outer side, over the apron.
const RL = LIVE.rail, CORE = [RL.width / 2, 0], SEAMS = [2.3, 0.84]; // seam angles round the core, radians from the outward side
export const RAIL = {centre: CORE[0], top: CORE[1] + RL.above}; // the middle of the roll's top: out from the felt edge, and above the felt (for what is set into the rail, mugghallare.ts)
const ROLL = (() => {
  const at = (q: number) => { const c = Math.cos(q), s = Math.sin(q), x = RL.width / 2 * c, y = (s > 0 ? RL.above : RL.below) * s;
    const dent = SEAMS.reduce((sum, m) => sum + Math.exp(-(((q - m) / 0.075) ** 2)), 0), f = 1 - 0.001 * dent / Math.hypot(x, y); return [CORE[0] + x * f, CORE[1] + y * f]; };
  const F = 2880, fine: number[][] = [], length = [0], weight = [0];
  for (let i = 0; i <= F; i++) { const q = 1.5 * Math.PI - 2 * Math.PI * i / F; fine.push(at(q)); if (!i) continue;
    const step = Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]), seam = SEAMS.reduce((sum, m) => sum + Math.exp(-(((q - m) / 0.12) ** 2)), 0);
    length.push(length[i - 1] + step); weight.push(weight[i - 1] + step * (Math.sin(q) < -0.75 ? 0.2 : 1 + 3 * seam)); }
  const count = 46, points: number[][] = []; let i = 0;
  for (let n = 0; n < count; n++) { const goal = weight[F] * n / (count - 1); while (i < F - 1 && weight[i + 1] < goal) i++; const f = Math.min(1, Math.max(0, (goal - weight[i]) / (weight[i + 1] - weight[i])));
    points.push([fine[i][0] + (fine[i + 1][0] - fine[i][0]) * f, fine[i][1] + (fine[i + 1][1] - fine[i][1]) * f]); }
  const seamV = SEAMS.map(m => length[Math.round((1.5 * Math.PI - m) / (2 * Math.PI) * F)] / length[F]);
  const shade = (o: number, y: number) => (1 - 0.62 * Math.exp(-Math.hypot(o - 0.002, y) / 0.006)) * (1 - 0.55 * Math.exp(-Math.hypot(o - (RL.width - 0.004), y + 0.7 * RL.below) / 0.006)) * (y < CORE[1] - 0.7 * RL.below ? 0.6 : 1);
  return {...section(points, shade), seams: seamV.map((v, s) => ({v, toward: s ? -1 : 1}))}; // `toward`: direction of v from the seam to the crown
})();
// A half-round brass bead along the felt edge, in the roll's inner foot and 5 mm over the felt, so no gap shows where they meet.
const BEAD = section([[-0.0022, -0.003], [-0.0022, 0.0008], [-0.0012, 0.0032], [0.0008, 0.0047], [0.0035, 0.0053], [0.0062, 0.0046], [0.0082, 0.0028], [0.0092, 0], [0.0092, -0.004]], o => 1 - 0.5 * Math.max(0, Math.min(1, (o - 0.004) / 0.005)));
// The apron: a straight lacquered face 2 mm in under the roll's outer side (RL.width out), with a rounded lower edge. Its top rises
// into the roll, so nothing under the roll faces up into the light; it sits in the roll's shade.
const APRON = section([[-0.006, -0.002], [-0.003, -0.01], [-0.002, -0.03], [-0.002, -0.075], [-0.002, -0.118], [-0.0027, -0.126], [-0.006, -0.1305], [-0.014, -0.133], [-0.052, -0.15]].map(([o, y]) => [RL.width + o, y]),
  (o, y) => (0.28 + 0.72 * Math.min(1, Math.max(0, (-RL.below - 0.001 - y) / 0.034))) * (y < -0.128 ? 0.7 : 1));

// The length of the felt's edge from t0 to t1, in eight straight pieces (as sweep sums it, and ringAlong after it).
const edgeLength = (o: Oval, t0: number, t1: number) => { let sum = 0;
  for (let k = 0; k < 8; k++) { const p = edgeAt(o, t0 + (t1 - t0) * k / 8), q = edgeAt(o, t0 + (t1 - t0) * (k + 1) / 8); sum += Math.hypot(q.x - p.x, q.s - p.s); }
  return sum; };
// Sweeps a section along the players' arc. Each ring sits at the felt-edge point P(t) (edgeAt) and the section's `out` runs along the
// edge's true outward normal, so the rail keeps its width round the tight ends. `cap` rounds the two ends off past the dealer's edge:
// the section shrinks toward `core` while it moves `length` on; 'mitre' ends the arc in the corner where the same section goes on
// straight along the dealer's edge (alongEdge): its two end rings lie on the corner's bisector (mitre), as the Blender build joins
// them (dockan/bygge/bygg_bord.py _svep). u runs along the arc in tiles of `tile` metres (the length along that line of the section,
// so the grain does not stretch round the ends); v runs once round the section, 0 to 1, so textures can follow it.
type Cap = {length: number; core: number[]; steps: number};
/** The outward direction of a ring in a corner between two straight runs whose outward normals are n1 and n2 (x, s): along their bisector, long enough that the section keeps its width on both. */
export const mitre = (n1: number[], n2: number[]) => { const mx = n1[0] + n2[0], ms = n1[1] + n2[1], l = Math.hypot(mx, ms) || 1, k = 1 / Math.max(0.3, (mx * n1[0] + ms * n1[1]) / l); return [mx / l * k, ms / l * k]; };
/** Outward from the felt along the dealer's edge: toward the dealer (s falls). */
const BEHIND = [0, -1];
export function sweep(sec: Section, rings: number, tile: number, ending: Cap | 'mitre' | null, size: TableSize = 1) {
  const ends = ending === 'mitre', cap = ending === 'mitre' ? null : ending;
  const edge = sized(size), M = sec.points.length, K = cap ? cap.steps : 0, position: number[] = [], uv: number[] = [], index: number[] = [];
  const list: {t: number; push: number; shrink: number}[] = [];
  for (let k = K; k >= 1; k--) list.push({t: 0, push: cap!.length * Math.sin(k / K * Math.PI / 2), shrink: Math.cos(k / K * Math.PI / 2)});
  for (let i = 0; i <= rings; i++) list.push({t: Math.PI * i / rings, push: 0, shrink: 1});
  for (let k = 1; k <= K; k++) list.push({t: Math.PI, push: cap!.length * Math.sin(k / K * Math.PI / 2), shrink: Math.cos(k / K * Math.PI / 2)});
  let along = 0, last = 0;
  for (const ring of list) {
    if (ring.t > last) along += edgeLength(edge, last, ring.t);
    last = ring.t;
    const at = edgeAt(edge, ring.t), corner = ends && (ring === list[0] || ring === list[list.length - 1]), [nx, nz] = corner ? mitre([at.nx, at.ns], BEHIND) : [at.nx, at.ns];
    const phi = Math.atan2(at.ns, at.nx), past = ring.t < 1 ? -ring.push : ring.push;
    for (let j = 0; j < M; j++) {
      let [o, y] = sec.points[j]; if (cap) { o = cap.core[0] + (o - cap.core[0]) * ring.shrink; y = cap.core[1] + (y - cap.core[1]) * ring.shrink; }
      position.push(at.x + o * nx, y, at.s + o * nz - ring.push); uv.push((along + o * phi + past) / tile, sec.v[j]);
    }
  }
  for (let r = 0; r < list.length - 1; r++) for (let j = 0; j < M - 1; j++) { const q = r * M + j; index.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); }
  const geometry = tube(sec, position, uv, index, list.length);
  if (cap) { const normal = geometry.getAttribute('normal') as T.BufferAttribute; for (const r of [0, list.length - 1]) for (let j = 0; j < M; j++) normal.setXYZ(r * M + j, 0, 0, -1); } // the tips of the rounded ends
  return geometry;
}
/** A swept section's mesh from its rings (`count` of them, the section's points each): normals from its faces, joined where a closed section meets itself. */
function tube(sec: Section, position: number[], uv: number[], index: number[], count: number) {
  const M = sec.points.length, geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index); geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal') as T.BufferAttribute, [first, end] = [sec.points[0], sec.points[M - 1]];
  if (Math.hypot(first[0] - end[0], first[1] - end[1]) < 1e-6) for (let r = 0; r < count; r++) { // a closed section: join the normals where it meets itself
    const p = r * M, q = p + M - 1, x = normal.getX(p) + normal.getX(q), y = normal.getY(p) + normal.getY(q), z = normal.getZ(p) + normal.getZ(q), l = Math.hypot(x, y, z) || 1;
    normal.setXYZ(p, x / l, y / l, z / l); normal.setXYZ(q, x / l, y / l, z / l); }
  return geometry;
}
/**
 * Sweeps a section along straight runs through the points of `path` (x, s; the section's inner foot), its `out` toward the side
 * where the runs' outward normals point (on the right of the way, seen from above with s toward the players, as on the arc):
 * in each corner along the bisector (mitre). `first`, `last`: the outward direction of the end rings where another run meets
 * them (a mitre of their own), else the run's normal. u runs along the way in tiles of `tile` metres, v once round the section.
 */
export function sweepAlong(sec: Section, path: number[][], tile: number, first?: number[], last?: number[]) {
  const M = sec.points.length, n = path.length, position: number[] = [], uv: number[] = [], index: number[] = [];
  const normals = path.slice(1).map((p, i) => { const dx = p[0] - path[i][0], ds = p[1] - path[i][1], l = Math.hypot(dx, ds) || 1; return [ds / l, -dx / l]; });
  let along = 0;
  for (let i = 0; i < n; i++) {
    if (i) along += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    const out = i === 0 ? first ?? normals[0] : i === n - 1 ? last ?? normals[n - 2] : mitre(normals[i - 1], normals[i]);
    for (let j = 0; j < M; j++) { const [o, y] = sec.points[j]; position.push(path[i][0] + o * out[0], y, path[i][1] + o * out[1]); uv.push(along / tile, sec.v[j]); }
  }
  for (let r = 0; r < n - 1; r++) for (let j = 0; j < M - 1; j++) { const q = r * M + j; index.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); }
  return tube(sec, position, uv, index, n);
}

// ---- the dealer's side: the roll straight along his edge, and the shelf it frames at his right --------------------------------------
// The live table's roll goes on from the arc's two ends straight along the dealer's edge, behind it (LIVE.rail: "the same round the
// arc and straight along the dealer's edge"), and frames a shallow shelf behind that edge at his right, the picture's left
// (LIVE.shelf), as the Blender build of the doll's table has them (dockan/bygge/bygg_bord.py rail, hylla_matt). In the film of a
// dealer at that table the roll hides his body below its top, and the cut-out film ends there: without the roll the room showed
// through between his shirt and the felt. Seen through the film camera its top lies where the film's does (rad 402 of 720 at the
// table's middle, scenen/tester/bordet.test.ts).
/** The two corners where the arc meets the dealer's edge for a table of `size` (x, s; s = 0), at his right (-x, t = π) and his left (+x, t = 0), and the arc's outward normals there. */
function corners(size: TableSize) { const edge = sized(size), r = edgeAt(edge, Math.PI), l = edgeAt(edge, 0); return {right: [r.x, r.s], left: [l.x, l.s], nRight: [r.nx, r.ns], nLeft: [l.nx, l.ns]}; }
/** A section swept straight along the dealer's edge, behind it, from the arc's end at his right to its end at his left, mitred into the arc's sweep (sweep 'mitre'). */
export const alongEdge = (sec: Section, tile: number, size: TableSize = 1) => { const c = corners(size), N = 16, way = Array.from({length: N + 1}, (_, i) => [c.right[0] + (c.left[0] - c.right[0]) * i / N, 0]);
  return sweepAlong(sec, way, tile, mitre(c.nRight, BEHIND), mitre(c.nLeft, BEHIND)); };
/**
 * The shelf behind the dealer's edge at his right for a table of `size` (x, s): its frame's inner foot, from the middle of the roll
 * along the edge back along the arc's end, across behind and forward again to the roll, so that the frame's right side is the
 * arc's end going straight back and its outer sides lie where LIVE.shelf measures them (left, back); and its floor between them,
 * at the felt's level, from under the roll along the edge to the frame's back (as the Blender build: bygg_bord.py hylla_matt).
 */
export function shelfPlan(size: TableSize = 1) {
  const c = corners(size), w = RL.width, x0 = c.right[0], x1 = LIVE.shelf.left - w, back = LIVE.shelf.back - w;
  return {frame: [[x0, -w / 2], [x0, -back], [x1, -back], [x1, -w / 2]], floor: {x0, x1, s0: -0.9 * w, s1: -back}};
}
/** The shelf's frame: the roll's section 5 % lower, so that where it meets the roll along the edge their surfaces do not mix (bygg_bord.py). */
const FRAME = section(ROLL.points.map(([o, y]) => [o, y * 0.95]), ROLL.shade);
/** The leather roll along the dealer's edge, and the shelf's frame, as build() draws them for a table of `size`. */
export const edgeRollGeometry = (size: TableSize = 1) => alongEdge(ROLL, ROLL.length, size);
export const shelfFrameGeometry = (size: TableSize = 1) => sweepAlong(FRAME, shelfPlan(size).frame, ROLL.length);
// The shelf's floor wears the felt: the felt's print where the floor lies (PRINT reaches back over it), so that the colour, the
// cloth and the surface the panel gives the felt are the floor's too.
export function shelfFloorGeometry(size: TableSize = 1) {
  const {floor: f} = shelfPlan(size), uvOf = (x: number, s: number) => [(x + PRINT.width / 2) / PRINT.width, 1 - (s + PRINT.back) / PRINT.depth];
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([f.x0, 0, f.s0, f.x1, 0, f.s0, f.x1, 0, f.s1, f.x0, 0, f.s1], 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute([...uvOf(f.x0, f.s0), ...uvOf(f.x1, f.s0), ...uvOf(f.x1, f.s1), ...uvOf(f.x0, f.s1)], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]); geometry.computeVertexNormals(); // (faces up: x grows to his left, s toward the players)
  return geometry;
}

// ---- the roll's top, for what is set into the rail ---------------------------------------------------------------------------------
// The cup holders (mugghallare.ts) are built on the roll as build() sweeps it (ROLL_RINGS rings round the arc), so that the
// leather they draw down round each cup meets the roll without a step: the same height, the same normal and the same place in the
// leather's texture.
const ROLL_RINGS = 128;
/** The leather roll round the players' arc, mitred at its two ends into the roll along the dealer's edge (alongEdge), as build() draws it for a table of `size`. */
export const rollGeometry = (size: TableSize = 1) => sweep(ROLL, ROLL_RINGS, ROLL.length, 'mitre', size);
/**
 * The felt as build() lays it for a table of `size`, in the table's own metres: a fan of triangles from a point well inside it
 * over the N + 1 points of its edge (edgeAt), and the triangle along the dealer's edge between the edge's two ends; its texture
 * coordinates are the print's (PRINT). Its triangles face up (wound counter-clockwise seen from above): a lit cloth is drawn from
 * both sides, and three.js turns a face's normal round when its back is seen, so a felt wound the other way was lit from below
 * (nearly black under the room's lamps; found 2026-12-03, scenen/tester/bordet.test.ts).
 */
export function feltGeometry(size: TableSize = 1, N = 96) {
  const edge = sized(size), uvOf = (x: number, s: number) => [(x + PRINT.width / 2) / PRINT.width, 1 - (s + PRINT.back) / PRINT.depth];
  const inside = 0.4 * feltDepth(edge), position = [edge.x, 0, inside], uv = [...uvOf(edge.x, inside)], index: number[] = [];
  for (let i = 0; i <= N; i++) { const at = edgeAt(edge, Math.PI * i / N); position.push(at.x, 0, at.s); uv.push(...uvOf(at.x, at.s)); if (i) index.push(0, i + 1, i); }
  index.push(0, 1, N + 1); // the dealer-side triangle between the two ends of the arc
  const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  return geometry;
}
// The top half of the roll's section, out from the felt edge, with each point's normal as the mesh has it: computeVertexNormals adds
// the faces' normals, each as long as its face is large, so a point's normal is the sum of its two segments' normals, each as long
// as its segment. [out, up].
const ROLL_TOP = ROLL.points.flatMap((p, j, points) => {
  if (p[1] <= CORE[1]) return []; let x = 0, y = 0;
  for (const k of [j - 1, j]) if (k >= 0 && k + 1 < points.length) { x -= points[k + 1][1] - points[k][1]; y += points[k + 1][0] - points[k][0]; }
  const l = Math.hypot(x, y) || 1; return [{o: p[0], y: p[1], v: ROLL.v[j], n: [x / l, y / l]}];
});
// The arc's length at each of the roll's rings for a table's size, summed as sweep sums it.
const RING_ALONG = new Map<string, Float64Array>();
function ringAlong(size: TableSize): Float64Array {
  const edge = sized(size), key = `${edge.x}:${edge.s}:${edge.a}:${edge.b}`; let along = RING_ALONG.get(key); if (along) return along; along = new Float64Array(ROLL_RINGS + 1);
  for (let i = 1; i <= ROLL_RINGS; i++) along[i] = along[i - 1] + edgeLength(edge, Math.PI * (i - 1) / ROLL_RINGS, Math.PI * i / ROLL_RINGS);
  RING_ALONG.set(key, along); return along;
}
/**
 * Where a point of the table's plan (x across, z toward the players, table metres as the table's group has them) lies on the rail's
 * roll for a table of `size`: the t of the felt edge it stands out from (edgeAt; Newton's method from `near`) and how far out along
 * that edge's normal (o); the roll's top there, as the mesh draws it: its height above the felt (y), the leather's texture
 * coordinates (u, v, as sweep gives them) and its normal [x, y, z]. For points over the top half of the roll (o from about 0.005 to
 * the roll's width, RL.width); beyond it the top's last segment goes on.
 */
export function railPoint(x: number, z: number, size: TableSize = 1, near = Math.PI / 2) {
  // Newton's method on the angle round the oval's middle, to where the line from the edge to the point stands square on the edge
  const edge = sized(size), {a, b} = edge, q0 = leaves(edge); let angle = q0 + (Math.PI - 2 * q0) * near / Math.PI;
  for (let i = 0; i < 8; i++) { const c = Math.cos(angle), s = Math.sin(angle), dx = x - edge.x - a * c, dz = z - edge.s - b * s; angle -= (dz * b * c - dx * a * s) / (-(a * a * s * s + b * b * c * c) - dx * a * c - dz * b * s); }
  const t = tOfAngle(edge, angle), at = edgeAt(edge, t), nx = at.nx, nz = at.ns, o = (x - at.x) * nx + (z - at.s) * nz;
  let j = 0; while (j < ROLL_TOP.length - 2 && ROLL_TOP[j + 1].o < o) j++;
  const p = ROLL_TOP[j], q = ROLL_TOP[j + 1], f = (o - p.o) / (q.o - p.o), out = p.n[0] + (q.n[0] - p.n[0]) * f, up = p.n[1] + (q.n[1] - p.n[1]) * f, l = Math.hypot(out, up);
  // u between the two rings round the point, each with its own normal's angle (the o * phi of sweep)
  const along = ringAlong(size), step = Math.PI / ROLL_RINGS, r = Math.min(ROLL_RINGS - 1, Math.max(0, Math.floor(t / step))), g = t / step - r;
  const uAt = (i: number) => { const n = edgeAt(edge, i * step); return (along[i] + o * Math.atan2(n.ns, n.nx)) / ROLL.length; };
  return {t, o, y: p.y + (q.y - p.y) * f, u: uAt(r) + (uAt(r + 1) - uAt(r)) * g, v: p.v + (q.v - p.v) * f, normal: [out / l * nx, up / l, out / l * nz]};
}

// ---- procedural textures, made once per table ------------------------------------------------------------------------------------------
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Value noise with p x p cells that tiles over the unit square.
function tiling(p: number, rand: () => number) {
  const v = Float32Array.from({length: p * p}, rand), at = (i: number, j: number) => v[(j % p) * p + i % p];
  return (x: number, y: number) => { const fx = x * p, fy = y * p, i = Math.floor(fx), j = Math.floor(fy), sx = fx - i, sy = fy - j, ux = sx * sx * (3 - 2 * sx), uy = sy * sy * (3 - 2 * sy);
    return (at(i, j) * (1 - ux) + at(i + 1, j) * ux) * (1 - uy) + (at(i, j + 1) * (1 - ux) + at(i + 1, j + 1) * ux) * uy; };
}
function canvasTexture(image: ImageData, srgb: boolean) {
  const c = document.createElement('canvas'); c.width = image.width; c.height = image.height; c.getContext('2d')!.putImageData(image, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
// Leather for the roll, one tile as many metres square as the section is long, since v runs once round the section and u repeats along
// the arc: pebble grain about 1.3 mm across, a soft colour mottle, and the two seams with a row of slanted stitches beside each at the
// rows where the section puts them. The roughness texture carries the section's crease shade in its red channel for the aoMap.
// `hide`: a photographed hide of the tile's own size, with its finish (NATURES), in place of the drawn pebbles and the drawn
// colour: its colour is the leather's, and its relief (reliefOf) is the grain. The seams and the stitches are drawn on it as on
// the drawn leather, and the finish's puckers (foldDepth) are pressed into it, a little darker where they are deep.
const LEATHER_PX = 1024;
function leatherTextures(sec: Section, seams: {v: number; toward: number}[], hide?: {data: ArrayLike<number>; width: number} & Pick<Finish, 'depth' | 'grain' | 'rough' | 'folds'>) {
  const S = LEATHER_PX, P = 512, size = sec.length, mm = size * 1000 / S, rand = random(5), G = Math.round(size / 0.0026), cell = P / G, jitter = Float32Array.from({length: 2 * G * G}, rand);
  // pebbles (F2 - F1 of a jittered grid, 0 on the creases between them) on a half-size tile that repeats 2 x 2
  const pebbles = new Float32Array(P * P);
  for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
    const gx = x / cell, gy = y / cell, ci = Math.floor(gx), cj = Math.floor(gy); let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = 2 * (((cj + dj + G) % G) * G + (ci + di + G) % G), ex = gx - ci - di - jitter[c], ey = gy - cj - dj - jitter[c + 1], d = ex * ex + ey * ey; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    pebbles[y * P + x] = 1 - Math.exp(-(Math.sqrt(f2) - Math.sqrt(f1)) / 0.15);
  }
  // the seams and the crease shade depend on the row only: a groove with the panels puffed beside it, and a row of stitches toward the crown
  const {pitch, rowHeight, rowGroove, rowStitch, rowShade} = seamRows(sec, seams, S);
  // a soft mottle of the colour, on a quarter-size grid read back bilinearly
  const R = S / 4, tone = new Float32Array(R * R), mottle = tiling(6, rand);
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) tone[j * R + i] = mottle(i / R, j / R);
  const height = new Float32Array(S * S), colour = new ImageData(S, S), rough = new ImageData(S, S), normal = new ImageData(S, S), cd = colour.data, rd = rough.data, nd = normal.data;
  if (hide && hide.width !== S) throw Error(`The hide must be ${S} pixels square, as the leather's tile is.`);
  const grain = hide ? reliefOf(hide.data, S, hide.grain) : null, shoulder = seams[0]?.v ?? 0.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fx = x / 4, fy = y / 4, i = fx | 0, j = fy | 0, sx = fx - i, sy = fy - j, a = j * R + i, b = j * R + (i + 1) % R, c = ((j + 1) % R) * R + i, d = ((j + 1) % R) * R + (i + 1) % R;
    const wa = (1 - sx) * (1 - sy), wb = sx * (1 - sy), wc = (1 - sx) * sy, wd = sx * sy, pebble = grain ? 0.5 + 0.5 * grain[y * S + x] : pebbles[(y % P) * P + x % P];
    const fold = hide?.folds ? foldDepth((x + 0.5) / S, 1 - (y + 0.5) / S, shoulder) : 0;
    const thread = stitch(rowStitch[y], x, pitch, mm), h = (hide ? hide.depth : 0.022) * pebble + rowHeight[y] - (hide?.folds ?? 0) * fold + 0.18 * thread; // millimetres; the grain is kept shallow so it does not streak where the roll is seen edge-on
    height[y * S + x] = h;
    const groove = rowGroove[y], p = 4 * (y * S + x), w = 0.85 * thread;
    if (hide) { // the hide's own colour, darker in the seam's groove and in a pucker; the thread a lighter brown of the same leather
      const f = (1 - 0.3 * groove) * (1 - 0.18 * fold); cd[p] = hide.data[p] * f * (1 - w) + 104 * w; cd[p + 1] = hide.data[p + 1] * f * (1 - w) + 70 * w; cd[p + 2] = hide.data[p + 2] * f * (1 - w) + 50 * w; cd[p + 3] = 255;
      rd[p] = 255 * rowShade[y]; rd[p + 1] = rd[p + 2] = 255 * ((hide.rough + 0.22 * (1 - pebble) + 0.08 * groove) * (1 - thread) + 0.75 * thread); rd[p + 3] = 255; // worn smooth on the crowns, dull in the creases
      continue; }
    const f = (0.86 + 0.14 * pebble) * (1 - 0.3 * groove) * (0.94 + 0.12 * (tone[a] * wa + tone[b] * wb + tone[c] * wc + tone[d] * wd));
    cd[p] = 52 * f * (1 - w) + 80 * w; cd[p + 1] = 21 * f * (1 - w) + 50 * w; cd[p + 2] = 15 * f * (1 - w) + 35 * w; cd[p + 3] = 255;
    rd[p] = 255 * rowShade[y]; rd[p + 1] = rd[p + 2] = 255 * ((0.4 + 0.08 * (1 - pebble) + 0.08 * groove) * (1 - thread) + 0.75 * thread); rd[p + 3] = 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (height[y * S + (x + 1) % S] - height[y * S + (x + S - 1) % S]) / (2 * mm), dy = (height[((y + 1) % S) * S + x] - height[((y + S - 1) % S) * S + x]) / (2 * mm), l = Math.sqrt(dx * dx + dy * dy + 1), p = 4 * (y * S + x);
    nd[p] = 255 * (0.5 - 0.5 * dx / l); nd[p + 1] = 255 * (0.5 + 0.5 * dy / l); nd[p + 2] = 255 * (0.5 + 0.5 / l); nd[p + 3] = 255; // rows run against v
  }
  const roughness = canvasTexture(rough, false), normalMap = canvasTexture(normal, false); normalMap.anisotropy = 1; // seen edge-on the grain fades instead of streaking
  return {map: canvasTexture(colour, true), normalMap, roughnessMap: roughness, aoMap: roughness};
}
/**
 * The roll's seams in the rows of a tile S pixels square (one tile is the section's length both ways, v once round it, rows from
 * v = 1 down): for each row the height the seam gives (millimetres: a groove with the panels puffed beside it), how deep in the
 * groove it is (0 to 1), how far it lies from the row of stitches beside the seam toward the crown (rowStitch, millimetres), and
 * the section's crease shade; `pitch`: pixels from one stitch to the next (5.2 mm), `mm`: millimetres a pixel.
 */
function seamRows(sec: Section, seams: {v: number; toward: number}[], S: number) {
  const size = sec.length, mm = size * 1000 / S, pitch = S / Math.round(size / 0.0052), rowHeight = new Float32Array(S), rowGroove = new Float32Array(S), rowStitch = new Float32Array(S).fill(9), rowShade = new Float32Array(S);
  for (let y = 0; y < S; y++) { rowShade[y] = sec.shade(1 - (y + 0.5) / S); for (const s of seams) {
    const d = (y - (1 - s.v) * S) * mm, e = (y - (1 - s.v - s.toward * 0.0032 / size) * S) * mm, g = Math.exp(-((d / 0.5) ** 2));
    rowGroove[y] = Math.max(rowGroove[y], g); rowHeight[y] += -0.5 * g + 0.12 * Math.exp(-(((Math.abs(d) - 1.6) / 0.9) ** 2)) - 0.04 * Math.exp(-((e / 0.7) ** 2)); if (Math.abs(e) < Math.abs(rowStitch[y])) rowStitch[y] = e;
  } }
  return {pitch, mm, rowHeight, rowGroove, rowStitch, rowShade};
}
/** How much of a stitch's thread covers the pixel x of a row `e` millimetres from the row of stitches (0 to 1; slanted, 0.8 mm wide). */
function stitch(e: number, x: number, pitch: number, mm: number): number {
  if (e <= -0.4 || e >= 0.4) return 0; const phase = ((x + 0.7 * e / mm) % pitch + pitch) % pitch / pitch;
  return phase < 0.72 ? Math.sqrt((1 - (e / 0.4) ** 2) * Math.sin(Math.PI * phase / 0.72)) : 0;
}
/**
 * The roll's two sewn seams and their stitches alone, as a layer over a scanned leather (a leather of SCANS with `seams`): the
 * scan's grain stays its own, and only the seams are drawn, as the drawn leather has them (seamRows, stitch). `relief`: their
 * relief as a tangent-space normal map in the roll's own texture coordinates; `mark`: in red how much a stitch's thread covers,
 * in green how much the groove darkens the leather (1: not at all). Both are data (no colour space), S pixels square, one tile of
 * the roll (ROLL.length metres both ways), as leatherTextures draws its seams.
 */
export function seamLayer(sec: Section, seams: {v: number; toward: number}[], S = LEATHER_PX) {
  const {pitch, mm, rowHeight, rowGroove, rowStitch} = seamRows(sec, seams, S), height = new Float32Array(S * S);
  const picture = () => ({width: S, height: S, data: new Uint8ClampedArray(4 * S * S)}), relief = picture(), mark = picture();
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const thread = stitch(rowStitch[y], x, pitch, mm), p = 4 * (y * S + x);
    height[y * S + x] = rowHeight[y] + 0.18 * thread; mark.data[p] = 255 * 0.85 * thread; mark.data[p + 1] = 255 * (1 - 0.3 * rowGroove[y]); mark.data[p + 2] = 0; mark.data[p + 3] = 255; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (height[y * S + (x + 1) % S] - height[y * S + (x + S - 1) % S]) / (2 * mm), dy = (height[((y + 1) % S) * S + x] - height[((y + S - 1) % S) * S + x]) / (2 * mm), l = Math.sqrt(dx * dx + dy * dy + 1), p = 4 * (y * S + x);
    relief.data[p] = 255 * (0.5 - 0.5 * dx / l); relief.data[p + 1] = 255 * (0.5 + 0.5 * dy / l); relief.data[p + 2] = 255 * (0.5 + 0.5 / l); relief.data[p + 3] = 255; // rows run against v
  }
  if (typeof document === 'undefined') return {relief, mark}; // (in Node, for the tests: the pictures only)
  const reliefMap = canvasTexture(new ImageData(relief.data, S, S), false), markMap = canvasTexture(new ImageData(mark.data, S, S), false); reliefMap.anisotropy = 1;
  return {relief, mark, reliefMap, markMap};
}
/**
 * Lays the roll's seams (seamLayer) over a scanned leather's material: in its own shader the seams' relief is added to the scan's
 * (their slopes summed), the groove darkens the leather's colour, and the thread is drawn over it in its own colour (`thread`,
 * sRGB) and dull. They are read in the mesh's own texture coordinates, which the scan's maps repeat over.
 */
function sewn(material: T.MeshPhysicalMaterial, layer: ReturnType<typeof seamLayer>, thread: number) {
  if (!layer.reliefMap || !layer.markMap) return;
  const uniforms = {seamRelief: {value: layer.reliefMap}, seamMark: {value: layer.markMap}, seamThread: {value: new T.Color(thread)}};
  const before = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vSeamUv;\nvoid main() {\n  vSeamUv = uv;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform sampler2D seamRelief, seamMark; uniform vec3 seamThread; varying vec2 vSeamUv;\nvoid main() {\n  vec4 seamAt = texture2D(seamMark, vSeamUv);')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb * seamAt.g, seamThread, seamAt.r);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, .75, seamAt.r);')
      .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale;\n  { vec3 seamN = texture2D(seamRelief, vSeamUv).xyz * 2. - 1.; mapN = vec3(mapN.xy / max(mapN.z, .05) + seamN.xy / max(seamN.z, .05), 1.); }')); };
  material.customProgramCacheKey = () => `${key()}+seams`; material.needsUpdate = true;
}
// Dark walnut for the apron, 0.6 m along the arc per tile and once round the section: fine grain lines along the arc that waver
// slowly, long streaks and a soft figure.
function walnutTexture() {
  const W = 512, H = 128, rand = random(9), warp = tiling(5, rand), figure = tiling(9, rand), streak = tiling(64, rand), image = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, line = (1 - Math.sin(2 * Math.PI * (v * 38 + 0.7 * warp(u, v)))) / 2, dark = line * line * line * line;
    const f = (0.92 - 0.3 * dark) * (0.86 + 0.24 * figure(u, v)) * (0.93 + 0.12 * streak(u, v * 4 % 1)), p = 4 * (y * W + x);
    image.data[p] = 48 * f; image.data[p + 1] = 26 * f; image.data[p + 2] = 14 * f; image.data[p + 3] = 255;
  }
  return canvasTexture(image, true);
}
// The section's shade alone, as a linear map: the aoMap of the apron, and the map of the brass bead where it tucks under the roll.
function shadeTexture(sec: Section) {
  const H = 64, image = new ImageData(4, H);
  for (let y = 0; y < H; y++) { const s = 255 * sec.shade(1 - (y + 0.5) / H); for (let x = 0; x < 4; x++) image.data.set([s, s, s, 255], 4 * (y * 4 + x)); }
  return canvasTexture(image, false);
}
// What the rail reflects: a dark warm room painted from the salon's layout as seen from the table. The lamp over the table, light slots on
// the back wall and the pillars, downlights in a dark ceiling, a dark carpet. Equirectangular, as three.js reads it: column =
// atan2(z, x) / 2pi + 1/2 (the dealer's side, -z, at a quarter of the width), row 0 straight up.
export function roomReflection() {
  const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, h); for (const [at, color] of [[0, '#241910'], [0.3, '#1d140d'], [0.45, '#33231a'], [0.5, '#2a1c12'], [0.56, '#140d09'], [1, '#060403']] as [number, string][]) sky.addColorStop(at, color);
  g.fillStyle = sky; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  // a soft light at azimuth `az` (degrees of atan2(z, x)) and elevation `el`, `rx` degrees of azimuth wide and `ry` degrees tall
  const glow = (az: number, el: number, rx: number, ry: number, [r, gr, b]: number[], alpha: number) => {
    for (const shift of [-w, 0, w]) { g.save(); g.translate((az / 360 + 0.5) * w + shift, (0.5 - el / 180) * h); g.scale(rx / 360 * w, ry / 180 * h);
      const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1); fill.addColorStop(0, `rgba(${r},${gr},${b},${alpha})`); fill.addColorStop(0.45, `rgba(${r},${gr},${b},${alpha * 0.8})`); fill.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = fill; g.fillRect(-1, -1, 2, 2); g.restore(); }
  };
  const toward = (x: number, y: number, z: number) => [Math.atan2(z - 0.3, x) * 180 / Math.PI, Math.atan2(y, Math.hypot(x, z - 0.3)) * 180 / Math.PI]; // seen from the middle of the felt
  glow(-90, 50, 130, 44, [255, 170, 100], 0.2); glow(-90, 62, 36, 12, [255, 226, 184], 1); glow(-90, 63, 18, 6, [255, 240, 215], 1); // the lamp over the table
  for (const x of [-7.2, -4.4, -1.9, 1.9, 4.4, 7.2]) { const [az] = toward(x, 0, -5.5); glow(az, 8, 2.4, 14, [255, 180, 100], 0.85); }
  for (const [x, z] of [[-3.1, -3.5], [3.1, -3.5], [-6.3, -1.4], [6.3, -1.4], [-6.3, 2.2], [6.3, 2.2]]) { const [az] = toward(x, 0, z); glow(az, 4, 1.6, 12, [255, 170, 90], 0.7); }
  for (let x = -8; x <= 8; x += 2) for (let z = -5; z <= 3; z += 2) { const [az, el] = toward(x, 3.15, z); glow(az, el, 2.6 / Math.max(0.15, Math.cos(el * Math.PI / 180)), 2.6, [255, 236, 200], 0.9); }
  for (const [x, y, z] of [[-2.3, 1.9, -2.9], [2.3, 1.9, -2.9], [-4.9, 1.7, -2.2], [4.9, 1.7, -2.2], [0, 2.3, -4.4]]) { const [az, el] = toward(x, y, z); glow(az, el, 3.5, 3.5, [255, 200, 130], 1); }
  { const [az, el] = toward(-5.9, 0.6, -5.4); glow(az, el, 14, 7, [220, 120, 50], 0.35); } // the bar
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; return t;
}

// spots: the card places, which the print is laid out from (the logo past the dealer's cards, the arc and the text before the seats'
// cards); none of them is drawn. marks: the kinds of print drawn (feltMarks; absent = all).
// size: the table's size (sized); the rail's shadow on the felt follows the felt's edge.
// bets: the bet rings, round the live table's measured bet marks (geometri.ts setupBets).
export type FeltPrint = {spots: Spot[]; logo: string; felt: string; marks?: string; cloth?: TableCloth; size?: TableSize; bets: BetSpot[]};
// What the table offers what is set into its rail (createTable's group.userData.rail): the leather the roll wears, the metal of a
// surface that has its own (the brushed brass of "skannat": its colour, its roughness, and its maps once they are read; null for
// the cup holders' own gold), and follow().
export type RailMetal = {colour: T.Color; roughness: number; maps: Promise<{normalMap: T.Texture; roughnessMap: T.Texture} | null>};
export type RailLink = {leather: T.Material; metal: RailMetal | null; follow(material: T.MeshStandardMaterial, own: number): void};
// `missing`: told the file of a picture of the table that cannot be read (a material map, a hide, a Runway felt), so that the page
// says so; the table then wears what it wore before the picture came (the painted walnut, the drawn leather, the code's felt).
export function createTable(lit: <M extends T.Material>(material: M) => M = m => m, missing: (file: string) => void = () => {}) {
  const canvas = document.createElement('canvas'); canvas.width = PRINT.pxW; canvas.height = PRINT.pxH;
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 16;
  const group = new T.Group(), k = PRINT.pxW / PRINT.width, X = (x: number) => (x + PRINT.width / 2) * k, Y = (s: number) => (s + PRINT.back) * k;
  // The lamp (LAMP) on every surface of the table: its light is worked out per pixel in world coordinates and multiplies the
  // colour before it is encoded, where light acts. At strength 0 the factor is exactly 1 and the table is as it was.
  const lamp = {lampAt: {value: new T.Vector3()}, lampAxis: {value: new T.Vector3(...LAMP_AXIS)}, lampCone: {value: Math.cos(LAMP.angle)}, lampRef: {value: 1}, lampOn: {value: 0}};
  let lampStrength = 0;
  const lamped = <M extends T.Material>(material: M): M => {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
    material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms, renderer: T.WebGLRenderer) => { before.call(material, shader, renderer); Object.assign(shader.uniforms, lamp);
      shader.vertexShader = 'varying vec3 vLampAt;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLampAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      shader.fragmentShader = LAMP_GLSL + '\n' + shader.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb *= lampLight(vLampAt);\n#include <colorspace_fragment>'); };
    material.customProgramCacheKey = () => `${key()}+lamp`; return material;
  };
  const own = <M extends T.Material>(material: M): M => lamped(lit(material));
  // Materials and textures live as long as the table; build() only replaces geometry.
  const room = roomReflection();
  const felt = own(new T.MeshBasicMaterial({map: texture, side: T.DoubleSide}));
  // the same cloth for a surface "duk": its own material, since its level follows the room (setEnvironment) and the painted table's does not
  const dukFelt = own(new T.MeshBasicMaterial({map: texture, side: T.DoubleSide}));
  const leather = own(new T.MeshStandardMaterial({...leatherTextures(ROLL, ROLL.seams), normalScale: new T.Vector2(0.75, 0.75), roughness: 1, metalness: 0, envMap: room, envMapIntensity: 3}));
  const bead = own(new T.MeshStandardMaterial({map: shadeTexture(BEAD), color: 0x9c7a45, roughness: 0.36, metalness: 1, envMap: room, envMapIntensity: 1.1}));
  const walnut = walnutTexture();
  const apron = own(new T.MeshPhysicalMaterial({map: walnut, aoMap: shadeTexture(APRON), roughness: 0.5, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.3, envMap: room, envMapIntensity: 1.5}));
  // The column and its foot keep their first materials (the board that stood along the dealer's edge went 2026-12-02 for the roll there).
  const wood = own(new T.MeshStandardMaterial({color: 0x2a170d, roughness: 0.4, metalness: 0.1, side: T.DoubleSide})), brass = own(new T.MeshStandardMaterial({color: 0xb08a45, roughness: 0.3, metalness: 0.9}));

  // The base of photographed wood (Poly Haven's wood_table, CC0; material.json). The maps are local media, read the
  // first time a base asks for them; until they are there, and where they cannot be read, the base wears the painted walnut.
  const timber = own(new T.MeshStandardMaterial({map: walnut, color: 0xffffff, roughness: 0.5, metalness: 0, envMap: room, envMapIntensity: 1.1}));
  // The skirt in the same wood, lacquered: its grain runs along the arc, and the section's shade keeps the overhang's shadow on it.
  const skirt = own(new T.MeshPhysicalMaterial({map: walnut, aoMap: shadeTexture(APRON), roughness: 0.5, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.25, envMap: room, envMapIntensity: 1.6}));
  const polished = own(new T.MeshStandardMaterial({color: 0xb08a45, roughness: 0.28, metalness: 1, envMap: room, envMapIntensity: 1.5}));
  const shadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, fade = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, 'rgba(0,0,0,.62)'); fade.addColorStop(0.55, 'rgba(0,0,0,.34)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
    return new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, depthWrite: false}); })();
  // The felt as a lit cloth: the same print, and a photographed weave (a denim weave from Poly Haven, CC0, not measured
  // blackjack felt; material.json) read the first time the photographed surface is asked for.
  // The print holds the colours as they should be seen, so as the albedo of a lit cloth it is scaled (LIT_CLOTH): under the scene's
  // lights the cloth then comes out about as bright as the print, and what differs is what the light does to it.
  const cloth = own(new T.MeshStandardMaterial({map: texture, roughness: 1, metalness: 0, side: T.DoubleSide, envMap: room, envMapIntensity: 0.6})); cloth.color.setScalar(LIT_CLOTH.photo);
  let woven = false;
  function weave() {
    if (woven) return; woven = true;
    const loader = new T.TextureLoader(), read = (name: string) => loader.loadAsync(`media/materials/denim_fabric-${name}.webp`).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(16, 8); t.anisotropy = 8; return t; });
    Promise.all([read('nor_gl'), read('rough')]).then(([normalMap, roughnessMap]) => { Object.assign(cloth, {normalMap, roughnessMap}); cloth.normalScale.set(0.6, 0.6); cloth.needsUpdate = true;
      if (wool) { Object.assign(wool, {normalMap, roughnessMap}); wool.needsUpdate = true; } }, () => missing('denim_fabric-*.webp'));
  }
  // A surface "natur" (NATURES), made the first time it is asked for: the felt as the lit cloth with a napped cloth's sheen (a pale
  // green that shows where the felt is seen at a low angle; its weave is laid on more faintly, since a felt has none of its own),
  // and the rail in that surface's hide and finish. Until the hide is read, and where it cannot be, the rail wears the drawn leather.
  // A dark hide with a sheen takes less of the room's light than the drawn leather does, on a smoother surface.
  let wool: T.MeshPhysicalMaterial | null = null; const hides = new Map<Nature, T.MeshStandardMaterial>();
  function natural(nature: Nature) {
    if (!wool) { const felted = wool = own(new T.MeshPhysicalMaterial({map: texture, normalMap: cloth.normalMap, roughnessMap: cloth.roughnessMap, roughness: 1, metalness: 0, side: T.DoubleSide, sheen: 1, sheenRoughness: 0.55, sheenColor: new T.Color(0.42, 0.62, 0.46)}));
      felted.color.setScalar(LIT_CLOTH.natur); felted.normalScale.set(0.3, 0.3); lights.push([felted, 0.6]); setEnvironment(env.map, env.turn, env.strength); }
    let hide = hides.get(nature);
    if (!hide) { const finish: Finish = NATURES[nature], drawn = {map: leather.map, normalMap: leather.normalMap, roughnessMap: leather.roughnessMap, aoMap: leather.aoMap, normalScale: new T.Vector2(0.9, 0.9), roughness: 1, metalness: 0};
      const upholstered = hide = own(finish.coat > 0 ? new T.MeshPhysicalMaterial({...drawn, clearcoat: finish.coat, clearcoatRoughness: 0.16}) : new T.MeshStandardMaterial(drawn));
      hides.set(nature, upholstered); lights.push([upholstered, finish.light]); setEnvironment(env.map, env.turn, env.strength);
      const image = new Image(); image.src = finish.hide;
      image.decode().then(() => { const c = document.createElement('canvas'); c.width = c.height = LEATHER_PX; const g = c.getContext('2d', {willReadFrequently: true})!, cell = LEATHER_PX / finish.repeat; g.imageSmoothingQuality = 'high';
        for (let j = 0; j < finish.repeat; j++) for (let i = 0; i < finish.repeat; i++) g.drawImage(image, i * cell, j * cell, cell, cell);
        Object.assign(upholstered, leatherTextures(ROLL, ROLL.seams, {data: g.getImageData(0, 0, LEATHER_PX, LEATHER_PX).data, width: LEATHER_PX, depth: finish.depth, grain: finish.grain, rough: finish.rough, folds: finish.folds})); upholstered.needsUpdate = true; }, () => missing(finish.hide.slice(MATERIALS.length)));
    }
    return {wool: wool!, hide};
  }
  let asked = false;
  function photographed() {
    if (asked) return; asked = true;
    const loader = new T.TextureLoader(), read = (name: string, colour: boolean) => loader.loadAsync(`media/materials/wood_table-${name}.webp`).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 1.5); t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; return t; });
    Promise.all([read('diffuse', true), read('nor_gl', false), read('rough', false)]).then(([map, normalMap, roughnessMap]) => {
      Object.assign(timber, {map, normalMap, roughnessMap, roughness: 0.85}); timber.color.set(0x9a7052); timber.normalScale.set(0.45, 0.45); timber.needsUpdate = true;
      const along = map.clone(); along.repeat.set(1, 0.4); along.needsUpdate = true; skirt.map = along; skirt.color.set(0xa67a58); skirt.needsUpdate = true; }, () => missing('wood_table-*.webp'));
  }

  // A surface of SCANS ("skannat", "skannat-2"), made the first time it is asked for. Each material wears what the table wore before
  // (the print as a lit cloth, the drawn leather, the painted walnut, plain brass) until its maps are read, and keeps it where they
  // cannot be.
  type Scanned = {felt: T.MeshPhysicalMaterial; sheenLight: number; leather: T.MeshPhysicalMaterial; apron: T.MeshPhysicalMaterial; foot: T.MeshPhysicalMaterial; brass: T.MeshStandardMaterial; bead: T.MeshStandardMaterial; metal: RailMetal};
  const scans = new Map<ScanSurface, Scanned>();
  let seams: ReturnType<typeof seamLayer> | null = null; // the roll's seams over a scanned leather, drawn once
  function scanned(surface: ScanSurface): Scanned {
    const made = scans.get(surface); if (made) return made;
    const S: Scan = SCANS[surface], loader = new T.TextureLoader();
    const read = (part: {id: string; ext: string}) => Promise.all(SCANNED_MAPS.map(map => loader.loadAsync(scannedMap(part, map)).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (map === 'diffuse') t.colorSpace = T.SRGBColorSpace; return t; })))
      .catch(() => { missing(`${part.id}-*.${part.ext}`); return null; });
    // the maps laid `u` by `v` times over a mesh's texture coordinates, its relief `relief` strong (and its colour, unless `colour` is false)
    const tiled = (t: T.Texture, u: number, v: number) => { const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; return c; };
    const wear = (m: T.MeshStandardMaterial, maps: T.Texture[], u: number, v: number, relief: number, colour = true) => { const [map, normalMap, roughnessMap] = maps.map(t => tiled(t, u, v));
      Object.assign(m, {normalMap, roughnessMap, roughness: 1}); if (colour) { m.map = map; m.color.setScalar(1); } m.normalScale.set(relief, relief); m.needsUpdate = true; };
    // the felt: the print as a lit cloth with a napped cloth's sheen, and the scanned felt's nap and tone under it (the felt's colour
    // map divided by its mean, laid as its relief is, vNormalMapUv; with `luma` only its brightness)
    const felt = own(new T.MeshPhysicalMaterial({map: texture, roughness: 1, metalness: 0, side: T.DoubleSide, sheen: S.felt.sheen, sheenRoughness: S.felt.sheenRough, specularIntensity: S.felt.specular ?? 1}));
    felt.color.setScalar(S.felt.albedo);
    const feltTone = {feltTone: {value: null as T.Texture | null}, feltToneGain: {value: new T.Vector3(1, 1, 1)}, feltToneOn: {value: 0}, feltToneLuma: {value: S.felt.luma ? 1 : 0}};
    { const before = felt.onBeforeCompile, key = felt.customProgramCacheKey.bind(felt);
      felt.onBeforeCompile = (shader, renderer) => { before.call(felt, shader, renderer); Object.assign(shader.uniforms, feltTone);
        shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform sampler2D feltTone; uniform vec3 feltToneGain; uniform float feltToneOn, feltToneLuma;\nvoid main() {')
          .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_NORMALMAP\n  if (feltToneOn > 0.) { vec3 tone = texture2D(feltTone, vNormalMapUv).rgb * feltToneGain; tone = mix(tone, vec3(dot(tone, vec3(.2126, .7152, .0722))), feltToneLuma);\n    diffuseColor.rgb *= mix(vec3(1.), tone, feltToneOn); }\n#endif'); };
      felt.customProgramCacheKey = () => `${key()}+felt-tone`; }
    const leatherScan = own(new T.MeshPhysicalMaterial({map: leather.map, normalMap: leather.normalMap, roughnessMap: leather.roughnessMap, aoMap: leather.aoMap, normalScale: new T.Vector2(0.75, 0.75), roughness: 1, metalness: 0, clearcoat: S.leather.coat, clearcoatRoughness: S.leather.coatRough}));
    const lacquer = {roughness: 0.5, metalness: 0, clearcoat: S.wood.coat, clearcoatRoughness: S.wood.coatRough};
    const apronScan = own(new T.MeshPhysicalMaterial({map: walnut, aoMap: shadeTexture(APRON), ...lacquer})), footScan = own(new T.MeshPhysicalMaterial({map: walnut, side: T.DoubleSide, ...lacquer}));
    const brassColour = new T.Color(S.brass.colour);
    // a brushed metal spreads a highlight across its lines (the brushing runs along u: the anisotropy's direction is v, π/2 from it)
    const metalOf = (extra: T.MeshStandardMaterialParameters) => S.brass.anisotropy ? new T.MeshPhysicalMaterial({...extra, anisotropy: S.brass.anisotropy, anisotropyRotation: Math.PI / 2}) : new T.MeshStandardMaterial(extra);
    const brassScan = own(metalOf({color: brassColour, roughness: 0.3, metalness: 1})), beadScan = own(metalOf({color: brassColour, aoMap: shadeTexture(BEAD), roughness: 0.3, metalness: 1}));
    lights.push([felt, S.felt.light], [leatherScan, S.leather.light], [apronScan, S.wood.light], [footScan, S.wood.light], [brassScan, S.brass.light], [beadScan, S.brass.light]); setEnvironment(env.map, env.turn, env.strength, env.light);
    // (the felt's texture coordinates are the print's, PRINT metres; the roll's run ROLL.length metres a unit both ways; the apron's 0.6 m
    // along and once round its section; the foot's about a metre; the bead's 1 m along and once round its section)
    read(S.felt).then(maps => { if (!maps) return; const [tone, normalMap, roughnessMap] = maps.map(t => tiled(t, PRINT.width / S.felt.tile, PRINT.depth / S.felt.tile));
      Object.assign(felt, {normalMap, roughnessMap}); felt.normalScale.set(S.felt.relief, S.felt.relief); felt.needsUpdate = true;
      const mean = meanLinear(tone.image as CanvasImageSource); feltTone.feltTone.value = tone; feltTone.feltToneGain.value.set(1 / mean.x, 1 / mean.y, 1 / mean.z); feltTone.feltToneOn.value = S.felt.tone; });
    if (S.leather.seams !== undefined) { seams ??= seamLayer(ROLL, ROLL.seams); sewn(leatherScan, seams, S.leather.seams); }
    read(S.leather).then(maps => { if (maps) wear(leatherScan, maps, ROLL.length / S.leather.tile, ROLL.length / S.leather.tile, S.leather.relief); });
    read(S.wood).then(maps => { if (!maps) return; wear(apronScan, maps, 0.6 / S.wood.tile, APRON.length / S.wood.tile, S.wood.relief); wear(footScan, maps, 1 / S.wood.tile, 1 / S.wood.tile, S.wood.relief); });
    const brassMaps = read(S.brass).then(maps => { if (!maps) return null;
      // the metal's own colour map, divided by its mean, gives the brushed streaks in brass's colour
      const mean = meanLinear(maps[0].image as CanvasImageSource), colour = brassColour.clone().multiply(new T.Color(1 / mean.x, 1 / mean.y, 1 / mean.z));
      wear(brassScan, maps, 4, 1, S.brass.relief); wear(beadScan, maps, 1 / S.brass.tile, BEAD.length / S.brass.tile, S.brass.relief);
      for (const m of [brassScan, beadScan]) { m.color.copy(colour); m.roughness = S.brass.rough; }
      return {normalMap: tiled(maps[1], 0.2, 0.2), roughnessMap: tiled(maps[2], 0.2, 0.2)}; });
    const scan: Scanned = {felt, sheenLight: S.felt.sheenLight ?? 0.5, leather: leatherScan, apron: apronScan, foot: footScan, brass: brassScan, bead: beadScan, metal: {colour: brassColour, roughness: S.brass.rough * 0.5, maps: brassMaps}};
    scans.set(surface, scan);
    if (lastPrint) sheenOf(lastPrint);
    return scan;
  }
  /** The felt's sheen in its own colour: the panel's felt colour (or the Runway cloths' green), pale. */
  function sheenOf(print: FeltPrint) {
    const hsl = {h: 0, s: 0, l: 0}; new T.Color((FELTS[isRunwayCloth(print.cloth) ? 'green' : print.felt] ?? FELTS.green)[0]).getHSL(hsl);
    for (const scan of scans.values()) scan.felt.sheenColor.setHSL(hsl.h, Math.min(0.45, hsl.s), scan.sheenLight);
  }

  // A generated photograph's felt (RUNWAY_CLOTHS): a finished tile at the print's own pixels per metre, read the first time the
  // cloth is asked for; until it is there, or where it cannot be read, the felt keeps its print colour.
  let lastPrint: FeltPrint | null = null;
  const runwayTiles = new Map<RunwayCloth, CanvasPattern | null>();
  function runwayPattern(g: CanvasRenderingContext2D, which: RunwayCloth): CanvasPattern | null {
    if (!runwayTiles.has(which)) { runwayTiles.set(which, null); const image = new Image(); image.src = RUNWAY_CLOTHS[which].url;
      image.decode().then(() => { runwayTiles.set(which, g.createPattern(image, 'repeat')); if (lastPrint?.cloth === which) draw(lastPrint); }, () => missing(RUNWAY_CLOTHS[which].url.slice(MATERIALS.length))); }
    return runwayTiles.get(which) ?? null;
  }

  function draw(print: FeltPrint) {
    lastPrint = print; sheenOf(print);
    const g = canvas.getContext('2d')!, [light, dark] = FELTS[print.felt] ?? FELTS.green, on = feltMarks(print.marks);
    const weave = isRunwayCloth(print.cloth) ? runwayPattern(g, print.cloth) : null;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (weave) { g.fillStyle = weave; g.fillRect(0, 0, PRINT.pxW, PRINT.pxH); }
    else {
      g.fillStyle = dark; g.fillRect(0, 0, PRINT.pxW, PRINT.pxH);
      const pool = g.createRadialGradient(X(0), Y(0.3), 40, X(0), Y(0.3), 1.25 * k); pool.addColorStop(0, light); pool.addColorStop(1, dark); g.fillStyle = pool; g.fillRect(0, 0, PRINT.pxW, PRINT.pxH);
      let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.globalAlpha = 0.05; for (let i = 0; i < 70000; i++) { g.fillStyle = random() > 0.5 ? '#fff' : '#000'; g.fillRect(random() * PRINT.pxW, random() * PRINT.pxH, 2, 2); } g.globalAlpha = 1;
    }
    // dealer-side trim: the film's body ends exactly at s = 0
    // (a strip at the edge only: the print behind the edge under the roll goes on as the shelf's floor)
    if (on.has('trim')) { g.fillStyle = '#17110c'; g.fillRect(0, Y(-0.02), PRINT.pxW, Y(0.016) - Y(-0.02)); g.fillStyle = GOLD; g.globalAlpha = 0.55; g.fillRect(0, Y(0.016), PRINT.pxW, 3); g.globalAlpha = 1; }
    // the rail's soft shadow on the felt along the arc: a dark band just outside the felt edge, blurred inward and clipped to the felt
    const edge = sized(print.size);
    g.save(); g.beginPath(); g.ellipse(X(edge.x), Y(edge.s), edge.a * k, edge.b * k, 0, 0, 2 * Math.PI); g.clip();
    for (const [width, blur, alpha] of [[0.04, 0.016, 0.55], [0.01, 0.0035, 0.65]]) { g.filter = `blur(${Math.round(blur * k)}px)`; g.strokeStyle = `rgba(3,2,1,${alpha})`; g.lineWidth = 2 * width * k;
      g.beginPath(); g.ellipse(X(edge.x), Y(edge.s), (edge.a + width) * k, (edge.b + width) * k, 0, 0, 2 * Math.PI); g.stroke(); }
    g.restore();
    const seats = print.spots.filter(p => /^P\d\.C1$/.test(p.id)), row = seats.length ? seats.reduce((t, p) => t + p.s, 0) / seats.length : 0.35, span = Math.max(0.3, ...seats.map(p => Math.abs(p.x))) * 1.5;
    // The cards are real cards, 88 mm long, and the dealer's own lie near his edge: the print is laid in the order his cards, the
    // logo, the arc, the text, the seats' cards, each clear of the next (REAL_PRINT).
    const dealers = print.spots.filter(p => p.id[0] === 'D'), arcAt = row * 0.83;
    const logoAt = dealers.length ? Math.max(...dealers.map(p => p.s)) + REAL_PRINT.card / 2 + REAL_PRINT.logoClear : row * 0.44;
    if (on.has('arc')) { g.strokeStyle = GOLD; g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(X(0), Y(0), span * k * 1.015, arcAt * k, 0, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); g.globalAlpha = 1; }
    // text along an arc that opens toward the dealer, upright for the players
    if (on.has('text')) { const text = 'BLACKJACK PAYS 3 TO 2', size = Math.round(REAL_PRINT.text * k), rx = span * 0.95, ry = arcAt + REAL_PRINT.textClear;
      g.save(); g.font = `600 ${size}px Georgia, 'Times New Roman', serif`; g.fillStyle = GOLD; g.globalAlpha = 0.8; g.textAlign = 'center'; g.textBaseline = 'middle';
      const widths = [...text].map(ch => g.measureText(ch).width + size * 0.12); let run = -widths.reduce((a, b) => a + b, 0) / 2;
      for (let i = 0; i < text.length; i++) { const phi = (run + widths[i] / 2) / ((rx + ry) / 2 * k); run += widths[i]; g.save(); g.translate(X(rx * Math.sin(phi)), Y(ry * Math.cos(phi))); g.rotate(-phi); g.fillText(text[i], 0, 0); g.restore(); }
      g.restore(); }
    if (on.has('logo')) { const logo = print.logo.toUpperCase(), logoY = Y(logoAt);
      g.save(); g.fillStyle = GOLD; g.globalAlpha = 0.9; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(REAL_PRINT.logo * k)}px Georgia, 'Times New Roman', serif`; g.fillText(logo, X(0), logoY);
      const half = g.measureText(logo).width / 2; g.lineWidth = 2; g.strokeStyle = GOLD; g.globalAlpha = 0.6; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(X(0) + d * (half + 24), logoY); g.lineTo(X(0) + d * (half + 110), logoY); g.stroke(); }
      g.restore(); }
    // a bet circle at each seat's bet mark, with the seat's number (the card places get no frame: FELT_MARKS)
    const betRadius = BET.radius * k;
    const ring = (seat: string, at: number) => { g.globalAlpha = 0.5; if (on.has('rings')) { g.beginPath(); g.arc(0, at, betRadius, 0, 7); g.stroke(); }
      if (on.has('numbers')) { g.font = `600 ${Math.round(0.02 * k)}px Georgia, serif`; g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(seat, 0, at); } };
    for (const b of print.bets) { g.save(); g.translate(X(b.x), Y(b.s)); g.strokeStyle = GOLD; g.lineWidth = 3; ring(b.id.slice(1), 0); g.restore(); }
    texture.needsUpdate = true;
  }

  // `size`: the table's size (sized): the felt, the rail round it and the base under it; 1 is TABLE as it stands.
  function build(edgeZ: number, base: TableBase = 'column', surface: TableSurface = 'painted', size: TableSize = 1) {
    for (const child of [...group.children]) { group.remove(child); (child as T.Mesh).geometry?.dispose(); }
    group.position.set(0, 0, edgeZ); setLamp(lampStrength);
    const edge = sized(size), {a} = edge, depth = feltDepth(edge), grown = a / TABLE.a, sheet = feltGeometry(size);
    const nature = isNature(surface) ? natural(surface) : null, scan = isScan(surface) ? scanned(surface) : null;
    if (surface !== 'painted') { if (!scan) weave(); sheet.computeVertexNormals(); const normal = sheet.getAttribute('normal') as T.BufferAttribute; for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0); } // the cloth faces up
    const feltNow = scan ? scan.felt : nature ? ((NATURES[surface as Nature] as Finish).duk ? dukFelt : nature.wool) : surface === 'photo' ? cloth : felt;
    group.add(new T.Mesh(sheet, feltNow));
    // padded rail round the players' arc and straight along the dealer's edge, the brass bead along the arc's felt, then the apron
    // under the roll's outer side; and the shelf the roll frames behind the edge at the dealer's right, with its floor in the felt
    railLink.leather = scan ? scan.leather : nature ? nature.hide : leather; railLink.metal = scan ? scan.metal : null;
    const skirting = scan ? scan.apron : base === 'legs' ? skirt : apron, shelf = shelfPlan(size);
    group.add(new T.Mesh(rollGeometry(size), railLink.leather), new T.Mesh(edgeRollGeometry(size), railLink.leather));
    // (the bead goes round the arc only: along the dealer's edge it would stand over the fold where his forearms lie on the felt in
    // the film, and draw a line of brass across them; the roll's inner foot meets the felt there without it)
    group.add(new T.Mesh(sweep(BEAD, 128, 1, {length: 0.004, core: [0.0035, 0], steps: 3}, size), scan ? scan.bead : bead));
    group.add(new T.Mesh(sweep(APRON, 96, 0.6, 'mitre', size), skirting), new T.Mesh(alongEdge(APRON, 0.6, size), skirting));
    group.add(new T.Mesh(shelfFrameGeometry(size), railLink.leather), new T.Mesh(sweepAlong(APRON, shelf.frame, 0.6), skirting), new T.Mesh(shelfFloorGeometry(size), feltNow));
    const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); group.add(m); return m; };
    // (the column reaches from just under the top down to its brass foot, which stands on the floor, BASE.floor)
    if (base === 'column') { const top = BASE.under - 0.01, foot = 0.05, tall = top - (BASE.floor + foot);
      add(new T.CylinderGeometry(0.16, 0.24, tall, 32), scan ? scan.foot : wood, 0, top - tall / 2, depth * 0.45); add(new T.CylinderGeometry(0.42, 0.46, foot, 48), scan ? scan.brass : brass, 0, BASE.floor + foot / 2, depth * 0.45); return; }
    if (!scan) photographed();
    const legWood = scan ? scan.foot : timber, legBrass = scan ? scan.brass : polished; // the legs' wood and brass
    // the legs stand as far in under a larger top as under this one
    const {floor, under} = BASE, legX = BASE.legX * grown, legZ = BASE.legZ * grown, height = under - floor - 0.02, oval = (geometry: T.BufferGeometry, deep: number) => geometry.scale(1, 1, deep);
    // the grain runs up a leg, not round it: the cylinder's texture coordinates change places
    const upright = (geometry: T.BufferGeometry) => { const uv = geometry.getAttribute('uv') as T.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.9, uv.getX(i) * 1.6); return geometry; };
    // a board under the top, so that nothing looks up into the table
    const board: Oval = {...edge, a: a + 0.05, b: edge.b + 0.05}, closed = new T.Shape(Array.from({length: 65}, (_, i) => { const at = edgeAt(board, Math.PI * i / 64); return new T.Vector2(at.x, at.s); }));
    add(new T.ShapeGeometry(closed).rotateX(Math.PI / 2), legWood, 0, under + 0.004, 0);
    for (const side of [-1, 1]) {
      add(upright(oval(new T.CylinderGeometry(0.082, 0.112, height, 40), 1.9)), legWood, side * legX, floor + 0.02 + height / 2, legZ); // a leg, oval in plan, wider at the floor
      add(oval(new T.CylinderGeometry(0.126, 0.134, 0.02, 40), 1.85), legBrass, side * legX, floor + 0.01, legZ); // its plinth
      add(new T.PlaneGeometry(0.62, 0.84).rotateX(-Math.PI / 2), shadow, side * legX, floor + 0.002, legZ).renderOrder = -1; // and its shadow on the floor
    }
    add(new T.BoxGeometry(2 * legX, 0.07, 0.05), legWood, 0, floor + 0.3, legZ); // the stretcher between the legs
    // the brass foot rail on the players' side, on four short posts
    const footRail: Oval = {...edge, a: a - 0.06, b: edge.b + 0.02};
    const railPath = new T.CatmullRomCurve3(Array.from({length: 33}, (_, i) => { const at = edgeAt(footRail, Math.PI * (0.13 + 0.74 * i / 32)); return new T.Vector3(at.x, BASE.rail, at.s); }));
    add(new T.TubeGeometry(railPath, 96, 0.013, 12), legBrass, 0, 0, 0);
    for (const u of [0.02, 0.34, 0.66, 0.98]) { const p = railPath.getPoint(u); add(new T.CylinderGeometry(0.009, 0.009, BASE.rail - floor, 12), legBrass, p.x, (BASE.rail + floor) / 2, p.z); }
    add(new T.PlaneGeometry(3.3 * grown, 2.5 * grown).rotateX(-Math.PI / 2), shadow, 0, floor + 0.001, depth * 0.42).renderOrder = -2; // the table's own shadow on the floor
  }
  // The room the table reflects and is lit by: a prefiltered map of the room that is showing, turned as that room is, or null
  // for the room painted for the table. Only the photographed surfaces ask for it. `lights`: the lit materials and how much of
  // the room each takes; the materials of the surfaces "natur" join them when they are made, in the room that is showing then.
  const lights: [T.MeshStandardMaterial, number][] = [[cloth, 0.6], [leather, 3], [bead, 1.1], [apron, 1.5], [skirt, 1.6], [timber, 1.1], [polished, 1.5]];
  let env: {map: T.Texture | null; turn: number; strength: number; light?: number} = {map: null, turn: 0, strength: 1};
  // `light`: what that room throws on a level table as it is shown (lightFromAbove times its exposure), for the cloth of a surface "duk".
  function setEnvironment(map: T.Texture | null, turn = 0, strength = 1, light?: number) {
    env = {map, turn, strength, light}; dukFelt.color.setScalar(map && light !== undefined ? dukLevel(light * strength) : 1);
    for (const [material, own] of lights) {
      material.envMap = map ?? room; material.envMapRotation.set(0, map ? turn : 0, 0); material.envMapIntensity = map ? own * strength : own; material.needsUpdate = true; }
  }
  // What is set into the rail (mugghallare.ts) finds the table by its group's userData.rail: the leather the roll wears as last
  // built, and follow(), by which a material of its own is lit by the room and reflects it as the table's are (`own` as in `lights`).
  const railLink: RailLink = {leather, metal: null, follow(material, own) {
    if (lights.some(([m]) => m === material)) return; lights.push([material, own]); setEnvironment(env.map, env.turn, env.strength, env.light); }};
  group.userData.rail = railLink;
  // The lamp's strength, 0 to 1 (LAMP). It hangs in world coordinates where the table puts it (the table's place), and
  // its light where the dealer's hands rest is the reference the rest of the table is measured against.
  function setLamp(strength: number) {
    lampStrength = Math.max(0, Math.min(1, strength || 0)); const z = group.position.z;
    lamp.lampAt.value.set(LAMP.x, LAMP.y, z + LAMP.s); lamp.lampOn.value = lampStrength;
    lamp.lampRef.value = 1 / Math.max(1e-9, lampIrradiance([0, 0, z], lamp.lampAt.value.toArray(), LAMP_AXIS, lamp.lampCone.value));
  }
  return {group, draw, build, setEnvironment, setLamp};
}
