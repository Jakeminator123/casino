// Skyddar: kontrakten och hemligheterna – varje modul en sida importerar lämnas ut, och inget annat i repots rot gör det.
// The studio server hands out the modules in SCRIPTS and the standard's in STANDARD_FILES (studion/server/adresser.ts) and
// it serves the working tree. A module that imports a neighbour which the lists do not name therefore loads in no browser:
// the import answers 404 and the whole page, the scene with it, stays dead until the list is changed and the server
// restarted. That happened twice on 2026-11-13. This test reads every listed module as the browser gets it and says which
// neighbour is missing, so the fault shows before a page is loaded.
// The server stands in the repo root, beside the keys (.env.local), the ledger of paid calls (.runtime/) and the mandate
// file (filmen/fullmakt.json): the second half holds that an address leads to a file only when it is named, and that
// what must be refused is.   node --test studion/tester/scenens-adresser.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DEV_PORT, PAGES, PORT, SCENE_FILES, SCRIPTS, STANDARD_FILES, STANDARD_ROOT, TABLE_MODEL_FILE, VENDOR, forBrowser, fromStudio, handedOut, mediaKind, movedAddress, notAnswered, portOf, staticFile, studioAddress} from '../server/adresser.ts';
import {TABLE_MODEL} from '../../scenen/sko-och-lada.ts';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** Every module of our own that the server hands out: address → file, from the repo root. */
const MODULES: Record<string, string> = {...SCRIPTS, ...Object.fromEntries(Object.entries(STANDARD_FILES).map(([address, file]) => [address, `${STANDARD_ROOT}/${file}`]))};
/** The relative module addresses a browser module asks for: static and dynamic imports and re-exports, comments left out. */
export function importsOf(code: string): string[] {
  const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const found = new Set<string>();
  for (const m of bare.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\1/g)) found.add(m[2]);
  return [...found];
}
/** The address the browser asks the server for, as it resolves an import from the module's own address (query left out). */
export const asked = (from: string, spec: string) => new URL(spec, `http://lab${from}`).pathname;
/** The path the server reads for an address, as the browser sends it (dot segments resolved, the query left out). */
const sent = (address: string) => new URL(address, 'http://lab').pathname;

test('importsOf reads static, dynamic and re-exported neighbours as the browser gets them, and skips comments', () => {
  const source = "import {a} from './a.ts';\nimport type {B} from './b.ts';\nexport {c} from \"./c.js\";\nconst d = await import('./d.ts');\nimport './e.ts';\n// import {x} from './not.ts';\n/* from './nor.ts' */\nimport * as T from 'three';\nexport const n: number = 1;\n";
  assert.deepEqual(importsOf(forBrowser(source)).sort(), ['./a.js', './c.js', './d.js', './e.js'], 'a type-only import is gone before the browser sees the module');
  assert.equal(asked('/scenen/sida.js', './film.js'), '/scenen/film.js');
  assert.equal(asked('/scenen/geometri.js', '../standarden/standard.js'), '/standarden/standard.js', 'the standard is asked for under /standarden/');
  assert.equal(asked('/scenen/scen.js', './rum.js?v=1'), '/scenen/rum.js');
});

test('every neighbour that a module of the lab server imports is handed out too', () => {
  const missing: string[] = [];
  for (const [address, file] of Object.entries(MODULES)) {
    // A listed module that has not been written answers 404 and stops the page that imports it.
    if (!existsSync(path.join(repo, file))) { missing.push(`${file} is listed in studion/server/adresser.ts but is not written`); continue; }
    assert.equal(handedOut(address)?.replaceAll('\\', '/'), file, `${address} leads to its own file`);
    for (const spec of importsOf(forBrowser(readFileSync(path.join(repo, file), 'utf8')))) {
      const want = asked(address, spec);
      if (!(want in MODULES) && !(want in VENDOR)) missing.push(`${file} imports ${spec}, and the server has nothing at ${want}: add the module to SCRIPTS in studion/server/adresser.ts and restart the studio's server`);
    }
  }
  assert.deepEqual(missing, []);
  // The page itself: the two modules it loads are listed, and so is every file its module reads by name.
  const page = readFileSync(path.join(repo, PAGES['/scenen/']), 'utf8');
  const scripts = [...page.matchAll(/<script type="module" src="([^"]+)"/g)].map(m => asked('/scenen/', m[1]));
  assert.deepEqual(scripts, ['/studion/server/flik-sidan.js', '/scenen/sida.js']);
  for (const address of scripts) assert.ok(address in SCRIPTS, `${address} is a module of the page`);
});

// The standard's files lie outside the server's folder: the table reaches one fixed place and names the three pure measure
// files by plain file names, so that nothing else of that folder (matt.ts, a test) is ever handed out.
test('the standard\'s table hands out exactly the three measure files of standarden/', () => {
  assert.equal(STANDARD_ROOT, 'standarden');
  assert.deepEqual(Object.entries(STANDARD_FILES).sort(), [['/standarden/space.js', 'space.ts'], ['/standarden/standard.js', 'standard.ts'], ['/standarden/table-live.js', 'table-live.ts']]);
  for (const p of Object.values(VENDOR)) assert.match(p, /^(?:build|examples\/jsm)\/[\w./-]+$/, `three.js, inside the package: ${p}`);
});

test('an address is the file\'s path in the repo: the 3D page, its modules, the scene\'s media and a proof\'s files', () => {
  assert.deepEqual(staticFile('/scenen/'), {file: 'scenen/index.html', root: null, parts: []});
  for (const file of SCENE_FILES) assert.equal(handedOut(`/${file}`), file);
  assert.equal(handedOut('/scenen/rum.json'), 'scenen/rum.json', 'the room register the page reads');
  assert.equal(handedOut(asked('/scenen/', 'dealerns-ljus.json')), 'scenen/dealerns-ljus.json', 'the measured light on the dealers, which the page reads (sida.ts)');
  assert.equal(handedOut('/scenen/dealerns-ljus.ts'), null, 'its tool is not the page\'s');
  // By shape, and held against the folder they must really lie in: a room of the register, its life film, a generated material map, a proof's file.
  assert.deepEqual(staticFile('/scenen/media/rooms/monaco.jpg'), {file: 'scenen/media/rooms/monaco.jpg', root: 'scenen/media', parts: ['rooms', 'monaco.jpg']});
  assert.deepEqual(staticFile('/scenen/media/rooms/venedig-liv.mp4')?.parts, ['rooms', 'venedig-liv.mp4']);
  assert.deepEqual(staticFile('/scenen/media/materials/runway_felt_9-diffuse.webp')?.root, 'scenen/media');
  assert.deepEqual(staticFile('/domen/prov/prov-for-flytten/bild.png'), {file: 'domen/prov/prov-for-flytten/bild.png', root: 'domen/prov', parts: ['prov-for-flytten', 'bild.png']});
  assert.deepEqual(staticFile('/domen/prov/ett-prov/original/film.mp4')?.parts, ['ett-prov', 'original', 'film.mp4']);
  assert.equal(handedOut('/domen/prov/ett-prov/proof.json'), 'domen/prov/ett-prov/proof.json', 'a proof\'s description is read by the page');
  // The cut-out clips the scene plays and their playlist, two folders under filmen/klipp/ (the rest is held in klipp.test.ts).
  assert.deepEqual(staticFile('/filmen/klipp/viktor-berg/plats4/runda16-008.utskuren-1.webm'), {file: 'filmen/klipp/viktor-berg/plats4/runda16-008.utskuren-1.webm', root: 'filmen/klipp', parts: ['viktor-berg', 'plats4', 'runda16-008.utskuren-1.webm']});
  assert.equal(handedOut('/filmen/klipp/grund/plats4/vila.spellista.json'), 'filmen/klipp/grund/plats4/vila.spellista.json');
  // The ending in any case, and .jpeg as .jpg: until 2026-11-30 bild.JPG, bild.jpeg and film.MP4 were neither listed in Granska nor handed out.
  for (const name of ['bild.JPG', 'bild.jpeg', 'bild.JPEG', 'bild.PNG', 'film.MP4', 'film.Mp4', 'proof.JSON']) assert.deepEqual(staticFile(`/domen/prov/ett-prov/${name}`)?.parts, ['ett-prov', name], name);
  for (const name of ['monaco.JPG', 'monaco.jpeg', 'venedig-liv.MP4']) assert.deepEqual(staticFile(`/scenen/media/rooms/${name}`)?.parts, ['rooms', name], name);
  assert.deepEqual(staticFile('/scenen/media/materials/runway_felt_9-diffuse.WEBP')?.parts, ['materials', 'runway_felt_9-diffuse.WEBP']);
  assert.deepEqual(['a.mp4', 'a.MP4', 'a.png', 'a.PNG', 'a.jpg', 'a.JPG', 'a.jpeg', 'a.JPEG', 'a.json', 'a.webp', 'a.mp4.txt', 'mp4'].map(mediaKind), ['video', 'video', 'image', 'image', 'image', 'image', 'image', 'image', null, null, null, null]);
  // What every path the scene's modules name leads to, from the page's own address.
  for (const [address, file] of Object.entries(SCRIPTS)) if (address.startsWith('/scenen/')) {
    const code = readFileSync(path.join(repo, file), 'utf8').split('\n').filter(l => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n');
    for (const m of code.matchAll(/'(media\/[a-z0-9_/-]+\.(?:jpg|mp4|webp)|rum\.json)'/g)) assert.equal(handedOut(asked('/scenen/', m[1])), `scenen/${m[1]}`, `${file} names ${m[1]}`);
  }
  // Docka's model of the live table, whose shoe and box the scene lays on its table: the address the page asks for (from its own
  // folder) is the file's own, and it lies in Git (the scene draws them from the measures where it cannot be read).
  assert.equal(TABLE_MODEL_FILE, 'dockan/bygge/modeller/bord/standardbord_live.glb');
  assert.equal(asked('/scenen/', TABLE_MODEL), `/${TABLE_MODEL_FILE}`, 'sko-och-lada.ts asks for the model at its address');
  assert.equal(handedOut(`/${TABLE_MODEL_FILE}`), TABLE_MODEL_FILE);
  // The scanned maps of the surfaces "skannat" and "skannat-2" (material.json "scanned") are handed out: a jpg by the shape of the
  // scene's media under materials/, a webp by its name (SCENE_FILES).
  const register = JSON.parse(readFileSync(path.join(repo, 'scenen/material.json'), 'utf8')) as {scanned: {maps: {file: string}[]}[]};
  for (const map of register.scanned.flatMap(s => s.maps)) assert.equal(handedOut(`/scenen/media/materials/${map.file}`), `scenen/media/materials/${map.file}`, map.file);
  // The old addresses lead on, with what was asked for kept by the server; nothing else moves.
  assert.equal(movedAddress('/scene3d.html'), '/scenen/');
  assert.equal(movedAddress('/scenen'), '/scenen/');
  assert.equal(movedAddress('/scenen/'), null);
  assert.equal(studioAddress('/', new URLSearchParams()), '/studio/');
  assert.equal(studioAddress('/lab.html', new URLSearchParams('tab=prov&proof=x')), '/studio/granska/?prov=x');
});

test('what lies beside the server in the repo root is refused: the keys, the ledger, the mandate file, his words, every other module and file', () => {
  const refused = [
    // the keys, the ledger of paid calls and the mandate file
    '/.env.local', '/.env', '/filmen/.env.local', '/personen/.env', '/dockan/bygge/.env', '/.runtime/runway-api/ledger.json', '/.runtime/runway-api/uploads.json', '/.runtime/preview.json',
    '/filmen/fullmakt.json', '/filmen/fullmakt.js', '/filmen/runway-api.js', '/filmen/runway-api.ts', '/filmen/liggare.js',
    // his words and his saved looks
    '/domen/beslut.json', '/domen/anteckningar.json', '/domen/DOMAR.md', '/scenen/utseenden/casino.json', '/scenen/utseenden/basgrund.json',
    // out of a proof's folder, by dot segments as written and as a browser cannot send them
    '/domen/prov/prov-for-flytten/../../beslut.json', '/domen/prov/prov-for-flytten/..%2f..%2fbeslut.json', '/domen/prov/prov-for-flytten/%2e%2e/%2e%2e/beslut.json',
    '/domen/prov/../../.env.local', '/domen/prov/..%2f..%2f.env.local', '/domen/prov/x/.env.local', '/domen/prov/x/.dold/a.png', '/domen/prov/a.png', '/domen/prov/x/a.txt', '/domen/prov/x/a.png/',
    '/scenen/media/rooms/..%2f..%2f..%2f.env.local', '/scenen/media/rooms/../../../.env.local', '/scenen/media/x.jpg', '/scenen/media/rooms/x.png', '/scenen/media/hemligt/x.jpg', '/scenen/media/rooms/a/b.jpg',
    // the ending is read in any case, the rest of the name is not, and nothing else becomes an ending
    '/domen/prov/x/a.TXT', '/domen/prov/x/a.PNG.txt', '/domen/prov/x/a.JPG/', '/domen/prov/x/.JPG', '/domen/prov/x/Bild.png', '/domen/prov/X/a.png', '/domen/prov/x/a.jpg%00.png', '/domen/prov/x/a.webp', '/domen/prov/x/a.mov',
    '/scenen/media/rooms/x.PNG', '/scenen/media/rooms/x.JSON', '/scenen/media/ROOMS/x.jpg', '/scenen/media/rooms/X.jpg', '/scenen/media/materials/x.webp', '/scenen/media/materials/runway_felt.webp', '/scenen/media/rooms/x.jpg.webp',
    // the scene's files that are not the page's, and source as it is written
    '/scenen/material.json', '/scenen/utseenden.js', '/scenen/spara-utseende.js', '/scenen/sida.ts', '/scenen/index.html', '/scenen/README.md', '/scenen/tester/utseenden.test.js',
    // of the doll's build only the table's model: not its .blend, its textures, its build script, the doll or another way to the model
    '/dockan/bygge/modeller/bord/standardbord_live.blend', '/dockan/bygge/modeller/bord/texturer/filt_diff_2k.jpg', '/dockan/bygge/modeller/bord/kort/kortatlas.png', '/dockan/bygge/bygg_bord.py',
    '/dockan/bygge/modeller/docka/standarddocka_grund.glb', '/dockan/bygge/modeller/bord/standardbord_live.glb/', '/dockan/bygge/modeller/bord/STANDARDBORD_LIVE.glb', '/dockan/bygge/modeller/bord/../bord/x.glb', '/dockan/editor/rum.js',
    // the server's own code, the map, the standard's tool, the root's files
    '/studion/server/server.js', '/studion/server/adresser.js', '/studion/server/flik-sidan.ts', '/studion/sidor/package.json', '/lagret/karta.js', '/lagret/radera.js', '/standarden/matt.js', '/standarden/kameror.js', '/standarden/MATT.md',
    '/package.json', '/package-lock.json', '/AGENTS.md', '/start.ts', '/.git/config', '/.gitignore', '/.claude/settings.json',
    // the cut-out clips: only a playlist and its films, two folders down, never out of filmen/klipp/ and never the film library
    '/filmen/klipp/viktor-berg/plats4/../../../.env.local', '/filmen/klipp/viktor-berg/plats4/..%2f..%2f..%2f.env.local', '/filmen/klipp/viktor-berg/plats4/a.txt', '/filmen/klipp/viktor-berg/plats4/a.json',
    '/filmen/klipp/viktor-berg/a.webm', '/filmen/klipp/viktor-berg/plats4/x/a.webm', '/filmen/klipp/Viktor/plats4/a.webm', '/filmen/klipp/viktor-berg/plats4/.a.webm', '/filmen/bibliotek/viktor-berg/plats4/beslut.mp4',
    // the addresses from before 2026-11-29
    '/scene3d-ui.js', '/preview-ui.js', '/data/scene-rooms.json', '/assets/scene/panorama-vegas.jpg', '/assets/proofs/prov-for-flytten/proof.json', '/assets/props/shoe.glb',
  ];
  for (const address of refused) {
    const pathname = sent(address);
    assert.ok(!pathname.startsWith('/studio/') && pathname !== '/studio' && !pathname.startsWith('/api/'), `${address}: not the studio's or a route's`);
    assert.equal(handedOut(pathname), null, `${address} is refused`);
    assert.equal(movedAddress(pathname), null, `${address} leads nowhere`);
    assert.equal(studioAddress(pathname, new URLSearchParams()), null, `${address} leads nowhere`);
  }
  // A path that reaches the server with a backslash or an escape that does not decode is no address at all.
  for (const raw of ['/scenen/media\\rooms\\x.jpg', '/domen/prov/x/a%.png', 'scenen/rum.json']) assert.equal(staticFile(raw), null, raw);
  // Nothing is handed out for lying in a folder: every file a named address leads to is one of these, and no name begins with a dot.
  const files = [...Object.values(PAGES), ...Object.values(MODULES), ...SCENE_FILES];
  for (const file of files) assert.match(file, /^(?:scenen\/(?:index\.html|rum\.json|dealerns-ljus\.json|[a-z-]+\.ts|media\/[a-z0-9_/-]+\.(?:jpg|webp))|studion\/server\/flik-sidan\.ts|standarden\/(?:space|table-live|standard)\.ts|dockan\/bygge\/modeller\/bord\/standardbord_live\.glb)$/, file);
  assert.equal(Object.keys(SCRIPTS).filter(a => a.startsWith('/scenen/')).length, 14, 'the 3D scene has fourteen modules (the register of its keys, nycklar.ts, and the control pad, kontrollplatta.ts, last)');
});

test('the port: 4319, or the one after --port for a trial server', () => {
  assert.equal(PORT, 4319);
  assert.equal(portOf([]), 4319);
  assert.equal(portOf(['--open', '/studio/']), 4319);
  assert.equal(portOf(['--port', '4331']), 4331);
  assert.equal(portOf(['--status', '--port', '4331']), 4331);
  for (const bad of [['--port'], ['--port', 'x'], ['--port', '80'], ['--port', '70000'], ['--port', '43 31'], ['--port', '--open']]) assert.throws(() => portOf(bad), /Ange porten efter --port/, bad.join(' '));
});

test('a page of another website in his browser is answered nothing: no proof, no person\'s picture, no route; the studio, the address bar and this computer\'s tools are', () => {
  const own = {host: '127.0.0.1:4319'}, ask = (pathname: string, headers: Record<string, string>, method = 'GET') => notAnswered(method, pathname, {...own, ...headers}, 4319);
  const FILES = ['/domen/prov/ett-prov/film.mp4', '/domen/prov/ett-prov/a.png', '/api/personer/bild', '/api/lager/fil', '/api/proofs', '/api/proof-notes', '/api/decisions', '/api/matt', '/scenen/media/rooms/hall.jpg', '/studio/', '/health'];
  for (const p of FILES) {
    // (as the studio's own page asks, as the address bar or another program opens it, and as Node or curl asks)
    assert.equal(ask(p, {'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty'}), null, `${p} from the studio`);
    assert.equal(ask(p, {'sec-fetch-site': 'none', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document'}), null, `${p} from the address bar`);
    assert.equal(ask(p, {}), null, `${p} from a tool on this computer`);
    // (another website: an <img>, a <video>, a fetch, a frame; and another server of this computer, as the editor on 4320)
    for (const site of ['cross-site', 'same-site']) for (const [mode, dest] of [['no-cors', 'image'], ['no-cors', 'video'], ['no-cors', 'script'], ['cors', 'empty'], ['navigate', 'iframe']])
      assert.ok(ask(p, {'sec-fetch-site': site, 'sec-fetch-mode': mode, 'sec-fetch-dest': dest}), `${p} as ${dest} from a ${site} page`);
    assert.ok(ask(p, {origin: 'https://example.com'}), `${p} with another Origin and no word from a browser`);
    assert.equal(ask(p, {origin: 'http://127.0.0.1:4319'}), null);
  }
  // A link to the studio in a chat on the web still opens it; a route never opens from another site, and nothing is posted from one.
  const link = {'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document'};
  assert.equal(ask('/studio/granska/', link), null);
  assert.equal(ask('/', link), null);
  assert.ok(ask('/api/proofs', link)); assert.ok(ask('/api/personer/bild', link));
  assert.ok(ask('/studio/granska/', link, 'POST'));
  // Another name for this computer (a website that points its name here), and another port's server, are refused whatever they say.
  assert.ok(notAnswered('GET', '/studio/', {host: 'evil.example:4319', 'sec-fetch-site': 'same-origin'}, 4319));
  assert.ok(notAnswered('GET', '/studio/', {host: '127.0.0.1:4319', 'sec-fetch-site': 'same-origin'}, 4331));
  assert.ok(notAnswered('GET', '/studio/', {}, 4319), 'no Host at all');
});

test('only the studio\'s own pages write: this server\'s, and the development server\'s that it passes on; never another website or server', () => {
  const own = 'http://127.0.0.1:4319', dev = `http://127.0.0.1:${DEV_PORT}`;
  assert.equal(fromStudio({origin: own, 'sec-fetch-site': 'same-origin'}, 4319), true);
  assert.equal(fromStudio({origin: own}, 4319), true, 'a tool on this computer that names this server');
  assert.equal(fromStudio({origin: dev, 'sec-fetch-site': 'same-origin'}, 4319), true, 'the development server\'s page, which asked that server, passed on by its rewrites');
  assert.equal(fromStudio({origin: dev, 'sec-fetch-site': 'same-site'}, 4319), false, 'a page on that port that asks this server itself');
  assert.equal(fromStudio({origin: dev}, 4319), false, 'no word from a browser that the page asked its own server');
  for (const origin of ['https://example.com', 'http://127.0.0.1:4320', 'http://localhost:4319', 'http://localhost:4321', 'null', undefined])
    for (const site of ['same-origin', 'same-site', 'cross-site', 'none', undefined]) assert.equal(fromStudio({origin, 'sec-fetch-site': site}, 4319), false, `${origin} ${site}`);
  assert.equal(fromStudio({origin: own, 'sec-fetch-site': 'same-origin'}, 4331), false, 'another port\'s server');
  // The port is the one the development server is started on, and its rewrites lead to the studio's server.
  assert.match(JSON.parse(readFileSync(path.join(repo, 'studion/sidor/package.json'), 'utf8')).scripts.dev, new RegExp(`^next dev -H 127\\.0\\.0\\.1 -p ${DEV_PORT}$`));
  assert.match(readFileSync(path.join(repo, 'studion/sidor/next.config.ts'), 'utf8'), /const lab = "http:\/\/127\.0\.0\.1:4319";/);
});

test('the server asks notAnswered before it answers anything', () => {
  const code = readFileSync(path.join(repo, 'studion/server/server.ts'), 'utf8'), at = code.indexOf('if(notAnswered(req.method,url.pathname,req.headers,port)){res.writeHead(403).end();return;}');
  assert.ok(at > 0, 'the check stands in the request handler');
  for (const route of ["url.pathname==='/health'", "'/api/", 'staticFile(url.pathname)', 'resolveStudio(url.pathname)', 'handleCasino(']) assert.ok(code.indexOf(route, code.indexOf('http.createServer')) > at, `${route} is answered after the check`);
});
