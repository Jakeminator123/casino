// Page code of index.html: reads the room register, builds the control panel and wires mouse and keyboard to the
// scene. Everything is read only; nothing here saves anything. The group Dealer, first in the panel, puts a dealer at the
// table: a person or a doll with cut-out clips on this computer (GET /api/klipp, studion/server/klipp-routes.ts), and one of
// its sequences, played as one film by the scene's queue (film.ts createPlayers); with none chosen the table stands without
// a dealer. The address can name both (dealer, sekvens: nycklar.ts PAGE_WORDS). Under it the control pad (kontrollplatta.ts)
// plays a path keyed in through the dealer's anchors as a sequence of its own. The light measured on the dealer who plays
// (dealerns-ljus.json, written by scenen/dealerns-ljus.ts) is given to the scene, which lays it on the room with the key
// roomFromDealer (Rummet efter dealern); it is read the first time that key is on with a dealer chosen.
import {createScene, DEFAULTS, type SceneState} from './scen.ts';
import {readRegister, type RoomId} from './rum.ts';
import {FELT_MARKS, NATURES, RUNWAY_CLOTHS, SCANS, TABLE_SIZE, feltMarks, marksText, type FeltMark, type Nature, type RunwayCloth, type ScanSurface} from './bord.ts';
import {HORIZON_LIMIT, SCENE_KEYS, inUse, readDealer, readQuery} from './nycklar.ts';
import {readDealerLight, type FilmProblem} from './film.ts';
import type {Dealer, Sekvens} from '../studion/server/klipp-routes.ts';

const query = new URLSearchParams(location.search), bare = query.get('ui') === '0';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids); return n; };
const $ = (id: string) => document.getElementById(id)!;
const panel = $('panel'), hudBox = $('hud'), canvas = $('view') as HTMLCanvasElement, stage = $('stage');
if (bare) document.body.classList.add('noui');
const fail = (message: string) => { panel.append(el('p', {className: 'error', textContent: message})); hudBox.replaceChildren(el('span', {className: 'chip warn', textContent: message})); throw Error(message); };
const read = async (url: string, what: string) => { const res = await fetch(url).catch(() => null); if (!res?.ok) fail(`${what} kunde inte läsas (${url}). Sidan gissar inga värden.`); return res!.json(); };

// The 360-degree rooms: every room of the register, and the built rooms' light, which the dealer takes there (dealerRoom).
const {rooms: panoramas, problems: roomProblems, builtLight, builtGlow, builtHorizon} = readRegister(await read('rum.json', 'Rumsregistret'));
const missing = new Set<RoomId>(), setters: Partial<Record<keyof SceneState, (value: never) => void>> = {}, controls: Partial<Record<keyof SceneState, HTMLElement>> = {};
// What the page could not show, said in the heads-up line: a picture of the table (its file), and the shoe and box (why).
const missingPictures = new Set<string>(); let propsFailed = '';
// The dealer (group Dealer): every dealer with a sequence from the scene's camera, null until the list is read (false when it
// cannot be); the one chosen and its sequence; for each clip of it that is played, its place in the sequence (the clips whose
// file is missing are left out); what the queue said about a clip (by its address); what the address named that is not there.
// The scene's film camera is the live table's, which the clips name plats4 (standarden/kameror.ts): a sequence from another
// camera would not stand where the table is, and is not offered.
const SCENE_CAMERA = 'plats4';
let dealers: Dealer[] | null | false = null, dealer: Dealer | null = null, sequence: Sekvens | null = null, played: number[] = [];
// the group's box in the panel and its play button (renderDealer), null in the bare picture (ui=0)
let dealerBox: HTMLElement | null = null, playButton: HTMLButtonElement | null = null;
const filmProblems = new Map<string, FilmProblem>(), fromDealer = readDealer(query);
// The measured light of the dealers (dealerns-ljus.json, as it lies): null until it is asked for, false when it cannot be read.
let lights: unknown = null, lightsAsked = false;
// The look in the address (nycklar.ts readQuery): a value that does not fit its key is left out and said in the heads-up line.
const fromAddress = readQuery(query, DEFAULTS);
// The room, the table, its shoe and its box (liveProps, below), and the dealer's film when one is chosen (group Dealer).
const scene = createScene(canvas, stage, {urls: {panorama: 'media/panorama-vegas.jpg', la: 'media/panorama-la.jpg', skog: 'media/panorama-skog.jpg'}, rooms: panoramas, builtLight, builtGlow, builtHorizon, onChange: () => { sync(); hud(); },
  onMissingRoom: room => { missing.add(room); hud(); }, onMissingPicture: file => { missingPictures.add(file); hud(); },
  onFilmProblem: (path, problem) => { filmProblems.set(path, problem); hud(); }});
const state = scene.state;
Object.assign(state, fromAddress.state);
if (bare) state.format = 'fill';

// ---- heads-up line ---------------------------------------------------------------------------------
const decimal = (v: number, digits = 2) => v.toFixed(digits).replace('.', ',');
/** Clips of the sequence by number, in words: "Klipp 3", "Klipp 3 och 7", "Klipp 3, 5 och 7". */
const clipNumbers = (numbers: number[]) => `Klipp ${numbers.length > 1 ? `${numbers.slice(0, -1).join(', ')} och ${numbers.at(-1)}` : numbers[0]}`;
/** The dealer's chips: what is on screen (its words and notation), and what of the sequence cannot be shown, and why. */
function dealerChips(chip: (text: string, tone?: string) => HTMLElement): HTMLElement[] {
  if (dealers === false) return [chip('Dealrarna kunde inte läsas', 'warn')];
  if (!sequence) return [];
  const all = sequence.delar, of = all.length, out: HTMLElement[] = [], players = scene.players;
  const numbersWhere = (test: (i: number) => boolean) => all.map((_, i) => i).filter(test).map(i => i + 1);
  const on = players.count ? played[players.index] : undefined;
  if (on !== undefined && players.path) out.push(chip(`${all[on].rad}${players.paused ? ' · pausad' : ''}`, 'ok'));
  const missingFiles = numbersWhere(i => !all[i].finns), refused = numbersWhere(i => filmProblems.get(all[i].src) === 'spelas inte'), shape = numbersWhere(i => filmProblems.get(all[i].src) === 'bildform');
  if (missingFiles.length) out.push(chip(`${clipNumbers(missingFiles)} av ${of} saknas på datorn`, 'warn'));
  if (refused.length) out.push(chip(`${clipNumbers(refused)} av ${of} kan inte spelas`, 'warn'));
  if (shape.length) out.push(chip(`${clipNumbers(shape)} av ${of} har en annan bildform än kameran`, 'warn'));
  if (sequence.fel.length) out.push(chip(`${sequence.vag ? 'Vägen' : 'Spellistan'}: ${sequence.fel.join('; ')}`, 'warn'));
  const away = numbersWhere(i => all[i].bort);
  if (away.length) out.push(chip(`${clipNumbers(away)} av ${of} är bortvalda och spelas inte`, 'warn'));
  const old = all.filter(d => d.gammal).length;
  if (old) out.push(chip(`${old} av ${of} klipp filmade efter en äldre version av rörelsen (alla spelas)`));
  if (of && new Set([...missingFiles, ...refused, ...away]).size >= of) out.push(chip('Inget klipp i sekvensen kan spelas', 'warn'));
  return out;
}
function hud() {
  const s = scene.status(), chip = (text: string, tone = '') => el('span', {className: `chip ${tone}`, textContent: text});
  if (playButton) playButton.textContent = scene.players.paused ? 'Spela' : 'Pausa';
  hudBox.replaceChildren(
    ...dealerChips(chip),
    ...(s.view === 'moved' ? [chip('Kameran är flyttad: filmen stämmer inte längre', 'warn')] : []),
    ...(s.focus ? [chip(`Skärpan ligger på ${s.focus.what}${Number.isFinite(s.focus.distance) ? ` · ${decimal(s.focus.distance)} m` : ''}`)] : []),
    ...(missing.has(state.room) ? [chip('Miljöns bild saknas på servern', 'warn')] : []),
    ...(missingPictures.size ? [chip(`Bordets bild saknas på servern: ${[...missingPictures].join(', ')}`, 'warn')] : []),
    ...(propsFailed ? [chip(`Skon och lådan kunde inte ritas: ${propsFailed}`, 'warn')] : []),
    ...(roomProblems.length ? [chip(`Rumsregistret utelämnar: ${roomProblems.join('; ')}`, 'warn')] : []),
    ...(fromAddress.errors.length + fromDealer.errors.length ? [chip(`Adressen utelämnar: ${[...fromAddress.errors, ...fromDealer.errors].join('; ')}`, 'warn')] : []),
    ...lightChips(chip));
}
/** What keeps the room from taking the dealer's light while its key is on: the measurement cannot be read, or this dealer is not measured. */
function lightChips(chip: (text: string, tone?: string) => HTMLElement): HTMLElement[] {
  if (!(state.roomFromDealer > 0) || !dealer || !sequence) return [];
  if (lights === false) return [chip('Dealerns ljus kunde inte läsas: rummet ändras inte', 'warn')];
  return lights !== null && !readDealerLight(lights, dealer.vem, sequence.kamera) ? [chip(`${dealer.namn}${/[sxz]$/.test(dealer.namn) ? '' : 's'} ljus är inte mätt: rummet ändras inte`)] : [];
}

// ---- the dealer -------------------------------------------------------------------------------------------------------
// A dealer and one of its sequences at the table, or none (null, null): its clips whose file is there, each from its first
// frame after a join (start), at its own rate or the sequence's (a sequence that does not say its rate is played at 24, the
// rate of the films, and the heads-up line says the rate is missing). A sequence chosen starts playing. A path keyed in on
// the control pad (kontrollplatta.ts) comes here as a sequence too (vag).
function choose(next: Dealer | null, seq: Sekvens | null) {
  dealer = next; sequence = seq; filmProblems.clear();
  // (a clip he has chosen away in the film register is never played, also when an older playlist still lists it)
  const clips = seq ? seq.delar.map((d, i) => ({d, i})).filter(x => x.d.finns && !x.d.bort) : [];
  played = clips.map(x => x.i);
  const loading = scene.players.load(clips.map(({d}) => ({path: d.src, start: d.start, fps: d.fps ?? seq!.fps ?? 24})));
  if (seq) void loading.then(() => { if (sequence === seq && scene.players.paused) scene.players.toggle(false); });
  giveLight(); wantLight(); renderDealer(); hud();
}
// The dealer's measured light to the scene: the one who plays, from the sequence's camera, or none (no dealer, a doll, or a
// dealer the measurement does not have).
const giveLight = () => scene.setDealerLight(lights && dealer && sequence ? readDealerLight(lights, dealer.vem, sequence.kamera) : null);
/** The measurement is read once, the first time the key is on with a dealer chosen; a file that cannot be read is said in the heads-up line. */
function wantLight() {
  if (lightsAsked || !(state.roomFromDealer > 0) || !dealer) return;
  lightsAsked = true;
  void fetch('dealerns-ljus.json').then(r => r.ok ? r.json() : Promise.reject(Error(String(r.status)))).then((json: unknown) => { lights = json; }, () => { lights = false; }).then(() => { giveLight(); hud(); });
}
/** The sequences of a dealer the scene can play: those from its camera. */
const playable = (d: Dealer) => d.sekvenser.filter(s => s.kamera === SCENE_CAMERA);
function renderDealer() {
  if (!dealerBox) return;
  playButton = null;
  if (dealers === null || dealers === false) { dealerBox.replaceChildren(); return; }
  if (!dealers.length) { dealerBox.replaceChildren(el('p', {className: 'dim', textContent: 'Inga utskurna klipp på datorn'})); return; }
  const pick = (options: [string, () => void, boolean][], rows: string) => { const box = el('div', {className: `seg ${rows}`});
    for (const [text, then, on] of options) { const b = el('button', {type: 'button', textContent: text}); b.setAttribute('aria-pressed', String(on)); b.addEventListener('click', then); box.append(b); } return box; };
  const kids: Node[] = [pick([['Ingen', () => choose(null, null), !dealer], ...dealers.map(d => [d.namn, () => choose(d, playable(d)[0] ?? null), dealer?.vem === d.vem] as [string, () => void, boolean])], 'rows')];
  const seqs = dealer ? playable(dealer) : [];
  if (seqs.length > 1) kids.push(el('div', {className: 'stack', role: 'group', ariaLabel: 'Sekvens'}, el('span', {textContent: 'Sekvens'}),
    pick(seqs.map(s => [s.namn ?? 'Utan namn', () => choose(dealer, s), sequence?.id === s.id] as [string, () => void, boolean]), 'rows')));
  if (sequence) { playButton = el('button', {type: 'button', textContent: scene.players.paused ? 'Spela' : 'Pausa', onclick: () => scene.players.toggle()});
    kids.push(el('div', {className: 'btns'}, playButton, el('button', {type: 'button', textContent: 'Från början', onclick: () => { void scene.players.restart(); }}))); }
  dealerBox.replaceChildren(...kids);
}
// The list of dealers, read once; then the dealer and sequence the address names (nycklar.ts readDealer), a sequence alone
// from whichever dealer has it. The page stands without it: a list that cannot be read is said in the heads-up line.
void fetch('/api/klipp').then(r => r.ok ? r.json() : Promise.reject(Error(String(r.status)))).then((list: {dealrar?: Dealer[]}) => {
  dealers = (Array.isArray(list?.dealrar) ? list.dealrar : []).filter(d => playable(d).length);
  const {dealer: vem, sekvens: id} = fromDealer;
  const named = vem ? dealers.find(d => d.vem === vem) ?? null : id ? dealers.find(d => playable(d).some(s => s.id === id)) ?? null : null;
  if (vem && !named) fromDealer.errors.push(`dealer ”${vem}” har inga klipp på datorn`);
  const seq = named ? (id ? playable(named).find(s => s.id === id) ?? null : playable(named)[0] ?? null) : null;
  if (id && !seq) fromDealer.errors.push(`sekvens ”${id}” finns inte${named ? ` hos ${named.namn}` : ''}`);
  if (named && seq) choose(named, seq); else { renderDealer(); hud(); }
}).catch(() => { dealers = false; renderDealer(); hud(); });

// ---- control panel ---------------------------------------------------------------------------------
// A control whose key does nothing in this state rests (nycklar.ts needs and inUse: the felt's colour under a Runway
// cloth, whose picture carries its own colour): greyed and not clickable, with the register's own words as its hint.
// Before, the button lit up and the choice was kept, but nothing on the table changed.
function sync() { for (const [key, set] of Object.entries(setters)) (set as (v: unknown) => void)(state[key as keyof SceneState]);
  for (const s of SCENE_KEYS) { const row = controls[s.key]; if (!row || !s.needs) continue; const rests = !inUse(s, state as unknown as Record<string, unknown>);
    row.classList.toggle('rests', rests); row.title = rests ? s.help : ''; for (const c of row.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input,button')) c.disabled = rests; } }
function build() {
  const group = (title: string, ...kids: Node[]) => panel.append(el('fieldset', {}, el('legend', {textContent: title}), ...kids));
  const slider = (label: string, key: keyof SceneState, min: number, max: number, step: number, unit = '', then: () => void = () => scene.apply()) => {
    const out = el('output'), input = el('input', {type: 'range', min: String(min), max: String(max), step: String(step)}), show = (v: number) => `${decimal(v, step < 0.01 ? 3 : step < 1 ? 2 : 0)}${unit}`;
    input.addEventListener('input', () => { (state as Record<string, unknown>)[key] = Number(input.value); out.textContent = show(Number(input.value)); then(); });
    setters[key] = ((v: number) => { input.value = String(v); out.textContent = show(v); }) as never; return controls[key] = el('label', {className: 'row'}, el('span', {textContent: label}), input, out);
  };
  const check = (label: string, key: keyof SceneState) => { const input = el('input', {type: 'checkbox'}); input.addEventListener('change', () => scene.set({[key]: input.checked}));
    setters[key] = ((v: boolean) => { input.checked = v; }) as never; return controls[key] = el('label', {className: 'check'}, input, el('span', {textContent: label})); };
  const choice = <K extends keyof SceneState>(key: K, options: [SceneState[K], string][], then: (value: SceneState[K]) => void = value => scene.set({[key]: value} as Partial<SceneState>), rows = false) => {
    const box = el('div', {className: rows ? 'seg rows' : 'seg'}), buttons = options.map(([value, text]) => { const b = el('button', {type: 'button', textContent: text}); b.addEventListener('click', () => then(value)); box.append(b); return [value, b] as const; });
    setters[key] = ((v: SceneState[K]) => buttons.forEach(([value, b]) => b.setAttribute('aria-pressed', String(value === v)))) as never; return controls[key] = box;
  };
  const button = (text: string, onclick: () => void) => el('button', {type: 'button', textContent: text, onclick});
  const live = () => hud();

  // The change of room: a cut, or the shimmer. The state holds a word, so the checkbox has a wiring of its own.
  const shimmerBox = el('input', {type: 'checkbox'}), shimmer = el('label', {className: 'check'}, shimmerBox, el('span', {textContent: 'Skimmer vid miljöbyte'}));
  shimmerBox.addEventListener('change', () => scene.set({roomShift: shimmerBox.checked ? 'shimmer' : 'cut'})); setters.roomShift = ((v: SceneState['roomShift']) => { shimmerBox.checked = v === 'shimmer'; }) as never;

  // The dealer first: who stands at the table and which sequence plays (renderDealer fills it when the list is read).
  dealerBox = el('div'); group('Dealer', dealerBox); renderDealer();
  // Under it the control pad: a path keyed in through the dealer's anchors, played with a person's clips (kontrollplatta.ts).
  // Read by itself, so that the panel stands also when it cannot be.
  const padSlot = el('div'); panel.append(padSlot);
  void import('./kontrollplatta.ts').then(m => { padSlot.replaceWith(m.kontrollplatta({kamera: SCENE_CAMERA, vald: () => dealer?.vem ?? null,
    spela: (vem, namn, seq) => choose((dealers || []).find(d => d.vem === vem) ?? {vem, namn, docka: false, sekvenser: []}, seq)})); })
    .catch((error: unknown) => { console.error(error); padSlot.replaceWith(el('p', {className: 'dim', textContent: 'Kontrollplattan kunde inte läsas'})); });
  // Each room with the blur that suits it: a 360-degree room's from its entry in the register; the built rooms' is 11. And at its
  // own height: the key horizon is how far it is raised from the room's own (Room.horizon in rum.ts), so a new room starts at 0.
  const blurOf = (room: RoomId) => panoramas.find(r => r.id === room)?.blur ?? 11;
  group('Miljö', choice('room', [['salong', '3D-salong'], ...panoramas.map(r => [r.id, r.label] as [RoomId, string]), ['hall', 'Spelhall']], room => scene.set({room, blur: blurOf(room), horizon: 0}), true),
    slider('Bakgrundens höjd', 'horizon', -HORIZON_LIMIT, HORIZON_LIMIT, 0.5, '°', live),
    slider('Oskärpa längst bort', 'blur', 0, 30, 0.5, ' px', live), check('Djuposkärpa', 'depthBlur'), slider('Full oskärpa efter', 'dofRange', 0.5, 12, 0.1, ' m', live),
    shimmer, slider('Skimrets längd', 'roomShiftSeconds', 1, 5, 0.1, ' s', live));
  const logo = el('input', {type: 'text', value: state.logo, maxLength: 28}); logo.addEventListener('input', () => scene.set({logo: logo.value})); setters.logo = ((v: string) => { if (document.activeElement !== logo) logo.value = v; }) as never;
  // The felt's marks: one box per kind, all held by the state's one word (bord.ts feltMarks).
  const MARK_NAMES: Record<FeltMark, string> = {trim: 'Dealerkantens list', arc: 'Bågen', text: 'BLACKJACK PAYS 3 TO 2', logo: 'Loggan', rings: 'Insatsringar', numbers: 'Platsnummer'};
  const marks = FELT_MARKS.map(mark => { const input = el('input', {type: 'checkbox'});
    input.addEventListener('change', () => { const now = feltMarks(state.marks); if (input.checked) now.add(mark); else now.delete(mark); scene.set({marks: marksText(now)}); });
    return {mark, input, row: el('label', {className: 'check'}, input, el('span', {textContent: MARK_NAMES[mark]}))}; });
  setters.marks = ((v: string) => { const now = feltMarks(v); for (const m of marks) m.input.checked = now.has(m.mark); }) as never;
  // the table's size rebuilds the table, a moment after the slider rests
  let sizeTimer = 0; const tableSize = slider('Bordets storlek', 'tableSize', TABLE_SIZE.min, TABLE_SIZE.max, 0.05, '×', () => { clearTimeout(sizeTimer); sizeTimer = window.setTimeout(() => scene.rebuild(), 120); });
  group('Bord', choice('felt', [['green', 'Grön'], ['blue', 'Blå'], ['vin', 'Vinröd'], ['svart', 'Svart']]),
    // A row of buttons is a group named by its word, not a label: a click on a label's word would press its first button.
    el('div', {className: 'stack', role: 'group', ariaLabel: 'Duk'}, el('span', {textContent: 'Duk'}), choice('cloth', [['print', 'Kodens filt'], ...(Object.keys(RUNWAY_CLOTHS) as RunwayCloth[]).map(id => [id, RUNWAY_CLOTHS[id].name] as [RunwayCloth, string])], undefined, true)),
    el('div', {className: 'stack', role: 'group', ariaLabel: 'Yta'}, el('span', {textContent: 'Yta'}), choice('surface', [['painted', 'Målad'], ['photo', 'Fotomaterial'], ...(Object.keys(NATURES) as Nature[]).map(id => [id, NATURES[id].name] as [Nature, string]), ...(Object.keys(SCANS) as ScanSurface[]).map(id => [id, SCANS[id].name] as [ScanSurface, string])], undefined, true)),
    el('div', {className: 'row two', role: 'group', ariaLabel: 'Underrede'}, el('span', {textContent: 'Underrede'}), choice('base', [['column', 'Pelare'], ['legs', 'Två ben']])),
    tableSize, el('label', {className: 'row two'}, el('span', {textContent: 'Logotext'}), logo),
    ...marks.map(m => m.row), el('div', {className: 'btns'}, button('Alla markeringar', () => scene.set({marks: 'all'})), button('Inga', () => scene.set({marks: 'none'}))),
    check('Mugghållare i relingen', 'cups'),
    el('div', {className: 'stack', role: 'group', ariaLabel: 'Sko och låda'}, el('span', {textContent: 'Sko och låda'}), choice('shoe', [['verklig', 'Verklig'], ['docka', 'Dockans']])));
  group('Ljus', slider('Ljus i rummet', 'exposure', 0.3, 2, 0.05, '', live), slider('Rummets ljus på bordet', 'roomLight', 0, 2.5, 0.05, '', live), slider('Lampa över dealern', 'lamp', 0, 1, 0.05),
    slider('Dealerns ljusstyrka', 'filmBright', 0.6, 1.4, 0.01), slider('Dealerns värme', 'filmWarm', -0.2, 0.2, 0.005), slider('Rummets ljus runt dealern', 'wrap', 0, 1.5, 0.05, '', live), slider('Rummets ljus på dealern', 'dealerRoom', 0, 1, 0.05, '', live),
    slider('Rummet efter dealern', 'roomFromDealer', 0, 1, 0.05, '', () => { wantLight(); hud(); }),
    slider('Dealerns skugga på filten', 'shadow', 0, 1.6, 0.05),
    check('Fläktskugga', 'fan'), slider('Fläktens styrka', 'fanStrength', 0, 0.4, 0.01, '', live), slider('Sekunder per blad', 'fanPeriod', 2, 12, 0.5, ' s', live));
  group('Rörelser i rummet', check('Klocka', 'clock'), slider('Damm i luften', 'dust', 0, 1, 0.01, '', live),
    check('Ljusskifte', 'flicker'), slider('Ungefär var', 'flickerEvery', 4, 90, 1, ' s', live), slider('Skiftets djup', 'flickerStrength', 0, 1, 0.01, '', live),
    el('div', {className: 'btns'}, button('Alla tre på', () => scene.set({clock: true, dust: 0.7, flicker: true})), button('Alla tre av', () => scene.set({clock: false, dust: 0, flicker: false}))),
    check('Rörelse i rummet', 'roomLife'), slider('Rök över bordet', 'smoke', 0, 1, 0.05, '', live));
  group('Fokus', choice('focus', [['off', 'Av'], ['dealer', 'Dealern'], ['manual', 'Eget']]),
    slider('Eget avstånd', 'focusDistance', 0.3, 12, 0.01, ' m', live), slider('Skärpedjup', 'tolerance', 0, 0.8, 0.01, '', live));
  group('Kamera', choice('mode', [['look', 'Titta runt'], ['lean', 'Luta / flytta']]), slider('Vrid sidled', 'yaw', -60, 60, 0.5, '°', live), slider('Vrid höjdled', 'pitch', -35, 25, 0.5, '°', live), slider('Zoom', 'zoom', 0.45, 2.5, 0.01, '×', live),
    slider('Flytta sidled', 'dx', -0.9, 0.9, 0.005, ' m', live), slider('Flytta höjd', 'dy', -0.3, 0.5, 0.005, ' m', live), slider('Flytta djup', 'dz', -0.5, 1.6, 0.005, ' m', live),
    check('Håll blicken på dealern', 'aim'), check('Gunga kameran', 'sway'), check('Hjälplinjer', 'guides'),
    el('div', {className: 'btns'}, button('Hemvy', () => scene.home()), button('Mobilvy', () => { scene.home(); scene.set({format: 'mob', pitch: -9, zoom: 1}); }), button('Hela bordet', () => { scene.home(); scene.set({mode: 'lean', dz: 1.14, dy: 0.26, pitch: -5.5, zoom: 0.9}); }), button('Grannstol', () => { scene.home(); scene.set({mode: 'lean', dx: 0.55}); })));
  group('Format', choice('format', [['desk', 'Dator 1728×972'], ['mob', 'Mobil 9:16'], ['fill', 'Fyll fönstret']]));
}

// The live table has no tray (LIVE.tray): its clear shoe and discard box stand where its measures put them, in the look the key
// shoe names (sko-och-lada.ts liveProps). Read by itself, so that the table stands also when they cannot be drawn; then the
// heads-up line says why.
void import('./sko-och-lada.ts').then(m => { scene.addProp(m.liveProps(scene)); }).catch((error: unknown) => { propsFailed = (error as Error)?.message || String(error); console.error(error); hud(); });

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
// a film on screen (scene.players): space pauses it, the arrows step a frame
addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement && e.target.type === 'text' || e.target instanceof HTMLSelectElement) return;
  if (e.code === 'Space') { e.preventDefault(); scene.players.toggle(); } else if (e.code === 'ArrowRight') void scene.players.step(1); else if (e.code === 'ArrowLeft') void scene.players.step(-1); });
new ResizeObserver(() => scene.resize()).observe(stage);

// ---- start ---------------------------------------------------------------------------------------------
if (!bare) build();
scene.rebuild(); scene.start();
// For debugging from the console, and for the studio's view Scenen, which reads the look shown here (the state and the
// scene's defaults) to save it. dealer: the list read, and what is chosen.
Object.assign(window, {scene3d: {scene, defaults: DEFAULTS, dealer: {get list() { return dealers; }, get chosen() { return {dealer: dealer?.vem ?? null, sequence: sequence?.id ?? null, played}; }}}});
