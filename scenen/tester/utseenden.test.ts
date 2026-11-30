// Skyddar: hans domar och val, kontrakten – hans utseenden sparas bara mot senaste revisionen, hans sparade casino tas aldrig bort, basgrund skrivs aldrig över.
// Offline tests for the saved looks of the 3D scene (scenen/spara-utseende.ts) and the one that ships in scenen/utseenden/.
// Every write goes to a temporary copy; the checkout's own looks and room register are only read.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, writeFile, readdir, rm, copyFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {scenePresetStore} from '../spara-utseende.ts';
import {DEFAULTS} from '../scen.ts';
import {SCENE_KEYS, checkValue, inUse, readQuery} from '../nycklar.ts';
import {SHIPPED, asRequest, effective, lookDifferences, lookQuery, matchPreset, overRequest, savedState} from '../utseenden.ts';

const base = os.tmpdir();
async function temp(t: {after(fn: () => Promise<void>): void}) {
  const root = await mkdtemp(path.join(base, 'scene-presets-')); t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(path.join(root, 'scenen/utseenden'), {recursive: true});
  await copyFile('scenen/rum.json', path.join(root, 'scenen/rum.json'));
  for (const p of SHIPPED) await copyFile(`scenen/utseenden/${p.name}.json`, path.join(root, `scenen/utseenden/${p.name}.json`));
  return root;
}
const fails = (status: number) => (error: unknown) => (error as {status?: number}).status === status;
const mine = {label: 'Kväll i skogen', about: 'Prov', state: {room: 'skog', dust: 0.8, felt: 'vin', clock: true}};

test('the key catalogue holds exactly the scene\'s own keys, and every default of the scene fits its control', () => {
  assert.deepEqual(SCENE_KEYS.map(s => s.key).sort(), Object.keys(DEFAULTS).sort());
  for (const s of SCENE_KEYS) assert.equal(checkValue(s, (DEFAULTS as Record<string, unknown>)[s.key]), null, s.key);
});

test('his saved casino reads from the checkout without the keys that are gone, is saved only against its revision and is never taken away', async t => {
  const own = (await scenePresetStore(process.cwd()).load('casino')).preset;
  assert.equal(own.shipped, false);
  // his file stands as he saved it, with the lens, the tray and the drawn cards of that day; the look read from it is what the scene still has
  assert.deepEqual(JSON.parse(await readFile('scenen/utseenden/casino.json', 'utf8')).state, {room: 'panorama', roomShift: 'shimmer', blur: 5, cloth: 'runway-2', lins: 'bred', tray: true, cards: true});
  assert.deepEqual(own.state, {room: 'panorama', roomShift: 'shimmer', blur: 5, cloth: 'runway-2'});
  const store = scenePresetStore(await temp(t));
  const first = await store.save('casino', mine, undefined);
  const second = await store.save('casino', {...mine, state: {...mine.state, clock: false}}, first.preset.revision);
  assert.equal((await store.load('casino')).preset.state.clock, false);
  await assert.rejects(store.save('casino', mine, first.preset.revision), fails(409));
  await assert.rejects(store.remove('casino', second.preset.revision), fails(403));
});

test('Spara som never writes over his look: a taken name in any spelling is named, the store refuses it without a revision, and only Skriv över sends one, with the look\'s own text', async t => {
  const root = await temp(t), store = scenePresetStore(root);
  await copyFile('scenen/utseenden/casino.json', path.join(root, 'scenen/utseenden/casino.json'));
  const listed = (await store.list()).presets, casino = listed.find(p => p.name === 'casino')!, shown = effective(DEFAULTS, {room: 'skog'});
  for (const label of ['Casino', 'CASINO', ' casino! ']) assert.deepEqual(asRequest(label, listed, shown, DEFAULTS), {taken: casino}, label);
  assert.equal((asRequest('Basgrund', listed, shown, DEFAULTS) as {taken: {shipped: boolean}}).taken.shipped, true, 'the shipped one is taken too, and never written over');
  assert.ok('error' in asRequest(' !? ', listed, shown, DEFAULTS));
  // what Spara som would have sent for the taken name: no revision, so the store asks before it writes over (428)
  await assert.rejects(store.save('casino', {label: 'Casino', about: '', state: {room: 'skog'}}, undefined), fails(428));
  assert.deepEqual(JSON.parse(await readFile(path.join(root, 'scenen/utseenden/casino.json'), 'utf8')), JSON.parse(await readFile('scenen/utseenden/casino.json', 'utf8')), 'his look stands as it was');
  // a new name: no revision and no text of its own
  assert.deepEqual(asRequest('Kväll i skogen', listed, shown, DEFAULTS), {name: 'kvall-i-skogen', body: {label: 'Kväll i skogen', about: '', state: {room: 'skog'}}, revision: null});
  // Skriv över, and Spara over his own look: its name, label and text, against the revision read
  const over = overRequest(casino, shown, DEFAULTS);
  assert.deepEqual(over, {name: 'casino', body: {label: casino.label, about: casino.about, state: {room: 'skog'}}, revision: casino.revision});
  assert.ok(casino.about.length > 0, 'his look has a text, and it is kept');
  const kept = await store.save(over.name, over.body, over.revision ?? undefined);
  assert.equal(kept.preset.about, casino.about); assert.deepEqual(kept.preset.state, {room: 'skog'});
});

test('basgrund ships with the lab, read-only, exactly as its file, and its room is the register\'s Las Vegas with its blur', async t => {
  const {presets, problems} = await scenePresetStore(process.cwd()).list();
  assert.deepEqual(problems, []);
  assert.deepEqual(presets.filter(p => p.shipped).map(p => p.name), ['basgrund']);
  assert.deepEqual(JSON.parse(await readFile('scenen/utseenden/basgrund.json', 'utf8')), SHIPPED[0]);
  const vegas = JSON.parse(await readFile('scenen/rum.json', 'utf8')).rooms.find((r: {id: string}) => r.id === 'panorama');
  assert.equal(effective(DEFAULTS, SHIPPED[0].state).blur, vegas.blur);
  const root = await temp(t), store = scenePresetStore(root), {preset} = await store.load('basgrund');
  assert.equal(preset.shipped, true);
  await assert.rejects(store.save('basgrund', mine, preset.revision), fails(403));
  await assert.rejects(store.remove('basgrund', preset.revision), fails(403));
  assert.deepEqual(JSON.parse(await readFile(path.join(root, 'scenen/utseenden/basgrund.json'), 'utf8')), SHIPPED[0]);
});

test('what a save keeps is what differs from the scene\'s defaults, never the format; the 3D page gets it back in its address', () => {
  const shown = {...effective(DEFAULTS, {room: 'skog', dust: 0.8, sway: true, zoom: 1.2}), format: 'mob' as const};
  const kept = savedState(shown, DEFAULTS);
  assert.deepEqual(kept, {room: 'skog', dust: 0.8, sway: true, zoom: 1.2});
  assert.equal(lookQuery(kept), 'room=skog&dust=0.8&sway=1&zoom=1.2');
  assert.equal(matchPreset(effective(DEFAULTS, SHIPPED[0].state), DEFAULTS, SHIPPED)?.name, 'basgrund');
  assert.equal(matchPreset({...effective(DEFAULTS, SHIPPED[0].state), format: 'fill'}, DEFAULTS, SHIPPED)?.name, 'basgrund', 'the format is no part of a look');
  assert.equal(matchPreset(shown, DEFAULTS, SHIPPED), null);
});

test('a dragged slider is kept as the address writes it: right after a save, the look read back from the 3D page\'s address has no difference', () => {
  const dragged = {...DEFAULTS, zoom: 37 * 45 / 972, yaw: -37 * 45 / 972 * 7, dust: 0.123456789};
  const kept = savedState(dragged, DEFAULTS);
  assert.deepEqual(kept, {dust: 0.1235, yaw: -11.9907, zoom: 1.713});
  // the 3D page reads its address with readQuery (scenen/sida.ts): a number for a number, 1 for true, the word as it stands
  const read = readQuery(new URLSearchParams(lookQuery(kept)), DEFAULTS);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(lookDifferences(effective(DEFAULTS, read.state), effective(DEFAULTS, kept)), []);
});

test('an address the 3D page cannot use is said, not drawn: a value that does not fit its key is left out and named, the rest is read', () => {
  const read = readQuery(new URLSearchParams('zoom=abc&pitch=-12&dz=9&ui=0&robot=1&lins=bred&toString=1&room=kuliss&marks=boxes,rings&sway=1'), DEFAULTS);
  // ui and robot are the page's own words, lins a key that has gone; kuliss and the card places' frames are read as what stands in their place
  assert.deepEqual(read.state, {pitch: -12, room: 'salong', marks: 'rings', sway: true});
  assert.deepEqual(read.errors, ['zoom ska vara ett tal', 'dz ska ligga mellan −0,5 och 1,6']);
});

test('his own look: saved, listed after the shipped one, overwritten only against its revision, taken away', async t => {
  const root = await temp(t), store = scenePresetStore(root);
  const made = await store.save('kvall-i-skogen', mine, undefined);
  assert.equal(made.preset.name, 'kvall-i-skogen'); assert.equal(made.preset.shipped, false); assert.match(made.preset.revision, /^"[0-9a-f]{64}"$/);
  assert.ok(!Number.isNaN(Date.parse(made.preset.updatedAt)));
  const text = await readFile(path.join(root, 'scenen/utseenden/kvall-i-skogen.json'), 'utf8');
  assert.deepEqual(Object.keys(JSON.parse(text)), ['schemaVersion', 'name', 'label', 'about', 'state', 'updatedAt']);
  assert.ok(text.endsWith('}\n'));
  assert.deepEqual((await store.list()).presets.map(p => p.name), ['basgrund', 'kvall-i-skogen']);
  assert.equal((await store.load('kvall-i-skogen')).preset.revision, made.preset.revision);
  // an existing name: never without the revision, never against an old one
  await assert.rejects(store.save('kvall-i-skogen', mine, undefined), fails(428));
  await assert.rejects(store.save('kvall-i-skogen', mine, '"0"'), fails(409));
  const again = await store.save('kvall-i-skogen', {...mine, state: {dust: 0.2}}, made.preset.revision);
  assert.deepEqual(again.preset.state, {dust: 0.2});
  await assert.rejects(store.remove('kvall-i-skogen', undefined), fails(428));
  await assert.rejects(store.remove('kvall-i-skogen', made.preset.revision), fails(409));
  assert.deepEqual(await store.remove('kvall-i-skogen', again.preset.revision), {name: 'kvall-i-skogen', removed: true});
  await assert.rejects(store.load('kvall-i-skogen'), fails(404));
  await assert.rejects(store.remove('kvall-i-skogen', again.preset.revision), fails(404));
  await assert.rejects(store.save('kvall-i-skogen', mine, again.preset.revision), fails(409)); // gone in the meantime
  assert.deepEqual((await readdir(path.join(root, 'scenen/utseenden'))).sort(), ['basgrund.json']); // no temporary file left
});

test('every key is checked against the catalogue: unknown keys, values out of range and rooms the scene lacks are refused', async t => {
  const root = await temp(t), store = scenePresetStore(root);
  const refused = async (value: unknown, words: RegExp, name = 'prov') => { await assert.rejects(store.save(name, value, undefined), (e: unknown) => fails(400)(e) && words.test((e as Error).message)); };
  await refused({...mine, state: {dust: 0.8, glitter: 1}}, /okänd nyckel glitter/);
  await refused({...mine, state: {dust: 1.5}}, /dust ska ligga mellan 0 och 1/);
  await refused({...mine, state: {sway: 'yes'}}, /sway ska vara sant eller falskt/);
  await refused({...mine, state: {felt: 'pink'}}, /felt känner inte till "pink"/);
  await refused({...mine, state: {room: 'manen'}}, /room känner inte till "manen"/);
  await refused({...mine, state: {marks: 'rings,stars'}}, /marks känner inte till stars/);
  await refused({...mine, state: {logo: 'x'.repeat(29)}}, /logo får vara högst 28 tecken/);
  await refused({...mine, state: {yaw: Number.NaN}}, /yaw ska vara ett tal/);
  await refused({...mine, state: {cloth: 'sammet'}}, /cloth känner inte till "sammet"/);
  await refused({...mine, state: []}, /state ska vara ett objekt/);
  await refused({...mine, label: ''}, /label ska vara/);
  await refused({...mine, extra: 1}, /okänt fält extra/);
  await refused({...mine, name: 'annat'}, /namnet i förvalet och i adressen skiljer sig/);
  await refused(mine, /a–z/, 'Stora-Bokstäver');
  await assert.rejects(store.load('../order-policy'), fails(400));
  // what the scene has: built rooms, register rooms, marks as a list; a key that has been retired (a look's own scale and
  // camera, the game's chips and lines, the drawn cards, the film's key, the shelf) is left out of what is kept, without an
  // error, so a look saved with one still reads
  const ok = await store.save('prov', {...mine, state: {room: 'dimskog', scale: 2, lens: 'estimate', chipGloss: 0.4, tal: 'av', marks: 'rings,numbers', logo: 'SCOUT', filmWarm: -0.2,
    lins: 'bred', cards: true, cardScale: 1.2, cardTaper: 0.87, keyLo: 0.2, edgeClean: 1, fold: false, filmEven: true, dealerLife: 1, shelf: true}}, undefined);
  assert.deepEqual(ok.preset.state, {room: 'dimskog', marks: 'rings,numbers', logo: 'SCOUT', filmWarm: -0.2});
  await store.save('hall', {...mine, state: {room: 'hall'}}, undefined);
  // a choice that has been retired is read as the one that stands in its place: the plates' rooms as the salon, V6's cloth as
  // the code's felt, the focus that followed the film's card as the focus on the dealer
  const old = await store.save('gammalt', {...mine, state: {room: 'kuliss', cloth: 'v6', focus: 'follow'}}, undefined);
  assert.deepEqual(old.preset.state, {room: 'salong', cloth: 'print', focus: 'dealer'});
  assert.deepEqual((await store.save('gammalt-2', {...mine, state: {room: 'plat', focus: 'card'}}, undefined)).preset.state, {room: 'salong', focus: 'dealer'});
});

test('a broken file is named, not served as a look', async t => {
  const root = await temp(t), store = scenePresetStore(root);
  await writeFile(path.join(root, 'scenen/utseenden/trasig.json'), '{"schemaVersion":1,"label":"x","state":{"dust":9}}');
  await writeFile(path.join(root, 'scenen/utseenden/inte-json.json'), '{');
  const {presets, problems} = await store.list();
  assert.deepEqual(presets.map(p => p.name), ['basgrund']);
  assert.equal(problems.length, 2);
  await assert.rejects(store.load('trasig'), fails(500));
});

test('a register of rooms that cannot be read is said as that: his looks are not called broken, and nothing is saved against a guess', async t => {
  const root = await temp(t), store = scenePresetStore(root), register = path.join(root, 'scenen/rum.json');
  await copyFile('scenen/utseenden/casino.json', path.join(root, 'scenen/utseenden/casino.json'));
  const saysRegister = (error: unknown) => fails(500)(error) && /Rumsregistret/.test((error as Error).message);
  for (const text of ['{', '{"rooms": 3}']) {
    await writeFile(register, text);
    await assert.rejects(store.list(), saysRegister, text);
    await assert.rejects(store.load('casino'), saysRegister, text);
    await assert.rejects(store.save('kvall-i-skogen', mine, undefined), saysRegister, text);
  }
  await rm(register);
  await assert.rejects(store.list(), saysRegister, 'utan register');
  assert.deepEqual((await readdir(path.join(root, 'scenen/utseenden'))).sort(), ['basgrund.json', 'casino.json'], 'nothing was written');
});

test('a folder of looks that cannot be read is an error, not an empty list', async t => {
  const root = await mkdtemp(path.join(base, 'scene-presets-')); t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(path.join(root, 'scenen'), {recursive: true}); await copyFile('scenen/rum.json', path.join(root, 'scenen/rum.json'));
  await writeFile(path.join(root, 'scenen/utseenden'), 'en fil där mappen ska vara');
  await assert.rejects(scenePresetStore(root).list(), (error: unknown) => fails(500)(error) && /Utseendena/.test((error as Error).message));
  // a checkout with no looks at all is an empty list
  await rm(path.join(root, 'scenen/utseenden'));
  assert.deepEqual((await scenePresetStore(root).list()).presets, []);
});

test('a key that does nothing in this state rests: the felt colour belongs to the drawn felt, not to a Runway cloth', () => {
  const felt = SCENE_KEYS.find(s => s.key === 'felt')!;
  assert.equal(inUse(felt, {...DEFAULTS, cloth: 'print'}), true);
  for (const cloth of ['runway', 'runway-2', 'runway-3']) assert.equal(inUse(felt, {...DEFAULTS, cloth}), false, cloth);
  // a key without a need is always in use
  assert.equal(inUse(SCENE_KEYS.find(s => s.key === 'cloth')!, {...DEFAULTS}), true);
});
