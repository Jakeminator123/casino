// Editorns egen lilla server: lämnar ut sidan, dess moduler och det den visar, bara till den här datorn (127.0.0.1).
//   node dockan/editor/server.ts [--port 4320] [--oppna]
//   --oppna   öppnar sidan i webbläsaren när servern är igång (det STARTA editorn.cmd gör); är en editor redan igång på
//             porten öppnas den i stället.
// Bara GET, utom POST till /inspelning/ (där Spela in skickar sina bilder; FFmpeg gör filmen av dem i dockan/inspelningar/,
// inspelning.ts) och till /tagning/ (där han sparar och tar bort sina tagningar, dockan/tagningar/, tagningar.ts). Rörelserna
// skrivs aldrig härifrån. GET /dockan/rorelser/ är listan över rörelserna som finns ({rorelser: [namn utan .json]}),
// så att sidan vet vad den kan visa utan att pröva sig fram med hämtningar som svarar 404. Det som lämnas ut har sökvägar
// som speglar casino-mappen (så att sidans relativa importer är desamma i webbläsaren och på disken), och varje namn
// kontrolleras mot en lista eller ett mönster: ingen sökväg utifrån kan peka ut ur mapparna. TypeScript lämnas ut med
// typerna strukna, three.js ur paketet där Node hittar det (repots rot: `npm ci` där).
// Testet dockan/tester/editor-adresser.test.ts håller varje adress sidan frågar efter mot fileFor och VENDOR här.
import {createServer, type IncomingMessage, type ServerResponse} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile, readdir, stat} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {inspelningar, type Svar} from './inspelning.ts';
import {tagningar} from './tagningar.ts';

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const PORT = Number(arg('--port') ?? 4320), OPEN = process.argv.includes('--oppna');
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw Error('--port tar ett heltal 1–65535.');
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // casino-mappen, hittad från serverns egen plats
export const HERE = 'dockan/editor/', DATA = 'dockan/rorelser/', KROPP = 'dockan/kropp/', VEM = 'dockans editor';
// Servern startar bara när filen körs själv: ett test läser tabellerna och fileFor utan att något lyssnar.
const startad = !!process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

/** three.js och dess tillägg, som vägar inne i paketet three (sidans importmap pekar på adresserna). */
export const VENDOR: Record<string, string> = {
  '/vendor/three.module.js': 'build/three.module.js',
  '/vendor/three.core.js': 'build/three.core.js',
  '/vendor/addons/loaders/GLTFLoader.js': 'examples/jsm/loaders/GLTFLoader.js',
  '/vendor/addons/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js',
  '/vendor/addons/controls/OrbitControls.js': 'examples/jsm/controls/OrbitControls.js',
  '/vendor/addons/controls/TransformControls.js': 'examples/jsm/controls/TransformControls.js',
  '/vendor/addons/environments/RoomEnvironment.js': 'examples/jsm/environments/RoomEnvironment.js',
};
/** Paketet three där Node hittar det härifrån (repots rot), eller null om paketen inte är installerade. */
export const threeFolder = (): string | null => { try { return path.join(path.dirname(fileURLToPath(import.meta.resolve('three'))), '..'); } catch { return null; } };
const THREE = startad ? threeFolder() : null;
if (startad && !THREE) { console.error('three.js är inte installerat: kör npm ci i repots rot (mappen ovanför dockan/).'); process.exit(1); }

/** Fasta adresser, från casino-mappen: modellerna och standardens mått, en rad per fil (inget annat ur standarden/ lämnas ut). */
export const FIXED: Record<string, string> = {
  '/dockan/bygge/modeller/docka/standarddocka_grund.glb': 'dockan/bygge/modeller/docka/standarddocka_grund.glb',
  '/dockan/bygge/modeller/bord/standardbord_live.glb': 'dockan/bygge/modeller/bord/standardbord_live.glb',
  '/dockan/bygge/modeller/stol/dealerstol.glb': 'dockan/bygge/modeller/stol/dealerstol.glb',
  // Livebordets mått (dockornas mått i dockan/kropp/doll.ts läser dem), standarden som läser dem, rummets vektorer och kamerorna.
  '/standarden/table-live.ts': 'standarden/table-live.ts',
  '/standarden/standard.ts': 'standarden/standard.ts',
  '/standarden/space.ts': 'standarden/space.ts',
  '/standarden/kameror.ts': 'standarden/kameror.ts',
  // Rörelseschemat: sidan visar varje rörelse i det som finns eller saknas för dockan (schemat.ts).
  '/dockan/rorelsekatalog.json': 'dockan/rorelsekatalog.json',
};
const NAME = '[a-z0-9][a-z0-9-]*';
/**
 * Filen bakom en adress, från casino-mappen, eller null om adressen inte lämnas ut. Mönstren: sidans egna filer (inte
 * serverns), dockans moduler (dockan/kropp/) och rörelserna (dockan/rorelser/, bara att läsa). Bara små bokstäver, som
 * filerna heter: Windows läser namnen utan skillnad på stora och små, så ett mönster som tog båda lämnade ut Server.ts
 * och Inspelning.ts förbi undantaget. (three.js står för sig i VENDOR: paketet ligger där Node hittar det.)
 */
export function fileFor(url: string): string | null {
  if (FIXED[url]) return FIXED[url];
  if (url === '/' + HERE || url === `/${HERE}index.html`) return HERE + 'index.html';
  let m = url.match(new RegExp(`^/${HERE}(${NAME})\\.ts$`)); if (m && !['server', 'inspelning', 'tagningar'].includes(m[1])) return `${HERE}${m[1]}.ts`;
  // En bords- eller dockmodell på prov (editorns ?bord=<namn> och ?modell=<namn>): bara de två mapparna, bara de två namnens början.
  m = url.match(/^\/dockan\/bygge\/modeller\/(bord\/standardbord|docka\/standarddocka)_([a-z0-9_]+)\.glb$/); if (m) return `dockan/bygge/modeller/${m[1]}_${m[2]}.glb`;
  m = url.match(new RegExp(`^/${KROPP}(${NAME})\\.ts$`)); if (m) return `${KROPP}${m[1]}.ts`;
  m = url.match(new RegExp(`^/${DATA}(${NAME})\\.json$`)); if (m) return `${DATA}${m[1]}.json`;
  return null;
}
const TYPES: Record<string, string> = {'.html': 'text/html; charset=utf-8', '.ts': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary'};
const MOST = 30 * 1024 * 1024; // det största sidan skickar: en inspelnings bild (en PNG i filmens storlek är några MB)

/** Bara den här datorns adress, så att en annan sida i webbläsaren inte kan tala med servern genom ett annat namn. */
const ownHost = (req: IncomingMessage) => [`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host ?? '');
const sameOrigin = (req: IncomingMessage) => !req.headers.origin || [`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`].includes(req.headers.origin);

async function send(req: IncomingMessage, res: ServerResponse, full: string) {
  const ext = path.extname(full);
  if (ext === '.glb') {
    // Modellerna är stora (bordet 35 MB): webbläsaren får behålla dem och frågar bara om de har ändrats.
    const s = await stat(full), tag = `"${s.size}-${Math.round(s.mtimeMs)}"`;
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, {etag: tag}).end(); return; }
    res.writeHead(200, {'content-type': TYPES[ext], 'content-length': s.size, etag: tag, 'cache-control': 'no-cache'});
    createReadStream(full).pipe(res); return;
  }
  const body = await readFile(full, 'utf8');
  res.writeHead(200, {'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': 'no-store'}).end(ext === '.ts' ? stripTypeScriptTypes(body) : body);
}

/** Det som skickades med, eller null (och svaret 413) om det är större än MOST. */
async function body(req: IncomingMessage, res: ServerResponse): Promise<Buffer | null> {
  const parts: Buffer[] = []; let size = 0;
  for await (const chunk of req) { size += (chunk as Buffer).length; if (size > MOST) { res.writeHead(413).end('för stor'); return null; } parts.push(chunk as Buffer); }
  return Buffer.concat(parts);
}

// ---- inspelningen ------------------------------------------------------------------------------------------------
//   POST /inspelning/start {namn, fps} → {id, fil}    POST /inspelning/<id>/ruta (PNG)    POST /inspelning/<id>/klar | avbryt
// (inspelning.ts gör filmen; en andra med samma namn medan den första pågår får 409)
const inspelningen = inspelningar(ROOT);
async function record(req: IncomingMessage, res: ServerResponse, id: string, step: string | undefined) {
  let svar;
  if (id === 'start' && !step) {
    const sent = await body(req, res); if (!sent) return;
    let ask: {namn?: unknown; fps?: unknown; tagning?: unknown}; try { ask = JSON.parse(sent.toString('utf8')); } catch { res.writeHead(400).end('inte JSON'); return; }
    svar = await inspelningen.start(ask.namn, ask.fps, ask.tagning);
  } else if (step === 'ruta') { const png = await body(req, res); if (!png) return; svar = await inspelningen.ruta(id, png); }
  else if (step === 'klar') svar = await inspelningen.klar(id);
  else if (step === 'avbryt') svar = await inspelningen.avbryt(id);
  else { res.writeHead(404).end('finns inte'); return; }
  svara(res, svar);
}
/** Ett svar från inspelningarna eller tagningarna: JSON, eller en rad text som sidan visar som den är. */
function svara(res: ServerResponse, svar: Svar) {
  if (svar.data !== undefined) res.writeHead(svar.kod, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}).end(JSON.stringify(svar.data));
  else res.writeHead(svar.kod, {'content-type': 'text/plain; charset=utf-8'}).end(svar.text ?? '');
}

// ---- tagningarna -------------------------------------------------------------------------------------------------
//   GET /tagning/ | /tagning/<namn> | /tagning/film/<film>    POST /tagning/<namn> {tagning, ny} | /tagning/<namn>/bort
// (tagningar.ts läser och skriver dem; att ta bort går lagrets väg)
const tagningarna = tagningar(ROOT);
/** Tagningarnas adresser: listan (''), en films (film/<film>), en tagning (<namn>) och att ta bort den (<namn>/bort). */
export const TAGNING = /^\/tagning\/(?:(film)\/([a-z0-9][a-z0-9-]*)|([a-z0-9][a-z0-9-]*)(\/bort)?)?$/;
async function take(req: IncomingMessage, res: ServerResponse, m: RegExpMatchArray) {
  const [, film, filmnamn, namn, bort] = m;
  if (req.method === 'GET' && !bort) { svara(res, film ? await tagningarna.filmens(filmnamn) : namn ? await tagningarna.las(namn) : await tagningarna.lista()); return; }
  if (req.method !== 'POST' || film || !namn) { res.writeHead(405).end('bara GET, eller POST till en tagning'); return; }
  if (!sameOrigin(req)) { res.writeHead(403).end('fel ursprung'); return; }
  if (bort) { svara(res, await tagningarna.taBort(namn)); return; }
  const sent = await body(req, res); if (!sent) return;
  let ask: {tagning?: unknown; ny?: unknown}; try { ask = JSON.parse(sent.toString('utf8')); } catch { res.writeHead(400).end('inte JSON'); return; }
  svara(res, await tagningarna.spara(namn, ask.tagning, ask.ny === true));
}

const server = createServer(async (req, res) => {
  try {
    if (!ownHost(req)) { res.writeHead(403).end('bara 127.0.0.1'); return; }
    const url = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    const rec = url.match(/^\/inspelning\/([a-z0-9]+)(?:\/(ruta|klar|avbryt))?$/);
    if (rec) { if (req.method !== 'POST') { res.writeHead(405).end('bara POST'); return; } if (!sameOrigin(req)) { res.writeHead(403).end('fel ursprung'); return; } await record(req, res, rec[1], rec[2]); return; }
    const tag = url.match(TAGNING);
    if (tag) { await take(req, res, tag); return; }
    if (url === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (url === '/' || url === '/dockan/editor') { res.writeHead(302, {location: '/' + HERE}).end(); return; }
    if (url === '/vem') { res.writeHead(200, {'content-type': 'text/plain; charset=utf-8'}).end(VEM); return; }
    if (url === `/${DATA}` && req.method === 'GET') {
      const rorelser = (await readdir(path.join(ROOT, DATA))).flatMap(f => new RegExp(`^(${NAME})\\.json$`).exec(f)?.[1] ?? []).sort();
      res.writeHead(200, {'content-type': TYPES['.json'], 'cache-control': 'no-store'}).end(JSON.stringify({rorelser})); return;
    }
    const file = fileFor(url), full = file ? path.join(ROOT, file) : VENDOR[url] && THREE ? path.join(THREE, VENDOR[url]) : null;
    if (!full) { res.writeHead(404).end('lämnas inte ut'); return; }
    if (req.method !== 'GET') { res.writeHead(405).end('bara GET'); return; }
    await send(req, res, full);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 500;
    if (!res.headersSent) res.writeHead(code, {'content-type': 'text/plain; charset=utf-8'}); res.end(code === 404 ? 'finns inte' : String(e));
  }
});

const address = `http://127.0.0.1:${PORT}/${HERE}`;
/** Öppnar sidan i datorns vanliga webbläsare. */
const openPage = () => {
  if (!OPEN) return;
  const [program, args] = process.platform === 'win32' ? ['rundll32.exe', ['url.dll,FileProtocolHandler', address]] : process.platform === 'darwin' ? ['open', [address]] : ['xdg-open', [address]];
  spawn(program as string, args as string[], {stdio: 'ignore', detached: true, windowsHide: true}).on('error', () => console.log(`Öppna ${address} i webbläsaren.`)).unref();
};
server.on('error', async (e: NodeJS.ErrnoException) => {
  if (e.code === 'EADDRINUSE') {
    const ours = await fetch(`http://127.0.0.1:${PORT}/vem`, {signal: AbortSignal.timeout(1500)}).then(r => r.text()).catch(() => '');
    if (ours === VEM) { console.log(`Editorn är redan igång: ${address}`); openPage(); process.exit(0); }
    console.error(`Porten ${PORT} används redan av något annat. Starta med --port och ett annat tal.`); process.exit(1);
  }
  console.error(e); process.exit(1);
});
if (startad) server.listen(PORT, '127.0.0.1', () => {
  console.log(`Dockans editor är igång: ${address}`);
  console.log('Stäng det här fönstret (eller tryck Ctrl+C) för att stänga editorn.');
  openPage();
});
