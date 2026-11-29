// Radera på riktigt (Jakob 2026-11-27: "absolut kunna hårt radera dockor, videos, rörelser, bord och mycket annat i Dealer
// Studio, som direkt faktiskt raderar saker på riktigt också"): en enhet ur kartan (../../lager.ts) tas från disken, för
// gott. Det enda sättet att radera, för hans klick i studion (Biblioteket, Prov; vägarna i tools/lager-routes.ts kör
// kommandoraden nedan i en egen process) och för en agent:
//   node tools/lager-remove.ts <enhet> [--vem <namn>]        frågan: vad som raderas, följden i hans ord, och om den kräver ett andra klick
//   node tools/lager-remove.ts <enhet> --ja [--vem <namn>]   raderingen (--ja är också det andra klicket); --json ger svaret som data
// Kvittot i .runtime/cleanup/ säger vem som raderade (Jakob i studion, en agents sida i studion, eller agenten som körde
// kommandot) och varje fil som gick. Varje ställe i kartan raderas på samma sätt.
// Skyddet mot ett felklick är frågan. Ett andra klick kräver (niva 'skyddad'): det som inte går att göra om gratis, det som
// är betalt, ett prov som väntar på hans dom eller där han har sagt Bra, original till ett prov, och det som koden laddar
// eller ett register pekar på. Med ett klick går (niva 'fri'): det som går att göra om gratis, och ett prov han har dömt
// Inte bra. Aldrig erbjudet ('aldrig'): det Git har, också inne i en enhet (det står kvar när resten tas), hans domar och
// anteckningar, korten i Beslut, hans sparade val, liggarna över betalda anrop, programmen, indata till ett bygge och
// livebordets film. Vägrat ('vagras'): det som ett kort i Beslut nämner (svara på kortet, så tas det bort när svaret är
// utfört), en beställning som pågår och det den nämner, ett lås för en körning, och en enhet med en länk i.
// Rättat i samma steg: raden om en av dockans filmer (data/rendered-references.json) och avatarernas vägars pekare på en
// modell eller ett prov (vagar.json, listorna `var`, på en rad eller en rad per pekare).
// Ordningen gör att ett fel aldrig behöver lägga tillbaka ett register, allt under låset på dockans filmer
// (tools/write-lock.ts; tools/doll-reference-put.ts skriver dem också): (1) allt prövas; (2) varje fil flyttas åt sidan
// (tools/set-aside.ts), och en som hålls av ett annat program flyttar tillbaka de andra och stoppar raderingen innan något
// register har rörts; (3) registren och mappens märke skrivs i ett steg, allt eller inget, och faller det flyttas filerna
// tillbaka; (4) först då raderas mappen åt sidan. Det en stoppad radering lämnade rättas av nästa (sweep), före allt annat.
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PLATSER, avgransad, gitHar, lasFor, okanda, osakerSokvag, platsFor, platsMatt, storlek, talOrd, type Enhet, type Plats, type PlatsMatt, type ProvInfo} from '../../lager.ts';
import {motionRegister} from './register-store.ts';
import {HOLD, MARK_TEXT, leftWords, setAside, sweep, type Waiting} from './set-aside.ts';
import {HalfUndone, textOrNull, textStep, withLock} from './write-lock.ts';

export const CASINO = path.resolve(import.meta.dirname, '../..');
const BJ = 'blackjack-dealer', AP = 'avatar-auto-pipeline';
const REFERENSER_FIL = 'data/rendered-references.json';
const REFERENSER = `${BJ}/${REFERENSER_FIL}`, VAGAR = `${AP}/vagar.json`, BESLUT = `${BJ}/data/decisions.json`, BESTALLNINGAR = `${BJ}/data/orders`;
/** Det som går ur en beställnings mapp: filmerna, bilderna och modellerna. Kvittona över de betalda anropen står kvar. */
const MEDIA = /\.(?:mp4|mov|webm|mkv|wav|mp3|m4a|png|jpe?g|webp|glb|tar)$/i;
/** En tagning som är på väg hos Runway, som en beställnings kvitto säger det. */
const PA_VAG = new Set(['GODKÄND', 'LAGD', 'KLAR', 'HÄMTAD', 'OSÄKER']);
const LANK = 'En fil i den är en länk eller ingen vanlig fil: den raderas inte härifrån.';

export type Niva = 'fri' | 'skyddad' | 'vagras' | 'aldrig';
/** En följd i hans ord; skyddar: den kräver ett andra klick. */
export type Orsak = {text: string; skyddar: boolean};
export type Fraga = {
  id: string; namn: string; plats: string | null; platsNamn: string;
  niva: Niva;
  /** Följderna, i hans ord ("Det väntar på din dom: du har inte sagt något om det."). */
  orsaker: Orsak[];
  /** Varför den inte raderas (vagras, aldrig), eller null. */
  vagras: string | null;
  bytes: number; files: number;
  /** Det som rättas i samma steg, i hans ord. */
  rattas: string[];
};
/** fel: vad som gick fel efter att registren hade släppt det raderade (det står i kvittot också); inget flyttades tillbaka. */
export type Raderat = {id: string; raderat: string[]; bytes: number; rattat: string[]; vagrat: string | null; vem: string; fel?: string;
  /** Med fel: filerna ligger kvar åt sidan (mappen gick inte att radera); utan det är de borta från datorn. */
  kvarAtSidan?: boolean;
  /** Raderingar åt sidan som svepet före den här inte kunde rätta (tools/set-aside.ts): ett beslut, eller nästa svep. */
  vantar?: Waiting[]};
/** Vem som raderar, som kvittot säger det. Studions väg säger "Jakob i studion" eller "en agents sida i studion". */
export const AGENT = 'en agent på kommandoraden';

// ---- att läsa ---------------------------------------------------------------------------------------------------
const las = (casino: string, rel: string): string => { try { return readFileSync(path.join(casino, rel), 'utf8'); } catch { return ''; } };
const json = <T>(casino: string, rel: string): T | null => { try { return JSON.parse(las(casino, rel)) as T; } catch { return null; } };
const inne = (rel: string, unit: string) => rel === unit || rel.startsWith(`${unit}/`);
const minuterOrd = (n: number) => n === 1 ? 'en minut' : `${n} minuter`;
const ord = (error: unknown) => error instanceof Error ? error.message : String(error);
const slash = (p: string) => p.split(path.sep).join('/');

/** Provets mappar i slasken som väntar på hans dom: slask/<projekt>/granska/<id>. */
function slaskenAv(casino: string, id: string): string[] {
  let list: string[] = []; try { list = readdirSync(path.join(casino, 'slask'), {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name); } catch { /* ingen slask */ }
  return list.map(p => `slask/${p}/granska/${id}`).filter(d => existsSync(path.join(casino, d)));
}
/**
 * En beställning som pågår: ett utkast; en godkänd som inte är lagd; en tagning på väg (kvittot säger det). En beställning
 * vars film är levererad pågår inte: en post i filmregistret är gjord ur den, eller dess mapp har en film.
 */
export function bestallningPagar(casino: string, id: string, levererad: (id: string) => boolean): boolean {
  const o = json<{status?: string}>(casino, `${BESTALLNINGAR}/${id}.json`);
  if (!o) return false;
  if (o.status === 'UTKAST') return true;
  const kvitto = json<{takes?: {status?: string}[]}>(casino, `${BJ}/assets/orders/${id}/receipt.json`);
  if (kvitto?.takes?.some(t => PA_VAG.has(t.status ?? ''))) return true;
  return o.status === 'GODKÄND' && !kvitto && !levererad(id);
}
/** Beställningar vars film har kommit: en post i filmregistret är gjord ur dem, eller deras mapp har en film. */
function levererade(casino: string): (id: string) => boolean {
  let ur = new Set<string>();
  try { ur = new Set(motionRegister(path.join(casino, BJ)).list().map(e => (e.post as {order?: {id?: unknown}})?.order?.id).filter((x): x is string => typeof x === 'string')); } catch { /* inget register */ }
  return (id: string) => ur.has(id) || (() => { try { return readdirSync(path.join(casino, BJ, 'assets/orders', id)).some(f => /\.(?:mp4|mov|webm)$/i.test(f)); } catch { return false; } })();
}
/** Raderna om dockans filmer (data/rendered-references.json) vars fil ligger i det som raderas. */
function referensRader(casino: string, filer: string[]): string[] {
  const reg = json<{films?: {id: string; path?: string}[]}>(casino, REFERENSER);
  return (reg?.films ?? []).filter(f => typeof f.path === 'string' && filer.some(u => inne(`${BJ}/${f.path}`, u))).map(f => f.id);
}

// ---- det som håller en enhet kvar tills pekaren är borta: ett kort i Beslut, ett utkast till en beställning ---------
/** Varje text i ett JSON-värde, var för sig, nycklarna också (en fil som inte är JSON läses som en enda text). */
function texterI(text: string): string[] {
  const ut: string[] = [], ga = (v: unknown): void => { if (typeof v === 'string') ut.push(v); else if (Array.isArray(v)) v.forEach(ga); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { ut.push(k); ga(x); } };
  try { ga(JSON.parse(text)); } catch { return text ? [text] : []; }
  return ut;
}
/**
 * Om någon av texterna nämner det som raderas: med sin sökväg (från repots rot eller från sitt projekts mapp, som en hel följd
 * av mappar i en längre sökväg också), eller med sitt namn stående för sig. Ett namn på färre än sex tecken utan bindestreck
 * är ett för vanligt ord för att räknas.
 */
export function namner(texter: readonly string[], delar: readonly string[]): boolean {
  const vagar = delar.flatMap(d => { const s = d.split('/'); return s.length > 2 ? [d, s.slice(1).join('/')] : [d]; });
  const namn = [...new Set(delar.map(d => d.split('/').at(-1)!))].filter(n => n.length >= 6 || n.includes('-')).map(avgransad);
  return texter.some(t => namn.some(r => r.test(t))
    || (t.replace(/\\/g, '/').match(/[A-Za-z0-9_.-]+(?:\/+[A-Za-z0-9_.-]+)+/g) ?? []).some(funnen => { const hel = `/${funnen.replace(/\/+/g, '/').replace(/[.,]+$/, '')}/`; return vagar.some(v => hel.includes(`/${v}/`)); }));
}
/** Texterna i utkasten till beställningar (data/orders/<id>.json med status UTKAST): en agent arbetar med dem. */
function utkastTexter(casino: string): string[] {
  let namn: string[] = []; try { namn = readdirSync(path.join(casino, BESTALLNINGAR)).filter(n => n.endsWith('.json')); } catch { /* inga beställningar */ }
  return namn.flatMap(n => { const text = las(casino, `${BESTALLNINGAR}/${n}`); try { return JSON.parse(text).status === 'UTKAST' ? texterI(text) : []; } catch { return []; } });
}

// ---- vägarnas pekare --------------------------------------------------------------------------------------------
/** Var listan som börjar med [ vid start slutar (dess ]), med strängarna i den överhoppade; -1 utan slut. */
function listansSlut(text: string, start: number): number {
  let djup = 0, iStrang = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (iStrang) { if (c === '\\') i++; else if (c === '"') iStrang = false; continue; }
    if (c === '"') iStrang = true; else if (c === '[') djup++; else if (c === ']' && --djup === 0) return i;
  }
  return -1;
}
/** Listan kvar på samma form som den stod: på en rad, eller en rad per pekare med samma indrag och radslut. */
function sammaForm(lista: string, kvar: unknown[]): string {
  if (!kvar.length) return '[]';
  if (!lista.includes('\n')) return JSON.stringify(kvar).replace(/","/g, '", "');
  const nl = lista.includes('\r\n') ? '\r\n' : '\n', indrag = /\n([ \t]*)[^\s\]]/.exec(lista)?.[1] ?? '', stang = /\n([ \t]*)\]$/.exec(lista);
  return `[${nl}${kvar.map(x => indrag + JSON.stringify(x)).join(`,${nl}`)}${stang ? nl + stang[1] : ''}]`;
}
/** vagar.json utan pekarna i listorna `var`: bara listorna skrivs om, resten av filen står kvar tecken för tecken. */
export function utanPekare(text: string, pekar: (x: unknown) => boolean): string {
  let ut = '', fran = 0;
  for (const m of text.matchAll(/"var"\s*:\s*\[/g)) {
    const start = m.index + m[0].length - 1, slut = start < fran ? -1 : listansSlut(text, start);
    if (slut < 0) continue;
    let lista: unknown; try { lista = JSON.parse(text.slice(start, slut + 1)); } catch { continue; }
    if (!Array.isArray(lista)) continue;
    const kvar = lista.filter(x => !pekar(x));
    if (kvar.length === lista.length) continue;
    ut += text.slice(fran, start) + sammaForm(text.slice(start, slut + 1), kvar); fran = slut + 1;
  }
  return ut + text.slice(fran);
}

/** En ändring i ett register som pekar på det som raderas: texten före och efter, och vad den gör i hans ord. */
type Andring = {fil: string; fore: string; efter: string; ska: string; gjort: string};
type Plan = {andringar: Andring[]; hinder: string | null};
/**
 * Hur pekarna på det som raderas rättas: raderna om dockans filmer och vägarnas listor `var`. Skriver inget; en ändring
 * finns bara där något verkligen ändras. hinder: en pekare som inte går att ta bort här.
 */
function planera(casino: string, delar: string[]): Plan {
  const andringar: Andring[] = [];
  const refs = referensRader(casino, delar);
  if (refs.length) {
    const fore = las(casino, REFERENSER), reg = JSON.parse(fore) as {films: {id: string}[]};
    reg.films = reg.films.filter(f => !refs.includes(f.id));
    andringar.push({fil: REFERENSER, fore, efter: JSON.stringify(reg, null, 2) + '\n', ska: 'Raden om den i dockans filmer för beställningarna tas bort.', gjort: 'Raden om den i dockans filmer för beställningarna är borttagen.'});
  }
  // Vägarnas pekare räknas från avatar-auto-pipeline. Det omskrivna ska vara samma JSON som filen med pekarna bortfiltrerade.
  const vagar = las(casino, VAGAR), pekar = (x: unknown) => typeof x === 'string' && delar.some(f => inne(path.posix.normalize(`${AP}/${x}`).replace(/\/$/, ''), f));
  const som = (text: string, utan: boolean) => { try { return JSON.stringify(JSON.parse(text, utan ? (k, v) => (k === 'var' && Array.isArray(v) ? v.filter(x => !pekar(x)) : v) : undefined)); } catch { return null; } };
  const malet = vagar ? som(vagar, true) : null;
  if (malet !== null && malet !== som(vagar, false)) {
    const efter = utanPekare(vagar, pekar);
    if (som(efter, false) !== malet) return {andringar, hinder: 'Avatarernas vägar pekar på den på ett sätt som inte går att rätta här: ta bort pekaren i avatar-auto-pipeline/vagar.json först.'};
    andringar.push({fil: VAGAR, fore: vagar, efter, ska: 'Avatarernas vägar slutar peka på den.', gjort: 'Avatarernas vägar pekar inte längre på den.'});
  }
  return {andringar, hinder: null};
}
/** Planens register som har ändrats sedan planen lästes ur dem. */
const andrade = (casino: string, plan: Plan) => plan.andringar.filter(a => textOrNull(path.join(casino, a.fil)) !== a.fore).map(a => a.fil);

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
  const ctx = lasFor(casino, p);
  if (ctx.git.has(id)) return {plats: p, ...tom, fel: 'Git har den: kod och register raderas inte från studion.'};
  const pm = platsMatt(casino, p, ctx);
  const enhet = pm.enheter.find(e => e.id === id) ?? null;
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
  if (p.id === 'prov') for (const d of slaskenAv(casino, e.id.split('/').at(-1)!)) delar.push([d, d.split('/').slice(0, 3).join('/')]);
  const andra = [...new Set(delar.map(([, mapp]) => mapp))].filter(m => !h.pm!.mappar.includes(m));
  const git = andra.length ? new Set([...h.git, ...gitHar(casino, andra)]) : h.git;
  for (const [d, mapp] of delar) { const fel = hinderFor(casino, d, mapp, git); if (fel) return {delar, filer: [], fel, lank: /en länk/.test(fel)}; }
  const filer: string[] = [];
  for (const [d, mapp] of delar) for (const f of filerAv(casino, d, git)) {
    if (p.baraMedia && !MEDIA.test(f)) continue;
    if (!vanligFil(casino, f, mapp)) return {delar, filer: [], fel: `${f} är en länk eller ingen vanlig fil: den raderas inte härifrån.`, lank: true};
    filer.push(f);
  }
  return {delar, filer, fel: null, lank: false};
}

/** Vad en radering av enheten gör, i hans ord. */
export const fraga = (casino: string, id: string, now = Date.now()): Fraga => prova(casino, id, now).fraga;

/** Frågan, och det raderingen behöver: allt som vägrar en radering prövas här, innan något ändras. */
function prova(casino: string, id: string, now: number): {fraga: Fraga; h: Hittad; plan: Plan; tas: Tas | null} {
  const h = hitta(casino, id), p = h.plats, inget: Plan = {andringar: [], hinder: null};
  const bas = {id, namn: h.enhet?.namn ?? id.split('/').at(-1)!, plats: p?.id ?? null, platsNamn: p?.namn ?? '', bytes: h.enhet?.bytes ?? 0, files: h.enhet?.files ?? 0, rattas: [] as string[], orsaker: [] as Orsak[]};
  if (h.fel || !p) return {fraga: {...bas, niva: 'vagras', vagras: h.fel ?? 'Det finns inte här.'}, h, plan: inget, tas: null};
  if (!h.enhet) return {fraga: {...bas, niva: 'aldrig', vagras: p.git ? 'Git har den: kod och register raderas inte från studion.' : p.aldrig ?? 'Det raderas inte här.'}, h, plan: inget, tas: null};
  const e = h.enhet, o: Orsak[] = bas.orsaker, namn = e.id.split('/').at(-1)!;
  const skydda = (text: string) => o.push({text, skyddar: true}), saga = (text: string) => o.push({text, skyddar: false});
  const tas = detSomTas(casino, h), allt = [...new Set([e.id, ...tas.delar.map(([d]) => d)])], plan = planera(casino, tas.delar.map(([d]) => d));
  let vagras: string | null = plan.hinder;
  if (tas.fel) vagras ??= tas.lank ? LANK : tas.fel;
  if (e.git) saga(`${talOrd(e.git)} ${e.git === 1 ? 'fil' : 'filer'} i den har Git: de står kvar.`);
  // Ett lås i slasken (gpu-och-headless.lock): en körning håller det, och bara den som satte det tar bort det.
  if (/\.lock$/i.test(e.id)) vagras ??= 'Ett lås för en körning som pågår: den som satte det tar bort det.';

  let fritt = e.gratis;
  if (p.id === 'prov') {
    // Hans ord om provet: hisWord (studio/lib/proof-areas.ts), det enda svaret, genom kartan.
    const info = h.prov.get(namn);
    if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om provet: svara på kortet, så tas det bort när svaret är utfört.';
    else if (e.dom === 'utan') skydda('Det väntar på din dom: du har inte sagt något om det.');
    else if (info?.bra) skydda(`Du har sagt Bra om ${talOrd(info.bra, false, false)} ${info.bra === 1 ? 'sak' : 'saker'} i provet.`);
    else saga(info?.inteBra ? 'Du har dömt det Inte bra.' : 'Du har sagt ditt om det.');
    if (tas.delar.length > 1 || existsSync(path.join(casino, e.id, 'original'))) skydda('Dess original (betalda filmer och modeller) raderas med det: de går inte att göra om.');
    saga('Dina anteckningar om provet finns kvar.');
  } else if (p.vantar) {
    if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om dem: svara på kortet först.';
    else if (e.dom === 'domt') saga('Du har sagt ditt om provet med samma namn.');
    else skydda(e.utanProv ? 'Väntar på din dom, men inget prov visar dem i Granska.' : 'Väntar på din dom.');
    skydda('Kan vara betalt: går inte att göra om.');
  }
  // Det ett kort i Beslut eller ett utkast till en beställning nämner hålls kvar tills kortet eller utkastet är borta.
  if (namner(texterI(las(casino, BESLUT)), allt)) vagras ??= 'Ett kort i Beslut frågar om det: svara på kortet, så tas det bort när svaret är utfört.';
  if (p.id === 'bestallningar') {
    if (bestallningPagar(casino, namn, levererade(casino))) vagras ??= 'Beställningen pågår: den raderas när den är klar.';
    else if (!tas.fel && !tas.filer.length) vagras ??= 'Det finns inga filmer eller bilder kvar i den: kvittona över de betalda anropen står kvar.';
    skydda('Betald, går inte att göra om. Kvittona står kvar.');
  }
  if (namner(utkastTexter(casino), allt)) vagras ??= 'En beställning som pågår använder det.';
  if (p.id === 'dockfilmer-bestallning') {
    let styr = false; try { styr = readdirSync(path.join(casino, e.id)).some(f => /^styrbild/.test(f)); } catch { /* en fil, ingen mapp */ }
    if (styr) { fritt = false; skydda('Styrbilden är betald och går inte att göra om; dockans film går att filma igen.'); }
  }
  const minuter = e.andrad ? Math.max(1, Math.round((now - Date.parse(e.andrad)) / 60000)) : Infinity;
  if (p.id === 'arbete' && minuter < 60) skydda(`En chatt kan arbeta i den just nu (ändrad för ${minuterOrd(minuter)} sedan).`);
  if (p.id === 'personer') skydda('Bilderna av en person går inte att göra om.');
  if (p.id === 'korningar') skydda('Körningen kan ha kostat (Meshy, Runway): den går inte att göra om gratis.');
  const kod = [...new Set(e.anvands.filter(a => a.kod).map(a => a.ord))];
  if (kod.length) skydda(`${kod.length === 1 ? kod[0] : `${kod.slice(0, -1).join(', ')} och ${kod.at(-1)!.toLowerCase()}`} laddar den: den saknas där tills den ${fritt ? 'byggs igen' : 'görs om, och det går inte gratis'}.`.replace(/(, |och )([A-ZÅÄÖ])/g, (_, a, b) => a + b.toLowerCase()));
  // Ett register som raderingen rättar (planen säger vad); annars står pekaren kvar och skyddar. Att Granska visar ett prov är
  // inget skäl för sig: hans ord om provet är det.
  const rattar = (fil: string) => plan.andringar.some(x => x.fil === fil);
  for (const a of e.anvands.filter(a => !a.kod)) {
    if (a.ord === 'Avatarernas vägar') { if (!rattar(VAGAR)) saga('Avatarernas vägar nämner den i en beskrivning.'); continue; }
    if (a.ord === 'Dockans filmer för beställningarna' && rattar(REFERENSER)) continue;
    if (p.id === 'prov' && a.ord === p.listas?.sida) continue;
    skydda(`${a.text}.`);
  }
  if (fritt) saga(`Går att göra om gratis${p.hur ? `: ${p.hur}` : ''}.`);
  else if (!o.some(x => x.skyddar) && !p.vantar && p.id !== 'arbete' && p.id !== 'prov') skydda('Går inte att göra om gratis.');
  const niva: Niva = vagras ? 'vagras' : o.some(x => x.skyddar) ? 'skyddad' : 'fri';
  return {fraga: {...bas, niva, vagras, orsaker: o, rattas: plan.andringar.map(a => a.ska)}, h, plan, tas};
}

// ---- raderingen -------------------------------------------------------------------------------------------------
/** Tar bort de mappar under abs (och abs) som raderingen lämnade tomma; en mapp med det Git har står kvar. */
const rensa = (abs: string) => { if (!existsSync(abs) || !lstatSync(abs).isDirectory()) return; for (const n of readdirSync(abs)) rensa(path.join(abs, n)); if (!readdirSync(abs).length) rmdirSync(abs); };

/**
 * Raderar enheten. andra: det andra klicket, som det skyddade kräver. vem: vem som raderar, som kvittot säger det ("Jakob i
 * studion", "en agents sida i studion", "en agent på kommandoraden (claude-x)"). Allt under låset på dockans filmer, i den
 * här ordningen, så att ett fel aldrig behöver lägga tillbaka ett register: (1) allt prövas (prova: enheten, varje del och
 * varje fil); (2) varje fil som ska gå flyttas åt sidan (tools/set-aside.ts), och en som inte går att flytta (ett annat
 * program håller den) flyttar tillbaka de andra och stoppar raderingen innan något register har rörts; (3) registren och
 * mappens märke skrivs i ett steg, allt eller inget (i mappens logg), och faller det flyttas filerna tillbaka; (4) först då
 * raderas mappen åt sidan, och går inte det tar nästa radering den. Kvittot skrivs när något har gått, och när ett fel
 * lämnade filer åt sidan.
 */
export async function radera(casino: string, id: string, o: {andra?: boolean; now?: number; vem: string}): Promise<Raderat> {
  const now = o.now ?? Date.now(), vem = o.vem.trim() || AGENT;
  const nej = (vagrat: string | null): Raderat => ({id, raderat: [], bytes: 0, rattat: [], vagrat, vem});
  const bj = path.join(casino, BJ);
  // Raderingar åt sidan som svepet inte kunde rätta: de väntar på en människa eller en agent, och svaret säger det.
  let vantar: Waiting[] = [];
  try {
  // Det tidigare raderingar lämnade åt sidan rättas först, under skrivarnas lås, innan raderingen tar sina egna.
  try { vantar = await sweep(bj); } catch (error) { vantar = [{dir: path.join(bj, HOLD), beslut: false, text: `Raderingar åt sidan kunde inte rättas nu (${ord(error)}): nästa radering försöker igen.`}]; }
  // Låset på registret i blackjack-dealer som andra också skriver: dockans filmer (tools/doll-reference-put.ts).
  const svar = await withLock(bj, REFERENSER_FIL, async (): Promise<Raderat> => {
    // (1) Allt prövas innan något ändras: enheten, varje dels och varje fils skäl att låta bli, och registren som de lästes.
    const {fraga: f, h, plan, tas} = prova(casino, id, now);
    if (f.niva === 'aldrig' || f.niva === 'vagras') return nej(tas?.fel && f.vagras === LANK ? `${f.vagras} (${tas.fel})` : f.vagras);
    if (f.niva === 'skyddad' && !o.andra) return nej('Det kräver ett andra klick.');
    if (!h.enhet || !h.plats || !tas?.delar.length) return nej('Det finns inte längre.');
    const e = h.enhet, p = h.plats;
    const andrat = andrade(casino, plan);
    if (andrat.length) return nej(`${andrat.join(', ')} ändrades medan raderingen förbereddes: försök igen.`);

    const why = `${vem[0].toUpperCase()}${vem.slice(1)} raderade: ${e.namn} (${id})`, at = new Date(now).toISOString();
    const rattat = plan.andringar.map(a => a.gjort), raderat: string[] = [];
    const kvitto = (rad: Record<string, unknown>) => {
      const mapp = path.join(bj, '.runtime/cleanup');
      mkdirSync(mapp, {recursive: true});
      writeFileSync(path.join(mapp, `${at.replace(/[:.]/g, '-')}-raderat.json`), JSON.stringify({tool: 'tools/lager-remove.ts', at, vem, why, ...rad}, null, 2) + '\n');
    };
    // (2) Åt sidan: en fil som hålls stoppar det här, och de andra kommer tillbaka; inget register har rörts.
    const aside = setAside(casino, path.join(bj, HOLD), tas.filer);
    const filer = aside.files.map(x => ({fil: x.rel, bytes: x.bytes})), bytes = filer.reduce((s, x) => s + x.bytes, 0), ligger = slash(path.relative(casino, aside.dir));
    // (3) Planens register och mappens märke, i ett steg (i mappens logg): allt eller inget.
    const steg = textStep(aside.log);
    try {
      const andratNu = andrade(casino, plan);
      if (andratNu.length) throw new Error(`${andratNu.join(', ')} ändrades medan raderingen förbereddes: försök igen.`);
      for (const a of plan.andringar) steg.put(path.join(casino, a.fil), a.efter);
      steg.put(aside.mark, MARK_TEXT);
    } catch (error) {
      const fel = steg.undo(error);
      // Ett steg som inte kunde läggas tillbaka helt lämnar filerna åt sidan: nästa svep lägger tillbaka texterna ur stegets
      // logg först, och sedan filerna. Annars är registren som förut, och filerna flyttas tillbaka.
      if (fel instanceof HalfUndone) {
        aside.release();
        try { kvitto({raderat: [], bytes: 0, rattat: [], filer, error: `${fel.message} Filerna ligger åt sidan i ${ligger} tills registren är tillbakalagda: nästa radering, eller studion när den startar, lägger tillbaka dem ur stegets logg och flyttar sedan filerna tillbaka.`}); } catch { /* felet kastas ändå */ }
        throw fel;
      }
      const kvar = aside.back();
      if (!kvar.length) throw fel;
      try { kvitto({raderat: [], bytes: 0, rattat: [], filer, error: `${ord(fel)} Registren är som förut, men ${leftWords(kvar)} kom inte tillbaka på sin plats: de ligger i ${ligger}, och nästa radering flyttar tillbaka dem.`}); } catch { /* felet kastas ändå */ }
      throw new Error(`${ord(fel)} Och ${leftWords(kvar)} kom inte tillbaka: de ligger i ${aside.dir}.`, {cause: fel});
    }
    // (4) Registren har släppt filerna: härifrån flyttas inget tillbaka, och kvittot skrivs vad som än händer, med felet i.
    const fel: string[] = [];
    let atSidan = false;
    try { aside.drop(); } catch (error) { atSidan = true; fel.push(`${ord(error)} Filerna ligger kvar i ${ligger}: nästa radering tar bort dem.`); }
    for (const [d] of tas.delar) { try { rensa(path.join(casino, d)); } catch (error) { fel.push(`${ord(error)} (en tom mapp står kvar)`); } raderat.push(d); }
    // Den mapp en grupp av filer låg i står kvar; en tom mapp efter det sista en nivå ner (en körnings steg) tas bort.
    const upp = path.posix.dirname(e.id);
    if (p.delning === 'barnbarn' && upp !== p.mapp && !h.pm!.mappar.includes(upp)) { try { if (existsSync(path.join(casino, upp)) && !readdirSync(path.join(casino, upp)).length) rmdirSync(path.join(casino, upp)); } catch (error) { fel.push(`${ord(error)} (en tom mapp står kvar)`); } }
    try { kvitto({raderat, bytes, rattat, filer, ...(fel.length ? {error: fel.join(' ')} : {})}); } catch (error) { fel.push(`Kvittot kunde inte skrivas: ${ord(error)}`); }
    return {id, raderat, bytes, rattat, vagrat: null, vem, ...(fel.length ? {fel: fel.join(' '), ...(atSidan ? {kvarAtSidan: true} : {})} : {})};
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
  const value = (flag: string) => { const i = argv.indexOf(flag); return i >= 0 ? argv[i + 1] : undefined; };
  const id = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--vem');
  if (!id) { console.error('Använd: node tools/lager-remove.ts <enhet, från repots rot> [--ja] [--vem <namn>] [--json]'); return 2; }
  const somJson = argv.includes('--json'), namn = value('--vem');
  const vem = argv.includes('--studion') ? (namn ?? 'Jakob i studion') : namn ? `${AGENT} (${namn})` : AGENT;
  if (!argv.includes('--ja')) {
    const f = fraga(CASINO, id);
    if (somJson) { console.log(JSON.stringify(f)); return 0; }
    console.log(`${f.namn}${f.platsNamn ? ` (${f.platsNamn})` : ''}: ${f.files} ${f.files === 1 ? 'fil' : 'filer'}, ${storlek(f.bytes)}. ${NIVA_ORD[f.niva]}.`);
    if (f.vagras) console.log(`  ${f.vagras}`);
    for (const o of f.orsaker) console.log(`  ${o.skyddar ? '!' : '-'} ${o.text}`);
    for (const r of f.rattas) console.log(`  rättas: ${r}`);
    if (f.niva === 'fri' || f.niva === 'skyddad') console.log('Radera med --ja.');
    return 0;
  }
  // --ett-klick: studions första klick (tools/lager-routes.ts); det skyddade väntar då på det andra.
  const r = await radera(CASINO, id, {andra: !argv.includes('--ett-klick'), vem});
  if (somJson) { console.log(JSON.stringify(r)); return 0; }
  console.log(r.vagrat ? `Inte raderad: ${r.vagrat}` : `Raderad av ${r.vem}: ${r.raderat.join(', ')} (${storlek(r.bytes)}).${r.rattat.length ? ' ' + r.rattat.join(' ') : ''}${r.fel ? ` Men: ${r.fel}` : ''}`);
  for (const v of r.vantar ?? []) console.log(`${v.beslut ? "Väntar på ett beslut" : "Rättas vid nästa radering"}: ${v.text}`);
  return r.vagrat ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => { console.error(String(e instanceof Error ? e.message : e)); process.exitCode = 1; });
