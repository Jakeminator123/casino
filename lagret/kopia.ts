// Kopian (Jakob 2026-12-05: "förenkla och fixa så allt blir bra", när repot flyttade till den stationära datorn och det
// mesta utanför Git bara fanns på den bärbara): det som ligger utanför Git och inte går att göra om, ut till en disk och
// hem igen. Samma kommando är säkerhetskopian och flytten till en ny dator. Vad som tas står i kartan (lagret/karta.ts):
// varje ställe som Git inte har och som inte går att göra om gratis, utan filerna Git har.
//   node lagret/kopia.ts                          visar vad en kopia tar, ställe för ställe, och gör ingenting
//   node lagret/kopia.ts <mapp> [--allt]           kopierar dit; det som redan ligger där lika stort och lika nytt hoppas över,
//                                                 och inget i mappen tas bort. --allt tar också det som går att göra om men
//                                                 tar tid (klippen, dockans inspelningar, plattorna)
//   node lagret/kopia.ts --fran <mapp> [--allt]    tar hem en kopia: varje fil som saknas här läggs in; en fil som finns här
//                                                 och skiljer sig lämnas som den är och sägs
//   --livefilmen                                  filmen av livebordet följer med, ut eller hem. Bara på Jakobs ord (AGENTS.md,
//                                                 regel 3: den kopieras och flyttas inte utan hans ord).
// Aldrig med: nycklarna (.env, regel 2: han kopierar dem själv), det som går att hämta eller bygga igen (programmen,
// studions bygge, mätverktygens modeller), slaskens pågående arbete, och i .runtime/ annat än liggarna över betalda anrop
// (Runway, RunPod, den externa granskaren), raderingarnas kvitton och loggarna över hans ord (inga lås, inga mappar åt
// sidan, inga cacher).
// En kopia går till en disk: en mapp i repot, eller en som synkas till nätet (OneDrive, Dropbox, Google Drive, iCloud,
// Box), vägras, för det som läggs där skickas vidare utan att någon har sagt ja till det.
import {copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync, statSync, utimesSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CASINO, PLATSER, gitHar, mapparAv, storlek, type Plats} from './karta.ts';

/** Det i .runtime/ som är värt en kopia: liggarna över betalda anrop (Runway, RunPod, den externa granskaren),
 *  raderingarnas kvitton, och loggarna över hans ord i Granska och Beslut (domen/verktyg/proof-notes-store.ts, decision-store.ts). */
export const RUNTIME_DELAR = ['runway-api', 'runpod', 'extern-domare', 'cleanup', 'proof-notes.jsonl', 'decision-answers.jsonl'] as const;
/** Slag som --allt tar med: det som går att göra om, men tar tid (klippen, dockans inspelningar, plattorna). */
const ALLT_SLAG = new Set<Plats['slag']>(['dockfilmer', 'filmer', 'foremal']);
/** Mappnamn som synkas till nätet: en kopia dit vägras. */
const MOLN = /(^|[\\/])(onedrive[^\\/]*|dropbox[^\\/]*|google ?drive[^\\/]*|googledrive[^\\/]*|icloud ?drive[^\\/]*|iclouddrive[^\\/]*|box)([\\/]|$)/i;

export type Val = {allt?: boolean; livefilmen?: boolean};
export type Stalle = {plats: Plats; filer: string[]; bytes: number};

const slash = (p: string) => p.replace(/\\/g, '/');

/** Ställena en kopia tar: de som Git inte har och som inte går att göra om gratis (med --allt också de som tar tid). */
export function stallen(o: Val = {}): Plats[] {
  return PLATSER.filter(p => {
    if (p.git) return false;
    if (p.id === 'livefilmen') return !!o.livefilmen;
    if (p.slag === 'matdata' || p.slag === 'tillfalligt' || p.slag === 'program') return p.id === 'verktygens-eget';
    return !p.gratis || (!!o.allt && ALLT_SLAG.has(p.slag));
  });
}

/** Filerna i en mapp och under den (från rot), utan länkar, utan det som står i utom (namn i mappens första led); en fil
 *  är sig själv. */
function filerUnder(rot: string, mapp: string, utom: readonly string[] = []): string[] {
  try { const l = lstatSync(path.join(rot, mapp)); if (l.isFile()) return [mapp]; if (!l.isDirectory()) return []; } catch { return []; }
  const ut: string[] = [], stack = [mapp];
  while (stack.length) {
    const rel = stack.pop()!;
    let list; try { list = readdirSync(path.join(rot, rel), {withFileTypes: true}); } catch { continue; }
    for (const e of list) {
      if (rel === mapp && utom.includes(e.name)) continue;
      const r = `${rel}/${e.name}`;
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) stack.push(r); else if (e.isFile()) ut.push(r);
    }
  }
  return ut;
}

/** Ett ställes filer i rot (repot eller en kopia), utan det Git har i repot. */
function stalletsFiler(rot: string, p: Plats, git: ReadonlySet<string>): string[] {
  const mappar = p.id === 'verktygens-eget' ? RUNTIME_DELAR.map(d => `.runtime/${d}`) : mapparAv(rot, p);
  const filer = mappar.flatMap(m => filerUnder(rot, m, p.utom ?? []));
  // En nyckelfil följer aldrig med, var den än ligger (regel 2).
  return filer.filter(f => !git.has(f) && !/(^|\/)\.env/.test(f) && !(p.id === 'verktygens-eget' && /\.lock$|[\\/]locks?[\\/]/.test(f)));
}

/** Vad en kopia tar ur rot: ställe för ställe, filerna och storleken. git: det repot har i Git (tomt för en kopia). */
export function vadKopianTar(rot: string, o: Val = {}, git?: ReadonlySet<string>): Stalle[] {
  const valda = stallen(o);
  const har = git ?? gitHar(rot, valda.flatMap(p => p.id === 'verktygens-eget' ? [] : mapparAv(rot, p)));
  return valda.map(plats => {
    const filer = stalletsFiler(rot, plats, har);
    return {plats, filer, bytes: filer.reduce((s, f) => s + statSync(path.join(rot, f)).size, 0)};
  });
}

/** Varför en mapp inte får ta emot en kopia, eller null. */
export function mappensFel(mal: string, casino = CASINO): string | null {
  const abs = path.resolve(mal);
  const verklig = (p: string) => { try { return realpathSync(p); } catch { return p; } };
  const repo = slash(verklig(casino)).toLowerCase(), m = slash(existsSync(abs) ? verklig(abs) : abs).toLowerCase();
  if (m === repo || m.startsWith(`${repo}/`) || repo.startsWith(`${m}/`)) return `${mal} ligger i repot eller runt det: en kopia går till en annan disk eller mapp.`;
  if (MOLN.test(abs)) return `${mal} ser ut att synkas till nätet: en kopia går till en disk, aldrig dit, för det som läggs där skickas vidare utan att någon har sagt ja till det.`;
  return null;
}

/** Kopierar en fil så att den blir hel eller inte alls, med originalets ändringstid. */
function kopieraFil(fran: string, till: string): void {
  mkdirSync(path.dirname(till), {recursive: true});
  const tmp = `${till}.kopieras`;
  try { copyFileSync(fran, tmp); const s = statSync(fran); utimesSync(tmp, s.atime, s.mtime); renameSync(tmp, till); }
  catch (error) { rmSync(tmp, {force: true}); throw error; }
}

export type Utfall = {kopierade: string[]; fanns: string[]; skiljer: string[]; bytes: number};

/** Repot ut till en mapp. En fil som ligger där lika stor och minst lika ny hoppas över; inget där tas bort. */
export function kopieraUt(mal: string, o: Val = {}, casino = CASINO, git?: ReadonlySet<string>): Utfall {
  const fel = mappensFel(mal, casino); if (fel) throw Error(fel);
  const ut: Utfall = {kopierade: [], fanns: [], skiljer: [], bytes: 0};
  for (const s of vadKopianTar(casino, o, git)) for (const f of s.filer) {
    const fran = path.join(casino, f), till = path.join(mal, f), a = statSync(fran);
    const b = existsSync(till) ? lstatSync(till) : null;
    if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs - 2000) { ut.fanns.push(f); continue; }
    kopieraFil(fran, till); ut.kopierade.push(f); ut.bytes += a.size;
  }
  return ut;
}

/** En kopia hem till repot. Det som saknas läggs in; en fil här som skiljer sig lämnas och sägs, aldrig överskriven. */
export function hamtaHem(fran: string, o: Val = {}, casino = CASINO): Utfall {
  const fel = mappensFel(fran, casino); if (fel) throw Error(fel);
  if (!existsSync(fran)) throw Error(`${fran} finns inte.`);
  const ut: Utfall = {kopierade: [], fanns: [], skiljer: [], bytes: 0};
  for (const s of vadKopianTar(fran, o, new Set())) for (const f of s.filer) {
    const a = statSync(path.join(fran, f)), till = path.join(casino, f);
    if (existsSync(till)) { (statSync(till).size === a.size ? ut.fanns : ut.skiljer).push(f); continue; }
    kopieraFil(path.join(fran, f), till); ut.kopierade.push(f); ut.bytes += a.size;
  }
  return ut;
}

const antal = (n: number) => `${n} ${n === 1 ? 'fil' : 'filer'}`;

function main(args: string[]): number {
  const o: Val = {allt: args.includes('--allt'), livefilmen: args.includes('--livefilmen')};
  const franI = args.indexOf('--fran'), fran = franI >= 0 ? args[franI + 1] : undefined;
  const mal = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--fran');
  if (o.livefilmen) console.log('Filmen av livebordet följer med: det görs bara på Jakobs ord (AGENTS.md, regel 3).');
  if (franI >= 0) {
    if (!fran) { console.error('Skriv mappen kopian ligger i: node lagret/kopia.ts --fran <mapp>'); return 1; }
    const u = hamtaHem(fran, o);
    console.log(`Hem från ${fran}: ${antal(u.kopierade.length)} lades in (${storlek(u.bytes)}), ${antal(u.fanns.length)} fanns redan.`);
    if (u.skiljer.length) console.log(`${antal(u.skiljer.length)} finns här och skiljer sig från kopian; de är lämnade som de är:\n${u.skiljer.map(f => `  ${f}`).join('\n')}`);
    console.log('Nycklarna (.env) följer aldrig med en kopia: lägg dem själv i repots rot.');
    return 0;
  }
  if (mal) {
    const u = kopieraUt(mal, o);
    console.log(`Till ${mal}: ${antal(u.kopierade.length)} kopierades (${storlek(u.bytes)}), ${antal(u.fanns.length)} låg där redan.`);
    console.log('Nycklarna (.env) följer aldrig med: kopiera dem själv om de behövs på en annan dator.');
    return 0;
  }
  const s = vadKopianTar(CASINO, o), summa = s.reduce((t, x) => t + x.bytes, 0);
  console.log(`En kopia${o.allt ? ' med --allt' : ''} tar ${storlek(summa)} i ${antal(s.reduce((t, x) => t + x.filer.length, 0))}:`);
  for (const x of s) console.log(`  ${(x.plats.id === 'verktygens-eget' ? `.runtime (${RUNTIME_DELAR.length} delar)` : x.plats.mapp).padEnd(42)} ${storlek(x.bytes).padStart(9)}  ${antal(x.filer.length).padStart(10)}  ${x.plats.namn}`);
  if (!o.livefilmen) console.log('Filmen av livebordet ingår inte (--livefilmen, bara på Jakobs ord). Nycklarna (.env) ingår aldrig.');
  console.log('Kopiera: node lagret/kopia.ts <mapp på en disk>   Ta hem: node lagret/kopia.ts --fran <mapp>');
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; }
}
