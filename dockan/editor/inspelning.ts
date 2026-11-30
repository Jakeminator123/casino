// Inspelningarna i editorns server (server.ts): sidan ritar rörelsen bild för bild och skickar varje bild som PNG; FFmpeg
// tar emot dem i tur och ordning och gör en film (H.264, som de flesta program läser) i dockan/inspelningar/<namn>.mp4.
// Filmen skrivs under ett tillfälligt namn som bär inspelningens id, och byter namn när den är hel; en ny inspelning med
// samma namn skriver över den förra. Medan en inspelning med ett namn pågår vägras en till med samma namn (409), så att
// två inte skriver samma film. En inspelning som har stått still längre än STILLA (sidan gick mitt i den utan att avbryta)
// stängs när en ny börjar, med sin halva film, så att dess namn inte står upptaget; en som håller på att bli klar rörs
// aldrig. Bredvid filmen läggs tagningen som den var när filmen gjordes (<namn>.tagning.json, tagning.ts), så att filmen
// kan göras om från en annan kamera också när tagningen har ändrats sedan dess; en film utan tagning tar bort en gammal
// som låg där. Ren nog att prövas utan server (dockan/tester/editor-inspelning.test.ts).
import {spawn, type ChildProcessByStdio} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import type {Readable, Writable} from 'node:stream';
import path from 'node:path';
import {BREDVID, lasTagning, somText} from './tagning.ts';

/** Det som gör filmen: tar bilderna på sin ingång och skriver filmen till `temp`; felen på sin felutgång. */
export type Gor = (temp: string, fps: number) => ChildProcessByStdio<Writable, null, Readable>;
/** FFmpeg som gör filmen. Färgerna märks som BT.709 och räknas om dit, så att filmen ser ut som bilden i webbläsaren. */
export const ffmpeg = (program: string): Gor => (temp, fps) => spawn(program, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-movflags', '+faststart', '-f', 'mp4', temp], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true});

/** Så länge (millisekunder) en inspelning får stå utan en ny bild innan den räknas som övergiven: sidan skickar flera i sekunden. */
export const STILLA = 60_000;
/** Ett svar till sidan: HTTP-koden och antingen JSON (`data`) eller en rad text. */
export type Svar = {kod: number; data?: unknown; text?: string};
/** En inspelning som pågår: `senast` är klockan vid dess senaste bild (eller start), `blirKlar` att klar() tar hand om den. */
type Pagaende = {child: ChildProcessByStdio<Writable, null, Readable>; namn: string; file: string; temp: string; frames: number; error: string; closed: Promise<number>; senast: number; blirKlar: boolean;
  /** Tagningen filmen görs med, som text, eller null för en film utan (ett verktygs egen). */
  tagning: string | null};
/** Klippens namn: små bokstäver, siffror och bindestreck, högst 120 tecken. */
const NAMN = /^[a-z0-9][a-z0-9-]*$/;
/** Windows kan vägra ett namnbyte en stund medan någon läser filmen (en spelare har den öppen): några försök till. */
async function bytNamn(fran: string, till: string) {
  for (let i = 0; ; i++) { try { await rename(fran, till); return; } catch (e) { if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e; await new Promise(r => setTimeout(r, 60)); } }
}

/** Mappen inspelningarna hamnar i, från casino-mappen (utanför Git). */
export const INSPELNINGAR = 'dockan/inspelningar/';
/**
 * Inspelningarna under `rot` (casino-mappen), filmerna i `klipp` (från rot). `gor` gör filmen (förval FFmpeg; ett prov
 * ger en egen), `klocka` ger tiden i millisekunder och `stilla` hur länge en inspelning får stå still (ett prov ställer
 * dem). start(namn, fps, tagning) → {id, fil}; ruta(id, png); klar(id) → {fil, rutor, bytes}; avbryt(id).
 */
export function inspelningar(rot: string, {klipp = INSPELNINGAR, gor = ffmpeg(process.env.FFMPEG ?? 'ffmpeg'), klocka = Date.now, stilla = STILLA}: {klipp?: string; gor?: Gor; klocka?: () => number; stilla?: number} = {}) {
  const pagar = new Map<string, Pagaende>();
  /** FFmpeg stängs och den halva filmen tas bort. */
  const stang = async (r: Pagaende) => { r.child.kill(); await r.closed; await rm(r.temp, {force: true}); };
  /** Inspelningen stannar: den står inte längre bland dem som pågår. */
  const stoppa = async (id: string, r: Pagaende) => { pagar.delete(id); await stang(r); };
  return {
    /** De som pågår, efter id: namnet och det tillfälliga namnet (för den som vill se vad som skrivs). */
    pagaende: () => [...pagar].map(([id, r]) => ({id, namn: r.namn, temp: r.temp})),
    async start(namn: unknown, fpsIn: unknown, tagningIn?: unknown): Promise<Svar> {
      const fps = Number(fpsIn);
      if (typeof namn !== 'string' || !NAMN.test(namn) || namn.length > 120 || !(fps >= 1 && fps <= 120)) return {kod: 400, text: 'namn eller fps saknas'};
      // Tagningen prövas innan något startar: en film får aldrig en text bredvid sig som inte går att öppna.
      const last = tagningIn === undefined || tagningIn === null ? null : lasTagning(tagningIn);
      if (last && !last.tagning) return {kod: 400, text: `Tagningen som filmen skulle sparas med håller inte: ${last.fel}.`};
      // (filmens tagning säger när filmen gjordes, inte när tagningen sparades)
      const tagning = last?.tagning ? somText({...last.tagning, sparad: new Date(klocka()).toISOString()}) : null;
      const file = `${klipp}${namn}.mp4`, full = path.join(rot, file);
      await mkdir(path.dirname(full), {recursive: true});
      // (från prövningen till att inspelningen står i listan väntas inget, så att två som börjar samtidigt inte båda kommer igenom)
      // De övergivna (inga bilder på `stilla`, och inte på väg att bli klara) tas ur listan först och stängs genast, vilket
      // svar startet än får: ingen annan når dem sedan.
      const overgivna = [...pagar].filter(([, r]) => !r.blirKlar && klocka() - r.senast > stilla);
      for (const [id] of overgivna) pagar.delete(id);
      const stangda = Promise.all(overgivna.map(([, gammal]) => stang(gammal)));
      if ([...pagar.values()].some(r => r.file === file)) { await stangda; return {kod: 409, text: `En inspelning som heter ${namn} pågår redan. Vänta tills den är klar, eller ge den här ett annat namn.`}; }
      // Det tillfälliga namnet bär inspelningens id: två inspelningar skriver aldrig samma fil.
      const id = randomBytes(5).toString('hex'), temp = `${full}.${id}.tmp`, child = gor(temp, fps);
      const r: Pagaende = {child, namn, file, temp, frames: 0, error: '', senast: klocka(), blirKlar: false, tagning, closed: new Promise<number>(resolve => {
        child.on('error', e => { r.error += (e as NodeJS.ErrnoException).code === 'ENOENT' ? 'FFmpeg hittades inte på datorn (det behövs för att göra filmen).' : String(e); resolve(-1); });
        child.on('close', code => resolve(code ?? -1)); })};
      child.stderr.on('data', d => { r.error += String(d); }); child.stdin.on('error', () => {}); // ett avbrutet FFmpeg stänger sin ingång; felet kommer med dess slut
      pagar.set(id, r);
      await stangda;
      return {kod: 200, data: {id, fil: file}};
    },
    async ruta(id: string, png: Buffer): Promise<Svar> {
      const r = pagar.get(id); if (!r || r.blirKlar) return {kod: 404, text: 'ingen sådan inspelning'};
      r.senast = klocka();
      if (r.child.exitCode !== null || r.error) { await stoppa(id, r); return {kod: 500, text: r.error.trim() || 'FFmpeg stannade.'}; }
      if (!r.child.stdin.write(png)) await Promise.race([once(r.child.stdin, 'drain'), r.closed]);
      r.frames++; r.senast = klocka(); return {kod: 200, data: {rutor: r.frames}};
    },
    async klar(id: string): Promise<Svar> {
      const r = pagar.get(id); if (!r || r.blirKlar) return {kod: 404, text: 'ingen sådan inspelning'};
      r.blirKlar = true; r.child.stdin.end(); const code = await r.closed;
      if (code !== 0 || !r.frames) { await stoppa(id, r); return {kod: 500, text: r.error.trim() || `FFmpeg slutade med ${code}.`}; }
      const full = path.join(rot, r.file);
      try { await bytNamn(r.temp, full); }
      catch (e) { await rm(r.temp, {force: true}); return {kod: 500, text: `Filmen kunde inte läggas i ${r.file}: ${(e as Error).message}`}; }
      finally { pagar.delete(id); }
      // Tagningen bredvid filmen, som den var när filmen gjordes; en film utan tar bort den som låg där från en äldre film.
      const bredvid = `${full.slice(0, -'.mp4'.length)}${BREDVID}`;
      try { if (r.tagning) await writeFile(bredvid, r.tagning); else await rm(bredvid, {force: true}); }
      catch (e) { return {kod: 500, text: `Filmen ligger i ${r.file}, men dess tagning kunde inte sparas bredvid: ${(e as Error).message}`}; }
      return {kod: 200, data: {fil: r.file, rutor: r.frames, bytes: (await stat(full)).size}};
    },
    async avbryt(id: string): Promise<Svar> {
      const r = pagar.get(id); if (!r) return {kod: 404, text: 'ingen sådan inspelning'};
      // (en som håller på att bli klar avbryts inte: filmen är hel och läggs på sin plats)
      if (r.blirKlar) return {kod: 409, text: 'Inspelningen håller på att bli klar och avbryts inte.'};
      await stoppa(id, r); return {kod: 200, data: {avbruten: true}};
    },
  };
}
