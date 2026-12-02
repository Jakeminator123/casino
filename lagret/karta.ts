// Kartan över allt som lagras (Jakob 2026-11-27: "Alla olika mappars innehavande videos, glb-filer, bilder och mycket
// annat ... Vi ska ju inte bara ansamla massa skit, men vill inte ta bort bra saker"). Mapparna ligger kvar där de är;
// här står, för varje ställe i repot där något lagras: mappen, slaget, projektet, om Git har det, vilket register som
// pekar på det, vem som läser det, och om det går att göra om gratis. Studions sida Biblioteket och verktygen läser den
// härifrån (studion/server/lager-routes.ts, och raderingen i lagret/radera.ts), som standarden/MATT.md läses ur standarden/matt.ts.
//   node lagret/karta.ts           översikten: storlek per ställe och slag, vad inget pekar på, och vad registren pekar på som saknas
//   node lagret/karta.ts --json    samma som data, på en rad
// Inget här skriver eller raderar. Storleken mäts ställe för ställe och enhet för enhet, en mapp i taget, aldrig hela trädet
// på en gång; servern låter en egen process räkna (lager-routes.ts), så att den själv aldrig står still. Alla sökvägar
// räknas från repots rot (casino/): inga sökvägar till en viss dator.
// En ny mapp som .gitignore håller tillbaka som media eller producerat ska stå här (testet i
// lagret/tester/lager.test.ts håller det), eller i UTANFOR med skälet.
// Det Git har är aldrig en enhet och aldrig en del av en: en fil som Git har räknas inte in och tas aldrig bort, också där
// den ligger i en mapp med media. Repots egen media som används och är bra ligger i Git (modellerna, det bordet byggs
// av, scenens media och filmens plattor: mapparna som .gitignore öppnar i sitt sista stycke), så här syns bara det i de
// mapparna som ännu inte är committat.
// Varje ställe räknas upp ur sin egen mapp, och var en enhet används sägs av filerna som nämner den (PEKARE).
// Det som avgör vad som får raderas läses aldrig som "inget": svarar inte Git, eller går hans ord (Beslut, anteckningarna)
// eller en fil som pekar på något inte att läsa, är det ett KanInteLasa. Kartan görs då inte, och raderingen vägrar med
// samma ord (lagret/radera.ts). Bara en fil som inte finns är ingen.
import {execFileSync} from 'node:child_process';
import {existsSync, lstatSync, readFileSync, readdirSync, type Dirent, type Stats} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hisWord, sizeWord, type Standing} from '../studion/sidor/lib/proof-areas.ts';
import {textOrNull} from './write-lock.ts';

/** Repots rot: mappen ovanför den här filens (lagret/). */
export const CASINO = path.resolve(import.meta.dirname, '..');

/** Det kartan inte kan läsa av det som avgör en radering: vad Git har, hans ord, en fil som pekar på något. Inget raderas då. */
export class KanInteLasa extends Error {}
const felkod = (error: unknown) => (error as NodeJS.ErrnoException)?.code ?? (error instanceof Error ? error.message : String(error));
/** En fil kartan måste kunna läsa (från repots rot), eller null när den inte finns; en fil som hålls en stund läses igen (textOrNull). */
export function lasStrikt(casino: string, rel: string): string | null {
  try { return textOrNull(path.join(casino, rel)); }
  catch (error) { throw new KanInteLasa(`${rel} går inte att läsa (${felkod(error)}).`, {cause: error}); }
}
/** En mapps poster, eller inga när den inte finns; en mapp som inte går att läsa är ett KanInteLasa, aldrig en tom. */
function listaStrikt(casino: string, rel: string): Dirent[] {
  try { return readdirSync(path.join(casino, rel), {withFileTypes: true}); }
  catch (error) { if (['ENOENT', 'ENOTDIR'].includes(felkod(error))) return []; throw new KanInteLasa(`${rel || 'repots rot'} går inte att läsa (${felkod(error)}).`, {cause: error}); }
}
/** En JSON-text kartan måste kunna läsa, eller null när filen inte finns. */
function jsonStrikt(casino: string, rel: string): unknown {
  const text = lasStrikt(casino, rel);
  if (text === null) return null;
  try { return JSON.parse(text); } catch (error) { throw new KanInteLasa(`${rel} går inte att läsa: den är inte giltig JSON.`, {cause: error}); }
}

// ---- slagen ---------------------------------------------------------------------------------------------------
export const SLAG = {
  personer: {ord: 'Personers bilder'},
  figurer: {ord: '3D-figurer'},
  foremal: {ord: 'Bord och föremål'},
  rorelser: {ord: 'Rörelser som data'},
  dockfilmer: {ord: 'Dockfilmer'},
  filmer: {ord: 'Filmer av personer'},
  prov: {ord: 'Prov'},
  vantar: {ord: 'Väntar på dig'},
  matdata: {ord: 'Mätdata'},
  tillfalligt: {ord: 'Tillfälligt'},
  program: {ord: 'Program och byggen'},
} as const;
export type Slag = keyof typeof SLAG;
export const SLAG_ORDNING = Object.keys(SLAG) as Slag[];

/** Vem som läser stället. */
export type Lasare = 'studion' | 'dockan' | 'verktyg' | 'ingen';
export const LASARE_ORD: Record<Lasare, string> = {studion: 'studion', dockan: 'dockans editor', verktyg: 'ett verktyg', ingen: 'ingen'};

/** Hur ett ställe delas i enheter (det som raderas som en sak): varje post i mappen, varje post en nivå ner, ingen alls. */
export type Delning = 'barn' | 'barnbarn' | 'ingen';
/** Vad studion får visa: bilder, filmer, modeller, eller aldrig mer än storlek och antal. */
export type Visas = 'media' | 'aldrig';
/** Om studion erbjuder radering: som regel (frågan säger följden), eller aldrig (skälet står i `aldrig`). */
export type Radera = 'ja' | 'aldrig';

export type Plats = {
  id: string;
  /** Mappen, från repots rot. En `*` står för en mapp i ledet (slask/*\/granska). */
  mapp: string;
  /** Vad det är, med hans ord. */
  namn: string;
  slag: Slag;
  projekt: string;
  /** Git har det (rörelserna som data). Det som Git har raderas aldrig från studion. */
  git: boolean;
  /** Raden i .gitignore som håller tillbaka det; null när Git har det. */
  ignore: string | null;
  /** Registren som pekar på det, från repots rot (det som säger vad som finns och var). */
  register: string[];
  lasare: Lasare[];
  /** Går att göra om gratis, och hur (ett skript, en körning). */
  gratis: boolean;
  hur?: string;
  /** Det kostade pengar att göra (Runway, Meshy). */
  betald?: boolean;
  delning: Delning;
  /** Filer i samma mapp med samma namn före första punkten är en enhet (en figur med .glb, .blend och .json). */
  stam?: boolean;
  /** Poster i mappen som inte hör hit (de har ett eget ställe). */
  utom?: string[];
  /** Vad undermapparna heter i hans ord, där enheterna ligger en nivå ner (scenens rooms är "Rum"). */
  under?: Record<string, string>;
  visas: Visas;
  radera: Radera;
  /** Varför studion aldrig raderar här, i hans ord. */
  aldrig?: string;
  /** Det som väntar på hans dom. */
  vantar?: boolean;
  /** En sida i studion som visar varje enhet av sig själv, ur mappen (Avatarer varje person och körning, Granska varje prov). */
  listas?: {sida: string; text: string};
};

const PE = 'personen', DK = 'dockan', BY = 'dockan/bygge', MO = 'dockan/bygge/modeller', DO = 'domen', FI = 'filmen', LB = 'live-bj', SC = 'scenen', ST = 'studion';
const GIT = 'Git har den: kod och register raderas inte från studion.';
const AVATARER = {sida: 'Avatarer', text: 'Avatarer visar den'};

export const PLATSER: readonly Plats[] = [
  // ── domen: proven ──
  {id: 'prov', listas: {sida: 'Granska', text: 'Granska visar det'}, mapp: `${DO}/prov`, namn: 'Proven i Granska', slag: 'prov', projekt: DO, git: false, ignore: `/${DO}/prov/`, register: [`${DO}/prov/*/proof.json`, `${DO}/anteckningar.json`, `${DO}/beslut.json`, `${FI}/bibliotek/*/*.json`], lasare: ['studion'], gratis: false, delning: 'barn', visas: 'media', radera: 'ja'},
  // ── scenen: 3D-scenens media ── Scenens minsta enhet är filen: en rumsbild, en film i ett rum, en miniatyr, en materialkarta. Registren nämner dem en och en.
  {id: 'scenen', mapp: `${SC}/media`, namn: '3D-scenens rum, bilder och bordsmaterial', slag: 'foremal', projekt: SC, git: false, ignore: null, register: [`${SC}/rum.json`, `${SC}/material.json`], lasare: ['studion'], gratis: false, betald: true, delning: 'barnbarn', under: {rooms: 'Rum', thumbs: 'Miniatyr', materials: 'Material'}, visas: 'media', radera: 'ja'},
  // ── repots rot: verktygens eget på datorn ──
  {id: 'verktygens-eget', mapp: '.runtime', namn: 'Verktygens eget: liggarna över betalda anrop, kvittona över raderingar och loggarna', slag: 'program', projekt: 'casino', git: false, ignore: '/.runtime/', register: [], lasare: ['verktyg', 'studion'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Liggarna över betalda anrop och kvittona över raderingar raderas aldrig.'},
  {id: 'matmodeller', mapp: `${LB}/python/models`, namn: 'Mätverktygens modeller', slag: 'program', projekt: LB, git: false, ignore: `/${LB}/python/models/`, register: [], lasare: ['verktyg'], gratis: true, hur: 'hämtas igen enligt verktygens beskrivning', delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Ett program som verktygen behöver.'},
  {id: 'studion', mapp: `${ST}/sidor/out`, namn: 'Studion, byggd', slag: 'program', projekt: ST, git: false, ignore: `/${ST}/sidor/out/`, register: [], lasare: ['studion'], gratis: true, hur: 'byggs om', delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Det är studion själv.'},
  {id: 'dockans-rorelser', mapp: `${DK}/rorelser`, namn: 'Dockans rörelser som tal, lyfta ur filmen', slag: 'rorelser', projekt: DK, git: true, ignore: null, register: [`${DK}/rorelsekatalog.json`], lasare: ['dockan', 'studion'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: GIT},
  // ── personen: bilderna av personerna och det en körning av ny_dealer.py gör ──
  {id: 'personer', listas: AVATARER, mapp: `${PE}/bilder`, namn: 'Bilderna av personerna', slag: 'personer', projekt: PE, git: false, ignore: `/${PE}/bilder/`, register: [], lasare: ['studion', 'verktyg'], gratis: false, delning: 'barn', visas: 'aldrig', radera: 'ja'},
  {id: 'korningar', listas: AVATARER, mapp: `${PE}/korningar`, namn: 'Körningarna: en persons mätning, dockfilm och anrop', slag: 'figurer', projekt: PE, git: false, ignore: `/${PE}/korningar/`, register: [], lasare: ['studion', 'verktyg'], gratis: false, betald: true, delning: 'barnbarn', visas: 'media', radera: 'ja'},
  // ── dockan/bygge: det Blender bygger (dockorna, bordet, stolen) och det bygget läser ──
  {id: 'dockor', mapp: `${MO}/docka`, namn: 'Dockorna: grunddockan, persondockorna och källornas egna dockor (referens)', slag: 'figurer', projekt: DK, git: false, ignore: `/${MO}/docka/*.json`, register: [`${DK}/kropp/doll.ts`], lasare: ['dockan', 'studion'], gratis: false, delning: 'barn', stam: true, visas: 'media', radera: 'ja'},
  {id: 'bord', mapp: `${MO}/bord`, namn: 'Borden', slag: 'foremal', projekt: DK, git: false, ignore: null, register: [`${DK}/editor/server.ts`], lasare: ['dockan', 'studion'], gratis: false, hur: 'byggs om av bordets skript', delning: 'barn', stam: true, utom: ['kort', 'texturer'], visas: 'media', radera: 'ja'},
  // Indata till bordets bygge (dockan/bygge/bygg_bord.py läser mapparna): inte gjort av bygget, så inte gratis att göra om.
  {id: 'kortens-bilder', mapp: `${MO}/bord/kort`, namn: 'Kortens bilder till bordets bygge', slag: 'foremal', projekt: DK, git: false, ignore: null, register: [`${MO}/bord/kort/kallor.json`], lasare: ['verktyg'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Indata till bordets bygge: skriptet läser den.'},
  {id: 'bordets-texturer', mapp: `${MO}/bord/texturer`, namn: 'Filtens, trämassans och läderkantens texturer till bordets bygge', slag: 'foremal', projekt: DK, git: false, ignore: null, register: [`${MO}/bord/texturer/kallor.json`], lasare: ['verktyg'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Indata till bordets bygge: skriptet läser den.'},
  {id: 'stol', mapp: `${MO}/stol`, namn: 'Dealerns stol', slag: 'foremal', projekt: DK, git: false, ignore: null, register: [`${DK}/editor/server.ts`], lasare: ['dockan', 'studion'], gratis: false, betald: true, delning: 'barn', stam: true, visas: 'media', radera: 'ja'},
  {id: 'kontrollbilder', mapp: `${BY}/qc`, namn: 'Kontrollbilderna från Blender-skripten', slag: 'tillfalligt', projekt: DK, git: false, ignore: `/${BY}/qc/`, register: [], lasare: ['verktyg'], gratis: true, hur: 'skripten gör dem igen vid nästa bygge', delning: 'barn', visas: 'media', radera: 'ja'},
  // ── dockan: dockans editor. Tagningarna är det han har ställt in ovanpå en rörelse, sparat under ett namn (små texter,
  // dockan/editor/tagning.ts): de är gjorda för hand och går inte att göra om. Git får ha dem: en tagning Git har står fast och
  // är då ingen enhet här, så den skrivs inte över och tas inte bort från sidan. Inspelningarna heter efter tagningen eller
  // lyftet de är gjorda av (lyftetFor nedan), och filmens tagning (<filmen>.tagning.json) är samma enhet som filmen. ──
  {id: 'tagningar', listas: {sida: 'Dockan', text: 'Dockan visar den'}, mapp: `${DK}/tagningar`, namn: 'Tagningarna i Dockan: det du har ställt in ovanpå en rörelse', slag: 'rorelser', projekt: DK, git: false, ignore: null, register: [], lasare: ['dockan'], gratis: false, delning: 'barn', visas: 'aldrig', radera: 'ja'},
  {id: 'inspelningar', mapp: `${DK}/inspelningar`, namn: 'Dockans inspelningar i editorn', slag: 'dockfilmer', projekt: DK, git: false, ignore: `/${DK}/inspelningar/`, register: [`${DK}/rorelser/lyft-*.json`, `${FI}/bibliotek/*/*.json`], lasare: ['dockan', 'studion'], gratis: true, hur: 'editorn filmar rörelsen igen', delning: 'barn', stam: true, visas: 'media', radera: 'ja'},
  // ── filmen: filmbiblioteket. Runways betalda original och ankarbilder per person och kamera, med registret bredvid
  // (filmen/bibliotek/<person>/<kamera>.json, lagret/filmregister.ts). Git har allt här: det går inte att göra om. Klippen
  // skärs ur originalen efter registret och ligger inte här. ──
  {id: 'filmbiblioteket', mapp: `${FI}/bibliotek`, namn: 'Filmbiblioteket: Runways original och ankarbilderna, per person och kamera', slag: 'filmer', projekt: FI, git: true, ignore: null, register: [`${FI}/bibliotek/*/*.json`], lasare: ['studion', 'verktyg'], gratis: false, betald: true, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: GIT},
  // ── filmen: de skurna klippen. Räknade ur originalen i filmbiblioteket efter registret, eller ur dockans inspelningar, per
  // person eller docka och kamera (filmen/klipp/<vem>/<kamera>/), med spellistorna bredvid (<namn>.spellista.json). De går
  // att göra om, så Git har dem inte; en enhet är en kameras klipp. ──
  {id: 'klipp', mapp: `${FI}/klipp`, namn: 'De skurna klippen och spellistorna, per person eller docka och kamera', slag: 'filmer', projekt: FI, git: false, ignore: `/${FI}/klipp/`, register: [`${FI}/bibliotek/*/*.json`], lasare: ['studion', 'verktyg'], gratis: true, hur: 'skärs ur originalen efter filmregistret', delning: 'barnbarn', visas: 'media', radera: 'ja'},
  // ── filmen: efterarbetet. Plattorna är bordet ensamt och bordet med skon genom livebordets kamera: indata, inga inspelningar. ──
  {id: 'plattor', mapp: `${FI}/efterarbete/plattor`, namn: 'Bordets plattor till filmens efterarbete', slag: 'foremal', projekt: FI, git: false, ignore: null, register: [], lasare: ['verktyg'], gratis: true, hur: 'editorn filmar bordet igen (receptet står i filmen/efterarbete/lagg-pa-bord.ts)', delning: 'barn', visas: 'media', radera: 'aldrig', aldrig: 'Indata till filmens efterarbete: varje film läggs på dem.'},
  // ── live-bj: mätningen av livebordet. Film av riktiga dealrar: visas aldrig, bara storlek och antal. ──
  {id: 'livefilmen', mapp: `${LB}/video`, namn: 'Filmen från livebordet', slag: 'matdata', projekt: LB, git: false, ignore: `/${LB}/video/`, register: [], lasare: ['verktyg'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Film av riktiga dealrar: den mäts bara, och sköts i livebordets mätning.'},
  {id: 'liverutor', mapp: `${LB}/rutor`, namn: 'Rutorna ur livefilmen', slag: 'matdata', projekt: LB, git: false, ignore: `/${LB}/rutor/`, register: [], lasare: ['verktyg'], gratis: true, hur: 'skärs ur filmen igen', delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Bilder av riktiga dealrar: de sköts i livebordets mätning.'},
  {id: 'livematten', mapp: `${LB}/matt`, namn: 'Måtten per ruta ur livefilmen', slag: 'matdata', projekt: LB, git: false, ignore: `/${LB}/matt/`, register: [], lasare: ['verktyg'], gratis: true, hur: 'mäts om med verktyget', delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: 'Sköts i livebordets mätning.'},
  {id: 'livedata', mapp: `${LB}/data`, namn: 'Livebordets mått: takt, hållning, blick, bord och kamera', slag: 'matdata', projekt: LB, git: true, ignore: null, register: [], lasare: ['dockan', 'studion', 'verktyg'], gratis: false, delning: 'ingen', visas: 'aldrig', radera: 'aldrig', aldrig: GIT},
  // ── slasken ──
  {id: 'vantar', mapp: 'slask/*/granska', namn: 'Original och arbetsmappar som väntar på dig', slag: 'vantar', projekt: 'slask', git: false, ignore: '/slask/*', register: [`${DO}/prov/*/proof.json`], lasare: ['studion'], gratis: false, betald: true, delning: 'barn', visas: 'media', radera: 'ja', vantar: true},
  {id: 'arbete', mapp: 'slask/*', namn: 'Pågående arbete (raderas när arbetet är klart, annars efter tre dygn orört)', slag: 'tillfalligt', projekt: 'slask', git: false, ignore: '/slask/*', register: [], lasare: ['verktyg'], gratis: true, hur: 'det är arbete på väg', delning: 'barn', utom: ['granska'], visas: 'media', radera: 'ja'},
];

/** Rader i .gitignore som håller tillbaka en mapp som inte är lagring, med skälet. */
export const UTANFOR: readonly {ignore: string; varfor: string}[] = [
  {ignore: `/${ST}/sidor/.next-build.lock/`, varfor: 'Ett lås medan studion byggs.'},
  {ignore: 'private/', varfor: 'Hans egna foton, var mappen än ligger: de rörs bara av honom, och ingen sådan mapp finns i repot nu.'},
];

/** Mappar där varje undermapp hör till kartan: en som inte står i PLATSER visas ändå, som okänd. */
const ROTTER = [MO];

// ---- var en enhet används --------------------------------------------------------------------------------------
/** Rummen i scenens register (scenen/rum.json) har var sin miniatyr i menyn, som koden bygger namnet på: room-<id>. Ett register som inte är JSON är ett KanInteLasa: miniatyrerna det pekar på är då okända, aldrig inga. */
const rummensMiniatyrer = (text: string): string[] => {
  let rum: {rooms?: unknown};
  try { rum = JSON.parse(text); } catch (error) { throw new KanInteLasa(`${SC}/rum.json går inte att läsa: den är inte giltig JSON.`, {cause: error}); }
  return (Array.isArray(rum?.rooms) ? rum.rooms as {id?: unknown}[] : []).filter(r => typeof r?.id === 'string').map(r => `room-${r.id}`);
};

/** Filerna som pekar på det som lagras, med vad de är. En `*` står för en mapp i ledet, eller för en del av filens namn. Läses som text; i koden (kod) utan
 *  kommentarer, så att en kommentar som nämner en modell inte räknas som att koden läser den. bygger: namn som filen står för
 *  utan att skriva ut dem (koden sätter ihop dem ur det filen säger). */
export const PEKARE: readonly {fil: string; ord: string; en: string; flera: string; kod?: boolean; bygger?: (text: string) => string[]}[] = [
  {fil: `${SC}/*.ts`, ord: '3D-scenen', en: '3D-scenen laddar den', flera: '', kod: true},
  {fil: `${ST}/server/adresser.ts`, ord: '3D-scenen', en: '3D-scenen laddar den', flera: '', kod: true},
  {fil: `${SC}/rum.json`, ord: 'Scenens rum', en: 'Scenens rumsregister nämner den', flera: '', bygger: rummensMiniatyrer},
  {fil: `${SC}/material.json`, ord: 'Scenens material', en: 'Scenens materialregister nämner den', flera: ''},
  {fil: `${DK}/kropp/doll.ts`, ord: 'Dockornas mått i koden', en: 'Dockornas kod nämner den', flera: '', kod: true},
  {fil: `${DK}/kropp/persondockor.ts`, ord: 'Persondockorna i koden', en: 'Persondockornas register nämner den', flera: '', kod: true},
  {fil: `${DK}/editor/server.ts`, ord: 'Dockans editor', en: 'Dockans editor laddar den', flera: '', kod: true},
  {fil: `${DK}/editor/scen.ts`, ord: 'Dockans editor', en: 'Dockans editor laddar den', flera: '', kod: true},
  {fil: `${FI}/efterarbete/lagg-pa-bord.ts`, ord: 'Filmens efterarbete', en: 'Filmens efterarbete läser den', flera: '', kod: true},
  {fil: `${PE}/ny_dealer.py`, ord: 'En ny dealer ur bilder', en: 'En ny dealer ur bilder läser den', flera: '', kod: true},
  {fil: `${DK}/rorelsekatalog.json`, ord: 'Rörelseschemat', en: 'Rörelseschemat nämner den', flera: ''},
  {fil: `${DO}/prov/*/proof.json`, ord: 'Proven', en: 'Ett prov pekar på den', flera: 'prov pekar på den'},
  {fil: `${FI}/bibliotek/*/*.json`, ord: 'Filmregistret', en: 'Filmregistret nämner den', flera: 'filmregister nämner den'},
];

const TAL = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];
const ETT = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];
/** Ett tal i ord, stort i början ("Tre prov"); `ett` för ett-ord. */
export const talOrd = (n: number, ettOrd = false, stor = true): string => { const s = n < TAL.length ? (ettOrd ? ETT : TAL)[n] : String(n); return stor ? s[0].toUpperCase() + s.slice(1) : s; };

export type Anvandning = {ord: string; antal: number; fil: string; kod: boolean; text: string};

// ---- mätningen -------------------------------------------------------------------------------------------------
export type Matt = {bytes: number; files: number; newest: number};
const slash = (p: string) => p.replace(/\\/g, '/');
/** En mapps storlek, filer och senaste ändring: mappen och det under den, en mapp i taget, utan att följa länkar. skip: en fil
 *  som inte räknas (en fil som Git har). */
export function mat(abs: string, utom: readonly string[] = [], skip: (abs: string) => boolean = () => false): Matt {
  const m: Matt = {bytes: 0, files: 0, newest: 0};
  let st: Stats; try { st = lstatSync(abs); } catch { return m; }
  if (st.isSymbolicLink()) return m;
  if (st.isFile()) return skip(abs) ? m : {bytes: st.size, files: 1, newest: st.mtimeMs};
  const stack = [abs];
  while (stack.length) {
    const dir = stack.pop()!;
    let list; try { list = readdirSync(dir, {withFileTypes: true}); } catch { continue; }
    for (const e of list) {
      if (dir === abs && utom.includes(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile() && !skip(p)) { try { const s = lstatSync(p); m.bytes += s.size; m.files++; m.newest = Math.max(m.newest, s.mtimeMs); } catch { /* borta medan den mättes */ } }
    }
  }
  return m;
}

/**
 * Filerna som Git har under mapparna, från repots rot. Utan .git ovanför (en kopia, ett test) har Git inget. Svarar inte Git
 * (git finns inte i PATH, mappen .git går inte att öppna, "dubious ownership", ett svar för stort att läsa) är det ett
 * KanInteLasa: ett fel från Git är aldrig "inget ligger i Git", för då kunde raderingen ta det Git har.
 */
const gitMinne = new Map<string, {at: number; har: Set<string>}>();
export function gitHar(casino: string, mappar: readonly string[]): Set<string> {
  if (!mappar.length) return new Set();
  // Utan .git ovanför finns inget att fråga om (en kopia, ett test): ingen process startas.
  let d = path.resolve(casino); while (!existsSync(path.join(d, '.git'))) { const upp = path.dirname(d); if (upp === d) return new Set(); d = upp; }
  const nyckel = `${casino}|${mappar.join('|')}`, minns = gitMinne.get(nyckel);
  if (minns && Date.now() - minns.at < 5000) return minns.har;
  let out: string;
  // (--literal-pathspecs: varje mapp är en sökväg från disken, aldrig ett mönster, också om dess namn har en hakparentes)
  try { out = execFileSync('git', ['--literal-pathspecs', 'ls-files', '-z', '--', ...mappar], {cwd: casino, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, maxBuffer: 64 * 1024 * 1024}); }
  catch (error) {
    const e = error as NodeJS.ErrnoException & {stderr?: unknown};
    const varfor = e.code === 'ENOENT' ? 'git finns inte på datorn, eller inte i PATH' : String(e.stderr ?? '').trim().split('\n')[0].trim() || felkod(error).split('\n')[0];
    throw new KanInteLasa(`Git svarar inte (${varfor}): det Git har går inte att skilja från resten.`, {cause: error});
  }
  const har = new Set(out.split('\0').filter(Boolean).map(slash));
  gitMinne.set(nyckel, {at: Date.now(), har});
  return har;
}

/** Mapparna ett ställe står för: sig själv, eller varje mapp som `*` står för. */
export function mapparAv(casino: string, p: Pick<Plats, 'mapp'>): string[] {
  const delar = p.mapp.split('/');
  let ut = [''];
  for (const d of delar) {
    if (d !== '*') { ut = ut.map(u => u ? `${u}/${d}` : d); continue; }
    const nya: string[] = [];
    for (const u of ut) { let list; try { list = readdirSync(path.join(casino, u), {withFileTypes: true}); } catch { continue; } for (const e of list) if (e.isDirectory()) nya.push(u ? `${u}/${e.name}` : e.name); }
    ut = nya;
  }
  return ut.filter(u => existsSync(path.join(casino, u)));
}

// ---- enheterna -------------------------------------------------------------------------------------------------
export type Enhet = {
  /** Sökvägen från repots rot; för en figur med flera filer mappen och namnet före punkten (dockan/bygge/modeller/docka/standarddocka_grund). */
  id: string;
  plats: string;
  /** Vad den heter, i ord. */
  namn: string;
  bytes: number; files: number;
  /** Senast ändrad, ISO-dag och tid. */
  andrad: string;
  /** Filerna enheten är, från repots rot, när den är flera filer bredvid varandra; annars tom (mappen eller filen är id). */
  filer: string[];
  /** En fil som studion får visa som miniatyr, från repots rot, eller null. */
  bild: string | null;
  /** Var den används: filerna i PEKARE som nämner den, och sidan i studion som visar varje sak i stället (listas). */
  anvands: Anvandning[];
  /** Går att göra om gratis: stället säger det, eller enheten själv (en standarddocka byggs av sitt skript). Det enda svaret. */
  gratis: boolean;
  /** Ett prov eller dess original: om han har sagt sitt (proof-areas.ts hisWord: "domt", "vantar" på ett kort, "utan"). */
  dom?: Standing;
  /** Original som väntar men inget prov med samma namn visar dem i Granska. */
  utanProv?: boolean;
  /** Filer i enhetens mapp som Git har: de räknas inte och tas aldrig bort. */
  git?: number;
};

const MEDIA = /\.(?:png|jpe?g|webp|mp4|glb)$/i, BILD = /\.(?:png|jpe?g|webp)$/i;
const stor = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
/** Vad en enhet heter, ur namnet på disken: utan ändelse, med mellanslag. */
export function namnAv(namn: string): string {
  const s = namn.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/^standarddocka_/, 'docka ').replace(/^standardbord/, 'bord').replace(/[-_]+/g, ' ').trim();
  return s ? stor(s) : namn;
}
/** En persons namn: stor bokstav i varje del ("Anna Berg"). */
export const personNamn = (mapp: string) => mapp.split(/[-_]+/).filter(Boolean).map(stor).join(' ');
/** Det som byggs av sitt skript ur koden går att göra om gratis: grunddockan (dockan/bygge/bygg_docka.py)
 *  och livebordet (bygg_bord.py, också med markerbrickan). */
const BYGGS: Record<string, RegExp> = {dockor: /^standarddocka_grund$/, bord: /^standardbord_live(?:_bricka)?$/};
/** Det som sparas som referens fast ingen kod läser det: källornas egna dockor, Danilos och Frasses, byggda efter var sin
 *  kropp innan grunddockan fanns (Jakob 2026-11-29: "tror du inte dessa skulle kunna bära ett referensvärde"). Bygget gör
 *  dem inte längre, så de går inte att göra om; de räknas inte till det inget pekar på, och raderas bara på hans andra klick. */
export const REFERENS: Record<string, {enhet: RegExp; ord: string; text: string}> = {
  dockor: {enhet: /^standarddocka_(?:danilo|frasse)$/, ord: 'Referens', text: 'Källornas egna dockor, referens: källans egen docka, sparad att jämföra med'},
};
/** Lyftet en inspelning i editorn är gjord av, ur namnet (live-lyft-<lyftet>-…, live-sekvens-…-<delen>-…-<docka>), som Spegla
 *  (studion/server/spegla-routes.ts) och Schemat (studion/server/schema-routes.ts) hittar den; lyften är dockan/rorelser/lyft-*. */
export function lyftetFor(namn: string, lyften: readonly string[]): string | null {
  if (namn.startsWith('live-lyft-')) return [...lyften].sort((a, b) => b.length - a.length).find(l => `lyft-${namn.slice('live-lyft-'.length)}`.startsWith(`${l}-`)) ?? null;
  if (!namn.startsWith('live-sekvens-')) return null;
  const docka = namn.replace(/(?:-(?:nyckel|liv))+$/, '').split('-').at(-1) ?? '';
  return lyften.find(l => l.startsWith(`lyft-${docka}-`) && namn.includes(`-${l.slice(`lyft-${docka}-`.length)}-`)) ?? null;
}
/** En fil att visa för en enhet: en bild före en film före en modell, högst två nivåer ner. */
function bildI(casino: string, rel: string): string | null {
  const abs = path.join(casino, rel);
  let st; try { st = lstatSync(abs); } catch { return null; }
  if (st.isFile()) return MEDIA.test(rel) ? rel : null;
  if (!st.isDirectory()) return null;
  const funna: string[] = [];
  const titta = (dir: string, djup: number) => {
    let list; try { list = readdirSync(path.join(casino, dir), {withFileTypes: true}); } catch { return; }
    for (const e of list) { const r = `${dir}/${e.name}`; if (e.isFile() && MEDIA.test(e.name)) funna.push(r); else if (e.isDirectory() && djup < 2) titta(r, djup + 1); }
  };
  titta(rel, 0);
  const rang = (f: string) => BILD.test(f) ? 0 : /\.mp4$/i.test(f) ? 1 : 2;
  return funna.sort((a, b) => rang(a) - rang(b) || a.localeCompare(b))[0] ?? null;
}

type Rad = {rel: string; filer: string[]; namn: string};
/** Posterna ett ställe delas i: varje post i mappen (filer med samma stam ihop), eller en nivå ner. */
function poster(casino: string, p: Plats, mapp: string, git: ReadonlySet<string> = new Set()): Rad[] {
  // En fil som Git har är aldrig en enhet (bordets LICENSER.md, källistorna).
  const lista = (rel: string) => { try { return readdirSync(path.join(casino, rel), {withFileTypes: true}).filter(e => !e.isSymbolicLink() && !(e.isFile() && git.has(`${rel}/${e.name}`))); } catch { return []; } };
  const utom = new Set(p.utom ?? []);
  const namn = (e: {name: string; isDirectory(): boolean}) => p.id === 'personer' ? (e.isDirectory() ? personNamn(e.name) : `Bild utan person: ${namnAv(e.name).toLowerCase()}`) : namnAv(e.name);
  const barn = (rel: string, topp: boolean): Rad[] => {
    const ut: Rad[] = [], stammar = new Map<string, string[]>();
    for (const e of lista(rel)) {
      if (topp && utom.has(e.name)) continue;
      const r = `${rel}/${e.name}`;
      if (e.isFile() && p.stam) { const s = e.name.split('.')[0]; stammar.set(s, [...(stammar.get(s) ?? []), r]); }
      else ut.push({rel: r, filer: [], namn: namn(e)});
    }
    for (const [s, filer] of stammar) ut.push(filer.length === 1 ? {rel: filer[0], filer: [], namn: namnAv(s)} : {rel: `${rel}/${s}`, filer: filer.sort(), namn: namnAv(s)});
    return ut;
  };
  if (p.delning === 'barn') return barn(mapp, true);
  if (p.delning === 'barnbarn') return lista(mapp).filter(e => !utom.has(e.name)).flatMap(e => e.isDirectory() ? barn(`${mapp}/${e.name}`, false).map(r => ({...r, namn: `${p.under?.[e.name] ?? namnAv(e.name)}: ${r.namn}`})) : [{rel: `${mapp}/${e.name}`, filer: [], namn: namnAv(e.name)}]);
  return [];
}

/** Koden utan de rader som bara är kommentar (//, /*, * och i Python #). */
const utanKommentarer = (fil: string, text: string) => text.split('\n').filter(l => { const s = l.trimStart(); return !(fil.endsWith('.py') ? s.startsWith('#') : /^(?:\/\/|\/\*|\*)/.test(s)); }).join('\n');
/** Filerna ett mönster i PEKARE står för, från repots rot: en `*` i en mapp eller i filens namn. Strikt: en mapp som inte går att läsa är ett KanInteLasa. */
function pekarFiler(casino: string, monster: string): string[] {
  const delar = monster.split('/');
  let ut = [''];
  delar.forEach((d, i) => {
    if (!d.includes('*')) { ut = ut.map(u => u ? `${u}/${d}` : d); return; }
    const [fore, efter] = d.split('*'), sista = i === delar.length - 1;
    ut = ut.flatMap(u => listaStrikt(casino, u).filter(e => (sista ? !e.isDirectory() : e.isDirectory()) && e.name.startsWith(fore) && e.name.endsWith(efter) && e.name.length >= fore.length + efter.length).map(e => u ? `${u}/${e.name}` : e.name).sort());
  });
  return ut;
}
/** Texterna i PEKARE, lästa en gång. En fil som inte finns här pekar inte; en som inte går att läsa är ett KanInteLasa. */
export function pekarTexter(casino: string): {fil: string; text: string; def: (typeof PEKARE)[number]}[] {
  const ut: {fil: string; text: string; def: (typeof PEKARE)[number]}[] = [];
  for (const def of PEKARE) for (const fil of pekarFiler(casino, def.fil)) {
    const text = lasStrikt(casino, fil);
    if (text === null) continue; // finns inte här
    const last = def.kod ? utanKommentarer(fil, text) : text;
    ut.push({fil, text: def.bygger ? [last, ...def.bygger(text)].join('\n') : last, def});
  }
  return ut;
}
/** Ett namn eller en sökväg som den står ensam i en text: inte inuti ett längre namn. */
export const avgransad = (namn: string) => new RegExp(`(?<![A-Za-z0-9_-])${namn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_-])`);
/** Ett namn som är så eget att en träff är en pekare: med bokstäver, och med bindestreck, understreck eller siffra, eller
 *  långt (inte "status", och inte ett datum som "2026-11-26"). */
const eget = (namn: string) => /[a-zåäö]{2}/i.test(namn) && (/[-_0-9]/.test(namn) ? namn.length >= 5 : namn.length >= 9);
/** Namnen en enhet nämns med: sitt eget, och en docka också utan "standarddocka_" (editorn öppnar ?modell=grund_prov). */
export function namnFor(id: string): string[] {
  const namn = id.split('/').at(-1)!.replace(/\.[a-z0-9]{2,5}$/i, '');
  return [namn, namn.replace(/^standarddocka_/, '')].filter((n, i, a) => a.indexOf(n) === i && eget(n));
}
/** Var en enhet används: varje fil i PEKARE som nämner dess namn (hela namnet, inte inuti ett längre) eller dess sökväg från
 *  sitt projekts mapp (media/rooms/monaco.jpg i scenen/: ett kort namn är en pekare när hela vägen står där), räknad per slag. */
export function anvandningAv(id: string, texter: ReturnType<typeof pekarTexter>): Anvandning[] {
  const vag = id.split('/').slice(1), per = new Map<string, Anvandning>();
  const re = [...namnFor(id), ...(vag.length > 1 ? [vag.join('/')] : [])].map(avgransad);
  if (!re.length) return [];
  for (const t of texter) {
    if (t.fil.startsWith(id + '/') || t.fil === id) continue; // ett prov pekar inte på sig självt
    if (!re.some(r => r.test(t.text))) continue;
    const e = per.get(t.def.ord) ?? {ord: t.def.ord, antal: 0, fil: t.fil, kod: !!t.def.kod, text: ''};
    e.antal++; e.text = e.antal > 1 && t.def.flera ? `${talOrd(e.antal, false)} ${t.def.flera}` : t.def.en; per.set(t.def.ord, e);
  }
  return [...per.values()];
}

export type PlatsMatt = Plats & Matt & {mappar: string[]; enheter: Enhet[]; okand?: boolean};
/** Det studion vet om ett prov: titel, område, hans ord (hisWord) och domarens dom (proof.json domare, aldrig hans). */
/** fallt: han har dömt hela provet Inte bra (anteckningen om provet, inte om en fil) och inte sagt Bra om något i det. */
export type ProvInfo = {titel: string | null; omrade: string | null; dom: Standing; bra: number; inteBra: number; fallt: boolean; obesvarat: boolean; domare: string | null; extern: string | null; oenig: boolean};
export type Karta = {
  gjord: string;
  platser: PlatsMatt[];
  perSlag: {slag: Slag; ord: string; bytes: number; files: number; platser: number}[];
  totalt: {bytes: number; files: number; utanPekare: number; utanPekareBytes: number; vantar: number; vantarBytes: number; tillfalligtBytes: number};
  saknas: {register: string; sokvag: string}[];
  prov: Record<string, ProvInfo>;
};

/** Okända mappar under rötterna: visas ändå, så att inget kan komma till utan att synas. Inget i dem raderas härifrån förrän
 *  mappen står i kartan: först då är det sagt vad den är och vilka register som pekar på den. */
export function okanda(casino: string): Plats[] {
  const kanda = new Set(PLATSER.map(p => p.mapp)), extra: Plats[] = [];
  for (const rot of ROTTER) { let list; try { list = readdirSync(path.join(casino, rot), {withFileTypes: true}); } catch { continue; } for (const e of list) if (e.isDirectory() && !kanda.has(`${rot}/${e.name}`)) extra.push({id: `okand-${slash(`${rot}/${e.name}`).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`, mapp: `${rot}/${e.name}`, namn: `En mapp som kartan inte känner (${e.name})`, slag: 'tillfalligt', projekt: rot.split('/')[0], git: false, ignore: null, register: [], lasare: ['ingen'], gratis: false, delning: 'barn', visas: 'media', radera: 'aldrig', aldrig: 'Kartan känner inte mappen: skriv in den i karta.ts, så går det i den att radera.'}); }
  return extra;
}

/** Hans ord om proven: korten i Beslut och anteckningarna i Prov, som hisWord läser dem. */
export type HansOrd = {cards: {proof?: string; answer: unknown}[]; notes: {proof?: string; file?: string | null; choice?: string | null}[]};
/** Hans ord, eller inga där filen inte finns. Ett register som inte går att läsa eller inte är JSON är ett KanInteLasa: då är hans ord okända, aldrig inga. */
export function hansOrd(casino: string): HansOrd {
  const lista = (rel: string, falt: 'decisions' | 'notes') => {
    const v = jsonStrikt(casino, rel);
    if (v === null) return [];
    const x = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>)[falt] : null;
    if (x === undefined) return [];
    if (!Array.isArray(x)) throw new KanInteLasa(`${rel} går inte att läsa: ${falt} är ingen lista.`);
    return x;
  };
  return {cards: lista(`${DO}/beslut.json`, 'decisions'), notes: lista(`${DO}/anteckningar.json`, 'notes')};
}
/** Proven: titeln, området, hans ord och domarens dom, ur varje proof.json. */
export function provInfo(casino: string, ord: HansOrd = hansOrd(casino)): Map<string, ProvInfo> {
  const ut = new Map<string, ProvInfo>(), mapp = path.join(casino, DO, 'prov');
  let list: string[] = []; try { list = readdirSync(mapp, {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name); } catch { /* inga prov */ }
  for (const id of list) {
    let p: {title?: unknown; area?: unknown; domare?: {dom?: unknown; extern?: {dom?: unknown} | null; oenig?: unknown}} | null = null;
    try { p = JSON.parse(readFileSync(path.join(mapp, id, 'proof.json'), 'utf8')); } catch { /* utan beskrivning */ }
    const mine = ord.notes.filter(n => n.proof === id);
    ut.set(id, {titel: typeof p?.title === 'string' ? p.title : null, omrade: typeof p?.area === 'string' ? p.area : null, dom: hisWord(id, ord.cards, ord.notes),
      bra: mine.filter(n => n.choice === 'bra').length, inteBra: mine.filter(n => n.choice === 'inte-bra').length,
      fallt: mine.some(n => n.file == null && n.choice === 'inte-bra') && !mine.some(n => n.choice === 'bra'), obesvarat: ord.cards.some(c => c.proof === id && !c.answer),
      domare: typeof p?.domare?.dom === 'string' ? p.domare.dom : null, extern: typeof p?.domare?.extern?.dom === 'string' ? p.domare.extern.dom : null, oenig: p?.domare?.oenig === true});
  }
  return ut;
}

/** Det ett ställe behöver av det som redan är läst, så att kartan läser varje sak en gång. */
export type Las = {texter: ReturnType<typeof pekarTexter>; git: ReadonlySet<string>; ord: HansOrd; prov: Map<string, ProvInfo>; enheter?: boolean};
/** Allt ett ställe behöver, läst för just det (verktyget som raderar läser bara stället det frågas om). */
export function lasFor(casino: string, p: Plats): Las {
  const ord = hansOrd(casino);
  return {texter: pekarTexter(casino), git: gitHar(casino, mapparAv(casino, p)), ord, prov: provInfo(casino, ord)};
}

/** Ett ställe mätt, med sina enheter. */
export function platsMatt(casino: string, p: Plats, ctx: Las): PlatsMatt {
  const mappar = mapparAv(casino, p);
  // Ett ställe vars mapp ett annat ställe står i (slask/* och slask/*/granska): det inre räknas bara där det står.
  const inre = PLATSER.filter(q => q !== p && q.mapp.startsWith(p.mapp + '/')).map(q => q.mapp.split('/').at(-1)!);
  const utom = [...(p.utom ?? []), ...inre.filter(n => n !== '*')];
  const rel = (abs: string) => slash(path.relative(casino, abs));
  const avGit = p.git ? () => false : (abs: string) => ctx.git.has(rel(abs));
  let m: Matt = {bytes: 0, files: 0, newest: 0};
  const enheter: Enhet[] = [];
  // Hans ord om ett prov (hisWord), och om originalen i slasken som bär ett provs namn; de senare säger också när inget prov visar dem.
  const domOf = (namn: string) => ({dom: hisWord(namn, ctx.ord.cards, ctx.ord.notes), ...(p.vantar && !ctx.prov.has(namn) ? {utanProv: true} : {})});
  if (ctx.enheter !== false && p.delning !== 'ingen') {
    // (the lifts a recording is made of, which Spegla and Schemat show: a folder of motions that cannot be read is a KanInteLasa, never no lifts)
    const lyften = p.id === 'inspelningar' ? listaStrikt(casino, `${DK}/rorelser`).map(e => e.name).filter(f => /^lyft-.*\.json$/.test(f)).map(f => f.slice(0, -5)) : null;
    for (const mapp of mappar) for (const r of poster(casino, p, mapp, ctx.git)) {
      const mm = r.filer.length ? r.filer.map(f => mat(path.join(casino, f))).reduce((a, b) => ({bytes: a.bytes + b.bytes, files: a.files + b.files, newest: Math.max(a.newest, b.newest)}), {bytes: 0, files: 0, newest: 0}) : mat(path.join(casino, r.rel), [], avGit);
      const git = r.filer.length ? 0 : [...ctx.git].filter(g => g.startsWith(`${r.rel}/`)).length;
      if (git && !mm.files) continue; // bara det Git har: ingen enhet
      const sista = r.rel.split('/').at(-1)!, stam = sista.split('.')[0];
      // Ett prov heter som dess beskrivning säger (proof.json); original i slasken efter sitt projekt.
      const referens = REFERENS[p.id]?.enhet.test(stam) ? REFERENS[p.id] : null;
      const namn = p.id === 'prov' ? ctx.prov.get(sista)?.titel ?? r.namn : p.mapp.includes('*') ? `${personNamn(r.rel.split('/')[1])}: ${r.namn}` : referens ? `${r.namn} (källans egen docka, referens)` : r.namn;
      enheter.push({id: r.rel, plats: p.id, namn, bytes: mm.bytes, files: mm.files, andrad: mm.newest ? new Date(mm.newest).toISOString() : '', filer: r.filer,
        bild: p.visas === 'media' ? (r.filer.length ? r.filer.find(f => BILD.test(f)) ?? r.filer.find(f => MEDIA.test(f)) ?? null : bildI(casino, r.rel)) : null,
        anvands: [...(p.listas ? [{ord: p.listas.sida, antal: 1, fil: '', kod: false, text: p.listas.text}] : []), ...(referens ? [{ord: referens.ord, antal: 1, fil: '', kod: false, text: referens.text}] : []), ...anvandningAv(r.rel, ctx.texter),
          ...(lyften && [r.rel, ...r.filer].some(f => f.endsWith('.mp4')) && lyftetFor(stam, lyften) ? [{ord: 'Spegla och Schemat', antal: 1, fil: `${ST}/server/spegla-routes.ts`, kod: true, text: 'Spegla och Schemat visar den'}] : [])],
        gratis: p.gratis || !!BYGGS[p.id]?.test(stam), ...(p.vantar || p.id === 'prov' ? domOf(sista) : {}), ...(git ? {git} : {})});
    }
  }
  for (const mapp of mappar) { const x = mat(path.join(casino, mapp), utom, avGit); m = {bytes: m.bytes + x.bytes, files: m.files + x.files, newest: Math.max(m.newest, x.newest)}; }
  return {...p, ...m, mappar, enheter: enheter.sort((a, b) => b.bytes - a.bytes), ...(p.id.startsWith('okand-') ? {okand: true} : {})};
}

const SAKER = /^[A-Za-z0-9._][A-Za-z0-9._ -]*$/;
/** Varför en sökväg inte kan vara en enhet i kartan (bakåtsnedstreck, .., en tom eller konstig del, en absolut väg), eller null. */
export function osakerSokvag(id: unknown): string | null {
  if (typeof id !== 'string' || !id || id.length > 400) return 'Ingen sökväg.';
  if (id.includes('\\') || id.startsWith('/') || /^[A-Za-z]:/.test(id)) return 'Sökvägen ska räknas från repots rot med snedstreck framåt.';
  if (id.split('/').some(d => d === '..' || d === '.' || !SAKER.test(d) || /^\.env/i.test(d))) return 'Sökvägen går utanför kartan.';
  return null;
}
/** Stället en sökväg ligger i, ur kartan (det mest precisa först), med mappen den ligger i; null utanför kartan. Läser inte disken. */
export function platsFor(id: string, platser: readonly Plats[] = PLATSER): {plats: Plats; mapp: string} | null {
  if (osakerSokvag(id)) return null;
  const delar = id.split('/');
  for (const p of [...platser].sort((a, b) => b.mapp.split('/').length - a.mapp.split('/').length)) {
    const m = p.mapp.split('/');
    if (delar.length <= m.length || !m.every((d, i) => d === '*' || d === delar[i])) continue;
    if (p.utom?.includes(delar[m.length])) continue;
    return {plats: p, mapp: delar.slice(0, m.length).join('/')};
  }
  return null;
}
/** Bilder, filmer och modeller som studion får visa som miniatyr. */
export const VISBAR = /\.(?:png|jpe?g|webp|mp4|glb)$/i;
/** Varför studion inte får visa en fil, eller null. live-bj (film och bilder av riktiga dealrar) och ditt foto aldrig. */
export function visasInte(rel: string, platser: readonly Plats[] = PLATSER): string | null {
  const fel = osakerSokvag(rel); if (fel) return fel;
  if (rel.startsWith(`${LB}/`) || rel.split('/').includes('private') || /(^|\/)\.env/i.test(rel)) return 'Visas aldrig.';
  if (!VISBAR.test(rel)) return 'Bara bilder, filmer och modeller visas.';
  const hit = platsFor(rel, platser);
  if (!hit || hit.plats.visas !== 'media' || hit.plats.git) return 'Visas inte.';
  return null;
}

/** Det som inget pekar på: ingen fil i PEKARE nämner det och ingen sida i studion visar det av sig själv. Det tillfälliga
 *  (slasken, kontrollbilderna) har ingen pekare av sin natur och räknas för sig. */
export const ingetPekarPa = ({e, p}: {e: Pick<Enhet, 'anvands'>; p: Pick<Plats, 'git' | 'slag' | 'radera'>}): boolean => !p.git && p.slag !== 'tillfalligt' && !e.anvands.length && p.radera === 'ja';

/** Hela kartan: varje ställe mätt, med sina enheter (enheter: false mäter bara ställena). */
export function karta(casino = CASINO, o: {enheter?: boolean} = {}): Karta {
  const medEnheter = o.enheter !== false;
  const alla0 = [...PLATSER, ...okanda(casino)];
  const ord = hansOrd(casino), prov = provInfo(casino, ord);
  const ctx: Las = {texter: medEnheter ? pekarTexter(casino) : [], git: gitHar(casino, alla0.flatMap(p => mapparAv(casino, p))), ord, prov, enheter: medEnheter};
  const platser = alla0.map(p => platsMatt(casino, p, ctx));
  const perSlag = SLAG_ORDNING.map(slag => { const ps = platser.filter(p => p.slag === slag); return {slag, ...SLAG[slag], bytes: ps.reduce((s, p) => s + p.bytes, 0), files: ps.reduce((s, p) => s + p.files, 0), platser: ps.length}; }).filter(s => s.platser);
  const alla = platser.flatMap(p => p.enheter.map(e => ({e, p})));
  const fri = alla.filter(ingetPekarPa);
  // Det som väntar på hans dom: ett prov, eller original med ett provs namn, som han inte har sagt sitt om (hisWord).
  const vant = alla.filter(({e}) => e.dom !== undefined && e.dom !== 'domt');
  return {
    gjord: new Date().toISOString(),
    platser,
    perSlag,
    totalt: {bytes: platser.reduce((s, p) => s + p.bytes, 0), files: platser.reduce((s, p) => s + p.files, 0), utanPekare: fri.length, utanPekareBytes: fri.reduce((s, {e}) => s + e.bytes, 0), vantar: vant.length, vantarBytes: vant.reduce((s, {e}) => s + e.bytes, 0), tillfalligtBytes: platser.filter(p => p.slag === 'tillfalligt').reduce((s, p) => s + p.bytes, 0)},
    saknas: medEnheter ? saknas(casino) : [],
    prov: Object.fromEntries(prov),
  };
}

// ---- det registren pekar på som saknas -------------------------------------------------------------------------
// En pekare börjar där sökvägen börjar: inte inuti en längre ("runs/…/scene-assets/x.png", "tools/room-study/assets/…").
const PEKAR = /(?<![A-Za-z0-9_.\/-])(?:\.\.\/[a-z-]+\/)?(?:assets|media|output|input|inspelningar)\/[A-Za-z0-9_.\-/]+\.[A-Za-z0-9]{2,5}(?![A-Za-z0-9_/-])/g;
/** Materialens filer: varje "file" i en lista "maps" (också under "generated"), där scenen läser dem (scenen/bord.ts MATERIALS). En kartas källbild står i registret som något som inte finns på datorn och är ingen pekare. */
function materialensFiler(text: string): string[] {
  const ut: string[] = [];
  const ga = (v: unknown): void => {
    if (Array.isArray(v)) { v.forEach(ga); return; }
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if (k === 'maps' && Array.isArray(x)) for (const m of x) if (typeof m?.file === 'string') ut.push(`${SC}/media/materials/${m.file}`);
      ga(x);
    }
  };
  ga(JSON.parse(text));
  return ut;
}
/** Registren vars filpekare ska finnas på datorn: filen, och filerna den pekar på (från repots rot). */
export const REGISTER: readonly {fil: string; pekar: (text: string) => string[]}[] = [
  // Rummen: varje sökväg i media/ (och de andra mapparna PEKAR känner), räknad från scenen/.
  {fil: `${SC}/rum.json`, pekar: text => (text.match(PEKAR) ?? []).map(hit => path.posix.normalize(`${SC}/${hit}`))},
  {fil: `${SC}/material.json`, pekar: materialensFiler},
];
/** Filerna ett register pekar på som inte finns här. Ett register som inte finns pekar inte; ett som inte går att läsa är ett KanInteLasa. */
export function saknas(casino: string): {register: string; sokvag: string}[] {
  const ut: {register: string; sokvag: string}[] = [], sett = new Set<string>();
  for (const r of REGISTER) {
    const text = lasStrikt(casino, r.fil);
    if (text === null) continue;
    let pekar: string[];
    try { pekar = r.pekar(text); } catch (error) { throw new KanInteLasa(`${r.fil} går inte att läsa: den är inte giltig JSON.`, {cause: error}); }
    for (const p of pekar) {
      const sokvag = slash(p);
      if (osakerSokvag(sokvag) || sett.has(sokvag)) continue;
      sett.add(sokvag);
      if (!existsSync(path.join(casino, sokvag))) ut.push({register: r.fil, sokvag});
    }
  }
  return ut;
}

// ---- utskriften ------------------------------------------------------------------------------------------------
/** En storlek i ord: samma funktion som studion (studion/sidor/lib/proof-areas.ts sizeWord), så att Prov och Biblioteket säger samma tal. */
export const storlek = sizeWord;
function oversikt(k: Karta): string {
  const rader = [`Lagringen i repot: ${storlek(k.totalt.bytes)} i ${k.totalt.files.toLocaleString('sv-SE')} filer på ${k.platser.length} ställen.`,
    `Inget pekar på ${k.totalt.utanPekare} enheter (${storlek(k.totalt.utanPekareBytes)}); ${k.totalt.vantar} väntar på Jakobs dom (${storlek(k.totalt.vantarBytes)}); tillfälligt ${storlek(k.totalt.tillfalligtBytes)}.`, ''];
  for (const s of k.perSlag) {
    rader.push(`${s.ord}, ${storlek(s.bytes)}`);
    for (const p of k.platser.filter(p => p.slag === s.slag).sort((a, b) => b.bytes - a.bytes))
      rader.push(`  ${p.mapp.padEnd(44)} ${storlek(p.bytes).padStart(10)}  ${String(p.files).padStart(6)} filer${p.enheter.length ? `, ${p.enheter.length} enheter` : ''}${p.git ? ', Git har den' : ''}${p.gratis ? ', går att göra om gratis' : ''}${p.okand ? ', OKÄND' : ''}`);
  }
  rader.push('', k.saknas.length ? `Registren pekar på ${k.saknas.length} filer som inte finns här:` : 'Allt registren pekar på finns här.');
  const per = new Map<string, number>(); for (const s of k.saknas) per.set(s.register, (per.get(s.register) ?? 0) + 1);
  for (const [r, n] of per) rader.push(`  ${r}: ${n}`);
  return rader.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const k = karta(CASINO);
    if (process.argv.includes('--json')) console.log(JSON.stringify(k));
    else console.log(oversikt(k));
  } catch (error) {
    // (studions Bibliotek visar felets sista rad: studion/server/lager-routes.ts)
    if (!(error instanceof KanInteLasa)) throw error;
    console.error(`Kartan går inte att göra: ${error.message}`);
    process.exitCode = 1;
  }
}
