// Granska visar MP4 direkt i varje prov. Inspelningens inställningar kan ligga
// bredvid filmen eller i provets original. Efter ett namnbyte krävs samma MP4-bytes.
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile, readdir, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {BREDVID} from '../tagning.ts';

const PROV = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VIDEO = /^[a-z0-9][a-z0-9._-]*\.[mM][pP]4$/;
export type Provfilm = {film: string; prov: {id: string; fil: string}; titel: string; sida: string};
type Kandidat = {film: string; sida: string; bytes: number};

async function vanlig(rot: string, fil: string) {
  return await realpath(fil).catch(() => '') === fil && fil.startsWith(rot + path.sep);
}
async function arFil(rot: string, fil: string) {
  return await vanlig(rot, fil) && (await stat(fil).catch(() => null))?.isFile() === true;
}
async function filer(rot: string, mapp: string) {
  if (!await vanlig(rot, mapp)) return [];
  return readdir(mapp, {withFileTypes: true}).catch(() => []);
}
async function filmhash(fil: string) {
  const h = createHash('sha256');
  for await (const del of createReadStream(fil)) h.update(del);
  return h.digest('hex');
}
async function par(rot: string, mapp: string): Promise<Kandidat[]> {
  const poster = await filer(rot, mapp), namn = new Set(poster.filter(p => p.isFile()).map(p => p.name));
  const hittade: Kandidat[] = [];
  for (const n of namn) {
    if (!VIDEO.test(n)) continue;
    const annat = n.slice(0, -4) + BREDVID;
    if (!namn.has(annat)) continue;
    const film = path.join(mapp, n), sida = path.join(mapp, annat);
    if (!await vanlig(rot, film) || !await vanlig(rot, sida)) continue;
    const info = await stat(film).catch(() => null);
    if (info) hittade.push({film, sida, bytes: info.size});
  }
  return hittade;
}

// Referensen går genom samma läsadress som en inspelnings inställningar. Den
// identifierar just filen i just provet även om två prov har samma filnamn.
export const provreferens = (prov: string, fil: string) =>
  'prov-' + createHash('sha256').update(prov + '/' + fil).digest('hex');
export const arProvreferens = (ref: string) => /^prov-[0-9a-f]{64}$/.test(ref);

export async function provfilmer(repo: string, klipp: string, bara?: string): Promise<Provfilm[]> {
  const rot = await realpath(repo), bas = path.join(rot, 'domen', 'prov');
  const mappar = await filer(rot, bas), resultat: Provfilm[] = [];
  let inspelade: Promise<Kandidat[]> | undefined;
  const hashar = new Map<string, Promise<string>>();
  const hash = (fil: string) => {
    const finns = hashar.get(fil);
    if (finns) return finns;
    const beraknas = filmhash(fil).catch(() => '');
    hashar.set(fil, beraknas);
    return beraknas;
  };
  for (const d of mappar) {
    if (!d.isDirectory() || !PROV.test(d.name)) continue;
    const mapp = path.join(bas, d.name), original = path.join(mapp, 'original');
    const videor = (await filer(rot, mapp)).filter(f => f.isFile() && VIDEO.test(f.name) && (!bara || provreferens(d.name, f.name) === bara));
    if (!videor.length) continue;
    const meta = path.join(mapp, 'proof.json');
    let etiketter: Record<string, unknown> = {};
    if (await arFil(rot, meta)) try { etiketter = JSON.parse(await readFile(meta, 'utf8'))?.labels ?? {}; } catch { /* etikett är frivillig */ }
    let arkiv: Promise<Kandidat[]> | undefined;
    for (const {name: n} of videor) {
      const film = path.join(mapp, n);
      if (!await vanlig(rot, film)) continue;
      const side = n.slice(0, -4) + BREDVID;
      let sida = path.join(original, side);
      if (!await arFil(rot, sida)) sida = path.join(mapp, side);
      if (!await arFil(rot, sida)) {
        const bytes = (await stat(film).catch(() => null))?.size;
        const kandidater = [...await (arkiv ??= par(rot, original)), ...await (inspelade ??= par(rot, path.join(rot, klipp)))].filter(k => k.bytes === bytes);
        if (!kandidater.length) continue;
        const innehall = await hash(film), samma: string[] = [];
        for (const k of kandidater) if (innehall && innehall === await hash(k.film)) samma.push(k.sida);
        if (!samma.length) continue;
        // Identiska MP4 med olika inställningar ger inget entydigt original.
        if (samma.length > 1) {
          const sidor = new Set(await Promise.all(samma.map(hash)));
          if (sidor.size !== 1 || sidor.has('')) continue;
        }
        sida = samma[0];
      }
      const titel = etiketter[n];
      resultat.push({film: provreferens(d.name, n), prov: {id: d.name, fil: n}, titel: typeof titel === 'string' ? titel : '', sida});
    }
  }
  return resultat;
}
