// Radera på riktigt (Jakob 2026-11-27: "absolut kunna hårt radera dockor, videos, rörelser, bord och mycket annat i Dealer
// Studio, som direkt faktiskt raderar saker på riktigt också"): en enhet ur kartan (../../lager.ts) tas från disken, utan
// papperskorg. Ett verktyg för hans klick i studion (Biblioteket, Prov; vägarna i tools/lager-routes.ts kör kommandoraden
// nedan i en egen process) och för en agent:
//   node tools/lager-remove.ts <enhet> [--vem <namn>]        frågan: vad som raderas, följden i hans ord, och om den kräver ett andra klick
//   node tools/lager-remove.ts <enhet> --ja [--vem <namn>]   raderingen (--ja är också det andra klicket); --json ger svaret som data
// Kvittot i .runtime/cleanup/ säger vem som raderade: Jakob i studion, en agents sida i studion, eller agenten som körde kommandot.
// Skyddet mot ett felklick är frågan: det som gäller i sitt steg i filmbanken eller som 3D-scenen laddar, som har en roll, som är betalt och inte går att göra om, som
// väntar på hans dom eller som andra saker pekar på kräver ett andra klick (niva 'skyddad'); det som går att göra om gratis
// eller som han har dömt Inte bra går med ett klick (niva 'fri'). Aldrig erbjudet ('aldrig'): det Git har, också inne i en
// enhet (det står kvar när resten tas), hans domar och anteckningar, korten i Beslut, kortplanen, hans sparade val, liggarna
// över betalda anrop, programmen, indata till ett bygge och livebordets film. Vägrat ('vagras'): det ett register håller som
// inte kan rättas här (ett kort i Beslut som inte är besvarat, ett träd i Karta, en beställning som pågår, kopian
// på nätet, ett lås för en körning): pekaren tas bort först, där den står.
// Rättat i samma steg: rollen i Material (data/media-roles.json), raden om en av dockans filmer
// (data/rendered-references.json) och avatarernas vägars pekare på en modell eller ett prov (vagar.json, listorna `var`, på
// en rad eller en rad per pekare). Allt under låsen på rollerna i Material och på dockans filmer (tools/write-lock.ts; studion
// och tools/doll-reference-put.ts skriver dem också), i en ordning där ett fel aldrig behöver lägga tillbaka ett register:
// allt prövas först; filerna flyttas åt sidan (tools/set-aside.ts), och en som hålls stoppar det innan något register rörs;
// registren skrivs i ett steg, allt eller inget, och faller det flyttas filerna tillbaka; först sist raderas de (radera).
// Filmbanken (den äldre dealerns filmer, ankare och det runt dem; spelet som spelade dem är borta sedan 2026-11-28) tas
// genom tools/media-thin.ts removeOnWord (hard: dess poster lämnar registret, hans domar står kvar som rader i
// data/motions-removed.jsonl, i samma steg som rollerna och vägarna här), allt annat här, bara inom stället i kartan. Den
// automatiska gallringen (media-thin.ts --auto) är en annan sak: den raderar utan hans klick och behåller sin papperskorg.
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PLATSER, lasFor, okanda, osakerSokvag, platsFor, platsMatt, storlek, talOrd, type Enhet, type Plats, type PlatsMatt, type ProvInfo} from '../../lager.ts';
import {IN_FLIGHT, removeOnWord, TRASH, type Pointer} from './media-thin.ts';
import {ROLES_FILE} from './media-roles.ts';
import {motionRegister} from './register-store.ts';
import {HOLD, MARK_TEXT, leftWords, setAside, sweep, type Waiting} from './set-aside.ts';
import {HalfUndone, textOrNull, textStep, withLock} from './write-lock.ts';

export const CASINO = path.resolve(import.meta.dirname, '../..');
const BJ = 'blackjack-dealer', AP = 'avatar-auto-pipeline';
const REFERENSER_FIL = 'data/rendered-references.json';
const ROLLER = `${BJ}/${ROLES_FILE}`, REFERENSER = `${BJ}/${REFERENSER_FIL}`, VAGAR = `${AP}/vagar.json`;
const MEDIA = /\.(?:mp4|mov|webm|mkv|wav|mp3|m4a|png|jpe?g|webp|glb|tar)$/i;

export type Niva = 'fri' | 'skyddad' | 'vagras' | 'aldrig';
/** En följd i hans ord; skyddar: den kräver ett andra klick. */
export type Orsak = {text: string; skyddar: boolean};
export type Fraga = {
  id: string; namn: string; plats: string | null; platsNamn: string;
  niva: Niva;
  /** Följderna, i hans ord ("Den är filmen som gäller i sitt steg (Granska visar den där): steget blir utan film."). */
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

/** Var ett register står i studions ord (removeOnWord säger vilken fil som pekar). */
const PEKAR_ORD: [RegExp, string][] = [
  [/data\/decisions\.json/, 'Ett kort i Beslut frågar om det: svara på kortet, så tas det bort när svaret är utfört.'],
  [/data\/media-roles\.json/, 'En roll i Material nämner den: ta bort rollen i Material först.'],
  [/ingen vanlig fil|Länk vägras|Omdirigerad sökväg|Utanför vald rot/, 'En fil i den är en länk eller ingen vanlig fil: den raderas inte härifrån.'],
  [/data\/studio-release\.json/, 'Det finns med i kopian på nätet.'],
  [/data\/dealer-(?:trees|compositions)\.json/, 'Det används i ett träd i Karta.'],
  [/data\/orders\//, 'En beställning som pågår använder det.'],
];
export const vagranOrd = (reason: string): string =>
  PEKAR_ORD.find(([p]) => p.test(reason))?.[1] ?? (/skyddad/.test(reason) ? 'Original och referenser raderas aldrig.' : 'Det gick inte att radera.');

type Roll = {dealer: string; id: string; role: string; name?: string; state?: string; path?: string};
/** Rollerna i Material vars bild ligger i enheten (sökvägen räknad från blackjack-dealer). */
function rollerI(casino: string, unit: string): Roll[] {
  const roles = json<{dealers?: Record<string, {entries?: Roll[]}>}>(casino, ROLLER);
  return Object.entries(roles?.dealers ?? {}).flatMap(([dealer, d]) => (d.entries ?? []).filter(e => typeof e.path === 'string' && inne(e.path, unit)).map(e => ({...e, dealer})));
}
const ROLL_ORD: Record<string, string> = {'ankare-1': 'ankare 1', 'ankare-2.1': 'ankare 2.1', 'ankare-2.2': 'ankare 2.2', 'ankare-2.3': 'ankare 2.3', keystone: 'keystone', ingangsbild: 'ingångsbild', film: 'film', referens: 'referens', arbetsmaterial: 'arbetsmaterial'};
const rollOrd = (r: Roll) => ROLL_ORD[r.role] ?? r.role.replace(/-/g, ' ');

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
  const o = json<{status?: string}>(casino, `${BJ}/data/orders/${id}.json`);
  if (!o) return false;
  if (o.status === 'UTKAST') return true;
  const kvitto = json<{takes?: {status?: string}[]}>(casino, `${BJ}/assets/orders/${id}/receipt.json`);
  if (kvitto?.takes?.some(t => IN_FLIGHT.has(t.status ?? ''))) return true;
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
 * Hur pekarna på det som raderas rättas: rollerna i Material, raderna om dockans filmer och vägarnas listor `var`. Skriver
 * inget; en ändring finns bara där något verkligen ändras. hinder: en pekare som inte går att ta bort här.
 */
function planera(casino: string, delar: string[]): Plan {
  const andringar: Andring[] = [];
  const inom = delar.map(f => f.startsWith(`${BJ}/`) ? f.slice(BJ.length + 1) : null).filter((x): x is string => !!x);
  const roller = las(casino, ROLLER), roles = inom.length ? json<{dealers?: Record<string, {entries?: Roll[]}>}>(casino, ROLLER) : null;
  let n = 0;
  for (const d of Object.values(roles?.dealers ?? {})) if (d.entries) { const before = d.entries.length; d.entries = d.entries.filter(e => !(typeof e.path === 'string' && inom.some(u => inne(e.path!, u)))); n += before - d.entries.length; }
  if (n) andringar.push({fil: ROLLER, fore: roller, efter: JSON.stringify(roles, null, 2) + '\n',
    ska: n === 1 ? 'Rollen i Material tas bort.' : `${talOrd(n)} roller i Material tas bort.`, gjort: n === 1 ? 'Rollen i Material är borttagen.' : `${talOrd(n)} roller i Material är borttagna.`});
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
/** Planens register som removeOnWord tar dem (sökvägen från blackjack-dealer, texten den lästes och texten efter). */
const pekare = (plan: Plan): Pointer[] => plan.andringar.map(a => ({rel: path.posix.relative(BJ, a.fil), before: a.fore, after: a.efter}));
/** Planens register som har ändrats sedan planen lästes ur dem. */
const andrade = (casino: string, plan: Plan) => plan.andringar.filter(a => textOrNull(path.join(casino, a.fil)) !== a.fore).map(a => a.fil);

// ---- enheten och frågan -----------------------------------------------------------------------------------------
/** git: filerna Git har under stället. */
type Hittad = {plats: Plats | null; pm: PlatsMatt | null; enhet: Enhet | null; prov: Map<string, ProvInfo>; git: ReadonlySet<string>; fel: string | null};
async function hitta(casino: string, id: string): Promise<Hittad> {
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
  const ctx = await lasFor(casino, p);
  if (ctx.git.has(id)) return {plats: p, ...tom, fel: 'Git har den: kod och register raderas inte från studion.'};
  const pm = platsMatt(casino, p, ctx);
  const enhet = pm.enheter.find(e => e.id === id) ?? null;
  return {plats: p, pm, enhet, prov: ctx.prov, git: ctx.git, fel: enhet ? null : existsSync(path.join(casino, id)) ? 'Det är ingen sak i kartan: det raderas inte här.' : 'Det finns inte här.'};
}
/** Filerna och mapparna enheten är, från repots rot. */
const delarAv = (e: Enhet) => e.filer.length ? e.filer : [e.id];

/** Vad en radering av enheten gör, i hans ord. */
export const fraga = async (casino: string, id: string, now = Date.now()): Promise<Fraga> => (await prova(casino, id, now)).fraga;

/**
 * Följden när banken säger att något används (use 'spelas' i tools/media-audit.ts), i hans ord. Spelet finns inte längre;
 * det som läser saken i dag är den äldre dealerns filmbank (src/clip-graph.ts buildGraph: filmen som gäller i ett steg,
 * som Granska visar och gallringen skyddar) och 3D-scenens kod (src/scene3d-*.ts, vyn Scenen).
 */
export function lasesIDag(top: string, why: readonly string[]): string {
  if (top === 'motions') return 'Den är filmen som gäller i sitt steg (Granska visar den där): steget blir utan film.';
  const kod = why.map(w => /^(src\/\S+\.ts) laddar den$/.exec(w)?.[1]).find(Boolean);
  if (kod) return /^src\/scene3d/.test(kod) ? `3D-scenen laddar den (${kod}): den saknas i vyn Scenen.` : `Koden i ${kod} laddar den: den saknas där.`;
  return 'Den hör till en film som gäller i sitt steg: filmen blir utan den.';
}

/** Filmbanken: målet removeOnWord tar (en film med sitt id, annat med sin väg från blackjack-dealer) och dess vanliga val. */
const iBanken = (casino: string, rel: string) => {
  const top = rel.split('/')[1], name = rel.split('/').at(-1)!;
  return {target: top === 'motions' ? name : rel, o: {repo: path.join(casino, BJ), trash: path.join(casino, BJ, TRASH), receiptDir: path.join(casino, BJ, '.runtime/cleanup')}};
};

/**
 * Frågan, och det raderingen behöver: allt som vägrar en radering prövas här, innan något ändras. Det removeOnWord vägrar
 * prövas med pekarna som raderingen själv tar bort redan borta (planen), så att inget annat skäl döljs bakom dem.
 */
async function prova(casino: string, id: string, now: number): Promise<{fraga: Fraga; h: Hittad; plan: Plan}> {
  const h = await hitta(casino, id), p = h.plats, inget: Plan = {andringar: [], hinder: null};
  const bas = {id, namn: h.enhet?.namn ?? id.split('/').at(-1)!, plats: p?.id ?? null, platsNamn: p?.namn ?? '', bytes: h.enhet?.bytes ?? 0, files: h.enhet?.files ?? 0, rattas: [] as string[], orsaker: [] as Orsak[]};
  if (h.fel || !p) return {fraga: {...bas, niva: 'vagras', vagras: h.fel ?? 'Det finns inte här.'}, h, plan: inget};
  if (!h.enhet) return {fraga: {...bas, niva: 'aldrig', vagras: p.git ? 'Git har den: kod och register raderas inte från studion.' : p.aldrig ?? 'Det raderas inte här.'}, h, plan: inget};
  const e = h.enhet, o: Orsak[] = bas.orsaker;
  const skydda = (text: string) => o.push({text, skyddar: true}), saga = (text: string) => o.push({text, skyddar: false});
  const delar = delarAv(e), plan = planera(casino, delar);
  let vagras: string | null = plan.hinder;
  if (e.git) saga(`${talOrd(e.git, true)} ${e.git === 1 ? 'fil' : 'filer'} i den har Git: de står kvar.`);

  if (p.banken) {
    const rel = e.id.slice(BJ.length + 1), top = rel.split('/')[1], name = rel.split('/').at(-1)!;
    const use = e.bank?.use, judged = e.bank?.judged ?? '';
    // removeOnWord tar varje fil i enheten: en som Git har skulle gå med.
    if (!vagras && [...h.git].some(g => inne(g, e.id))) vagras = 'Git har en fil i den: den raderas inte härifrån.';
    const avvisad = /\((?:REJECTED)\)/.test(judged), godkand = /\((?:ACCEPTED|SECONDARY)\)/.test(judged);
    if (top === 'proofs') {
      // Hans ord om provet: hisWord (studio/lib/proof-areas.ts), det enda svaret, genom kartan.
      const info = h.prov.get(name), slask = slaskenAv(casino, name), original = existsSync(path.join(casino, e.id, 'original'));
      if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om provet: svara på kortet, så tas det bort när svaret är utfört.';
      else if (e.dom === 'utan') skydda('Det väntar på din dom: du har inte sagt något om det.');
      else if (info?.bra) skydda(`Du har sagt Bra om ${talOrd(info.bra, true, false)} ${info.bra === 1 ? 'sak' : 'saker'} i provet.`);
      else saga(info?.inteBra ? 'Du har dömt det Inte bra.' : 'Du har sagt ditt om det.');
      if (original || slask.length) skydda('Dess original (betalda filmer och modeller) raderas med det: de går inte att göra om.');
      saga('Dina anteckningar om provet finns kvar.');
    } else {
      if (use === 'spelas') skydda(lasesIDag(top, e.bank?.why ?? []));
      if (godkand) skydda('Du har godkänt den.');
      else if (avvisad) saga('Du har dömt den Inte bra.');
      for (const r of rollerI(casino, rel)) (r.state === 'ersatt' || r.state === 'arkiverad' ? saga : skydda)(`Har rollen ${rollOrd(r)} i Material${r.state === 'ersatt' || r.state === 'arkiverad' ? ` (${r.state})` : ''}: rollen tas bort med den.`);
      if (top === 'orders') { if (bestallningPagar(casino, name, levererade(casino))) vagras ??= 'Beställningen pågår: den raderas när den är klar.'; skydda('Betald, går inte att göra om. Kvittona står kvar.'); }
      else if (['motions', 'anchors', 'films'].includes(top) && !avvisad) skydda(top === 'anchors' ? 'Betald bild, går inte att göra om.' : 'Betald film, går inte att göra om.');
      if (top === 'references') {
        let styr = false; try { styr = readdirSync(path.join(casino, e.id)).some(f => /^styrbild/.test(f)); } catch { /* ingen mapp */ }
        if (styr) skydda('Styrbilden är betald och går inte att göra om; dockans film går att filma igen.');
        else saga('Dockans film går att filma igen.');
      }
      if (e.gratis && top !== 'references') saga(`Går att göra om gratis: ${p.hur ?? 'med ett verktyg'}.`);
    }
    // Det som removeOnWord vägrar också på hans ord (en pekare som inte rättas här, ett kort i Beslut), med planens pekare borta.
    const bank = iBanken(casino, rel);
    const {result} = await removeOnWord([bank.target], {...bank.o, why: 'fråga', dry: true, now, pointers: pekare(plan)});
    if (result.refused.length) vagras ??= vagranOrd(result.refused[0].reason);
  } else {
    const minuter = e.andrad ? Math.max(1, Math.round((now - Date.parse(e.andrad)) / 60000)) : Infinity;
    // Ett lås i slasken (gpu-och-headless.lock): en körning håller det, och bara den som satte det tar bort det.
    if (/\.lock$/i.test(e.id)) vagras ??= 'Ett lås för en körning som pågår: den som satte det tar bort det.';
    if (p.vantar) {
      if (e.dom === 'vantar') vagras ??= 'Ett kort i Beslut frågar om dem: svara på kortet först.';
      else if (e.dom === 'domt') saga('Du har sagt ditt om provet med samma namn.');
      else skydda(e.utanProv ? 'Väntar på din dom, men inget prov visar dem i Granska.' : 'Väntar på din dom.');
      skydda('Kan vara betalt: går inte att göra om.');
    }
    if (p.id === 'arbete' && minuter < 60) skydda(`En chatt kan arbeta i den just nu (ändrad för ${minuterOrd(minuter)} sedan).`);
    if (p.id === 'personer') skydda('Bilderna av en person går inte att göra om.');
    if (p.id === 'korningar') skydda('Körningen kan ha kostat (Meshy, Runway): den går inte att göra om gratis.');
    if (p.id === 'papperskorgen') saga('Det som ligger i papperskorgen raderas för gott.');
    if (p.id.startsWith('okand-')) skydda('Kartan känner inte mappen: titta först.');
    const kod = [...new Set(e.anvands.filter(a => a.kod).map(a => a.ord))];
    if (kod.length) skydda(`${kod.length === 1 ? kod[0] : `${kod.slice(0, -1).join(', ')} och ${kod.at(-1)!.toLowerCase()}`} laddar den: den saknas där tills den ${e.gratis ? 'byggs igen' : 'görs om, och det går inte gratis'}.`.replace(/(, |och )([A-ZÅÄÖ])/g, (_, a, b) => a + b.toLowerCase()));
    // Ett register som raderingen rättar (planen säger vad); annars står pekaren kvar och skyddar.
    const rattar = (fil: string) => plan.andringar.some(x => x.fil === fil);
    for (const a of e.anvands.filter(a => !a.kod)) {
      if (a.ord === 'Avatarernas vägar') { if (!rattar(VAGAR)) saga('Avatarernas vägar nämner den i en beskrivning.'); continue; }
      if (a.ord === 'Dockans filmer för beställningarna' && rattar(REFERENSER)) continue;
      skydda(`${a.text}.`);
    }
    if (e.gratis) saga(`Går att göra om gratis${p.hur ? `: ${p.hur}` : ''}.`);
    else if (!o.some(x => x.skyddar) && !p.vantar && p.id !== 'papperskorgen' && p.id !== 'arbete') skydda('Går inte att göra om gratis.');
  }
  const niva: Niva = vagras ? 'vagras' : o.some(x => x.skyddar) ? 'skyddad' : 'fri';
  return {fraga: {...bas, niva, vagras, orsaker: o, rattas: plan.andringar.map(a => a.ska)}, h, plan};
}

// ---- raderingen -------------------------------------------------------------------------------------------------
/** Varför en del inte tas (en osäker väg, det Git har, en länk, något utanför stället), eller null. */
function hinderFor(casino: string, rel: string, mapp: string, git: ReadonlySet<string>): string | null {
  const fel = osakerSokvag(rel); if (fel) return fel;
  if (git.has(rel)) return `${rel}: Git har den.`;
  try {
    const abs = path.join(casino, rel), rot = realpathSync(path.join(casino, mapp));
    if (lstatSync(abs).isSymbolicLink()) return `${rel} är en länk: den raderas inte härifrån.`;
    const r = path.relative(rot, realpathSync(abs));
    if (!r || r.startsWith('..') || path.isAbsolute(r)) return `${rel} ligger inte i stället.`;
  } catch (error) { return `${rel}: ${error instanceof Error ? error.message : error}`; }
  return null;
}
/** Filerna en del tar med sig, från repots rot: en fil själv; i en mapp varje fil och länk utom det Git har, som står kvar. */
function filerAv(casino: string, rel: string, git: ReadonlySet<string>): string[] {
  if (!lstatSync(path.join(casino, rel)).isDirectory()) return [rel];
  return readdirSync(path.join(casino, rel), {withFileTypes: true}).flatMap(x => { const q = `${rel}/${x.name}`; return x.isDirectory() ? filerAv(casino, q, git) : git.has(q) ? [] : [q]; });
}
/** Tar bort de mappar under abs (och abs) som raderingen lämnade tomma; en mapp med det Git har står kvar. */
const rensa = (abs: string) => { if (!existsSync(abs) || !lstatSync(abs).isDirectory()) return; for (const n of readdirSync(abs)) rensa(path.join(abs, n)); if (!readdirSync(abs).length) rmdirSync(abs); };
const ord = (error: unknown) => error instanceof Error ? error.message : String(error);

/**
 * Raderar enheten. andra: det andra klicket, som det skyddade kräver. vem: vem som raderar, som kvittot säger det ("Jakob i
 * studion", "en agents sida i studion", "en agent på kommandoraden (claude-x)"). Allt under låsen på rollerna i Material och
 * på dockans filmer, i den här ordningen, så att ett fel aldrig behöver lägga tillbaka ett register: (1) allt prövas (prova,
 * och varje dels egna skäl); (2) varje fil som ska gå flyttas åt sidan (tools/set-aside.ts), och en som inte går att flytta
 * (ett annat program håller den) flyttar tillbaka de andra och stoppar raderingen innan något register har rörts; (3)
 * registren skrivs i ett steg, allt eller inget: för spelets bank i removeOnWords steg tillsammans med filmregistret, annars
 * här, och faller det flyttas filerna tillbaka; (4) först då raderas mappen åt sidan, och går inte det tar nästa radering den.
 */
export async function radera(casino: string, id: string, o: {andra?: boolean; now?: number; vem: string}): Promise<Raderat> {
  const now = o.now ?? Date.now(), vem = o.vem.trim() || AGENT;
  const nej = (vagrat: string | null): Raderat => ({id, raderat: [], bytes: 0, rattat: [], vagrat, vem});
  // Låsen på de två registren i blackjack-dealer som andra också skriver: rollerna (studion, order-bring) och dockans filmer
  // (tools/doll-reference-put.ts), alltid i den ordningen.
  const bj = path.join(casino, BJ);
  // Raderingar åt sidan som svepet inte kunde rätta: de väntar på en människa eller en agent, och svaret säger det.
  let vantar: Waiting[] = [];
  try {
  // Det tidigare raderingar lämnade åt sidan rättas först, under skrivarnas lås, innan raderingen tar sina egna.
  try { vantar = await sweep(bj); } catch (error) { vantar = [{dir: path.join(bj, HOLD), beslut: false, text: `Raderingar åt sidan kunde inte rättas nu (${ord(error)}): nästa radering försöker igen.`}]; }
  const svar = await withLock(bj, ROLES_FILE, () => withLock(bj, REFERENSER_FIL, async (): Promise<Raderat> => {
    const {fraga: f, h, plan} = await prova(casino, id, now);
    if (f.niva === 'aldrig' || f.niva === 'vagras') return nej(f.vagras);
    if (f.niva === 'skyddad' && !o.andra) return nej('Det kräver ett andra klick.');
    if (!h.enhet || !h.plats) return nej('Det finns inte längre.');
    const e = h.enhet, p = h.plats, delar = delarAv(e), git = h.git;
    const rel = e.id.slice(BJ.length + 1), top = rel.split('/')[1], name = rel.split('/').at(-1)!;
    // (1) Det som tas här (allt utanför spelets bank, och ett provs original i slasken), med stället det ska ligga i: varje
    // dels skäl att låta bli, och registren som de lästes, prövade innan något ändras.
    const delarBort: [string, string][] = p.banken
      ? (top === 'proofs' ? slaskenAv(casino, name).map(d => [d, d.split('/').slice(0, 3).join('/')]) : [])
      : delar.filter(d => existsSync(path.join(casino, d))).map(d => [d, h.pm!.mappar.find(m => inne(d, m)) ?? p.mapp]);
    for (const [d, mapp] of delarBort) { const fel = hinderFor(casino, d, mapp, git); if (fel) return nej(fel); }
    const andrat = andrade(casino, plan);
    if (andrat.length) return nej(`${andrat.join(', ')} ändrades medan raderingen förbereddes: försök igen.`);

    const why = `${vem[0].toUpperCase()}${vem.slice(1)} raderade: ${e.namn} (${id})`, base = path.join(bj, HOLD);
    const rattat = plan.andringar.map(a => a.gjort), raderat: string[] = [];
    // (2) Det som tas här, åt sidan: en fil som hålls stoppar det, och de andra kommer tillbaka.
    const aside = delarBort.length ? setAside(casino, base, delarBort.flatMap(([d]) => filerAv(casino, d, git))) : null;
    // Ett fel före (4): registren är som förut, och filerna flyttas tillbaka. Ett steg som inte kunde läggas tillbaka helt
    // (HalfUndone) lämnar filerna åt sidan: nästa svep lägger tillbaka texterna ur stegets logg först, och sedan filerna.
    const tillbaka = (error: unknown) => {
      if (error instanceof HalfUndone) { aside?.release(); return error; }
      const kvar = aside?.back() ?? [];
      return kvar.length ? new Error(`${ord(error)} Och ${leftWords(kvar)} kom inte tillbaka: de ligger i ${aside!.dir}.`, {cause: error}) : error;
    };
    let bytes = aside?.files.reduce((s, f) => s + f.bytes, 0) ?? 0, kvitto: string | null = null, atSidan = false;
    const fel: string[] = [];
    if (p.banken) {
      // (3) Filmregistret, planens register och mappens märke i removeOnWords steg (i dess logg); den gör sitt eget (2) och (4).
      const bank = iBanken(casino, rel), marks: Pointer[] = aside ? [{rel: path.relative(bj, aside.mark).split(path.sep).join('/'), before: null, after: MARK_TEXT}] : [];
      let result;
      try { ({result, receipt: kvitto} = await removeOnWord([bank.target], {...bank.o, why, hard: true, now, ...(top === 'orders' ? {only: MEDIA} : {}), pointers: [...pekare(plan), ...marks]})); }
      catch (error) { throw tillbaka(error); }
      if (result.refused.length) { const vagrat = tillbaka(null); if (vagrat) throw vagrat; return nej(vagranOrd(result.refused[0].reason)); }
      raderat.push(...result.units.map(u => `${BJ}/${u}`)); bytes += result.done.reduce((s, d) => s + d.bytes, 0);
      if (result.error) fel.push(result.error);
      if (result.done.some(d => d.action === 'flyttad')) atSidan = true; // its folder aside could not be deleted
    } else {
      // (3) Planens register och mappens märke, i ett steg (i mappens logg): allt eller inget.
      const steg = textStep(aside?.log);
      try {
        const andratNu = andrade(casino, plan);
        if (andratNu.length) throw new Error(`${andratNu.join(', ')} ändrades medan raderingen förbereddes: försök igen.`);
        for (const a of plan.andringar) steg.put(path.join(casino, a.fil), a.efter);
        if (aside) steg.put(aside.mark, MARK_TEXT);
      } catch (error) { throw tillbaka(steg.undo(error)); }
    }
    // (4) Registren har släppt filerna: härifrån flyttas inget tillbaka, och kvittot skrivs vad som än händer, med felet i.
    const egna: string[] = [];
    try { aside?.drop(); } catch (error) { atSidan = true; egna.push(`${ord(error)} Filerna ligger kvar i ${path.relative(casino, aside!.dir).split(path.sep).join('/')}: nästa radering tar bort dem.`); }
    for (const [d] of delarBort) { try { rensa(path.join(casino, d)); } catch (error) { egna.push(`${ord(error)} (en tom mapp står kvar)`); } raderat.push(d); }
    // Den mapp en grupp av filer låg i står kvar; en tom mapp efter en körnings steg tas bort.
    const upp = path.posix.dirname(e.id);
    if (!p.banken && p.delning === 'barnbarn') { try { if (existsSync(path.join(casino, upp)) && !readdirSync(path.join(casino, upp)).length) rmdirSync(path.join(casino, upp)); } catch (error) { egna.push(`${ord(error)} (en tom mapp står kvar)`); } }
    fel.push(...egna);
    try {
      if (kvitto && egna.length) {
        // Spelets banks kvitto (removeOnWords) får det som gick fel här efter.
        const skrivet = JSON.parse(readFileSync(kvitto, 'utf8')) as {error?: string | null};
        writeFileSync(kvitto, JSON.stringify({...skrivet, error: [skrivet.error, ...egna].filter(Boolean).join(' ')}, null, 2) + '\n');
      } else if (!kvitto) {
        const mapp = path.join(casino, BJ, '.runtime/cleanup');
        mkdirSync(mapp, {recursive: true});
        writeFileSync(path.join(mapp, `${new Date(now).toISOString().replace(/[:.]/g, '-')}-raderat.json`), JSON.stringify({tool: 'tools/lager-remove.ts', at: new Date(now).toISOString(), vem, why, raderat, bytes, rattat, ...(fel.length ? {error: fel.join(' ')} : {})}, null, 2) + '\n');
      }
    } catch (error) { fel.push(`Kvittot kunde inte skrivas: ${ord(error)}`); }
    return {id, raderat, bytes, rattat, vagrat: null, vem, ...(fel.length ? {fel: fel.join(' '), ...(atSidan ? {kvarAtSidan: true} : {})} : {})};
  }));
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
    const f = await fraga(CASINO, id);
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
