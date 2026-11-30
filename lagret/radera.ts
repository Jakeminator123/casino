// Radera på riktigt (Jakob 2026-11-27: "absolut kunna hårt radera dockor, videos, rörelser, bord och mycket annat i Dealer
// Studio, som direkt faktiskt raderar saker på riktigt också"): en enhet ur kartan (lagret/karta.ts) tas från disken, för
// gott. Det enda sättet att radera, för hans klick i studion (Biblioteket, Prov; vägarna i studion/server/lager-routes.ts kör
// kommandoraden nedan i en egen process) och för en agent:
//   node lagret/radera.ts <enhet> [--vem <namn>]        frågan: vad som raderas, följden i hans ord, och om den kräver ett andra klick
//   node lagret/radera.ts <enhet> --ja [--vem <namn>]   raderingen (--ja är också det andra klicket); --json ger svaret som data
// Kvittot i .runtime/cleanup/ säger vem som raderade (Jakob i studion, en agents sida i studion, eller agenten som körde
// kommandot) och varje fil som gick; ett fel som lämnade filer åt sidan får också sitt kvitto, med vilka de är och vilka som
// kom tillbaka. Kommandoradens ord ger aldrig hans namn: bara studions server säger att ett klick var hans (vemAv).
// Varje ställe i kartan raderas på samma sätt. Det som avgör en radering läses aldrig som "inget": svarar inte Git, eller går
// hans ord eller en fil som pekar på enheten inte att läsa (lagret/karta.ts KanInteLasa), vägras raderingen med de orden.
// Skyddet mot ett felklick är frågan. Ett andra klick kräver (niva 'skyddad'): det som inte går att göra om gratis, det som
// är betalt, ett prov som väntar på hans dom eller där han har sagt Bra, original till ett prov, och det som koden laddar
// eller ett register pekar på. Med ett klick går (niva 'fri'): det som går att göra om gratis, och ett prov han har dömt
// Inte bra. Aldrig erbjudet ('aldrig'): det Git har, också inne i en enhet (det står kvar när resten tas), hans domar och
// anteckningar, korten i Beslut, hans sparade val, liggarna över betalda anrop, programmen, indata till ett bygge och
// livebordets film. Vägrat ('vagras'): det som ett kort i Beslut nämner (svara på kortet, så tas det bort när svaret är
// utfört), ett lås för en körning, och en enhet med en länk i.
// Ordningen gör att ett fel aldrig lämnar något halvt, allt under raderingens lås (lagret/set-aside.ts DELETION_LOCK, en
// radering i taget): (1) allt prövas; (2) varje fil flyttas åt sidan (lagret/set-aside.ts), och en som hålls av ett annat
// program flyttar tillbaka de andra och stoppar raderingen; (3) mappens märke skrivs sist, i ett steg, och faller det
// flyttas filerna tillbaka; (4) först då raderas mappen åt sidan. Det en stoppad radering lämnade rättas av nästa
// (sweep), före allt annat. Ingen radering rättar i dag ett register, så märket är stegets enda text.
import {existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {KanInteLasa, PLATSER, avgransad, gitHar, lasFor, lasStrikt, okanda, osakerSokvag, platsFor, platsMatt, storlek, talOrd, type Enhet, type Las, type Plats, type PlatsMatt, type ProvInfo} from './karta.ts';
import {DELETION_LOCK, HOLD, LeftAside, MARK_TEXT, leftWords, setAside, sweep, type Aside, type Left, type Waiting} from './set-aside.ts';
import {textStep, withLock} from './write-lock.ts';

/** Repots rot: mappen ovanför den här filens (lagret/). Låset, mapparna åt sidan och kvittona ligger i dess .runtime/. */
export const CASINO = path.resolve(import.meta.dirname, '..');
const BESLUT = 'domen/beslut.json';
const LANK = 'En fil i den är en länk eller ingen vanlig fil: den raderas inte härifrån.';

export type Niva = 'fri' | 'skyddad' | 'vagras' | 'aldrig';
/** En följd i hans ord; skyddar: den kräver ett andra klick. */
export type Orsak = {text: string; skyddar: boolean};
export type Fraga = {
  id: string; namn: string; plats: string | null; platsNamn: string;
  niva: Niva;
  /** Följderna, i hans ord ("Det väntar på dig: du har inte sagt något om det."). */
  orsaker: Orsak[];
  /** Varför den inte raderas (vagras, aldrig), eller null. */
  vagras: string | null;
  bytes: number; files: number;
};
/** fel: vad som gick fel efter att märket var skrivet (det står i kvittot också); inget flyttades tillbaka. */
export type Raderat = {id: string; raderat: string[]; bytes: number; vagrat: string | null; vem: string; fel?: string;
  /** Med fel: filerna ligger kvar åt sidan (mappen gick inte att radera); utan det är de borta från datorn. */
  kvarAtSidan?: boolean;
  /** Raderingar åt sidan som svepet före den här inte kunde rätta (lagret/set-aside.ts): ett beslut, eller nästa svep. */
  vantar?: Waiting[]};
/** Vem som raderar, som kvittot säger det: en agent som körde kommandot, hans klick i studion, eller en agents sida där. */
export const AGENT = 'en agent på kommandoraden', JAKOB = 'Jakob i studion', AGENTS_SIDA = 'en agents sida i studion';
/**
 * Så säger studions server vem som klickade (studion/server/lager-routes.ts klickAv): 'jakob' eller 'agent' i den här
 * variabeln, i miljön den ger sin egen barnprocess. Ingen flagga på kommandoraden gör det.
 */
export const STUDIONS_KLICK = 'DEALER_KLICK';
/**
 * Vem kvittot säger att det var. Kommandoradens ord ger aldrig hans namn: --vem <namn> blir alltid "en agent på
 * kommandoraden (<namn>)", vad namnet än är. Bara studions server säger att ett klick var hans eller en agents sidas.
 */
export function vemAv(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): string {
  const i = argv.indexOf('--vem'), namn = i >= 0 ? argv[i + 1]?.trim() : undefined, klick = env[STUDIONS_KLICK];
  return klick === 'jakob' ? JAKOB : klick === 'agent' ? AGENTS_SIDA : namn ? `${AGENT} (${namn})` : AGENT;
}

// ---- att läsa ---------------------------------------------------------------------------------------------------
/** En radering som inte kan läsa det som avgör den: vägran, med vad som inte gick att läsa. */
const OKANT = (error: KanInteLasa) => `${error.message} Inget raderas förrän det går.`;
/** Det ett anrop kastar som KanInteLasa, som vägranens ord; annat kastas vidare. */
function lasbart<T>(las: () => T): {varde: T; fel: null} | {varde: null; fel: string} {
  try { return {varde: las(), fel: null}; } catch (error) { if (error instanceof KanInteLasa) return {varde: null, fel: OKANT(error)}; throw error; }
}
const inne = (rel: string, unit: string) => rel === unit || rel.startsWith(`${unit}/`);
const minuterOrd = (n: number) => n === 1 ? 'en minut' : `${n} minuter`;
const ord = (error: unknown) => error instanceof Error ? error.message : String(error);
const slash = (p: string) => p.split(path.sep).join('/');

/** Provets mappar i slasken som väntar på hans dom: slask/<projekt>/granska/<id>. En slask som inte går att läsa är ett KanInteLasa: provets original är då okända, aldrig inga. */
function slaskenAv(casino: string, id: string): string[] {
  let list: string[] = [];
  try { list = readdirSync(path.join(casino, 'slask'), {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new KanInteLasa(`slask/ går inte att läsa (${(error as NodeJS.ErrnoException).code ?? ord(error)}): provets original där är okända.`, {cause: error}); }
  return list.map(p => `slask/${p}/granska/${id}`).filter(d => existsSync(path.join(casino, d)));
}
// ---- det som håller en enhet kvar tills pekaren är borta: ett kort i Beslut --------------------------------------
/** Varje text i ett JSON-värde, var för sig, nycklarna också (en fil som inte är JSON läses som en enda text). */
function texterI(text: string): string[] {
  const ut: string[] = [], ga = (v: unknown): void => { if (typeof v === 'string') ut.push(v); else if (Array.isArray(v)) v.forEach(ga); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { ut.push(k); ga(x); } };
  try { ga(JSON.parse(text)); } catch { return text ? [text] : []; }
  return ut;
}
/**
 * Om någon av texterna nämner det som raderas: med sin sökväg (från repots rot eller från sitt projekts mapp, som en hel följd
 * av mappar i en längre sökväg också), eller med sitt namn stående för sig. Ett namn med filändelse (a.png) är ett filnamn
 * hur kort det än är, och räknas. Ett namn utan ändelse räknas när det har sex tecken eller ett bindestreck: ett kortare är
 * ett för vanligt ord (film, bord) för att ett kort som säger det ska hålla en sak kvar.
 */
export function namner(texter: readonly string[], delar: readonly string[]): boolean {
  const vagar = delar.flatMap(d => { const s = d.split('/'); return s.length > 2 ? [d, s.slice(1).join('/')] : [d]; });
  const namn = [...new Set(delar.map(d => d.split('/').at(-1)!))].filter(n => n.length >= 6 || n.includes('-') || /[^.]\.[A-Za-z0-9]{1,5}$/.test(n)).map(avgransad);
  return texter.some(t => namn.some(r => r.test(t))
    || (t.replace(/\\/g, '/').match(/[A-Za-z0-9_.-]+(?:\/+[A-Za-z0-9_.-]+)+/g) ?? []).some(funnen => { const hel = `/${funnen.replace(/\/+/g, '/').replace(/[.,]+$/, '')}/`; return vagar.some(v => hel.includes(`/${v}/`)); }));
}
// ---- enheten och det som går --------------------------------------------------------------------------------------
/** git: filerna Git har under stället. */
type Hittad = {plats: Plats | null; pm: PlatsMatt | null; enhet: Enhet | null; prov: Map<string, ProvInfo>; git: ReadonlySet<string>; fel: string | null};
function hitta(casino: string, id: string): Hittad {
  const tom = {pm: null, enhet: null, prov: new Map<string, ProvInfo>(), git: new Set<string>()};
  const osaker = osakerSokvag(id); if (osaker) return {plats: null, ...tom, fel: osaker};
  const alla = [...PLATSER, ...okanda(casino)], hit = platsFor(id, alla);
  if (!hit) {
    // Ett helt ställe (bordets kortbilder, en mapp med media): dess eget skäl, eller sakerna i det en i taget.
    const hel = alla.find(p => p.mapp === id);
    if (hel) return {plats: hel, ...tom, fel: hel.radera === 'aldrig' || hel.git ? null : 'Det är ett helt ställe: radera sakerna i det en i taget.'};
    return {plats: null, ...tom, fel: existsSync(path.join(casino, id)) ? 'Det är ingen sak i kartan: det raderas inte här.' : 'Det finns inte här.'};
  }
  const p = hit.plats;
  if (p.radera === 'aldrig' || p.git) return {plats: p, ...tom, fel: null};
  // Vad Git har, hans ord och det som pekar på stället: går något av det inte att läsa raderas inget.
  const last = lasbart<Las>(() => lasFor(casino, p));
  if (last.fel !== null) return {plats: p, ...tom, fel: last.fel};
  const ctx = last.varde;
  if (ctx.git.has(id)) return {plats: p, ...tom, fel: 'Git har den: kod och register raderas inte från studion.'};
  const matt = lasbart(() => platsMatt(casino, p, ctx));
  if (matt.fel !== null) return {plats: p, ...tom, fel: matt.fel};
  const pm = matt.varde, enhet = pm.enheter.find(e => e.id === id) ?? null;
  return {plats: p, pm, enhet, prov: ctx.prov, git: ctx.git, fel: enhet ? null : existsSync(path.join(casino, id)) ? 'Det är ingen sak i kartan: det raderas inte här.' : 'Det finns inte här.'};
}
/** Filerna och mapparna enheten är, från repots rot. */
const delarAv = (e: Enhet) => e.filer.length ? e.filer : [e.id];

/**
 * Varför en del inte tas (en osäker väg, det Git har, en länk, något utanför stället), eller null. Ingen mapp på vägen dit
 * får vara en länk, ända upp till diskens rot: det som raderas ska ligga där sökvägen säger, i den här utcheckningen.
 */
function hinderFor(casino: string, rel: string, mapp: string, git: ReadonlySet<string>): string | null {
  const fel = osakerSokvag(rel); if (fel) return fel;
  if (git.has(rel)) return `${rel}: Git har den.`;
  try {
    const abs = path.resolve(casino, rel), rot = realpathSync(path.join(casino, mapp));
    for (let p = abs; ; p = path.dirname(p)) {
      if (lstatSync(p).isSymbolicLink()) return p === abs ? `${rel} är en länk: den raderas inte härifrån.` : `${rel} nås genom en länk (${p}): den raderas inte härifrån.`;
      if (p === path.dirname(p)) break;
    }
    const r = path.relative(rot, realpathSync(abs));
    if (!r || r.startsWith('..') || path.isAbsolute(r)) return `${rel} ligger inte i stället.`;
  } catch (error) { return `${rel}: ${ord(error)}`; }
  return null;
}
/** Filerna en del tar med sig, från repots rot: en fil själv; i en mapp varje fil och länk utom det Git har, som står kvar. */
function filerAv(casino: string, rel: string, git: ReadonlySet<string>): string[] {
  if (!lstatSync(path.join(casino, rel)).isDirectory()) return [rel];
  return readdirSync(path.join(casino, rel), {withFileTypes: true}).flatMap(x => { const q = `${rel}/${x.name}`; return x.isDirectory() ? filerAv(casino, q, git) : git.has(q) ? [] : [q]; });
}
/** Om en fil är en vanlig fil som ligger där sökvägen säger, i sitt ställe: ingen länk, och ingen mapp på vägen som är en. */
function vanligFil(casino: string, rel: string, mapp: string): boolean {
  try {
    const abs = path.join(casino, rel), rot = path.join(casino, mapp), st = lstatSync(abs);
    return !st.isSymbolicLink() && st.isFile() && realpathSync(abs) === path.join(realpathSync(rot), path.relative(rot, abs));
  } catch { return false; }
}
/**
 * Det en radering tar: enhetens delar, och ett provs original i slasken (slask/<projekt>/granska/<provet>), var och en med
 * mappen den ska ligga i, och filerna i dem. git: det Git har under de mapparna, som står kvar. fel: varför det inte tas.
 */
type Tas = {delar: [string, string][]; filer: string[]; fel: string | null; lank: boolean};
function detSomTas(casino: string, h: Hittad): Tas {
  const e = h.enhet!, p = h.plats!;
  const delar: [string, string][] = delarAv(e).filter(d => existsSync(path.join(casino, d))).map(d => [d, h.pm!.mappar.find(m => inne(d, m)) ?? p.mapp]);
  if (p.id === 'prov') {
    const original = lasbart(() => slaskenAv(casino, e.id.split('/').at(-1)!));
    if (original.fel !== null) return {delar, filer: [], fel: original.fel, lank: false};
    for (const d of original.varde) delar.push([d, d.split('/').slice(0, 3).join('/')]);
  }
  const andra = [...new Set(delar.map(([, mapp]) => mapp))].filter(m => !h.pm!.mappar.includes(m));
  const iAndra = andra.length ? lasbart(() => gitHar(casino, andra)) : {varde: new Set<string>(), fel: null};
  if (iAndra.fel !== null) return {delar, filer: [], fel: iAndra.fel, lank: false};
  const git = andra.length ? new Set([...h.git, ...iAndra.varde]) : h.git;
  for (const [d, mapp] of delar) { const fel = hinderFor(casino, d, mapp, git); if (fel) return {delar, filer: [], fel, lank: /en länk/.test(fel)}; }
  const filer: string[] = [];
  for (const [d, mapp] of delar) for (const f of filerAv(casino, d, git)) {
    if (!vanligFil(casino, f, mapp)) return {delar, filer: [], fel: `${f} är en länk eller ingen vanlig fil: den raderas inte härifrån.`, lank: true};
    filer.push(f);
  }
  return {delar, filer, fel: null, lank: false};
}

/** Vad en radering av enheten gör, i hans ord. */
export const fraga = (casino: string, id: string, now = Date.now()): Fraga => prova(casino, id, now).fraga;

/** Frågan, och det raderingen behöver: allt som vägrar en radering prövas här, innan något ändras. */
function prova(casino: string, id: string, now: number): {fraga: Fraga; h: Hittad; tas: Tas | null} {
  const h = hitta(casino, id), p = h.plats;
  const bas = {id, namn: h.enhet?.namn ?? id.split('/').at(-1)!, plats: p?.id ?? null, platsNamn: p?.namn ?? '', bytes: h.enhet?.bytes ?? 0, files: h.enhet?.files ?? 0, orsaker: [] as Orsak[]};
  if (h.fel || !p) return {fraga: {...bas, niva: 'vagras', vagras: h.fel ?? 'Det finns inte här.'}, h, tas: null};
  if (!h.enhet) return {fraga: {...bas, niva: 'aldrig', vagras: p.git ? 'Git har den: kod och register raderas inte från studion.' : p.aldrig ?? 'Det raderas inte här.'}, h, tas: null};
  const e = h.enhet, o: Orsak[] = bas.orsaker, namn = e.id.split('/').at(-1)!;
  const skydda = (text: string) => o.push({text, skyddar: true}), saga = (text: string) => o.push({text, skyddar: false});
  const tas = detSomTas(casino, h), allt = [...new Set([e.id, ...tas.delar.map(([d]) => d)])];
  let vagras: string | null = null;
  if (tas.fel) vagras ??= tas.lank ? LANK : tas.fel;
  if (e.git) saga(`${talOrd(e.git)} ${e.git === 1 ? 'fil' : 'filer'} i den har Git: de står kvar.`);
  // Ett lås i slasken (gpu-och-headless.lock): en körning håller det, och bara den som satte det tar bort det.
  if (/\.lock$/i.test(e.id)) vagras ??= 'Ett lås för en körning som pågår: den som satte det tar bort det.';

  const fritt = e.gratis;
  if (p.id === 'prov') {
    // Hans ord om provet: hisWord (studion/sidor/lib/proof-areas.ts), det enda svaret, genom kartan.
    const info = h.prov.get(namn);
    if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om provet: svara på kortet, så tas det bort när svaret är utfört.';
    else if (e.dom === 'utan') skydda('Det väntar på dig: du har inte sagt något om det.');
    else if (info?.bra) skydda(`Du har sagt Bra om ${talOrd(info.bra, false, false)} ${info.bra === 1 ? 'sak' : 'saker'} i provet.`);
    // Ett klick bara när han har dömt hela provet Inte bra. En anteckning utan val, ett val han har tagit tillbaka och ett
    // Inte bra om en enda fil är inte det: resten av provet har han inte dömt.
    else if (info?.fallt) saga('Du har dömt det Inte bra.');
    else skydda(info?.inteBra ? 'Du har dömt en del av det Inte bra, inte hela provet.' : 'Du har skrivit om det men inte dömt det.');
    if (tas.delar.length > 1 || existsSync(path.join(casino, e.id, 'original'))) skydda('Dess original (betalda filmer och modeller) raderas med det: de går inte att göra om.');
    saga('Dina anteckningar om provet finns kvar.');
  } else if (p.vantar) {
    if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om dem: svara på kortet först.';
    else if (e.dom === 'domt') saga('Du har sagt ditt om provet med samma namn.');
    else skydda(e.utanProv ? 'Väntar på dig, men inget prov visar dem i Granska.' : 'Väntar på dig.');
    skydda('Kan vara betalt: går inte att göra om.');
  }
  // Det ett kort i Beslut nämner hålls kvar tills kortet är borta. Går Beslut inte att läsa är korten okända, aldrig inga.
  const beslut = lasbart(() => lasStrikt(casino, BESLUT) ?? '');
  if (beslut.fel !== null) vagras ??= beslut.fel;
  else if (namner(texterI(beslut.varde), allt)) vagras ??= 'Ett kort i Beslut frågar om det: svara på kortet, så tas det bort när svaret är utfört.';
  const minuter = e.andrad ? Math.max(1, Math.round((now - Date.parse(e.andrad)) / 60000)) : Infinity;
  if (p.id === 'arbete' && minuter < 60) skydda(`En chatt kan arbeta i den just nu (ändrad för ${minuterOrd(minuter)} sedan).`);
  if (p.id === 'personer') skydda('Bilderna av en person går inte att göra om.');
  if (p.id === 'korningar') skydda('Körningen kan ha kostat (Meshy, Runway): den går inte att göra om gratis.');
  const kod = [...new Set(e.anvands.filter(a => a.kod).map(a => a.ord))];
  if (kod.length) skydda(`${kod.length === 1 ? kod[0] : `${kod.slice(0, -1).join(', ')} och ${kod.at(-1)!.toLowerCase()}`} laddar den: den saknas där tills den ${fritt ? 'byggs igen' : 'görs om, och det går inte gratis'}.`.replace(/(, |och )([A-ZÅÄÖ])/g, (_, a, b) => a + b.toLowerCase()));
  // Ett register som nämner den: pekaren står kvar efter raderingen, och skyddar. Att Granska visar ett prov är inget skäl
  // för sig: hans ord om provet är det.
  for (const a of e.anvands.filter(a => !a.kod)) {
    if (p.id === 'prov' && a.ord === p.listas?.sida) continue;
    skydda(`${a.text}.`);
  }
  if (fritt) saga(`Går att göra om gratis${p.hur ? `: ${p.hur}` : ''}.`);
  else if (!o.some(x => x.skyddar) && !p.vantar && p.id !== 'arbete' && p.id !== 'prov') skydda('Går inte att göra om gratis.');
  const niva: Niva = vagras ? 'vagras' : o.some(x => x.skyddar) ? 'skyddad' : 'fri';
  return {fraga: {...bas, niva, vagras, orsaker: o}, h, tas};
}

// ---- raderingen -------------------------------------------------------------------------------------------------
/** Tar bort de mappar under abs (och abs) som raderingen lämnade tomma; en mapp med det Git har står kvar. */
const rensa = (abs: string) => { if (!existsSync(abs) || !lstatSync(abs).isDirectory()) return; for (const n of readdirSync(abs)) rensa(path.join(abs, n)); if (!readdirSync(abs).length) rmdirSync(abs); };

/**
 * Raderar enheten. andra: det andra klicket, som det skyddade kräver. vem: vem som raderar, som kvittot säger det (vemAv:
 * "Jakob i studion", "en agents sida i studion", "en agent på kommandoraden (claude-x)"). Allt under raderingens lås, i den här
 * ordningen, så att ett fel aldrig lämnar något halvt: (1) allt prövas (prova: enheten, varje del och varje fil); (2) varje
 * fil som ska gå flyttas åt sidan (lagret/set-aside.ts), och en som inte går att flytta (ett annat program håller den)
 * flyttar tillbaka de andra och stoppar raderingen; (3) mappens märke skrivs sist, i ett steg (i mappens logg), och faller
 * det flyttas filerna tillbaka; (4) först då raderas mappen åt sidan, och går inte det tar nästa radering den. Kvittot
 * skrivs när något har gått, och när ett fel lämnade filer åt sidan, i vilket steg det än var: det säger då att inget är
 * raderat, vilka filer som ligger åt sidan och var, och vilka som kom tillbaka. Varje kvitto är en egen fil.
 */
export async function radera(casino: string, id: string, o: {andra?: boolean; now?: number; vem: string}): Promise<Raderat> {
  const now = o.now ?? Date.now(), vem = o.vem.trim() || AGENT;
  const nej = (vagrat: string | null): Raderat => ({id, raderat: [], bytes: 0, vagrat, vem});
  // Raderingar åt sidan som svepet inte kunde rätta: de väntar på en människa eller en agent, och svaret säger det.
  let vantar: Waiting[] = [];
  try {
  // Det tidigare raderingar lämnade åt sidan rättas först, under raderingens lås, innan raderingen tar sina egna.
  try { vantar = await sweep(casino); } catch (error) { vantar = [{dir: path.join(casino, HOLD), beslut: false, text: `Raderingar åt sidan kunde inte rättas nu (${ord(error)}): nästa radering försöker igen.`}]; }
  const svar = await withLock(casino, DELETION_LOCK, async (): Promise<Raderat> => {
    // (1) Allt prövas innan något ändras: enheten, och varje dels och varje fils skäl att låta bli.
    const {fraga: f, h, tas} = prova(casino, id, now);
    if (f.niva === 'aldrig' || f.niva === 'vagras') return nej(tas?.fel && f.vagras === LANK ? `${f.vagras} (${tas.fel})` : f.vagras);
    if (f.niva === 'skyddad' && !o.andra) return nej('Det kräver ett andra klick.');
    if (!h.enhet || !h.plats || !tas?.delar.length) return nej('Det finns inte längre.');
    const e = h.enhet, p = h.plats;

    const why = `${vem[0].toUpperCase()}${vem.slice(1)} raderade: ${e.namn} (${id})`, at = new Date(now).toISOString();
    const raderat: string[] = [];
    // Kvittots namn är tiden och ett löpnummer: två raderingar i samma millisekund får var sitt, och inget kvitto skrivs
    // någonsin över ett annat (wx).
    const kvitto = (rad: Record<string, unknown>) => {
      const mapp = path.join(casino, '.runtime/cleanup'), text = JSON.stringify({tool: 'lagret/radera.ts', at, vem, why, ...rad}, null, 2) + '\n';
      mkdirSync(mapp, {recursive: true});
      for (let n = 1; ; n++) {
        try { writeFileSync(path.join(mapp, `${at.replace(/[:.]/g, '-')}-${n}-raderat.json`), text, {flag: 'wx'}); return; }
        catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
      }
    };
    // Ett fel före märket som lämnade filer åt sidan: kvittot säger att inget är raderat, vilka filer som ligger åt sidan
    // och var, och vilka som kom tillbaka på sin plats.
    // Ett kvitto som inte går att skriva sägs i felet som kastas: '' när det är skrivet.
    const kvittoAtSidan = (fel: unknown, kvar: readonly Left[], tillbaka: readonly string[], dir: string): string => {
      const mapp = slash(path.relative(casino, dir));
      try { kvitto({raderat: [], bytes: 0, filer: [], atSidan: {mapp, filer: kvar.map(k => k.rel)}, tillbaka, error: `${ord(fel)} Inget är raderat, men ${leftWords(kvar)} kom inte tillbaka på sin plats: de ligger i ${mapp}, och nästa radering flyttar tillbaka dem.`}); return ''; }
      catch (error) { return ` Kvittot kunde inte skrivas (${ord(error)}).`; }
    };
    // (2) Åt sidan: en fil som hålls stoppar det här, och de andra kommer tillbaka.
    let aside: Aside;
    try { aside = setAside(casino, path.join(casino, HOLD), tas.filer); }
    catch (error) {
      const utan = error instanceof LeftAside ? kvittoAtSidan(error.cause, error.left, error.back, error.dir) : '';
      throw utan ? new Error(`${ord(error)}${utan}`, {cause: error}) : error;
    }
    const filer = aside.files.map(x => ({fil: x.rel, bytes: x.bytes})), bytes = filer.reduce((s, x) => s + x.bytes, 0), ligger = slash(path.relative(casino, aside.dir));
    // (3) Mappens märke, sist och i ett steg (i mappens logg). Det är stegets enda text: går det inte att skriva har
    // steget inte skrivit något, loggen tas bort, och filerna flyttas tillbaka.
    const steg = textStep(aside.log);
    try { steg.put(aside.mark, MARK_TEXT); }
    catch (error) {
      const fel = steg.undo(error);
      const kvar = aside.back();
      if (!kvar.length) throw fel;
      const utan = kvittoAtSidan(fel, kvar, filer.map(x => x.fil).filter(f => !kvar.some(k => k.rel === f)), aside.dir);
      throw new Error(`${ord(fel)} Och ${leftWords(kvar)} kom inte tillbaka: de ligger i ${aside.dir}.${utan}`, {cause: fel});
    }
    // (4) Märket är skrivet: härifrån flyttas inget tillbaka, och kvittot skrivs vad som än händer, med felet i.
    const fel: string[] = [];
    let atSidan = false;
    try { aside.drop(); } catch (error) { atSidan = true; fel.push(`${ord(error)} Filerna ligger kvar i ${ligger}: nästa radering tar bort dem.`); }
    for (const [d] of tas.delar) { try { rensa(path.join(casino, d)); } catch (error) { fel.push(`${ord(error)} (en tom mapp står kvar)`); } raderat.push(d); }
    // Den mapp en grupp av filer låg i står kvar; en tom mapp efter det sista en nivå ner (en körnings steg) tas bort.
    const upp = path.posix.dirname(e.id);
    if (p.delning === 'barnbarn' && upp !== p.mapp && !h.pm!.mappar.includes(upp)) { try { if (existsSync(path.join(casino, upp)) && !readdirSync(path.join(casino, upp)).length) rmdirSync(path.join(casino, upp)); } catch (error) { fel.push(`${ord(error)} (en tom mapp står kvar)`); } }
    try { kvitto({raderat, bytes, filer, ...(atSidan ? {atSidan: {mapp: ligger, filer: filer.map(x => x.fil)}} : {}), ...(fel.length ? {error: fel.join(' ')} : {})}); } catch (error) { fel.push(`Kvittot kunde inte skrivas: ${ord(error)}`); }
    return {id, raderat, bytes, vagrat: null, vem, ...(fel.length ? {fel: fel.join(' '), ...(atSidan ? {kvarAtSidan: true} : {})} : {})};
  });
  return vantar.length ? {...svar, vantar} : svar;
  } catch (error) {
    if (vantar.length) throw new Error(`${ord(error)} ${vantar.map(v => v.text).join(' ')}`, {cause: error});
    throw error;
  }
}

// ---- kommandoraden ----------------------------------------------------------------------------------------------
const NIVA_ORD: Record<Niva, string> = {fri: 'går med ett klick', skyddad: 'skyddad: kräver ett andra klick (--ja)', vagras: 'vägras', aldrig: 'raderas aldrig härifrån'};
async function main(argv: string[]): Promise<number> {
  const id = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--vem');
  if (!id) { console.error('Använd: node lagret/radera.ts <enhet, från repots rot> [--ja] [--vem <namn>] [--json]'); return 2; }
  const somJson = argv.includes('--json'), vem = vemAv(argv, process.env);
  if (!argv.includes('--ja')) {
    const f = fraga(CASINO, id);
    if (somJson) { console.log(JSON.stringify(f)); return 0; }
    console.log(`${f.namn}${f.platsNamn ? ` (${f.platsNamn})` : ''}: ${f.files} ${f.files === 1 ? 'fil' : 'filer'}, ${storlek(f.bytes)}. ${NIVA_ORD[f.niva]}.`);
    if (f.vagras) console.log(`  ${f.vagras}`);
    for (const o of f.orsaker) console.log(`  ${o.skyddar ? '!' : '-'} ${o.text}`);
    if (f.niva === 'fri' || f.niva === 'skyddad') console.log('Radera med --ja.');
    return 0;
  }
  // --ett-klick: studions första klick (studion/server/lager-routes.ts); det skyddade väntar då på det andra.
  const r = await radera(CASINO, id, {andra: !argv.includes('--ett-klick'), vem});
  if (somJson) { console.log(JSON.stringify(r)); return 0; }
  console.log(r.vagrat ? `Inte raderad: ${r.vagrat}` : `Raderad av ${r.vem}: ${r.raderat.join(', ')} (${storlek(r.bytes)}).${r.fel ? ` Men: ${r.fel}` : ''}`);
  for (const v of r.vantar ?? []) console.log(`${v.beslut ? "Väntar på ett beslut" : "Rättas vid nästa radering"}: ${v.text}`);
  return r.vagrat ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => { console.error(String(e instanceof Error ? e.message : e)); process.exitCode = 1; });
