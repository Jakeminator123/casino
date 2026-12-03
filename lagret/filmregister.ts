// Filmregistret: ett register per person och kamera över filmerna av personen, filmen/bibliotek/<person>/<kamera>.json
// (i Git; personen och kameran som personen/korningar/ och klippens kamera heter dem: viktor-berg, plats4). En rad pekar på
// filen där den ligger i dag. Tre slags rader, en rad per textrad i filen:
//   original   en betald film från Runway: filen och dess sha256 (fil pekas om när originalet flyttas till
//              filmen/bibliotek/<person>/<kamera>/, och sha256 prövar flytten), liggarens order och krediterna,
//              dockinspelningen och tagningen den gjordes efter (receptet), bildtakten, filmens klass (modell, hojd,
//              styrd: vilken modell, hur många bildpunkter hög, och om dockans film styrde) och hans omdöme (nummer i
//              domen/anteckningar.json).
//   klipp      en bit av ett original: hur den skrivs i rörelseschemat (GIV A2M>A3P4C1), platsen, källan där ett ankare
//              är ett per källa, riktningen för marker, korten (i bilden eller som lager) och då bordet vid första och
//              sista rutan, originalets rutor och dockans rutor i tagningen, rörelsefilen och dess märke när filmen
//              gjordes, grannen när skarven bara håller mot just den (bundenTill), efterarbetet när klippet är mer än ett
//              snitt, och hans omdöme. Klippet skärs ur originalet efter raden (original, rutor, fps, efterarbete) och är
//              ingen källa: fältet fil säger bara var en färdig skuren fil råkar ligga i dag, och får saknas.
//   ankarbild  en betald bild för ett ankare: filen, dess sha256, order, krediter och bordets läge i bilden, och när
//              personen/ny_dealer.py sparade den (--till-biblioteket) dockans ruta som bilden gjordes efter (docka, en fil
//              bredvid) och grundminen den gjordes med (min): en beställning tar bilden när dockans ruta i ankaret är densamma.
// Hans val står på klippraden (val): förvalet är klippet som spelas för sin sekvens, en variant är en alternativ tagning
// av samma sekvens som han har sparat, och bort är ett klipp han har valt bort: det spelas aldrig, men raden med dess
// rutor står kvar och valet går att ångra (Jakob 2026-12-02). Ingen städning tar ett förval eller en variant; ett klipp utan
// val är oklassat. Sekvensen är hur klippet skrivs, källan där ett ankare är ett per källa, det i filmen som skrivningen inte
// säger, och filmens klass (sekvensAv): kort som bara ligger på bordet hör inte dit när efterarbetet tar bort dem, och en film
// av en annan modell, upplösning eller metod (originalets modell, hojd och styrd: klassAv) är aldrig variant till ett klipp
// av en annan klass. Där han inte har valt något förval räknas ett automatiskt när registret läses (sekvenser: spelas,
// automatiskt, osakert), och skrivs aldrig i filen: registret har bara hans egna val (Jakob 2026-12-03: "varför kan inte alla
// de bra klippen och de senaste bra klippen från den senaste versionen automatiskt vara det som fyller alla slots").
// "Aktuell" lagras inte: läsaren räknar den ur radens märke mot dagens rörelsefil, som tagningarna räknar det
// (dockan/editor/tagning.ts inspelningsmarken, som är rorelsensMarke). Prövningen håller varje "skrivs" mot rörelseschemat
// (dockan/rorelsekatalog.json, begreppet skrivs), så att registret och schemat inte kan glida isär; den ger en lista fel i
// ord och kastar aldrig för en felaktig rad. Skrivaren skriver under lagrets lås (write-lock.ts), och texten skrivs hel
// eller inte alls. Kartan (karta.ts PEKARE) räknar det registret nämner som använt.
//
// Läsfunktionen för den som spelar klippen (Karta, en spelare):
//   lasFilmregister(person, kamera, rot?) -> {person, kamera, fil, rader, fel}, där varje klipp har aktuell: boolean, och
//   varje original och klipp hans bedömning ur domen/anteckningar.json (bedomning: bra, inte-bra eller null).
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {inspelningsmarken} from '../dockan/editor/tagning.ts';
import {osakerSokvag} from './karta.ts';
import {StoreError, readTextOrNull, replaceText, withLock} from './write-lock.ts';

/** Repots rot: mappen ovanför den här filens (lagret/). */
const CASINO = path.resolve(import.meta.dirname, '..');
/** Mappen med registren, från repots rot. */
export const BIBLIOTEK = 'filmen/bibliotek';
const KATALOG = 'dockan/rorelsekatalog.json', RORELSER = 'dockan/rorelser';
/** Hans anteckningar, som omdome numrerar (domen/verktyg/proof-notes-register.ts NOTES_FILE). */
const ANTECKNINGAR = 'domen/anteckningar.json';
/** En persons och en kameras namn: små bokstäver, siffror och bindestreck (viktor-berg, plats4). */
const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Registrets fil för en person och en kamera, från repots rot. */
export const registretsFil = (person: string, kamera: string): string => `${BIBLIOTEK}/${person}/${kamera}.json`;

// ---- formen ------------------------------------------------------------------------------------------------------
export type Kalla = 'danilo' | 'frasse';
/** En plats vid bordet: 1–7 för spelarna, D för dealern. */
export type Plats = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'D';
/**
 * Bordet i bilden vid klippets första eller sista ruta, som dockans scen: korten på filten (kortplatsernas namn, D.C1–P7.C7),
 * hur många dealern har i handen (också kortet som är på väg ut), hur många som ligger i slasken, de kort på filten som ligger
 * med ryggen upp, var stapeln med tre marker står (brickan eller P1–P7) när klippet flyttar marker, och bordslageOkant när
 * personfilmen visar något annat än dockans bord: talen är då dockans avsedda bord, och klippet spelas med sin granne
 * (bundenTill).
 */
export type Bord = {paFilten: string[]; iHanden: number; iSlasken: number; kortMedRyggUpp?: string[]; treMarker?: string; bordslageOkant?: true};
/**
 * modell och hojd säger filmens klass (klassAv): Runways modell-id som anropet skrev det (kling_4, klingO3_4k) och filmens
 * höjd i bildpunkter mätt ur filen (720, 1080, 2160). Klipp ur filmer av olika klass är aldrig varianter av varandra.
 * styrd säger hur filmen gjordes: dockans film styrde rörelsen (dockans-film), eller bara ankarbilderna (ankarbilder: ett
 * klipp ur en sådan film har ingen rörelsefil, inget märke och inga dockrutor). Den delar inte klassen: en vila ur enbart
 * ankarbilden är en variant bland de andra i samma modell och upplösning (Jakob 2026-12-03, nr 374–381: "Denna skulle jag
 * vilja ha som variant i VILA").
 */
export type Styrd = 'dockans-film' | 'ankarbilder';
export type Original = {slag: 'original'; id: string; fil: string; sha256: string; order: string; krediter: number; dockinspelning?: string; tagning?: string; fps: number;
  modell?: string; hojd?: number; styrd?: Styrd; omdome?: number[]};
/**
 * Ett klipp. rutor: första och sista rutan i originalet (båda ingår; två klipp i följd delar skarvrutan). dockrutor: samma
 * i uppspelningen av originalets tagning, i dockfps. bild: sha256 av originalets avkodade ruta vid rutor[0] och rutor[1]
 * (yuv420p, som ffmpeg -pix_fmt yuv420p -f rawvideo avkodar den). bundenTill: klippet som måste spelas före (fore) eller
 * efter (efter) det här, där skarven bara håller mot just det. efterarbete: det som gjordes med originalets rutor utöver
 * snittet, vid namn och version (tom-slask: slasken hålls tom tills bunten landar). fil: en färdig skuren fil, om en finns.
 * val: hans val för klippet i dess sekvens, förvalet (det som spelas; högst ett per sekvens) eller en variant (en alternativ
 * tagning som sparas); utelämnat för ett oklassat klipp. namn: hans eget namn på klippet ("tveksam"), när han har gett det
 * ett. dockrutor, dockfps, rorelse och marke står för ett klipp ur en film som dockans film styrde, och aldrig för ett ur
 * en film gjord ur enbart ankarbilder (originalets styrd): där finns ingen rörelse att vara gjord efter.
 */
export type KlippVal = 'forval' | 'variant' | 'bort';
export type Klipp = {
  slag: 'klipp'; id: string; namn?: string; skrivs: string; plats?: Plats; kalla?: Kalla; riktning?: 'ut' | 'in';
  korten: 'i bilden' | 'lager'; fore?: Bord; efter?: Bord;
  original: string; rutor: [number, number]; fps: number; dockrutor?: [number, number]; dockfps?: number; rorelse?: string; marke?: string;
  bild?: [string, string]; bundenTill?: {fore?: string; efter?: string}; efterarbete?: {namn: string; version: number}; val?: KlippVal; omdome?: number[]; fil?: string;
};
/**
 * En ankarbild. docka: dockans ruta i ankaret som bilden gjordes efter (en fil i biblioteket bredvid bilden); en beställning
 * (personen/ny_dealer.py) tar bilden bara när dockans ruta i ankaret är samma bild nu, så att en ombyggd docka får nya
 * ankarbilder. min: grundminen bilden gjordes med, vid namn (ny_dealer.py GRUNDMIN; en rad utan den är allvarlig).
 */
export type Ankarbild = {slag: 'ankarbild'; id: string; ankare: string; fil: string; sha256: string; order: string; krediter: number; bord: Bord; docka?: string; min?: string; omdome?: number[]};
export type Rad = Original | Klipp | Ankarbild;
export type Register = {rader: Rad[]};

/**
 * Filmens klass i ord, eller null när originalet inte säger båda: "kling_4 · 720p". Klassen håller isär det som inte får
 * blandas (Jakob 2026-12-03: "viktigt att vi skapar som olika segment så att inte en 4K-film hamnar bland godkända typ
 * varianter för motsvarande klipp. Så upplösning och andra saker måste särskiljas", och till scenens chatt: "skilja på
 * t.ex. 4K-klipp och/eller om de är gjorda med en annan modell"). Hur filmen styrdes (styrd) delar den inte.
 */
export function klassAv(o: Pick<Original, 'modell' | 'hojd'> | null | undefined): string | null {
  if (!o || typeof o.modell !== 'string' || !Number.isInteger(o.hojd)) return null;
  return `${o.modell} · ${o.hojd}p`;
}
/** Klassen per original i registret (klassAv), för klippens sekvenser. */
export function klasserAv(rader: readonly {slag?: unknown; id?: unknown}[]): Map<string, string | null> {
  return new Map(rader.filter(r => r?.slag === 'original' && typeof r.id === 'string').map(r => [r.id as string, klassAv(r as unknown as Original)]));
}
/**
 * Om klippets liggande kort tas bort ur filmen av efterarbetet (filmen/klipp.ts EFTERARBETEN utan-liggande-kort frågar här):
 * korten är i bilden och rörelsen är inte insamlingen, vars utseende inte är bestämt. Kortregeln (Jakob 2026-12-02): ett
 * kort hör till filmen från att det ges tills handen har nått nästa ankare; därefter ritar spelet det.
 */
export const liggandeKortTasBort = (k: Pick<Klipp, 'korten'> & {rorelse?: string}): boolean => k.korten === 'i bilden' && !(k.rorelse ?? '').includes('kort-in');
/** Kortplatserna som skrivningens ankare nämner: A3P4C1 är P4.C1 och A3DC2 är D.C2. */
const kortISkrivs = (skrivs: string) => new Set([...skrivs.matchAll(/A3(P[1-7]|D)C([1-7])/g)].map(m => `${m[1]}.C${m[2]}`));
/** Det av bordet som hör till sekvensen: se sekvensAv. lagger: kort klippet lägger utöver dem skrivningen nämner; fore: hela bordet före, där de liggande korten är kvar i filmen. */
export type Eget = {lagger: string[]; slask: number; marker: string | null; fore: Bord | null};
export function egetAv(k: Pick<Klipp, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string}): Eget {
  const b = k.fore, tomt: Eget = {lagger: [], slask: 0, marker: null, fore: null};
  if (k.korten !== 'i bilden' || !b) return tomt;
  if (!liggandeKortTasBort(k)) return {...tomt, fore: b};
  const namnda = kortISkrivs(k.skrivs), fore = new Set(b.paFilten ?? []);
  return {lagger: (k.efter?.paFilten ?? []).filter(x => !fore.has(x) && !namnda.has(x)).sort(), slask: b.iSlasken > 0 ? b.iSlasken : 0, marker: b.treMarker ?? null, fore: null};
}
/**
 * Sekvensen ett klipp upptar: det som måste vara lika för att två klipp ska gå att byta mot varandra. Hur klippet skrivs,
 * källan där ett ankare är ett per källa (handbytet och dealerns första kort: Danilos väg till handbytet går inte att byta mot
 * Frasses, för klippet efter börjar i den ena handens ställning), det i filmen som skrivningen inte säger, och filmens klass
 * (klass: klassAv för klippets original).
 * - Korten som lager: skrivningen är allt.
 * - Korten i bilden och de liggande korten tas bort av efterarbetet (liggandeKortTasBort): korten som bara ligger där hör
 *   inte till sekvensen, för filmen spelas utan dem (Jakob 2026-12-03 om Klippen: klipp med hela bordets kort "kan väl inte
 *   bli varianter"; utan korten är de tagningar av samma rörelse). Kvar är det klippet själv visar: kort det lägger som
 *   skrivningen inte nämner (dealerns kort 3–7 skrivs alla GIV A2.3>A2.3), korten i slasken och var markerna står.
 * - Korten i bilden och kvar i filmen (insamlingen): hela bordet före, som förut.
 */
export function sekvensAv(k: Pick<Klipp, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string; kalla?: Kalla}, klass: string | null = null): string {
  const delar = [k.skrivs, ...(k.kalla ? [`källa ${k.kalla}`] : [])], e = egetAv(k), b = e.fore;
  if (b) delar.push([...(b.paFilten ?? [])].sort().join(' '), `hand ${b.iHanden}`, `slask ${b.iSlasken}`, ...(b.kortMedRyggUpp?.length ? [`rygg ${[...b.kortMedRyggUpp].sort().join(' ')}`] : []), ...(b.treMarker ? [`marker ${b.treMarker}`] : []));
  else delar.push(...(e.lagger.length ? [`lägger ${e.lagger.join(' ')}`] : []), ...(e.slask ? [`slask ${e.slask}`] : []), ...(e.marker ? [`marker ${e.marker}`] : []));
  if (klass) delar.push(`klass ${klass}`);
  return delar.join(' | ');
}
/** Hans bedömning av en film eller ett klipp, ur hans anteckningar (domen/anteckningar.json): Bra eller Inte bra. */
export type Bedomning = 'bra' | 'inte-bra';
/** Hans anteckningar per nummer, som omdome nämner dem: valet (Bra, Inte bra eller inget) och när han sa det. */
export type Anteckningar = ReadonlyMap<number, {choice: Bedomning | null; at: string}>;
/**
 * Hans bedömning bland anteckningarna en rad nämner (omdome): det senaste han har sagt med ett val, Bra eller Inte bra; null
 * när ingen av dem har något val (en text utan val är ingen bedömning).
 */
export function bedomningAv(omdome: unknown, anteckningar: Anteckningar): Bedomning | null {
  let senast: {choice: Bedomning; at: string; id: number} | null = null;
  for (const id of Array.isArray(omdome) ? omdome : []) {
    const a = anteckningar.get(id);
    if (a?.choice && (!senast || a.at > senast.at || (a.at === senast.at && id > senast.id))) senast = {choice: a.choice, at: a.at, id};
  }
  return senast?.choice ?? null;
}

/**
 * Klippen i en sekvens: förvalet han har valt (forval), varianterna (alternativa tagningar han har sparat), de han har valt
 * bort (spelas aldrig; raden står kvar) och de oklassade. klass: filmens klass (klassAv), null när originalen inte säger den;
 * kalla: källan där ett ankare är ett per källa, annars null. eget: det av bordet som hör till sekvensen (egetAv), för den som
 * ska säga det i ord.
 * spelas: klippet som spelas för sekvensen, hans förval eller annars det automatiska (forvalsordning: den bästa tagningen bland
 * varianterna och de oklassade); null när han har valt bort alla. automatiskt: spelas är räknat, inte hans. osakert: det
 * automatiska förvalet är lika bra efter reglerna som en annan tagning, så att valet egentligen är hans.
 */
export type Sekvens<T extends Klipp = Klipp> = {sekvens: string; skrivs: string; kalla: Kalla | null; klass: string | null; eget: Eget; forval: T | null; varianter: T[]; bort: T[]; oklassade: T[];
  spelas: T | null; automatiskt: boolean; osakert: boolean};
/**
 * Det sekvenser behöver utöver raderna: utskurna, id för de klipp vars utskurna fil finns i dagens version (filmen/klipp.ts
 * EFTERARBETEN, i filmen/klipp/<person>/<kamera>/), när den som frågar vet det. Filernas läge är diskens: sekvenser läser ingen
 * disk, och utan det är den regeln lika för alla.
 */
export type SekvensVal = {utskurna?: ReadonlySet<string>};
/** Det en tagning har med sig in i forvalsordning: aktuell och bedomning som läsaren ger dem (lasFilmregister). */
type Tagning = Klipp & {aktuell?: unknown; bedomning?: unknown};
/**
 * Det automatiska förvalets ordning för en sekvens tagningar, den bästa först. Reglerna i tur och ordning (Jakob 2026-12-03:
 * "de bra klippen och de senaste bra klippen från den senaste versionen"):
 * 1. en tagning han har sagt Inte bra om står sist: klippets egen bedömning, annars originalets (bedomningAv). Den döljs inte;
 *    bara hans Bort tar ett klipp ur spel;
 * 2. gjord efter dagens rörelse (aktuell);
 * 3. hans Bra, på klippet eller annars på originalet;
 * 4. det nyaste originalet: originalen står i registret i den ordning de kom in, och de som gjordes efter samma dockinspelning
 *    (tagning: delarna av en runda) är lika nya;
 * 5. den utskurna filen finns i dagens version (val.utskurna).
 * nyckel: talen reglerna ger en tagning, att jämföra (större är bättre); lika efter alla står i registrets ordning.
 */
export function forvalsordning(rader: readonly {slag?: unknown; id?: unknown}[], val: SekvensVal = {}): {nyckel: (k: Tagning) => number[]; ordna: <T extends Tagning>(k: readonly T[]) => T[]} {
  const original = rader.filter(r => r?.slag === 'original') as unknown as (Original & {bedomning?: unknown})[];
  const sistMed = new Map<string, number>();
  original.forEach((o, i) => { if (typeof o.tagning === 'string') sistMed.set(o.tagning, i); });
  const nyhet = new Map(original.map((o, i) => [o.id, typeof o.tagning === 'string' ? sistMed.get(o.tagning)! : i]));
  const ordet = (x: unknown): Bedomning | null => (x === 'bra' || x === 'inte-bra' ? x : null);
  const orgBedomning = new Map(original.map(o => [o.id, ordet(o.bedomning)]));
  const plats = new Map(rader.map((r, i) => [r, i]));
  const nyckel = (k: Tagning): number[] => {
    const b = ordet(k.bedomning) ?? orgBedomning.get(k.original) ?? null;
    return [b === 'inte-bra' ? 0 : 1, k.aktuell === true ? 1 : 0, b === 'bra' ? 1 : 0, nyhet.get(k.original) ?? -1, val.utskurna?.has(k.id) ? 1 : 0];
  };
  const jamfor = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i]; return 0; };
  return {nyckel, ordna: <T extends Tagning>(ks: readonly T[]) => ks.map(k => ({k, n: nyckel(k)}))
    .sort((a, b) => jamfor(a.n, b.n) || (plats.get(a.k) ?? 0) - (plats.get(b.k) ?? 0)).map(x => x.k)};
}
/**
 * Registrets klipp per sekvens, i den ordning sekvenserna först står i registret, med det som spelas: hans förval, annars det
 * automatiska (forvalsordning), som aldrig är ett klipp han har valt bort. Ren: läser ingen disk; filernas läge kommer i val.
 */
export function sekvenser<T extends Klipp>(rader: readonly (T | Original | Ankarbild)[], val: SekvensVal = {}): Sekvens<T>[] {
  const per = new Map<string, Sekvens<T>>(), klasser = klasserAv(rader);
  for (const r of rader) {
    if (r.slag !== 'klipp') continue;
    const k = r as T, klass = klasser.get(k.original) ?? null, nyckel = sekvensAv(k, klass);
    const s = per.get(nyckel) ?? {sekvens: nyckel, skrivs: k.skrivs, kalla: k.kalla ?? null, klass, eget: egetAv(k), forval: null, varianter: [], bort: [], oklassade: [], spelas: null, automatiskt: false, osakert: false};
    if (k.val === 'forval' && !s.forval) s.forval = k; else if (k.val === 'variant' || k.val === 'forval') s.varianter.push(k); else if (k.val === 'bort') s.bort.push(k); else s.oklassade.push(k);
    per.set(nyckel, s);
  }
  const ordning = forvalsordning(rader, val);
  for (const s of per.values()) {
    if (s.forval) { s.spelas = s.forval; continue; }
    const [forst, andra] = ordning.ordna([...s.varianter, ...s.oklassade]);
    s.spelas = forst ?? null; s.automatiskt = !!forst;
    s.osakert = !!andra && ordning.nyckel(forst).join() === ordning.nyckel(andra).join();
  }
  return [...per.values()];
}

/** Fälten för varje slags rad, i den ordning de skrivs; inga andra får stå där. */
const FALT: Record<Rad['slag'], readonly string[]> = {
  original: ['slag', 'id', 'fil', 'sha256', 'order', 'krediter', 'dockinspelning', 'tagning', 'fps', 'modell', 'hojd', 'styrd', 'omdome'],
  klipp: ['slag', 'id', 'namn', 'skrivs', 'plats', 'kalla', 'riktning', 'korten', 'fore', 'efter', 'original', 'rutor', 'fps', 'dockrutor', 'dockfps',
    'rorelse', 'marke', 'bild', 'bundenTill', 'efterarbete', 'val', 'omdome', 'fil'],
  ankarbild: ['slag', 'id', 'ankare', 'fil', 'sha256', 'order', 'krediter', 'bord', 'docka', 'min', 'omdome'],
};
const BORDETS = ['paFilten', 'iHanden', 'iSlasken', 'kortMedRyggUpp', 'treMarker', 'bordslageOkant'];
const ordnad = <T extends object>(x: T, falt: readonly string[]): T =>
  Object.fromEntries(falt.filter(f => (x as Record<string, unknown>)[f] !== undefined).map(f => [f, (x as Record<string, unknown>)[f]])) as T;
/** Registret som text: en rad per registerrad, fälten i formens ordning. */
export function somText(r: Register): string {
  const rader = r.rader.map(x => {
    const o = ordnad(x, Object.hasOwn(FALT, x.slag) ? FALT[x.slag] : Object.keys(x)) as Record<string, unknown>;
    for (const f of ['fore', 'efter', 'bord']) if (o[f] && typeof o[f] === 'object') o[f] = ordnad(o[f] as object, BORDETS);
    return JSON.stringify(o);
  });
  return `{"rader": [\n${rader.join(',\n')}\n]}\n`;
}

// ---- rörelseschemat ----------------------------------------------------------------------------------------------
/** Det prövningen behöver ur rörelseschemat: stadierna, ankarena och varje rörelses former (skrivs) och filer (lyfta). */
export type Katalog = {stadier: string[]; ankare: string[]; rorelser: {id: string; skrivs: string[]; lyfta: string[]}[]};
/** Katalogen ur schemats JSON. */
export function katalogAv(json: unknown): Katalog {
  const j = (json ?? {}) as {stadier?: {id?: unknown}[]; ankare?: {id?: unknown}[]; rorelser?: {id?: unknown; skrivs?: unknown; lyfta?: unknown}[]};
  const ider = (x: {id?: unknown}[] | undefined) => (Array.isArray(x) ? x : []).map(s => s?.id).filter((s): s is string => typeof s === 'string');
  return {stadier: ider(j.stadier), ankare: ider(j.ankare),
    rorelser: (Array.isArray(j.rorelser) ? j.rorelser : []).filter(r => typeof r?.id === 'string').map(r => ({id: r.id as string,
      skrivs: typeof r.skrivs === 'string' ? r.skrivs.split(',').map(s => s.trim()).filter(Boolean) : [],
      lyfta: Array.isArray(r.lyfta) ? r.lyfta.filter((f): f is string => typeof f === 'string') : []}))};
}
/** Rörelseschemat i repot. */
export async function lasKatalog(rot = CASINO): Promise<Katalog> {
  return katalogAv(JSON.parse(await readFile(path.join(rot, KATALOG), 'utf8')));
}

/** Ett klipps skrivning i delar: STADIUM [Pn] [ut|in] ANKARE>ANKARE[>ANKARE…]. */
export type Skrivet = {stadium: string; plats: number | null; riktning: 'ut' | 'in' | null; ankare: string[]};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** En skrivning i delar, eller null när den inte har formen (stadiet ett av schemats; två har mellanslag i namnet). */
export function lasSkrivs(skrivs: string, stadier: readonly string[]): Skrivet | null {
  if (!stadier.length) return null;
  const s = [...stadier].sort((a, b) => b.length - a.length).map(esc).join('|');
  const m = new RegExp(`^(${s}) (?:P([1-7]) )?(?:(ut|in) )?([^ >]+(?:>[^ >]+)+)$`).exec(skrivs);
  return m ? {stadium: m[1], plats: m[2] ? Number(m[2]) : null, riktning: (m[3] as 'ut' | 'in' | undefined) ?? null, ankare: m[4].split('>')} : null;
}
/** Ett ankare i schemat som mönster: n är platsen 1–7 och m kortet 1–7 (A3PnCm är A3P4C1). */
const ankarMonster = (id: string) => esc(id).replace('Pn', 'P[1-7]').replace('Cm', 'C[1-7]');
/** En form ur schemat som mönster: samma n och samma m överallt i formen (TILLBAKA A3PnCm>A3PnCm är samma kort). */
function formMonster(form: string): RegExp {
  let n = false, m = false;
  const ut = esc(form).replace(/Pn|Cm/g, t => t === 'Pn' ? (n ? 'P\\k<n>' : (n = true, 'P(?<n>[1-7])')) : (m ? 'C\\k<m>' : (m = true, 'C(?<m>[1-7])')));
  return new RegExp(`^${ut}$`);
}
/** Ankarena där ett klipp går ihop bara med ett klipp från samma källa: handbytet, och dealerns första kort (rorelsekatalog.json ankare). */
const PER_KALLA = /^(?:A2M|A3DC1)$/;
/** Platsen en skrivning säger: Pn efter stadiet, annars det sista ankaret som är vid en plats (A3P4C1, A3DC2, A4P6, A4D). */
export function platsAv(s: Skrivet): Plats | null {
  if (s.plats !== null) return s.plats as Plats;
  for (const a of [...s.ankare].reverse()) {
    const p = /^A[34]P([1-7])(?:C[1-7])?$/.exec(a); if (p) return Number(p[1]) as Plats;
    if (/^A3DC[1-7]$|^A4D$/.test(a)) return 'D';
  }
  return null;
}

/**
 * En form ur schemat: rörelserna den hör till (två när den är två former efter varandra), huvudet före ankarena
 * ("SPELARENS TUR Pn "), ankarena som schemat skriver dem och hela formen som mönster.
 */
type Form = {rorelser: string[]; stadium: string; plats: boolean; riktning: 'ut' | 'in' | null; huvud: string; ankare: string[]; monster: RegExp};
type Former = {ar: (a: string) => boolean; klippunkt: (a: string) => boolean; former: Form[]; filer: Map<string, Set<string>>};
/** Schemats former och ankare, en gång per prövning. */
function formerAv(k: Katalog): Former {
  const ankare = k.ankare.map(a => ({id: a, re: new RegExp(`^${ankarMonster(a)}$`)}));
  const stadier = [...k.stadier].sort((a, b) => b.length - a.length).map(esc).join('|');
  const delar = new RegExp(`^((${stadier}) (?:(Pn) )?(?:(ut|in) )?)([^ ]+)$`);
  const egna = k.rorelser.flatMap(r => r.skrivs.flatMap((form): Form[] => {
    const m = stadier ? delar.exec(form) : null;
    return m ? [{rorelser: [r.id], stadium: m[2], plats: !!m[3], riktning: (m[4] as 'ut' | 'in' | undefined) ?? null, huvud: m[1], ankare: m[5].split('>'), monster: formMonster(form)}] : [];
  }));
  const filer = new Map<string, Set<string>>();
  for (const r of k.rorelser) for (const f of r.lyfta) filer.set(f, (filer.get(f) ?? new Set()).add(r.id));
  // En fil som schemat har under två rörelser är båda (given och vägen hem i samma fil): ett klipp av hela filen skrivs som
  // de två formerna efter varandra, där den förras sista ankare är den senares första, med den förras stadium och ankaret
  // emellan (GIV A2M>A3P4C1>A2.3).
  const par = new Set([...filer.values()].filter(s => s.size > 1).flatMap(s => [...s].flatMap(a => [...s].filter(b => b !== a).map(b => `${a}\n${b}`))));
  const kedjor = egna.flatMap(a => egna.filter(b => par.has(`${a.rorelser[0]}\n${b.rorelser[0]}`) && !b.plats && !b.riktning && a.ankare.at(-1) === b.ankare[0])
    .map((b): Form => ({...a, rorelser: [a.rorelser[0], b.rorelser[0]], ankare: [...a.ankare, ...b.ankare.slice(1)], monster: formMonster(a.huvud + [...a.ankare, ...b.ankare.slice(1)].join('>'))})));
  const former = [...egna, ...kedjor];
  // Ett ankare som ingen form går genom är en klippunkt (A4D och A4Pn i insamlingen): ett klipp får börja och sluta där.
  const iNagonForm = new Set(egna.flatMap(f => f.ankare));
  const punkter = ankare.filter(a => !iNagonForm.has(a.id));
  return {ar: a => ankare.some(x => x.re.test(a)), klippunkt: a => punkter.some(x => x.re.test(a)), former, filer};
}
/**
 * Om skrivningen är en form i schemat (eller två efter varandra, för en fil som schemat har under båda rörelserna), eller en
 * bit av en där den delas vid klippunkter: AVSLUT A1>A4D är början av AVSLUT A1>A1S, AVSLUT A4P6>A4P7 en bit mitt i.
 * Ankarena som inte är klippunkter ska då stå i formens ordning, och en bit som börjar eller slutar i en klippunkt ligger
 * inne i formen, inte före dess första eller efter dess sista ankare. rorelser: de rörelser i schemat som har klippets
 * rörelsefil i sina lyfta (med grunddockans namn), annars alla.
 */
function iSchemat(skrivs: string, s: Skrivet, f: Former, rorelser: Set<string> | null): boolean {
  const kandidater = f.former.filter(x => rorelser ? x.rorelser.every(r => rorelser.has(r)) : x.rorelser.length === 1);
  if (kandidater.some(x => x.monster.test(skrivs))) return true;
  if (!s.ankare.some(f.klippunkt)) return false;
  const inre = s.ankare.filter(a => !f.klippunkt(a)), forstPunkt = f.klippunkt(s.ankare[0]), sistPunkt = f.klippunkt(s.ankare.at(-1)!);
  const huvud = `${s.stadium} ${s.plats !== null ? `P${s.plats} ` : ''}${s.riktning ? `${s.riktning} ` : ''}`;
  return kandidater.some(x => {
    if (x.stadium !== s.stadium || x.plats !== (s.plats !== null) || x.riktning !== s.riktning) return false;
    if (!inre.length) return true;
    for (let i = 0; i + inre.length <= x.ankare.length; i++) {
      const j = i + inre.length - 1;
      if ((forstPunkt && i === 0) || (sistPunkt && j === x.ankare.length - 1)) continue;
      if (formMonster(x.huvud + x.ankare.slice(i, j + 1).join('>')).test(huvud + inre.join('>'))) return true;
    }
    return false;
  });
}

/** Rörelserna i schemat som har en dockas rörelsefil i sina lyfta (lyft-viktor-p4-danilo är grunddockans lyft-grund-p4-danilo), eller null. */
const schematsRorelser = (f: Former, rorelse: string | null) => rorelse ? f.filer.get(rorelse.replace(/^lyft-[a-z0-9]+-/, 'lyft-grund-')) ?? null : null;
function skrivsFelI(f: Former, katalog: Katalog, skrivs: unknown, rorelse: string | null): string | null {
  const s = typeof skrivs === 'string' ? lasSkrivs(skrivs, katalog.stadier) : null;
  if (!s) return `skrivs ”${String(skrivs)}” har inte formen STADIUM [Pn] [ut|in] ANKARE>ANKARE med ett av schemats stadier`;
  const okanda = s.ankare.filter(a => !f.ar(a));
  if (okanda.length) return `ankaret ${okanda.join(', ')} i ”${skrivs}” finns inte i rörelseschemat`;
  const rorelser = schematsRorelser(f, rorelse);
  return iSchemat(skrivs as string, s, f, rorelser) ? null : `”${skrivs}” finns inte i rörelseschemat${rorelser ? ` för ${rorelse} (${[...rorelser].join(', ')})` : ''}`;
}
/**
 * Varför en skrivning inte står i rörelseschemat, eller null när den gör det: formen, stadiet, varje ankare, och att den är
 * en av formerna (eller en bit av en vid klippunkterna) för de rörelser i schemat som har klippets rörelsefil.
 */
export const skrivsFel = (skrivs: string, rorelse: string | null, katalog: Katalog): string | null => skrivsFelI(formerAv(katalog), katalog, skrivs, rorelse);

// ---- prövningen ----------------------------------------------------------------------------------------------------
type Json = Record<string, unknown>;
const sak = (x: unknown): x is Json => !!x && typeof x === 'object' && !Array.isArray(x);
const heltal = (x: unknown, minst = 0): x is number => Number.isInteger(x) && (x as number) >= minst;
const SHA = /^[0-9a-f]{64}$/, MARKE = /^[0-9a-f]{14}$/, KORT = /^(?:D|P[1-7])\.C[1-7]$/, ID = /^[a-z0-9][a-z0-9.\-]*(?:\/[a-z0-9][a-z0-9.\-]*)?$/;
const RORELSE = /^lyft-[a-z0-9]+(?:-[a-z0-9]+)*$/, EFTERARBETE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/, MODELL = /^[A-Za-z0-9][A-Za-z0-9_.\-]*$/;
/** Varför en sökväg inte kan stå i registret, eller null: från repots rot, aldrig ur livebordets film eller hans foton. */
function stigFel(v: unknown): string | null {
  if (typeof v !== 'string') return 'ingen sökväg';
  const fel = osakerSokvag(v); if (fel) return fel.replace(/\.$/, '').toLowerCase();
  if (v.startsWith('live-bj/') || v.split('/').includes('private')) return 'film och bilder av riktiga människor står aldrig i registret';
  return null;
}
function bordetsFel(b: unknown, vad: string): string[] {
  if (!sak(b)) return [`${vad} saknas eller är ingen sak`];
  const fel: string[] = [];
  for (const k of Object.keys(b)) if (!BORDETS.includes(k)) fel.push(`${vad} har fältet ${k}, som formen inte har`);
  const kort = (x: unknown) => Array.isArray(x) && x.every(k => typeof k === 'string' && KORT.test(k)) && new Set(x).size === x.length;
  if (!kort(b.paFilten)) fel.push(`${vad}: paFilten ska vara kortplatser (D.C1–P7.C7), var och en en gång`);
  if (!heltal(b.iHanden) || !heltal(b.iSlasken)) fel.push(`${vad}: iHanden och iSlasken ska vara heltal från 0`);
  else if (Array.isArray(b.paFilten) && b.paFilten.length + b.iHanden + b.iSlasken > 56) fel.push(`${vad} har fler än 56 kort`);
  if (b.kortMedRyggUpp !== undefined && !(kort(b.kortMedRyggUpp) && (b.kortMedRyggUpp as string[]).every(k => (b.paFilten as unknown[] | undefined)?.includes?.(k))))
    fel.push(`${vad}: kortMedRyggUpp ska vara kort som ligger på filten`);
  if (b.treMarker !== undefined && !(typeof b.treMarker === 'string' && /^(?:brickan|P[1-7])$/.test(b.treMarker))) fel.push(`${vad}: treMarker ska vara brickan eller P1–P7`);
  if (b.bordslageOkant !== undefined && b.bordslageOkant !== true) fel.push(`${vad}: bordslageOkant står bara som true`);
  return fel;
}
const omdometsFel = (v: unknown): string | null => v === undefined || (Array.isArray(v) && v.length > 0 && v.every(n => heltal(n, 1)) && new Set(v).size === v.length)
  ? null : 'omdome ska vara numren på hans anteckningar (domen/anteckningar.json), minst ett';
const ruta = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && heltal(v[0]) && heltal(v[1]) && v[0] < v[1];

/**
 * Prövningen: varje fel i registret, i ord (tom: det håller). Kastar aldrig för en felaktig rad. katalog: rörelseschemat,
 * som varje "skrivs" och varje ankare hålls mot.
 */
export function provaRegister(register: unknown, katalog: Katalog): string[] {
  if (!sak(register) || !Array.isArray(register.rader)) return ['Registret ska vara {"rader": [...]}.'];
  const fel: string[] = [];
  for (const k of Object.keys(register)) if (k !== 'rader') fel.push(`Registret har fältet ${k}, som formen inte har.`);
  const f = formerAv(katalog), rader = register.rader as unknown[];
  const ider = new Map<string, Json>(), forval = new Map<string, string>(), klasser = klasserAv(rader.filter(sak));
  rader.forEach((r, i) => { if (sak(r) && typeof r.id === 'string') { if (ider.has(r.id)) fel.push(`Rad ${i + 1}: id ${r.id} finns redan.`); else ider.set(r.id, r); } });
  rader.forEach((r, i) => {
    const vem = `Rad ${i + 1}${sak(r) && typeof r.id === 'string' ? ` (${r.id})` : ''}`, sag = (t: string) => fel.push(`${vem}: ${t}.`);
    if (!sak(r)) return sag('ingen sak');
    if (typeof r.slag !== 'string' || !Object.hasOwn(FALT, r.slag)) return sag(`slaget ${String(r.slag)} finns inte (original, klipp eller ankarbild)`);
    const falt = FALT[r.slag as Rad['slag']];
    for (const k of Object.keys(r)) if (!falt.includes(k)) sag(`fältet ${k} finns inte i formen för ${r.slag}`);
    if (typeof r.id !== 'string' || !ID.test(r.id)) sag('id ska vara små bokstäver, siffror, punkt och bindestreck, med högst ett snedstreck');
    const omd = omdometsFel(r.omdome); if (omd) sag(omd);
    const stig = (namn: string, maste: boolean) => { if (r[namn] === undefined && !maste) return; const e = stigFel(r[namn]); if (e) sag(`${namn}: ${e}`); };
    if (r.slag === 'original' || r.slag === 'ankarbild') {
      stig('fil', true);
      if (typeof r.sha256 !== 'string' || !SHA.test(r.sha256)) sag('sha256 ska vara 64 tecken 0–9 och a–f');
      if (typeof r.order !== 'string' || !r.order) sag('order ska vara namnet på liggarens order');
      if (typeof r.krediter !== 'number' || !(r.krediter >= 0)) sag('krediter ska vara ett tal från 0');
    }
    if (r.slag === 'original') {
      stig('dockinspelning', false); stig('tagning', false);
      if (typeof r.fps !== 'number' || !(r.fps > 0)) sag('fps ska vara ett tal över 0');
      if (r.modell !== undefined && !(typeof r.modell === 'string' && MODELL.test(r.modell))) sag('modell ska vara Runways modell-id som anropet skrev det (kling_4)');
      if (r.hojd !== undefined && !heltal(r.hojd, 1)) sag('hojd ska vara filmens höjd i bildpunkter (720, 1080, 2160)');
      if (r.styrd !== undefined && r.styrd !== 'dockans-film' && r.styrd !== 'ankarbilder') sag('styrd ska vara dockans-film eller ankarbilder');
    }
    if (r.slag === 'ankarbild') {
      if (typeof r.ankare !== 'string' || !f.ar(r.ankare)) sag(`ankaret ${String(r.ankare)} finns inte i rörelseschemat`);
      for (const e of bordetsFel(r.bord, 'bordet')) sag(e);
      stig('docka', false);
      if (r.min !== undefined && !(typeof r.min === 'string' && /^[a-zåäö][a-zåäö0-9-]*$/.test(r.min))) sag('min ska vara grundminens namn, små bokstäver (allvarlig)');
    }
    if (r.slag !== 'klipp') return;
    // ---- klippet
    const s = typeof r.skrivs === 'string' ? lasSkrivs(r.skrivs, katalog.stadier) : null;
    const sf = skrivsFelI(f, katalog, r.skrivs, typeof r.rorelse === 'string' ? r.rorelse : null);
    if (sf) sag(sf);
    if (s) {
      const plats = platsAv(s);
      if (plats === null ? r.plats !== undefined : r.plats !== plats) sag(plats === null ? 'plats står bara när skrivningen säger en plats' : `plats ska vara ${plats}, som skrivningen säger`);
      const perKalla = s.ankare.some(a => PER_KALLA.test(a));
      if (perKalla ? r.kalla !== 'danilo' && r.kalla !== 'frasse' : r.kalla !== undefined)
        sag(perKalla ? 'kalla ska vara danilo eller frasse: handbytet och dealerns första kort är ett ankare per källa' : 'kalla står bara där ett ankare är ett per källa (A2M, A3DC1)');
      if ((r.riktning ?? null) !== s.riktning) sag(s.riktning ? `riktning ska vara ${s.riktning}, som skrivningen säger` : 'riktning står bara för marker (ut eller in i skrivningen)');
    }
    if (r.korten === 'i bilden') { for (const e of [...bordetsFel(r.fore, 'bordet före'), ...bordetsFel(r.efter, 'bordet efter')]) sag(e); }
    else if (r.korten === 'lager') { if (r.fore !== undefined || r.efter !== undefined) sag('bordet står bara när korten är i bilden'); }
    else sag('korten ska vara ”i bilden” eller ”lager”');
    const org = typeof r.original === 'string' ? ider.get(r.original) : undefined;
    if (!org || org.slag !== 'original') sag(`originalet ${String(r.original)} finns inte i registret`);
    if (!ruta(r.rutor)) sag('rutor ska vara [första, sista] i originalet, heltal, första före sista');
    if (typeof r.fps !== 'number' || !(r.fps > 0)) sag('fps ska vara ett tal över 0');
    else if (org?.slag === 'original' && org.fps !== r.fps) sag(`fps ${r.fps} är inte originalets ${String(org.fps)}`);
    if (org?.slag === 'original' && org.styrd === 'ankarbilder') {
      // (en film ur enbart ankarbilder har ingen dockfilm bakom sig: ingen rörelse, inget märke och inga dockrutor)
      for (const falt of ['dockrutor', 'dockfps', 'rorelse', 'marke']) if (r[falt] !== undefined) sag(`${falt} står bara för ett klipp ur en film som dockans film styrde (originalet ${String(r.original)} är gjort ur enbart ankarbilder)`);
    } else {
      if (!ruta(r.dockrutor)) sag('dockrutor ska vara [första, sista] i tagningen, heltal, första före sista');
      if (typeof r.dockfps !== 'number' || !(r.dockfps > 0)) sag('dockfps ska vara ett tal över 0');
      if (typeof r.rorelse !== 'string' || !RORELSE.test(r.rorelse)) sag('rorelse ska vara rörelsefilens namn i dockan/rorelser/ utan .json');
      if (typeof r.marke !== 'string' || !MARKE.test(r.marke)) sag('marke ska vara rörelsens märke, 14 tecken 0–9 och a–f');
    }
    if (r.namn !== undefined && !(typeof r.namn === 'string' && r.namn.trim() === r.namn && r.namn.length >= 1 && r.namn.length <= 60)) sag('namn ska vara hans namn på klippet, högst 60 tecken');
    if (r.bild !== undefined && !(Array.isArray(r.bild) && r.bild.length === 2 && r.bild.every(b => typeof b === 'string' && SHA.test(b)))) sag('bild ska vara två sha256, första och sista rutan');
    if (r.efterarbete !== undefined && !(sak(r.efterarbete) && Object.keys(r.efterarbete).every(k => k === 'namn' || k === 'version')
      && typeof r.efterarbete.namn === 'string' && EFTERARBETE.test(r.efterarbete.namn) && heltal(r.efterarbete.version, 1))) sag('efterarbete ska vara {namn, version} med ett namn i små bokstäver och en version från 1');
    stig('fil', false);
    if (r.val !== undefined && r.val !== 'forval' && r.val !== 'variant' && r.val !== 'bort') sag('val ska vara forval, variant eller bort, eller utelämnas för ett oklassat klipp');
    if (r.val === 'forval' && typeof r.skrivs === 'string') {
      const nyckel = sekvensAv(r as unknown as Klipp, klasser.get(String(r.original)) ?? null), forra = forval.get(nyckel);
      if (forra) sag(`sekvensen ${r.skrivs} har redan förvalet ${forra}: högst ett klipp är förval, de andra är varianter`); else forval.set(nyckel, String(r.id));
    }
    if (r.bundenTill !== undefined) {
      const b = r.bundenTill;
      if (!sak(b) || !Object.keys(b).length || Object.keys(b).some(k => k !== 'fore' && k !== 'efter')) { sag('bundenTill ska vara {fore, efter} med minst ett av dem'); return; }
      for (const [sida, motsatt] of [['fore', 'efter'], ['efter', 'fore']] as const) {
        if (b[sida] === undefined) continue;
        const g = typeof b[sida] === 'string' ? ider.get(b[sida] as string) : undefined;
        if (!g || g.slag !== 'klipp') { sag(`bundenTill.${sida}: klippet ${String(b[sida])} finns inte i registret`); continue; }
        if (!sak(g.bundenTill) || g.bundenTill[motsatt] !== r.id) sag(`bundenTill.${sida}: ${String(b[sida])} är inte bundet tillbaka (dess bundenTill.${motsatt} ska vara ${String(r.id)})`);
        const [a, c] = sida === 'efter' ? [r, g] : [g, r];
        if (a.original !== c.original || !ruta(a.rutor) || !ruta(c.rutor) || a.rutor[1] !== c.rutor[0]) sag(`bundenTill.${sida}: ${String(a.id)} och ${String(c.id)} delar ingen skarvruta i samma original`);
        const sa = typeof a.skrivs === 'string' ? lasSkrivs(a.skrivs, katalog.stadier) : null, sc = typeof c.skrivs === 'string' ? lasSkrivs(c.skrivs, katalog.stadier) : null;
        if (sa && sc && sa.ankare.at(-1) !== sc.ankare[0]) sag(`bundenTill.${sida}: ${String(a.id)} slutar i ${sa.ankare.at(-1)} men ${String(c.id)} börjar i ${sc.ankare[0]}`);
      }
    }
  });
  return fel;
}

// ---- läsaren -------------------------------------------------------------------------------------------------------
/**
 * Ett klipp som läsaren ger det: aktuell (rörelsen är densamma i dag), klass (filmens klass, klassAv för klippets original;
 * null när originalet inte säger den) och bedomning (hans bedömning av just klippet, bedomningAv; null när han inte har någon).
 */
export type KlippNu = Klipp & {aktuell: boolean; klass: string | null; bedomning: Bedomning | null};
/** Ett original som läsaren ger det: bedomning, hans bedömning av filmen (bedomningAv; null när han inte har någon). */
export type OriginalNu = Original & {bedomning?: Bedomning | null};
export type RadNu = OriginalNu | KlippNu | Ankarbild;
/** Ett register som det ligger: raderna (varje klipp med aktuell), och fel i ord (tom: det håller). */
export type Filmregister = {person: string; kamera: string; fil: string; rader: RadNu[]; fel: string[]};

/**
 * Om klippets rörelse är densamma i dag som när filmen gjordes: radens märke mot dagens rörelsefil (dockan/rorelser/),
 * räknat som tagningarna räknar det (dockan/editor/tagning.ts inspelningsmarken, rorelsensMarke). En fil som saknas eller
 * inte går att läsa: inte aktuell. minne: märkena per rörelse, så att en fil läses en gång.
 */
export async function arAktuell(k: Pick<Klipp, 'rorelse' | 'marke'>, rot = CASINO, minne = new Map<string, Promise<string[]>>()): Promise<boolean> {
  if (typeof k.rorelse !== 'string' || !RORELSE.test(k.rorelse)) return false;
  let marken = minne.get(k.rorelse);
  if (!marken) {
    marken = readFile(path.join(rot, RORELSER, `${k.rorelse}.json`), 'utf8').then(t => inspelningsmarken(JSON.parse(t)) as string[]).catch(() => []);
    minne.set(k.rorelse, marken);
  }
  return typeof k.marke === 'string' && (await marken).includes(k.marke);
}

/**
 * Hans anteckningar (domen/anteckningar.json) per nummer: valet och när han sa det. Tom när filen inte finns eller inte går att
 * läsa: då har ingen rad någon bedömning, och det automatiska förvalet går på de andra reglerna.
 */
export async function lasAnteckningar(rot = CASINO): Promise<Map<number, {choice: Bedomning | null; at: string}>> {
  const ut = new Map<number, {choice: Bedomning | null; at: string}>();
  let j: unknown;
  try { j = JSON.parse(await readTextOrNull(path.join(rot, ANTECKNINGAR)) ?? 'null'); } catch { return ut; }
  for (const n of sak(j) && Array.isArray(j.notes) ? j.notes : [])
    if (sak(n) && heltal(n.id, 1)) ut.set(n.id, {choice: n.choice === 'bra' || n.choice === 'inte-bra' ? n.choice : null, at: typeof n.at === 'string' ? n.at : ''});
  return ut;
}

/** Registrets text som data, eller felet i ord. */
function tolka(text: string): {register: unknown; fel: string | null} {
  try { return {register: JSON.parse(text), fel: null}; } catch { return {register: null, fel: 'Registret är inte giltig JSON.'}; }
}

/**
 * Läsfunktionen: registret för en person och en kamera (lasFilmregister('viktor-berg', 'plats4')), med varje rad som den står,
 * varje klipp med aktuell räknad mot dagens rörelsefil, varje original och klipp med hans bedömning ur hans anteckningar
 * (bedomning), och prövningens fel i ord. Ett register som inte finns ger inga rader och ett fel som säger det; läsaren kastar
 * inte för ett trasigt register.
 */
export async function lasFilmregister(person: string, kamera: string, rot = CASINO, minne = new Map<string, Promise<string[]>>()): Promise<Filmregister> {
  const fil = registretsFil(person, kamera), tom = {person, kamera, fil, rader: [] as RadNu[]};
  if (!NAMN.test(person) || !NAMN.test(kamera)) return {...tom, fel: ['Person och kamera skrivs med små bokstäver, siffror och bindestreck.']};
  let text: string | null;
  try { text = await readTextOrNull(path.join(rot, fil)); } catch (e) { return {...tom, fel: [`${fil} går inte att läsa (${(e as NodeJS.ErrnoException).code ?? String(e)}).`]}; }
  if (text === null) return {...tom, fel: [`Det finns inget filmregister för ${person} från ${kamera} (${fil}).`]};
  const t = tolka(text);
  if (t.fel) return {...tom, fel: [t.fel]};
  let katalog: Katalog;
  try { katalog = await lasKatalog(rot); } catch { return {...tom, fel: [`Rörelseschemat (${KATALOG}) går inte att läsa: registret kan inte prövas.`]}; }
  const fel = provaRegister(t.register, katalog);
  const rader = sak(t.register) && Array.isArray(t.register.rader) ? (t.register.rader as unknown[]).filter(sak) as unknown as Rad[] : [];
  // (ett klipp ur en film gjord ur enbart ankarbilder har ingen rörelse som kan ha ändrats: det är alltid aktuellt)
  const klasser = klasserAv(rader), utanDocka = new Set(rader.filter(r => r.slag === 'original' && r.styrd === 'ankarbilder').map(r => r.id));
  const anteckningar = await lasAnteckningar(rot);
  return {...tom, rader: await Promise.all(rader.map(async (r): Promise<RadNu> => r.slag === 'klipp'
    ? {...r, aktuell: r.rorelse === undefined && utanDocka.has(r.original) ? true : await arAktuell(r, rot, minne), klass: klasser.get(r.original) ?? null, bedomning: bedomningAv(r.omdome, anteckningar)}
    : r.slag === 'original' ? {...r, bedomning: bedomningAv(r.omdome, anteckningar)} : r)), fel};
}
/** Alla register under filmen/bibliotek/, per person och kamera. */
export async function allaFilmregister(rot = CASINO): Promise<Filmregister[]> {
  const ut: Filmregister[] = [], minne = new Map<string, Promise<string[]>>();
  const personer = await readdir(path.join(rot, BIBLIOTEK), {withFileTypes: true}).catch(() => []);
  for (const p of personer.filter(d => d.isDirectory()).map(d => d.name).sort()) {
    const filer = await readdir(path.join(rot, BIBLIOTEK, p), {withFileTypes: true}).catch(() => []);
    for (const k of filer.filter(d => d.isFile() && d.name.endsWith('.json')).map(d => d.name.slice(0, -5)).sort()) ut.push(await lasFilmregister(p, k, rot, minne));
  }
  return ut;
}

// ---- skrivaren -----------------------------------------------------------------------------------------------------
/**
 * Ändrar registret för en person och en kamera i ett steg under lagrets lås: läser det (inget register: inga rader), låter
 * andra göra det nya, prövar det mot rörelseschemat och skriver texten hel eller inte alls. Ett register som inte håller
 * skrivs inte (422, felen i ord); ett som ändrades för hand under tiden skrivs inte heller (409).
 */
export async function skrivFilmregister(person: string, kamera: string, andra: (r: Register) => Register, rot = CASINO): Promise<Register> {
  if (!NAMN.test(person) || !NAMN.test(kamera)) throw new StoreError(400, 'Person och kamera skrivs med små bokstäver, siffror och bindestreck.');
  const rel = registretsFil(person, kamera), fil = path.join(rot, rel);
  return withLock(rot, rel, async () => {
    const fore = await readTextOrNull(fil);
    let nu: Register = {rader: []};
    if (fore !== null) {
      const t = tolka(fore);
      if (t.fel || !sak(t.register) || !Array.isArray(t.register.rader)) throw new StoreError(409, `${rel} går inte att läsa: ${t.fel ?? 'raderna saknas'} Inget är ändrat.`);
      nu = t.register as Register;
    }
    const ny = andra(nu), fel = provaRegister(ny, await lasKatalog(rot));
    if (fel.length) throw new StoreError(422, `${rel} skrevs inte: ${fel.slice(0, 20).join(' ')}${fel.length > 20 ? ` (och ${fel.length - 20} fel till)` : ''}`);
    if (!(await replaceText(fil, somText(ny), fore, rel))) throw new StoreError(409, `${rel} ändrades medan det skrevs. Inget är ändrat; försök igen.`);
    return ny;
  });
}

/**
 * Hans val för ett klipp i dess sekvens, skrivet under låset: förval (det som spelas), variant (en alternativ tagning som
 * sparas), bort (spelas aldrig; raden står kvar) eller null (oklassat igen). Ett nytt förval gör sekvensens förra förval till en variant: det han en gång har valt
 * sparas tills han själv säger annat. Ett klipp som inte finns i registret är ett fel i ord (404).
 */
export async function valjKlipp(person: string, kamera: string, id: string, val: KlippVal | null, rot = CASINO): Promise<Register> {
  return skrivFilmregister(person, kamera, reg => {
    const klippet = reg.rader.find(r => r.id === id);
    if (!klippet || klippet.slag !== 'klipp') throw new StoreError(404, `Klippet ${id} finns inte i filmregistret för ${person} från ${kamera}.`);
    const klasser = klasserAv(reg.rader), av = (k: Klipp) => sekvensAv(k, klasser.get(k.original) ?? null), sekvens = av(klippet);
    return {rader: reg.rader.map((r): Rad => {
      if (r.slag !== 'klipp') return r;
      if (r.id === id) { const {val: _forr, ...utan} = r; return val ? {...utan, val} : utan; }
      return val === 'forval' && r.val === 'forval' && av(r) === sekvens ? {...r, val: 'variant'} : r;
    })};
  }, rot);
}

/**
 * En ankarbild i personens bibliotek för kameran, skriven under låset (skrivFilmregister): en ny rad, eller raden med samma
 * id bytt mot den nya. Filen och dockans ruta ligger redan där raden säger (personen/ny_dealer.py --till-biblioteket kopierar
 * dem dit först), och raden prövas som alla andra innan något skrivs. Hans omdöme på en rad som byts står kvar.
 */
export async function sparaAnkarbild(person: string, kamera: string, rad: Ankarbild, rot = CASINO): Promise<Register> {
  return skrivFilmregister(person, kamera, reg => {
    const forr = reg.rader.find(r => r.id === rad.id);
    if (forr && forr.slag !== 'ankarbild') throw new StoreError(409, `${rad.id} är redan en rad av slaget ${forr.slag} i filmregistret för ${person} från ${kamera}.`);
    const ny: Ankarbild = {...rad, slag: 'ankarbild', ...(forr?.omdome && !rad.omdome ? {omdome: forr.omdome} : {})};
    return {rader: forr ? reg.rader.map(r => r.id === rad.id ? ny : r) : [...reg.rader, ny]};
  }, rot);
}

/**
 * Kommandot som personen/ny_dealer.py --till-biblioteket kör (Python skriver aldrig registret själv, bara genom skrivaren
 * här): spara-ankarbild <person> <kamera> <rad.json>, med filens väg från rot. Ger slutkoden; felet sägs på felströmmen.
 *   node lagret/filmregister.ts spara-ankarbild <person> <kamera> <rad.json>
 */
export async function kommando(args: readonly string[], rot = CASINO): Promise<number> {
  const [vad, person, kamera, fil] = args;
  try {
    if (vad !== 'spara-ankarbild' || !person || !kamera || !fil) throw new StoreError(400, 'Så: node lagret/filmregister.ts spara-ankarbild <person> <kamera> <rad.json>');
    const rad = JSON.parse(await readFile(path.resolve(rot, fil), 'utf8')) as Ankarbild;
    await sparaAnkarbild(person, kamera, rad, rot);
    console.log(`${registretsFil(person, kamera)}: ankarbilden ${rad.id} (${rad.ankare}) sparad`);
    return 0;
  } catch (e) {
    console.error((e as Error).message); return 1;
  }
}
if (import.meta.main) process.exitCode = await kommando(process.argv.slice(2));
