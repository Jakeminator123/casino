// Rummet runt dockan vid livebordet: Blenders livebord med sko och kasseringslåda (dockan/bygge/modeller/bord/
// standardbord_live.glb), dealerns stol som rekvisita bakom honom, golvet och ljuset. Modellerna är byggets
// lokala media (dockan/bygge/modeller/): editorns server lämnar ut dem, och en dator där de inte är byggda har inget rum.
import * as T from 'three';
import {doltSkokort} from './kort-ytor.ts';
import {GLTFLoader, type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {LIVE} from '../../standarden/table-live.ts';
import {GRUNDLJUS, type Grundljus} from '../../standarden/standard.ts';

type V3 = [number, number, number];
/** Golvet under filten (livebordets, LIVE.floor.feltOverFloor). */
export const GOLV = -LIVE.floor.feltOverFloor;
/**
 * Där rummets ljus och kamerorna från sidan och uppifrån räknas från (z, meter): 0,38 m framför dealerns axlar, grundljusets
 * mitt (standarden/standard.ts GRUNDLJUS.mittZ, som varje rums grundljus delar): så står de till dealern som Blenders ljus står
 * till en dealer som står 0,38 m bakom bordets kant.
 */
export const RUMMETS_Z = GRUNDLJUS.mittZ;
/** Stolen ställs bakom dealerns högra sida; sitsens mitt anges i stolens lokala koordinater. */
const STOOL = {side: 0.60, behind: 0.35, seatMid: [-0.0152, -0.46]};

const v = (p: number[]) => new T.Vector3(p[0], p[1], p[2]);
const shadows = (o: T.Object3D) => o.traverse(m => { if ((m as T.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
/** En modell läses en gång per adress och sidans liv ut; varje scen får en egen kopia. En läsning som föll glöms, så den prövas igen. */
const read = new Map<string, Promise<GLTF>>();
async function load(url: string, progress?: (share: number) => void): Promise<T.Object3D> {
  let p = read.get(url);
  if (!p) { p = new GLTFLoader().loadAsync(url, e => { if (progress && e.total) progress(e.loaded / e.total); }); read.set(url, p); p.catch(() => read.delete(url)); }
  return (await p).scene.clone(true);
}

/**
 * Golvet går ut i rummets mörker: helt fram till `inne` meter från rummets mitt (RUMMETS_Z) och sedan allt mer
 * genomskinligt, borta vid `ute` meter. Så syns ingen golvkant genom någon kamera (livebordets kamera ser 18 grader ned, och
 * kanten på ett golv som tar slut hamnar mitt i bilden som en linje bakom dealern), bara golv som tonar bort i den mörka
 * bakgrunden. Vårt utseende, inget mått; Blenders bilder (dockan/bygge/qc_render.py) har samma golv.
 */
export const GOLVET = {inne: 2.5, ute: 10};
/** Golvets genomskinlighet som en bild (alphaMap läser den gröna kanalen): 1 inne, 0 ute, mjukt däremellan. */
function golvetsTon(n = 256): T.DataTexture {
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2 * GOLVET.ute, s = Math.min(1, Math.max(0, (r - GOLVET.inne) / (GOLVET.ute - GOLVET.inne)));
    data.fill(Math.round(255 * (1 - s * s * (3 - 2 * s))), (j * n + i) * 4, (j * n + i) * 4 + 4);
  }
  const t = new T.DataTexture(data, n, n, T.RGBAFormat); t.needsUpdate = true; return t;
}

/**
 * Grundljusets lampor (standarden/standard.ts GRUNDLJUS, eller ett rums grundljus i samma form): himlen, taklampan som kastar
 * skuggorna och de riktade ljusen, i sina färger (vita där ljuset inte säger någon), var och en gånger `styrka`. Lamporna och
 * deras mål läggs i den ordningen; omgivningen och exponeringen är renderarens.
 */
export function grundljusetsLampor(ljus: Grundljus = GRUNDLJUS, styrka = 1): {lampor: T.Object3D[]; tak: T.SpotLight} {
  const t = ljus.tak, tak = new T.SpotLight(t.farg ?? 0xffffff, t.styrka * styrka, 0, t.vinkel, t.mjukhet, t.avtagande); tak.position.set(...t.fran); tak.target.position.set(...t.mot);
  const lampor: T.Object3D[] = [new T.HemisphereLight(ljus.himmel.himmel, ljus.himmel.mark, ljus.himmel.styrka * styrka), tak, tak.target];
  for (const r of ljus.riktade) { const l = new T.DirectionalLight(r.farg ?? 0xffffff, r.styrka * styrka); l.position.set(...r.fran); l.target.position.set(...r.mot); lampor.push(l, l.target); }
  return {lampor, tak};
}

/**
 * Rummets ljus, bakgrund och golv, som i Blenders bilder: en mörk värld, golvet som tonar bort i den (GOLVET) och grundljuset
 * (standarden/standard.ts GRUNDLJUS): taklampan över bordet (det som kastar skuggorna), ett mot ansiktet framifrån från
 * bildens höger (dealerns vänster), ett fyllnadsljus från bildens vänster och ett bakifrån. Bilden har en mjuk tonkurva som
 * Blenders. `key`: rena färger för en film där dealern ska skäras ut (en bakgrund i en färg och inget golv), som den kurvan
 * skulle bleka, så där är den linjär, med ljusets exponering. `ljus`: ett annat grundljus i samma form, ett rums (scenen/rum.json
 * grundljus, editorns ?ljus=<rum>); standardens är förvalet.
 */
export function roomLight(scene: T.Scene, renderer: T.WebGLRenderer, key?: {background: number}, ljus: Grundljus = GRUNDLJUS): {floor: T.Mesh} {
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = key ? T.LinearToneMapping : T.AgXToneMapping; renderer.toneMappingExposure = key ? ljus.exponering : 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const lin = (r: number, g: number, b: number) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace), z = RUMMETS_Z;
  scene.background = key ? new T.Color(key.background) : lin(0.05, 0.05, 0.055);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = ljus.omgivning;
  const {lampor, tak: ceiling} = grundljusetsLampor(ljus); scene.add(...lampor); ceiling.castShadow = true;
  ceiling.shadow.mapSize.set(4096, 4096); ceiling.shadow.bias = -0.00015; ceiling.shadow.normalBias = 0.01; ceiling.shadow.radius = 5; ceiling.shadow.camera.near = 0.3; ceiling.shadow.camera.far = 6;
  const floor = new T.Mesh(new T.PlaneGeometry(2 * GOLVET.ute, 2 * GOLVET.ute).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: lin(0.18, 0.17, 0.16), roughness: 0.8, alphaMap: golvetsTon(), transparent: true}));
  floor.position.set(0, GOLV, z); floor.receiveShadow = true; floor.visible = !key; scene.add(floor);
  return {floor};
}

/**
 * Bordet som det ligger i rummet. `marks`: kortplatserna tryckta på filten; `places`, `maxMm` och `cardP4Mm`: hur långt livebordets
 * kortplatser (LIVE.cards) ligger från bordets tryckta (deras mitt på filten, millimeter); `edgeZ` och `topY`: bordets kant
 * mot dealern och skivans överkant (filtens närmaste kant och dess höjd).
 */
export type RoomTable = {root: T.Object3D; marks: T.Object3D[]; places: {id: string; mm: number}[]; maxMm: number; cardP4Mm: number; edgeZ: number; topY: number};
/** Filten är bordets fasta höjd. I ett äldre bygge förlängs bara de två benen nedåt och deras fotplattor läggs på golvet. */
export function stallBordet(root: T.Object3D): void {
  root.updateMatrixWorld(true);
  const felt = root.getObjectByName('bord_filt');
  if (!felt) throw Error('Bordets filt saknas.');
  const feltY = new T.Box3().setFromObject(felt).max.y, extra = LIVE.floor.feltOverFloor - feltY;
  if (Math.abs(extra) > 0.0001) {
    for (const side of ['h', 'v']) {
      const leg = root.getObjectByName('bord_ben_' + side), foot = root.getObjectByName('bord_benplatta_' + side);
      if (!leg || !foot) throw Error('Bordets underrede saknas.');
      const bounds = new T.Box3().setFromObject(leg), height = bounds.max.y - bounds.min.y;
      leg.scale.y *= (height + extra) / height;
      leg.position.y -= extra * (bounds.max.y - leg.position.y) / height;
      foot.position.y -= extra;
    }
  }
  root.position.set(LIVE.edge[0], -feltY, LIVE.edge[2]); root.updateMatrixWorld(true);
}

/**
 * Läser Blenders livebord och lägger det i scenen. Dess exempelkort (en giv på platserna och en kortlek bredvid) döljs: bara
 * rörelsens kort ska synas; skon och dess kort står kvar. `key`: bordet i en färg och utan tryck, kasseringslådan valbar,
 * skons kort med spårkortets rygg.
 */
export async function loadTable(url: string, scene: T.Scene, options: {utanSkokort?: boolean; key?: {table: number; cardBack: number; slask?: boolean}; progress?: (share: number) => void} = {}): Promise<RoomTable> {
  const root = await load(url, options.progress), key = options.key; root.updateMatrixWorld(true);
  // (three.js tar bort punkten i nodernas namn: giv_P4.C1 och markering_P4.C1 i Blender är giv_P4C1 och markering_P4C1 här.)
  const example = root.getObjectByName('giv_P4C1');
  // Editorn ritar frontkortet själv, även när dess aktiva kort redan ligger
  // på filten. Det fasta förstabladet på samma djup skulle ge två tryck.
  root.traverse(o => { if (/^(giv_|kort_)/.test(o.name) || doltSkokort(o.name,options.utanSkokort)) o.visible = false; });
  if (key) { const green = new T.MeshStandardMaterial({color: key.table, roughness: 1, metalness: 0}), yellow = new T.MeshStandardMaterial({color: key.cardBack, roughness: 0.9});
    const of = (o: T.Object3D, name: RegExp) => name.test(o.name) || name.test(o.parent?.name ?? '');
    root.traverse(o => { if (o.name.startsWith('markering_') || !key.slask && o.name.startsWith('kassering_')) o.visible = false; const m = o as T.Mesh; if (!m.isMesh) return;
      if (of(o, /^(bord_|bricka_)/)) m.material = green; else if (of(o, /^sko_kort/)) m.material = yellow; }); }
  stallBordet(root); shadows(root); scene.add(root); root.updateMatrixWorld(true);
  const mitt = (o: T.Object3D) => new T.Box3().setFromObject(o).getCenter(new T.Vector3()), mm = (p: T.Vector3, at: readonly number[]) => Math.round(Math.hypot(p.x - at[0], p.z - at[2]) * 10000) / 10;
  const places = Object.entries(LIVE.cards).flatMap(([id, c]) => { const o = root.getObjectByName(`markering_${id.replace('.', '')}`); return o ? [{id, mm: mm(mitt(o), c.at)}] : []; });
  const felt = root.getObjectByName('bord_filt'), fb = felt ? new T.Box3().setFromObject(felt) : null, marks: T.Object3D[] = [];
  if (!key) root.traverse(o => { if (o.name.startsWith('markering_')) marks.push(o); });
  return {root, marks, places, maxMm: places.length ? Math.max(...places.map(p => p.mm)) : NaN, cardP4Mm: example ? mm(mitt(example), LIVE.cards['P4.C1'].at) : NaN,
    edgeZ: fb ? fb.min.z : LIVE.edge[2], topY: fb ? fb.max.y : 0};
}

/** Stolen har sin ursprungliga höjd och golvet bär dess fötter, också när en sparad tagning visar den. */
export type StoolSet = {lowered: number; moved: V3; seatModel: number; seatNow: number; backrest: number; knee: number; hip: V3};
export async function parkStool(url: string, scene: T.Scene, figure: T.Object3D): Promise<{stool: T.Object3D; set: StoolSet}> {
  const bone = (name: string) => {
    const b = figure.getObjectByName(name);
    if (!b) throw Error(`Modellen saknar benet ${name}.`);
    return b.getWorldPosition(new T.Vector3());
  };
  const stool = await load(url), hip = bone('Hips'); stool.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(stool), [sx, sz] = STOOL.seatMid;
  const hit = (from: V3, dir: V3, what: string) => {
    const t = new T.Raycaster(v(from), v(dir)).intersectObject(stool, true)[0];
    if (!t) throw Error(`Stolens ${what} hittades inte.`);
    return t.point;
  };
  const seat = hit([sx, 3, sz], [0, -1, 0], 'sits').y;
  const back = hit([sx, seat + 0.2, 1], [0, 0, -1], 'ryggstöd').z, front = hit([sx, seat - 0.03, 1], [0, 0, -1], 'framkant').z;
  const moved: V3 = [hip.x - sx - STOOL.side, GOLV - bounds.min.y, hip.z - STOOL.behind - bounds.max.z];
  stool.position.set(...moved); shadows(stool); scene.add(stool);
  const knees = Math.min(bone('RightLeg').z, bone('LeftLeg').z);
  return {stool, set: {lowered: 0, moved, seatModel: seat, seatNow: seat - bounds.min.y,
    backrest: hip.z - back - moved[2], knee: knees - front - moved[2], hip: [hip.x, hip.y, hip.z]}};
}
