// Skyddar: kontrakten mellan mapparna – varje adress editorns sida frågar efter lämnas ut av editorns server
// (dockan/editor/server.ts fileFor och VENDOR), studion pekar på samma sida och samma namn, och det som inte ska lämnas ut
// lämnas inte ut. En modul som sidan importerar men servern inte känner svarar 404 och ger en tom sida utan något fel i
// Node: det hände inte vid mappflytten 2026-11-29 för att det här testet läser sidan som webbläsaren gör.
//   node --test dockan/tester/editor-adresser.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DATA, FIXED, HERE, KROPP, TAGNING, VEM, VENDOR, fileFor, threeFolder} from '../editor/server.ts';
import {INSPELNINGAR} from '../editor/inspelning.ts';
import {WORKSHOPS} from '../../studion/server/casino-routes.ts';

const CASINO = fileURLToPath(new URL('../../', import.meta.url));
const las = (rel: string) => readFileSync(path.join(CASINO, rel), 'utf8');
/** Adresserna en modul frågar efter, som webbläsaren får den: typerna strukna (en import av bara typer finns inte kvar), kommentarer bort. */
function importerAv(kod: string): string[] {
  const ren = kod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // (en sats som börjar raden, eller import('…'): en mening i en sträng som råkar säga from '…' räknas inte)
  return [...new Set([...ren.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s*(['"])([^'"\n]+)\1/gm), ...ren.matchAll(/^\s*import\s*(['"])([^'"\n]+)\1/gm), ...ren.matchAll(/\bimport\s*\(\s*(['"])([^'"\n]+)\1/g)].map(m => m[2]))];
}

test('every module the editor\'s page loads is handed out by the editor\'s server, as the browser asks for it', () => {
  const sida = las(`${HERE}index.html`);
  const karta = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(sida)![1]).imports as Record<string, string>;
  const start = /<script type="module" src="([^"]+)"/.exec(sida)![1];
  /** En import löst som webbläsaren löser den: sidans importmap för paketen, annars från modulens egen adress. */
  const adress = (fran: string, spec: string) => {
    if (karta[spec]) return karta[spec];
    const forled = Object.keys(karta).find(k => k.endsWith('/') && spec.startsWith(k));
    return forled ? karta[forled] + spec.slice(forled.length) : new URL(spec, `http://editorn${fran}`).pathname;
  };
  const three = threeFolder(), ko = [adress(`/${HERE}`, start)], sedda = new Set<string>(), saknas: string[] = [];
  while (ko.length) {
    const a = ko.shift()!; if (sedda.has(a)) continue; sedda.add(a);
    const fil = fileFor(a), full = fil ? path.join(CASINO, fil) : VENDOR[a] && three ? path.join(three, VENDOR[a]) : null;
    if (!fil && !VENDOR[a]) { saknas.push(`${a}: servern lämnar inte ut den`); continue; }
    if (!full) continue; // three.js är inte installerat här: adressen finns i VENDOR, filen prövas där paketen finns
    if (!existsSync(full)) { saknas.push(`${a}: ${fil ?? VENDOR[a]} finns inte`); continue; }
    if (fil) assert.equal(fil, a.slice(1), `${a}: adressen speglar filens plats i repot`);
    const kod = readFileSync(full, 'utf8');
    for (const spec of importerAv(fil ? stripTypeScriptTypes(kod) : kod)) ko.push(adress(a, spec));
  }
  assert.deepEqual(saknas, []);
  // Sidan når standardens fyra filer och dockans kropp, och inget av det har fallit bort ur grafen utan att någon såg det.
  for (const a of ['/standarden/table-live.ts', '/standarden/space.ts', '/standarden/standard.ts', '/standarden/kameror.ts', `/${KROPP}doll.ts`, `/${KROPP}figure-model.ts`, `/${HERE}kroppens-granser.ts`, '/vendor/three.module.js'])
    assert.ok(sedda.has(a), `sidan laddar ${a}`);
  assert.deepEqual(Object.keys(FIXED).filter(a => a.startsWith('/standarden/')).sort(), [...sedda].filter(a => a.startsWith('/standarden/')).sort(), 'standardens filer: precis de sidan laddar');
});

test('the page fetches the motions where the server lists them, and the models it names are handed out', () => {
  const editor = las(`${HERE}editor.ts`), hamtar = [...editor.matchAll(/(?:fetch|hämta<\w+>)\(\s*[`'](\/[^`'$]*)/g)].map(m => m[1]);
  assert.ok(hamtar.length >= 3, 'the three fetches of editor.ts are read');
  // (collection files, a measured segment, recordings, takes and the motion schema)
  for (const h of hamtar) assert.ok(h.startsWith(`/${DATA}`) || h.startsWith('/inspelning/') || h.startsWith('/tagning/') || h === '/api/kallsegment/' || h === '/dockan/rorelsekatalog.json', `${h}: under ${DATA}`);
  assert.ok(hamtar.some(h => h.startsWith('/tagning/')) && hamtar.includes('/dockan/rorelsekatalog.json'), 'the takes and the schema are fetched');
  assert.ok(hamtar.includes('/api/kallsegment/'), 'the selected source segment is fetched from the API');
  // The takes' addresses: the list, a take, the take a film was recorded with, and taking one away; a name with anything but small letters, digits and hyphens is no take.
  for (const a of ['/tagning/', '/tagning/bekymrad-plats-4', '/tagning/bekymrad-plats-4/bort', '/tagning/film/tagning-bekymrad-hela-plats-3-grund']) assert.ok(TAGNING.test(a), a);
  for (const a of ['/tagning', '/tagning/../server', '/tagning/Bekymrad', '/tagning/a/b', '/tagning/film/a/bort', '/tagning/a.json', '/tagning/%2e%2e']) assert.ok(!TAGNING.test(a), a);
  assert.equal(fileFor('/dockan/rorelsekatalog.json'), 'dockan/rorelsekatalog.json', 'the motion schema is handed out as it lies');
  assert.equal(fileFor(`/${DATA}samling-grund.json`), `${DATA}samling-grund.json`);
  assert.ok(existsSync(path.join(CASINO, DATA, 'samling-grund.json')));
  for (const m of las(`${HERE}scen.ts`).matchAll(/'(\/dockan\/bygge\/modeller\/[^'$]+\.glb)'/g)) assert.ok(fileFor(m[1]), `${m[1]}: modellen lämnas ut`);
  for (const m of las(`${HERE}rum.ts`).matchAll(/'(\/dockan\/bygge\/modeller\/[^'$]+\.glb)'/g)) assert.ok(fileFor(m[1]), `${m[1]}: modellen lämnas ut`);
  assert.ok(fileFor('/dockan/bygge/modeller/docka/standarddocka_anna.glb') && fileFor('/dockan/bygge/modeller/bord/standardbord_prov.glb'), 'a model on trial');
});

test('nothing else is handed out: the server\'s own files, tools, tests, recordings, documents and the measures\' printout', () => {
  for (const a of [`/${HERE}server.ts`, `/${HERE}inspelning.ts`, `/${HERE}tagningar.ts`, `/${HERE}Server.ts`, `/${HERE}../verktyg/titta.ts`, '/dockan/verktyg/titta.ts', '/dockan/tester/editor-adresser.test.ts', '/dockan/README.md',
    '/dockan/tagningar/bekymrad.json', '/dockan/tagningar/', `/${INSPELNINGAR}live-lyft-grund-p4-danilo-hela-kameran-grund.tagning.json`, `/${INSPELNINGAR}live-lyft-grund-p4-danilo-hela-kameran-grund.mp4`, '/standarden/matt.ts', '/standarden/MATT.md', '/standarden/tester/standard.test.ts', '/domen/DOMAR.md',
    '/filmen/efterarbete/lagg-pa-bord.ts', '/package.json', '/studion/server/server.ts', '/filmen/fullmakt.json', '/filmen/runway-api.ts', '/.runtime/runway-api/ledger.json', '/.env.local', '/domen/beslut.json', '/dockan/bygge/modeller/docka/annan.glb', '/dockan/bygge/modeller/meshy/stol_meshy_ra.glb', '/dockan/bygge/modeller/bord/kort/kortatlas.png', '/dockan/bygge/bygg_docka.py', '/dockan/bygge/standard.yaml',
    '/personen/bilder/anna/1-portratt.jpg', '/personen/personer/anna.json', '/personen/ny_dealer.py', '/avatar-auto-pipeline/assets/docka/standarddocka_grund.glb', '/avatar-auto-pipeline/assets/bord/standardbord_live.glb', '/standarddocka/editor/', '/scenen/bord.ts', `/${KROPP}../../.env`])
    assert.ok(fileFor(a) === null && !VENDOR[a], a);
});

test('the studio points at this server: its folder, script, page and name', () => {
  const w = WORKSHOPS.find(x => x.id === 'editorn')!;
  assert.equal(`${w.dir}/${w.script}`, `${HERE}server.ts`);
  assert.ok(existsSync(path.join(CASINO, w.dir, w.script)));
  assert.equal(w.page, `/${HERE}`);
  assert.equal(w.who, VEM);
});

test('the recordings lie where Git holds them back and where a new dealer looks for them', () => {
  assert.equal(INSPELNINGAR, 'dockan/inspelningar/');
  assert.ok(las('.gitignore').split(/\r?\n/).includes(`/${INSPELNINGAR}`), '.gitignore');
  // (ny_dealer.py reads the recording's name out of what titta.ts prints: its pattern must begin with the same folder)
  assert.ok(las('personen/ny_dealer.py').includes(`r'(${INSPELNINGAR}[^\\s]+?\\.mp4)'`), 'personen/ny_dealer.py');
});
