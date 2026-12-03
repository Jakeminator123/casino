// The standard: Livestandarden, the live table (standarden/table-live.ts) as everything that records, orders, edits and shows
// reads it (Jakob 2026-11-27: "vi byter standard till att i princip enbart utgå från vy/vinkel/riktningar/storlekar och
// annat som fanns i videon"). One table, one camera, one picture; no choice. It points at the measures in
// standarden/table-live.ts and copies none of them.
//
// Pure: imports only standarden/space.ts and standarden/table-live.ts, no I/O, so the browser reads it too. World frame: the live
// camera's lens world (metres, x toward the picture's right, the dealer's left, y up with the felt at 0, z toward the
// players, the camera straight over the origin). Tests: standarden/tester/standard.test.ts.
import type {Pixel, ShoePose, Vec3} from './space.ts';
import {LIVE, LIVE_CAMERA, liveCardHeading, liveOnFelt, liveSee, liveShoePose} from './table-live.ts';

/** A card place: where its middle lies on the felt, and its heading as standarden/space.ts cardCorners takes it (radians, positive turns the card's far end toward the picture's right). */
export type Plats = {id: string; at: Vec3; heading: number};
/** A bet mark: the middle of seat 1–7's ring or button on the felt (seat 1 nearest the shoe at the dealer's left, the picture's right; LIVE.betMarks is in seat order). */
export type Insats = {seat: number; at: Vec3};
/** The bet ring drawn round each measured bet mark (LIVE.betMarks): its radius, and the felt it keeps clear. */
export const BET = {radius: 0.027, clear: 0.012};

/** An aimed light: from a point toward a point (lens world, metres) at a strength (three.js's units, lux for a directional light), in a colour (sRGB, as three.js takes a hex number; white when left out). */
export type Riktat = {namn: string; fran: Vec3; mot: Vec3; styrka: number; farg?: number};
/**
 * The base light (Jakob 2026-12-02: "en standard för hur ljuset ska vara ... Ska sedan något ändras vet vi i alla fall vad vi kan
 * göra"): the light the doll is filmed in, which the film model then paints the person in, and that the scene can light its
 * table, shoe and box with, so that the dealer and the table are lit from the same side. Its figures are the doll studio's
 * as they were when the base light was named (dockan/editor/rum.ts roomLight, which Blender's renders share), so no recording
 * changed. Every room carries a light of its own in the same form (Jakob 2026-12-02: "varje bakgrund eller miljö får ett litet
 * manifest som faktiskt berättar vilket grundljus och riktningar och annat"): `grundljus` beside the room in scenen/rum.json,
 * worked out by scenen/rumsljus.ts from the room's picture or its lamps. In a room's light the spot (tak) is the room's main
 * light, from where its brightest light falls and in its colour, the sky is the rest of the room's light, and there are no
 * aimed lights; the doll studio films in it with ?ljus=<rum> (dockan/editor/scen.ts).
 */
export type Grundljus = {
  namn: string; om: string;
  /** Where the lights are counted from along z: 0.38 m in front of the dealer's shoulders (LIVE.edge and LIVE.dealer.behindEdge). */
  mittZ: number;
  /** The sky's and the ground's light from all round (three.js HemisphereLight): their colours and its strength. */
  himmel: {himmel: number; mark: number; styrka: number};
  /** The soft light of a lit room round about (an environment map), how strong. */
  omgivning: number;
  /** The exposure of the doll's film for the film model (the key look: straight, without a tone curve): what the lights are seen at. */
  exponering: number;
  /** The light that casts the shadows (a spot; in the standard the lamp over the table): where it hangs and points, its strength (candela), the cone's half angle (radians), how soft its edge is (0 to 1), how it falls off with distance (2: as a real lamp) and its colour (as Riktat's). */
  tak: {fran: Vec3; mot: Vec3; styrka: number; vinkel: number; mjukhet: number; avtagande: number; farg?: number};
  /** The aimed lights; the standard's are white. */
  riktade: readonly Riktat[];
};
/** A base light read from JSON (a room's in scenen/rum.json): the light with only its own fields if it has the form, otherwise null. */
export function lasGrundljus(v: unknown): Grundljus | null {
  const o = v as {[k: string]: unknown} | null, tal = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), styrka = (x: unknown): x is number => tal(x) && x >= 0;
  const farg = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 0xffffff, valfri = (x: unknown) => x === undefined || farg(x);
  const punkt = (x: unknown): x is Vec3 => Array.isArray(x) && x.length === 3 && x.every(tal);
  if (!o || typeof o !== 'object' || typeof o.namn !== 'string' || typeof o.om !== 'string' || !tal(o.mittZ) || !styrka(o.omgivning) || !(tal(o.exponering) && o.exponering > 0)) return null;
  const h = o.himmel as {[k: string]: unknown} | null, t = o.tak as {[k: string]: unknown} | null, r = o.riktade as {[k: string]: unknown}[];
  if (!h || !farg(h.himmel) || !farg(h.mark) || !styrka(h.styrka)) return null;
  if (!t || !punkt(t.fran) || !punkt(t.mot) || !styrka(t.styrka) || !tal(t.vinkel) || !tal(t.mjukhet) || !tal(t.avtagande) || !valfri(t.farg)) return null;
  if (!Array.isArray(r) || !r.every(a => a && typeof a.namn === 'string' && punkt(a.fran) && punkt(a.mot) && styrka(a.styrka) && valfri(a.farg))) return null;
  const med = (f: unknown) => f === undefined ? {} : {farg: f as number};
  return {namn: o.namn, om: o.om, mittZ: o.mittZ, himmel: {himmel: h.himmel, mark: h.mark, styrka: h.styrka}, omgivning: o.omgivning, exponering: o.exponering,
    tak: {fran: [...t.fran] as Vec3, mot: [...t.mot] as Vec3, styrka: t.styrka, vinkel: t.vinkel, mjukhet: t.mjukhet, avtagande: t.avtagande, ...med(t.farg)},
    riktade: r.map(a => ({namn: a.namn as string, fran: [...a.fran as Vec3] as Vec3, mot: [...a.mot as Vec3] as Vec3, styrka: a.styrka as number, ...med(a.farg)}))};
}
/** A colour as three.js takes it (sRGB, a number such as 0xffffff) as linear RGB. */
const linjar = (hex: number): [number, number, number] => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(b => { const c = b / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
const luminans = (v: readonly number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
/**
 * The whole light a base light gives the doll: the mean over every way a surface can face (an aimed lamp gives a quarter of its
 * light there, the sky the mean of sky and ground), with the spot's light where it points. The environment is not counted: it
 * is the standard's times the level in every room (scenen/rumsljus.ts). A room's light against the standard's is its level.
 */
export function medelljus(g: Grundljus): number {
  const t = g.tak, d2 = (t.fran[0] - t.mot[0]) ** 2 + (t.fran[1] - t.mot[1]) ** 2 + (t.fran[2] - t.mot[2]) ** 2;
  const riktat = t.styrka / d2 * luminans(linjar(t.farg ?? 0xffffff)) + g.riktade.reduce((s, r) => s + r.styrka * luminans(linjar(r.farg ?? 0xffffff)), 0);
  return riktat / 4 + g.himmel.styrka * (luminans(linjar(g.himmel.himmel)) + luminans(linjar(g.himmel.mark))) / 2;
}
const LJUSETS_Z = LIVE.edge[2] - LIVE.dealer.behindEdge + 0.38;
export const GRUNDLJUS: Grundljus = {
  namn: 'Dockstudion', om: 'Taklampan över bordet kastar skuggorna, nyckelljuset faller på ansiktet framifrån från bildens höger (dealerns vänster, skons sida), fyllnadsljuset från bildens vänster och motljuset bakifrån.',
  mittZ: LJUSETS_Z,
  himmel: {himmel: 0xffffff, mark: 0x3a3836, styrka: 0.5},
  omgivning: 0.3,
  exponering: 0.7,
  tak: {fran: [0, 1.75, LJUSETS_Z + 0.2], mot: [0, 0, LJUSETS_Z + 0.1], styrka: 11, vinkel: 1.15, mjukhet: 1, avtagande: 2},
  riktade: [
    {namn: 'nyckel', fran: [0.7, 1.0, LJUSETS_Z + 1.6], mot: [0, 0.4, LJUSETS_Z - 0.3], styrka: 1.1},
    {namn: 'fyllnad', fran: [-0.9, 0.65, LJUSETS_Z + 1.9], mot: [0, 0.05, LJUSETS_Z - 0.1], styrka: 0.55},
    {namn: 'motljus', fran: [-0.4, 1.25, LJUSETS_Z - 1.9], mot: [0, 0.35, LJUSETS_Z - 0.35], styrka: 0.9},
  ],
};

export type Standard = {
  /** Its name where Jakob sees it, and one line on what it is. */
  namn: string; om: string;
  /** The picture its films and stills are made in. */
  bild: {width: number; height: number};
  /** The camera: focal length in the picture's pixels, pitch below the horizontal and roll (radians; roll as table-live.ts liveFrame turns the picture), height over the felt, and where the optical axis meets the picture. */
  kamera: {focalPx: number; pitch: number; roll: number; height: number; centre: Pixel};
  /** A point of the lens world in the picture's pixels; null behind the camera. */
  see(p: Vec3): Pixel | null;
  /** The point a pixel shows on the level plane `lift` metres over the felt; null at or above the horizon. */
  onFelt(px: Pixel, lift?: number): Vec3 | null;
  /** The middle of the dealer's edge of the felt. */
  kant(): Vec3;
  kortplatser(): Plats[];
  insatser(): Insats[];
  /** The shoe's foot on the felt (standarden/space.ts ShoePose). */
  sko: ShoePose;
  /** The table: the felt's half width at the dealer's edge and its depth toward the players, and the padded rail's width. */
  bord: {halfWidth: number; depth: number; rail: number};
  /**
   * The dolls that sit at it and carry the motions: grunddockan (dockan/kropp/doll.ts GRUND), with every motion lifted from
   * the two real dealers in the film. A person's doll is grunddockan scaled to the person and inherits her motions.
   */
  dockor: readonly string[];
  /** The base light (GRUNDLJUS). */
  ljus: Grundljus;
};

export const STANDARD: Standard = {
  namn: 'Livestandarden', om: 'Bordet, kameran, skon, korten och kortplatserna som de är mätta ur filmen av ett riktigt livebord.',
  bild: LIVE_CAMERA.film,
  kamera: {focalPx: LIVE_CAMERA.focalPx, pitch: LIVE_CAMERA.pitch, roll: LIVE_CAMERA.roll, height: LIVE_CAMERA.height, centre: LIVE_CAMERA.centre},
  see: p => liveSee(p), onFelt: (px, lift = 0) => liveOnFelt(px, lift),
  kant: () => LIVE.edge,
  kortplatser: () => Object.entries(LIVE.cards).map(([id, c]) => ({id, at: c.at, heading: liveCardHeading(c)})),
  insatser: () => LIVE.betMarks.map((at, i) => ({seat: i + 1, at})),
  sko: liveShoePose(LIVE.shoe),
  bord: {halfWidth: LIVE.felt.widthAtEdge / 2, depth: LIVE.felt.depth, rail: LIVE.rail.width},
  dockor: ['grund'],
  ljus: GRUNDLJUS,
};
