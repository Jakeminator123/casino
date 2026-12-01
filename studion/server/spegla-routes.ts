// Spegla (studions sida /studio/spegla/, studion/sidor/components/spegla/): Youtubefilmen som allt är mätt ur och vår vy av samma
// giv, i samma bild och i samma takt. Vägarna i studion/server/server.ts, bara på den här datorns server:
//   GET /api/spegla              vad som går att spegla: filmens bordsbild (rutan i live-bj/data/kalla.json), och för
//                                varje lyft giv grunddockan har (standarden/standard.ts dockor; kort 1 och väntorna, en variant per
//                                källa) dockans rutor med filmens sekund för varje ruta och vår vy: dockans inspelning
//                                genom livebordets kamera och filmer av en person i ett prov; en giv vars inspelning
//                                görs just nu säger det (filmas), och en vars inspelning föll eller inte passar säger
//                                varför (fel), också när den inte har något annat att visa; filmFel: varför filmen
//                                finns men inte går att visa (bordsbilden i kalla.json går inte att läsa)
//   GET /api/spegla/film         Youtubefilmen själv (../live-bj/video/kalla.mp4), med byte-intervall så att sidan kan hoppa
//                                i tiden; den strömmas där den ligger och kopieras aldrig
//   GET /api/spegla/klipp/<namn> en inspelning ur ../dockan/inspelningar/
//
// Sambandet mellan dockans ruta och filmens tid står i datan, inte här: dockans ruta k är lyftets ruta made.liftFrom + k,
// efter lyftets sista ruta dess sista (dockan/verktyg/lyft-till-docka.ts, made.liftFrames); en giv i två delar (made.delar:
// skon till bytet ur en giv, bytet till platsen ur en annan) säger för varje ruta i varje del vilken ruta i delens lyft den
// är gjord av (lyftetsRutor), också en del som är riktad om (riktadOm): där rutan i lyftet den är riktad ur, med bråk där
// tiden är sträckt. Lyftets ruta i har filmens sekund frames[i].t (live-bj/verktyg/lyft.py). Vår
// vy finns för en giv när dess inspelning är nyare än lyftet och har lika många rutor som rörelsen; en persons film när ett
// prov har dockfilmen av personens docka i samma giv (original/dockfilm-lyft-<docka>-<giv>…mp4, eller i en omgång under
// original/), personens docka (grunddockan skalad efter personen) har samma giv ur samma lyft från samma ruta, och filmen
// har vår bilds storlek och rörelsens längd (i sin egen bildtakt: en film ur Kling 4 går i 24 bilder/s).
//
// Filmen och vägarna finns bara här, och studions sida får filmens adress ur svaret, inte ur koden. Provet:
// studion/tester/spegla-routes.test.ts. Lagrar ingenting och skriver ingenting.
import {execFile} from 'node:child_process';
import {readdir, readFile, realpath, stat} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {LIVE, LIVE_CAMERA} from '../../standarden/table-live.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {dockNamn} from '../sidor/lib/schemat.ts';
import {mediaKind} from './adresser.ts';
import {spegelnsFilmstam, type Filmning, type Lage} from './spegla-filma.ts';
import {BREDVID, rorelsensMarke} from '../../dockan/editor/tagning.ts';
import {somKamera} from '../../standarden/kameror.ts';
import {answerFile} from './studio-files.ts';

const CASINO = path.resolve(import.meta.dirname, '../..');
/** Den enda server vägarna svarar på: studions på den här datorn. */
export const LOCAL_HOST = '127.0.0.1:4319';
export const KALLOR = {
  film: 'live-bj/video/kalla.mp4',
  ruta: 'live-bj/data/kalla.json',
  lyften: 'live-bj/data/lyft',
  dockorna: 'dockan/rorelser',
  klipp: 'dockan/inspelningar',
  prov: 'domen/prov',
} as const;
/** Bildens storlek genom livebordets kamera (standarden/table-live.ts LIVE_CAMERA): inspelningarna och personernas filmer. */
export const VAR_STORLEK = {bredd: LIVE_CAMERA.film.width, hojd: LIVE_CAMERA.film.height} as const;

export type Probe = {width: number; height: number; fps: number; frames: number};
export type VarVy = {id: string; namn: string; url: string};
export type Giv = {
  id: string; docka: string; namn: string; fps: number; rutor: number;
  /** Filmens sekund för dockans ruta k. */
  tider: number[];
  /** Den sista ruta som har en egen ruta i lyftet; därefter står filmen stilla på lyftets sista. */
  lyftetTill: number;
  /** Rutorna att hoppa till: vänsterhanden vid skon, handbytet och kortet som ligger (made.times). */
  marken: {skon?: number; bytet?: number; ligger?: number};
  /** Givet är dockans samlings förval för sin plats (dockan/rorelser/samling-<docka>.json forval), det Dockan visar för platsen. */
  forval: boolean;
  /** Dockans inspelning av given görs just nu (spegla-filma.ts): sidan säger att den är på väg och frågar igen tills den finns. */
  filmas: boolean;
  /** Varför dockans inspelning av given inte finns: körningen föll, eller inspelningen passar inte (sidan säger det). */
  fel: string | null;
  var: VarVy[];
};
/**
 * filmas: så många av dockans inspelningar som görs om just nu (saknades, var äldre än rörelsen eller passade inte;
 * spegla-filma.ts). filmFel: varför filmen finns men inte går att visa; null när den visas, eller inte finns på datorn.
 */
export type Spegling = {film: {url: string; bredd: number; hojd: number; fps: number; ruta: {x: number; y: number; bredd: number; hojd: number}} | null; filmFel: string | null; givar: Giv[]; filmas: number};

type Json = Record<string, any>;
/** host: the studio server's own address when it stands on another port than 4319 (a trial server in a worktree). */
/** filma: köar en ny inspelning av dockans rörelse och säger hur det står till med den (studions server ger spegla-filma.ts koa; utan den görs inget om). */
export type Options = {casino?: string; probe?: (file: string) => Promise<Probe | null>; host?: string; filma?: (f: Filmning) => Lage | null};

// ---- läsa, med en cache per fil och ändringstid ------------------------------------------------------------------
const cache = new Map<string, {key: string; value: unknown}>();
async function minns<T>(file: string, read: () => Promise<T>): Promise<T | null> {
  const s = await stat(file).catch(() => null);
  if (!s?.isFile()) return null;
  const key = `${s.size}|${s.mtimeMs}`, hit = cache.get(file);
  if (hit?.key === key) return hit.value as T;
  const value = await read();
  if (cache.size > 400) cache.clear();
  cache.set(file, {key, value});
  return value;
}
const json = (file: string) => minns<Json | null>(file, async () => { try { return JSON.parse(await readFile(file, 'utf8')); } catch { return null; } });

/** Filmens storlek, takt och antal rutor (ffprobe räknar paketen, utan att avkoda). */
export function ffprobe(file: string): Promise<Probe | null> {
  return minns(file, () => new Promise<Probe | null>(done => {
    execFile(process.env.FFPROBE ?? 'ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets', '-of', 'json', file], {windowsHide: true, timeout: 20000}, (error, out) => {
      if (error) { done(null); return; }
      try {
        const s = JSON.parse(out).streams?.[0], [a, b] = String(s?.r_frame_rate ?? '0/1').split('/').map(Number);
        done({width: Number(s.width), height: Number(s.height), fps: b ? a / b : 0, frames: Number(s.nb_read_packets)});
      } catch { done(null); }
    });
  })).then(p => p ?? null);
}

const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** De riktiga dealrarna (LIVE.dealer.styles), källorna: en variant i en samling bär sin källa i namnet (p4-danilo, vantan-frasse-1). */
const KALLA = Object.keys(LIVE.dealer.styles).join('|');
/** Rörelsen i ett filnamn: kort 1 till en plats eller en väntan, med eller utan källan (p4, p4-danilo, vantan-1, vantan-frasse-1). */
const RORELSE = `p[1-7](?:-(?:${KALLA}))?|vantan-(?:(?:${KALLA})-)?\\d`;
/** Rörelsens namn i studion, med platsen som Schemat skriver den (plats 1 närmast skon), och källan efter: "plats 4 (Danilo)". */
const rorelseOrd = (r: string) => {
  const m = new RegExp(`^(?:p(\\d)(?:-(${KALLA}))?|vantan-(?:(${KALLA})-)?(\\d))$`).exec(r); if (!m) return r;
  const kalla = m[2] ?? m[3];
  return `${m[1] ? `plats ${m[1]}` : `väntan ${m[4]}`}${kalla ? ` (${stor(kalla)})` : ''}`;
};
const GIV = new RegExp(`^lyft-([a-z0-9]+)-(${RORELSE})\\.json$`);

/**
 * En del av en rörelse (made.delar): rörelsens rutor `rutor` och lyftfilens ruta för var och en (`lyftetsRutor`, med bråk där
 * en riktad del sträcker tiden). En del skriven utan lyftetsRutor är lyftets från liftFrom, ruta för ruta; en riktad del utan
 * dem (en äldre fil) säger inte vilken ruta i filmen den är: null.
 */
export type Del = {lift: string; rutor: [number, number]; lyftetsRutor: number[] | null};
type Lyft = {docka: string; rorelse: string; file: string; mtimeMs: number; marke: string; fps: number; rutor: number; delar: Del[]; times: Json | null};
const lyftmarken = new WeakMap<Json, string>();
async function lyften(casino: string): Promise<Lyft[]> {
  const dir = path.join(casino, KALLOR.dockorna), out: Lyft[] = [];
  const iLyften = (x: unknown): x is string => typeof x === 'string' && x.startsWith(`${KALLOR.lyften}/`);
  const delAv = (d: Json, a: number, b: number): Del => {
    const n = b - a + 1, egna = Array.isArray(d.lyftetsRutor) && d.lyftetsRutor.length === n && d.lyftetsRutor.every(Number.isFinite) ? d.lyftetsRutor as number[] : null;
    return {lift: d.lift, rutor: [a, b], lyftetsRutor: egna ?? (d.riktadOm ? null : Array.from({length: n}, (_, i) => d.liftFrom + i))};
  };
  for (const name of (await readdir(dir).catch(() => [] as string[])).sort()) {
    const m = GIV.exec(name); if (!m) continue;
    const file = path.join(dir, name), j = await json(file), s = await stat(file).catch(() => null);
    const lift = j?.made?.lift, fran = j?.made?.liftFrom;
    if (!s || !j || !iLyften(lift) || !Number.isInteger(fran) || !Number.isInteger(j.frameCount)) continue;
    // (en giv i två delar: varje del ur sitt lyft; utan delar är hela rörelsen lyftets från liftFrom)
    const delar: Del[] = Array.isArray(j.made.delar) && j.made.delar.every((d: Json) => iLyften(d?.lift) && Number.isInteger(d?.liftFrom) && Array.isArray(d?.rutor))
      ? j.made.delar.map((d: Json) => delAv(d, d.rutor[0], d.rutor[1])) : [delAv({lift, liftFrom: fran}, 0, j.frameCount - 1)];
    let marke = lyftmarken.get(j);
    if (!marke) { marke = rorelsensMarke(j); lyftmarken.set(j, marke); }
    out.push({docka: m[1], rorelse: m[2], file, mtimeMs: s.mtimeMs, marke, fps: Number(j.fps) || 30, rutor: j.frameCount, delar, times: j.made.times ?? null});
  }
  return out;
}

/**
 * Filmens sekund för varje ruta i rörelsen, och den sista ruta som har en egen ruta i lyftet. Rörelsen är i delar
 * (made.delar; en väntan eller en giv ur ett enda lyft är en del), med varje dels lyfts tider (`tiderAv`): varje ruta ur sin dels lyft, vid den ruta
 * lyftetsRutor säger (mellan två rutor i lyftet: mellan deras sekunder), så långt lyftet har rutor; därefter, eller i en del
 * som inte säger sina rutor, står filmen stilla på den sista sekunden som har en ruta.
 */
export function tiderForDelar(delar: readonly Del[], rutor: number, tiderAv: (lift: string) => number[] | null): {tider: number[]; lyftetTill: number} | null {
  const tider: number[] = []; let lyftetTill = -1, stilla = false;
  const vid = (t: number[], x: number): number | null => { if (!(x >= 0) || x > t.length - 1) return null; const i = Math.floor(x), f = x - i; return f ? t[i] + (t[i + 1] - t[i]) * f : t[i]; };
  for (const [i, d] of delar.entries()) {
    const t = !d.lyftetsRutor || stilla ? null : tiderAv(d.lift), a = i ? d.rutor[0] + 1 : d.rutor[0];
    if (i === 0 && (!t || vid(t, d.lyftetsRutor![0]) === null)) return null;
    for (let k = a; k <= d.rutor[1] && k < rutor; k++) {
      const x = t ? vid(t, d.lyftetsRutor![k - d.rutor[0]]) : null;
      if (x === null || stilla) { stilla = true; tider.push(tider.at(-1)!); continue; }
      tider.push(Math.round(x * 1000) / 1000); lyftetTill = k;
    }
  }
  while (tider.length < rutor) tider.push(tider.at(-1)!);
  return {tider, lyftetTill};
}

/** En film är rörelsens när den har vår bild och är lika lång som rörelsen, inom två av dockans rutor. Bildtakten får vara
 * filmens egen: sidan ställer vår film efter tiden, så en film i 24 bilder/s visar rätt ruta för dockans ruta k. */
const passar = (p: Probe | null, rutor: number) => !!p && p.width === VAR_STORLEK.bredd && p.height === VAR_STORLEK.hojd && p.fps > 0 && Math.abs(p.frames / p.fps - rutor / 30) <= 2 / 30;

/**
 * Youtubefilmen att visa, med bordsbildens ruta ur kalla.json; eller varför filmen finns men inte går att visa (förr sa
 * sidan då att filmen inte fanns på datorn). Felet nämner ingen sökväg.
 */
async function bordsbild(casino: string): Promise<Pick<Spegling, 'film' | 'filmFel'>> {
  if (!(await stat(path.join(casino, KALLOR.film)).catch(() => null))?.isFile()) return {film: null, filmFel: null};
  const om = 'Youtubefilmens bordsbild (kalla.json)';
  let kalla: Json;
  try { kalla = JSON.parse(await readFile(path.join(casino, KALLOR.ruta), 'utf8')); }
  catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return {film: null, filmFel: code === 'ENOENT' ? `${om} finns inte på den här datorn.` : `${om} går inte att läsa (${error instanceof SyntaxError ? 'inte giltig JSON' : code ?? 'okänt fel'}).`};
  }
  const c = kalla?.crop;
  if (!c || ![c.x, c.y, c.width, c.height, kalla.width, kalla.height, kalla.fps].every(Number.isFinite)) return {film: null, filmFel: `${om} saknar bordsbildens ruta (crop), filmens storlek eller dess takt.`};
  return {film: {url: '/api/spegla/film', bredd: kalla.width, hojd: kalla.height, fps: kalla.fps, ruta: {x: c.x, y: c.y, bredd: c.width, hojd: c.height}}, filmFel: null};
}

/** Varför en inspelning som just gjordes ändå inte visas (körningen gick igenom; spegla-filma.ts vilar rörelsen). */
function passarInte(ks: {isFile(): boolean; mtimeMs: number} | null, l: Lyft, p: Probe | null): string {
  const s = (x: number) => x.toFixed(2).replace('.', ',');
  if (!ks?.isFile()) return 'Dockans inspelning gjordes, men ingen fil kom till dockan/inspelningar/.';
  if (ks.mtimeMs < l.mtimeMs) return 'Dockans inspelning är äldre än rörelsen, också efter en ny körning.';
  if (!p) return 'Dockans inspelning går inte att läsa (ffprobe).';
  return `Dockans inspelning passar inte: ${p.width}×${p.height}, ${p.fps > 0 ? s(p.frames / p.fps) : '?'} s; rörelsen är ${VAR_STORLEK.bredd}×${VAR_STORLEK.hojd}, ${s(l.rutor / 30)} s.`;
}

/** Allt sidan behöver, läst ur filerna varje gång. */
export async function spegling(options: Options = {}): Promise<Spegling> {
  const casino = options.casino ?? CASINO, probe = options.probe ?? ffprobe;
  const {film, filmFel} = await bordsbild(casino);

  const alla = await lyften(casino), givar: Giv[] = [];
  let filmas = 0;
  // (varje docka med en samling: rörelserna som är förvalda för en plats eller en väntan)
  const forvalda = new Set<string>();
  for (const d of new Set(alla.map(l => l.docka))) for (const r of Object.values((await json(path.join(casino, KALLOR.dockorna, `samling-${d}.json`)))?.forval ?? {})) if (typeof r === 'string') forvalda.add(r);
  const somLyftet = (a: Lyft, b: Lyft) => a.rutor === b.rutor && a.rorelse === b.rorelse && JSON.stringify(a.delar) === JSON.stringify(b.delar);
  // Personernas filmer: prov med dockfilmen av en persons docka i en giv.
  const personer: {docka: string; rorelse: string; prov: string; filer: string[]; skapad: number}[] = [];
  const provRot = path.join(casino, KALLOR.prov);
  for (const prov of (await readdir(provRot, {withFileTypes: true}).catch(() => [])).filter(d => d.isDirectory() && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.name))) {
    // (dockfilmen ligger i original/, eller i en omgång under den: original/v4/, där ny_dealer.py --omgang lägger den)
    const rot = path.join(provRot, prov.name, 'original'), overst = await readdir(rot, {withFileTypes: true}).catch(() => []);
    const original = [...overst.filter(d => d.isFile()).map(d => d.name),
      ...(await Promise.all(overst.filter(d => d.isDirectory()).map(d => readdir(path.join(rot, d.name)).catch(() => [] as string[])))).flat()];
    const docka = original.map(n => new RegExp(`^dockfilm-lyft-([a-z0-9]+)-(${RORELSE})(?:-[a-z0-9-]+)?\\.mp4$`).exec(n)).find(Boolean);
    if (!docka) continue;
    // (en film med sin ändelse i vilken form som helst, som Granska listar den: adresser.ts mediaKind)
    const filer = (await readdir(path.join(provRot, prov.name)).catch(() => [] as string[])).filter(n => /^[a-z0-9][a-z0-9._-]*\.[A-Za-z0-9]+$/.test(n) && mediaKind(n) === 'video' && !n.includes('dockfilm')).sort();
    const skapad = Date.parse((await json(path.join(provRot, prov.name, 'proof.json')))?.createdAt ?? '');
    personer.push({docka: docka[1], rorelse: docka[2], prov: prov.name, filer, skapad: Number.isFinite(skapad) ? skapad : 0});
  }
  // (proven i den ordning de gjordes, det äldsta först: en persons filmer numreras efter den)
  personer.sort((a, b) => a.skapad - b.skapad || a.prov.localeCompare(b.prov));

  // (varje lyfts tider: filmens sekund för lyftets ruta i)
  const lyftetsTider = new Map<string, number[] | null>();
  for (const l of alla) for (const d of l.delar) if (!lyftetsTider.has(d.lift)) { const raw = await json(path.join(casino, d.lift)); lyftetsTider.set(d.lift, Array.isArray(raw?.frames) ? raw.frames.map((f: Json) => Number(f.t)) : null); }
  for (const l of alla) {
    // Bara standardens docka (grunddockan) har egna givar; en persons docka, som ärver hennes rörelser, är en av deras vyer.
    if (!STANDARD.dockor.includes(l.docka)) continue;
    const t = tiderForDelar(l.delar, l.rutor, lift => lyftetsTider.get(lift) ?? null);
    if (!t || t.tider.some(x => !Number.isFinite(x))) continue;
    const var_: VarVy[] = [];
    const filmning = {docka: l.docka, rorelse: l.rorelse, andrad: l.mtimeMs, marke: l.marke};
    const id = 'lyft-' + l.docka + '-' + l.rorelse;
    let inspelningsfel = passarInte(null, l, null);
    const tidigareNamn = spegelnsFilmstam({docka: l.docka, rorelse: l.rorelse});
    for (const stam of [spegelnsFilmstam(filmning), tidigareNamn]) {
      const namn = stam + '-kameran-' + l.docka;
      const fil = path.join(casino, KALLOR.klipp, namn);
      const ks = await stat(fil + '.mp4').catch(() => null);
      if (!ks?.isFile()) continue;
      const tagning = await json(fil + BREDVID);
      if (tagning?.marken?.[id] !== l.marke || somKamera(tagning?.kamera?.namn) !== 'spel'
        || tagning?.spelas?.rorelser?.length !== 1 || tagning.spelas.rorelser[0] !== id) {
        inspelningsfel = 'Inspelningen saknar en matchande tagning från kamera 4.';
        continue;
      }
      const p = ks.mtimeMs >= l.mtimeMs ? await probe(fil + '.mp4') : null;
      if (!p || !passar(p, l.rutor)) { inspelningsfel = passarInte(ks, l, p); continue; }
      var_.push({id: 'dockan', namn: 'Dockan', url: `/api/spegla/klipp/${namn}.mp4?v=${Math.round(ks.mtimeMs)}`});
      break;
    }
    let paVag = false, fel: string | null = null;
    // (inspelningen saknas, är äldre än rörelsen eller passar inte: den görs om av sig själv, en gång per version av
    // rörelsen, och visas när den är klar; föll körningen, eller passar den nya inte heller, säger given varför. Utan
    // Youtubefilmen på datorn finns inget att spegla den mot, och ingen görs: den skulle hålla headless Chrome i onödan.)
    if (!var_.length && film && options.filma) {
      const lage = options.filma(filmning);
      if (lage?.filmas) { filmas++; paVag = true; }
      else if (lage) fel = lage.fel ? `Dockans inspelning föll: ${lage.fel}` : inspelningsfel;
    }
    // En persons filmer heter efter personen och ett löpande nummer över alla prov, i den ordning proven gjordes (Anna 1 är
    // den äldsta), och den senaste står först, så att inga två filmer har samma namn.
    const filmer: VarVy[] = [], antal = new Map<string, number>();
    for (const p of personer.filter(p => p.rorelse === l.rorelse)) {
      const hans = alla.find(x => x.docka === p.docka && x.rorelse === p.rorelse);
      if (!hans || !somLyftet(hans, l)) continue;
      for (const fil of p.filer) {
        const abs = path.join(provRot, p.prov, fil);
        if (!passar(await probe(abs), l.rutor)) continue;
        const nr = (antal.get(p.docka) ?? 0) + 1; antal.set(p.docka, nr);
        filmer.push({id: `${p.prov}/${fil}`, namn: `${stor(p.docka)} ${nr}`, url: `/${KALLOR.prov}/${p.prov}/${fil}`});
      }
    }
    var_.push(...filmer.reverse());
    // En giv som inte har något att visa listas medan dockans film av den görs, eller när den föll, så att sidan kan säga
    // det (förr fattades den då, och sidan visade en annan giv eller ingen, utan ett ord).
    if (!var_.length && !paVag && !fel) continue;
    const tm = l.times ?? {}, ruta = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < l.rutor ? v as number : undefined);
    const marken = Object.fromEntries(Object.entries({skon: ruta(tm.arrive), bytet: ruta(tm.meet ?? tm.narmast), ligger: ruta(tm.ligger)}).filter(([, v]) => v !== undefined));
    givar.push({id: `${l.docka}-${l.rorelse}`, docka: l.docka, namn: `${dockNamn(l.docka)}, ${rorelseOrd(l.rorelse)}`, fps: l.fps, rutor: l.rutor, tider: t.tider, lyftetTill: t.lyftetTill, marken, forval: forvalda.has(path.basename(l.file, '.json')), filmas: paVag, fel, var: var_});
  }
  givar.sort((a, b) => a.docka.localeCompare(b.docka) || a.id.localeCompare(b.id, 'sv', {numeric: true}));
  return {film, filmFel, givar, filmas};
}

// ---- svaren --------------------------------------------------------------------------------------------------------
const svara = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(JSON.stringify(body)); };

/** Varför en fråga inte besvaras här: en annan server än studions på datorn, eller en sida från en annan webbplats. */
export function inteHar(req: IncomingMessage, host: string = LOCAL_HOST): string | null {
  if (req.headers.host !== host) return 'Bara på studions server på den här datorn.';
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined && site !== 'same-origin' && site !== 'none') return 'Bara från studion på den här datorn.';
  return null;
}

/** En film ur sin mapp, hel eller i det byte-intervall spelaren ber om (studio-files.ts answerFile); bara där filen verkligen ligger i mappen (ingen länk ut). */
async function skicka(req: IncomingMessage, res: ServerResponse, mapp: string, fil: string) {
  let abs: string;
  try { abs = await realpath(path.join(mapp, fil)); const r = path.relative(await realpath(mapp), abs); if (!r || r.startsWith('..') || path.isAbsolute(r)) throw Error(); }
  catch { svara(res, 404, {error: 'Finns inte på den här datorn.'}); return; }
  const s = await stat(abs).catch(() => null);
  if (!s?.isFile()) { svara(res, 404, {error: 'Finns inte på den här datorn.'}); return; }
  answerFile(req, res, abs, s.size, {'Content-Type': 'video/mp4', 'Cache-Control': 'private, max-age=3600', 'Last-Modified': s.mtime.toUTCString()});
}

const KLIPP = /^live-lyft-[a-z0-9]+(?:-[a-z0-9]+)*-hela-kameran-[a-z0-9]+\.mp4$/;

/** Speglingens vägar; true när adressen var en av dem. */
export async function handleSpegla(req: IncomingMessage, res: ServerResponse, url: URL, options: Options = {}): Promise<boolean> {
  if (url.pathname !== '/api/spegla' && !url.pathname.startsWith('/api/spegla/')) return false;
  const casino = options.casino ?? CASINO;
  const nej = inteHar(req, options.host);
  if (nej) { svara(res, 403, {error: nej}); return true; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, {Allow: 'GET, HEAD'}).end(); return true; }
  try {
    if (url.pathname === '/api/spegla') { svara(res, 200, await spegling(options)); return true; }
    if (url.pathname === '/api/spegla/film') { await skicka(req, res, path.join(casino, path.dirname(KALLOR.film)), path.basename(KALLOR.film)); return true; }
    const namn = url.pathname.slice('/api/spegla/klipp/'.length);
    if (url.pathname.startsWith('/api/spegla/klipp/') && KLIPP.test(namn)) { await skicka(req, res, path.join(casino, KALLOR.klipp), namn); return true; }
    svara(res, 404, {error: 'Ingen sådan väg.'});
  } catch (error) { if (!res.headersSent) svara(res, 500, {error: (error as Error).message}); else res.end(); }
  return true;
}
