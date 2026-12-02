// Vilken docka editorn visar, ur adressens ord (?docka=), och vad sidan säger när ordet inte passar (ett ord som inte passar
// ger aldrig ett tekniskt fel). Dockorna är grunddockan, som bär varje rörelse lyft ur filmen från båda de riktiga dealrarna
// (standarden/standard.ts dockor, dockan/kropp/doll.ts GRUND), och en persons docka, grunddockan skalad efter
// personen (dockan/kropp/persondockor.ts). Danilo och Frasse är de riktiga dealrarna, källorna, och inga
// dockor att välja. Ren kod: läser bara dem, så att reglerna prövas utan webbläsare (dockan/tester/editor-dockval.test.ts).
import {STANDARD} from '../../standarden/standard.ts';
import {LIVE} from '../../standarden/table-live.ts';
import {GRUND} from '../kropp/doll.ts';
import {PERSONDOCKOR} from '../kropp/persondockor.ts';

/** Dockorna vid livebordet: grunddockan (standard.ts dockor), förvald, och en persons docka ur sina bilder (dockan/kropp/persondockor.ts, personen/ny_dealer.py). */
export const dockorna = (): readonly string[] => [...STANDARD.dockor, ...Object.keys(PERSONDOCKOR)];

/** En docka i hans ord: namnet, och han (han, honom, hans). */
export type Dockord = {namn: string; han: string; honom: string; hans: string};
/** En docka heter som personen, med stor bokstav; en kvinnas docka (persondockor.ts `kvinna`) är hon; grunddockan heter Grunddockan och är den. */
export const dockord = (docka: string): Dockord => { if (docka === GRUND.name) return {namn: 'Grunddockan', han: 'den', honom: 'den', hans: 'dess'};
  const hon = PERSONDOCKOR[docka]?.kvinna === true;
  return {namn: docka.charAt(0).toUpperCase() + docka.slice(1), han: hon ? 'hon' : 'han', honom: hon ? 'henne' : 'honom', hans: hon ? 'hennes' : 'hans'}; };

/** Ett ord ur adressen som det står i en rad han läser: kort och på en rad. */
const citat = (ord: string) => `”${ord.replace(/\s+/g, ' ').slice(0, 40)}”`;
/** De riktiga dealrarnas namn (LIVE.dealer.styles): källorna, vars rörelser grunddockan bär. */
const KALLORNA = Object.keys(LIVE.dealer.styles);

export type Dockval = {docka: string; rad: string};
/** Dockan: ?docka= när den sitter vid livebordet, annars den förvalda (den första i listan, grunddockan), med en rad på vanlig svenska om vad som visas i stället ('' när allt passar). */
export function dockval(dockaSkriven: string | null | undefined): Dockval {
  const dockaOrd = dockaSkriven?.toLowerCase(), dockor = dockorna(), forval = dockor[0];
  if (!dockaOrd || dockor.includes(dockaOrd)) return {docka: dockaOrd || forval, rad: ''};
  if (KALLORNA.includes(dockaOrd)) return {docka: forval, rad: `${dockaOrd.charAt(0).toUpperCase()}${dockaOrd.slice(1)} är en av de riktiga dealrarna i filmen, ingen docka: hans rörelser finns hos ${dockord(forval).namn}, som visas här.`};
  return {docka: forval, rad: `Det finns ingen docka som heter ${citat(dockaOrd)}. Här visas ${dockord(forval).namn}.`};
}

// ---- de lyfta rörelserna ------------------------------------------------------------------------------------------
// En docka har sina rörelser lyfta ur filmen (dockan/verktyg/lyft-till-docka.ts): grunddockan, och en persons
// docka som ärver hennes, har en variant per dealer (lyft-grund-p4-danilo, lyft-grund-vantan-frasse-1) och en samling
// (dockan/rorelser/samling-<docka>.json) med förvalet för varje kort namn: rorelseFor. Utan samling heter en giv till platsen
// lyft-<docka>-p<plats> och en väntan lyft-<docka>-vantan-<n>. `finns` är rörelserna som finns, som editorns server listar
// dem (GET /dockan/rorelser/).
const PLATSNR = [1, 2, 3, 4, 5, 6, 7];
/**
 * En dockas samling (lyft-till-docka.ts korSamling): rörelsen som är förvald för ett kort namn (p4, p4c2, vantan-1, till-skon,
 * hem), och standardgivens källa (`standard`: Danilo, vars giv är förvalet för varje plats; den andra källans giv är en variant).
 */
export type Moment = {id: string; fil: string; fran: string; till: string; kort?: number; plats?: string; kalla?: string | null};
export type Samling = {moment?: Moment[]; forval: Record<string, string>; standard?: {kalla: string};
  /** De korta slingorna genom vilan: ordningen de spelas i (namnen efter lyft-<docka>-), skriven av lyft-till-docka.ts (VILORDNING, i dockan/verktyg/lyft/vantan.ts). */
  vila?: {ordning?: string[]};
  /** Radens senare kort (kort 3–7 på en plats, P<plats>.C<kort>): bara givens andra halva finns, från en källa, och spelas efter den källans väg till handbytet (`spelas`: namnen efter lyft-<docka>-). */
  rader?: Record<string, {spelas?: string; kalla?: string}>;
  /**
   * Svansarna (dockan/kropp/svans.ts): per kortplats (P<plats>.C<kort>) och källa given de hör till, rutan där högern lämnar
   * kortet (`ruta` i den hela given, `rutaIBytet` i givens andra halva `bytet`) och de tre svansarnas rörelser.
   */
  svansar?: {kortplatser?: Record<string, Record<string, Svansarna>>};
  /**
   * Kort 1 och 2 per kortplats (P<plats>.C<kort>): förvalet, varför (`varfor`, i samlingens ord), och en variant per källa
   * (`hela`: hela given; `riktadFran`: kortplatsen vars giv den är riktad om från, P6.C2). Där förvalet inte är
   * standardgivens har samlingen gått förbi den (forbigangen).
   */
  kortplatser?: Record<string, {forval?: string; varfor?: string; varianter?: {kalla?: string; hela?: string; riktadFran?: string}[]}>;
  /** Ankarena: rörelseschemats namn och filen med ställningen (dockan/rorelser/ankare-*.json), en per källa där ankaret är det (A2M, A3DC1). */
  ankare?: Record<string, string | Record<string, string>>};
/**
 * Rutan där handen lämnar kortet på sin plats (rörelseschemats A3PnCm och A3DCm) i givarna som går hem i sin egen fil, per
 * rörelse: rutan där svansarna tar vid i den hela given och i givens andra halva (samlingens svansar), och dealerns kort 2–7
 * ur sina ankare (`ankare`: de lästa filerna ankare-fler-<docka>-a3dc<m>.json, som säger rörelsen och rutan). Dealerns första
 * kort slutar i sitt ankare (A3DC1) och behöver ingen. Korten som ett lager ritar kortet som delas till den rutan
 * (rorelse.ts bilden och sekvens).
 */
export function slapprutor(samling: Samling | null | undefined, ankare: readonly unknown[] = []): Record<string, number> {
  const ut: Record<string, number> = {};
  for (const rad of Object.values(samling?.svansar?.kortplatser ?? {}).flatMap(kallor => Object.values(kallor))) { ut[rad.giv] = rad.ruta; ut[rad.bytet] = rad.rutaIBytet; }
  for (const a of ankare) { const made = (a as {made?: {fil?: unknown; ruta?: unknown}} | null)?.made; if (typeof made?.fil === 'string' && Number.isInteger(made.ruta)) ut[made.fil] = made.ruta as number; }
  return ut;
}
/** Ankarena där dealerns kort 2–7 har landat (A3DC2 … A3DC7), som samlingen namnger dem: filerna slapprutor läser. */
export const dealernsAnkare = (samling: Samling | null | undefined): string[] => Object.entries(samling?.ankare ?? {}).flatMap(([namn, fil]) => /^A3DC[2-7]$/.test(namn) && typeof fil === 'string' ? [fil] : []);
/**
 * De korta slingorna genom vilan i samlingens skrivna ordning (`vila.ordning`), som dockans rörelser: ordningen är skriven
 * så att samma slinga aldrig följer på sig själv, och ingen annan ordning finns. Tom när samlingen inte har någon.
 */
export const vilordning = (docka: string, samling?: Samling | null): string[] => (samling?.vila?.ordning ?? []).map(x => `lyft-${docka}-${x}`);
/**
 * Slingan som följer i ordningen `ordning` efter platsen `efter` (−1: ingen har spelats, så den första), varvet runt, och
 * platsen den står på. Den enda vägen till nästa slinga: ett klick i listan Alla rörelser (schemat.ts nastaSlinga) och en
 * vila i en runda (ordnare.ts) frågar båda här. null när ordningen är tom.
 */
export const slingaEfter = (ordning: readonly string[], efter: number): {rorelse: string; plats: number} | null => { if (!ordning.length) return null;
  const plats = (((Number.isInteger(efter) ? efter : -1) + 1) % ordning.length + ordning.length) % ordning.length; return {rorelse: ordning[plats], plats}; };
/** En givs svansar som samlingen säger dem: källans vridning hem till skon, direkt till nästa handbyte och direkt hem till vilan. */
export type Svansarna = {giv: string; ruta: number; bytet: string; rutaIBytet: number; vridning?: {rorelse: string}; direkt?: {rorelse: string}; vilan?: {rorelse: string}};
/** Rörelsen för det korta namnet `del` (p4, vantan-1, till-skon …): samlingens förval när dockan har en samling, annars lyft-<docka>-<del>. */
export const rorelseFor = (docka: string, del: string, samling?: Samling | null): string => samling?.forval[del] ?? `lyft-${docka}-${del}`;
/**
 * Rörelsen i ?giv=: namnet när det är en rörelse dockan har (lyft-…), annars varför inte, på vanlig svenska. Ett ankare och
 * en samling ligger bland rörelserna (editorns lista, GET /dockan/rorelser/) men är ingen rörelse: ett ankare är en enda
 * ställning som rörelserna börjar och slutar i, och samlingen är listan över dem. Sidan visar då inget i stället.
 */
export function givval(namn: string, finns: ReadonlySet<string>): {giv: string; fel: null} | {giv: null; fel: string} {
  const ingen = {giv: null, fel: `Det finns ingen rörelse som heter ${namn}: inget visas i stället för fel rörelse.`} as const;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(namn) || !finns.has(namn)) return ingen;
  if (namn.startsWith('lyft-')) return {giv: namn, fel: null};
  const ankare = /^ankare-(vila|skon|byte)-([a-z0-9]+)(?:-([a-z]+))?$/.exec(namn), samling = /^samling-([a-z0-9]+)$/.exec(namn);
  const fler = /^ankare-fler-[a-z0-9]+-(a1s|a1v|a3dc[1-7])(?:-([a-z]+))?$/.exec(namn);
  const vad = ankare ? `ankaret ${{vila: 'vilan (A1)', skon: 'redo vid skon (A2.3)', byte: 'handbytet (A2M)'}[ankare[1]]}${ankare[3] ? ` hos ${stor(ankare[3])}` : ''}, en ställning som rörelserna börjar och slutar i,`
    : fler ? `ankaret ${fler[1].toUpperCase()}${fler[2] ? ` hos ${stor(fler[2])}` : ''}, en ställning som rörelserna börjar och slutar i,`
    : samling ? `${dockord(samling[1]).namn}s samling, listan över rörelserna och vilken som är förvald,` : null;
  return vad ? {giv: null, fel: `${namn} är ${vad} och ingen rörelse att spela: inget visas i stället.`} : ingen;
}

// ---- givens källa -------------------------------------------------------------------------------------------------
// En giv finns i en variant per källa (lyft-<docka>-p4-danilo, -p4-frasse). Danilos är standardgiven (Jakob 2026-11-30) och
// samlingens förval; Frasses är en variant, vald med ?kalla=frasse eller knapparna Danilo och Frasse i panelen. Valet
// gäller givarna till kort 1 och 2 (p4, p4c2), ensam eller i en sekvens: en väntan, vägarna och radens senare kort har en
// källa var och följer inte med. Ett namn som säger sin källa (p4-danilo) står som det är.
/** Källorna i den ordning valet visar dem: standardgivens först (samlingens `standard`), sedan de andra. */
export const givKallor = (samling?: Samling | null): string[] => { const std = samling?.standard?.kalla; return std && KALLORNA.includes(std) ? [std, ...KALLORNA.filter(k => k !== std)] : [...KALLORNA]; };
/** Källan i ?kalla=, eller null när ordet saknas eller inte är en källa (`rad` säger det då på vanlig svenska). */
export function kallval(skriven: string | null | undefined): {kalla: string | null; rad: string} {
  const ord = skriven?.toLowerCase(); if (!ord) return {kalla: null, rad: ''};
  return KALLORNA.includes(ord) ? {kalla: ord, rad: ''} : {kalla: null, rad: `Det finns ingen källa som heter ${citat(ord)} (källorna är ${KALLORNA.map(stor).join(' och ')}). Här visas standardgiven.`};
}
const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Ett kort namn för en giv till kort 1 eller 2 (p4, p4c2): de som finns i en variant per källa. */
const GIV = /^p\d(?:c2)?$/;
/**
 * Givens variant från källan `kalla` för det korta namnet `del` (p4, p4c2): lyft-<docka>-<del>-<kalla> när dockan har den,
 * annars samlingens förval (rorelseFor). Utan källa, och för allt som inte är en giv till kort 1 eller 2, förvalet. `lagda`:
 * platserna där ett kort redan ligger när given spelas i en följd av kort (en sekvens, hela sekvensen, en runda; utan
 * `lagda` spelas given ensam). En giv samlingen går förbi (forbigangen) spelas inte när ett kort ligger i dess väg (iVagen),
 * utan förvalet, vilken källa som än är vald; där inget ligger i vägen spelas den valda källans.
 */
export const rorelseFran = (finns: ReadonlySet<string>, docka: string, del: string, kalla: string | null | undefined, samling?: Samling | null, lagda?: ReadonlySet<number>): string => {
  const egen = `lyft-${docka}-${del}-${kalla}`; if (!kalla || !GIV.test(del) || !finns.has(egen)) return rorelseFor(docka, del, samling);
  const forbi = lagda ? forbigangen(docka, del, samling) : null; return forbi && forbi.giv === egen && iVagen(forbi, lagda!) && finns.has(forbi.forval) ? forbi.forval : egen; };
/** Kortplatsen för det korta namnet för en giv till kort 1 eller 2: p7 är P7.C1, p7c2 P7.C2; null för allt annat. */
const kortplatsAv = (del: string) => { const m = /^p([1-7])(c2)?$/.exec(del); return m ? `P${m[1]}.C${m[2] ? 2 : 1}` : null; };
/**
 * En giv samlingen går förbi: standardgivens variant (`giv`), förvalet som spelas i dess ställe där ett kort ligger i dess
 * väg (`forval`), skälet i samlingens ord (`skal`), och platsen den går över (`over`), där ett kort som ligger är i vägen:
 * platsen vars giv den är riktad om från (Danilos giv till plats 7 är hans giv till plats 6, och går över den). null när
 * samlingen inte säger det; då är varje kort som ligger i vägen.
 */
export type Forbigangen = {giv: string; forval: string; skal: string; over: number | null};
/**
 * Givens variant som samlingen går förbi för kortplatsen i `del` (p7, p7c2): standardgivens, där samlingen har en annan
 * källas giv som förval (dockan/verktyg/lyft-till-docka.ts INTE_STANDARD: Danilos giv till plats 7 vänder kortet genom ett
 * kort som ligger på plats 6; mätt 2026-11-30 i dockan/tester/editor-sekvens.test.ts: ett kort på plats 1–5 är inte i dess
 * väg). Ensam, och i en följd där inget kort ligger i dess väg, går den att se; annars spelas förvalet (rorelseFran). null
 * när samlingen inte går förbi någon giv dit.
 */
export function forbigangen(docka: string, del: string, samling?: Samling | null): Forbigangen | null {
  const id = kortplatsAv(del), plats = id ? samling?.kortplatser?.[id] : undefined, std = samling?.standard?.kalla;
  const variant = std ? plats?.varianter?.find(v => v.kalla === std) : undefined, giv = variant?.hela;
  if (!plats?.forval || !giv || giv === plats.forval || !giv.startsWith(`lyft-${docka}-`)) return null;
  // (riktad om från en annan plats: den platsens giv, som går över den; samlingen skriver "inte standardgiven: <källans giv
  // och hur den är gjord>; <skälet>")
  const fran = Number(/^P([1-7])\.C\d$/.exec(variant?.riktadFran ?? '')?.[1] ?? 0);
  return {giv, forval: plats.forval, skal: (plats.varfor ?? '').split('; ').slice(1).join('; '), over: fran > 0 && fran !== Number(id!.slice(1, 2)) ? fran : null};
}
/** Ett kort ligger i vägen för en giv samlingen går förbi: på platsen den går över, eller var som helst där samlingen inte säger den. */
export const iVagen = (forbi: Forbigangen, lagda: ReadonlySet<number>): boolean => forbi.over === null ? lagda.size > 0 : lagda.has(forbi.over);
/** Kortet i vägen i hans ord: "ett kort ligger på plats 6". */
export const vagensOrd = (forbi: Forbigangen) => forbi.over === null ? 'kort ligger på bordet' : `ett kort ligger på plats ${forbi.over}`;
/**
 * Platsen ett kort namn (efter lyft-<docka>-) lägger sitt kort på: en giv (p4, p4c2, p4-danilo) och givens andra halva
 * (bytet-p4-danilo, bytet-p4c3-danilo); null för vägarna, en väntan, en slinga och en svans.
 */
export const lagdPlats = (kort: string): number | null => { const m = /^(?:bytet-)?p([1-7])(?:c[2-7])?(?:-[a-z]+)?$/.exec(kort); return m ? Number(m[1]) : null; };
/**
 * Varje ställe i en följd av kort (`foljd`: namnen efter lyft-<docka>-, i den ordning de spelas) där en giv samlingen går
 * förbi har ett kort i sin väg: given själv (`giv`, en följd som skriver ut den vid namn) eller förvalet i dess ställe
 * (`forval`), med dess plats i följden (`i`) och kortplatsens korta namn (`del`).
 */
export type ForbiIFoljden = {i: number; del: string; slag: 'giv' | 'forval'; forbi: Forbigangen};
export function forbiIFoljden(docka: string, foljd: readonly string[], samling?: Samling | null): ForbiIFoljden[] {
  const kort = (namn: string) => namn.slice(`lyft-${docka}-`.length), lagda = new Set<number>();
  const alla = PLATSNR.flatMap(p => ['', 'c2'].flatMap(c => { const del = `p${p}${c}`, forbi = forbigangen(docka, del, samling); return forbi ? [{del, forbi}] : []; }));
  return foljd.flatMap((x, i): ForbiIFoljden[] => { const har = alla.flatMap(({del, forbi}): ForbiIFoljden[] => !iVagen(forbi, lagda) ? [] : x === kort(forbi.giv) ? [{i, del, slag: 'giv', forbi}] : x === kort(forbi.forval) ? [{i, del, slag: 'forval', forbi}] : []);
    const p = lagdPlats(x); if (p) lagda.add(p); return har; });
}
/**
 * Raderna han läser om en giv samlingen går förbi (forbigangen) i en följd av kort (`foljd`: namnen efter lyft-<docka>-),
 * en per kortplats, med kortet i vägen och skälet, utan filnamn: när förvalet spelas i stället för den giv från källan
 * `kalla` han valde, och när följden själv skriver ut den given vid namn (en sparad tagning, en sekvens med källan i
 * namnen), som då spelas fast ett kort ligger i dess väg.
 */
export function forbigangnaIFoljden(docka: string, foljd: readonly string[], kalla: string | null | undefined, samling?: Samling | null): string[] {
  const rader = forbiIFoljden(docka, foljd, samling).flatMap(({del, slag, forbi}) => {
    const p = Number(del.slice(1, 2)), Kortet = stor(kortetsOrd(p, del.endsWith('c2') ? 2 : 1)), skal = forbi.skal || 'samlingen går förbi den där';
    if (slag === 'giv') return [`${Kortet} spelas här med ${stor(givensKalla(forbi.giv) ?? kalla ?? '')}s giv, fast ${vagensOrd(forbi)}: ${skal}.`];
    if (!kalla || forbi.giv !== `lyft-${docka}-${del}-${kalla}`) return [];
    const ny = givensKalla(forbi.forval);
    return [`${Kortet} ges med ${ny ? `${stor(ny)}s` : 'samlingens'} giv, eftersom ${vagensOrd(forbi)}: ${skal}.`];
  });
  return [...new Set(rader)];
}
/** Källan en giv till kort 1 eller 2 bär sist i namnet (lyft-grund-p4-frasse: frasse), eller null för allt annat. */
export const givensKalla = (namn: string): string | null => new RegExp(`^lyft-[a-z0-9]+-p[1-7](?:c2)?-(${KALLORNA.join('|')})$`).exec(namn)?.[1] ?? null;
/**
 * En sekvens i adressens ord (?sekvens=) med givarna utan källa, så att valet av källa gäller dem: p4-frasse blir p4. '1'
 * (hela sekvensen) och allt annat står som det är.
 */
export const sekvensUtanKalla = (text: string): string => text.split(',').map(x => new RegExp(`^(p[1-7](?:c2)?)-(?:${KALLORNA.join('|')})$`).exec(x)?.[1] ?? x).join(',');
// ---- kortet på platsen -------------------------------------------------------------------------------------------
// En plats tar upp till sju kort (standardens kortplatser P<plats>.C1–C7). Kort 1 och 2 är hela givar (p4, p4c2), en variant
// per källa. Kort 3–7 har bara givens andra halva, från en källa, och spelas som samlingen säger (rader, spelas): den källans
// väg från skon till handbytet följd av halvan, som en sekvens.
const ORDNING = ['första', 'andra', 'tredje', 'fjärde', 'femte', 'sjätte', 'sjunde'];
/** Ett kort på en plats i hans ord: "tredje kortet till plats 4". */
export const kortetsOrd = (plats: number, kort: number) => `${ORDNING[kort - 1] ?? `kort ${kort}`} kortet till plats ${plats}`;
/** Det som spelas för ett kort: rörelsernas namn, och om de spelas som en sekvens; eller varför dockan inte har kortet. */
export type Kortval = {rorelser: string[]; sekvens: boolean} | {saknas: string};
/**
 * Vad som spelas när kort `kort` (1–7) ges till plats `plats`: kort 1 och 2 den hela given (med `kalla` den källans, annars
 * samlingens förval), kort 3–7 det samlingens rad säger. Finns inte varje rörelse hos dockan sägs det i hans ord (`saknas`),
 * och inget annat spelas i dess ställe.
 */
export function kortval(finns: ReadonlySet<string>, docka: string, plats: number, kort: number, kalla?: string | null, samling?: Samling | null): Kortval {
  const saknas = {saknas: `${dockord(docka).namn} har inget ${ORDNING[kort - 1] ?? ''} kort till plats ${plats} lyft ur filmen än.`.replace('  ', ' ')};
  if (!PLATSNR.includes(plats) || !PLATSNR.includes(kort)) return saknas;
  if (kort <= 2) { const namn = rorelseFran(finns, docka, `p${plats}${kort === 2 ? 'c2' : ''}`, kalla, samling); return finns.has(namn) ? {rorelser: [namn], sekvens: false} : saknas; }
  const rorelser = (samling?.rader?.[`P${plats}.C${kort}`]?.spelas ?? '').split(',').filter(Boolean).map(x => `lyft-${docka}-${x}`);
  return rorelser.length && rorelser.every(n => finns.has(n)) ? {rorelser, sekvens: true} : saknas;
}
/** Platserna dockan har en lyft giv till, i nummerordning. */
export const lyftaPlatser = (finns: ReadonlySet<string>, docka: string, samling?: Samling | null): number[] => PLATSNR.filter(p => finns.has(rorelseFor(docka, `p${p}`, samling)));
/**
 * Hur långt en plats ligger från skon: från kortplatsens första kort (P<plats>.C1) till skons front, i meter på filten
 * (Infinity för en plats utan kortplats). Räknat ur läget och inte ur numret, så att det som väljs efter det står sig när
 * platserna numreras om.
 */
function franSkon(): (plats: number) => number {
  const kort = new Map(STANDARD.kortplatser().map(k => [k.id, k.at])), [sx, , sz] = STANDARD.sko.front;
  return (p: number) => { const at = kort.get(`P${p}.C1`); return at ? Math.hypot(at[0] - sx, at[2] - sz) : Infinity; };
}
/**
 * Platsen vars lyfta giv visas när han ber om `onskad`: den själv om dockan har en giv dit, annars den närmaste dockan har (vid
 * lika långt den som ligger längre från skon, franSkon, som editorn valde före bytet 2026-11-29), och `rad` säger det när han
 * själv bad om platsen (`sagd`). null när dockan inte har någon lyft giv.
 */
export function lyftPlats(finns: ReadonlySet<string>, docka: string, onskad: number, sagd: boolean, samling?: Samling | null): {plats: number; rad: string} | null {
  const har = lyftaPlatser(finns, docka, samling); if (!har.length) return null;
  if (har.includes(onskad)) return {plats: onskad, rad: ''};
  const avstand = franSkon(), steg = (p: number) => Math.abs(p - onskad);
  const plats = har.reduce((a, b) => steg(b) < steg(a) || (steg(b) === steg(a) && avstand(b) > avstand(a)) ? b : a);
  return {plats, rad: sagd ? `${dockord(docka).namn} har ingen giv till plats ${onskad} lyft ur filmen än. Här visas given till plats ${plats}.` : ''};
}
/**
 * Platserna ordnade som en dealer ger dem: närmast skon först (i filmen av livebordet börjar varje giv där, 10 av 10), räknat ur
 * läget (franSkon) och inte ur numret, så att ordningen står sig när platserna numreras om.
 */
export function fransSkon(platser: readonly number[]): number[] {
  const avstand = franSkon();
  return [...platser].sort((a, b) => avstand(a) - avstand(b) || a - b);
}
/**
 * Hela sekvensen (?sekvens=1): väntan 1, dockans alla lyfta givar närmast skon först, och väntan 2; bara de som finns, med
 * namnen efter lyft-<docka>- (med en samling: dess förval, standardgiven till varje plats; med `kalla` den källans givar,
 * utom en giv samlingen går förbi där ett kort ligger i dess väg, forbigangen).
 */
export function helaSekvensen(finns: ReadonlySet<string>, docka: string, samling?: Samling | null, kalla?: string | null): string[] {
  // (givarna går från ankaret vid skon till ankaret vid skon, A2.3: vägen dit ur vilan och hem dit är egna rörelser)
  const lagda = new Set<number>(), kort = (namn: string) => namn.slice(`lyft-${docka}-`.length);
  return ['vantan-1', 'till-skon', ...fransSkon(lyftaPlatser(finns, docka, samling)).map(p => `p${p}`), 'hem', 'vantan-2'].flatMap(x => {
    const namn = rorelseFran(finns, docka, x, kalla, samling, lagda); if (!finns.has(namn)) return [];
    const p = lagdPlats(kort(namn)); if (p) lagda.add(p); return [kort(namn)]; });
}
/**
 * En sekvens (?sekvens=…) som dockans rörelser efter lyft-<docka>-, i sin ordning: ett namn som det står när dockan har den
 * rörelsen, annars samlingens förval för det korta namnet (p4, p4c2, vantan-1), så att samma adress gäller för grunddockan,
 * vars rörelser bär sin källa (p4-danilo), som för en persons docka. Med `kalla` är en giv till kort 1 eller 2 den källans,
 * utom en giv samlingen går förbi där ett kort som lagts tidigare i sekvensen ligger i dess väg (forbigangen).
 */
export function sekvensensNamn(finns: ReadonlySet<string>, docka: string, lista: readonly string[], samling?: Samling | null, kalla?: string | null): string[] {
  const lagda = new Set<number>();
  return lista.map(x => { const namn = finns.has(`lyft-${docka}-${x}`) ? x : rorelseFran(finns, docka, x, kalla, samling, lagda).slice(`lyft-${docka}-`.length);
    const p = lagdPlats(namn); if (p) lagda.add(p); return namn; });
}
/**
 * Väntan `giv` som följer med när han byter från dockan `fran` till dockan `till`: hela delen efter lyft-<docka>-, med källan
 * (vantan-<dealer>-<n>), när den andra dockan har den rörelsen; annars null (då följer platsen med).
 */
export function vantanTill(finns: ReadonlySet<string>, fran: string, giv: string | null | undefined, till: string): string | null {
  const del = giv?.startsWith(`lyft-${fran}-vantan-`) ? giv.slice(`lyft-${fran}-`.length) : null;
  return del && finns.has(`lyft-${till}-${del}`) ? `lyft-${till}-${del}` : null;
}
/** De riktiga dealrarnas namn (KALLORNA), som en variant i en samling bär sist: lyft-grund-p4-danilo. */
const DEALRAR = KALLORNA.join('|');
/**
 * En rörelse i hans ord: en lyft giv är "given till plats N" (kort 2: lyft-<docka>-p<N>c2, "andra kortet till plats N"), en väntan
 * "väntan N", en kort slinga "slingan genom vilan N", givens halvor "kortet ur skon till handbytet" och "tredje kortet från handbytet till plats N", en svans "handen
 * lugnt hem till skon efter första kortet till plats N", "handen direkt till nästa kort efter …" eller "handen direkt hem till vilan efter …", med dealern efter
 * när den är en variant ("given till plats 4 (Danilo)"); ett annat namn står som det är.
 */
export const rorelsensOrd = (namn: string): string => { if (/^lyft-[a-z0-9]+-till-skon$/.test(namn)) return 'ur vilan till skon'; if (/^lyft-[a-z0-9]+-hem$/.test(namn)) return 'från skon hem till vilan';
  const stor = (dealer: string | undefined) => dealer ? ` (${dealer.charAt(0).toUpperCase()}${dealer.slice(1)})` : '';
  // (en kort slinga genom vilan)
  const slinga = new RegExp(`^lyft-[a-z0-9]+-vila-(?:(${DEALRAR})-)?(\\d+)$`).exec(namn); if (slinga) return `slingan genom vilan ${slinga[2]}${stor(slinga[1])}`;
  // (en svans: vad högern gör efter kortet, dockan/kropp/svans.ts)
  const svans = new RegExp(`^lyft-[a-z0-9]+-hem-till-(skon|bytet|vilan)-p([1-7])(?:c([2-7]))?-(${DEALRAR})$`).exec(namn);
  if (svans) return `handen ${svans[1] === 'skon' ? 'lugnt hem till skon' : svans[1] === 'vilan' ? 'direkt hem till vilan' : 'direkt till nästa kort'} efter ${kortetsOrd(Number(svans[2]), Number(svans[3] ?? 1))}${stor(svans[4])}`;
  const halva = new RegExp(`^lyft-[a-z0-9]+-(?:till-bytet|bytet-p([1-7])(?:c([2-7]))?)(?:-(${DEALRAR}))?$`).exec(namn);
  if (halva) return `${!halva[1] ? 'kortet ur skon till handbytet' : `${halva[2] ? `${ORDNING[Number(halva[2]) - 1]} kortet` : 'kortet'} från handbytet till plats ${halva[1]}`}${stor(halva[3])}`;
  const m = new RegExp(`^lyft-[a-z0-9]+-(?:p(\\d+)(c2)?(?:-(${DEALRAR}))?|vantan-(?:(${DEALRAR})-)?(\\d+))$`).exec(namn), efter = stor(m?.[3] ?? m?.[4]);
  return !m ? namn : m[1] ? `${m[2] ? 'andra kortet' : 'given'} till plats ${m[1]}${efter}` : `väntan ${m[5]}${efter}`; };
