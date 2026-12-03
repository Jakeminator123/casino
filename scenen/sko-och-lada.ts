// The live table's own props in the 3D scene: its shoe, its discard box and the cards in them, laid on the table as a prop of the
// scene ({group, build(edgeZ), apply(state)}, metres), in one of two looks (the key shoe, ShoeLook). Both stand where the measures
// put them (standarden/table-live.ts LIVE.shoe, LIVE.box, LIVE.clearPiece) and hold Docka's own cards.
//   docka    Docka's: the shoe and the box of the Blender build of the live table (dockan/bygge/modeller/bord/standardbord_live.glb,
//            built by dockan/bygge/bygg_bord.py from the same measures), read from that model and laid where Docka lays them
//            (dockan/editor/rum.ts loadTable), their plastic clear acrylic laid over what is behind (clearAcrylic).
//   verklig  the scene's own (realProps, Jakob 2026-12-03: "När kommer de mer verklighetstrogna"): every sheet a slab of thick
//            acrylic that bends what lies behind it through its thickness and shows its polished cut edges (realAcrylic), Docka's
//            deck with a cut card in it, the lip the card is drawn out over, the clear block with its wheel behind the deck, a
//            thick clear base under the box's pile of used cards with the top cards lying a little askew, and their soft shadows
//            on the felt. Only the scene has it: Docka's studio, its films and the anchor pictures compared with them keep the model.
// Where the model cannot be read, both are drawn from the measures (drawnProps).
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CARD, type Vec3} from '../standarden/space.ts';
import {LIVE, liveBox, liveShoeCard, liveShoePose, type LiveSetup} from '../standarden/table-live.ts';
import type {RailLink} from './bord.ts';

type Scene = {lit<M extends T.Material>(material: M): M};
/** The shoe and the box: the scene's real ones (realProps), or Docka's own as its model has them. */
export type ShoeLook = 'verklig' | 'docka';
export const SHOE_LOOKS: readonly ShoeLook[] = ['verklig', 'docka'];

/**
 * Docka's model of the live table, at its address on the studio's server (studion/server/adresser.ts SCENE_FILES), from the
 * page's own folder (/scenen/). Only its shoe and its box are taken (isShoeOrBox), never its table.
 */
export const TABLE_MODEL = '../dockan/bygge/modeller/bord/standardbord_live.glb';
/** The model's objects that are the shoe and the box with their cards and the clear piece before the shoe (bygg_bord.py sko, kassering). */
export const isShoeOrBox = (name: string) => /^(?:sko_|kassering_)/.test(name);
/**
 * The model's clear plastic, by material (bygg_bord.py _klar, _kant, m_acryl), and what each becomes here: the walls, the shoe's
 * light edges on the outer side of each sheet, and the fainter ones on its inner side and across its thickness (the thick
 * acrylic of the painted shoe Jakob chose as the standard, 2026-12-03).
 */
const PLASTIC: Record<string, keyof typeof EDGES | 'wall'> = {sko_akryl: 'wall', kassering_akryl: 'wall', sko_akryl_kant: 'edge', sko_akryl_kant_svag: 'faint'};
/** The edges' acrylic: how milky (haze, its own light) and how polished. */
const EDGES = {edge: {haze: 0.75, rough: 0.08}, faint: {haze: 0.2, rough: 0.1}};

// ---- clear acrylic -------------------------------------------------------------------------------------------------------
/** Acrylic (PMMA): its index of refraction, and what a face reflects of the light that meets it square on ((n - 1)² / (n + 1)², 3.9 %). */
export const ACRYLIC = {ior: 1.49, f0: ((1.49 - 1) / (1.49 + 1)) ** 2};
/**
 * Clear acrylic, polished (roughness `rough`). Each face lets through what lies behind it, less what it reflects (Fresnel at its
 * angle: 3.9 % seen square on, nearly all of it seen edge on, so that a wall seen along its face stands out as a light line) and
 * less a faint milkiness (`haze`); what it reflects (the lamps, the room the table reflects) and that milkiness are its own
 * light, added. The page draws the room and the dealer's film in layers of their own: the acrylic lies over what is already drawn
 * behind it, and the film over the acrylic (renderOrder: the dealer's hands are drawn over the shoe, as before). three.js's own
 * transmission sees only the opaque things of the same scene, here the table (its pass in three.js 0.180, renderTransmissionPass):
 * where the room or the dealer stands behind the tall box and the shoe's back it would give the colour the picture is cleared
 * with, a near black.
 */
export function clearAcrylic(lit: Scene['lit'], {haze = 0.02, rough = 0.03} = {}): T.MeshPhysicalMaterial {
  const material = lit(new T.MeshPhysicalMaterial({color: 0xf4f8ff, metalness: 0, roughness: rough, ior: ACRYLIC.ior, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor}));
  const before = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); shader.uniforms.acrylicHaze = {value: haze};
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float acrylicHaze;\nvoid main() {`).replace('#include <opaque_fragment>', `
  float acrylicFacing = clamp( dot( geometryNormal, geometryViewDir ), 0.0, 1.0 );
  float acrylicReflects = ${ACRYLIC.f0.toFixed(5)} + ${(1 - ACRYLIC.f0).toFixed(5)} * pow( 1.0 - acrylicFacing, 5.0 );
  gl_FragColor = vec4( totalSpecular + totalEmissiveRadiance + acrylicHaze * totalDiffuse, clamp( acrylicReflects + acrylicHaze, 0.0, 1.0 ) );`); };
  material.customProgramCacheKey = () => `${key()}+acrylic`;
  return material;
}

// ---- Docka's shoe and box --------------------------------------------------------------------------------------------------
/** The textures of the model that its shoe and box wear (the card atlas, the deck's striped edges): the others are never read. */
function texturesOf(json: {nodes?: {name?: string; mesh?: number}[]; meshes?: {primitives: {material?: number}[]}[]; materials?: Record<string, unknown>[]}): Set<number> {
  // (a material names a texture as {index} under a key ending in Texture: baseColorTexture, normalTexture, …, also in its extensions)
  const used = new Set<number>(), look = (value: unknown) => { if (!value || typeof value !== 'object') return;
    for (const [key, inner] of Object.entries(value)) { const index = (inner as {index?: unknown} | null)?.index; if (key.endsWith('Texture') && typeof index === 'number') used.add(index); look(inner); } };
  for (const node of json.nodes ?? []) if (isShoeOrBox(node.name ?? '') && node.mesh !== undefined)
    for (const p of json.meshes?.[node.mesh]?.primitives ?? []) if (p.material !== undefined) look(json.materials?.[p.material]);
  return used;
}
/**
 * The shoe and the box of Docka's model (a glb's address, or its bytes), in the model's own frame (metres, y up, +z toward the
 * players, the origin on the floor under the middle of the dealer's edge), and the height of its felt, which Docka lays at the
 * felt's level (rum.ts stallBordet). `textures`: read the cards' pictures (false in Node, which has no pictures).
 */
export async function shoeAndBox(model: string | ArrayBuffer, textures = true): Promise<{objects: T.Object3D[]; feltY: number}> {
  const loader = new GLTFLoader();
  loader.register(parser => { const keep = textures ? texturesOf(parser.json) : new Set<number>();
    return {name: 'scenen_sko_och_lada', loadTexture: (index: number) => keep.has(index) ? null : Promise.resolve(null as unknown as T.Texture)}; });
  const gltf = typeof model === 'string' ? await loader.loadAsync(model) : await loader.parseAsync(model, '');
  const root = gltf.scene; root.updateMatrixWorld(true);
  const felt = root.getObjectByName('bord_filt'); if (!felt) throw Error('Bordsmodellen saknar sin filt (bord_filt).');
  const objects = root.children.filter(o => isShoeOrBox(o.name));
  if (!objects.some(o => o.name.startsWith('sko_')) || !objects.some(o => o.name.startsWith('kassering_'))) throw Error('Bordsmodellen saknar skon eller lådan.');
  return {objects, feltY: new T.Box3().setFromObject(felt).max.y};
}

/** The model's cards, which the real look holds too: the deck and the cards before it in the shoe, the pile and its top card in the box. */
export const isModelCard = (name: string) => /^(?:sko_kort_\d+|sko_kortbunt|kassering_korthog|kassering_overst)$/.test(name);

/**
 * The live table's shoe and discard box with their cards, as a prop of the scene, in the look the state names (apply: its key
 * shoe): Docka's, read from its model (TABLE_MODEL), with clear acrylic for their plastic and the model's own cards, or the real
 * ones (realProps) round the same cards; where the model cannot be read (`model` null, or it fails), the same props drawn from the
 * measures (drawnProps), in both looks. The model's frame lies with its origin under the dealer's edge, as Docka lays it; the
 * measures are the live table's lens world, laid from its dealer edge, which the scene's edge under its camera is.
 */
export function liveProps(scene: Scene, setup: LiveSetup = LIVE, model: string | null = TABLE_MODEL) {
  const group = new T.Group(), acrylics: T.MeshPhysicalMaterial[] = [], looks: Partial<Record<ShoeLook, T.Object3D>> = {};
  let look: ShoeLook = 'verklig';
  const showLook = () => { const one = Object.keys(looks).length > 1; for (const [id, g] of Object.entries(looks)) g.visible = !one || id === look; };
  // the acrylic reflects the room the table reflects (the table's userData.rail, as the cup holders find it)
  const follow = () => { const table = group.parent?.children.find(o => o !== group && o.userData.rail)?.userData.rail as RailLink | undefined; if (table) for (const m of acrylics) table.follow(m, 1); };
  const show = (props: Partial<Record<ShoeLook, T.Object3D>>) => { for (const [id, g] of Object.entries(props)) { looks[id as ShoeLook] = g; group.add(g); } showLook(); follow(); };
  const drawn = () => { const d = drawnProps(scene, setup); acrylics.push(...d.acrylics); show({docka: d.group}); };
  if (!model) drawn();
  else shoeAndBox(model).then(({objects, feltY}) => {
    const made = new Map<T.Material, T.Material>(), clear = {wall: clearAcrylic(scene.lit), edge: clearAcrylic(scene.lit, EDGES.edge), faint: clearAcrylic(scene.lit, EDGES.faint)};
    acrylics.push(...Object.values(clear));
    const inner = new T.Group(); inner.position.set(setup.edge[0], -feltY, 0);
    for (const o of objects) { inner.add(o); o.traverse(m => { const mesh = m as T.Mesh; if (!mesh.isMesh) return;
      const swap = (material: T.Material) => { const plastic = PLASTIC[material.name]; if (plastic) { mesh.renderOrder = 4; return clear[plastic]; }
        let own = made.get(material); if (!own) { own = scene.lit(material); made.set(material, own); } return own; };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material); }); }
    // the real look holds the same cards (copies sharing their shapes and materials), round its own acrylic
    const real = realProps(scene, setup, {objects: objects.filter(o => isModelCard(o.name)).map(o => o.clone()), feltY});
    acrylics.push(...real.acrylics);
    show({docka: inner, verklig: real.group});
  }, (error: unknown) => { console.warn(`Skon och lådan ritas ur måtten: Dockans bordsmodell gick inte att läsa (${(error as Error)?.message ?? error}).`); drawn(); });
  return {group, build(edgeZ: number) { group.position.set(0, 0, edgeZ); follow(); },
    apply(state: {shoe: ShoeLook}) { look = SHOE_LOOKS.includes(state.shoe) ? state.shoe : 'verklig'; showLook(); }};
}

// ---- the real shoe and box (the look verklig) ------------------------------------------------------------------------------
/**
 * The real look's measures that the live table does not give (antaget, after the painted shoe Jakob chose as the standard,
 * 2026-12-03, and real shoes and discard holders): its sheets' thickness, the box's clear base, the lip, the cut card and the
 * block behind the deck. Every outer measure and place is the live table's (LIVE.shoe, LIVE.box, LIVE.clearPiece).
 *   wall       the shoe's walls and back, thick acrylic as in the painted shoe and Docka's (bygg_bord.py AKRYL)
 *   thin       its bottom, bed and front frame, and the clear piece before it (bygg_bord.py AKRYL_TUNN: the bed begins 3 mm over the felt)
 *   frameSide  the front frame's side bars inside the walls (bygg_bord.py RAM_SIDA)
 *   lip        the low clear lip across the front's foot that the card is drawn out over, under the next card's lower edge
 *              (windowLift): as high as this, from the foot's front edge to where the bed begins
 *   rounding   the clear piece's corners, rounded as cut and polished acrylic is
 *   boxBase    the box's clear base, thick as a discard holder's foot is; its walls are LIVE.box.wall, so that a card (88 mm) lies
 *              in it inside its measured depth (93 mm); `line` the half width of the light lines along the base's polished edges
 *   block      the clear block behind the deck along the bed, and the wheel it rolls on (the film shows a clear block with a wheel)
 *   cut        the cut card: how far into the deck from its front, as a share of the deck, how far it stands up out of it, and
 *              how much wider than the deck it is, so that it shows as a red line in the deck's sides; red, as the film's (LIVE.cutCard)
 *   askew      the top cards of the box's pile: how many, and how far each lies turned (degrees) and moved (metres) at most
 *   shadow     how dark the felt is under the shoe, the deck in it, the clear piece and the pile, and how far it spreads past the foot
 */
export const REAL = {wall: 0.005, thin: 0.003, frameSide: 0.0015, lip: 0.0022, rounding: 0.004, boxBase: 0.012, line: 0.0004,
  block: {length: 0.045, through: 0.02, wheel: 0.008, wheelWidth: 0.007}, cut: {into: 0.78, out: 0.005, wider: 0.0008, thickness: 0.0005},
  askew: {cards: 4, turn: 1.4, move: 0.0012}, shadow: {shoe: 0.1, deck: 0.22, pile: 0.3, clear: 0.05, spread: 0.012}};

type Part = {name: string; pts: Vec3[]; thick: Vec3; kind: 'face' | 'edge' | 'solid'; through?: number; haze?: number};
const add3 = (p: Vec3, ...steps: [Vec3, number][]) => steps.reduce<Vec3>((q, [d, k]) => [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k], p);
const UP: Vec3 = [0, 1, 0];
/** A convex outline with its corners rounded (radius r, `steps` points each), in its own plane. */
export function roundCorners(pts: Vec3[], r: number, steps = 5): Vec3[] {
  const out: Vec3[] = [], n = pts.length, unit = (a: Vec3, b: Vec3): Vec3 => { const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
  for (let i = 0; i < n; i++) {
    const p = pts[i], toPrev = unit(p, pts[(i + n - 1) % n]), toNext = unit(p, pts[(i + 1) % n]);
    const half = Math.acos(Math.max(-1, Math.min(1, toPrev[0] * toNext[0] + toPrev[1] * toNext[1] + toPrev[2] * toNext[2]))) / 2, along = r / Math.tan(half);
    const a = add3(p, [toPrev, along]), b = add3(p, [toNext, along]);
    // the arc, drawn as the quadratic curve from a by the corner to b: round enough at 4 mm
    for (let k = 0; k <= steps; k++) { const t = k / steps; out.push(add3(a, [[p[0] - a[0], p[1] - a[1], p[2] - a[2]], 2 * t * (1 - t)], [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], t * t])); }
  }
  return out;
}

/**
 * The real shoe and box as slabs of acrylic, in the live table's lens world (metres, y up from the felt): each a flat outline
 * (`pts`, convex) and the thickness behind it (`thick`). The shoe as Docka's is built (bygg_bord.py sko: its foot, its walls'
 * tops straight from the front's top to the back's, the front leaning back with its window, the bed rising toward the back,
 * the clear piece before it), with its walls and back REAL.wall thick inward from the measures so that it stands in the same
 * place, the lip across the front's foot, and the block behind the deck; the box on its measured foot, its base REAL.boxBase
 * thick and its walls LIVE.box.wall standing on it. kind: 'face' a sheet seen through its broad faces, with cut edges round
 * them (also the box's base: seen through its top, and bright at its sides from the light led through it, as a thick clear
 * base is); 'edge' a strip so narrow that all of it is cut edge (the lip); 'solid' a clear block seen through every face,
 * which bends what is behind it as a sheet `through` metres thick would (the block behind the deck). The cut card in the
 * deck and the shadows' feet come with them.
 */
export function realShoeAndBox(setup: LiveSetup = LIVE) {
  const s = setup.shoe, pose = liveShoePose(s), ax = pose.back, side = pose.far, f = pose.front, wt = REAL.wall, wb = REAL.thin;
  const P = (u: number, v: number, h: number) => add3(f, [ax, u], [side, v], [UP, h]);
  const lean = s.plateLean, hf = s.frontHeight, hb = s.backHeight, ln = s.length, wd = s.width, uf = hf / Math.tan(lean);
  const shoe: Part[] = [];
  const prof: [number, number][] = [[0, 0], [ln, 0], [ln, hb], [uf, hf]];
  shoe.push({name: 'vagg_nara', pts: prof.map(([u, h]) => P(u, 0, h)), thick: side.map(c => c * wt) as Vec3, kind: 'face'});
  shoe.push({name: 'vagg_bortre', pts: prof.map(([u, h]) => P(u, wd, h)), thick: side.map(c => -c * wt) as Vec3, kind: 'face'});
  // the bottom and the back between the walls, so that the walls' cut ends show at the corners as a glued box's do
  shoe.push({name: 'botten', pts: [P(0, wt, 0), P(ln - wt, wt, 0), P(ln - wt, wd - wt, 0), P(0, wd - wt, 0)], thick: [0, wb, 0], kind: 'face'});
  shoe.push({name: 'rygg', pts: [P(ln, wt, 0), P(ln, wd - wt, 0), P(ln, wd - wt, hb), P(ln, wt, hb)], thick: ax.map(c => -c * wt) as Vec3, kind: 'face'});
  // the front: a frame in the front's plane (s up it from the foot's front edge), side bars inside the walls and a top bar over
  // the window 2 mm over the next card; open between them, where the card is seen and drawn out. The bars begin where their
  // inner face meets the felt (s0), so that no plastic lies under the felt.
  const S: Vec3 = [ax[0] * Math.cos(lean), Math.sin(lean), ax[2] * Math.cos(lean)], N: Vec3 = [-ax[0] * Math.sin(lean), Math.cos(lean), -ax[2] * Math.sin(lean)];
  const F = (sUp: number, v: number) => add3(f, [S, sUp], [side, v]), inward = N.map(c => -c * wb) as Vec3;
  const s0 = wb / Math.tan(lean), sTop = hf / Math.sin(lean), sCard = s.windowLift / Math.sin(lean) + CARD.width + 0.002, v0 = wt + REAL.frameSide, v1 = wd - wt - REAL.frameSide;
  shoe.push({name: 'front_nara', pts: [F(s0, wt), F(s0, v0), F(sTop, v0), F(sTop, wt)], thick: inward, kind: 'face'});
  shoe.push({name: 'front_bortre', pts: [F(s0, v1), F(s0, wd - wt), F(sTop, wd - wt), F(sTop, v1)], thick: inward, kind: 'face'});
  shoe.push({name: 'front_topp', pts: [F(sCard, v0), F(sCard, v1), F(sTop, v1), F(sTop, v0)], thick: inward, kind: 'face'});
  // the lip: a low clear bar lying on the felt across the front's foot, between the side bars, from the foot's front edge to
  // where the bed begins, under the next card's lower edge
  const uBed = s.windowLift / Math.tan(lean);
  shoe.push({name: 'lapp', pts: [P(0, v0, 0), P(0, v1, 0), P(uBed, v1, 0), P(uBed, v0, 0)], thick: [0, REAL.lip, 0], kind: 'edge'});
  // the bed, from the next card's lower edge at the front rising to the back, wb thick under its face
  const bed = s.bedLean, Bd: Vec3 = [ax[0] * Math.cos(bed), Math.sin(bed), ax[2] * Math.cos(bed)], u0 = uBed, run = (ln - wt - u0) / Math.cos(bed);
  const b0 = P(u0, wt, s.windowLift), b1 = P(u0, wd - wt, s.windowLift);
  shoe.push({name: 'badd', pts: [b0, b1, add3(b1, [Bd, run]), add3(b0, [Bd, run])], thick: [0, -wb, 0], kind: 'face'});
  // the deck lies along the bed from the next card (liveShoeCard) deckLength back; the block stands behind it, a card's size
  const card = liveShoeCard(s), k0 = add3(card.centre, [Bd, s.deckLength]), hx = card.short.map(c => c * CARD.width / 2) as Vec3, hy = card.long.map(c => c * (CARD.height / 2 + 0.002)) as Vec3;
  const blockFace = [add3(k0, [hx, -1], [hy, -1]), add3(k0, [hx, 1], [hy, -1]), add3(k0, [hx, 1], [hy, 1]), add3(k0, [hx, -1], [hy, 1])];
  shoe.push({name: 'kloss', pts: blockFace, thick: Bd.map(c => c * REAL.block.length) as Vec3, kind: 'solid', through: REAL.block.through});
  // the clear piece lying flat on the felt before the front, its corners rounded
  shoe.push({name: 'los_bit', pts: roundCorners(setup.clearPiece.corners, REAL.rounding), thick: [0, wb, 0], kind: 'face'});
  // the wheel at the block's lower back end, its rim on the bed: its middle, its axle (across the shoe) and radius
  const bedUp: Vec3 = [-ax[0] * Math.sin(bed), Math.cos(bed), -ax[2] * Math.sin(bed)], blockFoot = add3(k0, [hx, -1]);
  const wheel = {centre: add3(blockFoot, [Bd, REAL.block.length - REAL.block.wheel * 1.2], [bedUp, REAL.block.wheel + 0.0005]), axle: side, radius: REAL.block.wheel, width: REAL.block.wheelWidth};
  // the cut card: in the deck, a share of it in from the front, standing up out of it
  const cutCard = {centre: add3(card.centre, [Bd, s.deckLength * REAL.cut.into], [card.short, REAL.cut.out]), long: card.long, short: card.short, out: card.out};
  // The box: its foot as measured, turned as it lies; the base on the felt and the walls standing on it, the near and far
  // walls across the whole width and the side walls between them.
  const bx = setup.box, {centre, turn} = liveBox(bx), across: Vec3 = [Math.cos(turn), 0, -Math.sin(turn)], depth: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
  const Q = (a: number, d: number, h: number) => add3(centre, [across, a - bx.width / 2], [depth, d - bx.depth / 2], [UP, h]);
  const W = bx.width, D = bx.depth, H = bx.height, ww = bx.wall, bb = REAL.boxBase, box: Part[] = [];
  const foot = [Q(0, 0, 0), Q(W, 0, 0), Q(W, D, 0), Q(0, D, 0)];
  // (a little milky: light caught inside a thick clear block comes out of all of it, which makes such a base look light)
  box.push({name: 'bas', pts: foot, thick: [0, bb, 0], kind: 'solid', through: bb, haze: 0.12});
  box.push({name: 'vagg_fram', pts: [Q(0, D, bb), Q(W, D, bb), Q(W, D, H), Q(0, D, H)], thick: depth.map(c => -c * ww) as Vec3, kind: 'face'});
  box.push({name: 'vagg_bak', pts: [Q(0, 0, bb), Q(W, 0, bb), Q(W, 0, H), Q(0, 0, H)], thick: depth.map(c => c * ww) as Vec3, kind: 'face'});
  box.push({name: 'vagg_h', pts: [Q(0, ww, bb), Q(0, D - ww, bb), Q(0, D - ww, H), Q(0, ww, H)], thick: across.map(c => c * ww) as Vec3, kind: 'face'});
  box.push({name: 'vagg_v', pts: [Q(W, ww, bb), Q(W, D - ww, bb), Q(W, D - ww, H), Q(W, ww, H)], thick: across.map(c => -c * ww) as Vec3, kind: 'face'});
  // the shadows' feet on the felt: the shoe's (darkest under the deck), the clear piece's, the box's
  const shadows = [
    {name: 'sko', corners: [P(0, 0, 0), P(ln, 0, 0), P(ln, wd, 0), P(0, wd, 0)], strength: REAL.shadow.shoe},
    // (the deck's foot: from the next card's lower edge to the last card's, along the shoe, between the walls)
    {name: 'lek', corners: [P(u0, wt, 0), P(u0 + s.deckLength * Math.cos(bed), wt, 0), P(u0 + s.deckLength * Math.cos(bed), wd - wt, 0), P(u0, wd - wt, 0)], strength: REAL.shadow.deck},
    {name: 'los_bit', corners: setup.clearPiece.corners, strength: REAL.shadow.clear},
    {name: 'lada', corners: foot, strength: REAL.shadow.pile},
  ];
  // a solid block's polished edges (the base's round its top and its foot and up its corners, the block's behind the deck),
  // where the light led through it comes out
  const lines: [Vec3, Vec3][] = [...shoe, ...box].filter(p => p.kind === 'solid').flatMap(p => { const a = p.pts, b = a.map(q => add3(q, [p.thick, 1]));
    return a.flatMap((q, i) => [[q, a[(i + 1) % a.length]], [b[i], b[(i + 1) % a.length]], [q, b[i]]] as [Vec3, Vec3][]); });
  return {shoe, box, lines, cutCard, wheel, shadows, lift: bb, inside: {width: W - 2 * ww, depth: D - 2 * ww}};
}

/**
 * A slab as a closed solid: the outline and the outline moved by `thick`, and the band between them; flat normals pointing
 * out of it, so that only the faces toward the camera are drawn. Group 0 is the two broad faces, group 1 the cut edges (for a
 * block of kind 'thick', all of it is group 1). Its points are counted from its middle, which is returned: the scene sorts its
 * clear things by where each one's middle is.
 */
export function slabGeometry(part: Part): {geometry: T.BufferGeometry; middle: Vec3} {
  const a = part.pts, b = a.map(p => add3(p, [part.thick, 1])), n = a.length, all = [...a, ...b];
  const middle = all.reduce<Vec3>((m, p) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0]);
  const position: number[] = [], normal: number[] = [];
  const face = (poly: Vec3[]) => {
    const c = poly.reduce<Vec3>((m, p) => [m[0] + p[0] / poly.length, m[1] + p[1] / poly.length, m[2] + p[2] / poly.length], [0, 0, 0]);
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const l = Math.hypot(nx, ny, nz) || 1; let nn: Vec3 = [nx / l, ny / l, nz / l];
    const outward = (c[0] - middle[0]) * nn[0] + (c[1] - middle[1]) * nn[1] + (c[2] - middle[2]) * nn[2] >= 0;
    const ring = outward ? poly : [...poly].reverse(); if (!outward) nn = [-nn[0], -nn[1], -nn[2]];
    for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0], ring[i], ring[i + 1]]) { position.push(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]); normal.push(...nn); }
  };
  face(a); face(b); const broad = position.length / 3;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([a[i], a[j], b[j], b[i]]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  if (part.kind === 'face') { g.addGroup(0, broad, 0); g.addGroup(broad, position.length / 3 - broad, 1); } else g.addGroup(0, position.length / 3, part.kind === 'edge' ? 1 : 0);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return {geometry: g, middle};
}

/**
 * How the real acrylic shows: `absorb` what a metre of it takes of red, green and blue (a faint cool tint where it is thick, as
 * in the box's base); a face's milkiness (`haze`, its own light) and polish (`rough`); a cut edge's milkiness, polish and how
 * much it hides of what is behind it (`cover`): light led through the sheet comes out at its polished edges, which is why a clear
 * sheet's edges are its brightest lines and vary along their length with the light (the painted shoe's thin light edges).
 */
export const REAL_ACRYLIC = {absorb: [5, 2.2, 3] as Vec3, face: {haze: 0.012, rough: 0.025}, edge: {haze: 0.4, rough: 0.12, cover: 0.24}};
type AcrylicUniforms = {acrylicMode: {value: number}; acrylicSlab: {value: number}; acrylicHaze: {value: number}; acrylicCover: {value: number}; acrylicAbsorb: {value: T.Vector3};
  acrylicBehind: {value: T.Texture | null}; acrylicRect: {value: T.Vector4}; acrylicTex: {value: T.Vector2}; acrylicScreen: {value: T.Vector2}};
/**
 * The real look's acrylic, for a sheet `slab` metres thick: a face (mode 0, or 1 once what is behind it has been copied) or its
 * cut edges (mode 2). A face lets through what lies behind it, bent through the sheet (Snell, ior 1.49: a ray that meets it
 * aslant comes out the far face parallel but moved, so that what is behind is seen moved; through the box's base and the block
 * behind the deck it is moved most), less what both faces reflect (Fresnel at the angle) and what the plastic takes on its way
 * through (absorb); what it reflects of the lamps and the room and its faint milkiness are its own light. What is behind is read
 * from a copy of the picture as drawn just before the sheet (copyBehind): the room and the dealer's film are drawn in layers of
 * their own, which three.js's own transmission does not see (it would show the near black the picture is cleared with behind
 * the tall box). Without a copy (mode 0: the foreground drawn into a target of its own, with focus on) the face lies over what is
 * drawn behind it, unbent, as Docka's (clearAcrylic). The film is drawn over it (renderOrder), as before.
 */
export function realAcrylic(lit: Scene['lit'], slab: number, edge = false, haze?: number): {material: T.MeshPhysicalMaterial; uniforms: AcrylicUniforms} {
  const look = {...(edge ? REAL_ACRYLIC.edge : REAL_ACRYLIC.face), ...(haze !== undefined ? {haze} : {})};
  const material = lit(new T.MeshPhysicalMaterial({color: edge ? 0xffffff : 0xf4f8ff, metalness: 0, roughness: look.rough, ior: ACRYLIC.ior, side: T.FrontSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor}));
  const uniforms: AcrylicUniforms = {acrylicMode: {value: edge ? 2 : 0}, acrylicSlab: {value: slab}, acrylicHaze: {value: look.haze}, acrylicCover: {value: REAL_ACRYLIC.edge.cover}, acrylicAbsorb: {value: new T.Vector3(...REAL_ACRYLIC.absorb)},
    acrylicBehind: {value: null}, acrylicRect: {value: new T.Vector4(0, 0, 1, 1)}, acrylicTex: {value: new T.Vector2(1, 1)}, acrylicScreen: {value: new T.Vector2(1, 1)}};
  const before = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform mat4 projectionMatrix;
uniform float acrylicMode, acrylicSlab, acrylicHaze, acrylicCover; uniform vec3 acrylicAbsorb; uniform sampler2D acrylicBehind; uniform vec4 acrylicRect; uniform vec2 acrylicTex, acrylicScreen;
void main() {`).replace('#include <opaque_fragment>', `
  float acrylicFacing = clamp( dot( geometryNormal, geometryViewDir ), 0.0, 1.0 );
  float acrylicF = ${ACRYLIC.f0.toFixed(5)} + ${(1 - ACRYLIC.f0).toFixed(5)} * pow( 1.0 - acrylicFacing, 5.0 );
  vec3 acrylicIn = - geometryViewDir, acrylicRay = refract( acrylicIn, geometryNormal, ${(1 / ACRYLIC.ior).toFixed(5)} );
  float acrylicPath = acrylicSlab / max( dot( acrylicRay, - geometryNormal ), 0.2 );
  vec3 acrylicKeep = ( 1.0 - acrylicF ) * ( 1.0 - acrylicF ) * exp( - acrylicAbsorb * acrylicPath );
  vec3 acrylicOwn = totalSpecular + totalEmissiveRadiance + acrylicHaze * totalDiffuse;
  if ( acrylicMode > 1.5 ) gl_FragColor = vec4( acrylicOwn, clamp( acrylicCover + acrylicF, 0.0, 1.0 ) );
  else if ( acrylicMode > 0.5 ) {
    vec3 acrylicOut = geometryPosition + acrylicRay * acrylicPath, acrylicStraight = geometryPosition + acrylicIn * dot( acrylicOut - geometryPosition, acrylicIn );
    vec4 acrylicA = projectionMatrix * vec4( acrylicOut, 1.0 ), acrylicB = projectionMatrix * vec4( acrylicStraight, 1.0 );
    vec2 acrylicAt = gl_FragCoord.xy + ( acrylicA.xy / acrylicA.w - acrylicB.xy / acrylicB.w ) * 0.5 * acrylicScreen;
    acrylicAt = clamp( acrylicAt, acrylicRect.xy + 0.5, acrylicRect.xy + acrylicRect.zw - 0.5 );
    vec3 acrylicBack = sRGBTransferEOTF( texture2D( acrylicBehind, ( acrylicAt - acrylicRect.xy ) / acrylicTex ) ).rgb;
    gl_FragColor = vec4( acrylicBack * acrylicKeep + acrylicOwn, 1.0 );
  } else gl_FragColor = vec4( acrylicOwn, clamp( 1.0 - dot( acrylicKeep, vec3( 0.2126, 0.7152, 0.0722 ) ) + acrylicHaze, 0.0, 1.0 ) );`); };
  material.customProgramCacheKey = () => `${key()}+acrylic-real`;
  return {material, uniforms};
}

/**
 * What lies behind a clear sheet, copied from the picture as drawn so far just before the sheet is drawn, for realAcrylic: only
 * the part of the picture the sheet covers (its box through the camera, and a margin for how far the sheet bends it), into one
 * texture all the sheets share in turn. The scene sorts its clear things back to front, so a sheet sees the sheets behind it.
 * Nothing is copied while the foreground goes to a target of its own (focus on: a multisampled target cannot be copied from),
 * nor where the sheet is not on the picture; the sheet then lies over what is drawn (mode 0).
 */
export function copyBehind() {
  let texture: T.FramebufferTexture | null = null, made: T.WebGLRenderer | null = null;
  const box = new T.Box3(), corner = new T.Vector3(), screen = new T.Vector2();
  const copy = (renderer: T.WebGLRenderer, camera: T.Camera, mesh: T.Mesh, u: AcrylicUniforms) => {
    u.acrylicMode.value = 0;
    if (renderer.getRenderTarget() !== null || !mesh.geometry.boundingBox) return;
    renderer.getDrawingBufferSize(screen);
    box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, whole = false;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
      if (corner.z > -0.01) { whole = true; break; } // (a corner behind the camera: the whole picture)
      corner.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
    }
    const margin = Math.ceil(0.03 * screen.y), W = screen.x, H = screen.y;
    const X0 = whole ? 0 : Math.max(0, Math.floor((x0 * 0.5 + 0.5) * W) - margin), X1 = whole ? W : Math.min(W, Math.ceil((x1 * 0.5 + 0.5) * W) + margin);
    const Y0 = whole ? 0 : Math.max(0, Math.floor((y0 * 0.5 + 0.5) * H) - margin), Y1 = whole ? H : Math.min(H, Math.ceil((y1 * 0.5 + 0.5) * H) + margin);
    const w = X1 - X0, h = Y1 - Y0; if (w < 2 || h < 2) return;
    if (!texture || made !== renderer || w > texture.image.width || h > texture.image.height) {
      const tw = Math.max(w, texture?.image.width ?? 0, 256), th = Math.max(h, texture?.image.height ?? 0, 256);
      texture?.dispose(); texture = new T.FramebufferTexture(Math.ceil(tw / 128) * 128, Math.ceil(th / 128) * 128); made = renderer;
      // RGB, as the picture's buffer has no alpha (an RGBA texture cannot be copied from it), and sized, as three.js 0.180 asks for
      // an unsized RGB the texture's storage cannot be made with
      texture.format = T.RGBFormat; texture.internalFormat = 'RGB8'; texture.minFilter = texture.magFilter = T.LinearFilter; texture.generateMipmaps = false; renderer.initTexture(texture);
    }
    // only the part the sheet covers (three.js's copyFramebufferToTexture copies the texture's whole size): the texture bound
    // through three.js's own state, so that it knows what is bound afterwards
    const gl = renderer.getContext(), own = (renderer.properties.get(texture) as {__webglTexture?: WebGLTexture}).__webglTexture;
    if (!own) return;
    renderer.state.bindTexture(gl.TEXTURE_2D, own); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, X0, Y0, w, h); renderer.state.unbindTexture();
    u.acrylicMode.value = 1; u.acrylicBehind.value = texture; u.acrylicRect.value.set(X0, Y0, w, h); u.acrylicTex.value.set(texture.image.width, texture.image.height); u.acrylicScreen.value.copy(screen);
  };
  return {copy};
}

/**
 * A soft shadow on the felt under a foot (four corners on the felt, in order round): as dark as `strength` under the foot,
 * fading out over REAL.shadow.spread past it. Clear plastic throws little shadow; the cards in it throw it, so the shoe's and
 * the box's are darkest where the deck and the pile stand. Drawn just over the felt and under the clear things.
 */
export function feltShadow(lit: Scene['lit'], corners: Vec3[], strength: number): T.Mesh {
  const [a, b, , d] = corners, along: Vec3 = [b[0] - a[0], 0, b[2] - a[2]], across: Vec3 = [d[0] - a[0], 0, d[2] - a[2]];
  const L = Math.hypot(along[0], along[2]), Wd = Math.hypot(across[0], across[2]), m = REAL.shadow.spread, S = 64;
  const data = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = ((i + 0.5) / S) * (L + 2 * m) - m - L / 2, y = ((j + 0.5) / S) * (Wd + 2 * m) - m - Wd / 2;
    const out = Math.hypot(Math.max(0, Math.abs(x) - L / 2), Math.max(0, Math.abs(y) - Wd / 2));
    data[4 * (j * S + i) + 3] = Math.round(255 * strength * Math.exp(-((out / (0.42 * m)) ** 2))); // full under the foot
  }
  const map = new T.DataTexture(data, S, S); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  const plane = new T.PlaneGeometry(L + 2 * m, Wd + 2 * m).rotateX(-Math.PI / 2); // (its x along the foot's first side, its z across)
  const mesh = new T.Mesh(plane, lit(new T.MeshBasicMaterial({color: 0x000000, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})));
  mesh.position.set((a[0] + corners[2][0]) / 2, 0.0004, (a[2] + corners[2][2]) / 2);
  // turned so that its x lies along the first side; the shadow is the same both ways across, so z is whichever keeps it a turn
  const x = new T.Vector3(along[0] / L, 0, along[2] / L), z = new T.Vector3().crossVectors(x, new T.Vector3(0, 1, 0));
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, new T.Vector3(0, 1, 0), z)); mesh.renderOrder = 3;
  return mesh;
}

/**
 * The real shoe and box (the look verklig) as a group in the live table's lens world laid from its dealer edge, as drawnProps is:
 * the acrylic of realShoeAndBox (realAcrylic, each sheet copying what is behind it before it is drawn), the cut card, the block's
 * wheel and the shadows on the felt; and Docka's cards (`cards`, the model's objects that isModelCard names, in the model's frame
 * with its felt at feltY), the box's pile lifted onto the clear base and its top cards laid a little askew.
 */
export function realProps(scene: Scene, setup: LiveSetup = LIVE, cards: {objects: T.Object3D[]; feltY: number} | null = null) {
  const group = new T.Group(), live = new T.Group(), parts = realShoeAndBox(setup), acrylics: T.MeshPhysicalMaterial[] = [], behind = copyBehind();
  live.position.set(0, 0, -setup.edge[2]); group.add(live);
  const edges = new Map<number, T.MeshPhysicalMaterial>();
  const edgeOf = (slab: number) => { let m = edges.get(slab); if (!m) { m = realAcrylic(scene.lit, slab, true).material; edges.set(slab, m); acrylics.push(m); } return m; };
  const thickness = (p: Part) => p.through ?? Math.hypot(...p.thick);
  for (const part of [...parts.shoe, ...parts.box]) {
    const {geometry, middle} = slabGeometry(part), slab = thickness(part), face = realAcrylic(scene.lit, slab, false, part.haze), edge = edgeOf(slab);
    acrylics.push(face.material);
    const mesh = new T.Mesh(geometry, [face.material, edge]); mesh.name = `verklig_${part.name}`; mesh.position.set(...middle); mesh.renderOrder = 4;
    mesh.onBeforeRender = (renderer, _scene, camera, _geometry, material) => { if (material === face.material) behind.copy(renderer, camera, mesh, face.uniforms); };
    live.add(mesh);
  }
  // the cut card: red plastic, standing up out of the deck
  const c = parts.cutCard, cutCorners = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([l, h]) => add3(c.centre, [c.long, l * (CARD.height + REAL.cut.wider) / 2], [c.short, h * CARD.width / 2]));
  const cut = slabGeometry({name: 'skarkort', pts: roundCorners(cutCorners, CARD.corner, 3), thick: c.out.map(v => v * REAL.cut.thickness) as Vec3, kind: 'face'});
  const cutCard = new T.Mesh(cut.geometry, scene.lit(new T.MeshStandardMaterial({color: 0xb3121c, roughness: 0.28, metalness: 0}))); cutCard.position.set(...cut.middle); cutCard.name = 'verklig_skarkort';
  // the block's wheel, dark rubber, seen through the block
  const wh = parts.wheel, wheel = new T.Mesh(new T.CylinderGeometry(wh.radius, wh.radius, wh.width, 28), scene.lit(new T.MeshStandardMaterial({color: 0x1c1c1e, roughness: 0.6})));
  wheel.position.set(...wh.centre); wheel.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...wh.axle)); wheel.name = 'verklig_hjul';
  // the solid blocks' light edges: thin strips of cut edge along their lines (REAL.line their half width)
  const strips = parts.lines.map(([a, b]) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = new T.Mesh(new T.BoxGeometry(REAL.line * 2, d.length(), REAL.line * 2), edgeOf(REAL.boxBase));
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.renderOrder = 4; return m; });
  live.add(cutCard, wheel, ...strips, ...parts.shadows.map(sh => feltShadow(scene.lit, sh.corners, sh.strength)));
  if (cards) {
    const inner = new T.Group(); inner.position.set(setup.edge[0], -cards.feltY, 0); group.add(inner);
    const made = new Map<T.Material, T.Material>(), own = (m: T.Material) => { let o = made.get(m); if (!o) { o = scene.lit(m); made.set(m, o); } return o; };
    // the model's pile lies on its box's floor, 1.5 mm over the felt (bygg_bord.py kassering_botten): lifted onto the real base
    const floor = 0.0015, lift = parts.lift - floor;
    for (const o of cards.objects) {
      o.traverse(m => { const mesh = m as T.Mesh; if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material); });
      if (o.name.startsWith('kassering_')) o.position.y += lift;
      inner.add(o);
    }
    // a few more cards on the pile, each lying a little turned and moved as they fall into the box, inside its walls
    const top = cards.objects.find(o => o.name === 'kassering_overst'), rnd = seeded(372);
    if (top) for (let k = 1; k <= REAL.askew.cards; k++) {
      const card = top.clone(); card.position.y += k * (CARD.thickness + 0.00005);
      card.rotateY((rnd() * 2 - 1) * REAL.askew.turn * Math.PI / 180); card.position.x += (rnd() * 2 - 1) * REAL.askew.move; card.position.z += (rnd() * 2 - 1) * REAL.askew.move;
      inner.add(card);
    }
  }
  return {group, acrylics};
}
/** A small seeded random number generator (mulberry32), so that the cards lie the same way every time. */
function seeded(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- the same props drawn from the measures ----------------------------------------------------------------------------------
/**
 * The live table's clear shoe and its clear discard box at the dealer's right, drawn from their measures (standarden/table-live.ts LIVE:
 * the shoe's foot, its heights and its front leaning back, open at the top; inside, the bed rising toward the back and the deck
 * lying on it, every card leaning as the front with its long side across the shoe, the next one's back in the front; the clear
 * piece lying before it; the box's foot and height, and the used cards lying flat in it, back up). Nothing is read from a file.
 * The points are the live table's lens world; the group lies with that world's dealer edge at the scene's origin.
 */
export function drawnProps(scene: Scene, setup: LiveSetup = LIVE) {
  const group = new T.Group(), s = setup.shoe, pose = liveShoePose(s), up: Vec3 = [0, 1, 0];
  const glass = clearAcrylic(scene.lit);
  const edge = new T.LineBasicMaterial({color: 0xdce6ea, transparent: true, opacity: 0.6});
  const backs = scene.lit(new T.MeshStandardMaterial({color: 0x8c2030, roughness: 0.75, side: T.DoubleSide})); // the cards' backs
  const sides = scene.lit(new T.MeshStandardMaterial({color: 0xe8e2d6, roughness: 0.8, side: T.DoubleSide})); // a deck's edges, seen from the side
  const at = (p: Vec3, ...steps: [Vec3, number][]) => steps.reduce<Vec3>((q, [d, k]) => [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k], p);
  const FACES = [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]];
  const geometry = (c: Vec3[], faces: number[][]) => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(c.flat(), 3)); g.setIndex(faces.flatMap(([a, b, d, e]) => [a, b, d, a, d, e])); return g;
  };
  /** A clear solid from its corners (bottom four, then top four, in the same order round), with its edges drawn; `open`: no top. */
  const solid = (c: Vec3[], open = false) => {
    const g = geometry(c, open ? FACES.slice(0, 5) : FACES); g.computeVertexNormals();
    const mesh = new T.Mesh(g, glass); mesh.renderOrder = 4; return [mesh, new T.LineSegments(new T.EdgesGeometry(g, 20), edge)];
  };
  /** A pile of cards from its corners as solid() has them: the first four face shows `face` (a back), the others the deck's edges. */
  const pile = (c: Vec3[], face: number) => {
    const g = geometry(c, FACES).toNonIndexed(); g.computeVertexNormals();
    FACES.forEach((_, i) => g.addGroup(i * 6, 6, i === face ? 0 : 1));
    return new T.Mesh(g, [backs, sides]);
  };
  // The shoe: its foot from the front corner toward the players back along the shoe and across to its far wall, the back end
  // backHeight high, the front leaning back from the foot to frontHeight, the walls' top edges straight between; open at the top.
  const lean = s.frontHeight / Math.tan(s.plateLean), f = pose.front, b = pose.back, w = pose.far;
  const foot = [f, at(f, [w, s.width]), at(f, [w, s.width], [b, s.length]), at(f, [b, s.length])];
  const shoe = solid([...foot, at(foot[0], [b, lean], [up, s.frontHeight]), at(foot[1], [b, lean], [up, s.frontHeight]), at(foot[2], [up, s.backHeight]), at(foot[3], [up, s.backHeight])], true);
  // the bed, rising from the next card's lower edge at the front to the back, and the deck lying on it: the next card's back in
  // the front (liveShoeCard), the rest of the cards behind it along the bed, deckLength in all
  const bed: Vec3 = [b[0] * Math.cos(s.bedLean), Math.sin(s.bedLean), b[2] * Math.cos(s.bedLean)], u0 = s.windowLift / Math.tan(s.plateLean), run = (s.length - u0) / Math.cos(s.bedLean);
  const bedFront = [at(f, [b, u0], [up, s.windowLift]), at(f, [b, u0], [up, s.windowLift], [w, s.width])];
  const bedPlate = solid([...bedFront.map(p => at(p, [up, -0.003])), ...[...bedFront].reverse().map(p => at(p, [bed, run], [up, -0.003])), ...bedFront, ...[...bedFront].reverse().map(p => at(p, [bed, run]))]);
  const card = liveShoeCard(s), face = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([l, h]) => at(card.centre, [card.long, l * CARD.height / 2], [card.short, h * CARD.width / 2], [card.out, CARD.thickness / 2]));
  const deck = pile([...face, ...face.map(p => at(p, [bed, s.deckLength]))], 0);
  // the separate clear piece lying flat on the felt before the shoe's front, which the drawn card slides out over
  const piece = solid([...setup.clearPiece.corners, ...setup.clearPiece.corners.map(p => at(p, [up, 0.003]))]);
  // The discard box: open at the top, its foot from three measured corners, turned as they lie; the used cards lying flat in it,
  // back up, their long side along its depth.
  const box = liveBox(setup.box), turn = box.turn, across: Vec3 = [Math.cos(turn), 0, -Math.sin(turn)], depth: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
  const corner = at(box.centre, [across, -setup.box.width / 2], [depth, -setup.box.depth / 2]);
  const boxFoot = [corner, at(corner, [across, setup.box.width]), at(corner, [across, setup.box.width], [depth, setup.box.depth]), at(corner, [depth, setup.box.depth])];
  const discard = solid([...boxFoot, ...boxFoot.map(p => at(p, [up, setup.box.height]))], true);
  const lying = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => at(box.centre, [across, a * CARD.width / 2], [depth, d * CARD.height / 2]));
  const used = pile([...lying, ...lying.map(p => at(p, [up, setup.box.pile]))], 5);
  group.add(deck, used, ...bedPlate, ...shoe, ...piece, ...discard); group.position.set(0, 0, -setup.edge[2]);
  return {group, acrylics: [glass]};
}
