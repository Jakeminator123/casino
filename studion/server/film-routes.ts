// Karta: en persons klipp per sekvens ur filmregistret (filmen/bibliotek/<person>/<kamera>.json, lagret/filmregister.ts), och
// hans val av förval och varianter. Vägarna i studion/server/server.ts:
//   GET  /api/filmregister                    registren som finns: person och kamera, med antalet sekvenser och klipp och
//                                             hur många fel prövningen finner
//   GET  /api/filmregister/<person>/<kamera>  sekvenserna i registrets ordning (sekvensAv), var och en med förvalet,
//                                             varianterna och de oklassade; per klipp det en rad i Karta visar, med aktuell
//                                             räknad mot dagens rörelsefil och adressen till en skuren fil när den ligger i
//                                             filmen/klipp/<person>/<kamera>/ (namnet som filmen/klipp.ts filnamn ger det);
//                                             och registrets fel i ord
//   POST /api/filmregister/<person>/<kamera>  {id, val: 'forval' | 'variant' | 'bort' | null, flik}: hans val för klippet, skrivet under
//                                             lagrets lås (lagret/filmregister.ts valjKlipp; ett nytt förval gör sekvensens
//                                             förra till en variant); svaret är klippets sekvens efter ändringen
// Valet är hans (Jakob 2026-12-02). Det skrivs bara från studions egna sidor (adresser.ts fromStudio) och bara från en flik
// som servern själv håller öppen (lager-routes.ts klickAv, samma som raderingen räknar som hans klick): en agents sida
// (?robot=1, headless Chrome) eller ett anrop utan sida vägras med ord (403), och inget skrivs. Läser registret, rörelsefilerna
// och klippens mapp där servern står (process.cwd()); skär ingenting. Provet: studion/tester/film-routes.test.ts.
import {readdir, realpath, stat} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {EFTERARBETEN, filnamn} from '../../filmen/klipp.ts';
import {allaFilmregister, lasFilmregister, registretsFil, sekvenser, valjKlipp, type Kalla, type KlippNu, type KlippVal, type Sekvens} from '../../lagret/filmregister.ts';
import {StoreError} from '../../lagret/write-lock.ts';
import {KLIPP_MAPP, KLIPP_ROOT, fromStudio, staticFile} from './adresser.ts';
import {klickAv} from './lager-routes.ts';

/** Det största valet som tas emot: id, valet och fliken ryms med god marginal. */
export const VAL_BYTES = 4096;
const BAS = '/api/filmregister';

// ---- formen ------------------------------------------------------------------------------------------------------
/**
 * Ett klipp som en rad i Karta. antal: rutorna i klippet (första och sista med). skuren: adressen till klippets fil så som
 * filmen/klipp.ts namnger den, med radens efterarbete (tom-slask); snitt: adressen till det rena snittet ur originalet. Båda
 * null när filen inte ligger i filmen/klipp/<person>/<kamera>/; utan efterarbete är de samma fil.
 */
export type KlippRad = {
  id: string; kalla: Kalla | null; val: KlippVal | null; aktuell: boolean;
  original: string | null; rutor: [number, number] | null; fps: number | null; antal: number | null;
  efterarbete: {namn: string; version: number} | null; bundenTill: {fore?: string; efter?: string} | null; omdome: number[] | null;
  skuren: string | null; snitt: string | null;
};
/** En sekvens som Karta visar den (lagret/filmregister.ts Sekvens): förvalet, varianterna och de oklassade som rader. */
export type SekvensRad = Omit<Sekvens, 'forval' | 'varianter' | 'bort' | 'oklassade'> & {forval: KlippRad | null; varianter: KlippRad[]; bort: KlippRad[]; oklassade: KlippRad[]};
/** Ett register för Karta: sekvenserna i registrets ordning och prövningens fel i ord (tom: det håller). */
export type Filmregistret = {person: string; kamera: string; fil: string; fel: string[]; sekvenser: SekvensRad[]};
/** Ett register i listan: vems och från vilken kamera, hur mycket det har och hur många fel prövningen finner. */
export type RegistretIListan = {person: string; kamera: string; fil: string; sekvenser: number; klipp: number; fel: number};
/** Svaret på ett val: klippets sekvens efter ändringen, och registrets fel som de är nu. */
export type Valt = {person: string; kamera: string; fil: string; fel: string[]; sekvens: SekvensRad | null};

// ---- läsningen ---------------------------------------------------------------------------------------------------
/**
 * Filerna i klippens mapp för en person och en kamera: bara vanliga filer (ingen länk), och inget när mappen själv nås genom
 * en länk ut ur filmen/klipp/ (som servern prövar en fil innan den skickar den).
 */
async function skurnaFiler(rot: string, person: string, kamera: string): Promise<Set<string>> {
  const bas = path.join(rot, KLIPP_ROOT), mapp = path.join(bas, person, kamera);
  try { if (await realpath(mapp) !== path.join(await realpath(bas), person, kamera)) return new Set(); } catch { return new Set(); }
  return new Set((await readdir(mapp, {withFileTypes: true}).catch(() => [])).filter(d => d.isFile()).map(d => d.name));
}

const heltal = (x: unknown): x is number => Number.isInteger(x);
/** Ett klipp ur läsaren som en rad i Karta; ett fält som inte har sin form (ett register som inte håller) blir null. */
function klippRad(k: KlippNu, adress: (namn: string) => string | null): KlippRad {
  const r = k.rutor, rutor: [number, number] | null = Array.isArray(r) && r.length === 2 && heltal(r[0]) && heltal(r[1]) && r[0] < r[1] ? [r[0], r[1]] : null;
  const e = k.efterarbete, efterarbete = e && typeof e.namn === 'string' && heltal(e.version) ? {namn: e.namn, version: e.version} : null;
  const b = k.bundenTill && typeof k.bundenTill === 'object' ? k.bundenTill : null;
  const bundenTill = b && (typeof b.fore === 'string' || typeof b.efter === 'string')
    ? {...(typeof b.fore === 'string' ? {fore: b.fore} : {}), ...(typeof b.efter === 'string' ? {efter: b.efter} : {})} : null;
  // Filens namn som klippningen ger det: radens efterarbete efter snittet, med verktygets ändelse (mp4 tills verktyget finns).
  const andelse = efterarbete && Object.hasOwn(EFTERARBETEN, efterarbete.namn) ? EFTERARBETEN[efterarbete.namn].andelse : 'mp4';
  const id = typeof k.id === 'string' ? k.id : null;
  return {
    id: String(k.id), kalla: k.kalla === 'danilo' || k.kalla === 'frasse' ? k.kalla : null,
    val: k.val === 'forval' || k.val === 'variant' || k.val === 'bort' ? k.val : null, aktuell: k.aktuell === true,
    original: typeof k.original === 'string' ? k.original : null, rutor,
    fps: typeof k.fps === 'number' && k.fps > 0 ? k.fps : null, antal: rutor ? rutor[1] - rutor[0] + 1 : null,
    efterarbete, bundenTill, omdome: Array.isArray(k.omdome) ? k.omdome.filter(n => heltal(n)) : null,
    skuren: id ? adress(filnamn(id, efterarbete ? [efterarbete] : [], andelse)) : null,
    snitt: id ? adress(filnamn(id)) : null,
  };
}

/** Registret för en person och en kamera som Karta visar det (lasFilmregister, sekvenser), läst under rot. */
export async function filmregistret(person: string, kamera: string, rot = process.cwd()): Promise<Filmregistret> {
  const [r, filer] = await Promise.all([lasFilmregister(person, kamera, rot), skurnaFiler(rot, person, kamera)]);
  // En adress som servern lämnar ut (adresser.ts staticFile, formen KLIPP_FILE), och bara när filen ligger där.
  const adress = (namn: string) => { const a = `/${KLIPP_ROOT}/${person}/${kamera}/${namn}`; return filer.has(namn) && staticFile(a) ? a : null; };
  const rad = (k: KlippNu) => klippRad(k, adress);
  return {person, kamera, fil: r.fil, fel: r.fel,
    sekvenser: sekvenser<KlippNu>(r.rader).map(s => ({sekvens: s.sekvens, skrivs: s.skrivs, forval: s.forval && rad(s.forval), varianter: s.varianter.map(rad), bort: s.bort.map(rad), oklassade: s.oklassade.map(rad)}))};
}

/** Registren under filmen/bibliotek/, per person och kamera (allaFilmregister). */
export async function filmregistren(rot = process.cwd()): Promise<{registren: RegistretIListan[]}> {
  return {registren: (await allaFilmregister(rot)).map(r => ({person: r.person, kamera: r.kamera, fil: r.fil,
    sekvenser: sekvenser(r.rader).length, klipp: r.rader.filter(x => x.slag === 'klipp').length, fel: r.fel.length}))};
}

// ---- vägarna -----------------------------------------------------------------------------------------------------
const json = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(JSON.stringify(body)); };
const finnsFil = (fil: string) => stat(fil).then(s => s.isFile(), () => false);

/**
 * Filmregistrets vägar; true när adressen var en av dem. port: studions server, vars egna sidor skriver (adresser.ts
 * fromStudio); flikOppen: om en flik med ett id håller sin ström öppen hit (tab-registry.ts isOpen). rot: där registret,
 * rörelsefilerna och klippen läses och valet skrivs (förval: där servern står).
 */
export async function handleFilmregister(req: IncomingMessage, res: ServerResponse, url: URL, port: number, flikOppen: (id: string) => boolean, rot = process.cwd()): Promise<boolean> {
  if (url.pathname !== BAS && !url.pathname.startsWith(`${BAS}/`)) return false;
  try {
    if (url.pathname === BAS) {
      if (req.method !== 'GET') { res.writeHead(405, {Allow: 'GET'}).end(); return true; }
      json(res, 200, await filmregistren(rot)); return true;
    }
    let delar: string[];
    try { delar = url.pathname.slice(BAS.length + 1).split('/').map(decodeURIComponent); } catch { json(res, 400, {error: 'Adressen går inte att läsa.'}); return true; }
    if (delar.length !== 2) { json(res, 404, {error: 'Den vägen finns inte.'}); return true; }
    const [person, kamera] = delar;
    if (req.method !== 'GET' && req.method !== 'POST') { res.writeHead(405, {Allow: 'GET, POST'}).end(); return true; }
    if (req.method === 'POST' && !fromStudio(req.headers, port)) { json(res, 403, {error: 'Välj från studion på datorn.'}); return true; }
    if (!KLIPP_MAPP.test(person) || !KLIPP_MAPP.test(kamera)) { json(res, 400, {error: 'Person och kamera skrivs med små bokstäver, siffror och bindestreck.'}); return true; }
    // Ett register som inte finns får inget lås och ingen fil: det sägs innan något annat görs.
    if (!await finnsFil(path.join(rot, registretsFil(person, kamera)))) { json(res, 404, {error: `Det finns inget filmregister för ${person} från ${kamera}.`}); return true; }
    if (req.method === 'GET') { json(res, 200, await filmregistret(person, kamera, rot)); return true; }

    // ---- hans val
    if (!req.headers['content-type']?.startsWith('application/json')) { json(res, 415, {error: 'JSON krävs.'}); return true; }
    if (Number(req.headers['content-length'] ?? 0) > VAL_BYTES) { json(res, 413, {error: 'Valet är för stort.'}); return true; }
    let size = 0; const chunks: Buffer[] = [];
    for await (const chunk of req) { size += (chunk as Buffer).length; if (size > VAL_BYTES) { json(res, 413, {error: 'Valet är för stort.'}); return true; } chunks.push(chunk as Buffer); }
    let body: unknown; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { json(res, 400, {error: 'Valet är inte giltig JSON.'}); return true; }
    if (!body || typeof body !== 'object' || Array.isArray(body)) { json(res, 400, {error: 'Valet ska vara {id, val, flik}.'}); return true; }
    const {id, val, flik} = body as {id?: unknown; val?: unknown; flik?: unknown};
    // Hans klick, så som servern själv vet det: vad begäran säger om vem den är räknas inte.
    if (klickAv(flik, flikOppen) !== 'jakob') { json(res, 403, {error: 'Valet är Jakobs: det sparas bara från hans flik i studion, inte från en agents sida.'}); return true; }
    if (typeof id !== 'string' || !id) { json(res, 400, {error: 'Säg vilket klipp valet gäller.'}); return true; }
    if (val !== 'forval' && val !== 'variant' && val !== 'bort' && val !== null) { json(res, 400, {error: 'Valet är förval (forval), variant, bort eller inget (null).'}); return true; }
    try { await valjKlipp(person, kamera, id, val, rot); }
    catch (error) { if (error instanceof StoreError) { json(res, error.status, {error: error.message}); return true; } throw error; }
    const nu = await filmregistret(person, kamera, rot);
    const sekvens = nu.sekvenser.find(s => [s.forval, ...s.varianter, ...s.bort, ...s.oklassade].some(k => k?.id === id)) ?? null;
    json(res, 200, {person, kamera, fil: nu.fil, fel: nu.fel, sekvens} satisfies Valt); return true;
  } catch (error) {
    if (error instanceof StoreError) json(res, error.status, {error: error.message});
    else json(res, 500, {error: (error as Error).message});
    return true;
  }
}
