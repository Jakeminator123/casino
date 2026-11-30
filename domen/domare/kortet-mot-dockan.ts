// Warns where the card in a delivered film differs from the doll's card in the same moment: skin showing through the
// card (fingers through it), another colour inside the card's field, the card gone, a second card, the card in the
// wrong size or shape (Jakob 2026-11-30: "om kortet är igenom handen eller liknande så liksom varnas det"). A warning
// says where to look; the reviewer looks at the frame and judges (the skill granska-film). Spends nothing, changes
// nothing it reads.
//
//   node domen/domare/kortet-mot-dockan.ts <film.mp4> --docka <dockfilm.mp4> --rorelse <rorelse.json>
//        [--ut <mapp>]     where kortet.json and the sheets go (default slask/domen/domare/<the proof>/kortet/, or the
//                          film's own folder's name where it lies in no proof)
//        [--rygg rod|gul]  the card's back in the key look: the red one or the tracer card's yellow (default rod)
//        [--tid 0.07]      the film is compared with the doll's frames this many seconds before and after its own moment,
//                          and the most alike counts (a film runs a few hundredths of a second behind its doll)
//        [--efter 0]       seconds the film runs behind the doll. Give it where it is measured (ny_dealer.py --steg 7):
//                          a film a frame late in the turn is else warned for the card it has not yet turned
//        [--alla]          every measured frame on the sheets, not only the warned ones and their neighbours
//
// How: the motion gives the card's place in space in each of the doll's frames (frames[i].card), and the live table's
// camera (standarden/table-live.ts liveSee; the doll's film must be filmed through it) gives its outline in the picture.
// Inside that outline the doll's film shows how much of the card is seen and how much the doll's hand hides. In the
// film the card is looked for by its key colours in a window around the same place, apart from what is card-coloured
// in the first frame and from the shoe (standarden's). The two are measured alike (kortmatt.ts): the length and width of the coloured field
// and the share of its outline that has the card's colour; in the film also how much of the red back is mixed with
// skin. The film's frame j is the doll's frame j x the doll's rate / the film's rate. Not measured: the card in the
// shoe and beside it, the card edge-on to the camera, the card where the doll's hand hides nearly all of it, and the
// frames within a tenth of a second of those (the film may be a frame early or late there).
// Writes kortet.json (every frame: what was measured, what differs and by how much) and blad-NN.png (for each warned
// frame and its neighbours: the doll's crop, the film's crop, and the film's crop with what the tool took for the card
// painted yellow and the red mixed with skin light blue). Needs FFmpeg.
import {spawn, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {mayLeave} from '../../lagret/may-leave.ts';
import {LIVE, LIVE_CAMERA, liveFrame, liveSee, liveShoeCard} from '../../standarden/table-live.ts';
import {CARD, add, cross, dot, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {BLAND, FALT, GRANSER, RAM, RYGG, delar, inuti, jamfor, klass, kortetIFonstret, kortfarg, matt, minstaRektangel, skal, vidga, yta, type Avvikelse, type Dockkort, type Filmkort, type Kortmatt, type Punkt, type Rygg, type Sida} from './kortmatt.ts';

const CASINO = path.resolve(import.meta.dirname, '../..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg', FFPROBE = process.env.FFPROBE || 'ffprobe';
const MINST_SYNLIGT = 0.2;   // the doll must show this share of the card's field for the frame to be measured
const VAKT = 0.1;             // seconds: a frame this near one of the doll's frames that cannot be measured is not measured either
const VID_STILLA = 'kortet är vid skon (eller vid ett kort som låg där från början)';
const PA_KANT = 0.12;        // the card is edge-on when its face turns less than this (the cosine) toward or from the camera
const RUTA = 300;            // a crop's side on the sheets, in pixels
const PER_BLAD = 12;         // frames on one sheet

const argv = process.argv.slice(2), val = (namn: string) => { const i = argv.indexOf(namn); return i >= 0 ? argv[i + 1] : undefined; };
const film = argv[0] && !argv[0].startsWith('--') ? argv[0] : undefined, dockfilm = val('--docka'), rorelseFil = val('--rorelse');
const rygg = (val('--rygg') ?? 'rod') as Rygg, tid = Number(val('--tid') ?? '0.07'), efter = Number(val('--efter') ?? '0'), alla = argv.includes('--alla');
if (!film || !dockfilm || !rorelseFil || ![film, dockfilm, rorelseFil].every(f => existsSync(f)) || !(rygg in FALT) || !(tid >= 0) || !Number.isFinite(efter)) {
  console.error('node domen/domare/kortet-mot-dockan.ts <film.mp4> --docka <dockfilm.mp4> --rorelse <rorelse.json> [--ut <mapp>] [--rygg rod|gul] [--tid 0.07] [--efter 0] [--alla]');
  process.exit(2);
}
// The film of real dealers is never measured here, and its frames never land on the sheets in the slask. Where a film
// lies is decided by its real path (lagret/may-leave.ts: a link, a junction or a hard link to it counts as it, and so
// does a film outside the repo, which cannot show where it is from); each film is then read at that real path.
const verklig = (f: string): string => {
  const ok = mayLeave(f, CASINO, ['']);
  if (ok.real) return ok.real;
  console.error(`${path.basename(f)} ${ok.why}: verktyget jämför bara en levererad film med dockans film, båda verkligen i repot; filmen av riktiga dealrar (live-bj/) mäts inte här.`);
  process.exit(2);
};
const filmen = verklig(film), dockfilmen = verklig(dockfilm);
// (the proof's name where the film lies in a proof, .../prov/<namn>/..., else the film's own folder)
const led = path.resolve(film).split(path.sep), iProv = led.lastIndexOf('prov');
const ut = path.resolve(val('--ut') ?? path.join(CASINO, 'slask', 'domen', 'domare', iProv >= 0 && iProv < led.length - 2 ? led[iProv + 1] : led[led.length - 2], 'kortet'));

type Film = {w: number; h: number; fps: number};
function las(fil: string): Film {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0', fil], {encoding: 'utf8', windowsHide: true});
  if (r.error) throw Error(`FFprobe går inte att starta (${(r.error as NodeJS.ErrnoException).code ?? r.error.message}): finns FFmpeg på datorn?`);
  const [w, h, takt] = (r.stdout ?? '').trim().split(',');
  const [a, b] = (takt ?? '').split('/').map(Number);
  if (!(Number(w) > 0 && Number(h) > 0 && a > 0)) throw Error(`${fil} gick inte att läsa (finns FFmpeg på datorn?).`);
  return {w: Number(w), h: Number(h), fps: a / (b || 1)};
}
/** The film's frames as raw RGB, one at a time. */
async function* rutor(fil: string, f: Film): AsyncGenerator<Buffer> {
  const n = f.w * f.h * 3, p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', fil, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true});
  let ruta = Buffer.allocUnsafe(n), fyllt = 0;
  for await (const bit of p.stdout as AsyncIterable<Buffer>) for (let o = 0; o < bit.length;) {
    const k = Math.min(bit.length - o, n - fyllt); bit.copy(ruta, fyllt, o, o + k); fyllt += k; o += k;
    if (fyllt === n) { yield ruta; ruta = Buffer.allocUnsafe(n); fyllt = 0; }
  }
}
/** The colour in the middle of a mask's pixels: the median of red, of green and of blue (the mask mw wide, its corner at x0, y0 of the frame). The median, so that the soft pixels along an edge do not colour a card that is mostly hidden. */
function mittfarg(px: Buffer, w: number, mask: Uint8Array, mw: number, x0: number, y0: number): number[] {
  const antal = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; let n = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q]) { const p = ((y0 + ((q / mw) | 0)) * w + x0 + q % mw) * 3; antal[0][px[p]]++; antal[1][px[p + 1]]++; antal[2][px[p + 2]]++; n++; }
  return antal.map(a => { let s = 0, v = 0; while (v < 255 && (s += a[v]) * 2 < n) v++; return v; });
}
/** A square crop (side 2 x half, centre cx, cy) of a raw frame; outside the picture it is black. */
function utsnitt(px: Buffer, w: number, h: number, cx: number, cy: number, halv: number): Buffer {
  const s = 2 * halv, x0 = Math.round(cx) - halv, y0 = Math.round(cy) - halv, o = Buffer.alloc(s * s * 3);
  for (let y = Math.max(0, y0); y < Math.min(h, y0 + s); y++) { const a = Math.max(0, x0), b = Math.min(w, x0 + s); if (b > a) px.copy(o, ((y - y0) * s + a - x0) * 3, (y * w + a) * 3, (y * w + b) * 3); }
  return o;
}

// ---- the doll: the card's outline from the motion, and what the doll's film shows inside it ------------------------
type Rorelse = {fps: number; frameCount: number; frames: {card?: {c: Vec3; l: Vec3; n: Vec3}}[]};
const rorelse = JSON.parse(readFileSync(rorelseFil, 'utf8')) as Rorelse;
const D = las(dockfilmen), F = las(filmen);
if (Math.abs(D.w / D.h - LIVE_CAMERA.film.width / LIVE_CAMERA.film.height) > 0.01 || Math.abs(F.w / F.h - D.w / D.h) > 0.01) throw Error(`Dockans film (${D.w} × ${D.h}) och filmen (${F.w} × ${F.h}) ska ha livebordets bildformat (${LIVE_CAMERA.film.width} × ${LIVE_CAMERA.film.height}).`);
if (Math.abs(D.fps - rorelse.fps) > 0.01) throw Error(`Dockans film går i ${D.fps} rutor/s och rörelsen i ${rorelse.fps}: de hör inte ihop.`);
const TILL_DOCKFILM = D.w / LIVE_CAMERA.film.width, K = F.w / D.w;   // the camera's pixels to the doll film's, the doll film's to the film's
const kamera = liveFrame().position, skonsKort = liveShoeCard().centre;

/** The outline of the card (or of a part `andel` of its width and length) in the doll film's pixels (a pixel covers x to x + 1). */
function kontur(k: {c: Vec3; l: Vec3; n: Vec3}, andel = {bredd: 1, langd: 1}): Punkt[] | null {
  const l = unit(k.l), a = unit(cross(k.n, k.l)), hh = CARD.height / 2 * andel.langd, hw = CARD.width / 2 * andel.bredd;
  const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => liveSee(add(k.c, add(mul(a, s * hw), mul(l, t * hh)))));
  return q.every(p => p) ? q.map(p => [(p!.x + 0.5) * TILL_DOCKFILM, (p!.y + 0.5) * TILL_DOCKFILM] as Punkt) : null;
}
/** The shoe's outline in the film's pixels: its foot and the tops of its front and back, as the standard has them. */
const SKON: Punkt[] = (() => {
  const s = LIVE.shoe, f = s.foot, fjarde = add(f.byDealer, sub(f.back, f.towardPlayers)), upp = (p: Vec3): Vec3 => [p[0], s.backHeight, p[2]];
  return skal([f.byDealer, f.towardPlayers, f.back, fjarde, s.frontCorners[2], s.frontCorners[3], upp(f.back), upp(fjarde)].map(p => liveSee(p)!).map(p => [(p.x + 0.5) * TILL_DOCKFILM * K, (p.y + 0.5) * TILL_DOCKFILM * K] as Punkt));
})();
const konturer = rorelse.frames.map(f => f.card ? kontur(f.card) : null);
// (the card's longest side in the picture, in the film's pixels; the card is looked for in a window 1.7 of it to each side)
const KORTLANGD = Math.max(0, ...konturer.map(o => o ? minstaRektangel(o).langd : 0)) * K, HALV = Math.round(1.7 * KORTLANGD), HALV_D = Math.round(HALV / K), S = 2 * HALV;
if (!HALV) throw Error(`${rorelseFil} har inget kort (frames[i].card) som livebordets kamera ser.`);
/** The doll's card in one frame, in the film's pixels: `lada` is the whole card's box, `fart` how far its fastest corner moves in one frame of the film. */
type Dockruta = Dockkort & {sida: Sida; mitt: Punkt; lada: [number, number, number, number]; fart: number; iSkon: boolean; varfor?: string; bild: Buffer};
const docka: (Dockruta | null)[] = [];
{
  let i = 0;
  for await (const px of rutor(dockfilmen, D)) {
    const k = rorelse.frames[i]?.card, hel = konturer[i];
    if (!k || !hel) { docka.push(null); i++; continue; }
    const vand = dot(unit(k.n), unit(sub(kamera, k.c))), sida: Sida = vand > 0 ? 'framsida' : 'rygg';
    const falt = sida === 'rygg' ? kontur(k, FALT[rygg])! : hel, r = minstaRektangel(falt), mitt: Punkt = [(hel[0][0] + hel[2][0]) / 2, (hel[0][1] + hel[2][1]) / 2];
    // (what the doll's film shows of the card: the side's colours inside the whole card's outline)
    const lx = hel.map(p => p[0]), ly = hel.map(p => p[1]), lada: [number, number, number, number] = [Math.min(...lx), Math.min(...ly), Math.max(...lx), Math.max(...ly)];
    const x0 = Math.max(0, Math.floor(lada[0] - 3)), y0 = Math.max(0, Math.floor(lada[1] - 3)), w = Math.max(0, Math.min(D.w, Math.ceil(lada[2] + 3)) - x0), h = Math.max(0, Math.min(D.h, Math.ceil(lada[3] + 3)) - y0);
    const mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = ((y + y0) * D.w + x + x0) * 3; if (kortfarg(klass(px[q], px[q + 1], px[q + 2], rygg), sida) && inuti(hel, x + x0 + 0.5, y + y0 + 0.5, 2)) mask[y * w + x] = 1; }
    const m = w && h ? matt(mask, w, h) : null;
    const syns: Kortmatt | null = m && {...m, yta: m.yta * K * K, langd: m.langd * K, bredd: m.bredd * K, mitt: [(m.mitt[0] + x0) * K, (m.mitt[1] + y0) * K], skal: [], farg: mittfarg(px, D.w, mask, w, x0, y0)};
    const fore = konturer[i - 1] ?? hel, sedan = konturer[i + 1] ?? hel;
    const fart = Math.max(...hel.map((_, c) => Math.hypot(sedan[c][0] - fore[c][0], sedan[c][1] - fore[c][1]))) / (konturer[i - 1] && konturer[i + 1] ? 2 : 1) * K * D.fps / F.fps;
    const faltYta = yta(falt) * K * K, iSkon = Math.hypot(...sub(k.c, skonsKort)) < 0.01;
    const varfor = iSkon ? 'kortet är i skon' : Math.abs(vand) < PA_KANT ? 'kortet står på kant mot kameran' : !syns || syns.yta < MINST_SYNLIGT * faltYta ? 'dockans hand döljer kortet' : undefined;
    docka.push({falt: {langd: r.langd * K, bredd: r.bredd * K, yta: faltYta}, syns, fart, sida, mitt: [mitt[0] * K, mitt[1] * K], lada: lada.map(v => v * K) as Dockruta['lada'], iSkon, varfor, bild: utsnitt(px, D.w, D.h, mitt[0], mitt[1], HALV_D)});
    i++;
  }
  if (docka.length !== rorelse.frames.length) throw Error(`Dockans film har ${docka.length} rutor och rörelsen ${rorelse.frames.length}: de hör inte ihop.`);
  if (!docka.some(d => d?.syns && d.syns.yta > 0.5 * d.falt.yta)) throw Error('Dockans film visar aldrig kortet där rörelsen och livebordets kamera lägger det: är den filmad genom en annan kamera, eller inte i nyckelfärgerna?');
}

// ---- the film: the card by its colours, in a window around the doll's card ------------------------------------------
type Rad = {ruta: number; s: number; dockruta: number; mats: boolean; varfor?: string; sida?: Sida; fart?: number; dockfart?: number; flytt?: number;
  docka?: {langd: number; bredd: number; fyllnad: number; yta: number; faltLangd: number; faltBredd: number; farg: number[]}; film?: {langd: number; bredd: number; fyllnad: number; yta: number; blandat: number; farg: number[]} | null;
  avvikelser: Avvikelse[]; varning: boolean};
type Par = {rad: Rad; docka: Buffer; film: Buffer; sedd: Buffer};
/** The film's card as found against one of the doll's frames near the film frame's moment. */
type Prov = {i: number; d: Dockruta; m: Filmkort | null; extra: {yta: number}[]; kort: Uint8Array; x0: number; y0: number};
type Vantar = {j: number; t: number; narmast: number; px: Buffer; prov: Prov[]; extraKort: Avvikelse[]; mitt: Punkt | null; varfor?: string};
const rader: Rad[] = [], par: Par[] = [], avr = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
const storstaFalt = Math.max(...docka.map(d => d?.falt.yta ?? 0));
let stilla: Uint8Array | null = null, vidStilla: boolean[] = [];

/** One frame of the film against the doll's frames near its moment: the card as each of them finds it. The comparison waits for the next frame (klar), which says how fast the film's card moves. */
function prova(j: number, px: Buffer): Vantar {
  const kl = new Uint8Array(F.w * F.h);
  for (let q = 0, p = 0; q < kl.length; q++, p += 3) kl[q] = klass(px[p], px[p + 1], px[p + 2], rygg);
  if (!stilla) {
    // (what stands still: the shoe, where the standard has it, whatever colour its cards have behind the plastic; and
    // the backs and the fronts' frames of the first frame in pieces from a tenth of a card, the cards that lay on the
    // felt before this one. White is not held still: a shirt is white. The dealt card itself, where the film starts
    // with it out of the shoe, does not count.)
    const forsta = new Uint8Array(F.w * F.h), d0 = docka[0], m0 = 0.3 * KORTLANGD, stora = new Uint8Array(F.w * F.h);
    for (let q = 0; q < kl.length; q++) if (kl[q] === RYGG || kl[q] === RAM) forsta[q] = 1;
    if (d0 && !d0.iSkon) for (let y = Math.max(0, Math.floor(d0.lada[1] - m0)); y < Math.min(F.h, d0.lada[3] + m0); y++) for (let x = Math.max(0, Math.floor(d0.lada[0] - m0)); x < Math.min(F.w, d0.lada[2] + m0); x++) forsta[y * F.w + x] = 0;
    for (const del of delar(forsta, F.w, F.h)) if (del.yta >= 0.1 * storstaFalt) for (const q of del.pixlar) stora[q] = 1;
    const sx = SKON.map(p => p[0]), sy = SKON.map(p => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...sy))); y < Math.min(F.h, Math.max(...sy)); y++) for (let x = Math.max(0, Math.floor(Math.min(...sx))); x < Math.min(F.w, Math.max(...sx)); x++) if (inuti(SKON, x + 0.5, y + 0.5)) stora[y * F.w + x] = 1;
    stilla = vidga(stora, F.w, F.h, 6);
    // (a doll's frame whose card is within a third of a card of what stands still is at the shoe, or at a card that lay there: the film's card cannot be told from it)
    const m = 0.35 * KORTLANGD;
    vidStilla = docka.map(d => {
      if (d) for (let y = Math.max(0, Math.floor(d.lada[1] - m)); y < Math.min(F.h, d.lada[3] + m); y++) for (let x = Math.max(0, Math.floor(d.lada[0] - m)); x < Math.min(F.w, d.lada[2] + m); x++) if (stora[y * F.w + x]) return true;
      return false;
    });
  }
  const t = j * D.fps / F.fps - efter * D.fps, narmast = Math.max(0, Math.min(docka.length - 1, Math.round(t)));
  const kandidater = [narmast, ...docka.map((_, i) => i).filter(i => i !== narmast && Math.abs(i - t) <= tid * D.fps + 1e-9)], prov: Prov[] = [];
  // (measured only where every one of the doll's frames within VAKT seconds of the moment can be: a film that is a frame
  // late at the shoe or in the turn would else be warned for a card it has not yet got)
  const vakt = Math.max(tid, VAKT) * D.fps + 1e-9, hinder = [narmast, ...docka.map((_, i) => i).filter(i => Math.abs(i - t) <= vakt)].map(i => { const d = docka[i]; return !d ? 'rörelsen har inget kort här' : d.varfor ?? (vidStilla[i] ? VID_STILLA : undefined); }).find(v => v);
  for (const i of hinder ? [] : kandidater) {
    const d = docka[i]!;
    const x0 = Math.round(d.mitt[0]) - HALV, y0 = Math.round(d.mitt[1]) - HALV, fonster = new Uint8Array(S * S);
    for (let y = Math.max(0, y0); y < Math.min(F.h, y0 + S); y++) for (let x = Math.max(0, x0); x < Math.min(F.w, x0 + S); x++) { const q = y * F.w + x; if (!stilla[q]) fonster[(y - y0) * S + x - x0] = kl[q]; }
    const {kort, blandat, extra} = kortetIFonstret(fonster, S, S, d.sida, 0.25 * d.falt.langd, GRANSER.extra * d.falt.yta), m = matt(kort, S, S);
    prov.push({i, d, m: m && {...m, blandat, farg: mittfarg(px, F.w, kort, S, x0, y0)}, extra, kort, x0, y0});
  }
  // (another card anywhere in the picture: a back or a front's frame that neither stood there in the first frame nor is the card itself)
  const annat = new Uint8Array(F.w * F.h), nara = kandidater.map(i => docka[i]).filter(d => d).map(d => d!.mitt), extraKort: Avvikelse[] = []; let antal = 0;
  for (let q = 0; q < kl.length; q++) if ((kl[q] === RYGG || kl[q] === RAM) && !stilla[q]) { annat[q] = 1; antal++; }
  if (antal >= GRANSER.extra * storstaFalt) {
    for (let q = 0; q < annat.length; q++) if (annat[q]) { const x = q % F.w, y = (q / F.w) | 0; if (nara.some(m => Math.abs(x - m[0]) <= HALV && Math.abs(y - m[1]) <= HALV)) annat[q] = 0; }
    for (const del of delar(annat, F.w, F.h)) if (del.yta >= GRANSER.extra * storstaFalt) extraKort.push({vad: 'extra-kort', film: del.yta, docka: 0, grans: GRANSER.extra * storstaFalt, over: del.yta / storstaFalt});
  }
  // (where the film's card is, for its speed: only a card found with at least a quarter of a field, not a speck of it)
  const hel = (p: Prov) => p.m && p.m.yta >= 0.25 * p.d.falt.yta, egen = prov.find(p => p.i === narmast && hel(p)) ?? prov.find(hel), dn = docka[narmast];
  return {j, t, narmast, px, prov, extraKort, mitt: egen ? [egen.m!.mitt[0] + egen.x0, egen.m!.mitt[1] + egen.y0] : null,
    varfor: prov.length ? undefined : !dn ? 'rörelsen har inget kort här' : dn.varfor ?? (vidStilla[narmast] ? VID_STILLA : hinder)};
}
/** The frame's row: the doll's frame that the film's card is most like, and what still differs. `fore` and `sedan` are where the film's card is in the frames before and after. */
function klar(v: Vantar, fore: Punkt | null, sedan: Punkt | null) {
  const steg = (a: Punkt | null, b: Punkt | null) => a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : null, bada = steg(fore, sedan);
  const fart = bada !== null ? bada / 2 : steg(fore, v.mitt) ?? steg(v.mitt, sedan);
  let bast: (Prov & {avv: Avvikelse[]; tal: number}) | null = null;
  for (const p of v.prov) {
    const avv = jamfor(p.d, p.m, fart ?? p.d.fart, p.extra), tal = avv.length * 100 + avv.reduce((s, a) => s + a.over, 0) + Math.abs(p.i - v.t) * 1e-3;
    if (!bast || tal < bast.tal) bast = {...p, avv, tal};
  }
  const rad: Rad = {ruta: v.j, s: avr(v.j / F.fps, 3), dockruta: bast?.i ?? v.narmast, mats: !!bast, avvikelser: [...v.extraKort, ...(bast?.avv ?? [])], varning: false};
  if (bast) {
    const {d, m} = bast;
    rad.sida = d.sida; rad.fart = avr(fart ?? d.fart); rad.dockfart = avr(d.fart);
    rad.docka = {langd: avr(d.syns!.langd), bredd: avr(d.syns!.bredd), fyllnad: avr(d.syns!.fyllnad, 2), yta: Math.round(d.syns!.yta), faltLangd: avr(d.falt.langd), faltBredd: avr(d.falt.bredd), farg: d.syns!.farg!};
    rad.film = m && {langd: avr(m.langd), bredd: avr(m.bredd), fyllnad: avr(m.fyllnad, 2), yta: m.yta, blandat: m.blandat, farg: m.farg!};
    if (m) rad.flytt = avr(Math.hypot(m.mitt[0] + bast.x0 - d.syns!.mitt[0], m.mitt[1] + bast.y0 - d.syns!.mitt[1]));
  } else rad.varfor = v.varfor;
  rad.avvikelser = rad.avvikelser.map(a => ({...a, film: avr(a.film, 2), docka: avr(a.docka, 2), grans: avr(a.grans, 2), over: avr(a.over, 2)}));
  rad.varning = rad.avvikelser.length > 0;
  rader.push(rad);
  const d = docka[rad.dockruta];
  if (d && (rad.varning || rad.mats)) {
    const bild = utsnitt(v.px, F.w, F.h, d.mitt[0], d.mitt[1], HALV), sedd = Buffer.from(bild);
    // (yellow: what counted as the card; light blue: the red back mixed with skin, wherever in the crop)
    for (let q = 0; q < S * S; q++) {
      if (bast?.kort[q]) { sedd[3 * q] = 255; sedd[3 * q + 1] = 235; sedd[3 * q + 2] = 0; }
      else if (d.sida === 'rygg' && klass(bild[3 * q], bild[3 * q + 1], bild[3 * q + 2], rygg) === BLAND) { sedd[3 * q] = 0; sedd[3 * q + 1] = 235; sedd[3 * q + 2] = 255; }
    }
    par.push({rad, docka: d.bild, film: bild, sedd});
  }
}
{
  let fore: Punkt | null = null, vantar: Vantar | null = null, j = 0;
  for await (const px of rutor(filmen, F)) {
    const nu = prova(j++, px);
    if (vantar) { klar(vantar, fore, nu.mitt); fore = vantar.mitt; }
    vantar = nu;
  }
  if (vantar) klar(vantar, fore, null);
}

// ---- what it found ---------------------------------------------------------------------------------------------------
const ORD: Record<Avvikelse['vad'], string> = {'borta': 'kortet syns inte i sin färg', 'for-langt': 'för långt', 'for-brett': 'för brett', 'for-kort': 'för kort', 'for-smalt': 'för smalt', 'hal': 'annat än kortets färg inne i kortets yta', 'genomlyst': 'kortets röda blandat med hud', 'annan-farg': 'kortet har en annan färg än dockans', 'extra-kort': 'ett kort till'};
const sager = (a: Avvikelse) => a.vad === 'borta' ? `${ORD[a.vad]} (${a.film} bildpunkter mot dockans ${Math.round(a.docka)}): borta, täckt, blekt eller mörkt`
  : a.vad === 'extra-kort' ? `${ORD[a.vad]} (${a.film} bildpunkter i kortets färg)`
  : a.vad === 'genomlyst' ? `${ORD[a.vad]} (${a.film} bildpunkter, gränsen ${Math.round(a.grans)}): fingrar genom kortet?`
  : a.vad === 'annan-farg' ? `${ORD[a.vad]} (avståndet ${Math.round(a.film)}, gränsen ${a.grans}): mörkt eller blekt`
  : a.vad === 'hal' ? `${ORD[a.vad]} (färgen fyller ${a.film} av ytan mot dockans ${a.docka})`
  : `det som har kortets färg är ${ORD[a.vad]} (${a.film} mot dockans ${a.docka}, gränsen ${a.grans})`;
// (a card moving more than this per frame is smeared: its warnings are less sure. The film's own card where it is found, else the doll's)
const SNABBT = 0.15 * KORTLANGD, iFart = (r: Rad) => (r.fart ?? 0) > SNABBT;
mkdirSync(ut, {recursive: true});
for (const f of readdirSync(ut)) if (/^blad-\d+\.png$/.test(f)) rmSync(path.join(ut, f));
const varnade = rader.filter(r => r.varning), matta = rader.filter(r => r.mats);
writeFileSync(path.join(ut, 'kortet.json'), JSON.stringify({
  om: 'Kortet i filmen mot dockans kort i samma ögonblick (domen/domare/kortet-mot-dockan.ts). En varning säger var det är värt att titta; den är ingen dom. Längder i filmens bildpunkter; fyllnad är andelen av kortets yta som har kortets färg; blandat är bildpunkter där ryggens röda är blandat med hud; fart är hur långt filmens kort rör sig per ruta (dockans där filmens inte hittas; över snabbt är kortet utsmetat och varningen osäkrare) och dockfart hur långt dockans snabbaste hörn rör sig; flytt är avståndet mellan filmens kort och dockans.',
  film: path.basename(film), dockfilm: path.basename(dockfilm), rorelse: path.basename(rorelseFil), rygg, rutor: rader.length, takt: F.fps, tid, efter, granser: GRANSER, snabbt: avr(SNABBT),
  matta: matta.length, varnade: varnade.map(r => r.ruta), rader}, null, 1) + '\n');

// (on the sheets: the warned frames and the measured frame before and after each, so that a run is seen whole)
const blad = par.filter(p => alla || p.rad.varning || rader[p.rad.ruta - 1]?.varning || rader[p.rad.ruta + 1]?.varning);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const stor = (px: Buffer, s: number) => sharp(px, {raw: {width: s, height: s, channels: 3}}).resize(RUTA, RUTA, {kernel: 'cubic'}).png().toBuffer();
for (let b = 0; b * PER_BLAD < blad.length; b++) {
  const del = blad.slice(b * PER_BLAD, (b + 1) * PER_BLAD), kol = Math.min(2, del.length), cellW = 3 * RUTA + 16, cellH = RUTA + 70, lager: Parameters<ReturnType<typeof sharp>['composite']>[0] = [];
  for (const [n, p] of del.entries()) {
    const left = (n % kol) * cellW, top = Math.floor(n / kol) * cellH, r = p.rad;
    lager.push({input: await stor(p.docka, 2 * HALV_D), left, top: top + 22}, {input: await stor(p.film, S), left: left + RUTA + 2, top: top + 22}, {input: await stor(p.sedd, S), left: left + 2 * RUTA + 4, top: top + 22});
    const ord = r.varning ? r.avvikelser.slice(0, 2).map(sager) : ['ingen varning'];
    lager.push({input: Buffer.from(`<svg width="${cellW - 8}" height="${cellH}" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="white">
<text x="4" y="16">dockan, ruta ${r.dockruta}</text><text x="${RUTA + 6}" y="16" font-weight="bold">filmen, ruta ${r.ruta} · ${r.s.toFixed(2).replace('.', ',')} s${iFart(r) ? ` · i fart (${Math.round(r.fart!)} per ruta)` : ''}</text><text x="${2 * RUTA + 8}" y="16">gult = kortet, ljusblått = rött blandat i hud</text>
${ord.map((s, k) => `<text x="4" y="${RUTA + 40 + k * 18}" fill="${r.varning ? '#ffd24a' : '#9fdc9f'}">${esc(s)}</text>`).join('')}</svg>`), left, top});
  }
  await sharp({create: {width: kol * cellW, height: Math.ceil(del.length / kol) * cellH, channels: 3, background: '#161616'}}).composite(lager).png().toFile(path.join(ut, `blad-${String(b + 1).padStart(2, '0')}.png`));
}

/** Frames in a row as "42–46". */
const foljder = (r: number[]) => r.reduce<number[][]>((f, x) => { if (f.length && f[f.length - 1][1] === x - 1) f[f.length - 1][1] = x; else f.push([x, x]); return f; }, []).map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(', ');
const omatta = rader.filter(r => !r.mats), varfor = [...new Set(omatta.map(r => r.varfor!))].map(v => `${foljder(omatta.filter(r => r.varfor === v).map(r => r.ruta))}: ${v}`);
console.log(`${path.basename(film)}: ${rader.length} rutor, ${matta.length} mätta mot dockans kort, ${varnade.length} med varning${varnade.length ? ` (${foljder(varnade.map(r => r.ruta))})` : ''}.`);
if (varfor.length) console.log(`Inte mätta: ${varfor.join('; ')}.`);
for (const r of varnade) console.log(`  ruta ${String(r.ruta).padStart(3)} (${r.s.toFixed(2)} s, dockans ${r.dockruta})${iFart(r) ? ' [i fart]' : ''}: ${r.avvikelser.map(sager).join('; ')}`);
console.log(`En varning är ingen dom: titta på rutan. ${path.relative(process.cwd(), path.join(ut, 'kortet.json'))}${blad.length ? ` och ${Math.ceil(blad.length / PER_BLAD)} blad (blad-NN.png) i samma mapp` : ''}.`);
