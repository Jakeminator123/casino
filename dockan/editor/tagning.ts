// Tagningen: allt som gör en uppspelning i editorn till den den är, som en liten text (dockan/tagningar/<namn>.json, och
// bredvid varje inspelad film som den var när filmen gjordes): dockan, vad som spelas, farten per del, ändringarna han har
// dragit, uttrycken i ansiktet, de små egna rörelserna, utseendet, det som syns (bordet, stolen och kortplatserna) och
// kameran, den fria med sin lins och kameran den drogs ur. En tagning ligger bredvid rörelserna och ändrar dem aldrig: den säger rörelsernas namn
// och det som läggs ovanpå dem i bilden (Jakob 2026-11-30: "editera egna tagningar som ska kunna återställas", "att de ska
// kunna reproduceras så hela scenen också sparas"), och ett märke för varje rörelse den spelade, så att editorn kan säga
// till när en rörelse har gjorts om sedan tagningen sparades: det han ställde in ligger då ovanpå den nya.
// Rent: ingen I/O, så att sidan (editor.ts), editorns server (tagningar.ts, inspelning.ts) och ett test
// (dockan/tester/editor-tagning.test.ts) läser och skriver en tagning likadant.
import {valdaLivsdelar} from './livsdelar.ts';
import {arKallmoment} from './kallmoment.ts';
import {arBordskort} from './kortinsamling.ts';
import {LEDER, LIVSDELAR, UTTRYCK, type Andring, type LagtUttryck, type Led, type Liv, type Livsdel, type Uttrycksnamn} from './rorelse.ts';
import {somKamera, type Kamera} from '../../standarden/kameror.ts';

/**
 * Formens version. Form 2 (2026-11-30) bär det som syns, den fria kamerans lins och kameran den drogs ur, och rörelsernas
 * märken; en tagning i form 1 läses som den öppnades förut: allt syns, den fria kameran har livebordets lins och bild, och
 * märkena är okända. Ett annat tal läses inte.
 */
export const VERSION = 2;
/** Det som syns i bilden (panelens rutor): bordet med skon och brickan, stolen och bordets tryckta kortplatser. */
export type Synligt = {bord: boolean; stol: boolean; platser: boolean};
export const ALLT_SYNS: Readonly<Synligt> = {bord: true, stol: true, platser: true};
export type Tagning = {
  version: typeof VERSION;
  /** Namnet i adressen (?tagning=) och filens namn; tomt för en som inte är sparad under ett namn (en films). */
  namn: string;
  /** Namnet som han skrev det. */
  titel: string;
  docka: string;
  /**
   * Vad som spelas: rörelsernas namn (dockan/rorelser utan .json) i ordning, som han bad om dem (en väg som sätts in mellan två
   * sätts in igen), och om de spelas som en sekvens (var rörelse en del) eller en ensam (en giv i sina tre delar). `plats`,
   * `kort` och `kalla` är valen i panelen som ledde dit, för knapparna.
   */
  spelas: {rorelser: string[]; sekvens: boolean; plats: number | null; kort: number | null; kalla: string | null; bordskort?: string[]};
  /** Farten per del (1 är rörelsens egen), eller null för rörelsens egen takt. */
  fart: number[] | null;
  andringar: Andring[];
  /** Uttrycken: det som hålls i bilden (ett i taget), och de som ligger på tidslinjen. */
  uttryck: {hallet: {namn: Uttrycksnamn; styrka: number} | null; lagda: LagtUttryck[]};
  liv: Liv | null;
  /**
   * Utseendet: nyckelfärgerna, och kortets rygg med dem (röd, eller null för spårkortets gula). `kortlager`: korten som ett
   * lager (adressens ?kortlager=1, rorelse.ts bilden): inget kort ritas där det har lagts. Står bara när det är på, så att en
   * tagning utan det är samma text som förut.
   */
  utseende: {nyckel: boolean; rygg: 'rod' | null; slask?: true; kortlager?: true};
  synligt: Synligt;
  /**
   * Kameran: namnet, och för den fria dess läge och punkten den vrids kring (adressens `vy`, sex tal i meter på tiondels
   * millimeter), dess lins (adressens `lins`: lodrät bildvinkel i grader, som den fria kameran tog med sig från kameran den
   * drogs ur, sidans smala eller en närbilds; null är livebordets lins) och kameran den drogs ur (adressens `ur`, där den
   * inte är livebordets): den fria behåller dess bild i fönstret, och Uppifrån vidgas inte när fönstret är smalare än
   * filmens ruta, som de andra gör (scen.ts storlek). Den fria står alltid med världens upp. En namngiven kamera har sin egen
   * lins och bild, och `ur` null.
   */
  kamera: {namn: Kamera; vy: number[] | null; lins: number | null; ur: Exclude<Kamera, 'fri'> | null};
  /**
   * Varje rörelse som spelades (också en väg som sattes in) och dess märke (rorelsensMarke) när tagningen sparades: så ser
   * editorn att en rörelse har gjorts om sedan dess (gjordaOm). null: tagningen är äldre än märkena och kan inte säga det.
   */
  marken: Record<string, string> | null;
  /**
   * När den sparades (ISO), satt av servern; tom innan dess. Det är också versionen: sidan skickar tillbaka tiden för den
   * tagning den öppnade, och servern skriver bara över den som ligger där om det är den (tagningar.ts spara).
   */
  sparad: string;
};

// ---- namnen ---------------------------------------------------------------------------------------------------
/** Ett namn i en adress och på en fil: små bokstäver, siffror och bindestreck. */
const NAMN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Så långt ett namn får vara: filmens namn bär det, och servern tar högst 120 tecken för en film. */
export const NAMN_MEST = 40;
/** Namnet för det han skrev: små bokstäver, å och ä som a, ö som o, allt annat som bindestreck; '' när inget blir kvar. */
export const tagningsnamn = (titel: string): string => titel.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, NAMN_MEST).replace(/-+$/, '');
/**
 * Namnen Windows har för sina enheter. En fil som heter så, också med en ändelse (con.json), går inte att öppna, ta bort
 * eller lägga i Git med Windows egna verktyg, fast Node kan skriva den.
 */
const ENHET = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/;
/** Varför ett namn inte kan vara en tagnings, i hans ord, eller null. */
export function namnfel(namn: unknown): string | null {
  if (typeof namn !== 'string' || !namn) return 'Tagningen behöver ett namn med minst en bokstav eller siffra.';
  if (namn.length > NAMN_MEST || !NAMN.test(namn)) return `Tagningens namn får ha små bokstäver, siffror och bindestreck, högst ${NAMN_MEST} tecken.`;
  if (ENHET.test(namn)) return `Namnet ”${namn}” har Windows för sig själv, så en fil kan inte heta så. Ge tagningen ett annat namn.`;
  return null;
}

// ---- att läsa -------------------------------------------------------------------------------------------------
type Json = Record<string, unknown>;
const sak = (x: unknown): x is Json => !!x && typeof x === 'object' && !Array.isArray(x);
const tal = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const talen = (x: unknown, antal: number): x is number[] => Array.isArray(x) && x.length === antal && x.every(tal);
const RORELSE = /^[a-z0-9][a-z0-9-]*$/;
/** Ett tal ur texten där null står för oändligheten med tecknet `tecken` (ett uttryck som står kvar): JSON har inget tal för den. */
const medOandlig = (x: unknown, tecken: 1 | -1): number | null => x === null || x === tecken * Infinity ? tecken * Infinity : tal(x) ? x : null;

function andringAv(x: unknown): Andring | string {
  if (!sak(x)) return 'en ändring är ingen sak';
  if (typeof x.id !== 'string' || !/^[a-z0-9]{1,24}$/i.test(x.id)) return 'en ändring saknar sitt märke';
  if (!LEDER.includes(x.led as Led)) return `en ändring gäller ${String(x.led)}, som ingen led är`;
  if (!tal(x.tid) || x.tid < 0 || !talen(x.flytt, 3) || !tal(x.varar) || !(x.varar > 0) || !(x.vrid === null || talen(x.vrid, 4))) return `ändringen av ${String(x.led)} har tal som inte håller`;
  return {id: x.id, tid: x.tid, led: x.led as Led, flytt: [x.flytt[0], x.flytt[1], x.flytt[2]], vrid: x.vrid === null ? null : [x.vrid[0], x.vrid[1], x.vrid[2], x.vrid[3]], varar: x.varar};
}
function lagtAv(x: unknown): LagtUttryck | string {
  if (!sak(x) || typeof x.namn !== 'string' || !(x.namn in UTTRYCK)) return `ett uttryck heter ${sak(x) ? String(x.namn) : '?'}, som inget uttryck är`;
  const fran = medOandlig(x.fran, -1), till = medOandlig(x.till, 1);
  if (!tal(x.styrka) || x.styrka < 0 || x.styrka > 1 || fran === null || till === null || !(till > fran) || !tal(x.in) || x.in < 0 || !tal(x.ut) || x.ut < 0) return `uttrycket ${x.namn} har tal som inte håller`;
  return {namn: x.namn as Uttrycksnamn, styrka: x.styrka, fran, till, in: x.in, ut: x.ut};
}

/**
 * En tagning ur ett värde (en läst fil, det sidan skickar): den som gäller, med bara sina egna fält, eller varför den inte
 * håller, i en mening. Den prövar formen, inte att rörelserna och dockan finns: det gör den som öppnar den (saknade).
 */
export function lasTagning(varde: unknown): {tagning: Tagning; fel: null} | {tagning: null; fel: string} {
  const nej = (fel: string) => ({tagning: null, fel});
  if (!sak(varde)) return nej('den är ingen tagning');
  if (varde.version !== VERSION && varde.version !== 1) return nej(`den är skriven i en annan form (version ${String(varde.version)}) än den editorn läser`);
  /** Sparad i form 1: utan det som syns, den fria kamerans lins och märkena. */
  const forsta = varde.version === 1;
  const namn = varde.namn === '' ? '' : varde.namn;
  if (namn !== '' && namnfel(namn)) return nej('dess namn håller inte');
  const titel = typeof varde.titel === 'string' ? varde.titel.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  if (typeof varde.docka !== 'string' || !/^[a-z0-9]+$/.test(varde.docka)) return nej('den säger ingen docka');
  const s = varde.spelas;
  // Sju händer med sju kort, dealerns hand och ankarrörelserna för spelarnas beslut.
  if (!sak(s) || !Array.isArray(s.rorelser) || !s.rorelser.length || s.rorelser.length > 200 || !s.rorelser.every(n => typeof n === 'string' && RORELSE.test(n) && n.length <= 120)) return nej('den säger inte vilka rörelser som spelas');
  const rorelser = s.rorelser as string[], sekvens = s.sekvens === true;
  const bordskort = s.bordskort;
  if (bordskort !== undefined && (!arBordskort(bordskort) || sekvens || rorelser[0] !== `lyft-${varde.docka}-kort-in`)) return nej('kortuppställningen ska ange unika kort till Samla in korten');
  if (!sekvens && rorelser.length !== 1) return nej('flera rörelser spelas bara som en sekvens');
  if (sekvens && !rorelser.every(n => n.startsWith(`lyft-${varde.docka}-`))) return nej('en sekvens tar bara dockans egna rörelser');
  const heltal = (x: unknown) => x === null || x === undefined ? null : Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 7 ? x as number : NaN;
  const plats = heltal(s.plats), kort = heltal(s.kort);
  if (Number.isNaN(plats) || Number.isNaN(kort)) return nej('platsen och kortet är 1–7');
  const kalla = typeof s.kalla === 'string' && /^[a-z]+$/.test(s.kalla) ? s.kalla : null;
  const fart = varde.fart === null || varde.fart === undefined ? null : Array.isArray(varde.fart) && varde.fart.length <= 200 && varde.fart.every(k => tal(k) && k > 0) ? [...varde.fart as number[]] : NaN;
  if (Number.isNaN(fart)) return nej('farten per del är tal större än 0');
  if (!Array.isArray(varde.andringar) || varde.andringar.length > 500) return nej('ändringarna är ingen lista');
  const andringar: Andring[] = [];
  for (const x of varde.andringar) { const a = andringAv(x); if (typeof a === 'string') return nej(a); andringar.push(a); }
  const u = varde.uttryck;
  if (!sak(u) || !Array.isArray(u.lagda) || u.lagda.length > 200) return nej('uttrycken saknas');
  const lagda: LagtUttryck[] = [];
  for (const x of u.lagda) { const l = lagtAv(x); if (typeof l === 'string') return nej(l); lagda.push(l); }
  let hallet: Tagning['uttryck']['hallet'] = null;
  if (u.hallet !== null && u.hallet !== undefined) {
    const h = u.hallet;
    if (!sak(h) || typeof h.namn !== 'string' || !(h.namn in UTTRYCK) || h.namn === 'neutral' || !tal(h.styrka) || h.styrka < 0 || h.styrka > 1) return nej('uttrycket som hålls är inget uttryck');
    hallet = {namn: h.namn as Uttrycksnamn, styrka: h.styrka};
  }
  let liv: Liv | null = null;
  if (varde.liv !== null && varde.liv !== undefined) {
    const l = varde.liv;
    if (!sak(l) || !tal(l.fro) || !Array.isArray(l.delar) || !l.delar.every(d => LIVSDELAR.includes(d as Livsdel))) return nej('de små egna rörelserna håller inte');
    const delar = LIVSDELAR.filter(d => (l.delar as unknown[]).includes(d));
    if (delar.length) liv = {fro: l.fro, delar};
  }
  const ut = varde.utseende, k = varde.kamera, sy = varde.synligt;
  if (!sak(ut)) return nej('utseendet saknas');
  const nyckel = ut.nyckel === true, rygg = nyckel && ut.rygg === 'rod' ? 'rod' as const : null;
  // (form 1 visade allt; form 2 säger alltid vad som syns)
  const synligt: Synligt | null = forsta ? {...ALLT_SYNS} : sak(sy) && typeof sy.bord === 'boolean' && typeof sy.stol === 'boolean' && typeof sy.platser === 'boolean' ? {bord: sy.bord, stol: sy.stol, platser: sy.platser} : null;
  if (!synligt) return nej('det som syns håller inte');
  const kamera = sak(k) && typeof k.namn === 'string' ? somKamera(k.namn) : null;
  if (!sak(k) || !kamera) return nej('den säger ingen kamera');
  const vy = kamera === 'fri' && talen(k.vy, 6) ? [...k.vy] : null, lins = kamera === 'fri' && tal(k.lins) && k.lins > 0 && k.lins < 180 ? k.lins : null;
  // (en fri som inte säger kameran den drogs ur, som form 1, drogs ur livebordets: så öppnades den alltid)
  const fran = typeof k.ur === 'string' ? somKamera(k.ur) : null, ur = kamera !== 'fri' ? null : fran && fran !== 'fri' ? fran : 'spel';
  const m = forsta ? null : varde.marken;
  if (m !== null && m !== undefined && !(sak(m) && Object.keys(m).length <= 200 && Object.entries(m).every(([n, v]) => RORELSE.test(n) && n.length <= 120 && typeof v === 'string' && MARKE.test(v)))) return nej('rörelsernas märken håller inte');
  const marken = sak(m) ? {...m as Record<string, string>} : null;
  return {tagning: {version: VERSION, namn: namn as string, titel, docka: varde.docka, spelas: {rorelser: [...rorelser], sekvens, plats, kort, kalla, ...(bordskort !== undefined ? {bordskort: [...bordskort]} : {})}, fart: fart as number[] | null, andringar, uttryck: {hallet, lagda}, liv,
    utseende: {nyckel, rygg, ...(nyckel && ut.slask === true ? {slask: true as const} : {}), ...(ut.kortlager === true ? {kortlager: true as const} : {})}, synligt, kamera: {namn: kamera, vy, lins, ur}, marken, sparad: typeof varde.sparad === 'string' ? varde.sparad.slice(0, 40) : ''}, fel: null};
}

/** Tagningen som text, som den ligger i sin fil (JSON, ett tal som är oändligt står som null). */
export const somText = (t: Tagning): string => JSON.stringify(t, null, 1) + '\n';
/** Det som ligger ovanpå rörelsen i bilden och sparas med tagningen. */
type Ovanpa = Pick<Tagning, 'andringar' | 'fart' | 'uttryck' | 'liv'>;
/** Delarna av det som ligger ovanpå, i hans ord och i panelens ordning, och tomt: rörelsen som den är. */
const OVANPA: [string, (t: Ovanpa) => unknown][] = [['ändringarna', t => t.andringar], ['farten', t => t.fart], ['uttrycken', t => t.uttryck], ['de små egna rörelserna', t => t.liv]];
const INGET: Ovanpa = {andringar: [], fart: null, uttryck: {hallet: null, lagda: []}, liv: null};
const olika = <X>(a: X, b: X, del: (t: X) => unknown) => JSON.stringify(del(a)) !== JSON.stringify(del(b));
/**
 * Vad som skiljer två tagningar som uppspelning, i hans ord och i panelens ordning (tomt: samma uppspelning). Namnet, titeln,
 * när den sparades och rörelsernas märken är inte uppspelningen: en rörelse som har gjorts om säger gjordaOm.
 */
export function skillnader(a: Tagning, b: Tagning): string[] {
  return ([['rörelsen', t => [t.version, t.docka, t.spelas]], ...OVANPA, ['utseendet', t => t.utseende], ['det som syns', t => t.synligt], ['kameran', t => t.kamera]] as [string, (t: Tagning) => unknown][])
    .filter(([, del]) => olika(a, b, del)).map(([ord]) => ord);
}
/**
 * Det som ligger ovanpå rörelsen (ändringarna, farten, uttrycken, de små egna rörelserna) och inte är tomt, i samma ord och
 * ordning som skillnader: det en uppspelning utan tagning har att förlora. Den läser bara det som ligger ovanpå, inte vad
 * som spelas, så den svarar också för en sekvens som är längre än en tagning rymmer.
 */
export const ovanpa = (t: Ovanpa): string[] => OVANPA.filter(([, del]) => olika<Ovanpa>(INGET, t, del)).map(([ord]) => ord);
/** Två tagningar är samma uppspelning: allt utom namnet, titeln, när den sparades och rörelsernas märken. */
export const sammaUppspelning = (a: Tagning, b: Tagning): boolean => !skillnader(a, b).length;

// ---- rörelsernas märken -----------------------------------------------------------------------------------------
/** Ett märke: 14 tecken 0–9 och a–f. */
const MARKE = /^[0-9a-f]{14}$/;
/** Ett kännetecken av en text, 53 bitar (cyrb53) som 14 tecken: samma text ger alltid samma, en annan nästan aldrig. */
function kannetecken(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
/**
 * En rörelses märke: ett kännetecken av det editorn spelar ur filen, läst som JSON: allt utom texten om sig själv (`about`)
 * och hur den gjordes (`made`), där editorn bara läser händelsernas rutor (`times`), källan (`kalla`) och svansen (`svans`,
 * rorelse.ts Motion). En rörelse som görs om med andra tal får ett annat märke; en som görs om likadant, också med nya ord
 * om hur eller ur vilka filer den gjordes (`made.sources`, `made.filter`), samma.
 */
export function rorelsensMarke(rorelse: object, stabilaTal = false): string {
  const {about: _om, made, ...resten} = rorelse as Json, m = sak(made) ? made : {};
  const data = {...resten, made: {times: m.times ?? null, kalla: m.kalla ?? null, svans: m.svans ?? null}};
  if (!stabilaTal) return kannetecken(JSON.stringify(data));
  // Node och Chrome kan skilja sig i de sista decimalerna efter trigonometrin i insamlingen.
  // Åtta decimaler behåller 0,00001 mm. Värden intill en halv enhet rundas åt samma håll.
  return kannetecken(JSON.stringify(data, (_nyckel, v) => typeof v === 'number' && !Number.isInteger(v)
    ? Math.round(v * 1e8 + 1e-5) / 1e8 : v));
}

/** Första märket skrivs vid ny inspelning. En äldre beräknad kortuppställning kan också ha märkts med alla decimaler. */
export function inspelningsmarken(rorelse: object): [string, ...string[]] {
  const insamling = (rorelse as Json).insamling;
  const tidigare = rorelsensMarke(rorelse);
  return sak(insamling) && Array.isArray(insamling.bordskort) ? [rorelsensMarke(rorelse, true), tidigare] : [tidigare];
}
/**
 * Rörelserna som har gjorts om sedan tagningen sparades: de som spelas nu (`nu`: namnet och märket nu) vars märke är ett
 * annat än tagningens, eller som tagningen inte har något märke för. null: tagningen är äldre än märkena och kan inte säga det.
 */
export function gjordaOm(t: Tagning, nu: Readonly<Record<string, string>>): string[] | null {
  if (!t.marken) return null;
  const sparat = t.marken;
  return Object.keys(nu).filter(n => sparat[n] !== nu[n]);
}

// ---- att öppna ------------------------------------------------------------------------------------------------
/**
 * Den fria kameran i adressens ord (`vy`, `lins` och `ur`, editor.ts friFranAdressen läser dem): läget och punkten den vrids
 * kring på tiondels millimeter, linsen när den är en egen, och kameran den drogs ur när den inte är livebordets. Sidan skriver
 * samma ord när den laddas om av ett byte (editor.ts medVal), så att han ser samma bild efteråt.
 */
export const friAdress = (k: Pick<Tagning['kamera'], 'vy' | 'lins' | 'ur'>): Record<string, string> => ({...(k.vy ? {vy: k.vy.map(n => n.toFixed(4)).join(',')} : {}),
  ...(k.lins !== null ? {lins: k.lins.toFixed(3)} : {}), ...(k.ur && k.ur !== 'spel' ? {ur: k.ur} : {})});
/**
 * Adressens ord som spelar det tagningen spelar, med dess utseende och kamera (den fria med sitt läge, sin lins och kameran den
 * drogs ur): dockan, rörelserna vid sina namn (en ensam som ?giv=, flera som ?sekvens= med namnen efter lyft-<docka>-), så
 * att samlingens förval kan bytas utan att tagningen spelar något annat. Det som ligger ovanpå (farten, ändringarna,
 * uttrycken, de små rörelserna) och det som syns lägger sidan på efteråt.
 */
export function kallsegmentAv(namn: string): string | null {
  const moment = namn.startsWith('kallsegment-') ? namn.slice('kallsegment-'.length).toUpperCase() : '';
  if (arKallmoment(moment)) return moment;
  const m = /^kallsegment-([ab])-(h|v|huvud)-([1-9]\d*)$/.exec(namn);
  return m ? `${m[1].toUpperCase()}-${m[2] === 'huvud' ? m[2] : m[2].toUpperCase()}-${m[3]}` : null;
}
export function adressAv(t: Tagning): Record<string, string> {
  const efter = `lyft-${t.docka}-`, kallsegment = kallsegmentAv(t.spelas.rorelser[0]);
  return {docka: t.docka, ...(t.spelas.plats ? {plats: String(t.spelas.plats)} : {}),
    ...(t.spelas.sekvens ? {sekvens: t.spelas.rorelser.map(n => n.slice(efter.length)).join(',')} : kallsegment ? {kallsegment} : {giv: t.spelas.rorelser[0]}),
    ...(t.spelas.kalla ? {kalla: t.spelas.kalla} : {}),
    ...(t.spelas.bordskort !== undefined ? {bordskort: t.spelas.bordskort.join(',')} : {}),
    ...(t.utseende.nyckel ? {utseende: 'nyckel', ...(t.utseende.rygg ? {rygg: t.utseende.rygg} : {}), ...(t.utseende.slask ? {slask: '1'} : {})} : {}),
    ...(t.utseende.kortlager ? {kortlager: '1'} : {}),
    kamera: t.kamera.namn, ...(t.kamera.namn === 'fri' ? friAdress(t.kamera) : {})};
}
/**
 * Varför tagningen inte kan spelas här, i klartext, eller null: dockan finns inte längre, eller en rörelse den spelar gör
 * det inte. `dockor` är dockorna som finns, `finns` rörelserna (editorns lista), `ord` en rörelse i hans ord.
 */
export function saknade(t: Tagning, dockor: readonly string[], finns: ReadonlySet<string>, ord: (rorelse: string) => string = n => n): string | null {
  const vad = `Tagningen ${t.titel ? `”${t.titel}”` : 'som filmen spelades in med'}`;
  if (!dockor.includes(t.docka)) return `${vad} är gjord med dockan ${t.docka.charAt(0).toUpperCase()}${t.docka.slice(1)}, som inte finns längre. Inget visas i stället.`;
  const borta = t.spelas.rorelser.filter(n => !finns.has(n) && !kallsegmentAv(n));
  return borta.length ? `${vad} spelar ${borta.map(ord).join(' och ')}, som inte finns längre. Inget visas i stället.` : null;
}

// ---- filmens namn ---------------------------------------------------------------------------------------------
/** Ett långt namn kortat till högst `mest` tecken med ett kännetecken av hela sist, så att två långa namn inte blir samma. */
export function kortat(s: string, mest = 80): string {
  if (s.length <= mest) return s;
  let h = 0x811c9dc5; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return `${s.slice(0, mest - 9).replace(/-+$/, '')}-${h.toString(16).padStart(8, '0')}`;
}
/**
 * En films namn (utan .mp4): tagningens namn när han spelar in en sparad tagning (tagning-<namn>-<delen>), annars rörelsens
 * (`rorelse`: live-<rörelsen>, och `eget` ett verktygs eget namn i stället för allt det), sedan kameran, dockan och -nyckel
 * för nyckelfärgerna och -kortlager för korten som ett lager, och sist bildtakten när den inte är rörelsens (-24bps för
 * filmmodellens, editor.ts spelaIn bildtakt). Kameran och dockan står alltid efter stammen, så att två kamerors och två
 * dockors filmer aldrig skriver över varandra, en film utan de lagda korten aldrig över en med dem, och en film i 24 aldrig
 * över samma film i 30.
 */
export function filmnamn(o: {tagning: string | null; rorelse: string; del: string; eget?: string; kamera: string; docka: string; nyckel: boolean; slask?: boolean; kortlager?: boolean; bildtakt?: number}): string {
  const stam = kortat(o.eget ?? `${o.tagning ? `tagning-${o.tagning}` : o.rorelse}${o.del ? `-${o.del}` : ''}`);
  const utseende = (o.nyckel ? (o.slask ? '-slask' : '-nyckel') : '') + (o.kortlager ? '-kortlager' : '');
  return `${stam}-${o.kamera}-${o.docka}${utseende}${o.bildtakt ? `-${o.bildtakt}bps` : ''}`;
}
/** Ändelsen på filen bredvid en film som bär tagningen som den var när filmen gjordes (<filmens namn>.tagning.json). */
export const BREDVID = '.tagning.json';

/** Sparade tagningar återger sitt eget frö och sina kryss. Samma adress ger samma rörelse genom alla kameror. */
export function livVidOppning(adress: URLSearchParams, tagning?: Pick<Tagning, 'liv'> | null): Liv | undefined {
  if (tagning) return tagning.liv ? structuredClone(tagning.liv) : undefined;
  const delar = valdaLivsdelar(adress.get('liv'));
  if (!delar.length) return undefined;
  const raw = adress.get('livfro') ?? adress.get('fro') ?? '';
  const fro = /^-?\d{1,10}$/.test(raw) ? Number(raw) : 1;
  return {fro, delar};
}
