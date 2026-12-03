// The 3D scene: film camera, view camera, background blur, focus and the final picture.
// Order of drawing: the room into a half-size target, blurred by distance; then table and film on top.
// With focus off, table and film are drawn straight to the screen and stay sharp (the look of checkpoint v1).
// With focus on, they go through a full-size target and are blurred by their own distance from the focus.
import * as T from 'three';
import {aimCorrection, cloudLevel, filmToScene, flickerLevel, setupBets, setupCamera, setupSpots, viewFovDeg, type FilmCamera} from './geometri.ts';
import {STANDARD, type Grundljus} from '../standarden/standard.ts';
import {createFilmLayers, createPlayers, lightLevel, lightOnDealer, pictureLevel, placeFilmCamera, roomFromDealer, roomGlow, type DealerLight, type FilmProblem, type MeasuredLight, type RoomFromDealer, type RoomGlow, type RoomMeasure} from './film.ts';
import {baseLamps, createFanLight} from './ljus.ts';
import {ROOM_VIEW, createRooms, roomEyeHeight, type Panorama, type RoomId} from './rum.ts';
import {CHANGE_FRAGMENT, SHIMMER_GLSL, readyFrom, retake, roomChange, shiftProgress, shimmerLevel} from './rumsbyte.ts';
import {createTable, isRunwayCloth, lightFromAbove, tableUnder, type TableBase, type TableCloth, type TableSurface} from './bord.ts';
import {createRailExtras} from './mugghallare.ts';
import {createSmoke} from './rok.ts';
import {withoutRetiredMarks} from './nycklar.ts';
import type {ShoeLook} from './sko-och-lada.ts';

export type SceneState = {
  // horizon: degrees the room's horizon is raised (lowered when negative) from the room's own (Room.horizon in rum.ts): more floor or more ceiling.
  room: RoomId; blur: number; depthBlur: boolean; dofRange: number; exposure: number; panoramaTurn: number; horizon: number;
  mode: 'look' | 'lean'; yaw: number; pitch: number; zoom: number; dx: number; dy: number; dz: number; aim: boolean; sway: boolean; guides: boolean;
  format: 'desk' | 'mob' | 'fill'; logo: string; felt: string;
  shadow: number; // how much of the film's shadow on the felt is kept (setShadow in film.ts)
  focus: 'off' | 'dealer' | 'manual'; focusDistance: number; tolerance: number;
  fan: boolean; fanStrength: number; fanPeriod: number;
  cups: boolean; base: TableBase; surface: TableSurface; roomLight: number; tableSize: number;
  clock: boolean; dust: number; flicker: boolean; flickerEvery: number; flickerStrength: number;
  filmBright: number; filmWarm: number; wrap: number;
  roomShift: 'cut' | 'shimmer'; roomShiftSeconds: number;
  // marks: the kinds of print on the felt ("all", "none" or a comma list, FELT_MARKS). cloth: the felt's colour and weave (print, or
  // runway: the felt of a generated photograph of the table). lamp: share of the table's light from a lamp above the dealer (0 to 1).
  marks: string; cloth: TableCloth; lamp: number;
  // roomLife: films over the people of a panorama, where the room has them (ROOM_LIFE in rum.ts). dealerRoom: share of the
  // room's light the film takes, a panorama's or a built room's (0 to 1; lightOnDealer in film.ts). All of it from the start
  // (Jakob 2026-12-03: the dealer's light follows the room he is put in); DEALER_LIGHT's bounds were tuned for all of it.
  roomLife: boolean; dealerRoom: number;
  // roomFromDealer: the other way round, share of the dealer's measured light the room and the table's lamps take (0 to 1;
  // roomFromDealer in film.ts, the light set with setDealerLight). 0, or no dealer with a measured light: nothing changes.
  roomFromDealer: number;
  smoke: number; // low smoke over the table, 0 to 1 (rok.ts); 0 is none
  // baseLight: the table, the shoe and the box lit by the base light (standarden/standard.ts GRUNDLJUS), the doll studio's lamps
  // that the dealer in the film is lit by; off, by the scene's own warm light from the picture's left.
  baseLight: boolean;
  shoe: ShoeLook; // the shoe and the discard box: the real ones of the scene, or Docka's (sko-och-lada.ts liveProps)
};
export const DEFAULTS: SceneState = {
  room: 'salong', blur: 11, depthBlur: true, dofRange: 4.5, exposure: 1, panoramaTurn: 90, horizon: 0,
  mode: 'look', yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0, dz: 0, aim: true, sway: false, guides: false,
  format: 'desk', logo: 'SCOUT GAMING', felt: 'green',
  shadow: 1,
  focus: 'off', focusDistance: 1.5, tolerance: 0.4,
  fan: false, fanStrength: 0.16, fanPeriod: 5,
  // surface: Skannat material 2 since 2026-12-03 (Jakob, nr 417: "Strålande. Alla bättre material, hur får jag dem in i Scenen?")
  cups: true, base: 'column', surface: 'skannat-2', roomLight: 1, tableSize: 1,
  clock: false, dust: 0, flicker: false, flickerEvery: 20, flickerStrength: 0.6,
  filmBright: 1, filmWarm: 0, wrap: 0,
  roomShift: 'cut', roomShiftSeconds: 2.6,
  marks: 'all', cloth: 'print', lamp: 0,
  roomLife: false, dealerRoom: 1, roomFromDealer: 0,
  smoke: 0,
  baseLight: true,
  shoe: 'verklig',
};
// rooms: the panorama rooms of the register (rum.json, readRegister in rum.ts); without it the first three, at urls.
// builtLight, builtGlow: the built rooms' base lights by id and the light each gives the dealer's front and sides (the register's
// builtRooms, rum.ts readRegister), which the dealer takes with dealerRoom; a built room without them leaves him as he is.
// builtHorizon: the built rooms' own horizons (the same), 0 for one without.
// The scene is built at the live table (standarden/standard.ts): its own camera, picture, table, card places and bet marks.
// onMissingRoom, onMissingPicture: a room's picture, or a picture of the table (its file), that cannot be read, for the page to say.
// onFilmProblem: a clip of the dealer's film that cannot be played, or whose picture is not the camera's shape (film.ts FilmProblem).
export type SceneData = {urls: {panorama: string; la: string; skog: string}; rooms?: Panorama[]; builtLight?: Readonly<Record<string, Grundljus>>; builtGlow?: Readonly<Record<string, RoomGlow>>; builtHorizon?: Readonly<Record<string, number>>; onChange: () => void; onMissingRoom: (room: RoomId) => void; onMissingPicture?: (file: string) => void;
  onFilmProblem?: (path: string, problem: FilmProblem) => void};

// The film frame the cameras start with, before the scene is built under its film camera (rebuild): the live table's.
const W = STANDARD.bild.width, H = STANDARD.bild.height, RAD = Math.PI / 180;
// How the prefiltered room is turned against the sphere that shows it, radians. Checked 2026-11-11 with a black test picture
// with coloured discs and a mirror ball on the felt lit by the table's own map: each disc lies on the ball on the side where
// the sphere shows it behind the dealer, for a mirrored and for a right-way-round room, so 0.
const ROOM_TURN = 0;
const FS_VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// mode 0: even blur. mode 1: blur grows with distance behind the dealer (an artistic ramp, the v1 look).
// mode 2: lens, blur grows with the distance from the focus; a sample only spreads as far as its own blur reaches,
// so something in focus does not smear into what is blurred next to it. Its amount is 0 inside the tolerance band and
// grows toward 1 far away: behind the focus the thin-lens shape (1 - focus / distance), in front of it the mirror image,
// which is gentler than a real lens, so the near felt does not dissolve when the dealer is sharp.
const BLUR_FRAGMENT = `varying vec2 vUv; uniform sampler2D map, depthMap; uniform vec2 dir; uniform float near, far, mode, start, range, focus, tol;
float amount(vec2 uv){
  if (mode < .5) return 1.;
  float z = texture2D(depthMap, uv).x, dist = near * far / (far - (far - near) * z);
  if (mode < 1.5) return mix(.08, 1., smoothstep(start, start + range, dist));
  return clamp((abs(dist - focus) / max(dist, focus) - tol) / (1. - tol), 0., 1.);
}
void main(){
  float c = amount(vUv), w = 0.; vec4 s = vec4(0.);
  for (int i = -7; i <= 7; i++) {
    vec2 uv = vUv + dir * c * float(i); float g = exp(-float(i * i) / 10.);
    if (mode > 1.5 && i != 0) g *= clamp((amount(uv) * 3. - abs(float(i)) * c / 2.2) * 8. + 1., 0., 1.);
    s += clamp(texture2D(map, uv), 0., 64.) * g; w += g; // bounded: one pixel without a number would become a black square
  }
  gl_FragColor = s / w;
}`;
// Room: exposure, the dealer's light on it (roomFromDealer in film.ts: a level and a tint, and his side difference from the
// picture's left edge to its right), a soft shoulder, vignette, sRGB. Foreground (already sRGB, premultiplied) goes on top unchanged.
const OUT_HEAD = `varying vec2 vUv; uniform sampler2D map, fg; uniform float exposure, useFg; uniform vec3 roomTone; uniform vec2 roomSides;
vec3 dealerLit(vec2 uv){ return roomTone * mix(roomSides.x, roomSides.y, uv.x); }`;
const OUT_TAIL = `c = c / (1. + c) * 1.3;
  c *= mix(.62, 1., smoothstep(1.05, .35, length((vUv - .5) * vec2(1.25, 1.1))));
  c = pow(max(c, 0.), vec3(1. / 2.2));
  if (useFg > .5) { vec4 f = texture2D(fg, vUv); c = f.rgb + c * (1. - f.a); }
  gl_FragColor = vec4(c, 1.);
}`;
const OUT_FRAGMENT = `${OUT_HEAD}
void main(){
  vec3 c = texture2D(map, vUv).rgb * exposure * dealerLit(vUv); ${OUT_TAIL}`;
// The same picture while a change of room is under way: the shimmer (rumsbyte.ts) lies over the room and under the
// foreground. It is light added to the room before the shoulder, and a curtain that hides part of the room behind it.
const SHIFT_OUT_FRAGMENT = `${OUT_HEAD}
${SHIMMER_GLSL}
void main(){
  vec2 bent; vec4 over = shimmerOver(vUv, bent); vec3 c = texture2D(map, bent).rgb * exposure * dealerLit(vUv) * (1. - over.a) + over.rgb; ${OUT_TAIL}`;
// The room as it is shown, measured for the dealer's light on it (measureRoom below): the room's picture (linear, before its
// exposure) over the area from `from` (the table's edge on the screen) up, read as `cells`, each the mean of 4 × 4 samples.
const PROBE_FRAGMENT = `varying vec2 vUv; uniform sampler2D map; uniform vec2 from, size, cells;
void main(){
  vec2 cell = floor(vUv * cells); vec3 s = vec3(0.);
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) s += clamp(texture2D(map, from + (cell + (vec2(float(i), float(j)) + .5) / 4.) / cells * size).rgb, 0., 64.);
  gl_FragColor = vec4(s / 16., 1.);
}`;

export function createScene(canvas: HTMLCanvasElement, host: HTMLElement, data: SceneData) {
  const state: SceneState = {...DEFAULTS};
  const renderer = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true}); renderer.autoClear = false;
  // roomCam: the camera the room behind the dealer is drawn through, the scene's view tilted by the room's horizon (ROOM_VIEW in rum.ts; updateView, aimRoom).
  const roomCam = new T.PerspectiveCamera(40, W / H, 0.05, 200);
  const bg = new T.Scene(), fg = new T.Scene(), view = new T.PerspectiveCamera(40, W / H, 0.05, 200), filmCam = new T.PerspectiveCamera(40, W / H, 0.05, 200), filmVP = new T.Matrix4();
  const light = createFanLight(), film = createFilmLayers(filmVP, light.uniforms), table = createTable(light.hook, data.onMissingPicture), rail = createRailExtras(light.hook), smoke = createSmoke(), rooms = createRooms(bg, data.urls, data.onMissingRoom, data.rooms, data.builtHorizon);
  // The table's light: the base light (baseLight, the doll studio's lamps at the doll film's exposure), or the scene's own.
  const sun = new T.DirectionalLight(0xfff1dd, 1.6); sun.position.set(-1.5, 3, 2.5);
  const ownLight = [new T.AmbientLight(0xffe6cc, 1.1), sun], baseLight = baseLamps(STANDARD.ljus, STANDARD.ljus.exponering);
  fg.add(film.body, film.table, table.group, rail.group, smoke.group, ...ownLight, baseLight, ...rooms.front);
  // The dealer's film (film.ts createPlayers): a sequence of clips the page loads (players.load), shown on the film layers; with none the layers are off.
  const players = createPlayers((texture, _path) => { if (texture) film.setTexture(texture); else film.clear(); }, data.onChange, (path, problem) => data.onFilmProblem?.(path, problem), () => camera.frame);
  let camera: FilmCamera = setupCamera(STANDARD), pitch = 0, edgeZ = -1, guides: T.Group | null = null;
  const under = () => tableUnder(state.tableSize);
  const cardsNow = () => setupSpots(STANDARD, camera), betsNow = () => setupBets(STANDARD, camera);
  let focusNow = NaN, focusWhat = '', lastSeconds = NaN, moved = false;
  // Things another page adds: props lying on the table (built with the table, drawn under the film); apply: the state, each
  // time it is applied (the shoe's look).
  type Prop = {group: T.Object3D; build(edgeZ: number): void; apply?(state: SceneState): void};
  const props: Prop[] = []; let built = false;
  // gone: the scene has been taken down (dispose below).
  let gone = false;

  // ---- post chain ---------------------------------------------------------------------------
  const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsQuad = new T.Mesh(new T.PlaneGeometry(2, 2)), fsScene = new T.Scene(); fsQuad.frustumCulled = false; fsScene.add(fsQuad);
  const shader = (fragmentShader: string, uniforms: Record<string, {value: unknown}>) => new T.ShaderMaterial({vertexShader: FS_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false});
  const blurMat = shader(BLUR_FRAGMENT, {map: {value: null}, depthMap: {value: null}, dir: {value: new T.Vector2()}, near: {value: 0.05}, far: {value: 200}, mode: {value: 0}, start: {value: 2}, range: {value: 8}, focus: {value: 1.5}, tol: {value: 0.3}});
  // (the room's picture and the dealer's light on it, one pair for both out passes: roomTone and roomSides)
  const dealerOnRoom = {roomTone: {value: new T.Vector3(1, 1, 1)}, roomSides: {value: new T.Vector2(1, 1)}};
  const outMat = shader(OUT_FRAGMENT, {map: {value: null}, fg: {value: null}, exposure: {value: 1}, useFg: {value: 0}, ...dealerOnRoom});
  const shiftMat = shader(SHIFT_OUT_FRAGMENT, {map: {value: null}, fg: {value: null}, exposure: {value: 1}, useFg: {value: 0}, shimmer: {value: 0}, glitter: {value: 0}, pixels: {value: new T.Vector2(1, 1)}, ...dealerOnRoom});
  const changeMat = shader(CHANGE_FRAGMENT, {from: {value: null}, to: {value: null}, gainFrom: {value: 1}, gainTo: {value: 1}, change: {value: 0}, aspect: {value: 1}});
  const probeMat = shader(PROBE_FRAGMENT, {map: {value: null}, from: {value: new T.Vector2()}, size: {value: new T.Vector2(1, 1)}, cells: {value: new T.Vector2(1, 1)}});
  type Target = T.WebGLRenderTarget;
  let half: Target[] = [], full: Target[] = [], size = '';
  // A change of room with the shimmer (rumsbyte.ts). What the room's path needs to know about a room is its look: the
  // state is the look of the room that is showing or coming in, and the room that is going out keeps the look it had when
  // the change was asked for. A picture is a room as drawn: the target it is in and the exposure it is to be shown with.
  type Look = Pick<SceneState, 'room' | 'blur' | 'depthBlur' | 'dofRange' | 'exposure' | 'panoramaTurn' | 'horizon'>;
  type Picture = {target: Target; exposure: number};
  // from: the outgoing room, drawn live; null when the outgoing picture is a still in `held` (a change asked for during a
  // change). began: the scene's time at which the course started, NaN until the next drawn frame gives it. glitterFrom: the
  // time the glitter counts from, which a second change leaves alone. lead: the progress the course started at. seen, ready:
  // the second of the course at which the new room's picture was first there, and the one from which the course may go on.
  // warm: the new room has been drawn once with its picture. take: the picture on screen is to be kept as the outgoing still.
  type Shift = {from: Look | null; seconds: number; began: number; glitterFrom: number; lead: number; seen: number; ready: number; warm: boolean; take: boolean; progress: number};
  // held: the one extra half-size target, for the outgoing room while both are drawn. shown: the room picture last put on screen.
  let shift: Shift | null = null, held: Target | null = null, shown: Picture | null = null;
  const target = (w: number, h: number, depth: boolean, samples = 0): Target => {
    const options = {type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: depth, samples};
    if (!depth) return new T.WebGLRenderTarget(w, h, options);
    const depthTexture = new T.DepthTexture(w, h); depthTexture.type = T.UnsignedIntType; depthTexture.minFilter = depthTexture.magFilter = T.NearestFilter;
    return new T.WebGLRenderTarget(w, h, {...options, depthTexture});
  };
  const dispose = (list: Target[]) => { for (const t of list) { t.depthTexture?.dispose(); t.dispose(); } };
  // The full-size foreground targets exist only while focus is on.
  function targets() {
    const w = canvas.width, h = canvas.height, key = `${w}x${h}`;
    if (key !== size) { dispose(half); dispose(full); full = []; size = key; shown = null; const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); half = [target(hw, hh, true), target(hw, hh, false), target(hw, hh, false)]; }
    if (state.focus !== 'off' && !full.length) full = [target(w, h, true, 4), target(w, h, false), target(w, h, false)];
    if (state.focus === 'off' && full.length) { dispose(full); full = []; }
  }
  const pass = (material: T.Material, to: Target | null) => { fsQuad.material = material; renderer.setRenderTarget(to); renderer.render(fsScene, fsCam); };
  // Two rounds of a separable blur; returns the target holding the result.
  function blur(from: Target, a: Target, b: Target, sigma: number): Target {
    let source = from; const u = blurMat.uniforms;
    if (sigma > 0.05) for (const k of [1, 0.5]) { const step = sigma * k / 2.2; u.map.value = source.texture; (u.dir.value as T.Vector2).set(step / from.width, 0); pass(blurMat, a); u.map.value = a.texture; (u.dir.value as T.Vector2).set(0, step / from.height); pass(blurMat, b); source = b; }
    return source;
  }

  // ---- film camera and everything that depends on it ----------------------------------------------
  function buildGuides() {
    if (guides) fg.remove(guides); guides = new T.Group(); fg.add(guides);
    const line = (points: number[][], color: number) => { const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p))), new T.LineBasicMaterial({color, depthTest: false})); l.renderOrder = 20; guides!.add(l); };
    const {width: W, height: H} = camera.frame;
    line([[0, 0], [W - 1, 0], [W - 1, camera.edgeRow - 1e-3], [0, camera.edgeRow - 1e-3]].map(([x, y]) => filmToScene(camera, x, y)), 0xffd84a); // the film frame above the table edge, on the dealer plane
    line([[-5, 0.001, edgeZ], [5, 0.001, edgeZ]], 0xff5a7a); // the fold
    line([[0, camera.edgeRow], [W - 1, camera.edgeRow], [W - 1, H - 1], [0, H - 1]].map(([x, y]) => { const p = filmToScene(camera, x, y); return [p[0], 0.002, p[2]]; }), 0x55c8ff); // the film's part of the felt
  }
  function rebuild() {
    // The film camera: the live table's, measured (LIVE_CAMERA: its own picture and roll), in real metres.
    // (placeFilmCamera in film.ts: the film lands by its share of the picture, so a film of any pixel size of the camera's shape lands the same)
    if (gone) return; camera = setupCamera(STANDARD); const solved = placeFilmCamera(filmCam, filmVP, camera); pitch = solved.pitch; edgeZ = -solved.edgeDistance;
    film.setPicture(camera.frame);
    table.build(edgeZ, state.base, state.surface, under());
    rail.build(edgeZ, betsNow(), under()); smoke.build(edgeZ, under()); drawFelt(); rooms.place(); light.place(camera); buildGuides(); focusNow = NaN; built = true; for (const prop of props) prop.build(edgeZ); apply();
  }
  const drawFelt = () => { table.draw({spots: cardsNow(), logo: state.logo, felt: state.felt, marks: state.marks, cloth: state.cloth, size: under(), bets: betsNow()}); };
  function apply() {
    if (gone) return;
    // What the scene does not have (an old address or saved look; a room taken out of the register) is the choice that gives the same picture.
    if (!rooms.rooms[state.room]) state.room = 'salong';
    if (state.cloth !== 'print' && !isRunwayCloth(state.cloth)) state.cloth = 'print';
    state.marks = withoutRetiredMarks(state.marks); // the card places' frames, which the scene no longer draws
    if (state.focus !== 'off' && state.focus !== 'manual') state.focus = 'dealer';
    rooms.show(state.room); rail.set({cups: state.cups}); film.place(edgeZ, state.focus !== 'off'); film.setShadow(state.shadow); film.setGrade(state.filmBright, state.filmWarm);
    table.setLamp(state.lamp); baseLight.visible = state.baseLight; for (const l of ownLight) l.visible = !state.baseLight;
    for (const prop of props) prop.apply?.(state);
    if (guides) guides.visible = state.guides; resize(); data.onChange();
  }
  function resize() {
    if (gone) return; const box = host.getBoundingClientRect(), aspect = state.format === 'desk' ? camera.frame.width / camera.frame.height : state.format === 'mob' ? 9 / 16 : box.width / box.height;
    let w = box.width, h = box.height; if (w / h > aspect) w = h * aspect; else h = w / aspect;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), true);
  }

  // ---- view camera and focus -----------------------------------------------------------------------
  function updateView(seconds: number) {
    let {yaw, pitch: tilt, dx, dy, dz} = state;
    if (state.sway) { if (state.mode === 'look') { yaw += 9 * Math.sin(seconds * 0.55); tilt += 2.5 * Math.sin(seconds * 0.37); } else { dx += 0.13 * Math.sin(seconds * 0.6); dy += 0.035 * Math.sin(seconds * 0.43); } }
    const base = filmCam.position; view.position.set(base.x + dx, base.y + dy, base.z + dz); moved = !!(dx || dy || dz);
    const ry = yaw * RAD, fix = state.aim && moved ? aimCorrection(base.toArray(), view.position.toArray(), [0, 0.3, edgeZ]) : {yaw: 0, pitch: 0};
    // The film camera looks 18 degrees down: a turn about the room's upright would lean the dealer and the table's edge in the
    // picture. The view turns about the film camera's own upright instead, so that a turn moves the film sideways in the picture;
    // with no turn it is the film camera's own rotation.
    const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), q = (axis: T.Vector3, angle: number) => new T.Quaternion().setFromAxisAngle(axis, angle);
    view.quaternion.copy(q(Y, fix.yaw)).multiply(q(X, -pitch)).multiply(q(Y, ry)).multiply(q(X, tilt * RAD + fix.pitch));
    // a rolled film camera (the live table's): the view is rolled as it is, so that at home it is the film camera pixel for pixel
    if (camera.roll) view.quaternion.multiply(q(new T.Vector3(0, 0, 1), -camera.roll));
    view.aspect = canvas.width / canvas.height; view.fov = viewFovDeg(camera, view.aspect, state.zoom); view.updateProjectionMatrix(); view.updateMatrixWorld(true);
    // The room is seen through the same view (ROOM_VIEW in rum.ts), from the camera's eye height over a built room's floor; each
    // room tilts it by its horizon when it is drawn (aimRoom), so that two rooms in a change each have their own.
    roomCam.position.set(dx, roomEyeHeight(camera.heightM) + dy, dz); roomTurn = {yaw: fix.yaw, turn: ry, tilt: tilt * RAD + fix.pitch};
    roomCam.aspect = view.aspect; roomCam.fov = view.fov; roomCam.updateProjectionMatrix();
  }
  // The view's turn as updateView last made it, which the room's view takes: about the upright, about the film camera's own upright, and up or down.
  let roomTurn = {yaw: 0, turn: 0, tilt: 0};
  /** The room's view for a room whose horizon is raised `degrees` over the camera's: the scene's view, looking that much further down. */
  function aimRoom(degrees: number) {
    const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), q = (axis: T.Vector3, angle: number) => new T.Quaternion().setFromAxisAngle(axis, angle);
    roomCam.quaternion.copy(q(Y, roomTurn.yaw)).multiply(q(X, -pitch - degrees * RAD)).multiply(q(Y, roomTurn.turn)).multiply(q(X, roomTurn.tilt));
    if (camera.roll) roomCam.quaternion.multiply(q(new T.Vector3(0, 0, 1), -camera.roll));
    roomCam.updateMatrixWorld(true);
  }
  /** How far a scene point lies in front of a camera, along its axis. */
  const depthIn = (cam: T.Camera, p: number[]) => -new T.Vector3(...p).applyMatrix4(cam.matrixWorldInverse).z;
  // Distance from the view camera, along its axis, of what should be sharp.
  function focusTarget(): {distance: number; what: string} {
    const depthOf = (p: number[]) => -new T.Vector3(...p).applyMatrix4(view.matrixWorldInverse).z;
    return state.focus === 'manual' ? {distance: state.focusDistance, what: 'manuellt'} : {distance: depthOf([0, 0.3, edgeZ]), what: 'dealern'};
  }

  // What moves in a room at this time (rooms.ambient); returns the factor for the room's brightness. frontAir: the share of the
  // air shown in front of the dealer. It is the one thing of a room that is not behind the dealer: a change of room thins it out
  // to nothing at the moment the rooms have half changed, when it becomes the new room's, and lets it come back.
  // FRONT_AIR: how much of the air is shown in front of the dealer at all. None since 2026-11-13: an independent review found the
  // specks nearest the dealer's plane to be sharp white dots on the face in nine frames of ten, read as dirt on the picture;
  // behind the dealer the dust is soft and stays. (The cloud is still built in rum.ts.)
  const FRONT_AIR = 0;
  let frontAir = 1;
  const ambient = (id: RoomId, seconds: number) => rooms.ambient(id, seconds, new Date(), {clock: state.clock, air: state.dust, lamp: state.flicker ? flickerLevel(seconds, state.flickerEvery, state.flickerStrength) : 1, cloud: state.flicker ? cloudLevel(seconds, state.flickerEvery, state.flickerStrength * 0.5) : 1, front: frontAir * FRONT_AIR}, canvas.height / camera.frame.height);
  // One room into the half-size targets, blurred, through the room's view. The first target takes the room and its depth; `ping`
  // and `pong` are the blur's two, and the picture ends in `pong`, or stays in the first when there is no blur.
  function drawRoom(look: Look, seconds: number, ping: Target, pong: Target): Picture {
    const room = rooms.rooms[look.room], focusOn = state.focus !== 'off', u = blurMat.uniforms, scale = canvas.width / camera.frame.width, a = half[0];
    aimRoom(room.horizon + look.horizon); rooms.followCamera(look.room, roomCam.position, look.panoramaTurn); const dim = ambient(look.room, seconds);
    renderer.setRenderTarget(a); renderer.setClearColor(0x050403, 1); renderer.clear();
    renderer.render(bg, roomCam);
    // the focus is measured from the scene's view to the dealer's edge; the room's view has that edge at its own depth
    const edgeDepth = depthIn(roomCam, [0, 0.3 * ROOM_VIEW.unit, -ROOM_VIEW.edge]);
    u.near.value = roomCam.near; u.far.value = roomCam.far; u.start.value = edgeDepth + 0.25 * ROOM_VIEW.unit; u.range.value = look.dofRange * ROOM_VIEW.unit; u.focus.value = focusOn ? focusNow * edgeDepth / depthIn(view, [0, 0.3, edgeZ]) : 1; u.tol.value = state.tolerance;
    u.depthMap.value = a.depthTexture; u.mode.value = focusOn ? 2 : look.depthBlur && room.hasDepth ? 1 : 0;
    return {target: blur(a, ping, pong, look.blur * scale / 2), exposure: look.exposure * room.exposure * dim};
  }
  const lookNow = (): Look => ({room: state.room, blur: state.blur, depthBlur: state.depthBlur, dofRange: state.dofRange, exposure: state.exposure, panoramaTurn: state.panoramaTurn, horizon: state.horizon});
  // Whether a room has its picture: a panorama's is fetched the first time it is shown, and the hall is built by a module of its own.
  function roomReady(id: RoomId) {
    const room = rooms.rooms[id]; if (id === 'hall') return !!room.group.children.length;
    const map = ((room.group as T.Mesh).material as T.MeshBasicMaterial | undefined)?.map, image = map?.image as {width?: number} | null | undefined;
    return !map || !!image && image.width! > 0;
  }
  // A change of room with the shimmer begins. One asked for during another is taken up where that one is: before the rooms
  // have begun to change, only the goal is new. After that the picture on screen is kept as the outgoing still, and the
  // course goes back to the point on its way up where the shimmer is as strong as it is now, so nothing jumps.
  function beginShift(before: Look) {
    if (!shift) { shift = {from: before, seconds: state.roomShiftSeconds, began: NaN, glitterFrom: NaN, lead: 0, seen: Infinity, ready: Infinity, warm: false, take: false, progress: 0}; return; }
    if (roomChange(shift.progress) > 0) { shift.from = before; shift.take = true; } // `before` is drawn live in the still's place if the picture on screen is gone (the window changed size)
    Object.assign(shift, {lead: retake(shift.progress), began: NaN, seen: Infinity, ready: Infinity, warm: false});
  }
  function endShift() { shift = null; held?.dispose(); held = null; shown = null; rooms.show(state.room); }
  // A room picture into another target, times `gain` (the change pass with nothing changed).
  function copyRoom(from: Target, to: Target, gain: number) { const m = changeMat.uniforms; m.from.value = m.to.value = from.texture; m.gainFrom.value = gain; m.change.value = 0; pass(changeMat, to); }
  // The room's picture during a change. The outgoing room alone while the shimmer builds, the new one alone while it dies
  // away; both are drawn only while they change places, and for one frame early on so that the new room's picture is taken
  // in before it is needed. `change`: how far the rooms have changed, 0 to 1 (below 1).
  function drawShift(now: Shift, change: number, seconds: number): Picture {
    const [a, b, c] = half, both = change > 0 || !now.warm;
    if (now.from && (!held || held.width !== a.width || held.height !== a.height)) { held?.dispose(); held = target(a.width, a.height, false); }
    if (now.take) { if (shown && held && shown.target !== held) { copyRoom(shown.target, held, shown.exposure); now.from = null; } now.take = false; }
    let old: Picture;
    if (!now.from) old = {target: held!, exposure: 1};
    else { rooms.show(now.from.room); old = drawRoom(now.from, seconds, b, both ? held! : c); if (both && old.target !== held) { copyRoom(old.target, held!, 1); old = {target: held!, exposure: old.exposure}; } }
    if (!both) return old;
    rooms.show(state.room); const next = drawRoom(state, seconds, b, c); if (now.seen < Infinity) now.warm = true;
    if (now.from && change < 0.5) ambient(now.from.room, seconds); // the air in front of the dealer is the outgoing room's until the rooms have half changed
    if (change <= 0) return old;
    const m = changeMat.uniforms; m.from.value = old.target.texture; m.gainFrom.value = old.exposure; m.to.value = next.target.texture; m.gainTo.value = next.exposure; m.change.value = change; m.aspect.value = canvas.width / canvas.height; pass(changeMat, b);
    return {target: b, exposure: 1};
  }

  function render(seconds = performance.now() / 1000) {
    if (gone) return; players.tick(seconds * 1000); targets(); updateView(seconds); // (a join of the dealer's film that is due comes in this picture)
    // A change of room under way: how far it has come at this time. It counts from the first frame drawn after it was asked for.
    let change = 1;
    if (shift) {
      if (Number.isNaN(shift.began)) { shift.began = seconds; if (Number.isNaN(shift.glitterFrom)) shift.glitterFrom = seconds; }
      const elapsed = seconds - shift.began;
      if (shift.ready === Infinity && roomReady(state.room)) { if (shift.seen === Infinity) shift.seen = elapsed; else if (shift.warm) shift.ready = readyFrom(shift.seen, elapsed, shift.seconds, shift.lead); }
      shift.progress = shiftProgress(elapsed, shift.seconds, shift.ready, shift.lead);
      if (shift.progress >= 1) { endShift(); data.onChange(); } else change = roomChange(shift.progress);
    }
    frontAir = shift ? Math.abs(1 - 2 * change) : 1;
    roomLight(shift?.from && change < 0.5 ? shift.from : state); // the table changes its light when the rooms have half changed
    const focusOn = state.focus !== 'off', u = blurMat.uniforms, scale = canvas.width / camera.frame.width;
    light.update(seconds, state.fan, state.fanStrength, state.fanPeriod);
    if (focusOn) { const goal = focusTarget(), dt = Math.max(0, Math.min(0.2, seconds - lastSeconds)); focusWhat = goal.what;
      focusNow = Number.isFinite(focusNow) && Number.isFinite(dt) ? focusNow + (goal.distance - focusNow) * (1 - Math.exp(-dt / 0.22)) : goal.distance; } else focusNow = NaN;
    lastSeconds = seconds;
    // room
    if (shift && change >= 1) rooms.show(state.room); // also after a frame so long that the rooms never were on screen together
    rooms.life(shift?.from ? [state.room, shift.from.room] : [state.room], state.roomLife);
    const picture = shift && change < 1 ? drawShift(shift, change, seconds) : drawRoom(state, seconds, half[1], half[2]); if (shift) shown = picture;
    // the room and the table's lamps take the dealer's light (roomFromDealer); the dealer's film and its outline see the room at its level
    lightFromDealer(picture, seconds); const shownLevel = fromDealer.level;
    // the dealer takes the room's light as the table does: the outgoing room's until the rooms have half changed
    const lit = shift?.from && change < 0.5 ? shift.from : lookNow();
    // the smoke over the table is lit as the room is shown: darker in a dim room, never brighter than paper
    { const level = Math.min(1, Math.max(0.35, 0.55 + 0.45 * lit.exposure * rooms.rooms[lit.room].exposure)); smoke.update(seconds, state.smoke, [0.86 * level, 0.84 * level, 0.82 * level]); }
    dealerLight(lit, (shift ? lit.exposure * rooms.rooms[lit.room].exposure : picture.exposure) * shownLevel);
    film.setWrap(state.wrap > 0 ? picture.target.texture : null, canvas.width, canvas.height, picture.exposure * shownLevel, state.wrap);
    // table and film; while a change of room is under way the shimmer is laid over the room in the same pass that writes it to the screen
    const out = shift ? shiftMat : outMat, o = out.uniforms; o.useFg.value = 0;
    if (shift) { o.shimmer.value = shimmerLevel(shift.progress); o.glitter.value = seconds - shift.glitterFrom; (o.pixels.value as T.Vector2).set(canvas.width, canvas.height); }
    if (focusOn) { const [f, g, h] = full; light.uniforms.toTarget.value = 1; renderer.setRenderTarget(f); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(fg, view); light.uniforms.toTarget.value = 0;
      u.depthMap.value = f.depthTexture; u.mode.value = 2; o.fg.value = blur(f, g, h, state.blur * scale).texture; o.useFg.value = 1; }
    renderer.setRenderTarget(null); renderer.setClearColor(0x050403, 1); renderer.clear(); o.map.value = picture.target.texture; o.exposure.value = picture.exposure; pass(out, null);
    if (!focusOn) { renderer.clearDepth(); renderer.render(fg, view); }
  }
  // With the photographed surface the table is lit by the room that is showing: the room's panorama as the sphere shows it
  // from inside (mirrored for a mirrored room: an environment map reads a picture the right way round), prefiltered once per
  // room and turned as the sphere is. A built room has no panorama; the table then keeps its painted room.
  const pmrem = new T.PMREMGenerator(renderer); let litBy: T.Texture | null = null, litKey = '', litMap: T.WebGLRenderTarget | null = null, litLevel = 0;
  function roomLight(look: {room: RoomId; panoramaTurn: number; exposure: number}) {
    const room = rooms.rooms[look.room], sphere = state.surface !== 'painted' ? room.group as T.Mesh : null, map = sphere && room.follow ? (sphere.material as T.MeshBasicMaterial).map : null;
    const image = map?.image as HTMLImageElement | undefined, ready = map && image && image.width > 0 ? map : null, key = `${ready?.uuid ?? ''}:${look.panoramaTurn}:${state.roomLight}:${look.exposure}`;
    if (key === litKey) return; litKey = key;
    if (ready !== litBy) { litBy = ready; litMap?.dispose(); litMap = null;
      if (ready) { const picture = document.createElement('canvas'); picture.width = image!.width; picture.height = image!.height; const g = picture.getContext('2d')!; if (room.mirror) { g.translate(picture.width, 0); g.scale(-1, 1); } g.drawImage(image!, 0, 0);
        // how much light the room throws on a level table, read from the picture made small (for the cloth of a surface "duk")
        const small = document.createElement('canvas'); small.width = 64; small.height = 32; const sg = small.getContext('2d', {willReadFrequently: true})!; sg.imageSmoothingQuality = 'high'; sg.drawImage(image!, 0, 0, 64, 32); litLevel = lightFromAbove(sg.getImageData(0, 0, 64, 32).data, 64, 32);
        const source = new T.CanvasTexture(picture); source.colorSpace = T.SRGBColorSpace; source.mapping = T.EquirectangularReflectionMapping; litMap = pmrem.fromEquirectangular(source); source.dispose(); } }
    table.setEnvironment(litMap?.texture ?? null, ROOM_TURN + (look.panoramaTurn + room.turn) * RAD, state.roomLight, litMap ? litLevel * room.exposure * look.exposure : undefined);
  }
  // With dealerRoom the film takes the light of the room that is showing (lightOnDealer in film.ts). A panorama room's: its
  // picture read small once, and its light on the dealer's front and sides worked out again when the room turns (roomGlow), at
  // the level the picture gives at the exposure it is shown at (pictureLevel). A built room's: its light on the dealer in the
  // register (data.builtGlow), at the level of its base light changed with the room's exposure (data.builtLight, lightLevel).
  // `exposure` is what the room is shown at, its own exposure included. Nothing is touched while the key is 0 and was 0 the
  // frame before.
  const GLOW = 128; let glowPixels: {uuid: string; data: Uint8ClampedArray} | null = null, glow: {key: string; value: RoomGlow | null} = {key: '', value: null}, dealerLit = false;
  let onDealer: DealerLight = lightOnDealer(null, 0, 1);
  function dealerLight(look: Look, exposure: number) {
    if (!(state.dealerRoom > 0) && !dealerLit) return; dealerLit = state.dealerRoom > 0;
    const room = rooms.rooms[look.room], amount = dealerLit ? state.dealerRoom : 0;
    if (!room.follow) { const own = data.builtLight?.[look.room], lit = data.builtGlow?.[look.room]; film.setRoomLight(onDealer = lightOnDealer(own && lit ? lit : null, amount, own ? lightLevel(own, exposure / room.exposure) : 1)); return; }
    const map = dealerLit ? ((room.group as T.Mesh).material as T.MeshBasicMaterial | undefined)?.map ?? null : null, image = map?.image as HTMLImageElement | undefined;
    let value: RoomGlow | null = null;
    if (map && image && image.width > 0) {
      const read = () => { const c = document.createElement('canvas'); c.width = GLOW; c.height = GLOW / 2; const g = c.getContext('2d', {willReadFrequently: true})!; g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height); return {uuid: map.uuid, data: g.getImageData(0, 0, c.width, c.height).data}; };
      const pixels = glowPixels && glowPixels.uuid === map.uuid ? glowPixels : glowPixels = read();
      const key = `${map.uuid}:${look.panoramaTurn}`; if (glow.key !== key) glow = {key, value: roomGlow(pixels.data, GLOW, GLOW / 2, (look.panoramaTurn + room.turn) * RAD, room.mirror)};
      value = glow.value;
    }
    film.setRoomLight(onDealer = lightOnDealer(value, amount, value ? pictureLevel(value, exposure) : 1));
  }

  // ---- the dealer's light on the room (roomFromDealer in film.ts) ------------------------------------------------------------
  // The room is measured as it is shown (measureRoom): its picture above the table's edge, before it is corrected, read small
  // after it has been drawn without holding the picture up (three's readRenderTargetPixelsAsync). It is measured at once when the
  // look or the view has changed and otherwise every PROBE_EVERY seconds (the life, the clock and the dust in a room), only while
  // the key is on and a dealer with a measured light is chosen, never during a change of room, and only once the room has its
  // picture. A new measurement is taken in over about a quarter of a second (EASE), and the correction is worked out from it in
  // every picture, so that the slider acts at once. The room's light is counted without the flicker of the moment.
  const PROBE = {width: 24, height: 8}, PROBE_EVERY = 2, EASE = 0.25;
  const probeTarget = new T.WebGLRenderTarget(PROBE.width, PROBE.height, {type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false});
  const probeData = new Uint16Array(PROBE.width * PROBE.height * 4); (probeMat.uniforms.cells.value as T.Vector2).set(PROBE.width, PROBE.height);
  // measured: the dealer's light (setDealerLight); roomMeasure: the room as taken in, roomTarget: its last measurement; fromDealer: what is multiplied by now
  let measured: MeasuredLight | null = null, roomMeasure: RoomMeasure | null = null, roomTarget: RoomMeasure | null = null, probing = false, probeKey = '', probeAt = -Infinity, probeBroken = false, easedAt = NaN;
  let fromDealer: RoomFromDealer = roomFromDealer(null, null, 0);
  function measureRoom(picture: Picture, seconds: number) {
    if (probeBroken || probing || !measured || !(state.roomFromDealer > 0) || shift || !roomReady(state.room)) return;
    const key = [state.room, state.panoramaTurn, state.horizon, state.exposure, state.blur, state.depthBlur, state.dofRange, state.focus, state.tolerance, state.yaw, state.pitch, state.zoom, state.dx, state.dy, state.dz, state.sway, canvas.width, canvas.height].join(':');
    if (key === probeKey && seconds - probeAt < PROBE_EVERY) return;
    probeKey = key; probeAt = seconds;
    // the table's edge under the dealer, where it is on the screen: the room is measured from there up
    const edge = new T.Vector3(0, 0, edgeZ).project(view), from = Math.min(0.9, Math.max(0, edge.y * 0.5 + 0.5)), u = probeMat.uniforms;
    u.map.value = picture.target.texture; (u.from.value as T.Vector2).set(0, from); (u.size.value as T.Vector2).set(1, 1 - from); pass(probeMat, probeTarget);
    const exposure = state.exposure * rooms.rooms[state.room].exposure;
    probing = true;
    renderer.readRenderTargetPixelsAsync(probeTarget, 0, 0, PROBE.width, PROBE.height, probeData).then(() => {
      probing = false; if (gone) return;
      const sum = [0, 0, 0], cells = probeData.length / 4; let logs = 0;
      for (let i = 0; i < probeData.length; i += 4) { const c = [0, 1, 2].map(k => T.DataUtils.fromHalfFloat(probeData[i + k]) * exposure); c.forEach((v, k) => { sum[k] += v; }); logs += Math.log(Math.max(1e-4, 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2])); }
      roomTarget = {colour: sum.map(v => v / cells), level: Math.exp(logs / cells)};
    }, (error: unknown) => { probing = false; probeBroken = true; console.error('Rummet kunde inte mätas för dealerns ljus:', error); });
  }
  // The table's lamps (the base light's and the scene's own) as they are built, so that the dealer's light is laid on them anew
  // each time: the light's colour on all, and the side difference on a lamp that stands on the picture's left or right.
  const lamps = [...baseLight.children, ...ownLight].filter((o): o is T.Light => (o as T.Light).isLight)
    .map(l => ({l, colour: l.color.clone(), ground: (l as T.HemisphereLight).isHemisphereLight ? (l as T.HemisphereLight).groundColor.clone() : null, intensity: l.intensity, x: l.position.x}));
  let lampKey = '1:1:1:1:1';
  function lightLamps(f: RoomFromDealer) {
    const key = [...f.lamps, f.lampLeft, f.lampRight].join(':'); if (key === lampKey) return; lampKey = key;
    const tint = new T.Color(f.lamps[0], f.lamps[1], f.lamps[2]);
    for (const {l, colour, ground, intensity, x} of lamps) { l.color.copy(colour).multiply(tint); if (ground) (l as T.HemisphereLight).groundColor.copy(ground).multiply(tint); l.intensity = intensity * (x < -0.05 ? f.lampLeft : x > 0.05 ? f.lampRight : 1); }
  }
  /** The dealer's light on the room for this picture: the room's last measurement taken in softly, and the room's out pass and the lamps set from it. */
  function lightFromDealer(picture: Picture, seconds: number) {
    measureRoom(picture, seconds);
    if (roomTarget) { const target = roomTarget, k = roomMeasure && Number.isFinite(easedAt) ? 1 - Math.exp(-Math.min(0.2, Math.max(0, seconds - easedAt)) / EASE) : 1, from = roomMeasure ?? target;
      roomMeasure = {colour: from.colour.map((c, i) => c + k * (target.colour[i] - c)), level: Math.exp(Math.log(from.level) + k * (Math.log(target.level) - Math.log(from.level)))}; }
    easedAt = seconds;
    fromDealer = roomFromDealer(measured, roomMeasure, state.roomFromDealer);
    dealerOnRoom.roomTone.value.fromArray(fromDealer.tone); dealerOnRoom.roomSides.value.set(fromDealer.pictureLeft, fromDealer.pictureRight);
    lightLamps(fromDealer);
  }

  let running = false; const loop = (ms: number) => { if (!running) return; render(ms / 1000); requestAnimationFrame(loop); };

  // ---- taking the scene down -----------------------------------------------------------------------
  // For a page that comes and goes (a React view). The loop stops for good and the film queue is taken down; then everything
  // that hangs in the scene's three scenes (rooms, table, rail, film layers, guides, air, a hall read later) is
  // freed by walking them: geometries, materials, the textures in a material's slots and in a shader's uniforms, instanced
  // meshes and lights. After that the post chain's materials, the render targets, the prefiltered room, the renderer and its
  // WebGL context. The canvas stays in the page: it is the caller's, and a canvas whose
  // context is lost cannot be given a new one, so a new scene wants a new canvas. Props added with addProp are the caller's:
  // they are taken out of the scene but not freed, so the caller can free them or hand them to another scene. The scene
  // registers no observers or listeners of its own (the pages do). Afterwards every call is a no-op, dispose() too.
  function takeDown() {
    if (gone) return; gone = true; running = false; shift = null;
    players.dispose(); rooms.dispose(); smoke.dispose();
    for (const prop of props.splice(0)) fg.remove(prop.group);
    const freed = new Set<{dispose(): void}>(), textures = (value: unknown): void => { if (value instanceof T.Texture) freed.add(value as T.Texture); else if (Array.isArray(value)) value.forEach(textures); };
    const material = (m: T.Material) => { freed.add(m); Object.values(m).forEach(textures); for (const u of Object.values(((m as T.ShaderMaterial).uniforms ?? {}) as Record<string, {value: unknown} | undefined>)) textures(u?.value); };
    for (const root of [bg, fg, fsScene]) root.traverse((o: T.Object3D) => { const mesh = o as T.Mesh, ms = mesh.material;
      if (mesh.geometry) freed.add(mesh.geometry); if (ms) (Array.isArray(ms) ? ms : [ms]).forEach(material);
      if ((o as T.InstancedMesh).isInstancedMesh || (o as T.Light).isLight) freed.add(o as T.InstancedMesh | T.Light); });
    [blurMat, outMat, shiftMat, changeMat, probeMat].forEach(material);
    for (const d of freed) d.dispose();
    dispose(half); dispose(full); held?.dispose(); probeTarget.dispose(); half = full = []; held = shown = null; litMap?.dispose(); litMap = litBy = null; pmrem.dispose();
    renderer.setRenderTarget(null); renderer.dispose(); renderer.forceContextLoss();
  }

  return {
    state, players, render, rebuild, apply, resize,
    start() { if (!running && !gone) { running = true; requestAnimationFrame(loop); } }, stop() { running = false; },
    dispose: takeDown,
    home() { if (gone) return; Object.assign(state, {yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0, dz: 0, sway: false}); apply(); },
    set(patch: Partial<SceneState>) { if (gone) return; const relens = 'base' in patch && patch.base !== state.base || 'surface' in patch && patch.surface !== state.surface || 'tableSize' in patch && patch.tableSize !== state.tableSize, reprint = 'logo' in patch || 'felt' in patch || 'marks' in patch || 'cloth' in patch;
      // Another room: with the shimmer the change is an animation that render() carries through; without it, or before the scene is built, a cut as before.
      const other = 'room' in patch && patch.room !== state.room, before = lookNow(); Object.assign(state, patch);
      if (other) { if (state.roomShift === 'shimmer' && built) beginShift(before); else if (shift) endShift(); }
      if (relens) rebuild(); else { if (reprint) drawFelt(); apply(); } },
    /** The light measured on the dealer who plays (film.ts readDealerLight), which the room and the table's lamps take with the key roomFromDealer; null: none (no dealer, a doll, or one not measured), and nothing changes. */
    setDealerLight(light: MeasuredLight | null) { if (gone) return; measured = light; probeKey = ''; },
    /** The dealer's light on the room as last drawn: what is measured of him and of the room, and what the room and the lamps are multiplied by. */
    get lightFromDealer() { return {light: measured, room: roomMeasure, applied: fromDealer}; },
    /** The room's light on the dealer as last drawn (dealerRoom, film.ts lightOnDealer): what the film is multiplied by. */
    get lightOnDealer() { return onDealer; },
    // ---- for a page that lays props on the table (sko-och-lada.ts): they are built at the dealer's edge.
    lit: light.hook, // a prop's materials go through this, or focus and the fan's shade pass them by
    addProp(prop: Prop) { if (gone) return () => {}; props.push(prop); fg.add(prop.group); prop.apply?.(state); if (built) prop.build(edgeZ); return () => { const i = props.indexOf(prop); if (i >= 0) props.splice(i, 1); fg.remove(prop.group); }; },
    // What the picture is right now: the film itself, the film turned (still exact) or the film seen from another place (approximate).
    // shift: null when the room is not changing, otherwise how far a change with the shimmer has come, 0 to 1, as last drawn.
    status() { const turned = !!(state.yaw || state.pitch || state.zoom !== 1 || state.sway); return {view: moved || state.sway && state.mode === 'lean' ? 'moved' : turned ? 'turned' : 'home', camera, focus: state.focus === 'off' ? null : {what: focusWhat, distance: focusNow}, shift: shift ? shift.progress : null}; },
  };
}
