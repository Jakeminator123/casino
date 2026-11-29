// The lab server's addresses and the files behind them: which page (pages/: the 3D page) is handed out at which root
// address, which TypeScript file in src/ as which browser module, which of the standard's files (../standarden/) under
// /standarden/, which three.js files under /vendor/, and how a module is made ready for the browser. tools/preview.ts serves these;
// tools/build-studio-snapshot.ts freezes the same modules for the studio's online copy. The snapshot build checks every
// module it takes against the running server's own answer byte for byte.
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

/**
 * The studio is the lab (Jakob 2026-11-13: "vi har ju bytt skalet till det mer moderna"): "/" and /lab.html, the address
 * of the first lab page, lead to the studio view that does what the tab asked for did, with what was chosen carried over,
 * so that old links and bookmarks still work (also /lab.html?gamla=1). Returns the address to send the browser to, or null
 * when the address is not one of these two.
 */
export function studioAddress(pathname: string, params: URLSearchParams): string | null {
  if (pathname !== '/' && pathname !== '/lab.html') return null;
  const out = new URLSearchParams(), dealer = params.get('dealer');
  if (dealer && /^[a-z0-9]+$/.test(dealer)) out.set('dealer', dealer);
  const tab = params.get('tab');
  let view = '';
  if (tab === 'prov') { view = 'granska/'; const proof = params.get('proof'), file = params.get('file'); if (proof) out.set('prov', proof); if (proof && file) out.set('fil', file); }
  else if (tab === 'granska') { view = 'granska/'; const take = params.get('take'); if (take) out.set('tagning', take); }
  else if (tab === 'klippbank') view = 'karta/';
  const query = out.toString();
  return `/studio/${view}${query ? `?${query}` : ''}`;
}

// The page keeps its root address although its file lies in a folder, so that every relative reference inside it
// (src="preview-ui.js", fetch('data/…')) resolves as before.
export const PAGES: Record<string, string> = {'/scene3d.html': 'pages/scene3d.html'};

export const SCRIPTS: Record<string, string> = {'/preview-ui.js': 'src/preview-ui.ts', '/placement-model.js': 'src/placement-model.ts', '/plan-lens.js': 'src/plan-lens.ts', '/card-plan.js': 'src/card-plan.ts', '/clip-graph.js': 'src/clip-graph.ts', '/dealer-trees.js': 'src/dealer-trees.ts', '/card-track.js': 'src/card-track.ts', '/card-overlay.js': 'src/card-overlay.ts', '/card-overlay-view.js': 'src/card-overlay-view.ts', '/scene-geometry.js': 'src/scene-geometry.ts', ...Object.fromEntries(['geometry', 'film', 'light', 'table', 'rail', 'cards', 'deal', 'matte', 'room', 'hall', 'shift', 'smoke', 'props', 'view', 'ui'].map(name => [`/scene3d-${name}.js`, `src/scene3d-${name}.ts`])), ...Object.fromEntries(['director', 'table'].map(name => [`/game-${name}.js`, `src/game-${name}.ts`])), '/card-material.js': 'src/card-material.ts'};

// The standard's measures, which lie outside this folder (../standarden/): the three pure files the scene's modules import,
// at the address the browser resolves '../../standarden/<name>.ts' to from a module at the root. Named one by one, as
// file names in STANDARD_ROOT: nothing else of that folder is handed out (not matt.ts, not a test).
export const STANDARD_ROOT = '../standarden';
export const STANDARD_FILES: Record<string, string> = {'/standarden/space.js': 'space.ts', '/standarden/table-live.js': 'table-live.ts', '/standarden/standard.js': 'standard.ts'};

// three.js for the 3D scene, as paths inside the package: the module build's two files, the GLB reader with its one helper,
// and the model lab's controls. The package lies where Node finds it from here (threeFolder: the repo root's node_modules).
export const VENDOR: Record<string, string> = {'/vendor/three.module.js': 'build/three.module.js', '/vendor/three.core.js': 'build/three.core.js',
  '/vendor/loaders/GLTFLoader.js': 'examples/jsm/loaders/GLTFLoader.js', '/vendor/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js',
  '/vendor/controls/OrbitControls.js': 'examples/jsm/controls/OrbitControls.js', '/vendor/environments/RoomEnvironment.js': 'examples/jsm/environments/RoomEnvironment.js'};
/** The folder of the package three, as Node resolves it from this file, or null where the packages are not installed (npm ci in the repo's root). */
export const threeFolder = (): string | null => { try { return path.join(path.dirname(fileURLToPath(import.meta.resolve('three'))), '..'); } catch { return null; } };
/** The file behind a module address of the lab (from the server's folder, blackjack-dealer/, or absolute), or null: a module of src/, one of the standard's, or a three.js file. */
export function moduleFile(address: string): string | null {
  if (SCRIPTS[address]) return SCRIPTS[address];
  if (STANDARD_FILES[address]) return path.join(STANDARD_ROOT, STANDARD_FILES[address]);
  const three = VENDOR[address] ? threeFolder() : null;
  return three ? path.join(three, VENDOR[address]) : null;
}

/** Modules that are also run by Node name their neighbours with .ts; the browser asks for the same file as .js. */
export const forBrowser = (source: string) => stripTypeScriptTypes(source).replace(/((?:from|import)\s*\(?\s*)(['"])([^'"\n]+)\.ts\2/g, '$1$2$3.js$2');

/**
 * The 3D scene's own files, as the lab server allows them by name (tools/preview.ts `allowed`): the scene contract and
 * room register, the room plate and the three built-in panoramas, the table's material maps and the room menu's pictures.
 * Rooms of the register (assets/scene/rooms/*.jpg) and table props (assets/props/*.glb) are named by the register and the
 * modules and are added by the snapshot build from them.
 */
export const SCENE_FILES: readonly string[] = ['data/scene-contract.json', 'data/scene-rooms.json', 'assets/scene/room.png', 'assets/scene/panorama-vegas.jpg', 'assets/scene/panorama-la.jpg', 'assets/scene/panorama-skog.jpg',
  ...['room-panorama', 'room-la', 'room-skog', 'room-hall', 'room-salong'].map(name => `assets/scene/thumbs/${name}.jpg`),
  ...['wood_table-diffuse', 'wood_table-nor_gl', 'wood_table-rough', 'runway_felt-diffuse', 'runway_leather-diffuse', 'runway_felt_2-diffuse', 'runway_felt_3-diffuse', 'runway_leather_2-diffuse'].map(name => `assets/scene/materials/${name}.webp`),
  // the seven scanned materials of data/scene-materials.json, three maps each; the table reads the denim's relief from them
  ...['scuba_suede', 'brown_leather', 'walnut_veneer', 'grass_ground', 'coated_pine', 'leather_red_02', 'denim_fabric'].flatMap(scan => ['diffuse', 'nor_gl', 'rough'].map(kind => `assets/scene/materials/${scan}-${kind}.webp`))];
