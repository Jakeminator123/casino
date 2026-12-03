// The dealer's film inside the 3D scene: projected from the film camera onto two surfaces, a vertical plane standing on
// the dealer-side table edge and the table top. Seen from the film camera's own position this is the film pixel for pixel,
// whatever the camera figures are; turning the view about that position stays exact, moving it is an approximation.
// The film is taken as it comes, already cut out: its picture carries its own matte (alpha), and a shadow is a dark pixel
// that is partly clear. Nothing is keyed here. The after-work writes such films (filmen/efterarbete/lagg-pa-bord.ts
// --utskuren: VP9 with alpha in WebM) into filmen/klipp/<vem>/<kamera>/ with a playlist beside them (scenen/spellista.ts);
// the page chooses a dealer and a sequence and the queue below plays its clips as one film (createPlayers).
// A film lands by its share of the picture, not by its pixels (placeFilmCamera): a 1280 × 720 film of the camera's picture
// lands where a 1728 × 972 one does. One of another shape would be stretched, and the queue says so (sameShape).
import * as T from 'three';
import {FAN_GLSL} from './ljus.ts';
import {solveCamera, type FilmCamera} from './geometri.ts';
import {GRUNDLJUS, medelljus, type Grundljus} from '../standarden/standard.ts';

/**
 * The film camera in the scene (scen.ts rebuild): the live table's (geometri.ts setupCamera), at its height over the felt,
 * pitched and rolled as it is, with its picture's shape and vertical field of view. filmVP, the matrix both film layers
 * project with, is set from it: a scene point lands at the share of the film's picture where the camera sees it (the share
 * of geometri.ts filmPixel's pixel), whatever the film's pixel size (studion/tester/klipp.test.ts holds it).
 */
export function placeFilmCamera(cam: T.PerspectiveCamera, filmVP: T.Matrix4, camera: FilmCamera): {pitch: number; edgeDistance: number} {
  const solved = solveCamera(camera);
  // the live table's camera is rolled: a turn about its own axis after the pitch (three.js YXZ: the picture's up leans as liveFrame's)
  cam.fov = solved.fovYDeg; cam.aspect = camera.frame.width / camera.frame.height; cam.position.set(0, camera.heightM, 0); cam.rotation.set(-solved.pitch, 0, camera.roll ? -camera.roll : 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  filmVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  return {pitch: solved.pitch, edgeDistance: solved.edgeDistance};
}
/** Where a scene point lands on the film, as the shaders read it: the share of the picture across (u, from its left) and up (v, from its bottom); null behind the camera. */
export function filmShare(filmVP: T.Matrix4, point: readonly number[]): {u: number; v: number} | null {
  const c = new T.Vector4(point[0], point[1], point[2], 1).applyMatrix4(filmVP);
  return c.w > 0 ? {u: c.x / c.w * 0.5 + 0.5, v: c.y / c.w * 0.5 + 0.5} : null;
}
/** Whether a film's picture (width × height) has the camera's shape (frame), within half a percent: the same picture at another size. */
export const sameShape = (width: number, height: number, frame: {width: number; height: number}) => width > 0 && height > 0 && Math.abs(width / height / (frame.width / frame.height) - 1) <= 0.005;

const VERTEX = `varying vec4 vFilm; varying vec3 vWorld; uniform mat4 filmVP;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vFilm = filmVP * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
// ---- the room's light on the dealer (key dealerRoom) ----------------------------------------------------------------------
// The film is lit in the doll studio (standarden/standard.ts GRUNDLJUS), whatever room is shown. With dealerRoom the film takes
// the light of the room that is showing (Jakob 2026-12-03: "ett mörkt rum ska tona ned viss belysning, eller omgivningen i
// bakgrunden skjuter ljus från annat håll så ska detta skala upp eller ner ljus på den utklippta dealern"): its colour and level,
// and more light on the side its light comes from. What a room gives each of three sides of the dealer (the front toward the
// camera, and the picture's left and right, which are the dealer's right and left) is its glow:
//  - a panorama room's from its picture: roomGlow reads it (small, sRGB bytes) as the scene's sphere shows it, turned and
//    mirrored, and gives the mean light over the half of the room each side faces, weighted by how squarely it falls (below the
//    felt the table and floor stand between the dealer and the room, so that light counts for a third). Its level is the
//    picture's (pictureLevel): the room's shown light against REF.
//  - a built room's from the register (rum.json builtRooms, worked out from its own lamps by rumsljus.ts): its glow is
//    `dealern` there (rum.ts readRegister builtGlow), the light its lamps give the three sides, and its level is the level of
//    its base light (`grundljus`: the room's whole light against the standard's, its niva; lightLevel).
// lightOnDealer makes of a glow and a level what the film shader multiplies by: a tint and level over all of the film (the
// grade), and a soft difference across the picture, from the picture's left (the dealer's right side) to its right (the
// dealer's left side). The sides are the room's own left against its right, not against the studio's: the studio's lamps give
// the dealer's two sides almost the same light (the picture's left 1.08 of its right, worked out 2026-12-03: the fill and the
// backlight from the left about as much as the key from the right), and the films measure even (scenen/dealerns-ljus.json:
// Viktor's left 1.00 of his right). A grey room gives no colour and no side difference. Amount 0 is the film as it is; a room
// without a glow (a panorama not yet read, a built room the register has no light for) gives nothing (null).
export type RoomGlow = {front: number[]; pictureLeft: number[]; pictureRight: number[]};
// ref: the room's shown light (linear, times its exposure) at which the film's level stays; gamma and lo/hi: how far the level
// follows the room; colour: how much of the room's colour the film takes (a power of each channel over the light's luminance, so a
// strong cast is softened more than a slight one), and reach: at most this far from grey in any channel; sides and sideReach:
// how strong the difference between the picture's left and right is, and at most how far from 1 a side goes. Tuned by eye 2026-11-13 on Venedig, Skogen
// and Las Vegas: past these a room's cast reads as a filter over the dealer, not as its light.
export const DEALER_LIGHT = {ref: 0.14, gamma: 0.5, lo: 0.78, hi: 1.1, colour: 0.5, reach: 0.12, sides: 0.6, sideReach: 0.2};
const LINEAR = Array.from({length: 256}, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** The luminance of linear RGB (Rec. 709). */
const luma = (v: readonly number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
/** A colour about 1, 1, 1 brought within reach of it: its deviations scaled together, so that its hue stays. */
const within = (v: readonly number[], reach: number) => { const dev = Math.max(...v.map(c => Math.abs(c - 1))), k = dev > reach ? reach / dev : 1; return v.map(c => 1 + k * (c - 1)); };
/** The room's light on the dealer's front and sides from its panorama, RGBA bytes `width` × `height` (2:1, as the file has it), turned by `turn` radians as the sphere is and read backwards across unless `mirror`, as the sphere shows it. Linear RGB. */
export function roomGlow(rgba: ArrayLike<number>, width: number, height: number, turn: number, mirror: boolean): RoomGlow {
  const sums = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], weights = [0, 0, 0], ca = Math.cos(turn), sa = Math.sin(turn);
  for (let y = 0; y < height; y++) {
    const theta = (y + 0.5) / height * Math.PI, st = Math.sin(theta), up = Math.cos(theta), t = Math.min(1, Math.max(0, (up + 0.45) / 0.4)), w = st * (1 / 3 + 2 / 3 * t * t * (3 - 2 * t));
    for (let x = 0; x < width; x++) {
      // the direction this pixel is seen in (the sphere's own u, three's SphereGeometry), turned with the sphere: -z is behind the dealer
      const phi = (mirror ? (x + 0.5) / width : 1 - (x + 0.5) / width) * 2 * Math.PI, lx = -Math.cos(phi) * st, lz = Math.sin(phi) * st, dx = lx * ca + lz * sa, dz = -lx * sa + lz * ca, i = (y * width + x) * 4;
      const facing = [dz, -dx, dx]; // the dealer's front faces the camera (+z); the picture's left is -x, the dealer's right
      for (let k = 0; k < 3; k++) if (facing[k] > 0) { const f = w * facing[k]; weights[k] += f; for (let c = 0; c < 3; c++) sums[k][c] += f * LINEAR[rgba[i + c]]; }
    }
  }
  const mean = (k: number) => sums[k].map(v => weights[k] > 0 ? v / weights[k] : 0);
  return {front: mean(0), pictureLeft: mean(1), pictureRight: mean(2)};
}
/** All of a glow: the front counts half, each side a quarter (the light lightOnDealer takes its colour from). */
const allOf = (glow: RoomGlow) => [0, 1, 2].map(c => 0.5 * glow.front[c] + 0.25 * (glow.pictureLeft[c] + glow.pictureRight[c]));
const levelWithin = (level: number) => Math.min(DEALER_LIGHT.hi, Math.max(DEALER_LIGHT.lo, level));
/** The level the film takes in a panorama room: the light its picture shows round the dealer (its glow, linear) at the room's `exposure`, against REF, softened by GAMMA and within LO and HI. rumsljus.ts writes it as the room's niva. */
export const pictureLevel = (glow: RoomGlow, exposure = 1) => levelWithin((luma(allOf(glow)) * exposure / DEALER_LIGHT.ref) ** DEALER_LIGHT.gamma);
/**
 * The level the film takes in a room with the base light `light` (rum.json): the room's whole light against the standard's
 * (medelljus, which is the register's niva), and a room shown at another `exposure` than its own (the page's "Ljus i rummet"
 * times the flicker of the moment) changes it as it changes a picture's level, within LO and HI.
 */
export const lightLevel = (light: Grundljus, exposure = 1) => levelWithin(medelljus(light) / medelljus(GRUNDLJUS) * Math.max(0, exposure) ** DEALER_LIGHT.gamma);
export type DealerLight = {tint: number[]; pictureLeft: number[]; pictureRight: number[]};
/** What the film is multiplied by for `amount` (0 to 1) of the room's light: its glow at `level` (pictureLevel, lightLevel). A null glow (no room light) or amount 0: 1, 1, 1 everywhere. Float32, as the shader gets them. */
export function lightOnDealer(glow: RoomGlow | null, amount: number, level: number): DealerLight {
  const a = Math.min(1, Math.max(0, amount || 0)), L = DEALER_LIGHT, all = glow ? allOf(glow) : [0, 0, 0], y = luma(all);
  if (!glow || !a || !(y > 0) || !(level > 0)) return {tint: [1, 1, 1], pictureLeft: [1, 1, 1], pictureRight: [1, 1, 1]};
  // (a colour of luminance 1 brought within reach of grey: within)
  const powered = all.map(c => (c / y) ** L.colour), colour = within(powered.map(c => c / luma(powered)), L.reach);
  const side = (own: number[], other: number[]) => within(own.map((c, k) => { const mid = (c + other[k]) / 2; return mid > 0 ? 1 + L.sides * (c / mid - 1) : 1; }), L.sideReach).map(c => Math.fround(1 + a * (c - 1)));
  return {tint: colour.map(c => Math.fround(1 + a * (c * level - 1))), pictureLeft: side(glow.pictureLeft, glow.pictureRight), pictureRight: side(glow.pictureRight, glow.pictureLeft)};
}

// ---- the dealer's light on the room (key roomFromDealer) ----------------------------------------------------------------------
// The other way round from dealerRoom: the room takes the light the dealer has in his films (Jakob 2026-12-02, filmen/MALAT-RUM.md:
// the room's light is to be like the light on the person in the films, not the other way, since the films are there). The
// dealer's light is measured in the film library's originals (scenen/dealerns-ljus.ts writes scenen/dealerns-ljus.json, and
// readDealerLight reads one dealer and camera of it): the level of his skin, the colour of the light (the white of the cards on
// the felt) and how much brighter the picture's left side of him is than its right. The room is measured as it is shown
// (scen.ts measureRoom): the mean colour and the geometric mean of its light above the table's edge, before the room is
// corrected. roomFromDealer makes of the two what the scene multiplies by: the room's picture by a level and a tint, and
// across the picture from its left to its right by the dealer's side difference; the table's lamps by the light's colour and
// the same side difference (their level is the base light's, which the dealer's film is made in). Amount 0, no dealer or no
// measurement of him: 1 everywhere; a room not yet measured keeps its level and colour.
export type MeasuredLight = {skin: number; colour: number[]; sides: number};
export type RoomMeasure = {colour: number[]; level: number};
/**
 * share: the room's light (the geometric mean, linear, as shown) that fits a dealer, as a share of his skin's level: a room whose
 * surfaces average a mid grey (18 %) under the light that gives a light skin (about 35 %, the light skin of a colour chart) its
 * level. lo, hi: at most this far the room's level is moved (a stop each way). reach: at most this far from grey a channel of
 * the room's tint goes, tableReach the lamps'. sides: how much of the dealer's side difference the room and the lamps take, and
 * sideReach at most how far from 1 a side goes.
 */
export const ROOM_FROM_DEALER = {share: 0.18 / 0.35, lo: 0.5, hi: 2, reach: 0.15, tableReach: 0.1, sides: 1, sideReach: 0.2};
/** One dealer and camera of the measurement (scenen/dealerns-ljus.json), read tolerantly: null when it is not there or its skin has no level. A light without a colour is grey, one without sides even. */
export function readDealerLight(json: unknown, vem: string, kamera: string): MeasuredLight | null {
  const at = (o: unknown, key: string): unknown => o && typeof o === 'object' && !Array.isArray(o) && Object.hasOwn(o, key) ? (o as Record<string, unknown>)[key] : undefined;
  const plus = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
  const m = at(at(at(json, 'dealrar'), vem), kamera), skin = at(at(m, 'hud'), 'niva'), colour = at(m, 'ljusetsFarg'), sides = at(at(m, 'sidor'), 'kvot');
  if (!plus(skin)) return null;
  const c = Array.isArray(colour) && colour.length === 3 && colour.every(plus) ? colour as number[] : [1, 1, 1], y = luma(c);
  return {skin, colour: c.map(v => v / y), sides: plus(sides) ? sides : 1};
}
/** What the scene multiplies by: tone the room's picture (level included), level that level alone, pictureLeft and pictureRight the room at the picture's two edges; lamps the table's lamps' colour, lampLeft and lampRight a lamp on the picture's left and right side. */
export type RoomFromDealer = {tone: number[]; level: number; pictureLeft: number; pictureRight: number; lamps: number[]; lampLeft: number; lampRight: number};
/** The room and the table's lamps for `amount` (0 to 1) of the dealer's measured light (`light`), the room measured as `room` (null: not yet). Float32, as the shader gets them. */
export function roomFromDealer(light: MeasuredLight | null, room: RoomMeasure | null, amount: number): RoomFromDealer {
  const a = Math.min(1, Math.max(0, amount || 0)), L = ROOM_FROM_DEALER;
  if (!light || !a) return {tone: [1, 1, 1], level: 1, pictureLeft: 1, pictureRight: 1, lamps: [1, 1, 1], lampLeft: 1, lampRight: 1};
  // the side difference: the picture's left times the square root of the dealer's left over right, its right divided by it
  const half = Math.min(1 + L.sideReach, Math.max(1 / (1 + L.sideReach), light.sides ** (L.sides / 2))) ** a;
  const lamps = within(light.colour, L.tableReach).map(c => Math.fround(c ** a));
  let tone = [1, 1, 1], level = 1; const y = room ? luma(room.colour) : 0;
  if (room && room.level > 0 && y > 0 && room.colour.every(c => c > 0)) {
    level = Math.min(L.hi, Math.max(L.lo, L.share * light.skin / room.level)) ** a;
    // the tint that gives the room the light's colour (both of luminance 1), within reach, and the share `amount` of it
    const want = light.colour.map((c, k) => c / (room.colour[k] / y)), tint = within(want.map(c => c / luma(want)), L.reach).map(c => c ** a), ty = luma(tint);
    tone = tint.map(c => c / ty * level);
  }
  return {tone: tone.map(Math.fround), level: Math.fround(level), pictureLeft: Math.fround(half), pictureRight: Math.fround(1 / half), lamps, lampLeft: Math.fround(half), lampRight: Math.fround(1 / half)};
}
// Across the film's frame, where the light of the picture's left (the dealer's right side) turns into that of its right (the
// dealer's left side), frame x 0 to 1: the body is about 0.32 to 0.68 of it.
const SIDE_GLSL = 'uniform float sideOn; uniform vec3 sidePictureL, sidePictureR;';
// Output is premultiplied and sRGB-encoded, like the video.
const FRAGMENT = `varying vec4 vFilm; varying vec3 vWorld; uniform sampler2D map; uniform vec2 texel; uniform float shadow; uniform vec3 grade;
uniform sampler2D roomMap; uniform vec2 roomSize; uniform float wrap, roomExposure; ${SIDE_GLSL}
${FAN_GLSL}
void main(){
  if (vFilm.w <= 0.) discard;
  vec2 uv = vFilm.xy / vFilm.w * .5 + .5;
  if (uv.x < .001 || uv.x > .999 || uv.y < .001 || uv.y > .999) discard;
  vec4 film = texture2D(map, uv); float a = film.a; vec3 pm = film.rgb * a;
  // A shadow is dark and partly clear; the uniform shadow is how much of it is kept.
  float tone = max(pm.r, max(pm.g, pm.b)) / max(a, .001);
  float isShadow = (1. - smoothstep(.03, .12, tone)) * (1. - smoothstep(.7, .95, a));
  a *= mix(1., shadow, isShadow);
  if (a < .004) discard;
  vec4 o = vec4(pm * grade * fanShade(vWorld), a);
  // The room's light on the dealer's sides (dealerRoom; the tint over all of the film is in grade): the light of the picture's left turns into that of its right across the body.
  if (sideOn > .5) o.rgb *= mix(sidePictureL, sidePictureR, smoothstep(.32, .68, uv.x));
  // The room's light round the dealer's outline (a light wrap): where the film around a pixel is mostly clear, the pixel lies at
  // the dealer's edge, and the room that is seen right behind it there is added to it, as light from behind spills round a real
  // body. The room is read as it is shown (the curve of the scene's last pass).
  if (wrap > 0.) {
    float open = 0.; for (int i = 0; i < 8; i++) { float q = float(i) * .7853982; open += 1. - texture2D(map, uv + vec2(cos(q), sin(q)) * texel * 7.).a; }
    vec3 room = texture2D(roomMap, gl_FragCoord.xy / roomSize).rgb * roomExposure; room = pow(max(room / (1. + room) * 1.3, 0.), vec3(1. / 2.2));
    o.rgb += room * a * wrap * smoothstep(.06, .62, open / 8.);
  }
  gl_FragColor = o;
}`;

export function createFilmLayers(filmVP: T.Matrix4, light: Record<string, {value: unknown}>) {
  // One frame and one grade for both layers. texel: 1.4 pixels of the film's picture (setPicture).
  const map = {value: null as T.Texture | null}, grade = {value: new T.Vector3(1, 1, 1)}, texel = {value: new T.Vector2(1, 1)};
  const room = {roomMap: {value: null as T.Texture | null}, roomSize: {value: new T.Vector2(1, 1)}, roomExposure: {value: 1}};
  // the room's light on the dealer (setRoomLight): its tint lies in grade with the calibration's; the sides have their own
  const side = {sideOn: {value: 0}, sidePictureL: {value: new T.Vector3(1, 1, 1)}, sidePictureR: {value: new T.Vector3(1, 1, 1)}}; let calibrated = [1, 1, 1], tint = [1, 1, 1];
  const putGrade = () => grade.value.set(calibrated[0] * tint[0], calibrated[1] * tint[1], calibrated[2] * tint[2]);
  // (depthTest false: the film is drawn over the props, never behind them. Both layers lie behind the shoe and the box in the
  // scene's depth, the upright one at the dealer's edge, so the shoe's deck and cards hid the fingers that lie on the shoe in
  // the film, and the hand seemed to hang behind it (Jakob 2026-12-03). Where the film's own shoe covered the arm, the
  // cut-out has made the film clear, so our shoe shows there; the film is cut at the roll along the dealer's edge.)
  const material = () => new T.ShaderMaterial({vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: {...light, ...room, ...side, wrap: {value: 0}, shadow: {value: 1}, map, filmVP: {value: filmVP}, grade, texel}});
  const bodyMat = material(), tableMat = material();
  const body = new T.Mesh(new T.PlaneGeometry(10, 3), bodyMat), table = new T.Mesh(new T.PlaneGeometry(10, 2).rotateX(-Math.PI / 2), tableMat);
  // Neither layer is drawn before a film has given its first picture (setTexture).
  body.renderOrder = 5; table.renderOrder = 6; body.visible = table.visible = false;
  return {
    body, table,
    setTexture(texture: T.Texture) { map.value = texture; body.visible = table.visible = true; },
    /** No film: both layers are taken off and the table stands without a dealer (the page's Ingen, a sequence with nothing to play). */
    clear() { map.value = null; body.visible = table.visible = false; },
    /** The film camera's picture (pixels): the scene sets it when it builds under a camera (scen.ts rebuild). */
    setPicture(size: {width: number; height: number}) { texel.value.set(1.4 / size.width, 1.4 / size.height); },
    // Calibration of the film against the room: brightness, and warmth as red up and blue down by the same share. 1 and 0 leave the film as it is.
    setGrade(brightness: number, warmth: number) { calibrated = [brightness * (1 + warmth), brightness, brightness * (1 - warmth)]; putGrade(); },
    // The room's light on the dealer (lightOnDealer): the tint goes over the calibration above, the sides across the body. 1, 1, 1 everywhere is the film as it is.
    setRoomLight(light: DealerLight) { tint = light.tint; putGrade(); side.sidePictureL.value.set(light.pictureLeft[0], light.pictureLeft[1], light.pictureLeft[2]); side.sidePictureR.value.set(light.pictureRight[0], light.pictureRight[1], light.pictureRight[2]);
      side.sideOn.value = [...light.pictureLeft, ...light.pictureRight].some(v => v !== 1) ? 1 : 0; },
    // The room as the scene has just drawn it (before its tone curve; `exposure` is what that pass multiplies it by) and how much
    // of it is laid round the dealer's outline, 0 = none. Only the upright layer takes it: behind the hands lies the felt, not the room.
    setWrap(texture: T.Texture | null, width: number, height: number, exposure: number, amount: number) { room.roomMap.value = texture; room.roomSize.value.set(width, height); room.roomExposure.value = exposure; bodyMat.uniforms.wrap.value = texture ? amount : 0; },
    /** How much of the film's shadow on the felt is kept (the table layer): 1 as it is, 0 none. */
    setShadow(strength: number) { tableMat.uniforms.shadow.value = strength; },
    // The upright plane stands on the table edge and the table layer carries hands, cards and shadows.
    // `depth` makes the layers write depth, which the focus blur reads.
    place(edgeZ: number, depth = false) { table.position.set(0, 0.0015, edgeZ + 1); body.position.set(0, 1.5, edgeZ); bodyMat.depthWrite = tableMat.depthWrite = depth; },
  };
}

// One piece of film: source frames start … end − 1 of a clip. end null = to the clip's last frame, read from its length once
// it is loaded. `fps`: the film's own frames per second when it is not 30; start, end and every frame number of the part are
// counted in the film's own frames. Every film is muted.
export type Part = {path: string; start?: number; end?: number | null; fps?: number};
/** What the queue says about a part: its film cannot be read or played (not there, or not a film the browser plays), or its picture is not the camera's shape. */
export type FilmProblem = 'spelas inte' | 'bildform';
// cued: waits paused on its first frame; cueing: is on its way there (ready says how it went); played: has been on screen
// playing; off: takes its listeners away.
type Player = {i: number; path: string; start: number; end: number | null; fps: number; video: HTMLVideoElement; texture: T.VideoTexture;
  ready: Promise<boolean>; cued: boolean; cueing: boolean; played: boolean; failed: boolean; off: AbortController};
const FPS = 30;
/**
 * The source frame a video time lies in: the one rule of the queue, for a presented frame's media time and for currentTime alike.
 * A frame's media time comes in whole microseconds in an MP4, so the start of frame 58 reads 1.933333 s, 57.99999 frames, and in
 * whole milliseconds in a WebM (the cut-out clips), so at 24 fps frame 2 reads 0.083 s, 1.992 frames. The margin, half a
 * millisecond and a thousandth of a frame, reads both as the frame they start, and stays far below the half frame that a seek
 * or a playing clock sits past a frame start. (Until 2026-12-02 it was the thousandth alone, and a WebM's frames 2, 5, 17 …
 * read one too low.)
 */
export const frameAtTime = (seconds: number, fps = FPS): number => Math.floor(seconds * fps + 5e-4 * fps + 1e-3);
/** How many parts after the one on screen wait loaded on their first frame, so that a join does not wait on the disk; the others have no element. */
export const AHEAD = 2;
/**
 * A film's texture that is taken anew from its video at every drawn picture while the film plays, so that each picture shows
 * the frame Chrome has for it. A video that is only drawn into WebGL gets its next frame when it is uploaded, and three uploads
 * it when the browser has said a new frame is there (VideoTexture: requestVideoFrameCallback), which it only says after an
 * upload: the two went every other picture, so a 24 fps film lost every third frame, and a film that had just started stood on
 * its first frame until Chrome's timer for unseen video, a quarter of a second, when the first upload came before its clock.
 * Taken when the film's own clock came to another frame, the frames stood one or four screen frames where two or three are
 * right, Chrome's choice of frame and the clock parting near a frame's start. (All measured 2026-12-02 by the frame drawn, in
 * slask/scenen/dealer-i-scenen/.) three calls update() once per drawn picture while the texture is in use; a paused film is
 * taken only when the queue says so (show, a step).
 */
class FilmTexture extends T.VideoTexture {
  update() { super.update(); const v = this.image as HTMLVideoElement; if (!v.paused && v.readyState >= 2) this.needsUpdate = true; }
}
/**
 * Whether a join is due at the picture the scene draws now (`now`, performance.now's clock; tick): the part on screen showed a
 * frame at `shownAt` (the time the browser gave for it) with `frames` frames of its film left to stand, that one included (1 for
 * its last frame, 2 for the one before it, so that a browser that skips the last frame's notice still joins on time), each
 * 1000 / fps ms. A picture drawn now is seen about one screen frame (`screen` ms) later: due when that is nearer the end of the
 * last frame than the next picture would be. A join made by a timer came 10 to 35 ms late, the scene's drawing holding the page
 * (measured 2026-12-02 in slask/scenen/dealer-i-scenen/), and the last frame of a part stood a frame too long.
 */
export const joinDue = (shownAt: number, fps: number, frames: number, now: number, screen: number) => now + screen >= shownAt + frames * 1000 / fps - screen / 2;
/**
 * Where in its first frame a part waits, a share of the frame: just past its start, so that the decoder lands on that frame
 * and a clock started at the join has almost the whole frame before the next. Waiting in its middle, the next frame came before
 * the first was drawn, and the first frame of a part was lost at its join; waiting here, it is seen for one screen frame, as
 * Chrome gives the frames a little ahead of their clock (measured 2026-12-02 by the frame drawn; started a picture later, the
 * first frame stood four screen frames and the second one).
 */
export const CUE_AT = 0.1;
/** How far into a part (a share of its length) the parts after it are made ready: away from the joins, where Chrome's work on another element held the part that had just started (measured 2026-12-02). */
export const PREPARE_AT = 0.4;

/**
 * Parts played as a chain, round to the first again after the last. Each part has a video element of its own, and the parts
 * just after the one on screen (AHEAD) wait loaded and paused just past the start of their first frame (CUE_AT), so that a join
 * only shows a picture that is already decoded and starts its clock. A join is made in the picture the scene draws (tick, which
 * the scene calls before it draws): the part on screen keeps its last frame for one frame of its film (joinDue), then the next
 * comes on (frames of a part with a known end; a part with none goes on when its film has ended, and a scene that does not draw
 * gets its join from a timer). A part whose film cannot be played is said (onProblem) and passed over; one whose picture has
 * another shape than the camera's (cameraFrame) is said and played. onShow(null) when there is nothing to show.
 */
export function createPlayers(onShow: (texture: T.Texture | null, path: string) => void, onChange: () => void,
  onProblem: (path: string, problem: FilmProblem) => void = () => {}, cameraFrame: () => {width: number; height: number} = () => ({width: 16, height: 9})) {
  let parts: Part[] = [], live = new Map<number, Player>(), current = 0, paused = false, gone = false, round = 0;
  // joining: a join is on its way (due at a drawn picture, or waiting on the next part), so that the end of the film does not
  // start a second one. due: the join the part on screen has timed (its frame, and the frames left); swap: the timer behind it.
  // lastTick, screen: the time of the last drawn picture and the time between pictures.
  let joining = false, swap: ReturnType<typeof setTimeout> | null = null, due: {shown: number; frames: number; fps: number} | null = null, lastTick = NaN, screen = 1000 / 60;
  // What dispose() has to reach: every listener hangs on its part's signal, and every frame request and timer is kept until it
  // fires, so that a queue that is taken down leaves nothing behind that could call back into it.
  const asked = new Map<HTMLVideoElement, Set<number>>(), timers = new Set<ReturnType<typeof setTimeout>>();
  const listen = (p: Player, type: string, call: () => void, once = false) => p.video.addEventListener(type, call, {once, signal: p.off.signal});
  const frameCall = (v: HTMLVideoElement, call: VideoFrameRequestCallback) => { let ids = asked.get(v); if (!ids) asked.set(v, ids = new Set()); const own = ids, id = v.requestVideoFrameCallback((now, meta) => { own.delete(id); call(now, meta); }); own.add(id); };
  const later = (call: () => void, ms: number) => { const id = setTimeout(() => { timers.delete(id); call(); }, ms); timers.add(id); return id; };
  const clearSwap = () => { if (swap !== null) { clearTimeout(swap); timers.delete(swap); swap = null; } due = null; };
  const stopJoin = () => { clearSwap(); joining = false; };
  // An element let go of: its listeners go, it is stopped, its frame requests cancelled, its source dropped (the browser frees the decoder) and its texture freed.
  const drop = (p: Player) => { p.off.abort(); p.video.pause(); for (const id of asked.get(p.video) ?? []) p.video.cancelVideoFrameCallback(id); asked.delete(p.video); p.video.removeAttribute('src'); p.video.load(); p.texture.dispose(); };
  const show = (i: number) => { const p = live.get(i)!; current = i; joining = false; p.texture.needsUpdate = true; onShow(p.texture, p.path); onChange(); };
  // A start the browser refuses (a page that must be touched first, a film it cannot play) leaves the queue paused, and the page
  // is told, so that it never shows a film as playing that stands still; Space starts it again (toggle). A start that a pause cut
  // short (AbortError) is no refusal.
  const play = (p: Player) => { p.cued = false; p.played = true; p.video.play().catch((error: unknown) => { if (gone || (error as {name?: string} | null)?.name === 'AbortError') return; paused = true; onChange(); }); };
  // Just past the start of the part's first frame (CUE_AT), also for frame 0: an element that has never been seeked takes about a
  // quarter of a second to get going and drops its first frames.
  const startTime = (p: Player) => (p.start + CUE_AT) / p.fps;
  // The media time of the frame an element last presented: the frame its texture holds. currentTime is the element's clock and runs
  // ahead of that frame, by up to a frame's time. Forgotten when the queue moves an element (the next frame it presents sets it
  // anew), and not believed when it lies far from the clock.
  const presented = new WeakMap<HTMLVideoElement, number>();
  const moveTo = (video: HTMLVideoElement, seconds: number) => { presented.delete(video); video.currentTime = seconds; };
  const shownAt = (video: HTMLVideoElement) => { const at = presented.get(video); return at !== undefined && !video.seeking && Math.abs(at - video.currentTime) < 0.25 ? at : video.currentTime; };
  // A part's element brought to wait paused on its first frame: true when it does, false when its film cannot be played. A seek
  // the browser never reports done (seeked) is taken as done after three seconds, so that the chain never hangs on it.
  const cue = (p: Player): Promise<boolean> => {
    p.cued = false; p.cueing = true;
    return p.ready = new Promise<boolean>(resolve => {
      let over = false; const done = (ok: boolean) => { if (over) return; over = true; p.cueing = false; p.cued = ok && !p.failed; resolve(p.cued); };
      const go = () => { const t = startTime(p); p.video.pause(); if (Math.abs(p.video.currentTime - t) < 1e-4) done(true); else { listen(p, 'seeked', () => done(true), true); moveTo(p.video, t); later(() => done(p.video.readyState >= 2), 3000); } };
      if (p.failed) done(false); else if (p.video.readyState >= 2) go(); else { listen(p, 'loadeddata', go, true); listen(p, 'error', () => done(false), true); }
    });
  };
  const readyNow = (p: Player): Promise<boolean> => p.failed ? Promise.resolve(false) : p.cued ? Promise.resolve(true) : p.cueing ? p.ready : cue(p);
  // The part on screen has shown one of its last two frames: the next comes on in the picture drawn when the last has stood for one
  // frame of its film (tick, joinDue). The last frame's notice, after the one before it, times it anew. The timer is for a scene
  // that does not draw (stopped, a page in the background): it makes the join a little after that time.
  const timeJoin = (p: Player, shown: number, frames: number) => { clearSwap(); joining = true; due = {shown, frames, fps: p.fps};
    swap = later(() => { swap = null; if (due) { due = null; advance(); } }, Math.max(0, shown + frames * 1000 / p.fps - performance.now()) + 100); };
  const make = (i: number): Player => {
    const part = parts[i], video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = part.path;
    const texture = new FilmTexture(video); texture.colorSpace = T.NoColorSpace; texture.minFilter = texture.magFilter = T.LinearFilter; texture.generateMipmaps = false;
    const p: Player = {i, path: part.path, start: part.start ?? 0, end: part.end ?? null, fps: part.fps ?? FPS, video, texture, ready: Promise.resolve(false), cued: false, cueing: false, played: false, failed: false, off: new AbortController()};
    const onScreen = () => live.get(i) === p && current === i && !paused && !joining;
    // frames left to stand, the one shown included, once the part is at its last two frames; 0 before that. A join already timed
    // from the frame before the last is timed anew from the last.
    const left = (seconds: number) => { if (p.end === null) return 0; const n = p.end - frameAtTime(seconds, p.fps); return n <= 2 ? Math.max(1, n) : 0; };
    const timing = (n: number) => n && (onScreen() || n === 1 && due?.frames === 2 && live.get(i) === p && current === i && !paused);
    if (typeof video.requestVideoFrameCallback === 'function') { const note = (now: number, meta: VideoFrameCallbackMetadata) => { presented.set(video, meta.mediaTime); const n = left(meta.mediaTime); if (timing(n)) timeJoin(p, meta.expectedDisplayTime ?? now, n); frameCall(video, note); }; frameCall(video, note); }
    else listen(p, 'timeupdate', () => { const n = left(video.currentTime); if (timing(n)) timeJoin(p, performance.now(), n); });
    listen(p, 'ended', () => { if (onScreen()) advance(); });
    // A part without an end ends at its film's last frame, read from its length; a picture of another shape is said.
    listen(p, 'loadedmetadata', () => { if (p.end === null && Number.isFinite(video.duration) && video.duration > 0) p.end = Math.max(p.start + 1, Math.round(video.duration * p.fps)); if (!sameShape(video.videoWidth, video.videoHeight, cameraFrame())) onProblem(p.path, 'bildform'); }, true);
    listen(p, 'error', () => { if (p.failed) return; p.failed = true; onProblem(p.path, 'spelas inte'); if (current === i && live.get(i) === p && !joining) advance(); });
    cue(p); return p;
  };
  const prepare = (i: number): Player => { let p = live.get(i); if (!p) live.set(i, p = make(i)); return p; };
  // The part at `at` and the AHEAD after it have elements, those after it waiting on their first frame; every other is let go of.
  // One that has played and comes round again (a short sequence) gets a new element, as every part of a long sequence does: an
  // element that played and was taken back to its start held its first frame for a quarter of a second at more of the joins
  // (Chrome, measured 2026-12-02: 4 joins in 19, a new element 1 in 20). The part on screen is let go of only when another has come on.
  function keepNear(at: number) {
    const keep = new Set([at]); for (let k = 1; k <= Math.min(AHEAD, parts.length - 1); k++) keep.add((at + k) % parts.length);
    for (const [i, p] of live) if ((!keep.has(i) || i !== at && p.played) && i !== current) { drop(p); live.delete(i); }
    for (const i of keep) { const p = prepare(i); if (i !== at && !p.cued && !p.cueing && !p.failed) void cue(p); }
  }
  // After a join the parts after it are made ready a while into the part that came on (PREPARE_AT of its length): work on another
  // element at the moment a part starts held that part on its first frame for about a quarter of a second while its clock
  // ran, half of the joins (Chrome, measured 2026-12-02 in slask/scenen/dealer-i-scenen/); made ready later, one join in twenty.
  const prepareLater = (n: number, r: number) => { const p = live.get(n)!, length = p.end === null ? 0.75 : (p.end - p.start) / p.fps;
    later(() => { if (r === round && !gone && current === n) keepNear(n); }, Math.round(PREPARE_AT * length * 1000)); };
  // The first part from `from` on (round the end) whose film plays, waiting on its first frame; null when none does.
  async function firstFrom(from: number, r: number): Promise<number | null> {
    for (let k = 0; k < parts.length; k++) {
      const n = (from + k) % parts.length; keepNear(n);
      const ok = await readyNow(live.get(n)!);
      if (r !== round || gone) return null;
      if (ok) return n;
    }
    return null;
  }
  // The join: the next part that plays comes on its waiting first frame and starts its clock; the one before stops where it is.
  // When the next part waits ready, at once (in the picture being drawn, from tick); otherwise when one is ready.
  function advance() {
    if (gone || !parts.length) return;
    clearSwap(); joining = true; const r = round, from = current, before = live.get(from);
    const swapTo = (n: number) => { if (paused) { joining = false; return; } before?.video.pause(); show(n); play(live.get(n)!); prepareLater(n, r); };
    const next = (from + 1) % parts.length, waiting = live.get(next);
    if (next !== from && waiting?.cued) { swapTo(next); return; }
    void (async () => {
      for (let k = 1; k <= parts.length; k++) {
        // (the only part that plays is the one on screen: it is taken back to its first frame)
        const i = (from + k) % parts.length, ok = await readyNow(prepare(i));
        if (r !== round || gone) return;
        if (ok) { swapTo(i); return; }
      }
      joining = false;
    })();
  }
  async function load(list: Part[]) {
    if (gone) return;
    // (the film that was on screen goes at once: its elements are emptied, and nothing is shown until the new one has a picture)
    round++; stopJoin(); if (live.size) onShow(null, ''); for (const p of live.values()) drop(p); live.clear(); parts = list; current = 0;
    const r = round, n = parts.length ? await firstFrom(0, r) : null;
    if (r !== round || gone) return;
    if (n === null) { onShow(null, ''); onChange(); return; }
    show(n); if (!paused) play(live.get(n)!);
  }
  // From the start again: the first part that plays, on its first frame (the part on screen stays until then).
  async function restart() {
    if (gone || !parts.length) return;
    round++; stopJoin(); for (const p of live.values()) p.video.pause();
    const r = round, n = await firstFrom(0, r);
    if (r !== round || gone || n === null) return;
    show(n); if (!paused) play(live.get(n)!);
  }
  async function seek(i: number, seconds: number) {
    if (gone) return;
    const player = live.get(i); if (!player) return;
    paused = true; stopJoin(); for (const p of live.values()) p.video.pause(); const v = player.video; player.cued = false;
    await new Promise<void>(resolve => { const done = () => { if (typeof v.requestVideoFrameCallback === 'function') { const fallback = later(resolve, 250); frameCall(v, () => { clearTimeout(fallback); timers.delete(fallback); resolve(); }); } else later(resolve, 60); };
      if (Math.abs(v.currentTime - seconds) < 1e-4 && v.readyState >= 2) done(); else { listen(player, 'seeked', done, true); moveTo(v, seconds); } });
    if (gone || live.get(i) !== player) return;
    show(i);
  }
  // Space: pause, or go on. A part whose film has ended while the queue stood (a pause in the middle of a join) goes on to the next.
  function toggle(force?: boolean) {
    if (gone) return; paused = force ?? !paused; const p = live.get(current);
    if (paused) { stopJoin(); p?.video.pause(); } else if (p) { if (p.video.ended) advance(); else play(p); }
    onChange();
  }
  return {
    load, toggle, restart,
    /** The scene is about to draw a picture (`now`: its animation frame's time, performance.now's clock): a join that is due is made in it. */
    tick(now: number) {
      if (now > lastTick) screen = Math.min(50, Math.max(4, now - lastTick)); lastTick = now;
      if (gone || paused || !due || !joinDue(due.shown, due.fps, due.frames, now, screen)) return;
      due = null; advance();
    },
    // Takes the queue down for good, for a page that goes away: every element it made is stopped and emptied, its frame
    // requests and listeners go, its texture is freed, and pending timers are cleared. Neither onShow nor onChange is called
    // again; every later call is a no-op and the getters say there is no film.
    dispose() {
      if (gone) return; gone = true; paused = true; stopJoin();
      for (const p of live.values()) drop(p); live.clear(); parts = []; current = 0;
      for (const id of timers) clearTimeout(id); timers.clear();
      for (const [v, ids] of asked) for (const id of ids) v.cancelVideoFrameCallback(id); asked.clear();
    },
    // Half a frame past the frame start, so the decoder lands on that frame and not the one before it.
    // Stays inside the part on screen.
    step(frames: number) { const p = live.get(current); if (!p) return Promise.resolve(); const last = (p.end ?? Math.max(1, Math.round(p.video.duration * p.fps))) - 1, at = Math.max(p.start, Math.min(last, frameAtTime(shownAt(p.video), p.fps) + frames)); return seek(current, (at + 0.5) / p.fps); },
    get paused() { return paused; }, get path() { return live.get(current)?.path ?? ''; },
    /** The part on screen, counted from 0 in the list load was given, and how many there are. */
    get index() { return current; }, get count() { return parts.length; },
    // Source frame of the film on screen, by the queue's one rule (frameAtTime): the frame the element last presented, which is
    // the one in its texture (shownAt).
    frame() { const p = live.get(current); return p ? frameAtTime(shownAt(p.video), p.fps) : 0; },
  };
}
