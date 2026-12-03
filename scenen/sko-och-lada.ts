// The live table's own props in the 3D scene: its shoe, its discard box and the cards in them, laid on the table as a prop of the
// scene ({group, build(edgeZ)}, metres). They are Docka's: the shoe and the box of the Blender build of the live table
// (dockan/bygge/modeller/bord/standardbord_live.glb, built by dockan/bygge/bygg_bord.py from the same measures in
// standarden/table-live.ts), read from that model and laid where Docka lays them (dockan/editor/rum.ts loadTable). Where the model
// cannot be read, the same props are drawn from the measures (drawnProps). Their plastic is clear acrylic (clearAcrylic).
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CARD, type Vec3} from '../standarden/space.ts';
import {LIVE, liveBox, liveShoeCard, liveShoePose, type LiveSetup} from '../standarden/table-live.ts';
import type {RailLink} from './bord.ts';

type Scene = {lit<M extends T.Material>(material: M): M};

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

/**
 * The live table's shoe and discard box with their cards, as a prop of the scene: Docka's, read from its model (TABLE_MODEL), with
 * clear acrylic for their plastic and the model's own cards; where the model cannot be read (`model` null, or it fails), the same
 * props drawn from the measures (drawnProps). The model's frame lies with its origin under the dealer's edge, as Docka lays it;
 * the measures are the live table's lens world, laid from its dealer edge, which the scene's edge under its camera is.
 */
export function liveProps(scene: Scene, setup: LiveSetup = LIVE, model: string | null = TABLE_MODEL) {
  const group = new T.Group(), acrylics: T.MeshPhysicalMaterial[] = [];
  // the acrylic reflects the room the table reflects (the table's userData.rail, as the cup holders find it)
  const follow = () => { const table = group.parent?.children.find(o => o !== group && o.userData.rail)?.userData.rail as RailLink | undefined; if (table) for (const m of acrylics) table.follow(m, 1); };
  const show = (props: T.Object3D) => { group.add(props); follow(); };
  const drawn = () => { const d = drawnProps(scene, setup); acrylics.push(...d.acrylics); show(d.group); };
  if (!model) drawn();
  else shoeAndBox(model).then(({objects, feltY}) => {
    const made = new Map<T.Material, T.Material>(), clear = {wall: clearAcrylic(scene.lit), edge: clearAcrylic(scene.lit, EDGES.edge), faint: clearAcrylic(scene.lit, EDGES.faint)};
    acrylics.push(...Object.values(clear));
    const inner = new T.Group(); inner.position.set(setup.edge[0], -feltY, 0);
    for (const o of objects) { inner.add(o); o.traverse(m => { const mesh = m as T.Mesh; if (!mesh.isMesh) return;
      const swap = (material: T.Material) => { const plastic = PLASTIC[material.name]; if (plastic) { mesh.renderOrder = 4; return clear[plastic]; }
        let own = made.get(material); if (!own) { own = scene.lit(material); made.set(material, own); } return own; };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material); }); }
    show(inner);
  }, (error: unknown) => { console.warn(`Skon och lådan ritas ur måtten: Dockans bordsmodell gick inte att läsa (${(error as Error)?.message ?? error}).`); drawn(); });
  return {group, build(edgeZ: number) { group.position.set(0, 0, edgeZ); follow(); }};
}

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
