// Klippen: skär fram klipp ur filmbibliotekets original efter filmregistret (filmen/bibliotek/<person>/<kamera>.json,
// lagret/filmregister.ts) till filmen/klipp/<person>/<kamera>/, och skriver en spellista som scenen spelar
// (<namn>.spellista.json, scenen/spellista.ts) först när alla dess delar finns. Klippen ligger utanför Git: de är räknade
// ur originalen och görs om.
//
//   node filmen/klipp.ts <person> <kamera> [id …]                       skär de klipprader som inte redan är skurna (utan id: alla)
//   node filmen/klipp.ts <person> <kamera> [id …] --variant <namn>      gör varianten (utskuren …) av dem
//   node filmen/klipp.ts <person> <kamera> [id …] --spellista <namn>    och skriver spellistan med dem, i den ordningen
//   node filmen/klipp.ts <person> <kamera> [id …] [--variant <namn>] --laget   gör ingenting: säger hur många som är
//                                                                       färdiga med en nyckel som duger och vad som skulle göras
//
// För den som spelar (scenen): forbered(person, kamera, ider, {variant}) gör det som saknas och säger vad som är klart och
// vad som inte gick och varför; spellista(person, kamera, namn, ider, {variant}) gör det och skriver sedan spellistan, bara
// om alla delar finns. Ingen av dem kastar för en enskild rad.
//
// Ett klipp görs i steg, och varje steg är en fil i mappen: snittet ur originalet, sedan radens eget efterarbete när
// registret säger ett (tom-slask: det som måste göras med originalets rutor för att just det klippet ska stämma), sedan
// varianten som den som anropar ber om för hela listan (utskuren: dealern med genomskinlighet för scenen). Filnamnet är
// radens id med snedstrecket som två bindestreck och stegen efter: <id>[.<radens efterarbete>-<version>][.<variant>-<version>]
// .<ändelse>, där ändelsen följer det sista steget (runda56-1191-1741--037-till-skon.mp4, beslut--01-peka.tom-slask-2.mp4,
// beslut--01-peka.tom-slask-2.utan-liggande-kort-3.utskuren-3.webm). Alla efterarbeten av efterarbete står i samma uppslag, EFTERARBETEN.
//
// Bredvid varje fil ligger dess nyckel, <fil>.nyckel, en rad JSON: vad filen är gjord av (originalets sha256, rutorna,
// bildtakten, stegen vid namn och version, och skärningens version SKARNING) och vad den blev (antalet rutor och bildens
// storlek). Säger nyckeln samma sak som registerraden i dag duger filen och lämnas orörd; annars görs den om. Ingen film
// avkodas för att pröva det, och originalet läses bara när något ska skäras.
//
// Skärningen är bildexakt på rutnummer: originalets rutor första till sista, båda med (två klipp i följd delar
// skarvrutan; scenen visar den en gång, scenen/spellista.ts skarvar). En kodning för alla klipp (KODNING). Ett klipp görs
// under lagrets lås för personen och kameran (lagret/write-lock.ts), ett i taget, till en tillfällig fil som byter namn när
// den är hel, och nyckeln skrivs sist: en avbruten fil har ingen nyckel och görs om.
// Kräver FFmpeg på datorn (FFMPEG och FFPROBE pekar ut programmen om de inte ligger i sökvägen). Test: filmen/tester/klipp.test.ts.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {mkdir, rename, rm, stat} from 'node:fs/promises';
import path from 'node:path';
import {liggandeKortTasBort, registretsFil, type Klipp, type Rad} from '../lagret/filmregister.ts';
import {StoreError, readTextOrNull, replaceFileSync, withLock} from '../lagret/write-lock.ts';

/** Repots rot: mappen ovanför den här filens (filmen/). */
const CASINO = path.resolve(import.meta.dirname, '..');
/** De skurna klippen, från repots rot: en mapp per person och kamera. */
export const KLIPP = 'filmen/klipp';
/** Skärningens version: höjs när kodningen eller sättet att skära ändras, så att varje klipp görs om. */
export const SKARNING = 1;
const FFMPEG = process.env.FFMPEG || 'ffmpeg', FFPROBE = process.env.FFPROBE || 'ffprobe';
/**
 * Kodningen, en för alla klipp (som filmen/efterarbete/utan-liggande-kort.py KODNING): H.264 High i yuv420p och BT.709 som
 * originalen, så att varje webbläsare spelar den; fast kvantisering 12, så att omkodningen ändrar så lite som möjligt
 * (originalen är kodade grövre); inga adaptiva val mellan rutor, så att samma ruta kodas lika i två klipp; och sista rutan
 * en nyckelruta som den första, så att skarvrutan blir samma bild i klippet före och klippet efter.
 */
export const KODNING = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-qp', '12', '-preset', 'medium',
  '-x264-params', 'aq-mode=0:mbtree=0:scenecut=0:ipratio=1', '-threads', '2',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an'];

/** En persons, en kameras och ett efterarbetes namn: små bokstäver, siffror och bindestreck (viktor-berg, plats4, utskuren). */
const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** En spellistas namn: som scenens filnamn (scenen/spellista.ts KLIPP_NAMN) utan ändelsen. */
const SPELLISTANS_NAMN = /^[a-z0-9][a-z0-9._-]*$/;

// ---- formen ------------------------------------------------------------------------------------------------------
/** Det en fil blev: antalet rutor och bildens storlek [bredd, höjd]. */
export type Matt = {rutor: number; bild: [number, number]};
/** Skär originalets rutor [första, sista] (båda med) bildexakt till ut, och säger vad det blev. Testet byter ut den. */
export type Skar = (fran: {original: string; rutor: [number, number]; fps: number; ut: string}) => Promise<Matt>;
/**
 * Ett efterarbete: gör nästa steg ur stegets före (klipp: snittet, eller snittet med radens eget efterarbete) till ut, en
 * tillfällig fil med ändelsen, och säger vad det blev; original och rad finns till hands. Samma antal rutor som raden.
 */
/**
 * forsteg: efterarbeten som ska vara gjorda före det här när det är varianten för en lista (utskuren görs ur klippet utan
 * liggande kort). galler: om steget gäller raden som försteg; en rad det inte gäller hoppar över det.
 */
export type Efterarbete = {version: number; andelse: 'mp4' | 'webm'; gor: (fran: {klipp: string; original: string; rad: Klipp; ut: string}) => Promise<Matt>;
  forsteg?: readonly string[]; galler?: (rad: Klipp) => boolean};
/** Python med OpenCV, som mätningen och efterarbetets verktyg delar (live-bj/python/.venv; PYTHON pekar ut en annan). */
const PYTHON = process.env.PYTHON || path.join(CASINO, 'live-bj/python/.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
/** Ett verktyg i filmen/efterarbete/ som skrivet i Python tar gor --klipp --original --rad --ut. */
const medPython = (namn: string, version: number): Efterarbete['gor'] => ({klipp, original, rad, ut}) => verktygetsSvar(namn, version, PYTHON,
  [path.join(CASINO, `filmen/efterarbete/${namn}.py`), 'gor', '--klipp', klipp, '--original', original, '--rad', JSON.stringify(rad), '--ut', ut]);
/**
 * Efterarbetena, vid namn, ett verktyg i filmen/efterarbete/ per rad. Kedjan för ett klipp: snittet, radens eget
 * efterarbete (registret säger namn och version: tom-slask), variantens försteg där de gäller raden, och sist varianten
 * som en hel lista görs i (utskuren). Ett klipp vars efterarbete saknas här, eller har en annan version än radens, görs inte.
 */
export const EFTERARBETEN: Readonly<Record<string, Efterarbete>> = {
  // Slasken hålls tom tills bunten landar (filmen/efterarbete/tom-slask.py): radens eget efterarbete.
  'tom-slask': {version: 2, andelse: 'mp4', gor: medPython('tom-slask', 2)},
  // De liggande kort som inte hör till klippet tas bort, så att spelet lägger korten som ett lager
  // (filmen/efterarbete/utan-liggande-kort.py). Gäller så länge korten är i bilden; insamlingen vägrar verktyget, för hur
  // den ska se ut är inte bestämt (ar_insamling där: rörelsen kort-in). Vilka rader det gäller säger registret
  // (lagret/filmregister.ts liggandeKortTasBort), som också låter de liggande korten stå utanför klippens sekvenser.
  'utan-liggande-kort': {version: 3, andelse: 'mp4', gor: medPython('utan-liggande-kort', 3), galler: liggandeKortTasBort},
  // Dealern och hans skugga med genomskinlighet, för scenens filmlager (filmen/efterarbete/lagg-pa-bord.ts --utskuren).
  // Verktyget stannar utan utfil när dealern får hål eller klippet inte går att läsa; felet blir radens skäl.
  utskuren: {version: 4, andelse: 'webm', forsteg: ['utan-liggande-kort'], gor: ({klipp, original, ut}) => verktygetsSvar('utskuren', 4, process.execPath,
    [path.join(CASINO, 'filmen/efterarbete/lagg-pa-bord.ts'), klipp, '--utskuren', '--original', original, '--ut', ut])},
};
/**
 * Kör ett verktyg i filmen/efterarbete/ och läser vad filen blev ur sista radens JSON ({rutor, bild,
 * efterarbete: {namn, version}}). Verktygets egen version ska vara uppslagets: höjs den i verktyget utan att höjas här
 * görs klippet inte, i stället för att en ny version sparas under den gamlas namn.
 */
async function verktygetsSvar(namn: string, version: number, program: string, args: string[]): Promise<Matt> {
  const sista = (await kor(program, args)).trim().split(/\r?\n/).at(-1) ?? '';
  let j: {rutor?: unknown; bild?: unknown; efterarbete?: {namn?: unknown; version?: unknown}};
  try { j = JSON.parse(sista); } catch { throw new Error(`verktyget för ${namn} svarade inte med JSON på sista raden`); }
  if (j?.efterarbete?.namn !== namn || j.efterarbete.version !== version) throw new Error(`verktyget för ${namn} svarar som ${String(j?.efterarbete?.namn)} version ${String(j?.efterarbete?.version)}, uppslaget i filmen/klipp.ts säger version ${version}`);
  const b = j.bild;
  if (!Number.isInteger(j.rutor) || !Array.isArray(b) || !Number.isInteger(b[0]) || !Number.isInteger(b[1])) throw new Error(`verktyget för ${namn} sa inte vad filen blev (rutor och bild)`);
  return {rutor: j.rutor as number, bild: [b[0] as number, b[1] as number]};
}
type Steg = {namn: string; version: number};
/** Nyckeln: det som avgör om en färdig fil duger. efterarbete: stegen efter snittet, i ordning (tom för snittet). */
export type Nyckel = {skarning: number; original: string; rutor: [number, number]; fps: number; efterarbete: Steg[]};
export type Klar = {id: string; fil: string; gjord: boolean} & Matt;
export type Inte = {id: string; varfor: string};
export type Forberett = {klara: Klar[]; inte: Inte[]};
/**
 * variant: efterarbetet hela listan görs i (utelämnat: klippen som de är); rot: repots rot; skar och efterarbeten: för
 * testet; klart: sägs efter varje klipp som är klart (kommandoradens utskrift).
 */
export type Val = {variant?: string; rot?: string; skar?: Skar; efterarbeten?: Readonly<Record<string, Efterarbete>>; klart?: (k: Klar) => void};

/** En fils namn: id med snedstreck som två bindestreck, stegen efter snittet (namn-version) och det sista stegets ändelse. */
export const filnamn = (id: string, steg: readonly Steg[] = [], andelse = 'mp4'): string =>
  `${id.replace(/\//g, '--')}${steg.map(s => `.${s.namn}-${s.version}`).join('')}.${andelse}`;
/** Nyckeln för en klipprad, originalets sha256 och stegen efter snittet. */
export const nyckel = (rad: Pick<Klipp, 'rutor' | 'fps'>, sha256: string, steg: readonly Steg[] = []): Nyckel =>
  ({skarning: SKARNING, original: sha256, rutor: [rad.rutor[0], rad.rutor[1]], fps: rad.fps, efterarbete: steg.map(s => ({namn: s.namn, version: s.version}))});
const nyckelText = (n: Nyckel) => JSON.stringify([n.skarning, n.original, n.rutor[0], n.rutor[1], n.fps, (n.efterarbete ?? []).map(s => [s?.namn, s?.version])]);
const heltal = (x: unknown): x is number => Number.isInteger(x) && (x as number) > 0;
/** Vad filen blev, när nyckelfilens text säger samma sak som nyckeln; annars null (ingen fil, en trasig, eller en annan nyckel). */
export function duger(text: string | null, onskad: Nyckel): Matt | null {
  if (text === null) return null;
  let j: Nyckel & {blev?: Partial<Matt>};
  try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || !Array.isArray(j.rutor) || !Array.isArray(j.efterarbete) || nyckelText(j) !== nyckelText(onskad)) return null;
  const b = j.blev;
  return b && heltal(b.rutor) && Array.isArray(b.bild) && heltal(b.bild[0]) && heltal(b.bild[1]) ? {rutor: b.rutor, bild: [b.bild[0], b.bild[1]]} : null;
}

// ---- ffmpeg --------------------------------------------------------------------------------------------------------
/** Kör ett av FFmpegs program utan indata och utan fönster; ger dess utskrift, eller kastar med dess sista ord. */
function kor(program: string, args: string[]): Promise<string> {
  return new Promise((klar, fel) => {
    const p = spawn(program, args, {stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
    let ut = '', err = '';
    p.stdout.on('data', d => { ut += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', (e: NodeJS.ErrnoException) => fel(new Error(e.code === 'ENOENT' ? `${path.basename(program)} finns inte på datorn (FFMPEG, FFPROBE eller PATH).` : `${path.basename(program)} gick inte att starta (${e.code ?? e.message}).`)));
    p.on('close', kod => {
      if (kod === 0) return klar(ut);
      const sista = err.trim().split(/\r?\n/).at(-1)?.split(CASINO).join('').trim();
      fel(new Error(`${path.basename(program)}: ${sista || `slutade med kod ${kod}`}`));
    });
  });
}
type Strom = {width?: number; height?: number; r_frame_rate?: string; avg_frame_rate?: string; start_time?: string; nb_read_frames?: string};
async function probe(fil: string, falt: string, rakna = false): Promise<Strom> {
  const ut = await kor(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', ...(rakna ? ['-count_frames'] : []), '-show_entries', `stream=${falt}`, '-of', 'json', fil]);
  return (JSON.parse(ut) as {streams?: Strom[]}).streams?.[0] ?? {};
}
const takt = (s: string | undefined) => { const [a, b] = (s ?? '').split('/').map(Number); return a > 0 && b > 0 ? a / b : NaN; };

/**
 * Skärningen med FFmpeg. Originalet ska ha radens fasta bildtakt och börja vid tiden 0: då är ruta n tiden n/fps, och
 * sökningen ställs en halv ruta före den första (FFmpeg avkodar från nyckelrutan före och kastar det som ligger före den
 * tiden), så att ingen avrundning kan ta rutan före eller efter. Rutorna räknas sedan av antalet. Klippet avkodas efteråt
 * och dess rutor räknas mot raden: stämmer de inte görs inget klipp.
 */
export const skarMedFfmpeg: Skar = async ({original, rutor: [forsta, sista], fps, ut}) => {
  const o = await probe(original, 'r_frame_rate,avg_frame_rate,start_time');
  if (Math.abs(takt(o.r_frame_rate) - fps) > 1e-6 || Math.abs(takt(o.avg_frame_rate) - fps) > 1e-6)
    throw new Error(`originalet har bildtakten ${o.avg_frame_rate ?? 'okänd'}, inte radens fasta ${fps}`);
  if (Math.abs(Number(o.start_time ?? 0)) > 1e-6) throw new Error(`originalet börjar vid ${o.start_time} s, inte vid 0`);
  const antal = sista - forsta + 1;
  await kor(FFMPEG, ['-hide_banner', '-v', 'error', '-nostdin', '-y', '-threads', '2',
    ...(forsta > 0 ? ['-ss', ((forsta - 0.5) / fps).toFixed(6)] : []), '-i', original,
    '-map', '0:v:0', '-frames:v', String(antal), '-vf', 'setpts=PTS-STARTPTS', '-fps_mode', 'passthrough',
    ...KODNING, '-force_key_frames', `expr:gte(n,${antal - 1})`, ut]);
  // Rutorna räknas avkodade (inte paketen): en avkodare som tappar en ruta i omordningen ska synas här, före nyckeln.
  const k = await probe(ut, 'width,height,nb_read_frames', true), rutor = Number(k.nb_read_frames);
  if (rutor !== antal) throw new Error(`snittet blev ${rutor} avkodade rutor, raden säger ${antal}`);
  return {rutor, bild: [Number(k.width), Number(k.height)]};
};

// ---- disken --------------------------------------------------------------------------------------------------------
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Filens sha256, läst i bitar. */
function sha256(fil: string): Promise<string> {
  return new Promise((klar, fel) => {
    const h = createHash('sha256');
    createReadStream(fil).on('data', d => h.update(d)).on('error', fel).on('end', () => klar(h.digest('hex')));
  });
}
const finns = async (fil: string) => { try { return (await stat(fil)).isFile(); } catch { return false; } };
/** Byter namn på den hela filen till sin plats; en fil som en spelare håller en stund (Windows) väntas ut i ett par sekunder. */
async function flytta(fran: string, till: string): Promise<void> {
  for (let i = 0; ; i++) {
    try { await rename(fran, till); return; }
    catch (e) {
      const kod = (e as NodeJS.ErrnoException).code ?? '';
      if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(kod)) throw new Error(`${path.basename(till)} hålls av ett annat program (${kod}); försök igen om en stund`);
      await wait(50 * (i + 1));
    }
  }
}

/** Registrets rader per id, eller varför det inte går att läsa. */
async function lasRegistret(rot: string, person: string, kamera: string): Promise<{rader: Map<string, Rad>; fel: string | null}> {
  const rader = new Map<string, Rad>(), fil = registretsFil(person, kamera);
  if (!NAMN.test(person) || !NAMN.test(kamera)) return {rader, fel: 'person och kamera skrivs med små bokstäver, siffror och bindestreck'};
  let text: string | null;
  try { text = await readTextOrNull(path.join(rot, fil)); } catch (e) { return {rader, fel: `${fil} går inte att läsa (${(e as NodeJS.ErrnoException).code ?? String(e)})`}; }
  if (text === null) return {rader, fel: `det finns inget filmregister för ${person} från ${kamera} (${fil})`};
  try {
    const j = JSON.parse(text) as {rader?: unknown};
    for (const r of Array.isArray(j.rader) ? j.rader as Rad[] : []) if (r && typeof r === 'object' && typeof r.id === 'string' && !rader.has(r.id)) rader.set(r.id, r);
  } catch { return {rader, fel: `${fil} är inte giltig JSON`}; }
  return {rader, fel: null};
}
/** Registrets klipprader i dess ordning (kommandoraden utan id). */
export async function allaKlipp(person: string, kamera: string, rot = CASINO): Promise<string[]> {
  return [...(await lasRegistret(rot, person, kamera)).rader.values()].filter(r => r.slag === 'klipp').map(r => r.id);
}

/** Stegen efter snittet för en rad (radens eget efterarbete, sedan varianten) med sina verktyg, eller varför ett saknas. */
function stegen(rad: Klipp, variant: string | undefined, efterarbeten: Readonly<Record<string, Efterarbete>>): (Steg & Efterarbete)[] | string {
  const verktyg = (namn: string) => Object.hasOwn(efterarbeten, namn) ? efterarbeten[namn] : null;
  const steg: (Steg & Efterarbete)[] = [];
  if (rad.efterarbete) {
    const {namn, version} = rad.efterarbete, v = verktyg(namn);
    if (!v) return `efterarbetet ${namn} version ${version} har inget verktyg ännu (EFTERARBETEN i filmen/klipp.ts)`;
    if (v.version !== version) return `verktyget för efterarbetet ${namn} är version ${v.version}, raden säger version ${version}`;
    steg.push({...v, namn});
  }
  if (variant !== undefined) {
    const v = verktyg(variant);
    if (!v) return `varianten ${variant} har inget verktyg ännu (EFTERARBETEN i filmen/klipp.ts)`;
    // Variantens försteg, där de gäller raden (utskuren görs ur klippet utan liggande kort; insamlingen hoppar över det).
    for (const namn of v.forsteg ?? []) {
      const f = verktyg(namn);
      if (!f) return `försteget ${namn} till varianten ${variant} har inget verktyg ännu (EFTERARBETEN i filmen/klipp.ts)`;
      if (!f.galler || f.galler(rad)) steg.push({...f, namn});
    }
    steg.push({...v, namn: variant});
  }
  return steg;
}

// ---- förberedelsen -------------------------------------------------------------------------------------------------
/**
 * Förbereder klippen för en person och en kamera: varje klipprad i ider (ett id som står två gånger görs en gång), i
 * varianten val.variant om en sådan står. En fil som redan finns med rätt nyckel lämnas; det som saknas görs, steg för
 * steg ur originalet. klara: filnamnen i filmen/klipp/<person>/<kamera>/, med om filen gjordes nu; inte: varför det inte
 * gick, i ord. Kastar inte för en enskild rad.
 */
export async function forbered(person: string, kamera: string, ider: readonly string[], val: Val = {}): Promise<Forberett> {
  const rot = val.rot ?? CASINO, skar = val.skar ?? skarMedFfmpeg, efterarbeten = val.efterarbeten ?? EFTERARBETEN;
  const svar: Forberett = {klara: [], inte: []}, unika = [...new Set(ider)];
  const {rader, fel} = await lasRegistret(rot, person, kamera);
  const allmant = fel ?? (val.variant !== undefined && !NAMN.test(val.variant) ? `varianten ${JSON.stringify(val.variant)} ska skrivas med små bokstäver, siffror och bindestreck` : null);
  if (allmant) { svar.inte = unika.map(id => ({id, varfor: allmant})); return svar; }
  // Två klipprader som skulle få samma filnamn (a/b och a--b) görs inte: den ena skulle skriva över den andra.
  const namnen = new Map<string, string[]>();
  for (const r of rader.values()) if (r.slag === 'klipp') namnen.set(filnamn(r.id), [...(namnen.get(filnamn(r.id)) ?? []), r.id]);
  const mapp = path.join(rot, KLIPP, person, kamera), las = `${KLIPP}/${person}/${kamera}`;
  const summor = new Map<string, Promise<string>>();
  for (const id of unika) {
    const inte = (varfor: string) => { svar.inte.push({id, varfor}); };
    const rad = rader.get(id);
    if (!rad) { inte(`klippet ${id} finns inte i registret`); continue; }
    if (rad.slag !== 'klipp') { inte(`${id} är inget klipp i registret (${rad.slag})`); continue; }
    const org = rader.get(rad.original);
    if (!org || org.slag !== 'original') { inte(`originalet ${rad.original} finns inte i registret`); continue; }
    if (!Array.isArray(rad.rutor) || !Number.isInteger(rad.rutor[0]) || !Number.isInteger(rad.rutor[1]) || rad.rutor[0] < 0 || rad.rutor[0] >= rad.rutor[1] || !(rad.fps > 0)) {
      inte('raden har inga rutor [första, sista] eller ingen bildtakt'); continue;
    }
    const samma = namnen.get(filnamn(id)) ?? [];
    if (samma.length > 1) { inte(`klipprader får samma filnamn ${filnamn(id)} (${samma.join(', ')})`); continue; }
    const steg = stegen(rad, val.variant, efterarbeten);
    if (typeof steg === 'string') { inte(steg); continue; }
    // Filerna i ordning: snittet, och ett steg till för varje efterarbete; den sista är klippet.
    const filer = [{fil: filnamn(id), nyckel: nyckel(rad, org.sha256), steg: null as (Steg & Efterarbete) | null},
      ...steg.map((s, k) => ({fil: filnamn(id, steg.slice(0, k + 1), s.andelse), nyckel: nyckel(rad, org.sha256, steg.slice(0, k + 1)), steg: s}))];
    const vid = (k: number) => path.join(mapp, filer[k].fil);
    const fardig = async (k: number) => { const blev = duger(await readTextOrNull(`${vid(k)}.nyckel`).catch(() => null), filer[k].nyckel); return blev && await finns(vid(k)) ? blev : null; };
    const sist = filer.length - 1, original = path.join(rot, org.fil);
    let gjord = false;
    /** Fil k som den är, eller gjord nu ur filen före (och snittet ur originalet); en sträng säger varför den inte gick. */
    const gor = async (k: number): Promise<Matt | string> => {
      const fanns = await fardig(k);
      if (fanns) return fanns;
      if (k > 0) { const fore = await gor(k - 1); if (typeof fore === 'string') return fore; }
      else {
        if (!await finns(original)) return `originalet ${org.id} saknas på disken (${org.fil})`;
        if (!summor.has(original)) summor.set(original, sha256(original));
        if (await summor.get(original) !== org.sha256) return `originalet ${org.id} på disken är inte det registret säger (sha256 skiljer)`;
      }
      await mkdir(mapp, {recursive: true});
      await rm(`${vid(k)}.nyckel`, {force: true}); // först: en fil utan nyckel duger aldrig
      const s = filer[k].steg, tillfallig = path.join(mapp, `.${filer[k].fil.replace(/\.[a-z0-9]+$/, '')}.tmp.${s?.andelse ?? 'mp4'}`);
      try {
        const matt = s ? await s.gor({klipp: vid(k - 1), original, rad, ut: tillfallig}) : await skar({original, rutor: [rad.rutor[0], rad.rutor[1]], fps: rad.fps, ut: tillfallig});
        const antal = rad.rutor[1] - rad.rutor[0] + 1, vem = s ? `efterarbetet ${s.namn}` : 'snittet';
        if (matt.rutor !== antal) return `${vem} gav ${matt.rutor} rutor, inte ${antal}${s ? '' : ` (originalet tog slut före ruta ${rad.rutor[1]}?)`}`;
        if (!heltal(matt.bild[0]) || !heltal(matt.bild[1])) return `bildens storlek efter ${vem} gick inte att läsa`;
        await flytta(tillfallig, vid(k));
        replaceFileSync(`${vid(k)}.nyckel`, `${JSON.stringify({...filer[k].nyckel, blev: matt})}\n`);
        if (k === sist) gjord = true;
        return matt;
      } finally { await rm(tillfallig, {force: true}).catch(() => {}); }
    };
    try {
      // Det som redan duger syns utan låset: nyckeln tas bort först och skrivs sist, och filen byter namn hel.
      const blev = await fardig(sist) ?? await withLock(rot, las, () => gor(sist));
      if (typeof blev === 'string') { inte(blev); continue; }
      const klar: Klar = {id, fil: filer[sist].fil, gjord, ...blev};
      svar.klara.push(klar); val.klart?.(klar);
    } catch (e) {
      inte(e instanceof StoreError && e.status === 409 ? 'klippen för den här kameran görs av någon annan just nu; försök igen' : (e as Error).message ?? String(e));
    }
  }
  return svar;
}

/** Klippets första och sista ankare ur skrivningen (STADIUM [Pn] [ut|in] A>B[>C…]). */
const ankarena = (skrivs: string): [string | null, string | null] => {
  const kedja = /(\S+(?:>\S+)+)$/.exec(skrivs)?.[1].split('>');
  return kedja ? [kedja[0], kedja.at(-1)!] : [null, null];
};

/**
 * En spellista: förbereder klippen (forbered, i val.variant om en står) och skriver sedan
 * filmen/klipp/<person>/<kamera>/<namn>.spellista.json med delarna i ider:s ordning (ett klipp får stå flera gånger), i
 * den form scenen läser (scenen/spellista.ts): {person, namn, kamera, [efterarbete: variantens namn], fps, bild: [bredd,
 * höjd], delar: [{fil, skrivs, fran, till, rutor, rad}]}; efterarbete står bara för en variant. Saknas en del, eller har
 * delarna olika bildtakt eller storlek, skrivs ingen spellista: spellista är då null, och inte säger vilka och varför.
 * Kastar bara för ett namn som inte kan vara en spellista och en tom lista.
 */
export async function spellista(person: string, kamera: string, namn: string, ider: readonly string[], val: Val = {}): Promise<Forberett & {spellista: string | null}> {
  if (!SPELLISTANS_NAMN.test(namn)) throw new StoreError(400, `Spellistans namn ${JSON.stringify(namn)} ska vara små bokstäver, siffror, punkt, bindestreck och understreck.`);
  if (!ider.length) throw new StoreError(400, 'En spellista har minst en del.');
  const rot = val.rot ?? CASINO, svar = await forbered(person, kamera, ider, val);
  if (svar.inte.length) return {...svar, spellista: null};
  const {rader} = await lasRegistret(rot, person, kamera), klara = new Map(svar.klara.map(k => [k.id, k]));
  const delar = ider.map(id => {
    const k = klara.get(id)!, r = rader.get(id) as Klipp, [fran, till] = ankarena(r.skrivs);
    return {fil: k.fil, skrivs: r.skrivs, fran, till, rutor: k.rutor, rad: id, fps: r.fps, bild: k.bild};
  });
  const [forsta] = delar, olika: Inte[] = [];
  ider.forEach((id, i) => {
    const r = rader.get(id) as Klipp, fore = r.bundenTill?.fore, efter = r.bundenTill?.efter;
    if (r.val === 'bort') olika.push({id, varfor: 'klippet är valt bort (Bort i Karta) och spelas aldrig'});
    if (efter !== undefined && ider[i + 1] !== efter) olika.push({id, varfor: `klippet är bundet till ${efter}, som ska följa direkt efter det (skarven håller bara mot just det klippet)`});
    if (fore !== undefined && ider[i - 1] !== fore) olika.push({id, varfor: `klippet är bundet till ${fore}, som ska stå direkt före det (skarven håller bara mot just det klippet)`});
  });
  for (const d of new Map(delar.map(d => [d.rad, d])).values()) {
    if (d.fps !== forsta.fps) olika.push({id: d.rad, varfor: `bildtakten ${d.fps} är inte den första delens ${forsta.fps}`});
    else if (d.bild[0] !== forsta.bild[0] || d.bild[1] !== forsta.bild[1]) olika.push({id: d.rad, varfor: `bilden ${d.bild.join(' x ')} är inte den första delens ${forsta.bild.join(' x ')}`});
  }
  if (olika.length) return {...svar, inte: olika, spellista: null};
  const fil = `${KLIPP}/${person}/${kamera}/${namn}.spellista.json`;
  const lista = {person, namn, kamera, ...(val.variant !== undefined ? {efterarbete: val.variant} : {}), fps: forsta.fps, bild: forsta.bild,
    delar: delar.map(({fil, skrivs, fran, till, rutor, rad}) => ({fil, skrivs, fran, till, rutor, rad}))};
  await withLock(rot, `${KLIPP}/${person}/${kamera}`, async () => { replaceFileSync(path.join(rot, fil), `${JSON.stringify(lista, null, 2)}\n`); });
  return {...svar, spellista: fil};
}

// ---- läget ---------------------------------------------------------------------------------------------------------
/** En klipprads läge utan att något görs: stegen i kedjan vid namn och version, och vilka av dem som finns med en nyckel som duger. */
export type Lage = {id: string; fil: string | null; fardig: boolean; steg: {namn: string; fil: string; finns: boolean}[]; varfor?: string};
/**
 * Läget för klippraderna i ider (i varianten val.variant om en står): för varje rad stegens filer i ordning, snittet
 * först, och om var och en finns med en nyckel som säger samma sak som raden och uppslaget i dag. Inget skärs, inget
 * skrivs och originalet läses inte: det är samma prövning som forbered gör innan den gör något. Så prövas filer som
 * har gjorts någon annanstans (en hyrd maskin) innan någon litar på dem.
 */
export async function laget(person: string, kamera: string, ider: readonly string[], val: Val = {}): Promise<Lage[]> {
  const rot = val.rot ?? CASINO, efterarbeten = val.efterarbeten ?? EFTERARBETEN, mapp = path.join(rot, KLIPP, person, kamera);
  const {rader, fel} = await lasRegistret(rot, person, kamera);
  return Promise.all([...new Set(ider)].map(async (id): Promise<Lage> => {
    const tom = {id, fil: null, fardig: false, steg: []}, rad = rader.get(id);
    if (fel) return {...tom, varfor: fel};
    if (!rad || rad.slag !== 'klipp') return {...tom, varfor: `klippet ${id} finns inte i registret`};
    const org = rader.get(rad.original);
    if (!org || org.slag !== 'original') return {...tom, varfor: `originalet ${rad.original} finns inte i registret`};
    const s = stegen(rad, val.variant, efterarbeten);
    if (typeof s === 'string') return {...tom, varfor: s};
    const filer = [{namn: 'snittet', fil: filnamn(id), nyckel: nyckel(rad, org.sha256)}, ...s.map((x, k) => ({namn: `${x.namn} ${x.version}`, fil: filnamn(id, s.slice(0, k + 1), x.andelse), nyckel: nyckel(rad, org.sha256, s.slice(0, k + 1))}))];
    const steg = await Promise.all(filer.map(async x => ({namn: x.namn, fil: x.fil, finns: !!duger(await readTextOrNull(path.join(mapp, `${x.fil}.nyckel`)).catch(() => null), x.nyckel) && await finns(path.join(mapp, x.fil))})));
    return {id, fil: filer.at(-1)!.fil, fardig: steg.at(-1)!.finns, steg};
  }));
}

// ---- kommandoraden -------------------------------------------------------------------------------------------------
const ANVAND = 'node filmen/klipp.ts <person> <kamera> [id …] [--variant <namn>] [--spellista <namn>] [--laget]';
async function main(argv: string[]): Promise<number> {
  const flagga = (namn: string): string | null | false => {
    const i = argv.indexOf(namn);
    if (i < 0) return null;
    const v = argv[i + 1];
    argv = [...argv.slice(0, i), ...argv.slice(i + 2)];
    return v && !v.startsWith('--') ? v : false;
  };
  const baraLaget = argv.includes('--laget');
  argv = argv.filter(a => a !== '--laget');
  const variant = flagga('--variant'), namn = flagga('--spellista'), [person, kamera, ...ider] = argv;
  if (!person || !kamera || variant === false || namn === false || argv.some(a => a.startsWith('--'))) { console.error(ANVAND); return 2; }
  const alla = ider.length ? ider : await allaKlipp(person, kamera);
  if (baraLaget) {
    // Läget utan att något görs: hur många rader som är färdiga, och för de andra vilket steg som först saknar en nyckel som duger.
    const l = await laget(person, kamera, alla, variant ? {variant} : {}), fardiga = l.filter(x => x.fardig), per = new Map<string, number>();
    for (const x of l.filter(x => !x.fardig)) { const k = x.varfor ?? `görs från steget ${x.steg.find(s => !s.finns)!.namn} (stegen före finns)`; per.set(k, (per.get(k) ?? 0) + 1); }
    console.log(`${l.length} klipprader${variant ? ` i varianten ${variant}` : ''}: ${fardiga.length} färdiga med en nyckel som duger, ${l.length - fardiga.length} skulle göras.`);
    for (const [k, n] of [...per].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
    return 0;
  }
  let forra = performance.now();
  const klart = (k: Klar) => {
    const nu = performance.now(), s = ((nu - forra) / 1000).toFixed(1).replace('.', ',');
    console.log(k.gjord ? `gjord  ${k.fil}  (${k.rutor} rutor, ${s} s)` : `fanns  ${k.fil}`);
    forra = nu;
  };
  const val: Val = {klart, ...(variant ? {variant} : {})};
  const svar = namn ? await spellista(person, kamera, namn, alla, val) : await forbered(person, kamera, alla, val);
  const gjorda = svar.klara.filter(k => k.gjord).length;
  console.log(`\n${svar.klara.length} klipp klara (${gjorda} gjorda nu, ${svar.klara.length - gjorda} fanns), ${svar.inte.length} gick inte.`);
  if ('spellista' in svar) console.log(svar.spellista ? `Spellistan: ${svar.spellista} (${alla.length} delar).` : 'Ingen spellista: alla delar finns inte.');
  if (svar.inte.length) {
    console.log('\nGick inte:');
    for (const x of svar.inte) console.log(`  ${x.id}: ${x.varfor}`);
  }
  return svar.inte.length ? 1 : 0;
}
if (import.meta.main) main(process.argv.slice(2)).then(kod => { process.exitCode = kod; }, e => { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
