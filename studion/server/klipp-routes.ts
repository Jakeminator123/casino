// The dealers the 3D scene can show (GET /api/klipp): every cut-out sequence on this computer, read from its playlist
// (filmen/klipp/<vem>/<kamera>/<namn>.spellista.json, outside Git; scenen/spellista.ts reads it tolerantly; only those whose
// efterarbete is "utskuren", the plain green-screen cuts beside them are passed over), with whom it is
// of in plain words and each clip as the scene plays it: its address (adresser.ts hands it out by the shape KLIPP_FILE),
// its words for the heads-up line, the frame it starts on at a join, whether its file is there, and what the film register
// (lagret/filmregister.ts) says of the row it names: made before today's motion (`aktuell`), and chosen away by Jakob (val
// "bort": never played, also when an older playlist still lists it; the scene passes it over and says so). Reads only.
// A folder or file whose name is outside the shapes, or that is a link, is passed over: what is listed is what the server
// hands out.
//
// The scene's control pad (scenen/kontrollplatta.ts), where he keys in a path through the dealer's anchors and plays it with a
// person's clips, asks two more routes. Both read the film register (lagret/filmregister.ts) and the clips' folder where the
// server stands, and hand out only what the pad shows:
//   GET /api/klipp/rader                              the registers there are (filmen/bibliotek/<person>/<kamera>.json)
//   GET /api/klipp/rader?dealer=<person>&kamera=<k>   the motion schema's stages and anchors (dockan/rorelsekatalog.json), and
//       each clip row with its anchors, his choice (val), whether it is made for today's motion, its class (klass, or null:
//       "okänd"), the original in words, its neighbour bindings, and its cut-out file in filmen/klipp/<person>/<kamera>/ (the
//       highest version whose key says this row's original, frames and rate; utskurenFil)
//   GET /api/klipp/vag?dealer=&kamera=&ankare=A1,A2.3,…[&klipp=<i>:<id>,…][&klass=<klass>]   the path chooser
//       (filmen/vagvaljare.ts) on those rows: per step its clips by class and choice, the clips that play the path (the
//       suggestion, with what he chose at index i kept) each as the scene plays it, the joins' words and what is missing.
// Test: studion/tester/klipp.test.ts (in a folder of its own, no media needed).
import type {IncomingMessage, ServerResponse} from 'node:http';
import {readFile, readdir, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {KLIPP_MAPP, KLIPP_ROOT} from './adresser.ts';
import {KLIPP_NAMN, SPELLISTA, UTSKUREN, klippetsRad, lasSpellista, skarvar, vadKlippetVisar} from '../../scenen/spellista.ts';
import {registered} from '../../personen/personer.ts';
import {ankarenI, valjVag, type Grund} from '../../filmen/vagvaljare.ts';
import {ANTECKNINGAR, type Ankarbild, type KlippNu, type Original} from '../../lagret/filmregister.ts';

/** A clip as the scene plays it. rad: the heads-up line's words; start: frames left out at its start (the join); gammal: made before today's motion; bort: he has chosen it away, so it is not played; fps: its own rate, where it is not the sequence's. */
export type KlippDel = {src: string; rad: string; skrivs: string | null; start: number; finns: boolean; gammal: boolean; bort: boolean; fps?: number};
/** A sequence: its id is the playlist's name without .spellista.json, unique within its camera's folder; vag: a path keyed in on the control pad, not a playlist. */
export type Sekvens = {id: string; kamera: string; namn: string | null; fps: number | null; bild: [number, number] | null; delar: KlippDel[]; fel: string[]; vag?: true};
export type Dealer = {vem: string; namn: string; docka: boolean; sekvenser: Sekvens[]};
/** The film register's word on each clip row of a person and a camera (row id → made for today's motion, and chosen away), or null when there is no register to ask. */
export type Radord = {aktuell: boolean; bort: boolean};
export type Aktualitet = (person: string, kamera: string) => Promise<ReadonlyMap<string, Radord> | null>;

/** A dealer's name as people say it: Grunddockan; a person's doll, Viktors docka; a person by her first name, Viktor. */
export function dealerNamn(vem: string, dockor: ReadonlySet<string>): string {
  if (vem === 'grund') return 'Grunddockan';
  const forst = vem.split('-')[0], namn = forst.charAt(0).toUpperCase() + forst.slice(1);
  return dockor.has(vem) ? `${namn}${/[sxz]$/.test(namn) ? '' : 's'} docka` : namn;
}

/** The film register's word on each clip (lagret/filmregister.ts lasFilmregister), read where the repo lies; null when it cannot be read. */
const registrets: Aktualitet = async (person, kamera) => {
  try {
    const {lasFilmregister} = await import('../../lagret/filmregister.ts');
    const r = await lasFilmregister(person, kamera);
    const klipp = r.rader.filter(x => x.slag === 'klipp') as {id: string; aktuell: boolean; val?: string}[];
    return klipp.length ? new Map(klipp.map(x => [x.id, {aktuell: x.aktuell, bort: x.val === 'bort'}])) : null;
  } catch { return null; }
};

const mappar = async (dir: string) => (await readdir(dir, {withFileTypes: true}).catch(() => [])).filter(d => d.isDirectory() && KLIPP_MAPP.test(d.name)).map(d => d.name).sort();
/**
 * Every dealer with at least one sequence under rot/filmen/klipp/, people first and then the dolls (Grunddockan first), each
 * by name; a dealer's sequences by camera and name. aktuell: the film register's word (the repo's, by default).
 */
export async function dealrar(rot: string, aktuell: Aktualitet = registrets): Promise<{dealrar: Dealer[]}> {
  const bas = path.join(rot, KLIPP_ROOT), dockor = registered(rot);
  let verklig: string;
  try { verklig = await realpath(bas); } catch { return {dealrar: []}; }
  // A file lies where its name says, and no link leads out of the folder (as the server holds a file before it sends it).
  const ligger = async (...delar: string[]) => { try { return await realpath(path.join(bas, ...delar)) === path.join(verklig, ...delar); } catch { return false; } };
  const fragat = new Map<string, Promise<ReadonlyMap<string, Radord> | null>>();
  const ut: Dealer[] = [];
  for (const vem of await mappar(bas)) {
    const sekvenser: Sekvens[] = [];
    for (const kamera of await mappar(path.join(bas, vem))) {
      const filer = (await readdir(path.join(bas, vem, kamera), {withFileTypes: true}).catch(() => [])).filter(d => d.isFile() && KLIPP_NAMN.test(d.name)).map(d => d.name).sort();
      for (const fil of filer.filter(f => f.endsWith(SPELLISTA))) {
        if (!await ligger(vem, kamera, fil)) continue;
        // Only the cut-out variant is a dealer for the scene (UTSKUREN); a plain cut beside it, or a playlist that does not read
        // (being written, broken: its variant is unknown), is passed over without a word.
        let json: unknown = null;
        try { json = JSON.parse(await readFile(path.join(bas, vem, kamera, fil), 'utf8')); } catch { continue; }
        const s = lasSpellista(json), fel = [...s.fel];
        if (s.efterarbete !== UTSKUREN) continue;
        if (s.namn === null) fel.push('namnet saknas');
        if (s.fps === null) fel.push('bildtakten saknas');
        if (s.kamera !== null && s.kamera !== kamera) fel.push(`den säger kameran ${s.kamera} men ligger under ${kamera}`);
        const person = s.person && KLIPP_MAPP.test(s.person) ? s.person : vem, nyckel = `${person}/${kamera}`;
        if (s.delar.some(d => d.rad) && !fragat.has(nyckel)) fragat.set(nyckel, aktuell(person, kamera));
        const ord = s.delar.some(d => d.rad) ? await fragat.get(nyckel) : null, start = skarvar(s.delar);
        const delar = await Promise.all(s.delar.map(async (d, i): Promise<KlippDel> => ({
          src: `/${KLIPP_ROOT}/${vem}/${kamera}/${d.fil}`, rad: klippetsRad(d, i + 1, s.delar.length), skrivs: d.skrivs, start: start[i],
          finns: await ligger(vem, kamera, d.fil), gammal: !!(d.rad && ord?.get(d.rad)?.aktuell === false), bort: !!(d.rad && ord?.get(d.rad)?.bort)})));
        sekvenser.push({id: fil.slice(0, -SPELLISTA.length), kamera, namn: s.namn, fps: s.fps, bild: s.bild, delar, fel});
      }
    }
    if (sekvenser.length) ut.push({vem, namn: dealerNamn(vem, dockor), docka: vem === 'grund' || dockor.has(vem), sekvenser});
  }
  const ordning = (d: Dealer) => `${d.docka ? 1 : 0}${d.vem === 'grund' ? 0 : 1}${d.namn}`;
  return {dealrar: ut.sort((a, b) => ordning(a).localeCompare(ordning(b), 'sv'))};
}

// ---- the control pad ----------------------------------------------------------------------------------------------------
/** A clip's cut-out file in the scene's folder: its address, the cut-out's version, the after-work steps it was made in ("tom-slask 2"), and whether every step and the cut are today's. */
export type Utskuren = {src: string; version: number; steg: string[]; nu: boolean};
/** His choice for a clip in its sequence (lagret/filmregister.ts KlippVal), or null: not classed. */
type Val = 'forval' | 'variant' | 'bort';
/**
 * A clip row as the pad shows it. namn: his own name for the clip, where it has one; ankare: the anchors it goes through, as
 * it is written; stadium: the stage it is written with; klass: model and height in one word (the film register's klassAv), or
 * null ("okänd"); aktuell: made for today's motion (a clip from a film made from the anchor pictures alone has no motion, and
 * is); rad: what it shows in words;
 * ur: the original it is cut from, in words, and sekund: where in it the clip starts (so that two takes from one film are
 * told apart, as Karta's Klippen names them); bundenTill: the neighbour its join holds against only; utskuren: its cut-out
 * file, or null when there is none to play.
 */
export type Klipprad = {id: string; namn: string | null; skrivs: string; stadium: string | null; ankare: string[]; kalla: string | null; val: Val | null; aktuell: boolean;
  klass: string | null; rad: string; ur: string | null; sekund: number | null; bundenTill: {fore?: string; efter?: string} | null; utskuren: Utskuren | null};
/** A person's clips from a camera as the pad shows them, with the motion schema's stages and anchors. fel: how many faults the register's check finds. */
export type Klippraderna = {dealer: string; namn: string; kamera: string; stadier: {id: string; namn: string; hem: string}[]; ankare: {id: string; namn: string}[];
  klasser: string[]; rader: Klipprad[]; fel: number};
/** A part of the path that plays (the chooser's Del): the stretch from index fran to till, its clip as the scene plays it, or none (a gap: id null). */
export type Vagdel = Omit<KlippDel, 'src' | 'bort'> & {fran: number; till: number; id: string | null; grund: Grund | null; src: string | null};
/** The path chooser's answer as the pad reads it: per step its clips (ids) in their sequences, class by class, the parts, the joins' words and what is missing. */
export type Vagen = {ankare: string[]; satt: number; saknas: string[]; delar: Vagdel[]; skarvar: {vid: string; forra: string; nasta: string; ord: string[]}[];
  steg: {fran: string; till: string; bitar: {fran: number; till: number; skrivs: string[]; grupper: {klass: string | null; forval: string | null; forvalHans: boolean; varianter: string[]; oklassade: string[]; bort: string[]}[]}[]}[]};
/** A clip row as the chooser reads it (the register's, with whether its cut-out file is there and made as today), and what the scene needs to play it: its address and its number of frames. */
type Spelrad = KlippNu & {utskuren: boolean; utskurenNu: boolean; src: string | null; antal: number | null};
/** What is read once for a register: the pad's rows, and the register's rows with the clips made ready for the chooser. */
type Last = {svar: Klippraderna; register: (Spelrad | Original | Ankarbild)[]};

const KATALOG = 'dockan/rorelsekatalog.json', BIBLIOTEK = 'filmen/bibliotek';
/** A cut-out clip's file: its version is the number after utskuren (filmen/klipp.ts filnamn: <id>[.<step>-<v>]….utskuren-<v>.webm). */
const UTSKUREN_FIL = /\.utskuren-([1-9][0-9]*)\.webm$/;
const heltal = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const text = (x: unknown): string | null => typeof x === 'string' && x.trim() ? x.trim() : null;

/**
 * The cut-out file of a clip row among the files of its folder: the highest version whose key (<fil>.nyckel, filmen/klipp.ts)
 * says the row's original, frames and rate, so that a file cut from other frames (the row moved since) is never taken for
 * it; a file without a key is half made and passed over. nu: the cut and every step in it are the versions filmen/klipp.ts
 * makes today, the row's own after-work among them.
 */
async function utskurenFil(mapp: string, adress: string, filer: readonly string[], rad: {id: string; rutor: unknown; fps: unknown; efterarbete?: {namn: string; version: number}},
  sha256: string | null, idag: {skarning: number; versioner: Readonly<Record<string, {version: number}>>}): Promise<Utskuren | null> {
  const borjan = `${rad.id.replace(/\//g, '--')}.`, rutor = Array.isArray(rad.rutor) ? rad.rutor : [];
  const kandidater = filer.filter(f => f.startsWith(borjan) && UTSKUREN_FIL.test(f)).map(f => ({f, v: Number(UTSKUREN_FIL.exec(f)![1])})).sort((a, b) => b.v - a.v || b.f.localeCompare(a.f));
  for (const {f, v} of kandidater) {
    let n: {skarning?: unknown; original?: unknown; rutor?: unknown; fps?: unknown; efterarbete?: unknown};
    try { n = JSON.parse(await readFile(path.join(mapp, `${f}.nyckel`), 'utf8')); } catch { continue; }
    const steg = Array.isArray(n.efterarbete) ? n.efterarbete.filter((s): s is {namn: string; version: number} => typeof s?.namn === 'string' && heltal(s?.version)) : [];
    if (!sha256 || n.original !== sha256 || !Array.isArray(n.rutor) || n.rutor[0] !== rutor[0] || n.rutor[1] !== rutor[1] || n.fps !== rad.fps) continue;
    if (steg.at(-1)?.namn !== UTSKUREN || steg.at(-1)?.version !== v) continue;
    const egen = rad.efterarbete, nu = n.skarning === idag.skarning && steg.every(s => Object.hasOwn(idag.versioner, s.namn) && idag.versioner[s.namn].version === s.version)
      && (!egen || (steg[0]?.namn === egen.namn && steg[0]?.version === egen.version));
    return {src: `${adress}/${f}`, version: v, steg: steg.map(s => `${s.namn} ${s.version}`), nu};
  }
  return null;
}

/**
 * The registers with clips under rot: each person (a folder of the film library) and camera (its register file), by name.
 * A register that has only anchor pictures yet (a new dealer before her first film is cut) is not one: the pad has
 * nothing to lay out for it, and opened her first with "kunde inte läsas".
 */
export async function registren(rot: string): Promise<{registren: {dealer: string; namn: string; kamera: string}[]}> {
  const dockor = registered(rot), ut: {dealer: string; namn: string; kamera: string}[] = [];
  for (const d of (await readdir(path.join(rot, BIBLIOTEK), {withFileTypes: true}).catch(() => [])).filter(d => d.isDirectory() && KLIPP_MAPP.test(d.name)).sort((a, b) => a.name.localeCompare(b.name)))
    for (const f of (await readdir(path.join(rot, BIBLIOTEK, d.name), {withFileTypes: true}).catch(() => [])).filter(f => f.isFile() && /^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(f.name)).map(f => f.name).sort())
      if (/"slag":\s*"klipp"/.test(await readFile(path.join(rot, BIBLIOTEK, d.name, f), 'utf8').catch(() => ''))) ut.push({dealer: d.name, namn: dealerNamn(d.name, dockor), kamera: f.slice(0, -5)});
  return {registren: ut};
}

/**
 * The stamp of what a register's rows for the pad are read from: the register, the motion schema, the clips' folder (a file
 * made, renamed or removed there changes it), every motion file the register names (whether a clip is made for today's
 * motion) and his notes (a judgment that changes moves the automatic default: without them the pad and the game kept the
 * old one until the server was restarted). The film register's reader takes a second or more over Viktor's 233 clips, mostly in the motion files; with the
 * stamp unchanged the pad's next question is answered from what was read.
 */
export async function stampel(rot: string, person: string, kamera: string): Promise<string> {
  const register = path.join(rot, BIBLIOTEK, person, `${kamera}.json`), text = await readFile(register, 'utf8').catch(() => '');
  const rorelser = [...new Set([...text.matchAll(/"rorelse":\s*"(lyft-[a-z0-9-]+)"/g)].map(m => m[1]))].sort();
  const filer = [register, path.join(rot, KATALOG), path.join(rot, ANTECKNINGAR), path.join(rot, KLIPP_ROOT, person, kamera), ...rorelser.map(r => path.join(rot, 'dockan/rorelser', `${r}.json`))];
  return (await Promise.all(filer.map(f => stat(f).then(s => `${s.mtimeMs}:${s.size}`, () => '-')))).join(' ');
}
const LASTA = new Map<string, {stampel: string; varde: Promise<Last | {varfor: string}>}>();
/** lasRaderna, read again only when its stamp has changed. */
async function lasRadernaNu(rot: string, person: string, kamera: string): Promise<Last | {varfor: string}> {
  const nyckel = `${rot}\n${person}\n${kamera}`, nu = await stampel(rot, person, kamera), har = LASTA.get(nyckel);
  if (har?.stampel === nu) return har.varde;
  const varde = lasRaderna(rot, person, kamera);
  LASTA.set(nyckel, {stampel: nu, varde});
  varde.catch(() => { if (LASTA.get(nyckel)?.varde === varde) LASTA.delete(nyckel); });
  return varde;
}

/** A person's clip rows from a camera for the pad, and the register's rows for the chooser; or why there are none, in words. */
async function lasRaderna(rot: string, person: string, kamera: string): Promise<Last | {varfor: string}> {
  const [{lasFilmregister}, {originaletsNamn}, {EFTERARBETEN, SKARNING}] = await Promise.all([import('../../lagret/filmregister.ts'), import('./film-routes.ts'), import('../../filmen/klipp.ts')]);
  const reg = await lasFilmregister(person, kamera, rot);
  const klipp = reg.rader.filter((r): r is KlippNu => r.slag === 'klipp'), originalen = reg.rader.filter((r): r is Original => r.slag === 'original');
  if (!klipp.length) return {varfor: reg.fel[0] ?? `Det finns inga klipp för ${person} från ${kamera}.`};
  let schema: {stadier?: {id?: unknown; namn?: unknown; hem?: unknown}[]; ankare?: {id?: unknown; namn?: unknown}[]} = {};
  try { schema = JSON.parse(await readFile(path.join(rot, KATALOG), 'utf8')); } catch { /* the pad lays out its anchors without names */ }
  const stadier = (Array.isArray(schema.stadier) ? schema.stadier : []).flatMap(s => text(s?.id) ? [{id: text(s.id)!, namn: text(s.namn) ?? text(s.id)!, hem: text(s.hem) ?? ''}] : []);
  const ankare = (Array.isArray(schema.ankare) ? schema.ankare : []).flatMap(a => text(a?.id) ? [{id: text(a.id)!, namn: text(a.namn) ?? text(a.id)!}] : []);
  const stadiumAv = (skrivs: string) => [...stadier].sort((a, b) => b.id.length - a.id.length).find(s => skrivs.startsWith(`${s.id} `))?.id ?? null;
  // The folder's files, where the folder really lies under filmen/klipp/ (no link out of it, as the server holds a file before it sends it).
  const bas = path.join(rot, KLIPP_ROOT), mapp = path.join(bas, person, kamera), adress = `/${KLIPP_ROOT}/${person}/${kamera}`;
  let filer: string[] = [];
  try { if (await realpath(mapp) === path.join(await realpath(bas), person, kamera)) filer = (await readdir(mapp, {withFileTypes: true})).filter(d => d.isFile() && KLIPP_NAMN.test(d.name)).map(d => d.name); } catch { /* no clips cut */ }
  const sha = new Map(originalen.map(o => [o.id, o.sha256])), ur = new Map(originalen.map(o => [o.id, originaletsNamn(o.id, originalen.map(x => x.id))]));
  const idag = {skarning: SKARNING, versioner: EFTERARBETEN};
  const rader: Klipprad[] = [], spel = new Map<KlippNu, Spelrad>();
  for (const k of klipp) {
    const skrivs = typeof k.skrivs === 'string' ? k.skrivs : '';
    const klass = text((k as {klass?: unknown}).klass), val = k.val === 'forval' || k.val === 'variant' || k.val === 'bort' ? k.val : null;
    const utskuren = await utskurenFil(mapp, adress, filer, k, sha.get(k.original) ?? null, idag);
    rader.push({id: k.id, namn: text((k as {namn?: unknown}).namn), skrivs, stadium: stadiumAv(skrivs), ankare: ankarenI(skrivs) ?? [], kalla: k.kalla ?? null, val, aktuell: k.aktuell === true, klass,
      rad: vadKlippetVisar({skrivs, fran: null, till: null}) ?? skrivs, ur: ur.get(k.original) ?? null,
      sekund: Array.isArray(k.rutor) && heltal(k.rutor[0]) && k.fps > 0 ? Math.round(k.rutor[0] / k.fps * 10) / 10 : null, bundenTill: k.bundenTill ?? null, utskuren});
    spel.set(k, {...k, utskuren: !!utskuren, utskurenNu: !!utskuren?.nu, src: utskuren?.src ?? null, antal: Array.isArray(k.rutor) && heltal(k.rutor[0]) && heltal(k.rutor[1]) ? k.rutor[1] - k.rutor[0] + 1 : null});
  }
  return {svar: {dealer: person, namn: dealerNamn(person, registered(rot)), kamera, stadier, ankare,
    klasser: [...new Set(rader.map(r => r.klass).filter((k): k is string => k !== null))], rader, fel: reg.fel.length},
    register: reg.rader.map(r => r.slag === 'klipp' ? spel.get(r) ?? r as Spelrad : r)};
}
/** GET /api/klipp/rader for a person and a camera, read under rot (lasRaderna). */
export async function klippraderna(rot: string, person: string, kamera: string): Promise<Klippraderna | {varfor: string}> {
  const l = await lasRadernaNu(rot, person, kamera);
  return 'varfor' in l ? l : l.svar;
}

/**
 * The path chooser (filmen/vagvaljare.ts valjVag) on a person's clips from a camera, read under rot: the path through ankare,
 * with the clips chosen at their index in it (valda) and one class (klass; undefined: all). The parts that play come as the
 * scene plays a sequence: the words of the heads-up line, and the frame each starts on, counted over the parts that have a
 * file (scenen/spellista.ts skarvar). krav: the game's rule for which clip may go which stretch (filmen/spelordnare.ts kravFor).
 */
export async function vagen(rot: string, person: string, kamera: string, ankare: readonly string[], valda: readonly {fran: number; id: string}[] = [], klass?: string | null,
  krav?: (klipp: KlippNu, fran: number, till: number) => boolean): Promise<Vagen | {varfor: string}> {
  const l = await lasRadernaNu(rot, person, kamera);
  if ('varfor' in l) return l;
  const v = valjVag<Spelrad>(ankare, l.register, {valda, ...(klass !== undefined ? {klass} : {}), ...(krav ? {krav} : {})});
  const spelas = v.delar.flatMap(d => d.klipp?.src ? [d.klipp] : []), start = skarvar(spelas.map(k => ({skrivs: k.skrivs, fran: null, till: null, rutor: k.antal})));
  const ider = (l: readonly {id: string}[]) => l.map(r => r.id);
  let spelad = 0;
  const delar = v.delar.map((d, i): Vagdel => {
    const k = d.klipp;
    return {fran: d.fran, till: d.till, id: k?.id ?? null, grund: d.grund, src: k?.src ?? null, skrivs: k?.skrivs ?? null, finns: !!k?.src, gammal: !!k && !k.aktuell,
      rad: k ? klippetsRad({skrivs: k.skrivs, fran: null, till: null}, i + 1, v.delar.length) : `Inget klipp från ${v.ankare[d.fran]} till ${v.ankare[d.till]}`,
      start: k?.src ? start[spelad++] : 0, ...(k && k.fps > 0 ? {fps: k.fps} : {})};
  });
  return {ankare: v.ankare, satt: v.satt, saknas: v.saknas, delar, skarvar: v.skarvar.map(s => ({vid: s.vid, forra: s.forra, nasta: s.nasta, ord: s.ord})),
    steg: v.steg.map(s => ({fran: s.fran, till: s.till, bitar: s.bitar.map(b => ({fran: b.fran, till: b.till, skrivs: b.skrivs,
      grupper: b.grupper.map(g => ({klass: g.klass, forval: g.forval?.id ?? null, forvalHans: g.forvalHans, varianter: ider(g.varianter), oklassade: ider(g.oklassade), bort: ider(g.bort)}))}))}))};
}

/** An anchor in a path (A1, A2.3, A2M, A3P4C1, A3DC2, A4P6), and a clip chosen at its index in it (2:runda16-1/008-bytet-p4-danilo). */
const ANKARE = /^A[0-9][0-9A-Z.]{0,7}$/, VALD = /^([0-9]{1,2}):([a-z0-9][a-z0-9.-]*(?:\/[a-z0-9][a-z0-9.-]*)?)$/;
/** The most anchors a path takes. */
export const MAX_ANKARE = 64;

/** GET /api/klipp, /api/klipp/rader and /api/klipp/vag, read from the folder the server stands in. */
export async function handleKlipp(req: IncomingMessage, res: ServerResponse, url = new URL('http://127.0.0.1/api/klipp')): Promise<void> {
  if (req.method !== 'GET') { res.writeHead(405, {Allow: 'GET'}).end(); return; }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const rot = process.cwd(), q = url.searchParams, svara = (status: number, body: unknown) => { res.writeHead(status).end(JSON.stringify(body)); };
  if (url.pathname === '/api/klipp') { svara(200, await dealrar(rot)); return; }
  if (url.pathname !== '/api/klipp/rader' && url.pathname !== '/api/klipp/vag') { svara(404, {error: 'Den vägen finns inte.'}); return; }
  if (url.pathname === '/api/klipp/rader' && !q.has('dealer')) { svara(200, await registren(rot)); return; }
  const dealer = q.get('dealer') ?? '', kamera = q.get('kamera') ?? '';
  if (!KLIPP_MAPP.test(dealer) || !KLIPP_MAPP.test(kamera)) { svara(400, {error: 'Dealer och kamera skrivs med små bokstäver, siffror och bindestreck.'}); return; }
  if (url.pathname === '/api/klipp/rader') { const r = await klippraderna(rot, dealer, kamera); svara('varfor' in r ? 404 : 200, 'varfor' in r ? {error: r.varfor} : r); return; }
  const ankare = (q.get('ankare') ?? '').split(',').filter(Boolean), valda = (q.get('klipp') ?? '').split(',').filter(Boolean).map(x => VALD.exec(x));
  if (ankare.length > MAX_ANKARE || !ankare.every(a => ANKARE.test(a))) { svara(400, {error: `Ankarena skrivs A1,A2.3,A2M,A3P4C1, högst ${MAX_ANKARE}.`}); return; }
  if (valda.some(v => !v)) { svara(400, {error: 'Ett valt klipp skrivs som sitt index i vägen och sitt id, 2:runda16-1/008-bytet-p4-danilo.'}); return; }
  const klass = q.has('klass') ? q.get('klass') || null : undefined;
  if (klass && klass.length > 120) { svara(400, {error: 'Klassen är för lång.'}); return; }
  const v = await vagen(rot, dealer, kamera, ankare, valda.map(m => ({fran: Number(m![1]), id: m![2]})), klass);
  svara('varfor' in v ? 404 : 200, 'varfor' in v ? {error: v.varfor} : v);
}
