import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {IncomingMessage, ServerResponse} from 'node:http';
import {LIVE_DOLLS} from '../../dockan/kropp/doll.ts';
import {arKallmoment, KALLMOMENT} from '../../dockan/editor/kallmoment.ts';
import type {Lyft} from '../../dockan/verktyg/lyft/smasaker.ts';

type Stycke = {id: string; hand: string; kat: string; fran_s: number; till_s: number; saker: string; syns?: number; plats?: string | number; kort?: number};
type Kallrad = {id: string; kalla: string; hand: string; kat: string; franSekund: number; tillSekund: number; saker: string; syns: number | null;
  plats?: string | number; kort?: number; spelbar: boolean; orsak?: string; spar?: string; franRuta?: number; slutExklusiv?: number};
const ROOT = fileURLToPath(new URL('../../', import.meta.url));

async function lista(root: string): Promise<Kallrad[]> {
  try {
    const dir = path.join(root, '.runtime/kallrorelser');
    const data = JSON.parse(await readFile(path.join(dir, 'index.json'), 'utf8'));
    if (data.version !== 1 || !Array.isArray(data.segment)) throw Error('Ogiltigt segmentregister.');
    const filer = new Set(await readdir(dir));
    return data.segment.map((p: Kallrad) => p.spelbar && (!p.spar || !filer.has(p.spar))
      ? {...p, spelbar: false, orsak: 'Kroppsspåret behöver byggas om.'} : p);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  const data = JSON.parse(await readFile(path.join(root, 'live-bj/data/segment.json'), 'utf8'));
  const stycken: Record<string, Record<string, Stycke[]>> = data.stycken;
  return Object.entries(stycken).flatMap(([k, hander]) => Object.values(hander).flat().map(p => ({
    id: p.id, kalla: k === 'A' ? 'danilo' : 'frasse', hand: p.hand, kat: p.kat, franSekund: p.fran_s, tillSekund: p.till_s,
    saker: p.saker, syns: p.syns ?? null, plats: p.plats, kort: p.kort, spelbar: false, orsak: 'Kroppsspåren har ännu inte byggts i den här studion.'})));
}

export async function handleKallsegment(req: IncomingMessage, res: ServerResponse, url: URL, root = ROOT) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  const fel = (status: number, error: string) => res.writeHead(status).end(JSON.stringify({error}));
  if (req.method !== 'GET') return fel(405, 'Segmenten går att läsa med GET.');
  if (url.pathname === '/api/kallsegment') {
    const all = await lista(root);
    return res.end(JSON.stringify({segment: all.map(({spar, franRuta, slutExklusiv, ...p}) => p)}));
  }
  const id = /^\/api\/kallsegment\/([A-Za-z0-9-]+)\/rorelse$/.exec(url.pathname)?.[1];
  if (!id) return fel(404, 'Källsegmentet finns inte.');
  const namn = url.searchParams.get('docka') || 'grund';
  if (!Object.hasOwn(LIVE_DOLLS, namn)) return fel(400, 'Okänd docka.');
  const {byggKallrorelse} = await import('../../dockan/verktyg/lyft/kallrorelse.ts');
  if (arKallmoment(id)) {
    const {fil, hand} = KALLMOMENT[id];
    const lyft: Lyft = JSON.parse(await readFile(path.join(root, 'live-bj/data/lyft/handmoment', fil + '.json'), 'utf8'));
    return res.end(JSON.stringify(byggKallrorelse(LIVE_DOLLS[namn], lyft, {id, hand, kat: id})));
  }
  const all = await lista(root), s = all.find(p => p.id === id);
  if (!s) return fel(404, 'Källsegmentet finns inte.');
  if (!s.spelbar || !s.spar || !/^spar-[a-f0-9]{20}\.json$/.test(s.spar)) return fel(422, s.orsak || 'Kroppsspåret saknas.');
  const fil = path.join(root, '.runtime/kallrorelser', s.spar);
  let spar: Lyft;
  try { spar = JSON.parse(await readFile(fil, 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fel(422, 'Kroppsspåret behöver byggas om.'); throw e; }
  const frames = spar.frames.slice(s.franRuta, s.slutExklusiv);
  if (spar.dealer !== s.kalla || frames.length < 2) return fel(422, 'Segmentets tid eller källa stämmer inte med kroppsspåret.');
  const motion = byggKallrorelse(LIVE_DOLLS[namn], {...spar, frames, frameCount: frames.length, film_seconds: [frames[0].t, frames.at(-1)!.t]}, s);
  res.end(JSON.stringify(motion));
}
