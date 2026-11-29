// Pure geometry for the 3D scene: its film camera, which is the live table's (standarden/standard.ts), and the mapping
// between film pixels and the scene. No I/O and no three.js, so Node can test it (standarden/tester/standard.test.ts).
// World frame, real metres: x toward image right, y up, z toward the camera. The felt is y = 0, the film camera
// stands at (0, heightM, 0) looking along -z, pitched down.
import {BET, type Standard} from '../../standarden/standard.ts';

/**
 * A film camera. `frame`: the picture its films are in, pixels (the live table's own 1728 x 972); the optical axis meets it in
 * its middle. `roll`: how the picture is turned about its middle (radians, as standarden/table-live.ts liveFrame has it: the live
 * table's -0.16 degrees lowers the picture's right). Rows and the edge row are counted in the picture as it would be without the
 * roll (unrolled, below).
 */
export type FilmCamera = {focalPx: number; horizonRow: number; edgeRow: number; heightM: number; frame: {width: number; height: number}; roll: number};
export type TablePoint = {x: number; z: number};
/** metres: x across the table, s from the dealer-side edge toward the players; turn: a card place's lie where it has one (radians, as standarden/space.ts cardCorners takes a heading: positive turns its far end toward the picture's right). */
export type Spot = {id: string; x: number; s: number; turn?: number};
/** The middle of a camera's picture, where its optical axis meets it. */
const middleOf = (c: Pick<FilmCamera, 'frame'>) => ({x: (c.frame.width - 1) / 2, y: (c.frame.height - 1) / 2});
/** A pixel of the picture as it would be without the camera's roll (turned back about the middle), and the other way; unchanged at roll 0. */
function unrolled(c: FilmCamera, px: number, py: number): [number, number] {
  if (!c.roll) return [px, py];
  const m = middleOf(c), dx = px - m.x, dy = py - m.y, cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  return [m.x + dx * cr - dy * sr, m.y + dx * sr + dy * cr];
}
function rolled(c: FilmCamera, ux: number, uy: number): {x: number; y: number} {
  if (!c.roll) return {x: ux, y: uy};
  const m = middleOf(c), dx = ux - m.x, dy = uy - m.y, cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  return {x: m.x + dx * cr + dy * sr, y: m.y - dx * sr + dy * cr};
}

/**
 * The standard's camera (standarden/standard.ts) as the scene's film camera: the live table's, in real metres, with its own picture
 * and roll. Its world is the live table's lens world itself: the camera over the origin, and the dealer's edge where the live
 * table has it (the edge row is the row that edge has in the unrolled picture).
 */
export function setupCamera(u: Pick<Standard, 'bild' | 'kamera' | 'kant'>): FilmCamera {
  const k = u.kamera, y = (u.bild.height - 1) / 2, distance = -u.kant()[2];
  return {focalPx: k.focalPx, horizonRow: y - k.focalPx * Math.tan(k.pitch), edgeRow: y + k.focalPx * Math.tan(Math.atan(k.height / distance) - k.pitch), heightM: k.height, frame: u.bild, roll: k.roll};
}
// Pitch below the horizontal (radians), ground distance from below the camera to the dealer-side table edge, vertical field of view.
export function solveCamera(c: FilmCamera) {
  const CY = middleOf(c).y, pitch = Math.atan((CY - c.horizonRow) / c.focalPx), edgeDistance = c.heightM / Math.tan(pitch + Math.atan((c.edgeRow - CY) / c.focalPx));
  return {pitch, edgeDistance, fovYDeg: 2 * Math.atan(c.frame.height / 2 / c.focalPx) * 180 / Math.PI};
}

// ---- the pinhole ------------------------------------------------------------------------------------------------------------------
// Counted in table millimetres: X toward image right, Y away from the camera (toward the dealer), Z up, the camera over the origin
// looking along +Y, pitched down; the roll turns the picture as the camera's does (the same sign as liveFrame's roll). The axes
// are the picture's: right, down, forward. A homography maps table millimetres to film pixels, row-major with its last element 1.
type Pinhole = {focalPx: number; cx: number; cy: number; pitch: number; roll: number; heightMm: number};
type Mat3 = number[];
const pinhole = (c: FilmCamera): Pinhole => { const m = middleOf(c); return {focalPx: c.focalPx, cx: m.x, cy: m.y, pitch: solveCamera(c).pitch, roll: c.roll, heightMm: c.heightM * 1000}; };
function axes(cam: Pinhole) {
  const t = cam.pitch, r = cam.roll, right0 = [1, 0, 0], down0 = [0, -Math.sin(t), -Math.cos(t)], forward = [0, Math.cos(t), -Math.sin(t)];
  return {right: right0.map((v, i) => v * Math.cos(r) + down0[i] * Math.sin(r)), down: right0.map((v, i) => -v * Math.sin(r) + down0[i] * Math.cos(r)), forward};
}
function project(cam: Pinhole, p: {x: number; y: number; z: number}): {x: number; y: number} {
  const {right, down, forward} = axes(cam), d = [p.x, p.y, p.z - cam.heightMm], dot = (a: number[]) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return {x: cam.cx + cam.focalPx * dot(right) / dot(forward), y: cam.cy + cam.focalPx * dot(down) / dot(forward)};
}
function homography(cam: Pinhole): Mat3 {
  const {right, down, forward} = axes(cam), t = [right, down, forward].map(a => -(a[2] * cam.heightMm));
  const h = [cam.focalPx * right[0] + cam.cx * forward[0], cam.focalPx * right[1] + cam.cx * forward[1], cam.focalPx * t[0] + cam.cx * t[2],
    cam.focalPx * down[0] + cam.cy * forward[0], cam.focalPx * down[1] + cam.cy * forward[1], cam.focalPx * t[1] + cam.cy * t[2], forward[0], forward[1], t[2]];
  return h.map(v => v / h[8]);
}
function inv3(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m, det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-300) throw Error('Singular 3x3 matrix.');
  return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(v => v / det);
}
const applyH = (h: Mat3, p: {x: number; y: number}) => { const w = h[6] * p.x + h[7] * p.y + h[8]; return {x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w}; };

// Film pixel -> point on the felt, or null for a pixel at or above the table's vanishing line.
export function filmToTable(c: FilmCamera, px: number, py: number): TablePoint | null {
  if (unrolled(c, px, py)[1] <= c.horizonRow + 1e-9) return null;
  const p = applyH(inv3(homography(pinhole(c))), {x: px, y: py}); return {x: p.x / 1000, z: -p.y / 1000};
}
export const tableToFilm = (c: FilmCamera, x: number, z: number): {x: number; y: number} => project(pinhole(c), {x: x * 1000, y: -z * 1000, z: 0});
// Vertical field of view of a view that shows the whole film frame at zoom 1: fitted by height on wide canvases, by width on tall ones.
export function viewFovDeg(c: FilmCamera, aspect: number, zoom = 1): number {
  const {width, height} = c.frame, half = aspect >= width / height ? height / 2 / c.focalPx : width / 2 / c.focalPx / aspect;
  return 2 * Math.atan(half / zoom) * 180 / Math.PI;
}
// Extra yaw and pitch (radians, three.js sign: yaw turns toward -x) that keep `pivot` where it was when the camera moves from `base` to `moved`.
export function aimCorrection(base: number[], moved: number[], pivot: number[]): {yaw: number; pitch: number} {
  const a = pivot.map((v, i) => v - base[i]), b = pivot.map((v, i) => v - moved[i]);
  return {yaw: Math.atan2(-b[0], -b[2]) - Math.atan2(-a[0], -a[2]), pitch: Math.atan2(b[1], Math.hypot(b[0], b[2])) - Math.atan2(a[1], Math.hypot(a[0], a[2]))};
}
// Where a film pixel lies in the scene: on the felt from the dealer edge row downward, on the vertical plane standing on that edge above it.
// Under a roll the edge row and the upright plane are taken in the unrolled picture.
export function filmToScene(c: FilmCamera, px: number, py: number): [number, number, number] {
  const {pitch, edgeDistance} = solveCamera(c), [ux, uy] = unrolled(c, px, py), table = uy >= c.edgeRow ? filmToTable(c, px, py) : null;
  if (table) return [table.x, 0, table.z];
  const m = middleOf(c), u = ux - m.x, v = uy - m.y, forward = c.focalPx * Math.cos(pitch) - v * Math.sin(pitch), t = edgeDistance / forward;
  return [u * t, c.heightM - (v * Math.cos(pitch) + c.focalPx * Math.sin(pitch)) * t, -edgeDistance];
}
export type Vec3 = [number, number, number];
/** A scene point seen from the film camera, in film pixels; null behind the camera. */
export function filmPixel(c: FilmCamera, p: Vec3): {x: number; y: number} | null {
  const q = solveCamera(c).pitch, cq = Math.cos(q), sq = Math.sin(q), y = p[1] - c.heightM, z = p[2], forward = -y * sq - z * cq, m = middleOf(c);
  return forward > 1e-9 ? rolled(c, m.x + c.focalPx * p[0] / forward, m.y + c.focalPx * (-y * cq + z * sq) / forward) : null;
}

// ---- time: what moves by the clock, kept pure so it can be tested ---------------------------------------
// Angles of a clock's hands in radians, clockwise from twelve. Every hand creeps; none of them ticks.
export function clockAngles(hours: number, minutes: number, seconds: number): {hour: number; minute: number; second: number} {
  const turn = 2 * Math.PI; return {second: seconds / 60 * turn, minute: (minutes + seconds / 60) / 60 * turn, hour: (hours % 12 + minutes / 60 + seconds / 3600) / 12 * turn};
}
// A lamp that flickers now and then: 1 most of the time, and once in every `every` seconds a short burst of dips,
// at most down to 1 - strength. Decided by the time alone, so nothing has to be stored and the same second always looks the same.
export function flickerLevel(seconds: number, every: number, strength: number): number {
  if (!(every > 0) || !(strength > 0) || !Number.isFinite(seconds)) return 1;
  const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const slot = Math.floor(seconds / every), length = Math.min(every, 0.5 + hash(slot + 0.5) * 0.7), t = seconds - (slot * every + hash(slot) * (every - length));
  if (t < 0 || t > length) return 1;
  const dip = hash(slot * 31 + Math.floor(t / 0.06)); // a new dip every 60 ms, strongest in the middle of the burst
  return 1 - Math.min(1, strength) * Math.sin(Math.PI * t / length) * (dip > 0.45 ? dip : 0.15);
}
// A cloud passing the sun, for rooms lit from outside: 1 most of the time, and once in every `every` seconds a smooth dip of
// three to five seconds, at most down to 1 - strength. Same rule as the flicker: the time alone decides.
export function cloudLevel(seconds: number, every: number, strength: number): number {
  if (!(every > 0) || !(strength > 0) || !Number.isFinite(seconds)) return 1;
  const hash = (n: number) => { const x = Math.sin(n * 91.7 + 17.3) * 24634.6345; return x - Math.floor(x); };
  const slot = Math.floor(seconds / every), length = Math.min(every, 3 + hash(slot + 0.5) * 2), t = seconds - (slot * every + hash(slot) * (every - length));
  return t < 0 || t > length ? 1 : 1 - Math.min(1, strength) * Math.sin(Math.PI * t / length) ** 2;
}

// Bet rings: one per player seat, round the live table's measured bet marks (setupBets), which the felt prints. Metres, seats in
// order from seat 1 at the shoe. The ring's size: standarden/standard.ts BET.
export {BET};
export type BetSpot = {id: string; x: number; s: number; radius: number};
/** A point of the live table's lens world on the felt under its camera (setupCamera): x across, s from its edge. */
const setupSpot = (c: FilmCamera, at: readonly number[]) => ({x: at[0], s: at[2] + solveCamera(c).edgeDistance});
/** The standard's card places (standarden/standard.ts kortplatser: metres with their lie) as the scene's spots under its camera. */
export const setupSpots = (u: Pick<Standard, 'kortplatser'>, c: FilmCamera): Spot[] => u.kortplatser().map(p => ({id: p.id, ...setupSpot(c, p.at), turn: p.heading}));
/** The standard's bet marks (standarden/standard.ts insatser, measured on the live table) as the scene's bet rings, seat 1 nearest the shoe at the dealer's left (the picture's right) to seat 7 at his right. */
export const setupBets = (u: Pick<Standard, 'insatser'>, c: FilmCamera): BetSpot[] => u.insatser().map(b => ({id: `P${b.seat}`, ...setupSpot(c, b.at), radius: BET.radius}));
