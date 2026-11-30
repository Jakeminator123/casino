// The dealer's film inside the 3D scene: projected from the film camera onto two surfaces, a vertical plane standing on
// the dealer-side table edge and the table top. Seen from the film camera's own position this is the film pixel for pixel,
// whatever the camera figures are; turning the view about that position stays exact, moving it is an approximation.
// The film is taken as it comes, already cut out: its picture carries its own matte (alpha), and a shadow is a dark pixel
// that is partly clear. Nothing is keyed here. No film is made that way yet: the after-work (filmen/efterarbete/) lays the
// dealer on a plate of its own and writes no cut-out, so nothing plays here until it does.
import * as T from 'three';
import {FAN_GLSL} from './ljus.ts';

const VERTEX = `varying vec4 vFilm; varying vec3 vWorld; uniform mat4 filmVP;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vFilm = filmVP * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
// ---- the room's light on the dealer (key dealerRoom) ----------------------------------------------------------------------
// The film is lit in a studio, whatever room is shown. With dealerRoom the film takes the colour and level of the panorama
// that is showing: roomGlow reads the panorama (small, sRGB bytes) as the scene's sphere shows it, turned and mirrored, and
// gives the mean light over the half of the room each of three sides of the dealer faces, weighted by how squarely it falls (the
// front toward the camera, and the picture's left and right, which are the dealer's right and left; below the felt the table and
// floor stand between the dealer and the room, so that light counts for a third). lightOnDealer makes of it what the film shader
// multiplies by: a tint and level over all of the film (the grade), and a soft difference across the picture, from the picture's
// left (the dealer's right side) to its right (the dealer's left side).
// Against a neutral reference: a grey room gives no colour and no side difference, and a grey room as bright as REF gives
// exactly 1, 1, 1. Amount 0 is the film as it is. A built room has no panorama and gives nothing (null).
export type RoomGlow = {front: number[]; pictureLeft: number[]; pictureRight: number[]};
// ref: the room's shown light (linear, times its exposure) at which the film's level stays; gamma and lo/hi: how far the level
// follows the room; colour: how much of the room's colour the film takes (a power of each channel over the light's luminance, so a
// strong cast is softened more than a slight one), and reach: at most this far from grey in any channel; sides and sideReach:
// how strong the difference between the picture's left and right is, and at most how far from 1 a side goes. Tuned by eye 2026-11-13 on Venedig, Skogen
// and Las Vegas: past these a room's cast reads as a filter over the dealer, not as its light.
export const DEALER_LIGHT = {ref: 0.14, gamma: 0.5, lo: 0.78, hi: 1.1, colour: 0.5, reach: 0.12, sides: 0.6, sideReach: 0.2};
const LINEAR = Array.from({length: 256}, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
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
export type DealerLight = {tint: number[]; pictureLeft: number[]; pictureRight: number[]};
/** What the film is multiplied by for `amount` (0 to 1) of the room's light, the room shown at `exposure`; null glow (no panorama) or amount 0: 1, 1, 1 everywhere. Float32, as the shader gets them. */
export function lightOnDealer(glow: RoomGlow | null, amount: number, exposure = 1): DealerLight {
  const a = Math.min(1, Math.max(0, amount || 0)), L = DEALER_LIGHT, all = glow ? [0, 1, 2].map(c => 0.5 * glow.front[c] + 0.25 * (glow.pictureLeft[c] + glow.pictureRight[c])) : [0, 0, 0];
  const y = 0.2126 * all[0] + 0.7152 * all[1] + 0.0722 * all[2];
  if (!glow || !a || !(y > 0)) return {tint: [1, 1, 1], pictureLeft: [1, 1, 1], pictureRight: [1, 1, 1]};
  const level = Math.min(L.hi, Math.max(L.lo, (y * exposure / L.ref) ** L.gamma)), luma = (v: number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  // a colour of luminance 1 brought within reach of grey, its deviations scaled together so that its hue stays
  const within = (v: number[], reach: number) => { const dev = Math.max(...v.map(c => Math.abs(c - 1))), k = dev > reach ? reach / dev : 1; return v.map(c => 1 + k * (c - 1)); };
  const powered = all.map(c => (c / y) ** L.colour), colour = within(powered.map(c => c / luma(powered)), L.reach);
  const side = (own: number[], other: number[]) => within(own.map((c, k) => { const mid = (c + other[k]) / 2; return mid > 0 ? 1 + L.sides * (c / mid - 1) : 1; }), L.sideReach).map(c => Math.fround(1 + a * (c - 1)));
  return {tint: colour.map(c => Math.fround(1 + a * (c * level - 1))), pictureLeft: side(glow.pictureLeft, glow.pictureRight), pictureRight: side(glow.pictureRight, glow.pictureLeft)};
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
  const material = () => new T.ShaderMaterial({vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: {...light, ...room, ...side, wrap: {value: 0}, shadow: {value: 1}, map, filmVP: {value: filmVP}, grade, texel}});
  const bodyMat = material(), tableMat = material();
  const body = new T.Mesh(new T.PlaneGeometry(10, 3), bodyMat), table = new T.Mesh(new T.PlaneGeometry(10, 2).rotateX(-Math.PI / 2), tableMat);
  // Neither layer is drawn before a film has given its first picture (setTexture).
  body.renderOrder = 5; table.renderOrder = 6; body.visible = table.visible = false;
  return {
    body, table,
    setTexture(texture: T.Texture) { map.value = texture; body.visible = table.visible = true; },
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

// One piece of film: source frames start … end − 1 of a clip. end null = to the clip's last frame. `fps`: the film's own
// frames per second when it is not 30; start, end and every frame number of the part are counted in the film's own frames.
// Every film is muted.
export type Part = {path: string; start?: number; end?: number | null; fps?: number};
type Player = {part: Part; path: string; start: number; end: number | null; fps: number; video: HTMLVideoElement; texture: T.VideoTexture};
const FPS = 30;
/**
 * The source frame a video time lies in: the one rule of the queue, for a presented frame's media time and for currentTime alike.
 * A frame's media time comes in whole microseconds, so the start of frame 58 reads 1.933333 s, 57.99999 frames; the margin of a
 * thousandth of a frame reads it as 58, and stays far below the half frame that a seek or a playing clock sits past a frame start.
 */
export const frameAtTime = (seconds: number, fps = FPS): number => Math.floor(seconds * fps + 1e-3);

// One or more parts played as a chain, each on its own video element so the next one is decoded before it is shown.
export function createPlayers(onShow: (texture: T.Texture, path: string) => void, onChange: () => void) {
  let players: Player[] = [], current = 0, paused = false, gone = false;
  // What dispose() has to reach: every listener hangs on one signal, and every frame request and timer is kept until it fires,
  // so that a queue that is taken down leaves nothing behind that could call back into it.
  const ending = new AbortController(), asked = new Map<HTMLVideoElement, Set<number>>(), timers = new Set<ReturnType<typeof setTimeout>>();
  const listen = (v: HTMLVideoElement, type: string, call: () => void, once = false) => v.addEventListener(type, call, {once, signal: ending.signal});
  const frameCall = (v: HTMLVideoElement, call: VideoFrameRequestCallback) => { let ids = asked.get(v); if (!ids) asked.set(v, ids = new Set()); const own = ids, id = v.requestVideoFrameCallback((now, frame) => { own.delete(id); call(now, frame); }); own.add(id); };
  const later = (call: () => void, ms: number) => { const id = setTimeout(() => { timers.delete(id); call(); }, ms); timers.add(id); return id; };
  // An element let go of: stopped, its frame requests cancelled, its source dropped (the browser frees the decoder) and its texture freed.
  const drop = (video: HTMLVideoElement, texture: T.Texture) => { video.pause(); for (const id of asked.get(video) ?? []) video.cancelVideoFrameCallback(id); asked.delete(video); video.removeAttribute('src'); video.load(); texture.dispose(); };
  const show = (i: number) => { current = i; onShow(players[i].texture, players[i].path); onChange(); };
  // A start the browser refuses (a page that must be touched first, a film it cannot play) leaves the queue paused, and the page
  // is told, so that it never shows a film as playing that stands still; Space starts it again (toggle). A start that a pause cut
  // short (AbortError) is no refusal.
  const start = (video: HTMLVideoElement) => { video.play().catch((error: unknown) => { if (gone || (error as {name?: string} | null)?.name === 'AbortError') return; paused = true; onChange(); }); };
  // The middle of the part's first frame, also for frame 0: an element that has never been seeked takes about a quarter
  // of a second to get going and drops its first frames; one that waits on a seeked frame starts on the next frame.
  const startTime = (p: Player) => (p.start + 0.5) / p.fps;
  // The media time of the frame an element last presented: the frame its texture holds. currentTime is the element's clock and runs
  // ahead of that frame, by up to a frame's time. Forgotten when the queue moves an element (the next frame it presents sets it
  // anew), and not believed when it lies far from the clock.
  const presented = new WeakMap<HTMLVideoElement, number>();
  const moveTo = (video: HTMLVideoElement, seconds: number) => { presented.delete(video); video.currentTime = seconds; };
  const shownAt = (video: HTMLVideoElement) => { const at = presented.get(video); return at !== undefined && !video.seeking && Math.abs(at - video.currentTime) < 0.25 ? at : video.currentTime; };
  const make = (part: Part): Player => {
    const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = part.path;
    const texture = new T.VideoTexture(video); texture.colorSpace = T.NoColorSpace; texture.minFilter = texture.magFilter = T.LinearFilter; texture.generateMipmaps = false;
    if (typeof video.requestVideoFrameCallback === 'function') { const note = (_now: number, frame: {mediaTime: number}) => { presented.set(video, frame.mediaTime); frameCall(video, note); }; frameCall(video, note); }
    return {part, path: part.path, start: part.start ?? 0, end: part.end ?? null, fps: part.fps ?? FPS, video, texture};
  };
  // The part on screen is done: stop it where it is and bring in the next one on its first decoded frame.
  function advance(list: Player[], i: number) {
    if (gone || paused || list !== players || current !== i) return;
    const n = (i + 1) % list.length, next = list[n]; list[i].video.pause(); moveTo(next.video, startTime(next));
    const swap = () => { if (list === players) show(n); };
    if (typeof next.video.requestVideoFrameCallback === 'function') frameCall(next.video, swap); else later(swap, 40);
    start(next.video);
  }
  async function load(parts: Part[]) {
    if (gone) return;
    for (const p of players) drop(p.video, p.texture);
    const list = players = parts.map(make);
    list.forEach((p, i) => {
      listen(p.video, 'ended', () => advance(list, i));
      if (p.end === null) return;
      const last = p.end - 1, reached = (seconds: number) => frameAtTime(seconds, p.fps) >= last;
      if (typeof p.video.requestVideoFrameCallback === 'function') { const watch = (_now: number, frame: {mediaTime: number}) => { if (list !== players) return; if (reached(frame.mediaTime)) advance(list, i); frameCall(p.video, watch); }; frameCall(p.video, watch); }
      else listen(p.video, 'timeupdate', () => { if (reached(p.video.currentTime)) advance(list, i); });
    });
    // After dispose() neither listener is left, and the promise stays open: nothing waits on a queue that is gone.
    await Promise.all(list.map(p => new Promise<void>((resolve, reject) => { if (p.video.readyState >= 2) resolve(); else { listen(p.video, 'loadeddata', () => resolve(), true); listen(p.video, 'error', () => reject(Error(`Filmen kunde inte läsas: ${p.path}`)), true); } })));
    if (list !== players) return;
    moveTo(list[0].video, startTime(list[0])); show(0); if (!paused) start(list[0].video);
  }
  async function seek(i: number, seconds: number) {
    if (gone) return;
    const player = players[i]; if (!player) return;
    paused = true; players.forEach(p => p.video.pause()); const v = player.video;
    await new Promise<void>(resolve => { const done = () => { if (typeof v.requestVideoFrameCallback === 'function') { const fallback = later(resolve, 250); frameCall(v, () => { clearTimeout(fallback); timers.delete(fallback); resolve(); }); } else later(resolve, 60); };
      if (Math.abs(v.currentTime - seconds) < 1e-4 && v.readyState >= 2) done(); else { listen(v, 'seeked', done, true); moveTo(v, seconds); } });
    if (gone || players[i] !== player) return;
    player.texture.needsUpdate = true; show(i);
  }
  function toggle(force?: boolean) { if (gone) return; paused = force ?? !paused; const v = players[current]?.video; if (v) { if (paused) v.pause(); else start(v); } onChange(); }
  return {
    load, toggle,
    // Takes the queue down for good, for a page that goes away: every element it made is stopped and emptied, its frame
    // requests and listeners go, its texture is freed, and pending timers are cleared. Neither onShow nor onChange is called
    // again; every later call is a no-op and the getters say there is no film.
    dispose() {
      if (gone) return; gone = true; paused = true;
      for (const p of players) drop(p.video, p.texture); players = []; current = 0;
      ending.abort(); for (const id of timers) clearTimeout(id); timers.clear();
      for (const [v, ids] of asked) for (const id of ids) v.cancelVideoFrameCallback(id); asked.clear();
    },
    // Half a frame past the frame start, so the decoder lands on that frame and not the one before it.
    // Stays inside the part on screen.
    step(frames: number) { const p = players[current]; if (!p) return Promise.resolve(); const last = (p.end ?? Math.max(1, Math.round(p.video.duration * p.fps))) - 1, frame = Math.max(p.start, Math.min(last, frameAtTime(shownAt(p.video), p.fps) + frames)); return seek(current, (frame + 0.5) / p.fps); },
    get paused() { return paused; }, get path() { return players[current]?.path ?? ''; },
    // Source frame of the film on screen, by the queue's one rule (frameAtTime): the frame the element last presented, which is
    // the one in its texture (shownAt).
    frame() { const p = players[current]; return p ? frameAtTime(shownAt(p.video), p.fps) : 0; },
  };
}
