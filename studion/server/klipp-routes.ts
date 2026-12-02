// The dealers the 3D scene can show (GET /api/klipp): every cut-out sequence on this computer, read from its playlist
// (filmen/klipp/<vem>/<kamera>/<namn>.spellista.json, outside Git; scenen/spellista.ts reads it tolerantly; only those whose
// efterarbete is "utskuren", the plain green-screen cuts beside them are passed over), with whom it is
// of in plain words and each clip as the scene plays it: its address (adresser.ts hands it out by the shape KLIPP_FILE),
// its words for the heads-up line, the frame it starts on at a join, whether its file is there, and what the film register
// (lagret/filmregister.ts) says of the row it names: made before today's motion (`aktuell`), and chosen away by Jakob (val
// "bort": never played, also when an older playlist still lists it; the scene passes it over and says so). Reads only.
// A folder or file whose name is outside the shapes, or that is a link, is passed over: what is listed is what the server
// hands out. Test: studion/tester/klipp.test.ts (in a folder of its own, no media needed).
import type {IncomingMessage, ServerResponse} from 'node:http';
import {readFile, readdir, realpath} from 'node:fs/promises';
import path from 'node:path';
import {KLIPP_MAPP, KLIPP_ROOT} from './adresser.ts';
import {KLIPP_NAMN, SPELLISTA, UTSKUREN, klippetsRad, lasSpellista, skarvar} from '../../scenen/spellista.ts';
import {registered} from '../../personen/personer.ts';

/** A clip as the scene plays it. rad: the heads-up line's words; start: frames left out at its start (the join); gammal: made before today's motion; bort: he has chosen it away, so it is not played. */
export type KlippDel = {src: string; rad: string; skrivs: string | null; start: number; finns: boolean; gammal: boolean; bort: boolean};
/** A sequence: its id is the playlist's name without .spellista.json, unique within its camera's folder. */
export type Sekvens = {id: string; kamera: string; namn: string | null; fps: number | null; bild: [number, number] | null; delar: KlippDel[]; fel: string[]};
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

/** GET /api/klipp: the list, read from the folder the server stands in. */
export async function handleKlipp(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET') { res.writeHead(405, {Allow: 'GET'}).end(); return; }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(await dealrar(process.cwd())));
}
