// The studio server's addresses and the files behind them. The server stands in the repo root, and an address is the
// file's path in the repo (/scenen/bord.js is scenen/bord.ts, /domen/prov/<namn>/<fil> is that file), as in the doll's
// editor. Beside the server's files in the root lie the keys, the ledger of paid calls and the mandate file, so nothing
// is handed out for lying in a folder: every address is named here, one by one or by a shape anchored at both ends. The
// 3D page, its modules, the standard's three measure files under /standarden/, three.js under /vendor/, the scene's
// media, the proofs' files and the cut-out clips the scene plays; and how a module is made ready for the browser.
// studion/server/server.ts serves these.
// Test: studion/tester/scenens-adresser.test.ts (every import of a module is handed out, and what must be refused is).
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {KLIPP_NAMN} from '../../scenen/spellista.ts';

/** The server's port: 4319, or the one after --port (a trial server in a worktree, while his own runs). */
export const PORT = 4319;
export function portOf(args: readonly string[]): number {
  const at = args.indexOf('--port');
  if (at < 0) return PORT;
  const port = Number(args[at + 1]);
  if (!/^\d{4,5}$/.test(args[at + 1] ?? '') || port < 1024 || port > 65535) throw new Error('Ange porten efter --port, ett tal mellan 1024 och 65535, till exempel --port 4331.');
  return port;
}

/**
 * The studio is the lab (Jakob 2026-11-13: "vi har ju bytt skalet till det mer moderna"): "/" and /lab.html, the address
 * of the first lab page, lead to the studio view that does what the tab asked for did, with what was chosen carried over,
 * so that old links and bookmarks still work (also /lab.html?gamla=1). Returns the address to send the browser to, or null
 * when the address is not one of these two.
 */
export function studioAddress(pathname: string, params: URLSearchParams): string | null {
  if (pathname !== '/' && pathname !== '/lab.html') return null;
  const out = new URLSearchParams(), tab = params.get('tab');
  let view = '';
  if (tab === 'prov') { view = 'granska/'; const proof = params.get('proof'), file = params.get('file'); if (proof) out.set('prov', proof); if (proof && file) out.set('fil', file); }
  else if (tab === 'granska') view = 'granska/';
  const query = out.toString();
  return `/studio/${view}${query ? `?${query}` : ''}`;
}

// The 3D page: its folder's address, so that every relative reference inside it (src="sida.js", fetch('rum.json'),
// 'media/rooms/x.jpg') resolves to the file's own path under scenen/.
export const SCENE_PAGE = '/scenen/';
export const PAGES: Record<string, string> = {[SCENE_PAGE]: 'scenen/index.html'};
/** The 3D page's address until 2026-11-29 and its folder without the closing slash lead to it (302, the query kept). */
export const movedAddress = (pathname: string): string | null => pathname === '/scene3d.html' || pathname === '/scenen' ? SCENE_PAGE : null;

// The page's own modules, one line each: the tabs' module and the 3D scene's fourteen (nycklar.ts is the register of the
// scene's keys, which the panel asks whether a control does anything right now; kontrollplatta.ts the panel's control pad,
// which the page imports by itself). Nothing else of scenen/ or studion/server/ is a module of the page (not the store, not
// the server).
export const SCRIPTS: Record<string, string> = {
  '/studion/server/flik-sidan.js': 'studion/server/flik-sidan.ts',
  '/scenen/sida.js': 'scenen/sida.ts',
  '/scenen/scen.js': 'scenen/scen.ts',
  '/scenen/bord.js': 'scenen/bord.ts',
  '/scenen/mugghallare.js': 'scenen/mugghallare.ts',
  '/scenen/sko-och-lada.js': 'scenen/sko-och-lada.ts',
  '/scenen/rum.js': 'scenen/rum.ts',
  '/scenen/spelhall.js': 'scenen/spelhall.ts',
  '/scenen/rumsbyte.js': 'scenen/rumsbyte.ts',
  '/scenen/rok.js': 'scenen/rok.ts',
  '/scenen/ljus.js': 'scenen/ljus.ts',
  '/scenen/film.js': 'scenen/film.ts',
  '/scenen/geometri.js': 'scenen/geometri.ts',
  '/scenen/nycklar.js': 'scenen/nycklar.ts',
  '/scenen/kontrollplatta.js': 'scenen/kontrollplatta.ts',
};

// The standard's measures (standarden/): the three pure files the scene's modules import, at the address the browser
// resolves '../standarden/<name>.ts' to from a module under /scenen/. Named one by one, as file names in
// STANDARD_ROOT: nothing else of that folder is handed out (not matt.ts, not a test).
export const STANDARD_ROOT = 'standarden';
export const STANDARD_FILES: Record<string, string> = {'/standarden/space.js': 'space.ts', '/standarden/table-live.js': 'table-live.ts', '/standarden/standard.js': 'standard.ts'};

// three.js for the 3D scene, as paths inside the package: the module build's two files, the GLB reader with its one helper,
// and the model lab's controls. The package lies where Node finds it from here (threeFolder: the repo root's node_modules).
export const VENDOR: Record<string, string> = {'/vendor/three.module.js': 'build/three.module.js', '/vendor/three.core.js': 'build/three.core.js',
  '/vendor/loaders/GLTFLoader.js': 'examples/jsm/loaders/GLTFLoader.js', '/vendor/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js',
  '/vendor/controls/OrbitControls.js': 'examples/jsm/controls/OrbitControls.js', '/vendor/environments/RoomEnvironment.js': 'examples/jsm/environments/RoomEnvironment.js'};
/** The folder of the package three, as Node resolves it from this file, or null where the packages are not installed (npm ci in the repo's root). */
export const threeFolder = (): string | null => { try { return path.join(path.dirname(fileURLToPath(import.meta.resolve('three'))), '..'); } catch { return null; } };
/** The file behind a module address (from the repo root, or absolute), or null: a module of the page, one of the standard's, or a three.js file. */
export function moduleFile(address: string): string | null {
  if (Object.hasOwn(SCRIPTS, address)) return SCRIPTS[address];
  if (Object.hasOwn(STANDARD_FILES, address)) return path.join(STANDARD_ROOT, STANDARD_FILES[address]);
  const three = Object.hasOwn(VENDOR, address) ? threeFolder() : null;
  return three ? path.join(three, VENDOR[address]) : null;
}

/** Modules that are also run by Node name their neighbours with .ts; the browser asks for the same file as .js. */
export const forBrowser = (source: string) => stripTypeScriptTypes(source).replace(/((?:from|import)\s*\(?\s*)(['"])([^'"\n]+)\.ts\2/g, '$1$2$3.js$2');

/**
 * The 3D scene's own files that are handed out by name: the room register, the measured light on each dealer
 * (scenen/dealerns-ljus.json, written by scenen/dealerns-ljus.ts, read by the page for the key roomFromDealer), the three built-in panoramas, the room
 * menu's pictures and the table's material maps (scenen/material.json: the wood of the base, the Runway felts and
 * leathers, the denim whose relief is the felt's weave, and the scanned maps stored as WebP: the felt, the leather and the
 * wood of the surfaces "skannat" and "skannat-2"), and Docka's model of the live table (TABLE_MODEL_FILE). Rooms of the
 * register (scenen/media/rooms/*.jpg) are named by the register, not here, and the scanned maps stored as they were
 * downloaded (scenen/media/materials/*.jpg, material.json "scanned") by their ending: both go by the shape SCENE_MEDIA.
 */
/**
 * Docka's model of the live table, built in Blender from the measures (dockan/bygge/bygg_bord.py), whose shoe and box with
 * their cards the scene lays on its table where Docka has them (scenen/sko-och-lada.ts TABLE_MODEL): this one file, nothing
 * else of the doll's build (not its .blend, its textures or the doll).
 */
export const TABLE_MODEL_FILE = 'dockan/bygge/modeller/bord/standardbord_live.glb';
export const SCENE_FILES: readonly string[] = ['scenen/rum.json', 'scenen/dealerns-ljus.json', 'scenen/media/panorama-vegas.jpg', 'scenen/media/panorama-la.jpg', 'scenen/media/panorama-skog.jpg',
  ...['room-panorama', 'room-la', 'room-skog', 'room-hall', 'room-salong'].map(name => `scenen/media/thumbs/${name}.jpg`),
  ...['wood_table-diffuse', 'wood_table-nor_gl', 'wood_table-rough', 'runway_felt-diffuse', 'runway_leather-diffuse', 'runway_felt_2-diffuse', 'runway_felt_3-diffuse', 'runway_leather_2-diffuse', 'denim_fabric-nor_gl', 'denim_fabric-rough'].map(name => `scenen/media/materials/${name}.webp`),
  ...['caban', 'leather_red_02', 'dark_wood'].flatMap(id => ['diffuse', 'nor_gl', 'rough'].map(map => `scenen/media/materials/${id}-${map}.webp`)),
  TABLE_MODEL_FILE];

// The three shapes, each anchored at both ends. The scene's media: rooms and thumbs by name (jpg, and a room's life film),
// and the table's generated material maps (one per version, made by a tool that is gone). The proofs: finished films,
// pictures and descriptions under domen/prov/<namn>/, read-only, and only mp4, png, jpg and json. No part of a name
// begins with a dot, so neither shape reaches a folder above or a hidden file. The ending is read in any case, and
// .jpeg is .jpg (until 2026-11-30 bild.JPG, bild.jpeg and film.MP4 were neither listed in Granska nor handed out).
// The cut-out clips the 3D scene plays (outside Git): filmen/klipp/<vem>/<kamera>/<fil>, exactly two folders deep, and
// only a playlist (.spellista.json) and its films (.webm, .mp4), in small letters (scenen/spellista.ts KLIPP_NAMN, the same
// rule the playlist's own file names are read by). The list of them is GET /api/klipp (klipp-routes.ts).
export const SCENE_MEDIA_ROOT = 'scenen/media', PROOF_ROOT = 'domen/prov', KLIPP_ROOT = 'filmen/klipp';
const SCENE_MEDIA = /^scenen\/media\/(rooms|thumbs|materials)\/(([a-z0-9][a-z0-9_-]*)\.([A-Za-z0-9]+))$/;
const PROOF_FILE = /^domen\/prov\/((?:[a-z0-9][a-z0-9._-]*\/)+[a-z0-9][a-z0-9._-]*\.([A-Za-z0-9]+))$/;
/** A folder under filmen/klipp/: a person (viktor-berg) or a doll (grund), and a camera (plats4); small letters and digits with single hyphens. */
export const KLIPP_MAPP = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const inner = (shape: RegExp) => shape.source.replace(/^\^|\$$/g, '');
const KLIPP_FILE = new RegExp(`^filmen/klipp/(${inner(KLIPP_MAPP)})/(${inner(KLIPP_MAPP)})/(${inner(KLIPP_NAMN)})$`);
/** The endings of each shape (a generated material map is runway_<name>-diffuse.webp), read in small letters. */
const sceneEnding = (name: string, ending: string) => ['jpg', 'jpeg', 'mp4'].includes(ending) || (ending === 'webp' && /^runway_[a-z0-9_-]+-diffuse$/.test(name));
const PROOF_ENDINGS = new Set(['mp4', 'png', 'jpg', 'jpeg', 'json']);
/** What a film or picture of a proof is by its ending, in any case: .mp4 a film; .png, .jpg and .jpeg a picture; null for anything else (Granska shows only these, and Spegla only the films). */
export const mediaKind = (name: string): 'video' | 'image' | null => /\.mp4$/i.test(name) ? 'video' : /\.(?:png|jpe?g)$/i.test(name) ? 'image' : null;

/**
 * A file handed out as it lies. root and parts: for a file found by its shape, the folder it must really lie in and its
 * path there, which the server holds against the disk before it sends anything (a link never leads out of the folder).
 */
export type StaticFile = {file: string; root: string | null; parts: string[]};
/**
 * The file behind a plain address, from the repo root, or null: a page, one of the scene's named files, or a file of
 * one of the three shapes. Pure: it reads no disk. Everything else in the repo answers 404: the keys (.env.local), the
 * ledger (.runtime/), the mandate file, his notes and Beslut, the registers that are not the page's, every other module.
 */
export function staticFile(pathname: string): StaticFile | null {
  let name: string;
  try { name = decodeURIComponent(pathname.slice(1)); } catch { return null; }
  if (!pathname.startsWith('/') || name.includes('\\') || name.includes('\0')) return null;
  if (Object.hasOwn(PAGES, `/${name}`)) return {file: PAGES[`/${name}`], root: null, parts: []};
  if (SCENE_FILES.includes(name)) return {file: name, root: null, parts: []};
  const media = SCENE_MEDIA.exec(name);
  if (media && sceneEnding(media[3], media[4].toLowerCase())) return {file: name, root: SCENE_MEDIA_ROOT, parts: [media[1], media[2]]};
  const proof = PROOF_FILE.exec(name);
  if (proof && PROOF_ENDINGS.has(proof[2].toLowerCase())) return {file: name, root: PROOF_ROOT, parts: proof[1].split('/')};
  const clip = KLIPP_FILE.exec(name);
  if (clip) return {file: name, root: KLIPP_ROOT, parts: [clip[1], clip[2], clip[3]]};
  return null;
}
/**
 * What a GET of a plain address is answered from (a module, a three.js file or a file as it lies), or null: refused.
 * The studio's built pages (/studio/…, studion/server/studio-files.ts) and the routes (/api/…) are answered elsewhere.
 */
export const handedOut = (pathname: string): string | null => moduleFile(pathname) ?? staticFile(pathname)?.file ?? null;

/** The headers of a request that say where it comes from (Node's names: small letters). */
export type AskedFrom = {host?: string; origin?: string; 'sec-fetch-site'?: string | string[]; 'sec-fetch-mode'?: string | string[]; 'sec-fetch-dest'?: string | string[]};
/**
 * Why a request is not answered at all (403), or null. The server answers the studio's own pages, the address bar and
 * the tools of this computer; a page of another website open in his browser gets nothing: no proof's film or picture,
 * no person's picture, no file of the library, no route. Such a page could never read an answer (no answer carries a
 * header that lets another site read it), but until 2026-11-30 it could draw the pictures and films in itself with an
 * <img> or <video>, learn that they exist and how large they are, and set off the routes that start work.
 *   - The Host must be this server's own name: a website that points its own name at 127.0.0.1 is refused.
 *   - A browser says where a request comes from (Sec-Fetch-Site). From this server's own pages (same-origin) and from
 *     the address bar, a bookmark or another program (none): answered. From anything else (another website, or another
 *     server of this computer such as the doll's editor on 4320): only a link that opens a page or a file in the tab
 *     itself (a navigation to a document, GET), and never a route under /api/: a link to the studio in a chat on the
 *     web still opens.
 *   - A tool on this computer (Node, curl, a test) sends no Sec-Fetch-Site and is answered; one that names another
 *     Origin is refused.
 * Spegla's routes (spegla-routes.ts inteHar) hold the same rule for themselves; the routes that write also ask
 * fromStudio.
 */
export function notAnswered(method: string | undefined, pathname: string, headers: AskedFrom, port: number): string | null {
  const own = `127.0.0.1:${port}`, one = (v: string | string[] | undefined) => Array.isArray(v) ? v[0] : v;
  if (headers.host !== own) return 'Bara på studions server på den här datorn.';
  const site = one(headers['sec-fetch-site']);
  if (site === undefined) return headers.origin !== undefined && headers.origin !== `http://${own}` ? 'Bara från studion på den här datorn.' : null;
  if (site === 'same-origin' || site === 'none') return null;
  const link = (method === 'GET' || method === 'HEAD') && one(headers['sec-fetch-mode']) === 'navigate' && one(headers['sec-fetch-dest']) === 'document';
  return link && !pathname.startsWith('/api/') ? null : 'Bara från studion på den här datorn.';
}

/**
 * The studio's development server (studion/sidor/package.json "dev": next dev on this port). Its pages ask it for
 * everything that is not its own, and it passes those requests on to the studio's server (next.config.ts rewrites):
 * with the Host of this server, but the Origin of its own page.
 */
export const DEV_PORT = 4321;
/**
 * Whether a request that writes (his answer in Beslut, his word on a proof, a saved look, a removal in Biblioteket, a
 * page's sign of life) comes from one of the studio's own pages: its Origin is this server's, or the development
 * server's, whose page asked that server itself (Sec-Fetch-Site same-origin, which no page can set) and was passed on
 * here. A page of another website says cross-site wherever it sends, and a page of another server of this computer (the
 * doll's editor) same-site: neither is let in. Until 2026-11-30 only this server's own Origin was, so every write from
 * the studio run in development was refused (403).
 */
export function fromStudio(headers: AskedFrom, port: number): boolean {
  const site = Array.isArray(headers['sec-fetch-site']) ? headers['sec-fetch-site'][0] : headers['sec-fetch-site'];
  return headers.origin === `http://127.0.0.1:${port}` || (headers.origin === `http://127.0.0.1:${DEV_PORT}` && site === 'same-origin');
}
