// Karta: en persons klipp per sekvens ur filmregistret (filmen/bibliotek/<person>/<kamera>.json, lagret/filmregister.ts), och
// hans val av förval och varianter. Vägarna i studion/server/server.ts:
//   GET  /api/filmregister                    registren som finns: person och kamera, med antalet sekvenser och klipp och
//                                             hur många fel prövningen finner
//   GET  /api/filmregister/<person>/<kamera>  sekvenserna i registrets ordning (sekvensAv), var och en med filmens klass,
//                                             källan där ett ankare är ett per källa, det av bordet som hör till den (eget),
//                                             hans förval, varianterna och de oklassade, och det som spelas: hans förval eller
//                                             det automatiska (lagret/filmregister.ts sekvenser, med de klipp vars utskurna fil
//                                             finns i dagens version, filmen/klipp.ts laget), om det är automatiskt och om det
//                                             är osäkert; per klipp det en rad i Karta visar, med aktuell
//                                             räknad mot dagens rörelsefil, rörelsen och dess namn i ord, originalet i ord,
//                                             adressen till en skuren fil när den ligger i filmen/klipp/<person>/<kamera>/
//                                             (namnet som filmen/klipp.ts filnamn ger det) och annars varför den inte gör det;
//                                             och registrets fel i ord
//   POST /api/filmregister/<person>/<kamera>  {id, val: 'forval' | 'variant' | 'bort' | null, flik}: hans val för klippet, skrivet under
//                                             lagrets lås (lagret/filmregister.ts valjKlipp; ett nytt förval gör sekvensens
//                                             förra till en variant); svaret är klippets sekvens efter ändringen
// Valet är hans (Jakob 2026-12-02). Det skrivs bara från studions egna sidor (adresser.ts fromStudio) och bara från en flik
// som servern själv håller öppen (lager-routes.ts klickAv, samma som raderingen räknar som hans klick): en agents sida
// (?robot=1, headless Chrome) eller ett anrop utan sida vägras med ord (403), och inget skrivs. Läser registret, rörelsefilerna
// och klippens mapp där servern står (process.cwd()); skär ingenting. Provet: studion/tester/film-routes.test.ts.
import {readFile, readdir, realpath, stat} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {sekvens, type Motion} from '../../dockan/editor/rorelse.ts';
import {EFTERARBETEN, filnamn, laget} from '../../filmen/klipp.ts';
import {allaFilmregister, lasFilmregister, liggandeKortTasBort, registretsFil, sekvenser, valjKlipp, type Kalla, type KlippNu, type KlippVal, type Sekvens} from '../../lagret/filmregister.ts';
import {StoreError} from '../../lagret/write-lock.ts';
import {KLIPP_MAPP, KLIPP_ROOT, fromStudio, staticFile} from './adresser.ts';
import {klickAv} from './lager-routes.ts';
import {KALLOR} from './schema-routes.ts';

/** Det största valet som tas emot: id, valet och fliken ryms med god marginal. */
export const VAL_BYTES = 4096;
const BAS = '/api/filmregister';

// ---- formen ------------------------------------------------------------------------------------------------------
/**
 * Ett klipp som en rad i Karta. antal: rutorna i klippet (första och sista med). rorelse: rörelsefilen klippet är gjort efter
 * (dockan/rorelser/<rorelse>.json), och rorelsensNamn dess namn i ord (rorelsensNamn nedan; null när filen inte finns eller
 * inte går att spela). ur: originalet i ord (originaletsNamn nedan), utan var i det klippet ligger (rutor och fps säger det).
 * skuren: adressen till klippets fil så som filmen/klipp.ts namnger den, med radens efterarbete (tom-slask); snitt: adressen
 * till det rena snittet ur originalet. Båda null när filen inte ligger i filmen/klipp/<person>/<kamera>/; utan efterarbete är
 * de samma fil. utanKort: adressen till klippet utan de liggande korten (efterarbetet utan-liggande-kort i dagens version),
 * så som det spelas när spelet lägger korten som ett lager; null när filen inte ligger där eller radens kort är kvar i
 * filmen (insamlingen). saknas: varför den skurna filen inte finns (null när den gör det): 'efterarbete' när radens efterarbete inte
 * har något verktyg i den versionen än (EFTERARBETEN i filmen/klipp.ts), annars 'snitt': klippet är inte skuret.
 */
export type KlippRad = {
  /** namn: hans eget namn på klippet ("tveksam"), när han har gett det ett. */
  id: string; namn: string | null; kalla: Kalla | null; val: KlippVal | null; aktuell: boolean;
  rorelse: string | null; rorelsensNamn: string | null; original: string | null; ur: string | null;
  rutor: [number, number] | null; fps: number | null; antal: number | null;
  efterarbete: {namn: string; version: number} | null; bundenTill: {fore?: string; efter?: string} | null; omdome: number[] | null;
  skuren: string | null; snitt: string | null; utanKort: string | null; saknas: 'efterarbete' | 'snitt' | null;
};
/**
 * En sekvens som Karta visar den (lagret/filmregister.ts Sekvens): hans förval, varianterna, de bortvalda och de oklassade som
 * rader, och spelas, id för klippet som spelas (hans förval eller det automatiska, som också står bland sina rader).
 */
export type SekvensRad = Omit<Sekvens, 'forval' | 'varianter' | 'bort' | 'oklassade' | 'spelas'> & {forval: KlippRad | null; varianter: KlippRad[]; bort: KlippRad[]; oklassade: KlippRad[]; spelas: string | null};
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

/**
 * En rörelse i hans ord, som Karta (Rundan) och Dockan skriver ett steg: delens namn när rörelsen spelas ensam
 * (dockan/editor/rorelse.ts sekvens: "Väntan 2: Danilo", "Byt viloställning"), med källan efter där namnet inte redan säger
 * den: Danilo eller Frasse ur rörelsens märke eller lyft, och egen för en rörelse vi har byggt själva ("Ur vilan till skon:
 * egen"). namn: filens namn utan .json; null när rörelsen inte går att spela.
 */
export function rorelsensNamn(namn: string, rorelse: Motion): string | null {
  let ord: string | undefined;
  try { ord = sekvens([{namn, rorelse}]).delar[0]?.namn; } catch { return null; }
  if (!ord) return null;
  const dealer = rorelse.made?.kalla?.dealer;
  const kalla = rorelse.marke?.kalla?.split(',')[0].trim() || (dealer ? dealer.charAt(0).toUpperCase() + dealer.slice(1) : null)
    || (typeof rorelse.made?.egen === 'string' ? 'egen' : null);
  return kalla && !ord.endsWith(`: ${kalla}`) ? `${ord}: ${kalla}` : ord;
}
/** En rörelsefils namn i registret (lagret/filmregister.ts RORELSE): bara ett sådant läses. */
const RORELSE = /^lyft-[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Rörelsernas namn per fil, så länge filen är densamma (tid och storlek): en rörelse namnges en gång, inte vid varje läsning. */
const NAMNEN = new Map<string, {stampel: string; namn: Promise<string | null>}>();
/** Namnet på rörelsefilen dockan/rorelser/<rorelse>.json under rot (rorelsensNamn); null när den inte finns eller inte går att läsa. */
async function rorelsefilensNamn(rorelse: string, rot: string): Promise<string | null> {
  if (!RORELSE.test(rorelse)) return null;
  const fil = path.join(rot, KALLOR.data, `${rorelse}.json`), s = await stat(fil).catch(() => null);
  if (!s?.isFile()) return null;
  const stampel = `${s.mtimeMs} ${s.size}`, har = NAMNEN.get(fil);
  if (har?.stampel === stampel) return har.namn;
  const namn = readFile(fil, 'utf8').then(t => rorelsensNamn(rorelse, JSON.parse(t) as Motion), () => null).catch(() => null);
  NAMNEN.set(fil, {stampel, namn});
  return namn;
}

/** Originalen som har ett namn i ord (filmen/VIKTOR.md säger vad varje film är); en runda och markerna namnges av sitt id nedan. */
const FILMERNA: Readonly<Record<string, string>> = {
  beslut: 'spelarbesluten och insamlingen', insats: 'insatserna och öppningsgiven', pekfinger: 'pekningarna med pekfingret',
  'tva-givar': 'de två givarna', 'vila-vantan-1': 'väntan i vilan',
};
/**
 * Ett original i hans ord, utan id: runda16-3 är "rundan med 16 kort, del 3"; en runda vars delar heter efter dockans rutor
 * (runda56-1191-1741) numreras i den ordning de börjar bland registrets original med samma början ("rundan med 56 kort, del
 * 2"); marker-p1-p4 är "markerna till plats 1–4"; de andra står i FILMERNA, och ett okänt original är "film n", dess plats
 * bland registrets original. originalen: registrets original i dess ordning. null för ett id som inte är ett av dem.
 */
export function originaletsNamn(id: string, originalen: readonly string[]): string | null {
  const del = /^runda(\d+)-(\d+)$/.exec(id);
  if (del) return `rundan med ${del[1]} kort, del ${Number(del[2])}`;
  const fran = /^runda(\d+)-(\d+)-\d+$/.exec(id);
  if (fran) {
    const borjar = (x: string) => Number(new RegExp(`^runda${fran[1]}-(\\d+)-\\d+$`).exec(x)?.[1] ?? NaN);
    return `rundan med ${fran[1]} kort, del ${[...new Set([...originalen, id])].filter(x => borjar(x) <= Number(fran[2])).length}`;
  }
  const marker = /^marker-p([1-7])-p([1-7])$/.exec(id);
  if (marker) return `markerna till plats ${marker[1]}–${marker[2]}`;
  if (Object.hasOwn(FILMERNA, id)) return FILMERNA[id];
  const i = originalen.indexOf(id);
  return i < 0 ? null : `film ${i + 1}`;
}

/**
 * Ett klipp ur läsaren som en rad i Karta; ett fält som inte har sin form (ett register som inte håller) blir null. adress:
 * en skuren fils adress, när den ligger där; namn: rörelsernas namn i ord; ur: originalens namn i ord.
 */
function klippRad(k: KlippNu, adress: (namn: string) => string | null, namn: ReadonlyMap<string, string | null>, ur: ReadonlyMap<string, string | null>): KlippRad {
  const r = k.rutor, rutor: [number, number] | null = Array.isArray(r) && r.length === 2 && heltal(r[0]) && heltal(r[1]) && r[0] < r[1] ? [r[0], r[1]] : null;
  const e = k.efterarbete, efterarbete = e && typeof e.namn === 'string' && heltal(e.version) ? {namn: e.namn, version: e.version} : null;
  const b = k.bundenTill && typeof k.bundenTill === 'object' ? k.bundenTill : null;
  const bundenTill = b && (typeof b.fore === 'string' || typeof b.efter === 'string')
    ? {...(typeof b.fore === 'string' ? {fore: b.fore} : {}), ...(typeof b.efter === 'string' ? {efter: b.efter} : {})} : null;
  // Filens namn som klippningen ger det: radens efterarbete efter snittet, med verktygets ändelse (mp4 tills verktyget finns).
  const verktyg = efterarbete && Object.hasOwn(EFTERARBETEN, efterarbete.namn) ? EFTERARBETEN[efterarbete.namn] : null;
  const andelse = verktyg?.andelse ?? 'mp4';
  const id = typeof k.id === 'string' ? k.id : null, rorelse = typeof k.rorelse === 'string' ? k.rorelse : null;
  const original = typeof k.original === 'string' ? k.original : null;
  const skuren = id ? adress(filnamn(id, efterarbete ? [efterarbete] : [], andelse)) : null;
  // Klippet utan de liggande korten, som klippningen namnger det: radens efterarbete och sedan kortborttagningen.
  const tasBort = EFTERARBETEN['utan-liggande-kort'];
  const utanKort = id && tasBort && liggandeKortTasBort(k)
    ? adress(filnamn(id, [...(efterarbete ? [efterarbete] : []), {namn: 'utan-liggande-kort', version: tasBort.version}], tasBort.andelse)) : null;
  return {
    id: String(k.id), namn: typeof k.namn === 'string' && k.namn ? k.namn : null, kalla: k.kalla === 'danilo' || k.kalla === 'frasse' ? k.kalla : null,
    val: k.val === 'forval' || k.val === 'variant' || k.val === 'bort' ? k.val : null, aktuell: k.aktuell === true,
    rorelse, rorelsensNamn: rorelse ? namn.get(rorelse) ?? null : null, original, ur: original ? ur.get(original) ?? null : null, rutor,
    fps: typeof k.fps === 'number' && k.fps > 0 ? k.fps : null, antal: rutor ? rutor[1] - rutor[0] + 1 : null,
    efterarbete, bundenTill, omdome: Array.isArray(k.omdome) ? k.omdome.filter(n => heltal(n)) : null,
    skuren, snitt: id ? adress(filnamn(id)) : null, utanKort,
    saknas: skuren ? null : efterarbete && verktyg?.version !== efterarbete.version ? 'efterarbete' : 'snitt',
  };
}

/**
 * De klipp i registret vars utskurna fil finns i dagens version (filmen/klipp.ts laget i varianten utskuren: varje steg som
 * EFTERARBETEN gör det i dag, med en nyckel som säger radens original, rutor och bildtakt), för det automatiska förvalet.
 */
async function utskurnaIdag(person: string, kamera: string, ider: readonly string[], rot: string): Promise<Set<string>> {
  return new Set((await laget(person, kamera, ider, {variant: 'utskuren', rot}).catch(() => [])).filter(l => l.fardig).map(l => l.id));
}

/** Registret för en person och en kamera som Karta visar det (lasFilmregister, sekvenser), läst under rot. */
export async function filmregistret(person: string, kamera: string, rot = process.cwd()): Promise<Filmregistret> {
  const [r, filer] = await Promise.all([lasFilmregister(person, kamera, rot), skurnaFiler(rot, person, kamera)]);
  // En adress som servern lämnar ut (adresser.ts staticFile, formen KLIPP_FILE), och bara när filen ligger där.
  const adress = (namn: string) => { const a = `/${KLIPP_ROOT}/${person}/${kamera}/${namn}`; return filer.has(namn) && staticFile(a) ? a : null; };
  const klipp = r.rader.filter((x): x is KlippNu => x.slag === 'klipp');
  const rorelser = [...new Set(klipp.map(k => k.rorelse).filter((x): x is string => typeof x === 'string'))];
  const namn = new Map(await Promise.all(rorelser.map(async x => [x, await rorelsefilensNamn(x, rot)] as const)));
  const originalen = r.rader.filter(x => x.slag === 'original' && typeof x.id === 'string').map(x => x.id);
  const ur = new Map(originalen.map(id => [id, originaletsNamn(id, originalen)]));
  const rad = (k: KlippNu) => klippRad(k, adress, namn, ur);
  const utskurna = await utskurnaIdag(person, kamera, klipp.map(k => k.id), rot);
  return {person, kamera, fil: r.fil, fel: r.fel,
    sekvenser: sekvenser<KlippNu>(r.rader, {utskurna}).map(s => ({sekvens: s.sekvens, skrivs: s.skrivs, kalla: s.kalla, klass: s.klass, eget: s.eget, forval: s.forval && rad(s.forval),
      varianter: s.varianter.map(rad), bort: s.bort.map(rad), oklassade: s.oklassade.map(rad), spelas: s.spelas?.id ?? null, automatiskt: s.automatiskt, osakert: s.osakert}))};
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
