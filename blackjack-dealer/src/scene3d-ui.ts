// Page code of scene3d.html: reads the contract, the placement plan and the clip bank, builds the control panel
// and wires mouse and keyboard to the scene. Everything is read only; nothing here saves anything.
import {buildGraph, resolveRound, type Step} from './clip-graph.ts';
import {createScene, DEFAULTS, type SceneState} from './scene3d-view.ts';
import type {Part} from './scene3d-film.ts';
import type {CardTrack} from './scene3d-geometry.ts';
import {readRegister, type RoomId} from './scene3d-room.ts';
import {FELT_MARKS, NATURES, RUNWAY_CLOTHS, TABLE_SIZE, feltMarks, marksText, type FeltMark, type Nature, type RunwayCloth} from './scene3d-table.ts';

const query = new URLSearchParams(location.search), bare = query.get('ui') === '0';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids); return n; };
const $ = (id: string) => document.getElementById(id)!;
const panel = $('panel'), hudBox = $('hud'), canvas = $('view') as HTMLCanvasElement, stage = $('stage');
if (bare) document.body.classList.add('noui');
const fail = (message: string) => { panel.append(el('p', {className: 'error', textContent: message})); hudBox.replaceChildren(el('span', {className: 'chip warn', textContent: message})); throw Error(message); };
const read = async (url: string, what: string) => { const res = await fetch(url).catch(() => null); if (!res?.ok) fail(`${what} kunde inte läsas (${url}). Sidan gissar inga värden.`); return res!.json(); };

const [contract, placements, bank, register] = await Promise.all([read('data/scene-contract.json', 'Scenkontraktet'), read('api/placements', 'Kortplanen'), read('api/clip-bank', 'Klippbanken'), read('data/scene-rooms.json', 'Rumsregistret')]);
// The 360-degree rooms: every room of the register.
const {rooms: panoramas, problems: roomProblems} = readRegister(register);
type Clip = {id: string; video: string};
const clips: Clip[] = Object.entries((bank.media ?? {}) as Record<string, {video?: string | null}>).filter(([, m]) => typeof m.video === 'string').map(([id, m]) => ({id, video: m.video!})).sort((a, b) => a.id.localeCompare(b.id));
// Rounds through the clip bank. The bank's own rule cuts each film (resolveRound): a deal stops on the frame its return was
// generated from, so the hand does not lift and jump back at the join. Each step plays the first dealer's main take (no take is
// locked), and a round with a step that cannot be played is left out.
const graph = buildGraph(bank), deal: Step = {from: 'READY', to: 'P4.C1'};
const round = (label: string, steps: Step[]): {label: string; parts: Part[]} => { const segments = resolveRound(graph, steps); return {label, parts: segments.every(s => s.video) ? segments.map(s => ({path: s.video!, start: s.start, end: s.end})) : []}; };
const rounds = [round('Runda P4: giv → retur till vila', [deal, {from: 'P4.C1', to: 'IDLE'}]), round('Runda P4: giv → retur till redo', [deal, {from: 'P4.C1', to: 'READY'}]),
  round('Runda P4: vila → redo → giv → vila', [{from: 'IDLE', to: 'READY'}, deal, {from: 'P4.C1', to: 'IDLE'}])].filter(r => r.parts.length);
// A film that is not 30 frames a second says so in its record (Paow's takes are 24/s); played at 30 its card track would run ahead.
const fpsOf = (id: string): {fps?: number} => { const fps = (bank.motions?.[id] as {source?: {fps?: unknown}} | undefined)?.source?.fps; return typeof fps === 'number' && fps > 0 && fps !== 30 ? {fps} : {}; };
// A lab trial of a film's lightning (Part.effect, src/scene3d-film.ts): ?blixt=<room id>,<seconds into the film>,<seconds it lasts> lays it on every film played here.
const flash = (() => { const [room, at, seconds] = (query.get('blixt') ?? '').split(','); return room ? {effect: {kind: 'room-flash' as const, room, at: Number(at) || 1, seconds: Number(seconds) || 1, mono: true}} : {}; })();
const partsOf = (choice: string): Part[] => (rounds[Number(choice.slice(6))]?.parts ?? [{path: clips.find(c => c.id === choice)!.video, ...fpsOf(choice)}]).map(part => ({...part, ...flash}));
// Without a film in the bank the table stands without a dealer: the room, the table, its shoe and its box (liveProps, below).
const first = clips.find(c => c.id === query.get('clip'))?.id ?? (rounds.length ? 'round:0' : clips[0]?.id ?? null);
const missing = new Set<RoomId>(), setters: Partial<Record<keyof SceneState, (value: never) => void>> = {};
const scene = createScene(canvas, stage, {contract, plan: placements.plan ?? placements, urls: {plate: 'assets/scene/room.png', panorama: 'assets/scene/panorama-vegas.jpg', la: 'assets/scene/panorama-la.jpg', skog: 'assets/scene/panorama-skog.jpg'}, rooms: panoramas, onChange: () => { sync(); hud(); void followTrack(); }, onMissingRoom: room => { missing.add(room); hud(); }});
const state = scene.state;
for (const [key, value] of query) if (key in DEFAULTS) { const k = key as keyof SceneState, base = DEFAULTS[k]; (state as Record<string, unknown>)[k] = typeof base === 'number' ? Number(value) : typeof base === 'boolean' ? value === '1' : value; }
if (bare) state.format = 'fill';

// ---- card track of the clip on screen: focus can follow the card ---------------------------------
// gripTracks: a trial of another way to place the card. A clip that has a second track beside its own (card-track-grip.json, the
// same format, made from where the hand holds the card) is played with that one; a clip without it keeps its own track.
// printTracks (?tryck=matt): with the matte (cardMethod 'matte') the face print is laid by the quads of card-track-matt.json where
// a clip has that file (the trial's quads, line-fitted to the film card's outline and smoothed over the clip), else by the track's.
const tracks = new Map<string, CardTrack | null>(); let trackedPath = '', gripTracks = query.get('spar') === 'grepp', printTracks = query.get('tryck') === 'matt';
async function followTrack() {
  const path = scene.players.path; if (path === trackedPath) return; trackedPath = path;
  const id = /^assets\/motions\/([a-z0-9-]+)\/source\.mp4$/.exec(path)?.[1];
  scene.setTrack(id ? tracks.get(id) ?? null : null); if (!id || tracks.has(id)) return; // never the previous clip's track on this clip's frames
  const json = (url: string) => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null), track = gripTracks && await json(`assets/tracking/${id}/card-track-grip.json`) || await json(`assets/tracking/${id}/card-track.json`);
  if (track && printTracks) (track as {print?: unknown}).print = (await json(`assets/tracking/${id}/card-track-matt.json`))?.frames ?? null;
  // the clip bank's frames where the card is drawn in front of the hand (card-overlay.ts overridesOf reads them off the track)
  const overrides = Object.values((bank.media ?? {}) as Record<string, {video?: string | null; overrides?: string | null}>).find(m => m.video === path && m.overrides)?.overrides;
  if (track && overrides) track.cardInFront = (await json(overrides))?.cardInFront ?? [];
  tracks.set(id, track);
  if (scene.players.path === path) { scene.setTrack(tracks.get(id) ?? null); hud(); }
}

// ---- heads-up line ---------------------------------------------------------------------------------
const decimal = (v: number, digits = 2) => v.toFixed(digits).replace('.', ',');
function hud() {
  const s = scene.status(), chip = (text: string, tone = '') => el('span', {className: `chip ${tone}`, textContent: text}), id = /motions\/([^/]+)\//.exec(scene.players.path)?.[1] ?? 'läser film…';
  hudBox.replaceChildren(...(first ? [chip(id)] : []),
    ...(s.view === 'moved' ? [chip('Kameran är flyttad: filmen stämmer inte längre', 'warn')] : []),
    ...(s.focus ? [chip(`Skärpan ligger på ${s.focus.what}${Number.isFinite(s.focus.distance) ? ` · ${decimal(s.focus.distance)} m` : ''}${first && (state.focus === 'card' || state.focus === 'follow') && !s.focus.tracked ? ' · klippet saknar kortspårning' : ''}`)] : []),
    ...(s.cards.error ? [chip('Renderade kort kunde inte läsas in: ' + s.cards.error, 'warn')] : state.cards && s.cards.loading ? [chip('Läser in kortritaren…')] : first && state.cards && !s.cards.tracked ? [chip('Klippet saknar kortspårning: filmens färgyta visas', 'warn')] : []),
    ...(missing.has(state.room) ? [chip('Miljöns bild saknas på servern', 'warn')] : []),
    ...(roomProblems.length ? [chip(`Rumsregistret utelämnar: ${roomProblems.join('; ')}`, 'warn')] : []));
}

// ---- control panel ---------------------------------------------------------------------------------
function sync() {
  for (const [key, set] of Object.entries(setters)) (set as (v: unknown) => void)(state[key as keyof SceneState]); const play = document.getElementById('play'); if (play) play.textContent = scene.players.paused ? 'Spela' : 'Pausa'; }
function build() {
  const group = (title: string, ...kids: Node[]) => panel.append(el('fieldset', {}, el('legend', {textContent: title}), ...kids));
  const slider = (label: string, key: keyof SceneState, min: number, max: number, step: number, unit = '', then: () => void = () => scene.apply()) => {
    const out = el('output'), input = el('input', {type: 'range', min: String(min), max: String(max), step: String(step)}), show = (v: number) => `${decimal(v, step < 0.01 ? 3 : step < 1 ? 2 : 0)}${unit}`;
    input.addEventListener('input', () => { (state as Record<string, unknown>)[key] = Number(input.value); out.textContent = show(Number(input.value)); then(); });
    setters[key] = ((v: number) => { input.value = String(v); out.textContent = show(v); }) as never; return el('label', {className: 'row'}, el('span', {textContent: label}), input, out);
  };
  const check = (label: string, key: keyof SceneState) => { const input = el('input', {type: 'checkbox'}); input.addEventListener('change', () => scene.set({[key]: input.checked}));
    setters[key] = ((v: boolean) => { input.checked = v; }) as never; return el('label', {className: 'check'}, input, el('span', {textContent: label})); };
  const choice = <K extends keyof SceneState>(key: K, options: [SceneState[K], string][], then: (value: SceneState[K]) => void = value => scene.set({[key]: value} as Partial<SceneState>), rows = false) => {
    const box = el('div', {className: rows ? 'seg rows' : 'seg'}), buttons = options.map(([value, text]) => { const b = el('button', {type: 'button', textContent: text}); b.addEventListener('click', () => then(value)); box.append(b); return [value, b] as const; });
    setters[key] = ((v: SceneState[K]) => buttons.forEach(([value, b]) => b.setAttribute('aria-pressed', String(value === v)))) as never; return box;
  };
  const button = (text: string, onclick: () => void, id = '') => el('button', {type: 'button', textContent: text, onclick, id});
  const live = () => hud();

  // The change of room: a cut, or the shimmer. The state holds a word, so the checkbox has a wiring of its own.
  const shimmerBox = el('input', {type: 'checkbox'}), shimmer = el('label', {className: 'check'}, shimmerBox, el('span', {textContent: 'Skimmer vid miljöbyte'}));
  shimmerBox.addEventListener('change', () => scene.set({roomShift: shimmerBox.checked ? 'shimmer' : 'cut'})); setters.roomShift = ((v: SceneState['roomShift']) => { shimmerBox.checked = v === 'shimmer'; }) as never;

  // Each room with the blur that suits it: a 360-degree room's from its entry in the register.
  const blurOf = (room: RoomId) => panoramas.find(r => r.id === room)?.blur ?? ({salong: 11, hall: 11, kuliss: 9, plat: 8} as Record<string, number>)[room] ?? 11;
  group('Miljö', choice('room', [['salong', '3D-salong'], ...panoramas.map(r => [r.id, r.label] as [RoomId, string]), ['hall', 'Spelhall'], ['kuliss', 'Kuliss'], ['plat', 'V6-plåt']], room => scene.set({room, blur: blurOf(room)}), true),
    slider('Oskärpa längst bort', 'blur', 0, 30, 0.5, ' px', live), check('Djuposkärpa', 'depthBlur'), slider('Full oskärpa efter', 'dofRange', 0.5, 12, 0.1, ' m', live),
    shimmer, slider('Skimrets längd', 'roomShiftSeconds', 1, 5, 0.1, ' s', live));
  const logo = el('input', {type: 'text', value: state.logo, maxLength: 28}); logo.addEventListener('input', () => scene.set({logo: logo.value})); setters.logo = ((v: string) => { if (document.activeElement !== logo) logo.value = v; }) as never;
  // The felt's marks: one box per kind, all held by the state's one word (scene3d-table.ts feltMarks).
  const MARK_NAMES: Record<FeltMark, string> = {trim: 'Dealerkantens list', arc: 'Bågen', text: 'BLACKJACK PAYS 3 TO 2', logo: 'Loggan', boxes: 'Kortrutor', rings: 'Insatsringar', numbers: 'Platsnummer'};
  const marks = FELT_MARKS.map(mark => { const input = el('input', {type: 'checkbox'});
    input.addEventListener('change', () => { const now = feltMarks(state.marks); if (input.checked) now.add(mark); else now.delete(mark); scene.set({marks: marksText(now)}); });
    return {mark, input, row: el('label', {className: 'check'}, input, el('span', {textContent: MARK_NAMES[mark]}))}; });
  setters.marks = ((v: string) => { const now = feltMarks(v); for (const m of marks) m.input.checked = now.has(m.mark); }) as never;
  // the table's size rebuilds the table, a moment after the slider rests
  let sizeTimer = 0; const tableSize = slider('Bordets storlek', 'tableSize', TABLE_SIZE.min, TABLE_SIZE.max, 0.05, '×', () => { clearTimeout(sizeTimer); sizeTimer = window.setTimeout(() => scene.rebuild(), 120); });
  group('Bord', choice('felt', [['green', 'Grön'], ['blue', 'Blå'], ['vin', 'Vinröd'], ['svart', 'Svart']]),
    el('label', {className: 'row two'}, el('span', {textContent: 'Duk'}), choice('cloth', [['print', 'Kodens filt'], ['v6', 'V6-duken'], ...(Object.keys(RUNWAY_CLOTHS) as RunwayCloth[]).map(id => [id, RUNWAY_CLOTHS[id].name] as [RunwayCloth, string])])),
    el('label', {className: 'row two'}, el('span', {textContent: 'Yta'}), choice('surface', [['painted', 'Målad'], ['photo', 'Fotomaterial'], ...(Object.keys(NATURES) as Nature[]).map(id => [id, NATURES[id].name] as [Nature, string])])),
    el('label', {className: 'row two'}, el('span', {textContent: 'Underrede'}), choice('base', [['column', 'Pelare'], ['legs', 'Två ben']])),
    tableSize, el('label', {className: 'row two'}, el('span', {textContent: 'Logotext'}), logo),
    ...marks.map(m => m.row), el('div', {className: 'btns'}, button('Alla markeringar', () => scene.set({marks: 'all'})), button('Inga', () => scene.set({marks: 'none'}))),
    check('Mugghållare i relingen', 'cups'), check('Hylla vid dealerns högra sida', 'shelf'));
  group('Ljus', slider('Ljus i rummet', 'exposure', 0.3, 2, 0.05, '', live), slider('Rummets ljus på bordet', 'roomLight', 0, 2.5, 0.05, '', live), slider('Lampa över dealern', 'lamp', 0, 1, 0.05),
    slider('Dealerns ljusstyrka', 'filmBright', 0.6, 1.4, 0.01), slider('Dealerns värme', 'filmWarm', -0.2, 0.2, 0.005), slider('Rummets ljus runt dealern', 'wrap', 0, 1.5, 0.05, '', live), slider('Rummets ljus på dealern', 'dealerRoom', 0, 1, 0.05, '', live),
    check('Jämna filmernas färg', 'filmEven'), slider('Ren kant runt dealern', 'edgeClean', 0, 1, 0.05, '', live),
    check('Fläktskugga', 'fan'), slider('Fläktens styrka', 'fanStrength', 0, 0.4, 0.01, '', live), slider('Sekunder per blad', 'fanPeriod', 2, 12, 0.5, ' s', live));
  const pick = (key: 'cardRank' | 'cardSuit', options: [string, string][]) => { const s = el('select'); s.append(...options.map(([value, text]) => el('option', {value, textContent: text}))); s.addEventListener('change', () => scene.set({[key]: s.value})); setters[key] = ((v: string) => { s.value = v; }) as never; return s; };
  const grip = el('input', {type: 'checkbox'}); grip.checked = gripTracks; grip.addEventListener('change', () => { gripTracks = grip.checked; tracks.clear(); trackedPath = ''; });
  const printBox = el('input', {type: 'checkbox'}); printBox.checked = printTracks; printBox.addEventListener('change', () => { printTracks = printBox.checked; tracks.clear(); trackedPath = ''; });
  group('Kort', check('Ritade kort', 'cards'), choice('cardMethod', [['scene', 'I scenen'], ['film', 'I filmrutan'], ['matte', 'Filmens matt']]),
    el('label', {className: 'row two'}, el('span', {textContent: 'Kortet i handen'}), choice('cardHand', [['film', 'Filmens storlek'], ['standard', 'Standard']])),
    slider('Kortens storlek', 'cardScale', 0.8, 2, 0.05, '×', live), slider('Kortens form', 'cardTaper', 0.8, 0.96, 0.01, '', live),
    el('div', {className: 'seg'}, pick('cardRank', ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(r => [r, r])), pick('cardSuit', [['spades', 'Spader'], ['hearts', 'Hjärter'], ['diamonds', 'Ruter'], ['clubs', 'Klöver']])),
    el('label', {className: 'check'}, grip, el('span', {textContent: 'Kortspår ur greppet'})), el('label', {className: 'check'}, printBox, el('span', {textContent: 'Matt efter linjepassat spår'})));
  group('Rörelser i rummet', check('Klocka', 'clock'), slider('Damm i luften', 'dust', 0, 1, 0.01, '', live),
    check('Ljusskifte', 'flicker'), slider('Ungefär var', 'flickerEvery', 4, 90, 1, ' s', live), slider('Skiftets djup', 'flickerStrength', 0, 1, 0.01, '', live),
    el('div', {className: 'btns'}, button('Alla tre på', () => scene.set({clock: true, dust: 0.7, flicker: true})), button('Alla tre av', () => scene.set({clock: false, dust: 0, flicker: false}))),
    check('Rörelse i rummet', 'roomLife'), slider('Rök över bordet', 'smoke', 0, 1, 0.05, '', live), slider('Liv i överkroppen', 'dealerLife', 0, 2, 0.05, '', live), slider('Filmernas tempo', 'filmTempo', 1, 2, 0.05, ' ×', live));
  group('Fokus', choice('focus', [['off', 'Av'], ['dealer', 'Dealern'], ['follow', 'Följ given'], ['card', 'Kortet'], ['manual', 'Eget']]),
    slider('Eget avstånd', 'focusDistance', 0.3, 12, 0.01, ' m', live), slider('Skärpedjup', 'tolerance', 0, 0.8, 0.01, '', live));
  group('Kamera', choice('mode', [['look', 'Titta runt'], ['lean', 'Luta / flytta']]), slider('Vrid sidled', 'yaw', -60, 60, 0.5, '°', live), slider('Vrid höjdled', 'pitch', -35, 25, 0.5, '°', live), slider('Zoom', 'zoom', 0.45, 2.5, 0.01, '×', live),
    slider('Flytta sidled', 'dx', -0.9, 0.9, 0.005, ' m', live), slider('Flytta höjd', 'dy', -0.3, 0.5, 0.005, ' m', live), slider('Flytta djup', 'dz', -0.5, 1.6, 0.005, ' m', live),
    check('Håll blicken på dealern', 'aim'), check('Gunga kameran', 'sway'),
    el('div', {className: 'btns'}, button('Hemvy', () => scene.home()), button('Mobilvy', () => { scene.home(); scene.set({format: 'mob', pitch: -9, zoom: 1}); }), button('Hela bordet', () => { scene.home(); scene.set({mode: 'lean', dz: 1.14, dy: 0.26, pitch: -5.5, zoom: 0.9}); }), button('Grannstol', () => { scene.home(); scene.set({mode: 'lean', dx: 0.55}); })));
  group('Format', choice('format', [['desk', 'Dator 1728×972'], ['mob', 'Mobil 9:16'], ['fill', 'Fyll fönstret']]));
  if (!first) return;
  const select = el('select'); select.append(...rounds.map((r, i) => el('option', {value: `round:${i}`, textContent: r.label})), ...clips.map(c => el('option', {value: c.id, textContent: c.id}))); select.value = first;
  select.addEventListener('change', () => { scene.players.toggle(false); void scene.players.load(partsOf(select.value)); });
  group('Film', select, el('div', {className: 'btns'}, button('Pausa', () => scene.players.toggle(), 'play'), button('−1 ruta', () => void scene.players.step(-1)), button('+1 ruta', () => void scene.players.step(1))),
    check('Vik filmen mot bordet', 'fold'), check('Hjälplinjer', 'guides'),
    slider('Skuggor', 'shadow', 0, 1.6, 0.05), slider('Nyckel låg', 'keyLo', 0, 0.5, 0.01), slider('Nyckel hög', 'keyHi', 0.5, 1.2, 0.01),
    slider('Skugga ovanför bordskanten', 'shadowAbove', 0, 1, 0.05));
}

// The live table has no tray (LIVE.tray): its clear shoe and discard box are drawn from its measures (src/scene3d-props.ts liveProps).
void import('./scene3d-props.ts').then(m => { scene.addProp(m.liveProps(scene)); }).catch(() => {});

// ---- mouse and keyboard ------------------------------------------------------------------------------
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
let drag: {x: number; y: number; from: SceneState} | null = null;
canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, from: {...state}}; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, perPixel = 45 / canvas.clientHeight;
  if (state.mode === 'look') { state.yaw = clamp(drag.from.yaw + dx * perPixel, -60, 60); state.pitch = clamp(drag.from.pitch + dy * perPixel, -35, 25); }
  else { state.dx = clamp(drag.from.dx - dx * 0.0016, -0.9, 0.9); state.dy = clamp(drag.from.dy + dy * 0.0016, -0.3, 0.5); }
  sync(); hud(); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); state.zoom = clamp(state.zoom * Math.exp(-e.deltaY * 0.0012), 0.45, 2.5); sync(); hud(); }, {passive: false});
canvas.addEventListener('dblclick', () => scene.home());
addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement && e.target.type === 'text' || e.target instanceof HTMLSelectElement) return;
  if (e.code === 'Space') { e.preventDefault(); scene.players.toggle(); } else if (e.code === 'ArrowRight') void scene.players.step(1); else if (e.code === 'ArrowLeft') void scene.players.step(-1); });
new ResizeObserver(() => scene.resize()).observe(stage);

// ---- start ---------------------------------------------------------------------------------------------
if (!bare) build();
scene.rebuild(); scene.start();
const ready = first ? scene.players.load(partsOf(first)).then(() => true, error => fail((error as Error).message)) : Promise.resolve(true);
// For the proof recorder, for debugging from the console, and for the studio's view Scenen, which reads the look shown here
// (the state and the scene's defaults) to save it.
Object.assign(window, {scene3d: {scene, ready, clips, rounds, defaults: DEFAULTS}});
