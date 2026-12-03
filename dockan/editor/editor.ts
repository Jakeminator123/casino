// Editorn för dockorna vid livebordet: en docka i en rörelse lyft ur filmen, en tidslinje att spela, kameror (också från
// de sju platserna) och inspelning av ett klipp, i dockan/inspelningar/. Rörelserna spelas som de är och ändras aldrig
// härifrån; det han ställer in ovanpå dem sparar han som en tagning (tagning.ts, dockan/tagningar/).
//   Utan ord: grunddockan, given till plats 4 (se LYFT nedan).
//   ?docka=viktor&rundkort=23000400&rundlage=vanlig öppnar Kartans helrunda direkt. Korten räknas D, P1 … P7.
//   [?docka=<docka>][&plats=<1–7>[&kort=<1–7>]|&giv=<namn>]   dockan (dockval.ts) och hennes eller hans rörelser lyfta ur
//   filmen, var och en spelad som den är (kort 3–7 till en plats som samlingen säger, dockval.ts kortval);
//   &sekvens=vantan-1,till-skon,p1,p4,p6,hem,vantan-2 (eller 1) flera efter varandra i en
//   tagning, med korten kvar (se SEKVENS nedan); &runda=vila,4,6,d,4,6,d,vila[&fro=<heltal>] en runda som ordnaren sätter
//   ihop av händelserna (se RUNDA nedan); &t=<sekunder>&kamera=<spel|plats1…plats7|sida|topp|fri>[&kulor=0][&fingerleder=1][&utseende=nyckel]
//   (den fria kameran: [&vy=<läget och punkten den vrids kring, sex tal i meter>][&lins=<lodrät bildvinkel i grader>]
//   [&ur=<kameran den drogs ur, när den inte är livebordets>])
//   [&del=<nummer>|sist] börjar i den delen, [&spela=1] spelar genast. [&kortlager=1] korten som ett lager (rorelse.ts bilden):
//   ett kort ritas från att det delas ut till och med nästa ankare och inte därefter, så att klippen passar varje runda;
//   kortet i skon ritas som förut. Tagningen och filmen bär det (filmens namn slutar -kortlager).
//   ?tagning=<namn> öppnar en sparad tagning, ?film=<filmens namn> tagningen som den filmen spelades in med: då är det
//   tagningen som säger dockan, rörelserna, utseendet, det som syns och kameran, och adressens egna ord om dem gäller inte.
//   Ett byte som laddar om sidan (en plats, ett kort, en källa, en docka, en rörelse, en tagning) frågar först när det han har
//   lagt ovanpå rörelsen inte är sparat, eller den öppna tagningen är ändrad (byt nedan); webbläsarens egen omladdning frågar
//   med webbläsarens ruta.
// window.editor (för kontrollen och verktyget ../verktyg/titta.ts): ready, setTime(t), setKamera(k), nara(vad, från), state(), addChange({...}),
// slapp(id), removeChange(id), undo(), kula(led), visa(vad, på), tillGrund(), fart(del, gånger),
// liv(delar, frö), ansikte(former), uttryck(namn, styrka, när), uttrycksserie(namn, från, per),
// spelaIn(kameror, förstaDel, sistaDel, {namn, stilla, skyltar}), granskaGrund(),
// tagning(), sparaTagning(namn, skrivÖver), taBortTagning().
import {livVidOppning} from './tagning.ts';
import {FINGRAR, fingerleder} from './fingerleder.ts';
import {giltigtKallsegment} from './kallmoment.ts';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {UTTRYCK, UTTRYCKEN, lagUttryck, medUttryck, uttryckVid, uttrycksserie, type LagtUttryck, type Uttrycksnamn} from './rorelse.ts';
import {FART, LEDER, LEDNAMN, LIVSDELAR, VARAR, ensam, sekvens, bilden, spelbartKallsegment, type Kallrorelse, markeText, platsFor, kortFor, grundensBrott, somDenBlev, stallning, takt, vikt, type Andring, type Ansikte, type Foljd, type Frame, type Led, type Liv, type Livsdel, type Motion, type Namngiven, type Q, type V3} from './rorelse.ts';
import {byggScen, kameraVy, kameransPlats, somKamera, type Docka, type Kamera, type Scen, type Utseende} from './scen.ts';
import {STANDARD} from '../../standarden/standard.ts';
import {dealernsAnkare, slapprutor, dockord, dockorna, dockval, forbiIFoljden, forbigangnaIFoljden, givKallor, givensKalla, givval, helaSekvensen, kallval, kortetsOrd, kortval, lyftPlats, lyftaPlatser, rorelseFor, rorelseFran, rorelsensOrd, sekvensUtanKalla, sekvensensNamn, vantanTill, type Samling} from './dockval.ts';
import {armarOverBordet, matKortgrepp, matKropp} from './armar.ts';
import {avbrytNarSidanGar} from './inspelning-sidan.ts';
import type {Granser, Stopp} from './kroppens-granser.ts';
import {ALLT_SYNS, VERSION, adressAv, filmnamn, friAdress, gjordaOm, inspelningsmarken, lasTagning, namnfel, ovanpa, saknade, skillnader, tagningsnamn, type Synligt, type Tagning} from './tagning.ts';
import {nastaSlinga, schemaadress, schemaval, schematFor, type Katalog} from './schemat.ts';
import {bordskortsnamn, insamlingForUppstallning} from './kortinsamling.ts';
import {handelserAv, oppningen, ordna, rundansSekvens, rundtext, type Runda} from './ordnare.ts';
import {byggRundprov, EXEMPELRUNDA} from './rundprov.ts';
import {klippVid, rundklipp} from './rundspelare.ts';

const adress = new URLSearchParams(location.search);
const $ = <E extends HTMLElement>(sel: string) => document.querySelector(sel) as E;
const fel: string[] = [];
const visaFel = (text: string) => { fel.push(text); const box = $('#fel'); box.style.display = 'block'; box.textContent = 'Något gick fel: ' + fel.join('\n'); };
window.addEventListener('error', e => visaFel(String(e.message)));
window.addEventListener('unhandledrejection', e => visaFel(String((e.reason as Error)?.message ?? e.reason)));
/** Sidan stannar här, med felet synligt (och märkt på sidan, så att ett verktyg som väntar på den ser att den har stannat). */
const stanna = (text: string): Promise<never> => { visaFel(text); document.documentElement.dataset.stannad = '1'; $('#laddar').style.display = 'none'; return new Promise<never>(() => {}); };
/**
 * Tagningen som öppnas: en sparad (?tagning=<namn>, dockan/tagningar/) eller den en film spelades in med (?film=<filmens
 * namn>, filen bredvid filmen). `fast`: den står fast och tas inte bort härifrån (servern säger det). En som inte finns
 * eller inte går att läsa stannar sidan med det i klartext: inget annat visas i dess ställe.
 */
const OPPNAD: {tagning: Tagning; fast: boolean; film: string | null} | null = await (async () => {
  const namn = adress.get('tagning'), film = adress.get('film'); if (!namn && !film) return null;
  const r = await (namn ? fetch(`/tagning/${encodeURIComponent(namn)}`, {cache: 'no-store'}) : fetch(`/tagning/film/${encodeURIComponent(film!)}`, {cache: 'no-store'})).catch(() => null);
  if (!r) return stanna('Editorns server svarar inte.');
  if (r.status === 404) return stanna(namn ? `Det finns ingen tagning som heter ”${namn.slice(0, 60)}”. Inget visas i stället.` : 'Den filmen har ingen tagning sparad bredvid sig. Inget visas i stället.');
  if (!r.ok) return stanna((await r.text()).slice(0, 300));
  const svar = await r.json() as {tagning?: unknown; fast?: unknown}, last = lasTagning(svar.tagning);
  if (!last.tagning) return stanna(`Tagningen går inte att läsa: ${last.fel}.`);
  return {tagning: last.tagning, fast: svar.fast === true, film: namn ? null : film};
})();
/**
 * Adressens ord. Med en öppnad tagning är det tagningens egna (tagning.ts adressAv: dockan, rörelserna vid sina namn,
 * utseendet och kameran), och av adressen bara det som inte hör till en tagning. Adressen skrivs då om till det, så att det
 * som läser adressen själv (scen.ts: kortets rygg) läser samma sak, och en omladdning öppnar tagningen igen.
 */
const query = OPPNAD ? new URLSearchParams({...adressAv(OPPNAD.tagning), ...Object.fromEntries(['t', 'del', 'spela', 'kulor', 'fingerleder', 'panel', 'studioport', 'bord', 'modell', 'vridben'].flatMap(k => adress.has(k) ? [[k, adress.get(k)!]] : []))}) : adress;
if (OPPNAD) history.replaceState(null, '', `${location.pathname}?${new URLSearchParams([...query, OPPNAD.film ? ['film', OPPNAD.film] : ['tagning', OPPNAD.tagning.namn]])}`);
/** Dockan (dockval.ts): ?docka=grund eller en persons docka, förval grunddockan; ett okänt ord ger förvalet och en rad i panelen (VAL.rad), aldrig ett fel. */
const insamlingsdocka = query.has('bordskort') ? /^lyft-([a-z0-9]+)-kort-in$/.exec(query.get('giv') ?? '')?.[1] : undefined;
const VAL = dockval(query.get('docka') ?? insamlingsdocka ?? null);
/** Dockan som visas: grunddockan eller en persons docka. */
const DOCKA = VAL.docka as Docka, ORD = dockord(DOCKA), Han = ORD.han.charAt(0).toUpperCase() + ORD.han.slice(1);
/** Raderna i panelen om ord i adressen som inte passar, och vad som visas i stället. */
const inteSa: string[] = VAL.rad ? [VAL.rad] : [];
/** Grundrörelserna som finns (editorns server listar dockan/rorelser): sidan vet vad den kan visa utan att pröva sig fram. */
const FINNS = new Set(await fetch('/dockan/rorelser/', {cache: 'no-store'}).then(r => r.ok ? r.json() as Promise<{rorelser: string[]}> : null).catch(() => null)
  .then(x => x?.rorelser ?? (visaFel('Editorns server är äldre än sidan och vet inte vilka rörelser som finns. Stäng editorns fönster och starta den igen.'), [])));
/** Dockans samling när hon har en (grunddockan: dockan/rorelser/samling-<docka>.json, dockval.ts rorelseFor): vilken variant som är förvald för en plats och en väntan. */
const SAMLING: Samling | null = FINNS.has(`samling-${DOCKA}`) ? await fetch(`/dockan/rorelser/samling-${DOCKA}.json`, {cache: 'no-store'}).then(r => r.ok ? r.json() as Promise<Samling> : null).catch(() => null) : null;
// En tagning som pekar på en docka eller en rörelse som inte finns längre säger det i klartext, och inget annat spelas.
if (OPPNAD) { const borta = saknade(OPPNAD.tagning, dockorna(), FINNS, rorelsensOrd); if (borta) await stanna(borta); }
/**
 * Livebordet genom sin egen kamera, med dockan (?docka=). Hennes eller hans rörelser är lyfta ur filmen av de riktiga
 * dealrarna (dockan/rorelser/lyft-<docka>-*.json) och går var och en från sitt ankare till sitt ankare (en väntan i vilan,
 * A1; en giv från redo vid skon, A2.3, till A2.3; rörelseschemat): en spelas som den är (rorelse.ts ensam), i sin egen
 * takt. ?plats=<1–7> väljer given dit (lyft-<docka>-p<plats>, grunddockan samlingens förval; har dockan ingen dit, den
 * närmaste hon eller han har, med en rad), ?giv=<namn> vilken som helst av rörelserna i dockan/rorelser. Ett namn som inte
 * finns ger ett fel (felrutan, nedan) i stället för att platsens vanliga rörelse visas, så att ett verktyg aldrig mäter
 * fel rörelse.
 */
const provFel: string[] = [];
const KALLSEGMENT = query.get('kallsegment');
if (KALLSEGMENT !== null && !giltigtKallsegment(KALLSEGMENT)) await stanna('Källsegmentets ID håller inte.');
const segmentNamn = KALLSEGMENT ? `kallsegment-${KALLSEGMENT.toLowerCase()}` : null;
const rundkort = query.get('rundkort'), rundlage = query.get('rundlage') ?? 'vanlig';
const RUNDPLAN = !KALLSEGMENT && rundkort !== null ? await (async () => {
  if (!SAMLING) return stanna(`${ORD.namn} saknar sin rörelsesamling.`);
  try { return byggRundprov(rundkort, rundlage, DOCKA, SAMLING, FINNS); }
  catch (e) { return stanna((e as Error).message); }
})() : null;
/**
 * Givens källa (?kalla=danilo|frasse, dockval.ts): vilken källas giv som spelas till platsen och i en sekvens. Utan ordet
 * samlingens förval, standardgiven (Danilos); Frasses giv är en variant. Ett namn som säger sin källa står som det är.
 */
const KALLVAL = kallval(query.get('kalla')), KALLA = KALLVAL.kalla; if (KALLVAL.rad) inteSa.push(KALLVAL.rad);
/** Platsen han bad om (?plats=), förval 4, och vilket av platsens kort (?kort=), förval det första. */
const ETT_TILL_SJU = [1, 2, 3, 4, 5, 6, 7];
const ONSKAD = ETT_TILL_SJU.includes(Number(query.get('plats'))) ? Number(query.get('plats')) : 4, ONSKAT_KORT = ETT_TILL_SJU.includes(Number(query.get('kort'))) ? Number(query.get('kort')) : 1;
/**
 * Kort 2–7 till platsen (dockval.ts kortval): kort 2 är en hel giv, kort 3–7 har bara givens andra halva och spelas som
 * samlingen säger, källans väg från skon till handbytet följd av halvan. Ett kort dockan inte har sägs i panelen, och
 * platsens första kort visas.
 */
const KORTETS = (() => { if (RUNDPLAN || KALLSEGMENT || ONSKAT_KORT < 2 || query.get('giv') || query.get('sekvens') || query.get('runda')) return null;
  const v = kortval(FINNS, DOCKA, ONSKAD, ONSKAT_KORT, KALLA, SAMLING); if ('saknas' in v) { inteSa.push(`${v.saknas} Här visas första kortet.`); return null; } return v; })();
const VALDGIV = (() => { if (RUNDPLAN || KALLSEGMENT) return null; const namn = query.get('giv') ?? (KORTETS && !KORTETS.sekvens ? KORTETS.rorelser[0] : null); if (!namn) return null;
  // (ett ankare och en samling ligger bland rörelserna men är ingen rörelse att spela: dockval.ts givval säger det i vanliga ord)
  const v = givval(namn, FINNS); if (v.fel) provFel.push(v.fel); return v.giv; })();
/**
 * En runda (?runda=vila,4,6,d,4,6,d,vila: mottagarna i den ordning korten ges, d för dealern, och orden paus och vila;
 * ordnare.ts): ordnaren gör händelserna till rörelserna som spelas, från vilan och hem till vilan, med vägen efter varje kort
 * vald efter vad som följer, och säger varför den valde varje steg och vad som saknas. I varje vila spelas en kort slinga,
 * nästa i samlingens ordning; ?fro=<heltal> är fröet, som säger var i det varvet rundan börjar (utan det: med den första,
 * och ingenting slumpas). Rundan spelas som en sekvens, och en tagning sparar dess rörelser vid namn.
 */
const FRO = /^\d{1,9}$/.test(query.get('fro') ?? '') ? Number(query.get('fro')) : null;
const rundaAv = (text: string): Runda | string => { const h = handelserAv(text); return h.fel ?? ordna(h.handelser!, {docka: DOCKA, finns: FINNS, samling: SAMLING, kalla: KALLA, fro: FRO}); };
const RUNDA: (Runda & {text: string}) | null = (() => { const text = query.get('runda'); if (RUNDPLAN || KALLSEGMENT || !text || query.get('giv') || query.get('sekvens')) return null;
  const r = rundaAv(text); if (typeof r === 'string') { provFel.push(r); return null; }
  if (!r.steg.length) { provFel.push(`Rundan har ingenting ${ORD.namn} kan spela. ${r.saknas.map(x => x.vad).join(' ')}`); return null; }
  return {...r, text: rundtext(handelserAv(text).handelser!)}; })();
/** Rundan knappen Öppningsgiv spelar: öppningen till alla platser dockan har en giv till, två kort var (ordnare.ts oppningen). */
const HELRUNDA = rundtext(oppningen(lyftaPlatser(FINNS, DOCKA, SAMLING)));
/**
 * Vid livebordet en hel sekvens i en tagning (?sekvens=vantan-1,till-skon,p1,p4,p6,hem,vantan-2, namnen efter lyft-<docka>-;
 * rorelse.ts sekvens): rörelserna efter varandra från ankare till ankare, och korten som har lagts ligger kvar. Saknas
 * vägen till skon eller hem mellan två sätts den in (och sägs i statusraden); passar två inte ihop på något sätt (två
 * halvor av en giv från olika källor) stannar sidan med ett fel som säger vilka. ?sekvens=1 är väntan 1, vägen till skon,
 * dockans alla lyfta givar närmast skon först, som en dealer ger dem, vägen hem och väntan 2 (dockval.ts helaSekvensen).
 */
const SEKVENS: string[] | null = (() => { if (KALLSEGMENT) return null; if (RUNDA) return rundansSekvens(RUNDA);
  if (RUNDPLAN) return RUNDPLAN.flatMap(d => d.filer.map(n => n.slice(`lyft-${DOCKA}-`.length)));
  const text = query.get('sekvens') ?? (KORTETS?.sekvens ? KORTETS.rorelser.map(n => n.slice(`lyft-${DOCKA}-`.length)).join(',') : null); if (!text) return null;
  if (text === '1') return helaSekvensen(FINNS, DOCKA, SAMLING, KALLA);
  const lista = sekvensensNamn(FINNS, DOCKA, text.split(',').filter(Boolean), SAMLING, KALLA), saknas = lista.filter(x => !/^[a-z0-9][a-z0-9-]*$/.test(x) || !FINNS.has(`lyft-${DOCKA}-${x}`));
  if (!lista.length || saknas.length) { provFel.push(`Sekvensen tar ${ORD.namn}s rörelser lyfta ur filmen, som vantan-1,till-skon,p1,p4,hem: ${saknas.join(', ') || 'listan är tom'} finns inte.`); return null; } return lista; })();
// En giv samlingen går förbi (Danilos till plats 7, som vänder kortet genom kortet på plats 6) spelas inte där ett kort som
// redan ligger är i dess väg, vilken källa som än är vald (dockval.ts forbigangen): raden säger vilken som spelas i
// stället, och varför. (I en runda säger steget det själv.)
if (SEKVENS && !RUNDA && !RUNDPLAN) inteSa.push(...forbigangnaIFoljden(DOCKA, SEKVENS, KALLA, SAMLING));
/** Platsen vars lyfta giv visas, den han bad om eller den närmaste dockan har (dockval.ts lyftPlats). */
const LYFT = !KALLSEGMENT && !VALDGIV && !SEKVENS && !provFel.length ? lyftPlats(FINNS, DOCKA, ONSKAD, query.has('plats'), SAMLING) : null;
if (!KALLSEGMENT && !VALDGIV && !SEKVENS && !LYFT && !provFel.length) provFel.push(`${ORD.namn} har inga givar lyfta ur filmen än.`);
if (LYFT?.rad) inteSa.push(LYFT.rad);
/** Platsen kortet ges till. */
const PLATS = LYFT?.plats ?? ONSKAD;
/** Rörelsen som spelas ensam: ?giv eller dockans lyfta giv till platsen (null för en sekvens). */
const RORELSEN: string | null = SEKVENS ? null : segmentNamn ?? VALDGIV ?? rorelseFran(FINNS, DOCKA, `p${PLATS}`, KALLA, SAMLING);
const PLATSER = ETT_TILL_SJU;
const KAMERANAMN = (k: Kamera) => { const plats = kameransPlats(k); return k === 'spel' ? 'kameran' : plats ? `plats-${plats}` : ({sida: 'sidan', topp: 'uppifran', fri: 'fri'} as Record<string, string>)[k]; };
if (provFel.length) await stanna(provFel.join(' '));
const laddarText = (vad: string) => { $('#laddar').firstChild!.textContent = `Laddar ${vad} …`; };
const sek = (t: number) => t.toFixed(2).replace('.', ',') + ' s';

type Visa = 'bord' | 'stol' | 'platser';
type Klipp = {fil: string; rutor: number; bytes: number};
type Api = {ready: boolean; setTime(t: number): void; setKamera(k: Kamera): void; nara(vad: 'hogerHand' | 'vansterHand' | 'kort' | 'ansikte', fran?: V3, vinkel?: number): void; ansikte(former: Ansikte | null): void; state(): unknown; addChange(a: Partial<Andring> & {led: Led}): string; slapp(id: string): Andring | null; removeChange(id: string): void; undo(): void; visa(vad: Visa, på: boolean): void; kula(led: Led): {x: number; y: number};
  tillGrund(): void; tagning(): Tagning; sparaTagning(namn: string, skrivOver?: boolean): Promise<{namn: string} | {fel: string; finns?: true}>; taBortTagning(): Promise<{borta: string} | {fel: string}>; fart(del: number, ganger: number): void; liv(delar: Livsdel[], fro?: number): void; spelaIn(kameror: Kamera[], fran: number, till: number, val?: Inspelningsval): Promise<Klipp[]>; granskaGrund(): unknown;
  uttryck(namn: Uttrycksnamn | null, styrka?: number, nar?: {fran: number; till?: number; in?: number; ut?: number}): unknown; uttrycksserie(namn?: Uttrycksnamn[], fran?: number, per?: number): {skyltar: Skylt[]; langd: number}};
/** En text i filmens bild från en tid till en annan (filmens sekunder; i en stilla inspelning från inspelningens början). */
type Skylt = {fran: number; till: number; text: string};
/**
 * Det en inspelning kan ta utöver kamerorna och delarna: `namn` är klippets namn i stället för rörelsens (kameran och
 * dockan läggs till), `stilla` sekunder spelar in dockan stilla där tidslinjen står medan bara uttrycken går (från 0),
 * `rutor` tar bara de rutorna av delarna (i den fart som är ställd), `skyltar` skriver en text i bilden, och `foljAnsiktet` låter den fria kameran följa ansiktet i varje ruta, så många
 * meter från dess mitt (som nara('ansikte', från)), så att en min syns nära också medan han rör sig. `bildtakt` är filmens
 * bilder per sekund i stället för rörelsens (standarden/README.md, Bildtakt, filmen: dockans film till filmmodellen i 24):
 * rutorna ligger då jämnt i tiden från delarnas början till deras slut, så många som närmast ger den takten, och den första
 * och den sista är exakt delarnas början och slut. Med `rutor` räknas de i den takten.
 */
type Inspelningsval = {namn?: string; stilla?: number; skyltar?: Skylt[]; foljAnsiktet?: V3; rutor?: [number, number]; bildtakt?: number};
declare global { interface Window { editor: Api } }
const api: Api = {ready: false} as Api; window.editor = api;

const hämta = async <X>(url: string): Promise<X> => { const r = await fetch(url, {cache: 'no-store'}); if (!r.ok) throw Error(`${url}: ${r.status}`); return r.json() as Promise<X>; };

// ---- data ----------------------------------------------------------------------------------------------------
laddarText('rörelserna');
/** Varje hämtad rörelses märke (tagning.ts rorelsensMarke), räknat när den kommer: tagningen bär det, så att en rörelse som har gjorts om sedan tagningen sparades syns. */
const MARKEN = new Map<string, string>();
const bordstext = query.get('bordskort');
const BORDSKORT = bordstext === null ? null : bordstext === '' ? [] : bordstext.split(',').map(p => p.trim());
if (BORDSKORT !== null && (SEKVENS || RORELSEN !== `lyft-${DOCKA}-kort-in`))
  await stanna('En vald kortuppställning spelas med rörelsen Samla in korten.');
const lyftAv = async (namn: string): Promise<Namngiven> => {
  let rorelse: Motion;
  if (KALLSEGMENT && namn === segmentNamn) {
    const svar = await fetch(`/api/kallsegment/${encodeURIComponent(KALLSEGMENT)}/rorelse?docka=${DOCKA}`, {cache: 'no-store'}).catch(() => null);
    if (!svar?.ok) return stanna(svar ? (await svar.json().catch(() => ({}))).error ?? `Källsegmentet kunde inte öppnas (${svar.status}).` : 'Servern för källsegment svarar inte.');
    rorelse = spelbartKallsegment(await svar.json() as Kallrorelse);
  } else rorelse = await hämta<Motion>(`/dockan/rorelser/${namn}.json`);
  if (BORDSKORT !== null) {
    try { rorelse = insamlingForUppstallning(rorelse, BORDSKORT); }
    catch (e) { return stanna(String((e as Error).message ?? e)); }
  }
  const marken = inspelningsmarken(rorelse), sparat = OPPNAD?.tagning.marken?.[namn];
  MARKEN.set(namn, sparat && marken.includes(sparat) ? sparat : marken[0]);
  return {namn, rorelse};
};
/** Vägarna en sekvens kan sätta in där två rörelser inte möts (rorelse.ts sekvens): dockans väg ur vilan till skon och hem. */
const BROAR = SEKVENS ? ['till-skon', 'hem'].map(x => rorelseFor(DOCKA, x, SAMLING)).filter(n => FINNS.has(n)) : [];
const begarda = SEKVENS ? SEKVENS.map(x => `lyft-${DOCKA}-${x}`) : [RORELSEN!];
const hamtade = new Map((await Promise.all([...new Set([...begarda, ...BROAR])].map(lyftAv))).map(r => [r.namn, r]));
const RORELSERNA = begarda.map(n => hamtade.get(n)!), BROARNA = BROAR.map(n => hamtade.get(n)!);
/** Den första rörelsen som spelas (den enda, utanför en sekvens). */
const FORSTA = RORELSERNA[0].rorelse;
/** Platsen den lyfta given går till, eller null för en väntan och en sekvens. */
const GIVPLATS = SEKVENS ? null : platsFor(FORSTA);
/**
 * Korten som ett lager (?kortlager=1, en tagnings utseende; rorelse.ts bilden): ett kort ritas från att det delas ut till
 * och med nästa ankare, och av de lagda korten bara det som ligger i ankaret rörelsen började i. Rutan där en giv som går
 * hem i sin egen fil lämnas för sin svans säger samlingen och dealerns ankare (dockval.ts slapprutor), som hämtas bara då.
 */
const KORTLAGER = query.get('kortlager') === '1';
const SLAPPRUTOR = KORTLAGER ? slapprutor(SAMLING, await Promise.all(dealernsAnkare(SAMLING).filter(n => FINNS.has(n)).map(n => hämta<unknown>(`/dockan/rorelser/${n}.json`).catch(() => null)))) : {};
// En sekvens som inte går ihop (två halvor av en giv från olika källor, eller ingen väg som passar mellan två rörelser)
// stannar sidan med rorelse.ts sekvens fel, som säger vilka två rörelser och vilka ankare.
const foljd: Foljd = await (async () => { try { return SEKVENS ? sekvens(RORELSERNA, BROARNA, SLAPPRUTOR) : ensam(FORSTA, GIVPLATS ?? PLATS, SLAPPRUTOR[RORELSERNA[0].namn]); } catch (e) { return stanna(String((e as Error).message ?? e)); } })();
/** Rörelserna som spelas, i sin ordning: i en sekvens med vägarna som sattes in. */
const SPELAS: string[] = foljd.sekvens?.rorelser ?? [RORELSERNA[0].namn];
const rundensKlipp = RUNDPLAN ? rundklipp(RUNDPLAN, foljd, RORELSERNA) : null;
/** Vad som spelas, som klippens namn börjar (live-<rörelsen>, en sekvens live-sekvens-<namnen efter lyft-<docka>->, en runda live-runda-<händelserna>). */
const bordetsNamn = BORDSKORT === null ? '' : '-' + bordskortsnamn(BORDSKORT);
const NAMN = `live-${RUNDA ? `runda-${RUNDA.text.replace(/,/g, '-')}${FRO === null ? '' : `-fro-${FRO}`}${KALLA ? `-${KALLA}` : ''}` : SEKVENS ? `sekvens-${SPELAS.map(n => n.replace(`lyft-${DOCKA}-`, '')).join('-')}` : SPELAS[0]}${bordetsNamn}`;
/**
 * Kortet som ges, när det som spelas är ett enda kort till en plats (en giv ensam, eller ett senare korts två halvor som
 * samlingen säger dem): platsen och vilket av platsens kort, ur rörelsens egen kortplats. Knapparna för plats och kort visar det.
 */
const KORTET: {plats: number; kort: number} | null = (() => {
  const givar = RORELSERNA.flatMap(x => { const plats = platsFor(x.rorelse), kort = kortFor(x.rorelse); return plats && kort ? [{plats, kort}] : []; });
  if (givar.length !== 1) return null; if (!SEKVENS) return givar[0];
  const v = kortval(FINNS, DOCKA, givar[0].plats, givar[0].kort, KALLA, SAMLING);
  return 'rorelser' in v && v.sekvens && v.rorelser.join() === RORELSERNA.map(x => x.namn).join() ? givar[0] : null; })();
/** Platsen och kortet som knapparna står på och som följer med när sidan laddas om med ett annat val. */
const NUPLATS = KORTET?.plats ?? PLATS, NUKORT = KORTET?.kort ?? 1;
/** Hela sekvensen spelas (knappen Hela sekvensen): väntan, vägen till skon, alla givar, vägen hem och väntan. */
const HELA = !!SEKVENS && SEKVENS.join() === helaSekvensen(FINNS, DOCKA, SAMLING, KALLA).join();
/** Rundan som knappen Öppningsgiv spelar är den som spelas: också när den är öppnad ur en tagning, som bär rörelserna vid namn. */
const HELRUNDAN = !!SEKVENS && !HELA && (() => { const r = rundaAv(HELRUNDA); return typeof r !== 'string' && SEKVENS.join() === rundansSekvens(r).join(); })();
/** Det som följer med när sidan laddas om med samma runda (en annan docka eller källa): händelserna och fröet. */
const RUNDVAL: Record<string, string> | null = RUNDA ? {runda: RUNDA.text, ...(FRO === null ? {} : {fro: String(FRO)})} : null;
/**
 * Det som läggs ovanpå rörelsen här, bara i bilden: ändringarna han drar i, farten per del och de små egna rörelserna (och
 * uttrycken, nedan). Rörelserna ändras aldrig från editorn (de görs om ur lyftet); det som ligger ovanpå sparar han som en
 * tagning, och en öppnad tagning lägger tillbaka sitt.
 */
const livVidStart = KALLSEGMENT && !OPPNAD && !adress.has('liv') ? undefined : livVidOppning(adress, OPPNAD?.tagning);
const lager: {andringar: Andring[]; fart?: number[]; liv?: Liv} = {andringar: OPPNAD ? structuredClone(OPPNAD.tagning.andringar) : [], liv: livVidStart};
// (tagningens fart är en per del: har rörelsen fått andra delar sedan den sparades spelas den i sin egen takt, och det sägs)
if (OPPNAD?.tagning.fart) { if (OPPNAD.tagning.fart.length === foljd.delar.length) lager.fart = [...OPPNAD.tagning.fart]; else inteSa.push('Rörelsen har andra delar nu än när tagningen sparades: farten per del följde inte med.'); }
// Takten: farten per del. `tid` och DUR är filmens tid (det tidslinjen visar); ändringarna och rutorna räknas i
// grundrörelsens tid, som tak.grund(tid) ger. Utan en fart han har satt spelas rörelsen i sin egen takt (rorelse.ts takt).
const taktNu = () => takt(foljd, lager.fart);
let tak = taktNu(), DUR = tak.langd;
/** Ändringarna, farten (null: rörelsens egen), de små rörelserna och uttrycken (det som hålls och de lagda) som ett stycke text: det som ångras. */
const ogonblick = () => JSON.stringify([lager.andringar, tak.forval ? null : tak.fart, lager.liv ?? null, hallet(), lagda]);

// ---- scenen ----------------------------------------------------------------------------------------------------
const canvas = $<HTMLCanvasElement>('#bild');
/** Utseendet 'nyckel' (?utseende=nyckel): rena färger på bakgrund, bord och kort, för film där dealern ska skiljas ut (scen.ts). */
const UTSEENDE: Utseende = query.get('utseende') === 'nyckel' ? 'nyckel' : 'vanligt';
/** Kortets rygg med nyckelfärgerna (?rygg=rod: röd med vit kant, scen.ts), eller null för spårkortets gula. */
const RYGG = UTSEENDE === 'nyckel' && query.get('rygg') === 'rod' ? 'rod' as const : null;
// Ett öppnat original behåller den låda som faktiskt filmades; en ny insamling behöver den genom hela rörelsen.
const NYCKELSLASK = UTSEENDE === 'nyckel' && (OPPNAD ? OPPNAD.tagning.utseende.slask === true
  : query.get('slask') === '1' || RORELSERNA.some(r => r.rorelse.made?.moment?.id === 'KORT-IN'));

/**
 * Den fria kamerans läge och punkten den vrids kring, sex tal i meter på tiondels millimeter: adressens `vy` och tagningens.
 * (på millimetern flyttade sig en närbild med smal lins 5 bildpunkter när tagningen öppnades igen)
 */
const friVy = () => [...camera.position.toArray(), ...orbit.target.toArray()].map(n => Math.round(n * 10000) / 10000);
/** Livebordets lins (lodrät bildvinkel i grader, scen.ts kameraVy): den fria kameran har den när inget annat sägs. */
const SPELETS_LINS = kameraVy('spel').fov;
/**
 * Den fria kamerans egen lins (`lins` nedan) på tusendels grad, eller null när den är livebordets: adressens `lins` och
 * tagningens. Den fria kameran behåller linsen från kameran den drogs ur (sidans är smal, 24 m bort) eller närbildens.
 */
const egenLins = () => Math.abs(lins - SPELETS_LINS) > 5e-4 ? Math.round(lins * 1000) / 1000 : null;
/** Den fria kameran i adressens ord (tagning.ts friAdress): läget och punkten den vrids kring, linsen när den är en egen, och kameran den drogs ur. */
const friOrd = (): Record<string, string> => friAdress({vy: friVy(), lins: egenLins(), ur});
/** Sidans adress med ett annat val, och de val som ska följa med när den laddas om. */
// Dockan står alltid i adressen. Ett tomt värde tar bort ordet.
// Den fria kameran följer med som `vy`, `lins` och `ur` (dess läge, punkten den vrids kring, linsen och kameran den drogs ur),
// så att han ser samma bild när sidan laddas om av ett byte av docka eller plats (friFranAdressen nedan).
// En öppnad tagning följer inte med: ett annat val är en annan rörelse eller docka, och det tagningen lade ovanpå hör till sin.
const medVal = (val: Record<string, string>) => { const q = new URLSearchParams({docka: DOCKA, plats: String(NUPLATS), kamera, ...(kamera === 'fri' ? friOrd() : {}), ...(UTSEENDE === 'nyckel' ? {utseende: UTSEENDE, ...(RYGG ? {rygg: RYGG} : {})} : {}), ...(KORTLAGER ? {kortlager: '1'} : {}), ...(KALLA ? {kalla: KALLA} : {}), ...val});
  if (visaFingerleder.checked) q.set('fingerleder', '1');
  for (const [k, v] of [...q]) if (!v && k !== 'bordskort') q.delete(k); return q.toString(); };
const scen: Scen = await byggScen(canvas, foljd.hip, stallning(foljd, 0, []), laddarText, UTSEENDE, DOCKA, FORSTA.doll, !!FORSTA.kallsegment, NYCKELSLASK);
const {camera, scene, renderer} = scen;
const visaFingerleder = $<HTMLInputElement>('#fingerleder');
visaFingerleder.checked = query.get('fingerleder') === '1';
const fingerpunkter = fingerleder(scen.figure.root);
scene.add(fingerpunkter.punkter);

// Handtagen: små kulor som syns genom kroppen och bordet, lika stora i bilden var de än är (radien i bildpunkter).
const FARG: Record<Led, number> = {hogerHand: 0x7fd6c4, vansterHand: 0x7fd6c4, hogerArmbage: 0xe2bd6c, vansterArmbage: 0xe2bd6c, blick: 0xb59cf0};
const KULA = {vanlig: 7, vald: 10}, BLICK = 0.6;
const handtag = Object.fromEntries(LEDER.map(led => { const m = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({color: FARG[led], transparent: true, opacity: 0.85, depthTest: false}));
  m.renderOrder = 10; m.userData.led = led; scene.add(m); return [led, m]; })) as Record<Led, T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>>;
const blicklinje = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineDashedMaterial({color: 0xb59cf0, dashSize: 0.03, gapSize: 0.02, transparent: true, opacity: 0.7, depthTest: false}));
blicklinje.renderOrder = 9; scene.add(blicklinje);

const orbit = new OrbitControls(camera, canvas); orbit.enableDamping = false; orbit.zoomSpeed = 0.8;
const flytta = new TransformControls(camera, canvas); flytta.setSize(0.75); flytta.setSpace('world'); scene.add(flytta.getHelper());
// Pilarna drar i en osynlig punkt som står där den valda kulan står när han tar tag. Kulorna står alltid där lederna
// faktiskt är, också medan han drar: en armbåge kan bara stå på sin cirkel kring linjen axel–handled, och spärren håller
// emot, så kulan visar var leden följer och pilarna var musen är.
const dragpunkt = new T.Object3D(); scene.add(dragpunkt);

// ---- läget ----------------------------------------------------------------------------------------------------
/** Där tidslinjen står när sidan laddas: ?t=<sekunder>, eller början av delen ?del=<nummer> (sist: den sista), annars rörelsens början. */
const BORJAN = (() => { const del = query.get('del'), d = del === 'sist' ? tak.delar.at(-1) : del ? tak.delar[Number(del) - 1] : undefined; return d ? d.fran : Number(query.get('t')) || 0; })();
let tid = Math.max(0, Math.min(DUR, BORJAN)), spelar = false, fart = 1, slinga = !RUNDPLAN;
let kamera: Kamera = somKamera(query.get('kamera')) ?? 'spel';
/**
 * Linsen scenen har för kameran som visas (lodrät bildvinkel i grader, före fönstrets egen vidgning): den namngivna
 * kamerans, eller den fria kamerans, som behåller den från kameran den drogs ur eller närbilden den fick (setKamera, nara).
 */
let lins = SPELETS_LINS;
/**
 * Den namngivna kamera som scenen senast fick (setKamera, nara): den fria kameran drogs ur den och behåller dess bild i
 * fönstret (scen.ts storlek: Uppifrån vidgas inte när fönstret är smalare än filmens ruta, de andra gör det). Tagningen och
 * adressen bär den, så att den fria öppnas med samma bild.
 */
let ur: Exclude<Kamera, 'fri'> = 'spel';
// Blicken är rörelsens egen, den riktiga dealerns ur filmen, hela tiden: den följer inte den valda kameran, så att samma
// rörelse filmas från varje kamera och två klipp som möts i ett ankare har samma huvud.
let vald: Led | null = null, lage: 'flytta' | 'vrida' = 'flytta', varar = VARAR;
/** En inspelning som pågår: handtagen är dolda och Esc avbryter; `id` är serverns inspelning som tar emot bilder just nu. */
type Inspelningen = {avbryt: boolean; id: string | null};
let inspelning: Inspelningen | null = null;
// Går sidan mitt i en inspelning avbryts den hos servern, så att dess namn inte står upptaget (inspelning-sidan.ts).
avbrytNarSidanGar(window, () => inspelning?.id ?? null);
const angraLista: string[] = [];
let nu: Frame = stallning(foljd, tak.grund(tid), lager.andringar, lager.liv, undefined, tak);
/**
 * Kroppens gränser (kroppens-granser.ts; Jakob 2026-11-26 om en armbåge dragen in i bålen: "Sånna här rörelser ska ju bara inte
 * gå"): mätta på dockan när bordet har kommit. Det han drar i stannar vid kroppen, bordet och vad en led kan, och
 * `stoppNu` är vad som hölls emot i ställningen som visas.
 */
let granser: Granser | undefined, stoppNu: Stopp[] = [];
const nyId = () => Math.random().toString(36).slice(2, 9);
const visaKulor = () => $<HTMLInputElement>('#kulor').checked;

/** Ansiktsformer på prov, från ett verktyg (window.editor.ansikte): läggs över rutans ansikte i bilden tills de tas bort, för den som vill se en form på modellen. */
let provansikte: Ansikte | null = null;
/**
 * Uttrycken i ansiktet (rorelse.ts UTTRYCK och medUttryck), ovanpå rörelsen och bara i bilden: de rör inte rörelsens
 * punkter, och sparas med tagningen. `lagda` ligger i filmens tid (window.editor.uttryck med en tid, eller uttrycksserie); `hallna`
 * är de han har valt i panelen eller ett verktyg har satt utan tid, i klockans sekunder (urTid), så att ett uttryck han
 * väljer tonas in och det förra ut också när rörelsen står still. Under en stilla inspelning går de lagda på
 * `uttrycksklocka` i stället för tidslinjen.
 */
let lagda: LagtUttryck[] = OPPNAD ? structuredClone(OPPNAD.tagning.uttryck.lagda) : [], hallna: LagtUttryck[] = [], uttrycksklocka: number | null = null, visatAnsikte: Ansikte | null = null;
/** Uttrycket som hålls (det som står kvar tills han tar bort det), som tagningen och ångralistan bär det. */
const hallet = (): {namn: Uttrycksnamn; styrka: number} | null => { const u = hallna.find(x => x.till === Infinity); return u ? {namn: u.namn, styrka: u.styrka} : null; };
const urTid = () => performance.now() / 1000;
function medAnsiktet(f: Frame): Frame { const klocka = urTid(); hallna = hallna.filter(u => u.till > klocka);
  const m = medUttryck(medUttryck(f, lagda, uttrycksklocka ?? tid), hallna, klocka); return provansikte ? {...m, a: {...m.a, ...provansikte}} : m; }
/** Ett hållet uttryck tonas in eller ut just nu: bilden ritas om i varje ruta tills det står still. */
const tonas = () => { const klocka = urTid(); return hallna.some(u => klocka < u.fran + u.in || u.till < Infinity); };
/**
 * Väljer ett uttryck att hålla (null eller 'neutral': inget). `mjukt` tonar det in och de förra ut, med uttryckets egna
 * tider (en blinkning blinkar en gång och är sedan borta); annars är det på genast, för ett verktyg som tar en bild.
 */
function hall(namn: Uttrycksnamn | null, styrka = 1, mjukt = false) {
  const klocka = urTid();
  if (!mjukt) hallna = []; else for (const u of hallna) if (u.till === Infinity) u.till = klocka + u.ut;
  if (namn && namn !== 'neutral') hallna.push(lagUttryck(namn, styrka, mjukt ? klocka : -Infinity, mjukt && namn === 'blinkning' ? undefined : Infinity));
  visaUttryck(); visaTagning();
}
/** Knapparna för uttrycken i panelen: det som hålls är valt. */
function visaUttryck() { const pa = new Set(hallna.filter(u => u.till === Infinity).map(u => u.namn));
  document.querySelectorAll<HTMLButtonElement>('#uttryck button').forEach(b => b.classList.toggle('vald', b.dataset.uttryck === 'neutral' ? !pa.size : pa.has(b.dataset.uttryck as Uttrycksnamn))); }
// Bilden vid tiden som visas (rorelse.ts bilden): dockan, korten som har lagts i en sekvens och nästa kort i skons mynning,
// där standarden har kortet i skon, så snart rörelsens eget kort har lämnat den: genom hela given och sekvensens skarvar, så
// att skon ser likadan ut i varje skarv (domaren 2026-11-28). Aldrig där en rörelses första ruta har kortet: ett klipp ur
// handbytet har det i handen. Med korten som ett lager (KORTLAGER) ritas av de lagda korten bara det som ligger i ankaret rörelsen började i.
function stall() { const b = bilden(foljd, tak.grund(tid), lager.andringar, lager.liv, granser, tak, KORTLAGER); nu = b.frame; stoppNu = b.stopp; const visad = medAnsiktet(nu); visatAnsikte = visad.a ?? null; scen.pose(visad, foljd.hip);
  if (foljd.kallsegment) scen.synlig('kort', false);
  scen.lagda(b.lagda); scen.nasta(b.nasta); visaStopp(); }
/** En rad i bilden om vad som tog emot, i vanliga ord; borta när inget stoppas och under en inspelning. */
function visaStopp() { const box = $('#stopp'), text = inspelning ? '' : [...new Set(stoppNu.map(s => s.text))].join(' '); box.textContent = text; box.style.display = text ? 'block' : 'none'; }
/** Handtagen där mannens leder och blicken är nu (utom det som dras). */
function handtagTill() {
  fingerpunkter.uppdatera(!inspelning && visaFingerleder.checked);
  // Blickens kula står BLICK meter framför ansiktet åt det håll han ser (blickpunkten själv kan ligga i kameran).
  const huvud = scen.bone('Head'), blick = new T.Vector3(...(nu.g as V3)).sub(new T.Vector3(...(nu.h as V3))).normalize().multiplyScalar(BLICK).add(huvud);
  const plats: Record<Led, T.Vector3> = {hogerHand: scen.bone('RightHand'), vansterHand: scen.bone('LeftHand'), hogerArmbage: scen.bone('RightForeArm'), vansterArmbage: scen.bone('LeftForeArm'), blick};
  // Blickens kula står mellan honom och kameran och skymmer bordet: den syns bara när Blicken är vald.
  for (const led of LEDER) { const m = handtag[led]; m.position.copy(plats[led]); m.visible = !inspelning && (led === 'blick' ? vald === 'blick' : visaKulor() || vald === led);
    m.material.opacity = vald === led ? 1 : 0.8; }
  if (vald && !drag) { dragpunkt.position.copy(handtag[vald].position); dragpunkt.quaternion.copy(ringen(vald)); }
  blicklinje.geometry.setFromPoints([huvud, handtag.blick.position]); blicklinje.computeLineDistances(); blicklinje.visible = !inspelning && vald === 'blick';
  flytta.getHelper().visible = !inspelning && vald !== null;
}
function kulstorlek() {
  const h = canvas.clientHeight || 1, per = 2 * Math.tan(camera.fov * Math.PI / 360) / h;
  for (const led of LEDER) { const m = handtag[led]; m.scale.setScalar(camera.position.distanceTo(m.position) * per * (led === 'blick' ? KULA.vanlig : vald === led ? KULA.vald : KULA.vanlig)); }
}
const visa = () => { ram(); kulstorlek(); renderer.render(scene, camera); };
let ritas = false;
function rita() { if (ritas) return; ritas = true; requestAnimationFrame(() => { ritas = false; visa(); }); }
function ritaNu() { stall(); handtagTill(); visa(); }

// ---- tiden och uppspelningen ------------------------------------------------------------------------------------
function setTime(t: number) { tid = Math.max(0, Math.min(DUR, t)); stall(); handtagTill(); visaTid(); visaVarar(); rita(); }
/**
 * Slingan: i slutet står han stilla en stund vid skon, och sedan börjar rörelsen om i vilan och står en stund där, så
 * att omstarten syns som en omstart och inte som ett ryck i rörelsen (från skon till vilan flyttar sig handlederna 17–18
 * cm och kortet 52 cm). Sekunder på klockan, vilken fart uppspelningen än har.
 */
const SLINGA = {slut: 0.8, borjan: 0.4};
let förra = 0, stillaKvar = 0, omstart = false, antalHallna = 0;
function steg(now: number) {
  if (spelar) { const dt = Math.min(0.1, (now - förra) / 1000);
    if (stillaKvar > 0) { stillaKvar -= dt; if (stillaKvar <= 0 && omstart) { omstart = false; stillaKvar = SLINGA.borjan; setTime(0); } }
    else { const t = tid + dt * fart; if (t < DUR) setTime(t); else { setTime(DUR); if (slinga) { stillaKvar = SLINGA.slut; omstart = true; } else spela(false); } } }
  else if (!inspelning && (tonas() || hallna.length !== antalHallna)) { stall(); visa(); } // ett uttryck tonas in eller ut medan rörelsen står still
  antalHallna = hallna.length; förra = now; requestAnimationFrame(steg);
}
function spela(på: boolean) { spelar = på; stillaKvar = 0; omstart = false; $('#spela').textContent = på ? '❚❚ Paus' : '▶ Spela';
  if (på) { förra = performance.now(); if (tid >= DUR - 1e-6) setTime(0); } }

// ---- kamerorna ---------------------------------------------------------------------------------------------------
function setKamera(k: Kamera) {
  kamera = k;
  if (k !== 'fri') { scen.setKamera(k); ur = k; lins = kameraVy(k).fov; const dir = new T.Vector3(); camera.getWorldDirection(dir); orbit.target.copy(camera.position).addScaledVector(dir, k === 'topp' ? 2.1 : k === 'sida' ? camera.position.distanceTo(new T.Vector3(...kameraVy('sida').mot)) : 1.95); orbit.update(); }
  else friUpp();
  document.querySelectorAll<HTMLButtonElement>('#kameror button').forEach(b => b.classList.toggle('vald', b.dataset.kamera === k)); ram(); rita(); visaTagning();
}
/**
 * Den fria kameran står med världens upp, riktad mot punkten den vrids kring: så ger dess läge och den punkten (tagningens
 * `vy`) samma bild varje gång. Livebordets egen kamera är rullad och lutar med sin upp (scen.ts); dragen ur den med den
 * uppen kvar lutade bilden allt mer ju längre han vred, och tagningen öppnades rak.
 */
function friUpp() { camera.up.set(0, 1, 0); camera.lookAt(orbit.target); }
/**
 * Den fria kameran där den stod: dragen ur kameran `u` (scenen ger den dess bild i fönstret), med linsen `l`, i läget `pos`
 * riktad mot `mot` (utan dem där kameran `u` står). Samma tal ger samma bild: så öppnas en tagning och en adress, och så
 * kommer den tillbaka efter en inspelning genom andra kameror.
 */
function stallFri(u: Exclude<Kamera, 'fri'>, l: number, pos?: T.Vector3, mot?: T.Vector3) {
  setKamera(u); lins = l; scen.bildvinkel(l);
  if (pos && mot) { camera.position.copy(pos); orbit.target.copy(mot); }
  setKamera('fri'); orbit.update();
}
/** Spelets bild som en ram i fönstret, när kameran är en plats vid bordet (plats 4 är spelets egen). */
function ram() { const r = scen.filmRam(), box = $('#ram'), plats = kameransPlats(kamera); box.style.display = plats && !inspelning ? 'block' : 'none'; Object.assign(box.style, {left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px'});
  if (plats) box.firstElementChild!.textContent = plats === 4 ? 'Livebordets bild' : `Bilden från plats ${plats}`; }
/**
 * Kameran nära en hand eller kortet som de står nu, för den som granskar fingrarna: den fria kameran `fran` meter från
 * handens mitt (förvalet snett uppifrån spelarnas sida), riktad mot den. 'ansikte' är nära ansiktet, för den som granskar
 * en blinkning eller en min: utan `fran` står kameran 0,42 m bort åt det håll han ser, så att ansiktet syns rakt framifrån
 * också när han ser ned mot skon.
 */
type Nara = 'hogerHand' | 'vansterHand' | 'kort' | 'ansikte';
function nara(vad: Nara, fran?: V3, vinkel?: number) {
  const v = (p: number[]) => new T.Vector3(p[0], p[1], p[2]), hand = vad === 'kort' || vad === 'ansikte' ? null : nu[vad === 'hogerHand' ? 'R' : 'L'];
  // Ansiktets mitt: strax under linjen mellan ögonen (ögonens leder), eller för en modell utan dem framför huvudets led.
  const ogon = ['eyeL', 'eyeR'].map(n => scen.figure.root.getObjectByName(n)?.getWorldPosition(new T.Vector3())).filter((p): p is T.Vector3 => !!p);
  const ansikte = () => ogon.length ? ogon.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / ogon.length).add(new T.Vector3(0, -0.03, 0)) : scen.bone('Head').add(new T.Vector3(0, 0.05, 0.08));
  const mal = hand ? v(hand.w).add(v(hand.p[9])).multiplyScalar(0.5) : vad === 'kort' ? v(nu.card.c) : ansikte();
  const franNu = fran ? v(fran) : vad === 'ansikte' ? v(nu.g).sub(mal).normalize().multiplyScalar(0.42) : new T.Vector3(0, 0.2, 0.36);
  scen.setKamera('spel'); ur = 'spel'; // spelets bildvinkel, inte den förra kamerans (sidans eller uppifrån)
  if (vinkel) scen.bildvinkel(vinkel); // (eller en smalare, för en närbild längre ifrån: nära med spelets lins ser handen bred och utdragen ut)
  lins = vinkel || SPELETS_LINS;
  kamera = 'fri'; camera.position.copy(mal).add(franNu); camera.up.set(0, 1, 0); camera.lookAt(mal); orbit.target.copy(mal); orbit.update(); scen.storlek();
  document.querySelectorAll<HTMLButtonElement>('#kameror button').forEach(b => b.classList.toggle('vald', b.dataset.kamera === 'fri')); ram(); rita(); visaTagning();
}
orbit.addEventListener('start', () => { if (kamera !== 'fri') { kamera = 'fri'; friUpp(); document.querySelectorAll<HTMLButtonElement>('#kameror button').forEach(b => b.classList.toggle('vald', b.dataset.kamera === 'fri')); ram(); } });
orbit.addEventListener('change', rita);
orbit.addEventListener('end', () => visaTagning()); // (den fria kamerans läge hör till tagningen)

// ---- ändringarna ----------------------------------------------------------------------------------------------
/** Läget som det är nu läggs i ångralistan, före en ändring. */
const minns = () => { angraLista.push(ogonblick()); if (angraLista.length > 200) angraLista.shift(); };
function ändrat() { stall(); handtagTill(); visaLista(); visaStatus(); visaVarar(); visaTid(); rita(); visaTagning(); }
/** Takten räknas om efter en ny fart; tidslinjen står kvar i samma ögonblick av rörelsen. */
function nyTakt() { const grundtid = tak.grund(tid); tak = taktNu(); DUR = tak.langd; tid = tak.ut(grundtid); visaDelar(); }
function tillOgonblick(text: string) { const [andringar, fart, liv, halls, lagt] = JSON.parse(text) as [Andring[], number[] | null, Liv | null, ReturnType<typeof hallet>, (Omit<LagtUttryck, 'fran' | 'till'> & {fran: number | null; till: number | null})[]];
  lager.andringar = andringar; lager.fart = fart ?? undefined; lager.liv = liv ?? undefined;
  // (ett uttryck som står kvar har ingen sluttid, och texten har inget tal för det: null)
  lagda = lagt.map(u => ({...u, fran: u.fran ?? -Infinity, till: u.till ?? Infinity})); if (JSON.stringify(halls) !== JSON.stringify(hallet())) hall(halls?.namn ?? null, halls?.styrka); nyTakt(); visaLiv(); }
/** De små egna rörelserna (rorelse.ts medLiv): vilka som är på, och slumpens frö; ett nytt frö lägger dem på andra ställen. */
function visaLiv() {
  const val = lager.liv?.delar ?? [];
  document.querySelectorAll<HTMLInputElement>('#liv input').forEach(c => { c.checked = val.includes(c.dataset.liv as Livsdel); });
  $<HTMLButtonElement>('#liv-slumpa').disabled = !val.length;
  $<HTMLButtonElement>('#liv-alla').disabled = val.length === LIVSDELAR.length;
  $<HTMLButtonElement>('#liv-av').disabled = !val.length;
}
let livsFro = lager.liv?.fro ?? 1;
function sattLiv(delar: readonly Livsdel[], fro = lager.liv?.fro ?? livsFro) {
  minns(); livsFro = fro;
  lager.liv = delar.length ? {fro, delar: LIVSDELAR.filter(d => delar.includes(d))} : undefined;
  visaLiv(); ändrat();
}
/** Farten för en del: 1 är grundrörelsens, 1,5 en och en halv gång så fort (Jakob 2026-11-26). */
function sattFart(del: number, ganger: number) {
  if (!foljd.delar[del] || !(ganger > 0)) return; const fart = [...tak.fart]; fart[del] = Math.max(FART.minst, Math.min(FART.mest, Math.round(ganger * 1000) / 1000));
  if (fart[del] === tak.fart[del]) { visaDelar(); return; } minns(); lager.fart = fart; nyTakt(); ändrat();
}
// Återställningen (Jakob 2026-11-26: "en resetknapp så att vi kan återgå till rörelserna som finns"). Den går att ångra;
// rörelsen själv kan editorn aldrig ändra.
/** Alla ändringar, uttrycken och de små egna rörelserna tas bort och farten blir rörelsens egen: kvar är rörelsen som den är. En sparad tagning rörs inte. */
const ärGrund = () => !lager.andringar.length && tak.forval && !lager.liv?.delar.length && !hallet() && !lagda.length;
function tillGrund() { if (ärGrund()) return; minns(); lager.andringar = []; lager.fart = undefined; lager.liv = undefined; lagda = []; hall(null); nyTakt(); visaLiv(); välj(null); ändrat(); }
/**
 * Ändringen för en led som gäller just nu: den närmaste av ledens ändringar inom NARA sekunder (filmens) från där
 * tidslinjen står, om det finns en. Ett drag där ändrar den i stället för att lägga en ny, nästan ovanpå (efter ett drag i
 * tidslinjen står den sällan på exakt samma ruta).
 */
const NARA = 0.1;
const härNu = (led: Led) => { let bast: Andring | null = null, avst = NARA; for (const a of lager.andringar) { const d = Math.abs(tak.ut(a.tid) - tid); if (a.led === led && d < avst) { avst = d; bast = a; } } return bast; };
function ångra() { const förra = angraLista.pop(); if (förra === undefined) return; tillOgonblick(förra); ändrat(); }
function taBort(id: string) { minns(); lager.andringar = lager.andringar.filter(a => a.id !== id); ändrat(); }
/** En ändring där tidslinjen står, eller vid filmens tid `a.tid`; den läggs i grundrörelsens tid. */
function läggTill(a: Partial<Andring> & {led: Led}): string {
  if (!LEDER.includes(a.led)) throw Error(`Ingen led ${a.led}.`);
  minns(); const ny: Andring = {id: nyId(), tid: tak.grund(a.tid ?? tid), led: a.led, flytt: (a.flytt ?? [0, 0, 0]) as V3, vrid: a.vrid ?? null, varar: a.varar ?? varar}; lager.andringar.push(ny); ändrat(); return ny.id;
}

// skala: blickens kula står närmare än blickpunkten, så dess förflyttning förstoras till blickpunktens avstånd, och
// delas med ändringens vikt där tidslinjen står (en ändring strax bredvid verkar lite mindre här än vid sin egen tid).
let drag: {led: Led; a: Andring; start: T.Vector3; startQ: T.Quaternion; flytt0: V3; vrid0: Q | null; ny: boolean; skala: number} | null = null;
flytta.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; });
flytta.addEventListener('mouseDown', () => {
  if (!vald) return; spela(false); minns(); let a = härNu(vald), ny = false; // ett drag görs i den ruta som syns
  if (!a) { a = {id: nyId(), tid: tak.grund(tid), led: vald, flytt: [0, 0, 0], vrid: null, varar}; lager.andringar.push(a); ny = true; }
  const m = dragpunkt; if (lage === 'vrida') m.quaternion.copy(ringen(vald));
  const skala = (vald === 'blick' ? Math.hypot(nu.g[0] - nu.h[0], nu.g[1] - nu.h[1], nu.g[2] - nu.h[2]) / BLICK : 1) / Math.max(0.2, vikt(a, tak.grund(tid), tak.ut));
  drag = {led: vald, a, start: m.position.clone(), startQ: m.quaternion.clone(), flytt0: [...a.flytt] as V3, vrid0: a.vrid ? [...a.vrid] as Q : null, ny, skala};
});
flytta.addEventListener('objectChange', () => {
  if (!drag) return; const m = dragpunkt;
  if (lage === 'flytta') { const d = m.position.clone().sub(drag.start).multiplyScalar(drag.skala); drag.a.flytt = [drag.flytt0[0] + d.x, drag.flytt0[1] + d.y, drag.flytt0[2] + d.z]; }
  else { const q = m.quaternion.clone().multiply(drag.startQ.clone().invert()); if (drag.vrid0) q.multiply(new T.Quaternion(...drag.vrid0)); drag.a.vrid = [q.x, q.y, q.z, q.w]; }
  stall(); handtagTill(); rita();
});
flytta.addEventListener('mouseUp', () => {
  if (!drag) return; const a = drag.a, rörd = Math.hypot(...a.flytt.map((n, i) => n - drag!.flytt0[i])) > 1e-5 || JSON.stringify(a.vrid) !== JSON.stringify(drag.vrid0);
  if (!rörd) { if (drag.ny) lager.andringar = lager.andringar.filter(x => x !== a); angraLista.pop(); drag = null; handtagTill(); rita(); return; }
  slapp(a); drag = null; ändrat();
});
/**
 * Som när han släpper musen: ändringen blir det som faktiskt blev (där spärren höll emot, och en armbåge alltid: den
 * läggs på sin cirkel), så att nästa drag börjar där armen står, och en ändring som inte syns tas bort: en armbåge som
 * flyttar sig mindre än 1 mm (dragen längs armen, som kroppen inte läser), eller en ändring tillbaka där den började.
 * Sant om ändringen står kvar.
 */
function slapp(a: Andring): boolean {
  const blev = granser ? somDenBlev(foljd, a, lager.andringar, lager.liv, granser, tak) : null; if (blev) { a.flytt = blev.flytt; a.vrid = blev.vrid; }
  const armbage = a.led === 'hogerArmbage' || a.led === 'vansterArmbage', vriden = !!a.vrid && Math.abs(a.vrid[3]) <= 0.999999;
  const syns = vriden || Math.hypot(...a.flytt) >= (armbage && blev ? 0.001 : 1e-6);
  if (!syns) lager.andringar = lager.andringar.filter(x => x !== a);
  return syns;
}
/**
 * Ringarna som vrider en hand (läget Vrida): x längs underarmen som kroppen står (från armbågen till handleden), y ut ur
 * handflatan, z tvärs handen, så att den ena ringen vrider handen kring underarmen och de andra kring handleden. (Förut
 * stod ringarna efter rummets axlar.) I läget Flytta, och för armbågarna och blicken, rummets axlar.
 */
function ringen(led: Led): T.Quaternion {
  if (lage !== 'vrida' || (led !== 'hogerHand' && led !== 'vansterHand')) return new T.Quaternion();
  const s = led === 'hogerHand' ? 'R' : 'L', ben = s === 'R' ? 'Right' : 'Left', p = nu[s].p, v = (q: number[]) => new T.Vector3(q[0], q[1], q[2]);
  const x = scen.bone(`${ben}Hand`).sub(scen.bone(`${ben}ForeArm`)).normalize();
  const palm = new T.Vector3().crossVectors(v(p[5]).sub(v(p[0])), v(p[17]).sub(v(p[0]))).multiplyScalar(s === 'R' ? 1 : -1), y = palm.sub(x.clone().multiplyScalar(palm.dot(x)));
  if (y.lengthSq() < 1e-10) return new T.Quaternion();
  y.normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)));
}

function välj(led: Led | null) {
  if (led) spela(false); // en kula väljs i den ruta som syns: bilden står still medan han drar
  vald = led; if (led !== 'hogerHand' && led !== 'vansterHand' && lage === 'vrida') sättLäge('flytta');
  if (led) { dragpunkt.position.copy(handtag[led].position); dragpunkt.quaternion.copy(ringen(led)); flytta.attach(dragpunkt); flytta.setMode(lage === 'vrida' ? 'rotate' : 'translate'); } else flytta.detach();
  document.querySelectorAll<HTMLButtonElement>('#leder button').forEach(b => b.classList.toggle('vald', b.dataset.led === led));
  $<HTMLButtonElement>('[data-lage=vrida]').disabled = !(led === 'hogerHand' || led === 'vansterHand');
  handtagTill(); visaVarar(); visaLista(); rita();
}
function sättLäge(l: 'flytta' | 'vrida') { lage = l; flytta.setMode(l === 'vrida' ? 'rotate' : 'translate'); flytta.setSpace(l === 'vrida' ? 'local' : 'world'); dragpunkt.quaternion.copy(vald ? ringen(vald) : new T.Quaternion());
  document.querySelectorAll<HTMLButtonElement>('#lagen button').forEach(b => b.classList.toggle('vald', b.dataset.lage === l)); rita(); }

// Klick i bilden: en kula väljs (och dras sedan i pilarna); ett klick på tomma ytan släpper den valda.
const pek = new T.Raycaster(), ner = {x: 0, y: 0, på: false};
canvas.addEventListener('pointerdown', e => {
  ner.x = e.clientX; ner.y = e.clientY; ner.på = flytta.axis !== null;
  if (flytta.axis !== null) { orbit.enabled = false; return; } // pilarna tar det
  const r = canvas.getBoundingClientRect(); pek.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  const hit = pek.intersectObjects(LEDER.map(l => handtag[l]).filter(m => m.visible))[0];
  if (hit) { ner.på = true; orbit.enabled = false; välj(hit.object.userData.led as Led); }
}, {capture: true});
window.addEventListener('pointerup', e => { if (!drag && !inspelning) orbit.enabled = true; if (!ner.på && Math.hypot(e.clientX - ner.x, e.clientY - ner.y) < 4 && e.target === canvas && vald) välj(null); ner.på = false; });

// ---- panelen ----------------------------------------------------------------------------------------------------
const rundtid = $<HTMLInputElement>('#rundtid'), rundstadium = $<HTMLSelectElement>('#rundstadium');
const rundansSchemarader: {rad: HTMLElement; marke: HTMLElement; filer: string[]}[] = [];
let markeradRundfil: string | null = null;
function visaRundansSchemarad(fil: string) {
  if (fil === markeradRundfil) return;
  for (const {rad, marke, filer} of rundansSchemarader) {
    const aktiv = filer.includes(fil);
    rad.classList.toggle('vald', aktiv);
    marke.textContent = aktiv ? 'spelas nu' : 'ingår i rundan';
  }
  markeradRundfil = fil;
}
const rutaFranTid = (t: number) => Math.round(t * foljd.fps);
function hoppa(t: number) { spela(false); setTime(t); }
function rutaFramat(delta: number) {
  const ruta = delta > 0 ? Math.floor(tid * foljd.fps + 1e-8) + 1 : Math.ceil(tid * foljd.fps - 1e-8) - 1;
  hoppa(ruta / foljd.fps);
}
function visaTid() {
  $('#klocka').textContent = `${sek(tid)} av ${sek(DUR)}`;
  ($('#tidslinje .spets') as HTMLElement).style.left = `${tid / DUR * 100}%`;
  // Den del tidslinjen står i är markerad, i listan och på tidslinjen.
  const nuDel = klippVid(tak.delar, tid);
  if (rundensKlipp) {
    const klipp = rundensKlipp[nuDel], spann = tak.delar[nuDel];
    visaRundansSchemarad(SPELAS[nuDel]);
    rundtid.value = tid >= DUR - 1e-8 ? rundtid.max : String(rutaFranTid(tid));
    rundstadium.value = String(klipp.grupp);
    $('#rundklipp').textContent = spann.namn;
    $('#rundgrans').textContent = `${klipp.fran} → ${klipp.till} · ${sek(spann.fran)} – ${sek(spann.till)}`;
    rundtid.setAttribute('aria-valuetext', `${sek(tid)} · ${spann.namn}`);
    $<HTMLButtonElement>('#fore-ruta').disabled = tid <= 0;
    $<HTMLButtonElement>('#nasta-ruta').disabled = tid >= DUR - 1e-8;
    $<HTMLButtonElement>('#fore-rorelse').disabled = nuDel === 0;
    $<HTMLButtonElement>('#nasta-rorelse').disabled = nuDel === tak.delar.length - 1;
  }
  document.querySelectorAll('#delar li').forEach((li, i) => li.classList.toggle('nu', i === nuDel));
  document.querySelectorAll('#tidslinje .del').forEach((d, i) => d.classList.toggle('nu', i === nuDel));
}
function visaVarar() {
  const a = vald ? härNu(vald) : null, värde = a ? a.varar : varar, input = $<HTMLInputElement>('#varar');
  if (document.activeElement !== input) input.value = String(värde);
  $('#varar-text').textContent = `${värde.toFixed(2).replace('.', ',')} s åt varje håll`;
  $('#varar-om').textContent = a ? `Gäller ändringen av ${LEDNAMN[a.led].toLowerCase()} vid ${sek(tak.ut(a.tid))}.` : 'Gäller nästa ändring du gör.';
}
function visaLista() {
  const ul = $('#lista'); ul.replaceChildren();
  const alla = [...lager.andringar].sort((a, b) => a.tid - b.tid || a.led.localeCompare(b.led)), valdNu = vald ? härNu(vald) : null;
  if (!alla.length) { const li = document.createElement('li'); li.className = 'tom'; li.textContent = 'Inga ändringar ännu.'; ul.append(li); }
  for (const a of alla) {
    const li = document.createElement('li'), text = document.createElement('span'), cm = Math.round(Math.hypot(...a.flytt) * 1000) / 10, grader = a.vrid ? Math.round(2 * Math.acos(Math.min(1, Math.abs(a.vrid[3]))) * 180 / Math.PI) : 0;
    text.textContent = `${sek(tak.ut(a.tid))} · ${LEDNAMN[a.led]} · ${[cm ? `${String(cm).replace('.', ',')} cm` : '', grader ? `vriden ${grader}°` : ''].filter(Boolean).join(', ') || 'ingen skillnad'}`;
    const bort = document.createElement('button'); bort.textContent = 'Ta bort'; bort.title = 'Ta bort ändringen'; bort.onclick = e => { e.stopPropagation(); taBort(a.id); };
    li.onclick = () => { setTime(tak.ut(a.tid)); välj(a.led); };
    li.classList.toggle('har', a === valdNu); li.append(text, bort); ul.append(li);
  }
  $<HTMLButtonElement>('#angra').disabled = !angraLista.length;
  const linje = $('#tidslinje'); linje.querySelectorAll('.prick').forEach(p => p.remove());
  for (const a of alla) { const p = document.createElement('div'), t = tak.ut(a.tid); p.className = 'prick'; p.style.left = `${t / DUR * 100}%`; p.title = `${LEDNAMN[a.led]}, ${sek(t)}`; linje.append(p); }
}
function visaStatus() { const s = $('#status'), sv = foljd.sekvens, mm = (n: number) => String(n).replace('.', ',');
  // (givens märke först: vänsterhanden ensam eller handbyte, och vilken version; Jakob 2026-11-26: "det måste markeras")
  // (en runda: hur många kort, och det som saknas; varför varje steg valdes står vid delen i listan)
  if (RUNDA && sv) { s.textContent = `${ORD.namn} spelar en runda med ${RUNDA.kort} kort, från vilan och hem till vilan, med korten kvar. Där rörelserna möts hoppar dockan högst ${mm(Math.max(0, ...sv.skarvar.map(x => x.mm)))} mm.${RUNDA.saknas.length ? ` Saknas: ${RUNDA.saknas.map(x => x.vad).join(' ')}` : ''}`;
    s.className = RUNDA.saknas.length ? 'obs' : ''; $<HTMLButtonElement>('#till-grund').disabled = ärGrund(); return; }
  // (en lång sekvens, som en sparad runda, räknas i stället för att räknas upp: delarna står i listan)
  const k = FORSTA.kallsegment;
  s.textContent = k ? `${k.dealer === 'danilo' ? 'Danilo' : 'Frasse'} · ${k.id} · ${k.kat} · ${k.hand === 'H' ? 'höger hand' : k.hand === 'V' ? 'vänster hand' : 'huvud'}. Filmens ${sek(k.sekunder[0])}–${sek(k.sekunder[1])}. Båda armarna spelas i källans rytm. Fingerpunkter saknas i ${k.saknadeHandrutor.R} av ${k.antalRutor} rutor för höger hand och ${k.saknadeHandrutor.L} för vänster. Där använder dockan en neutral fingerform.` : (sv ? '' : markeText(FORSTA, GIVPLATS ?? PLATS)) + `${ORD.namn} spelar ${sv && SPELAS.length > 8 ? `${SPELAS.length} rörelser efter varandra i en tagning, med ${sv.lagda.length} kort, var och en som den är` : SPELAS.length > 1 ? `${SPELAS.map(rorelsensOrd).join(', ')} efter varandra i en tagning, var och en som den är` : `${rorelsensOrd(SPELAS[0])} som den är`}, från ankare till ankare i rörelsens egen takt, med rörelsens blick och min.${sv ? ` Korten som har lagts ligger kvar. Där rörelserna möts hoppar dockan högst ${mm(Math.max(0, ...sv.skarvar.map(x => x.mm)))} mm.` : ''}${sv?.broar.length ? ` Insatt där två rörelser inte möttes: ${sv.broar.map(b => `${rorelsensOrd(b.namn)} mellan ${rorelsensOrd(b.efter)} och ${rorelsensOrd(b.fore)}`).join('; ')}.` : ''}${FORSTA.doll && FORSTA.doll !== DOCKA ? ` Rörelsen är lyft för ${dockord(FORSTA.doll).namn}, inte för ${ORD.namn}.` : ''}`;
  s.className = sv?.broar.length ? 'obs' : '';
  $<HTMLButtonElement>('#till-grund').disabled = ärGrund(); }

/** Vad som kan spelas in: hela rörelsen, en del, eller given (kortet ut och handen tillbaka i samma film). Värdet är första och sista delen. */
const OMFANG = (): {varde: string; text: string; namn: string}[] => { const d = tak.delar, sist = d.length - 1, l = (a: number, b: number) => sek(d[b].till - d[a].fran);
  const slug = (s: string) => s.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9]+/g, '-');
  return [{varde: `0-${sist}`, text: `Hela rörelsen (${l(0, sist)})`, namn: 'hela'}, ...(sist ? d.map((x, i) => ({varde: `${i}-${i}`, text: `Bara ${x.namn.toLowerCase()} (${l(i, i)})`, namn: slug(x.namn)})) : []),
    ...(sist >= 2 ? [{varde: `1-${sist}`, text: d[1].namn.startsWith('Handbytet till plats') ? `Från handbytet: kortet till platsen och handen hem (${l(1, sist)})` : `Given: kortet ut och handen tillbaka (${l(1, sist)})`, namn: 'given'}] : [])]; };
/**
 * Delarna, i panelen och på tidslinjen, som de är med farten som gäller. I panelen en rad var: klick hoppar dit, och
 * längden går att skriva om (sekunder), vilket ändrar delens fart.
 */
function visaDelar() {
  if (rundensKlipp) {
    rundtid.max = String(Math.ceil(DUR * foljd.fps - 1e-8));
    $('#rundskarvar').replaceChildren(...tak.delar.map(d => new Option(d.namn, String(rutaFranTid(d.fran)))));
  }
  const ul = $('#delar'); ul.replaceChildren();
  tak.delar.forEach((d, i) => { const li = document.createElement('li'), nr = document.createElement('b'), namn = document.createElement('span'), längd = document.createElement('input'), s = document.createElement('small'), fart = tak.fart[i];
    const grundlängd = tak.spann[i].till - tak.spann[i].fran;
    // (i en runda: varför ordnaren valde steget; stegen är rörelserna i samma ordning, när ingen väg har satts in)
    const varfor = RUNDA && RUNDA.steg.length === tak.delar.length ? ` Valt av rundan: ${RUNDA.steg[i].varfor}.` : '';
    nr.textContent = `${i + 1}.`; namn.textContent = d.namn; li.title = `Börjar vid ${sek(d.fran)}. Rörelsen tar ${sek(grundlängd)} här${tak.forval ? ', i sin egen takt' : ''}.${varfor}`;
    längd.type = 'number'; längd.step = '0.1'; längd.min = (grundlängd / FART.mest).toFixed(1); längd.max = (grundlängd / FART.minst).toFixed(1); längd.value = (d.till - d.fran).toFixed(2); längd.title = 'Hur många sekunder delen ska ta. Skriv ett nytt tal för att göra den fortare eller långsammare.';
    längd.dataset.del = String(i);
    s.textContent = Math.abs(fart - 1) < 0.005 ? 's' : `s · ${Math.round(fart * 100)} %`; s.classList.toggle('andrad', !tak.forval);
    // Ett tomt fält, 0 eller ett tal utanför det delen kan ta sägs vid fältet; tomt och 0 ändrar ingenting.
    längd.onclick = e => e.stopPropagation(); längd.oninput = () => längd.setCustomValidity('');
    längd.onchange = () => { const sekunder = Number(längd.value), [lo, hi] = [grundlängd / FART.mest, grundlängd / FART.minst];
      if (!(sekunder > 0)) { visaDelar(); sagVidDel(i, `Skriv hur många sekunder delen ska ta, ett tal större än 0 (${sek(lo)} till ${sek(hi)}). Inget ändrades.`); return; }
      sattFart(i, grundlängd / sekunder); if (sekunder < lo - 1e-6 || sekunder > hi + 1e-6) sagVidDel(i, `Delen kan ta ${sek(lo)} till ${sek(hi)}; den tar nu ${sek(tak.delar[i].till - tak.delar[i].fran)}.`); };
    li.append(nr, namn, längd, s); li.onclick = () => { spela(false); setTime(tak.delar[i].fran); }; ul.append(li); });
  const linje = $('#tidslinje'), spets = linje.querySelector('.spets'); linje.querySelectorAll('.del').forEach(x => x.remove());
  for (const d of tak.delar) { const del = document.createElement('div'); del.className = 'del'; del.textContent = d.namn; del.style.left = `${d.fran / DUR * 100}%`; del.style.width = `calc(${(d.till - d.fran) / DUR * 100}% - 2px)`; linje.insertBefore(del, spets); }
  const val = $<HTMLSelectElement>('#inspela-del'), förr = val.value; val.replaceChildren(...OMFANG().map(o => { const x = document.createElement('option'); x.value = o.varde; x.textContent = o.text; return x; })); if (OMFANG().some(o => o.varde === förr)) val.value = förr;
}
/** Ett besked vid en dels längd i panelen (webbläsarens egen ruta vid fältet). */
function sagVidDel(i: number, text: string) { const f = document.querySelector<HTMLInputElement>(`#delar input[data-del="${i}"]`); if (!f) return; f.setCustomValidity(text); f.reportValidity(); }
// Tidslinjen: delarna med namn, en prick per ändring och spetsen där han står; dra i den för att gå i tiden.
{ const linje = $('#tidslinje'), spets = document.createElement('div'); spets.className = 'spets'; linje.append(spets); visaDelar();
  const gå = (e: PointerEvent) => { const r = linje.getBoundingClientRect(); setTime((e.clientX - r.left) / r.width * DUR); };
  linje.addEventListener('pointerdown', e => { spela(false); linje.setPointerCapture(e.pointerId); gå(e); });
  linje.addEventListener('pointermove', e => { if (linje.hasPointerCapture(e.pointerId)) gå(e); }); }

$('#spela').onclick = () => spela(!spelar);
const helrundaKnapp = $<HTMLButtonElement>('#oppna-helrunda');
if (RUNDPLAN && rundensKlipp) {
  const val = new URLSearchParams({docka: DOCKA, rundkort: rundkort!, rundlage});
  try { sessionStorage.setItem('dockans-senaste-runda', val.toString()); } catch { /* privat fönster */ }
  document.body.classList.add('helrunda');
  $('#rundspelare').hidden = rundtid.hidden = false;
  helrundaKnapp.hidden = true;
  const tillKarta = $<HTMLAnchorElement>('#rundkarta');
  const port = Number(query.get('studioport') || sessionStorage.getItem('dockans-studioport') || 4319);
  tillKarta.href = `http://127.0.0.1:${Number.isInteger(port) && port > 0 && port <= 65535 ? port : 4319}/studio/karta/?vy=runda&${val}`;
  tillKarta.hidden = false;
  rundstadium.replaceChildren(...RUNDPLAN.map((d, i) => new Option(d.namn, String(i))));
  rundstadium.onchange = () => hoppa(tak.delar[rundensKlipp.findIndex(k => k.grupp === Number(rundstadium.value))].fran);
  rundtid.oninput = () => hoppa(rundtid.value === rundtid.max ? DUR : Number(rundtid.value) / foljd.fps);
  $('#fore-ruta').onclick = () => rutaFramat(-1);
  $('#nasta-ruta').onclick = () => rutaFramat(1);
  $('#fore-rorelse').onclick = () => hoppa(tak.delar[Math.max(0, klippVid(tak.delar, tid) - 1)].fran);
  $('#nasta-rorelse').onclick = () => hoppa(tak.delar[Math.min(tak.delar.length - 1, klippVid(tak.delar, tid) + 1)].fran);
} else {
  let tidigare: string | null = null;
  try { tidigare = sessionStorage.getItem('dockans-senaste-runda'); } catch { /* privat fönster */ }
  const val = new URLSearchParams(tidigare ?? '');
  const docka = val.get('docka') || 'viktor', kort = val.get('rundkort') || EXEMPELRUNDA;
  const platser = [...kort].flatMap((n, p) => n !== '0' ? [`${p ? 'P' + p : 'D'} · ${n} kort`] : []);
  helrundaKnapp.title = `${dockord(docka).namn}. ${platser.join(', ')}.`;
  helrundaKnapp.onclick = () => void byt(medVal({docka, rundkort: kort, rundlage: val.get('rundlage') || 'vanlig',
    kamera: 'plats1', kulor: '0', spela: '1', plats: '', kalla: ''}), 'hela rundan');
}
$<HTMLInputElement>('#slinga').checked = slinga;
document.querySelectorAll<HTMLButtonElement>('#farter button').forEach(b => b.onclick = () => { fart = Number(b.dataset.fart); document.querySelectorAll('#farter button').forEach(x => x.classList.toggle('vald', x === b)); });
$<HTMLInputElement>('#slinga').onchange = e => { slinga = (e.target as HTMLInputElement).checked; };
document.querySelectorAll<HTMLButtonElement>('#kameror button').forEach(b => b.onclick = () => setKamera(b.dataset.kamera as Kamera));
document.querySelectorAll<HTMLButtonElement>('#leder button').forEach(b => b.onclick = () => välj(vald === b.dataset.led ? null : b.dataset.led as Led));
document.querySelectorAll<HTMLButtonElement>('#lagen button').forEach(b => b.onclick = () => sättLäge(b.dataset.lage as 'flytta' | 'vrida'));
$<HTMLInputElement>('#kulor').onchange = () => { handtagTill(); rita(); };
visaFingerleder.onchange = () => { handtagTill(); rita(); };
{ const input = $<HTMLInputElement>('#varar'); let pågår = false;
  input.addEventListener('input', () => { const n = Number(input.value), a = vald ? härNu(vald) : null;
    if (a) { if (!pågår) { minns(); pågår = true; } a.varar = n; stall(); handtagTill(); visaStatus(); rita(); } else varar = n; visaVarar(); });
  input.addEventListener('change', () => { pågår = false; input.blur(); visaLista(); visaVarar(); }); }
$('#angra').onclick = () => { if (!drag) ångra(); };
$('#till-grund').onclick = tillGrund;
document.querySelectorAll<HTMLInputElement>('#liv input').forEach(c => { c.onchange = () => sattLiv([...document.querySelectorAll<HTMLInputElement>('#liv input')].filter(x => x.checked).map(x => x.dataset.liv as Livsdel)); });
$('#liv-alla').onclick = () => sattLiv(LIVSDELAR);
$('#liv-av').onclick = () => sattLiv([]);
$('#liv-slumpa').onclick = () => sattLiv(lager.liv?.delar ?? [], Math.floor(Math.random() * 1e9));
// Vilken plats kortet ges till, och vilket av platsens kort: varje kort till varje plats är en egen rörelse, så sidan laddas
// om med den. Kort 1 och 2 är hela givar; kort 3–7 spelas som samlingen säger (dockval.ts kortval). Väntan har två knappar för sig.
// Vilka som finns läses ur listan (FINNS): en knapp utan rörelse är avstängd och säger varför.
{ const harKort = (plats: number, kort: number) => kortval(FINNS, DOCKA, plats, kort, KALLA, SAMLING), tillKort = (plats: number, kort: number) => medVal({plats: String(plats), kort: kort > 1 ? String(kort) : '', giv: ''});
  // (ett tryck på det som redan spelas gör inget; från en halva av kortet går det till hela kortet)
  const spelasNu = (plats: number, kort: number) => { const v = harKort(plats, kort); return 'rorelser' in v && v.rorelser.join() === RORELSERNA.map(x => x.namn).join(); };
  document.querySelectorAll<HTMLButtonElement>('#malplatser button[data-plats]').forEach(b => { const plats = Number(b.dataset.plats), v = harKort(plats, 1); b.classList.toggle('vald', plats === (KORTET?.plats ?? GIVPLATS));
    b.disabled = 'saknas' in v; b.title = 'saknas' in v ? v.saknas : `${ORD.namn}: giv till plats ${plats}, lyft ur filmen av den riktiga dealern`;
    // (kortet han står på följer med till den nya platsen när dockan har det där, annars platsens första)
    b.onclick = () => { const kort = 'saknas' in harKort(plats, NUKORT) ? 1 : NUKORT; if (!spelasNu(plats, kort)) void byt(tillKort(plats, kort), `plats ${plats}`); }; });
  document.querySelectorAll<HTMLButtonElement>('#kortval button[data-kort]').forEach(b => { const kort = Number(b.dataset.kort), v = harKort(NUPLATS, kort); b.classList.toggle('vald', kort === KORTET?.kort);
    b.disabled = 'saknas' in v; b.title = 'saknas' in v ? v.saknas : `${ORD.namn}: ${kortetsOrd(NUPLATS, kort)}${kort > 2 ? ', givens andra halva efter vägen från skon till handbytet' : ''}`;
    b.onclick = () => { if (!spelasNu(NUPLATS, kort)) void byt(tillKort(NUPLATS, kort), kortetsOrd(NUPLATS, kort)); }; });
  document.querySelectorAll<HTMLButtonElement>('#annat button[data-vantan]').forEach(b => { const giv = rorelseFor(DOCKA, `vantan-${b.dataset.vantan}`, SAMLING), ja = FINNS.has(giv); b.disabled = !ja;
    b.title = ja ? `${ORD.namn}: ${rorelsensOrd(giv)}, lyft ur filmen av den riktiga dealern` : `${ORD.namn} har ingen ${rorelsensOrd(giv)} lyft ur filmen än.`; b.classList.toggle('vald', !SEKVENS && SPELAS[0] === giv);
    b.onclick = () => { if (SEKVENS || SPELAS[0] !== giv) void byt(medVal({giv, kalla: ''}), rorelsensOrd(giv)); }; });
  // Hela sekvensen: väntan 1, vägen till skon, alla dockans lyfta givar närmast skon först, vägen hem och väntan 2 i en
  // tagning, med korten kvar på bordet.
  const hela = document.querySelector<HTMLButtonElement>('#hela-sekvensen'); if (hela) { hela.classList.toggle('vald', HELA); hela.disabled = helaSekvensen(FINNS, DOCKA, SAMLING).length < 2; hela.onclick = () => { if (!HELA) void byt(medVal({sekvens: '1'}), 'hela sekvensen'); }; }
  // En runda: ordnaren sätter ihop den (ordnare.ts), med två kort till varje plats och handens väg efter varje kort vald
  // efter vad som följer. Adressen bär händelserna (?runda=), så att en annan runda går att skriva där.
  const runda = document.querySelector<HTMLButtonElement>('#runda'); if (runda) { const r = rundaAv(HELRUNDA), nu = HELRUNDAN || RUNDA?.text === HELRUNDA; runda.classList.toggle('vald', nu); runda.disabled = typeof r === 'string' || !r.kort;
    runda.onclick = () => { if (!nu) void byt(medVal({runda: HELRUNDA}), 'en runda'); }; } }
// Givens källa: Danilo (standardgiven, samlingens förval) eller Frasse (en variant). Knappen som är vald är källan till den
// giv som spelas (i en sekvens: när alla dess givar till kort 1 och 2 har samma källa). Ett tryck byter givens variant för
// platsen och kortet, eller för givarna i sekvensen, och inget annat: dockan, platsen, kameran och sekvensen står kvar.
// Kort 3–7 finns från en källa var: den är vald, och den andra går inte att välja.
{ const ruta = $('#givkallor'), kallor = givKallor(SAMLING), std = kallor[0], stor = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);
  // (i en följd av kort räknas inte förvalet som samlingen spelar i stället för en giv den går förbi där ett kort ligger i
  // dess väg, dockval.ts forbiIFoljden: hela sekvensen med Danilo vald är hans, också med Frasses giv till plats 7)
  const iStallet = new Set(SEKVENS ? forbiIFoljden(DOCKA, SPELAS.map(n => n.slice(`lyft-${DOCKA}-`.length)), SAMLING).filter(f => f.slag === 'forval').map(f => f.i) : []);
  const givar = SPELAS.filter((_, i) => !iStallet.has(i)).map(givensKalla).filter((k): k is string => !!k), senare = KORTET && KORTET.kort > 2 ? kallor.find(k => SPELAS.at(-1)!.endsWith(`-${k}`)) ?? null : null;
  // (en sekvens skriven med svansar eller givens halvor vid namn, som en sparad runda, bär sina källor: de byts inte en och en)
  const fast = !!SEKVENS && !RUNDA && !senare && SPELAS.some(n => /-(?:hem-till-(?:skon|bytet|vilan)|bytet)-p[1-7]/.test(n));
  const nu = senare ?? (givar.length && givar.every(k => k === givar[0]) ? givar[0] : null), c2 = KORTET?.kort === 2 ? 'c2' : '';
  for (const k of kallor) { const b = document.createElement('button'); b.className = 'bred'; b.dataset.kalla = k; b.textContent = stor(k); b.classList.toggle('vald', k === nu);
    const dit = senare ? k === senare : fast ? false : SEKVENS ? SPELAS.some(n => { const kort = /-(p[1-7](?:c2)?)-[a-z]+$/.exec(n)?.[1]; return !!kort && !!givensKalla(n) && FINNS.has(`lyft-${DOCKA}-${kort}-${k}`); }) : GIVPLATS !== null && FINNS.has(`lyft-${DOCKA}-p${GIVPLATS}${c2}-${k}`);
    b.disabled = !dit;
    b.title = !dit ? (fast ? 'Den här sekvensen är skriven med sina källor. Välj källan först och spela rundan sedan.' : senare ? `${kortetsOrd(KORTET!.plats, KORTET!.kort).replace(/^./, c => c.toUpperCase())} finns bara från ${stor(senare)}.` : SEKVENS || GIVPLATS !== null ? `${ORD.namn} har ingen giv från ${stor(k)} här.` : 'En väntan har ingen giv att välja källa för.') : k === std ? `${stor(k)}s giv: standardgiven, den giv grunddockan bygger på.` : `${stor(k)}s giv: en variant till ${stor(std)}s.`;
    b.onclick = () => { if (k === nu) return; const sekv = query.get('sekvens');
      void byt(RUNDVAL ? medVal({...RUNDVAL, kalla: k, giv: ''}) : SEKVENS && sekv ? medVal({sekvens: sekvensUtanKalla(sekv), kalla: k, giv: ''}) : medVal({plats: String(NUPLATS), kort: NUKORT > 1 ? String(NUKORT) : '', giv: '', kalla: k}), `${stor(k)}s giv`); };
    ruta.append(b); } }
// Dockorna: livebordets (standarden/standard.ts dockor). Det han tittar på följer med till den andra dockan när den har det (hela sekvensen, samma
// väntan med samma källa: vantanTill), annars platsen eller den närmaste den har en lyft giv till, med kortet han står på.
{ const ruta = $('#dockor'), visas = SEKVENS ? null : VALDGIV;
  ruta.title = 'Grunddockan, som bär rörelserna lyfta ur filmen av livebordet från båda de riktiga dealrarna, och en persons docka: grunddockan skalad efter personen.';
  const tillDockan = (docka: string): Record<string, string> => { if (KALLSEGMENT) return {kallsegment: KALLSEGMENT}; const vantan = vantanTill(FINNS, DOCKA, visas, docka);
    if (RUNDPLAN) return {rundkort: rundkort!, rundlage};
    if (BORDSKORT !== null) return {giv: `lyft-${docka}-kort-in`, bordskort: BORDSKORT.join(',')};
    return RUNDVAL ?? (HELA ? {sekvens: '1'} : vantan ? {giv: vantan} : {plats: String(lyftPlats(FINNS, docka, NUPLATS, false)?.plats ?? NUPLATS), kort: NUKORT > 1 ? String(NUKORT) : ''}); };
  for (const docka of dockorna()) { const b = document.createElement('button'); b.className = 'bred'; b.dataset.docka = docka; b.textContent = dockord(docka).namn; b.classList.toggle('vald', docka === DOCKA);
    b.onclick = () => { if (docka !== DOCKA) void byt(medVal({docka, ...tillDockan(docka)}), `dockan ${dockord(docka).namn}`); }; ruta.append(b); } }
// Rubriken och hjälptexten efter dockan som visas (namnet, och hon eller han), raden om standarden som gäller (inne i studion:
// att den väljs i menyn), och raderna om ord i adressen som inte passade.
{ $('#panel h1').textContent = DOCKA === 'grund' ? 'Grunddockan v1.0 vid bordet' : `${ORD.namn} vid bordet`;
  document.querySelectorAll<HTMLElement>('[data-ord]').forEach(x => { const ord = x.dataset.ord as 'han' | 'honom' | 'hans' | 'Han'; x.textContent = ord === 'Han' ? Han : ORD[ord]; });
  $('#kamera-tips').textContent = `Dra i bilden för att vrida runt ${ORD.honom}, rulla för att komma närmare. ${Han} tittar dit den riktiga dealern tittade i filmen.`;
  $('#standard').textContent = `${STANDARD.namn}.`;
  const inte = $('#inte-sa'); inte.textContent = inteSa.join(' '); inte.style.display = inteSa.length ? '' : 'none'; }
// Det som syns: bordet (med skon och brickan), stolen och kortplatserna, panelens rutor. En öppnad tagnings, annars bord och kortplatser;
// bordet och kortplatserna döljs i scenen först när bordet har kommit (nedan, efter scen.bord). Tagningen bär det.
const synligt: Synligt = {...ALLT_SYNS, stol: false, ...OPPNAD?.tagning.synligt};
function visaDel(vad: Visa, på: boolean) { synligt[vad] = på; scen.synlig(vad, på); $<HTMLInputElement>(`#visa-${vad}`).checked = på; rita(); visaTagning(); }
(['bord', 'stol', 'platser'] as Visa[]).forEach(vad => { const ruta = $<HTMLInputElement>(`#visa-${vad}`); ruta.checked = synligt[vad]; ruta.onchange = () => visaDel(vad, ruta.checked); });
if (!synligt.stol) scen.synlig('stol', false); // (stolen finns redan)

// ---- tagningen ----------------------------------------------------------------------------------------------------
/**
 * Tagningen (tagning.ts): allt han har ställt in här, sparat under ett namn genom editorns server (dockan/tagningar/).
 * `oppen` är den sparade tagning han har öppnat eller just sparat: namnet, tagningen som den ligger sparad (det han ser
 * jämförs med den, och dess `sparad` är versionen en sparning skriver över), och om den står fast (Git har den: den skrivs
 * inte över och tas inte bort härifrån). En films tagning (?film=) är öppnad men inte sparad under ett namn. Rörelserna
 * skrivs aldrig.
 */
let oppen: {namn: string; tagning: Tagning; fast: boolean} | null = OPPNAD && !OPPNAD.film ? {namn: OPPNAD.tagning.namn, tagning: OPPNAD.tagning, fast: OPPNAD.fast} : null;
/** Rörelserna som spelas och deras märken nu (en väg som sattes in med): det tagningen sparar, och det en öppnad jämförs med. */
const MARKEN_NU: Record<string, string> = Object.fromEntries(SPELAS.map(n => [n, MARKEN.get(n) ?? '']));
/** Det som spelas nu som en tagning, genom kameran `k` (förval den han ser genom). */
function tagningNu(k: Kamera = kamera): Tagning {
  const t = lasTagning({version: VERSION, namn: oppen?.namn ?? '', titel: oppen?.tagning.titel ?? OPPNAD?.tagning.titel ?? '', docka: DOCKA,
    spelas: {rorelser: RORELSERNA.map(x => x.namn), sekvens: !!SEKVENS, plats: KORTET?.plats ?? (SEKVENS ? null : GIVPLATS), kort: KORTET?.kort ?? null, kalla: KALLA, ...(BORDSKORT !== null ? {bordskort: BORDSKORT} : {})},
    fart: tak.forval ? null : [...tak.fart], andringar: lager.andringar, uttryck: {hallet: hallet(), lagda}, liv: lager.liv ?? null,
    utseende: {nyckel: UTSEENDE === 'nyckel', rygg: RYGG, ...(NYCKELSLASK ? {slask: true as const} : {}), ...(KORTLAGER ? {kortlager: true as const} : {})}, synligt, kamera: {namn: k, vy: k === 'fri' ? friVy() : null, lins: k === 'fri' ? egenLins() : null, ur: k === 'fri' ? ur : null}, marken: MARKEN_NU, sparad: ''});
  if (!t.tagning) throw Error(`Det som visas går inte att spara som en tagning: ${t.fel}.`);
  return t.tagning;
}
/** Tagningen han har öppnad, sparad eller en films, som den ligger sparad; null när ingen är öppen. */
const sparadNu = (): Tagning | null => oppen?.tagning ?? (OPPNAD?.film ? OPPNAD.tagning : null);
/** Rörelserna som har gjorts om sedan den öppna tagningen sparades (tagning.ts gjordaOm; tomt utan en öppen); null när den är äldre än märkena. */
const gjordaOmNu = (): string[] | null => { const t = sparadNu(); return t ? gjordaOm(t, MARKEN_NU) : []; };
const ochLista = (ord: string[]) => ord.length < 2 ? ord.join('') : `${ord.slice(0, -1).join(', ')} och ${ord.at(-1)}`;
/**
 * Det han har ställt in och inte sparat, i en mening, eller null: det ett byte som laddar om sidan kastar. Med en öppen
 * tagning allt som skiljer från den; utan en bara det som ligger ovanpå rörelsen (tagning.ts ovanpa), som går att läsa också
 * när det som spelas inte ryms i en tagning (en sekvens med fler än 80 rörelser): kameran följer med bytet i adressen, och
 * det som syns är bara en vy.
 */
function osparat(): string | null {
  const sparad = sparadNu();
  if (sparad) { const vad = skillnader(sparad, tagningNu()); return vad.length ? `${oppen ? `Tagningen ”${oppen.tagning.titel}”` : 'Filmens tagning'} är ändrad sedan den sparades: ${ochLista(vad)}.` : null; }
  const vad = ovanpa({andringar: lager.andringar, fart: tak.forval ? null : tak.fart, uttryck: {hallet: hallet(), lagda}, liv: null});
  if (JSON.stringify(lager.liv) !== JSON.stringify(livVidStart)) vad.push('de små egna rörelserna');
  return vad.length ? `Det du har ställt in här är inte sparat i någon tagning: ${ochLista(vad)}.` : null;
}
// ---- bytena ---------------------------------------------------------------------------------------------------
// Ett byte av plats, kort, källa, docka eller rörelse, eller en annan tagning, laddar om sidan med ett annat val, och det som
// ligger ovanpå hör till det som spelades. Finns det något han inte har sparat frågar sidan först, i en ruta i sidan själv
// (den fungerar också i studions inbäddade ram, där webbläsarens egna rutor kan vara spärrade): Stanna kvar är förvalt, och
// Esc stannar. Webbläsarens egen omladdning och att stänga fliken frågar med webbläsarens ruta (beforeunload).
const byteRuta = $<HTMLDialogElement>('#byte');
/** Sant när han har sagt att sidan får gå (eller inget fanns att förlora): webbläsarens egen fråga ställs inte en gång till. */
let lamnar = false;
/** Frågan i sidan: sant när han vill byta ändå. */
function fragaFore(text: string): Promise<boolean> {
  $('#byte-text').textContent = text;
  return new Promise(svar => {
    const klar = (ja: boolean) => { byteRuta.onclose = null; if (byteRuta.open) byteRuta.close(); svar(ja); };
    $<HTMLButtonElement>('#byte-ja').onclick = () => klar(true); $<HTMLButtonElement>('#byte-stanna').onclick = () => klar(false);
    byteRuta.onclose = () => klar(false); // (Esc)
    byteRuta.showModal(); $<HTMLButtonElement>('#byte-stanna').focus();
  });
}
/**
 * Laddar om sidan med adressens ord `sok` (`vart`: dit, i hans ord). Finns det något han inte har sparat frågar sidan först;
 * vill han stanna händer inget (`stanna` ställer tillbaka det som redan visar det nya valet, som listan med tagningar).
 */
async function byt(sok: string, vart: string, stanna?: () => void) {
  const forlorat = osparat();
  if (forlorat && !await fragaFore(`${forlorat} Byter du till ${vart} nu försvinner det.`)) { stanna?.(); return; }
  lamnar = true; location.search = sok;
}
window.addEventListener('beforeunload', e => { if (lamnar || inspelning) return; let forlorat: string | null = null; try { forlorat = osparat(); } catch { /* det som visas går inte att läsa som en tagning: inget att fråga om */ } if (forlorat) { e.preventDefault(); e.returnValue = ''; } });
const tagUI = {lista: $<HTMLSelectElement>('#tagningar'), namn: $<HTMLInputElement>('#tagning-namn'), spara: $<HTMLButtonElement>('#tagning-spara'), bort: $<HTMLButtonElement>('#tagning-bort'), status: $('#tagning-status')};
/** Det servern har att öppna: de namnsparade och inspelningarnas tagningar (tagningar.ts lista). null: servern är äldre än sidan (den skriver en annan form). */
type Listad = {version: number; tagningar: {namn: string; titel: string; docka: string; sparad: string; fast: boolean}[]; filmer: {film: string; titel: string; docka: string; kamera: string; gjord: string; aktuell: boolean; bordskort?: string[]; prov?: {id: string; fil: string}}[]; trasiga: string[]};
let listad: Listad | null = null;
/** Svaret på det senaste han gjorde med tagningen (ett fel, en fråga), och vilken knapp som väntar på ett andra tryck. */
let besked = '', fraga: 'skriv-over' | 'bort' | null = null;
/**
 * Versionen ett andra tryck på Spara skriver över: tagningen `namn` som servern sade ligger där när den vägrade (dess
 * `sparad`; null: ingen ligger där, den har tagits bort). Så skrivs bara det över som han har fått veta om.
 */
let kand: {namn: string; sparad: string | null} | null = null;
const narOrd = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('sv-SE', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}); };
const kameraOrd = (k: string) => { const plats = kameransPlats(somKamera(k) ?? 'spel'); return plats ? `plats ${plats}` : k === 'sida' ? 'från sidan' : k === 'topp' ? 'uppifrån' : 'fri kamera'; };
/** Sant när servern har svarat med en annan form än sidans, eller inte alls: den är äldre än sidan. */
let serverAldre = false;
const inkommandeStudioport = Number(adress.get('studioport'));
if (Number.isInteger(inkommandeStudioport) && inkommandeStudioport > 0 && inkommandeStudioport <= 65535)
  sessionStorage.setItem('dockans-studioport', String(inkommandeStudioport));
async function hamtaTagningar() {
  const r = await fetch('/tagning/', {cache: 'no-store'}).catch(() => null), svar = r?.ok ? await r.json() as Listad : null;
  listad = svar?.version === VERSION ? svar : null; serverAldre = !listad;
  visaTagningar();
}
/**
 * Det listan säger om sig själv, som står kvar sist i raden vad han än gör: en server som är äldre än sidan, eller sparade
 * tagningar som inte går att läsa. (som besked dolde det allt annat raden har att säga, också att en rörelse har gjorts om)
 */
const listansRad = () => serverAldre ? ' Editorns server är äldre än sidan och kan inte spara tagningar. Stäng editorns fönster och starta den igen.'
  : listad?.trasiga.length ? ` ${listad.trasiga.length === 1 ? 'En sparad tagning' : `${listad.trasiga.length} sparade tagningar`} går inte att läsa och står inte i listan.` : '';
/** Listan att öppna ur: de sparade, och tagningarna som de senaste filmerna spelades in med. */
function visaTagningar() {
  const val = (varde: string, text: string) => { const o = document.createElement('option'); o.value = varde; o.textContent = text; return o; };
  const grupp = (rubrik: string, barn: HTMLOptionElement[]) => { const g = document.createElement('optgroup'); g.label = rubrik; g.append(...barn); return g; };
  const hos = (docka: string) => docka === DOCKA ? '' : ` (${dockord(docka).namn})`;
  const allaFilmer = listad?.filmer ?? [];
  const inspelningar = allaFilmer.filter(f => f.aktuell);
  const alternativ = (f: Listad['filmer'][number]) => {
    const kort = f.bordskort ? ` · ${f.bordskort.length ? f.bordskort.length <= 6 ? f.bordskort.join(', ') : f.bordskort.length + ' valda kort' : 'tomt bord'}` : '';
    return val(`f:${f.film}`, `${f.titel}${hos(f.docka)}${kort} · ${kameraOrd(f.kamera)} · ${narOrd(f.gjord)}`);
  };
  const prov = inspelningar.filter(f => f.prov), lokala = inspelningar.filter(f => !f.prov);
  tagUI.lista.replaceChildren(val('', oppen || OPPNAD?.film ? 'Ingen tagning · bara rörelsen' : 'Välj inställningar …'),
    ...(listad?.tagningar.length ? [grupp('Namnsparade tagningar', listad.tagningar.map(t => val(`t:${t.namn}`, `${t.titel}${hos(t.docka)} · ${narOrd(t.sparad)}${t.fast ? ' · står fast' : ''}`)))] : []),
    ...(prov.length ? [grupp('Aktuella inspelningar i Granska · kamera 4', prov.map(alternativ))] : []),
    ...(lokala.length ? [grupp('Aktuella lokala inspelningar · kamera 4', lokala.map(alternativ))] : []));
  const oppnadFilm = allaFilmer.find(f => f.film === OPPNAD?.film);
  if (oppnadFilm && !oppnadFilm.aktuell) tagUI.lista.append(grupp('Öppnad från arkivet', [alternativ(oppnadFilm)]));
  const visad = oppnadFilm?.prov;
  const se = $<HTMLAnchorElement>('#tagning-granska');
  se.hidden = !visad;
  if (visad) {
    const port = Number(adress.get('studioport') || sessionStorage.getItem('dockans-studioport') || 4319);
    const giltigPort = Number.isInteger(port) && port > 0 && port <= 65535 ? port : 4319;
    se.href = `http://127.0.0.1:${giltigPort}/studio/granska/?${new URLSearchParams({prov:visad.id,fil:visad.fil})}`;
  }
  tagUI.lista.value = listansVal();
  visaTagning();
}
/** Valet i listan som är det som visas: den öppna tagningen, filmens, eller ingen. */
const listansVal = () => oppen ? `t:${oppen.namn}` : OPPNAD?.film ? `f:${OPPNAD.film}` : '';
/**
 * Raden om rörelserna som har gjorts om sedan den öppna tagningen sparades (gjordaOmNu): det han har ställt in ligger då
 * ovanpå den nya, och det sägs; en tagning som är äldre än märkena säger att den inte kan veta. Tom när inget är öppet.
 */
function gjordaOmText(): string {
  const om = gjordaOmNu(), stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (om === null) return oppen ? ' Den sparades innan editorn kunde se om en rörelse görs om: spara den igen, så säger den till nästa gång.' : ' Den sparades innan editorn kunde se om en rörelse görs om.';
  if (!om.length) return '';
  const vilka = `${stor(ochLista(om.map(rorelsensOrd)))} har gjorts om`;
  return oppen ? ` ${vilka} sedan dess: det du har ställt in ligger nu ovanpå ${om.length === 1 ? 'den nya' : 'de nya'}.` : ` ${vilka} sedan filmen spelades in: en ny film av tagningen blir inte som den.`;
}
/**
 * Knapparna och raden under dem: vad som är öppet och vad som är ändrat sedan det sparades, eller svaret på det senaste han
 * gjorde; sedan alltid raden om rörelser som har gjorts om, och det listan säger om sig själv.
 */
function visaTagning() {
  const andrat = oppen ? skillnader(oppen.tagning, tagningNu()) : [], om = gjordaOmText(), rad = listansRad();
  tagUI.spara.textContent = fraga === 'skriv-over' ? (kand?.sparad === null ? 'Spara igen?' : 'Skriv över?') : 'Spara'; tagUI.spara.disabled = !listad;
  tagUI.bort.textContent = fraga === 'bort' ? 'Ta bort för gott?' : 'Ta bort'; tagUI.bort.disabled = !oppen || oppen.fast;
  tagUI.bort.title = !oppen ? 'Ingen sparad tagning är öppen.' : oppen.fast ? 'Den här tagningen står fast och tas inte bort härifrån. Spara din egen bredvid den, under ett annat namn.' : 'Tar bort den sparade tagningen. Det du ser står kvar tills du laddar om.';
  tagUI.status.className = `tips${besked || andrat.length || om || rad ? ' obs' : oppen ? ' bra' : ''}`;
  tagUI.status.textContent = (besked || (oppen ? `${andrat.length ? `Ändrad sedan den sparades ${narOrd(oppen.tagning.sparad)}: ${ochLista(andrat)}` : `Sparad ${narOrd(oppen.tagning.sparad)}`}${oppen.fast ? '. Står fast: spara en ändring under ett annat namn' : ''}.`
    : OPPNAD?.film ? 'Inspelningens inställningar är öppna. Spara under ett namn för att göra en egen tagning.' : ärGrund() ? 'Rörelsen som den är.' : 'Inte sparad.')) + om + rad;
  $<HTMLButtonElement>('#till-grund').disabled = ärGrund();
}
/**
 * Sparar det som visas under namnet han skrev (filens namn blir det med små bokstäver och bindestreck). Servern skriver
 * bara över den version sidan bygger på (tagningar.ts spara): den öppna tagningen som den öppnades, eller den han fick veta
 * om när servern vägrade och tryckte en gång till för (`skrivOver`). Har en annan flik sparat den sedan dess, eller tagit
 * bort den, säger svaret det. Ett verktyg som skriver över utan att ha fått veta något läser först vad som ligger där.
 * En som står fast vägras.
 */
async function sparaTagning(skrivet: string, skrivOver = false): Promise<{namn: string} | {fel: string; finns?: true}> {
  const titel = skrivet.replace(/\s+/g, ' ').trim().slice(0, 60), namn = tagningsnamn(titel), fel = namnfel(namn);
  if (fel) return {fel};
  if (skrivOver && kand?.namn !== namn) { const r = await fetch(`/tagning/${namn}`, {cache: 'no-store'}).catch(() => null); kand = {namn, sparad: r?.ok ? (await r.json() as {tagning: Tagning}).tagning.sparad : null}; }
  // (versionen den ersätter: null för en ny)
  const forra = skrivOver && kand?.namn === namn ? kand.sparad : oppen?.namn === namn ? oppen.tagning.sparad : null;
  const r = await fetch(`/tagning/${namn}`, {method: 'POST', body: JSON.stringify({tagning: {...tagningNu(), namn, titel, sparad: forra ?? ''}, ny: forra === null})}).catch(() => null);
  if (!r) return {fel: 'Editorns server svarar inte: tagningen sparades inte.'};
  if (r.status === 409) { const x = await r.json() as {fel: string; sparad: string | null}; kand = {namn, sparad: x.sparad};
    const nar = x.sparad && forra !== null ? ` (sparad ${narOrd(x.sparad)})` : '';
    return {fel: `${x.fel.replace(/\.$/, '')}${nar}. ${x.sparad === null ? 'Tryck en gång till för att spara den igen.' : `Tryck en gång till för att skriva över den${forra === null ? '' : ' med din'}, eller ge din ett annat namn.`}`, finns: true}; }
  if (!r.ok) return {fel: (await r.text()).slice(0, 300) || 'Tagningen sparades inte.'};
  const svar = await r.json() as {tagning?: unknown; fast?: unknown}, last = lasTagning(svar.tagning);
  if (!last.tagning) return {fel: `Tagningen sparades, men svaret går inte att läsa: ${last.fel}.`};
  oppen = {namn, tagning: last.tagning, fast: svar.fast === true}; kand = null;
  // Adressen är nu tagningens, så att en omladdning öppnar den.
  history.replaceState(null, '', `${location.pathname}?${new URLSearchParams({...adressAv(last.tagning), tagning: namn})}`);
  tagUI.namn.value = last.tagning.titel; await hamtaTagningar(); return {namn};
}
/** Tar bort den öppna tagningen (servern går lagrets väg). Det han ser står kvar, osparat. */
async function taBortTagning(): Promise<{borta: string} | {fel: string}> {
  if (!oppen) return {fel: 'Ingen sparad tagning är öppen.'};
  const namn = oppen.namn, r = await fetch(`/tagning/${namn}/bort`, {method: 'POST'}).catch(() => null);
  if (!r?.ok) return {fel: r ? (await r.text()).slice(0, 300) || 'Tagningen togs inte bort.' : 'Editorns server svarar inte: tagningen togs inte bort.'};
  oppen = null; kand = null; history.replaceState(null, '', `${location.pathname}?${new URLSearchParams(adressAv(tagningNu()))}`);
  await hamtaTagningar(); return {borta: namn};
}
tagUI.namn.value = oppen?.tagning.titel ?? OPPNAD?.tagning.titel ?? '';
tagUI.namn.oninput = () => { besked = ''; fraga = null; visaTagning(); };
// (fältets tangenter är fältets egna: mellanslag spelar inte, och Ctrl+Z ångrar texten)
tagUI.namn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') tagUI.spara.click(); };
tagUI.spara.onclick = async () => { const skrivOver = fraga === 'skriv-over'; besked = ''; fraga = null;
  const svar = await sparaTagning(tagUI.namn.value, skrivOver);
  if ('fel' in svar) { besked = svar.fel; if (svar.finns) fraga = 'skriv-over'; } visaTagning(); };
tagUI.bort.onclick = async () => { if (!oppen) return;
  if (fraga !== 'bort') { fraga = 'bort'; besked = `”${oppen.tagning.titel}” tas bort för gott. Tryck en gång till.`; visaTagning(); return; }
  fraga = null; besked = ''; const svar = await taBortTagning();
  besked = 'fel' in svar ? svar.fel : 'Tagningen är borttagen. Det du ser står kvar tills du laddar om, eller sparar det igen.'; visaTagning(); };
// En annan tagning är en annan uppspelning: sidan laddas om med den. Det första valet är rörelsen utan tagning.
// (vill han stanna kvar visar listan det som visas igen)
tagUI.lista.onchange = () => { const v = tagUI.lista.value, titel = listad?.tagningar.find(t => `t:${t.namn}` === v)?.titel;
  void byt(`?${new URLSearchParams(v.startsWith('t:') ? {tagning: v.slice(2)} : v.startsWith('f:') ? {film: v.slice(2)} : adressAv(tagningNu()))}`,
    v.startsWith('t:') ? `tagningen ”${titel ?? v.slice(2)}”` : v.startsWith('f:') ? 'tagningen som filmen spelades in med' : 'rörelsen utan tagning', () => { tagUI.lista.value = listansVal(); }); };

// ---- schemats rörelser ---------------------------------------------------------------------------------------------
/**
 * Rörelseschemats alla rörelser för dockan (schemat.ts), under sina stadier: en som finns är en knapp som spelar den (den av
 * rörelsens filer som passar platsen, kortet och källan han har valt), en som saknas står grå med ordet saknas.
 */
// Panelens flik byts på plats. Kameran, tiden och osparade ändringar följer med.
{
  const flikar = [...document.querySelectorAll<HTMLButtonElement>('#panelflikar [role=tab]')];
  const visaFlik = (id: string) => {
    const valdFlik = flikar.find(f => f.dataset.flik === id) ?? flikar[0];
    for (const flik of flikar) {
      const vald = flik === valdFlik;
      flik.setAttribute('aria-selected', String(vald));
      flik.tabIndex = vald ? 0 : -1;
      document.getElementById(flik.getAttribute('aria-controls')!)!.hidden = !vald;
    }
    $('#panel').scrollTop = 0;
    try { sessionStorage.setItem('dockan-arbetsflik', valdFlik.dataset.flik!); } catch { /* privat fönster */ }
  };
  for (const [i, flik] of flikar.entries()) {
    flik.onclick = () => visaFlik(flik.dataset.flik!);
    flik.onkeydown = e => {
      const j = e.key === 'ArrowRight' ? (i + 1) % flikar.length : e.key === 'ArrowLeft' ? (i + flikar.length - 1) % flikar.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? flikar.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault(); e.stopPropagation();
      visaFlik(flikar[j].dataset.flik!); flikar[j].focus();
    };
  }
  let tidigare = 'rorelser';
  try { tidigare = sessionStorage.getItem('dockan-arbetsflik') ?? tidigare; } catch { /* privat fönster */ }
  visaFlik(query.get('panel') ?? tidigare);
}
async function visaSchemat() {
  const ruta = $<HTMLDetailsElement>('#schemat'), lista = $('#schemat-lista');
  const kat = await fetch('/dockan/rorelsekatalog.json', {cache: 'no-store'}).then(r => r.ok ? r.json() as Promise<Katalog> : null).catch(() => null);
  if (!kat) { ruta.parentElement!.style.display = 'none'; return; } // (en server som är äldre än sidan lämnar inte ut schemat)
  const stadier = schematFor(kat, FINNS, DOCKA, SAMLING).filter(s => s.rorelser.length), alla = stadier.flatMap(s => s.rorelser), valt = {plats: NUPLATS, kort: NUKORT, kalla: KALLA};
  $('#schemat-antal').textContent = `${alla.filter(r => r.filer.length).length} av ${alla.length} finns`;
  const aktiv = alla.find(r => r.filer.some(n => SPELAS.includes(n)));
  $('#nu-rorelse').textContent = RUNDPLAN ? `Hel runda · ${[...rundkort!].reduce((sum, n) => sum + Number(n), 0)} kort` : FORSTA.kallsegment ? `Källsegment · ${FORSTA.kallsegment.kat}` : RUNDA ? 'En runda' : SEKVENS ? 'Sekvens' : aktiv?.namn ?? foljd.delar[0]?.namn ?? 'Rörelse vid bordet';
  if (!SEKVENS && FORSTA.ankare) {
    const moment = SAMLING?.moment?.find(m => m.fil === SPELAS[0]);
    const dealer = FORSTA.made?.kalla?.dealer ?? moment?.kalla;
    const underlag = FORSTA.marke?.kalla ?? (dealer ? dealer.charAt(0).toUpperCase() + dealer.slice(1) : '');
    const bord = BORDSKORT === null ? '' : `${BORDSKORT.length} valda kort`;
    $('#standard').textContent = [underlag || (FORSTA.made?.egen ? 'Byggd på dockans bord' : ''), `${FORSTA.ankare.borjan} → ${FORSTA.ankare.slut}`, bord].filter(Boolean).join(' · ');
    if (FORSTA.made?.egen) $('#standard').title = FORSTA.made.egen;
  }
  const grupper: {rubrik: HTMLElement; rader: HTMLElement[]}[] = [];
  for (const s of stadier) { const rubrik = document.createElement('h3'); rubrik.textContent = s.namn; lista.append(rubrik);
    const rader: HTMLElement[] = []; grupper.push({rubrik, rader});
    for (const r of s.rorelser) { const fil = nastaSlinga(r.filer, SPELAS, DOCKA, SAMLING) ?? schemaval(r.filer, DOCKA, valt, SAMLING), rad = document.createElement(fil ? 'button' : 'div'), namn = document.createElement('span'), marke = document.createElement('small');
      rad.className = 'rorelse'; namn.textContent = r.namn; rad.append(namn, marke);
      if (!fil) { marke.textContent = 'saknas'; rad.title = `${ORD.namn} har inte den här rörelsen än.`; }
      else { const nu = r.filer.some(f => SPELAS.includes(f)); rad.classList.toggle('vald', nu); marke.textContent = nu ? 'spelas nu' : '▶';
        if (nu && RUNDPLAN) rundansSchemarader.push({rad, marke, filer: r.filer});
        rad.title = `Spelar ${rorelsensOrd(fil)}${r.filer.length > 1 ? `: den av rörelsens ${r.filer.length} som passar platsen, kortet och källan du har valt` : ''}`;
        rad.onclick = () => { void byt(medVal(schemaadress(r, fil, DOCKA)), rorelsensOrd(fil)); }; }
      rad.dataset.sok = (s.namn + ' ' + r.namn + (r.id === 'KORT-IN' ? ' slask insamling samla' : '')).toLocaleLowerCase('sv');
      lista.append(rad); rader.push(rad); } }
  if (RUNDPLAN) { markeradRundfil = null; visaRundansSchemarad(SPELAS[klippVid(tak.delar, tid)]); }
  const sok = $<HTMLInputElement>('#rorelsesok');
  sok.oninput = () => {
    const ord = sok.value.trim().toLocaleLowerCase('sv').split(/\s+/);
    for (const {rubrik, rader} of grupper) {
      for (const rad of rader) rad.hidden = !ord.every(o => rad.dataset.sok!.includes(o));
      rubrik.hidden = rader.every(rad => rad.hidden);
    }
    $('#tom-sok').hidden = grupper.some(g => !g.rubrik.hidden);
  };
  // Listan står öppen eller hopfälld som han lämnade den: ett klick i den laddar om sidan.
  ruta.open = true;
  try { ruta.open = localStorage.getItem('dockan-schemat') !== ''; } catch { /* visa listan när minne saknas */ }
  ruta.ontoggle = () => { try { localStorage.setItem('dockan-schemat', ruta.open ? 'oppet' : ''); } catch { /* som ovan */ } };
}
{ const valt = (): [number, number] => { const [a, b] = $<HTMLSelectElement>('#inspela-del').value.split('-').map(Number); return [a, b]; }, fel = (e: unknown) => visaFel(String((e as Error).message ?? e));
  $('#inspela-en').onclick = () => { void spelaIn(['spel'], ...valt()).catch(fel); }; }
window.addEventListener('keydown', e => {
  if (inspelning) { if (e.key === 'Escape') inspelning.avbryt = true; e.preventDefault(); return; }
  if (byteRuta.open) return; // (frågan före ett byte har sina egna tangenter: Esc stannar, Enter och mellanslag trycker knappen)
  const target = e.target as HTMLElement;
  const iText = target.tagName === 'SELECT' || (target.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'checkbox');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (!drag) ångra(); return; } // mitt i ett drag ångras inget: draget är inte klart
  if (iText) return;
  if (e.key === ' ' && target.tagName !== 'BUTTON') { e.preventDefault(); spela(!spelar); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); rutaFramat(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); rutaFramat(1); }
  else if (e.key === 'Escape') välj(null);
});
new ResizeObserver(() => { scen.storlek(); ram(); rita(); }).observe($('#yta'));

// ---- spela in ----------------------------------------------------------------------------------------------------
/** Bilden med en text nere till vänster (vit på en mörk ruta, 6 % av bildens höjd), för en film med namnet i bild: där ligger bordet eller axlarna, inte ansiktet. */
async function medSkylt(bild: Blob, text: string): Promise<Blob> {
  const b = await createImageBitmap(bild), yta = new OffscreenCanvas(b.width, b.height), g = yta.getContext('2d')!, h = Math.round(b.height * 0.06), luft = Math.round(h * 0.45), y = b.height - luft - (h + luft);
  g.drawImage(b, 0, 0); g.font = `600 ${h}px "Segoe UI", system-ui, sans-serif`; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(12, 14, 18, 0.62)'; g.fillRect(luft, y, g.measureText(text).width + 2 * luft, h + luft); g.fillStyle = '#fff'; g.fillText(text, 2 * luft, y + (h + luft) / 2);
  return yta.convertToBlob({type: 'image/png'});
}
/**
 * Spelar in rörelsen från delen `forst` till och med delen `sist` (0 är den första) som en film per kamera, i filmens
 * storlek, med farten som gäller och utan handtag. Varje ruta ritas för sig och skickas till editorns server, som lägger
 * filmen i dockan/inspelningar/ (en ny inspelning med samma namn skriver över den förra; medan en med samma namn pågår
 * vägrar servern den andra). Blicken är rörelsens egen, så det är samma rörelse från varje kamera. Med `val`
 * (Inspelningsval) ett eget namn, dockan stilla medan bara uttrycken i ansiktet går, och text i bilden. Esc avbryter.
 */
async function spelaIn(kameror: Kamera[], forst: number, sist: number, val: Inspelningsval = {}): Promise<Klipp[]> {
  if (inspelning) return [];
  if (!kameror.length || kameror.some(k => somKamera(k) !== 'spel')) throw Error('Nya inspelningar görs från kamera 4.');
  spela(false); kameror = ['spel'];
  if (val.namn !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(val.namn)) throw Error(`Klippets namn ${val.namn} går inte: små bokstäver, siffror och bindestreck.`);
  if (val.bildtakt !== undefined && !(Number.isFinite(val.bildtakt) && val.bildtakt >= 1 && val.bildtakt <= 120)) throw Error('Bildtakten är bilder per sekund, 1–120.');
  // Filmens bilder per sekund: rörelsens (30), eller den som sägs (val.bildtakt, 24 för filmmodellen).
  const fps = val.bildtakt ?? foljd.fps, egenTakt = fps !== foljd.fps;
  // Stilla: dockan står där tidslinjen står, och bara uttrycken går, på sin egen klocka från 0.
  const stilla = val.stilla && val.stilla > 0 ? Math.round(val.stilla * fps) : 0;
  const a = tak.delar[forst], b = tak.delar[sist]; if (!stilla && (!a || !b || sist < forst)) throw Error('Det finns ingen sådan del att spela in.');
  // (i en egen takt ligger rutorna jämnt från delarnas början till deras slut, båda exakta: tidAv(i) är rutans tid i filmen)
  const N = stilla || !egenTakt ? 0 : Math.max(1, Math.round((b.till - a.fran) * fps)), tidAv = (i: number) => N ? a.fran + i * (b.till - a.fran) / N : i / fps;
  const [fran, till] = stilla ? [0, stilla - 1] : N ? [Math.max(0, val.rutor?.[0] ?? 0), Math.min(N, val.rutor?.[1] ?? N)] : val.rutor ? [Math.max(Math.round(a.fran * fps), val.rutor[0]), Math.min(Math.round(b.till * fps), val.rutor[1])] : [Math.round(a.fran * fps), Math.round(b.till * fps)], antal = (till - fran + 1) * kameror.length;
  const delnamn = OMFANG().find(o => o.varde === `${forst}-${sist}`)?.namn ?? `del-${forst + 1}-${sist + 1}`;
  const före = {tid, kamera, ur, lins, pos: camera.position.clone(), mot: orbit.target.clone()}, klara: Klipp[] = [], text = $('#laddar'), status = $('#inspela-status');
  const post = async <X>(url: string, body: BodyInit | null): Promise<X> => { const r = await fetch(url, {method: 'POST', body}); if (!r.ok) throw Error(`Inspelningen stannade: ${(await r.text()).slice(0, 300)}`); return r.json() as Promise<X>; };
  // Filmens namn (tagning.ts filmnamn): en sparad tagning ger filmen sitt namn (tagning-<namn>-<delen>), annars rörelsen
  // (live-<rörelsen>, NAMN) och delen; sedan kameran och dockan, så att två kamerors och två dockors filmer inte skriver
  // över varandra. (en annan kropp på prov, ?modell=, får sitt namn i klippet: live-<rörelsen>-modell-<namnet>; ett långt
  // namn kortas till 80 tecken och ett kännetecken av hela, så att filens namn står sig: servern tar högst 120)
  const modell = /^[a-z0-9_]+$/.test(query.get('modell') ?? '') ? `-modell-${query.get('modell')!.replace(/_/g, '-')}` : '';
  const filmen = (k: Kamera) => filmnamn({tagning: oppen?.namn ?? null, rorelse: `${NAMN}${modell}`, del: stilla ? 'stilla' : delnamn, eget: val.namn, kamera: KAMERANAMN(k), docka: DOCKA, nyckel: UTSEENDE === 'nyckel', slask: NYCKELSLASK, kortlager: KORTLAGER, ...(egenTakt ? {bildtakt: fps} : {})});
  const skylt = (t: number) => val.skyltar?.find(s => t >= s.fran && t < s.till)?.text ?? '';
  // Panelen, tidslinjen, kameran och pilarna står still under inspelningen: inget han rör ändrar klippet medan det görs.
  const stang = (pa: boolean) => { for (const s of ['#panel', '#botten']) document.querySelector<HTMLElement>(s)!.inert = pa; orbit.enabled = !pa; flytta.enabled = !pa; };
  const denna: Inspelningen = {avbryt: false, id: null}; inspelning = denna; välj(null); stang(true); handtagTill(); ram(); text.style.display = 'grid'; status.className = 'tips'; status.textContent = '';
  let gjorda = 0;
  try {
    scen.filmstorlek(true);
    for (const k of kameror) {
      if (k !== 'fri') scen.setKamera(k);
      // (tagningen som den är nu, genom den här kameran, läggs bredvid filmen: så kan filmen göras om från en annan kamera)
      denna.id = (await post<{id: string}>('/inspelning/start', JSON.stringify({namn: filmen(k), fps, tagning: tagningNu(k)}))).id;
      for (let i = fran; i <= till; i++) {
        if (denna.avbryt) break;
        if (stilla) uttrycksklocka = i / fps; else tid = tidAv(i);
        stall(); if (val.foljAnsiktet && k === 'fri') nara('ansikte', val.foljAnsiktet); const ord = skylt(stilla ? i / fps : tidAv(i)); await post(`/inspelning/${denna.id}/ruta`, ord ? await medSkylt(await scen.bild(), ord) : await scen.bild()); gjorda++;
        text.firstChild!.textContent = `Spelar in ${kameror.length > 1 ? `kamera ${kameror.indexOf(k) + 1} av ${kameror.length}, ` : ''}bild ${gjorda} av ${antal} … (Esc avbryter)`;
      }
      if (denna.avbryt) break;
      // (en som blir klar avbryts inte om sidan går: servern gör klart filmen ändå)
      const klar = denna.id; denna.id = null; klara.push(await post<Klipp>(`/inspelning/${klar}/klar`, null));
    }
  } finally {
    if (denna.id) await fetch(`/inspelning/${denna.id}/avbryt`, {method: 'POST'}).catch(() => {});
    const avbruten = denna.avbryt; inspelning = null; uttrycksklocka = null; stang(false); scen.filmstorlek(false); text.style.display = 'none';
    // (den fria kameran får tillbaka också sin lins och sin bild i fönstret: platsernas kameror satte sina under inspelningen)
    if (före.kamera === 'fri') stallFri(före.ur, före.lins, före.pos, före.mot); else setKamera(före.kamera);
    setTime(före.tid); ritaNu(); void hamtaTagningar(); // (filmernas tagningar står i listan att öppna ur)
    status.className = klara.length && !avbruten ? 'tips bra' : 'tips'; status.textContent = `${avbruten ? 'Avbruten. ' : ''}${klara.length ? `${klara.length === 1 ? 'Klippet ligger' : `${klara.length} klipp ligger`} i mappen dockan/inspelningar: ${klara.map(c => c.fil.split('/').pop()).join(', ')}` : ''}`;
  }
  return klara;
}

// ---- start -------------------------------------------------------------------------------------------------------
/**
 * Den fria kameran när sidan laddas (stallFri): där han stod (adressens `vy`) med linsen han hade (adressens `lins`; utan den
 * livebordets), dragen ur kameran han drog den ur (adressens `ur`; utan den livebordets), annars där den kameran står. Utan
 * det stod den fria kameran kvar där scenen skapar den, lågt vid bordskanten och med vridpunkten på fel ställe: så hamnade han
 * efter ett byte av docka när han hade dragit i bilden (Jakob 2026-11-30: "flyttas kameran nästan alltid längre ned och jag
 * kan inte flytta omkring"). Utan linsen blev en bild från sidan, 24 m bort med en smal lins, en prick mitt i golvet; utan
 * `ur` blev en bild dragen ur Uppifrån vidare i ett smalt fönster.
 */
function friFranAdressen() {
  const tal = (query.get('vy') ?? '').split(',').map(Number), egen = Number(query.get('lins')), fran = somKamera(query.get('ur'));
  const vy = tal.length === 6 && tal.every(Number.isFinite) ? [new T.Vector3(tal[0], tal[1], tal[2]), new T.Vector3(tal[3], tal[4], tal[5])] : [];
  stallFri(fran && fran !== 'fri' ? fran : 'spel', egen > 0 && egen < 180 ? egen : SPELETS_LINS, vy[0], vy[1]);
}
if (kamera === 'fri') friFranAdressen(); else setKamera(kamera);
scen.storlek(); stall(); handtagTill(); visaTid(); visaLista(); visaStatus(); visaVarar(); visaLiv(); välj(null);
$<HTMLButtonElement>('[data-lage=vrida]').disabled = true;
if (query.get('kulor') === '0') { $<HTMLInputElement>('#kulor').checked = false; handtagTill(); }
// Uttrycken i ansiktet: en knapp per uttryck (tonas in, och det förra ut), styrkan, och kameran nära ansiktet.
{ const knappar = document.querySelector<HTMLElement>('#uttryck'), styrka = document.querySelector<HTMLInputElement>('#uttryck-styrka'), styrkaText = document.querySelector<HTMLElement>('#uttryck-styrka-text');
  const visaStyrka = () => { if (styrka && styrkaText) styrkaText.textContent = `${Math.round(Number(styrka.value) * 100)} %`; };
  if (knappar) for (const n of UTTRYCKEN) { const b = document.createElement('button'); b.dataset.uttryck = n; b.textContent = UTTRYCK[n].text; knappar.append(b);
    b.onclick = () => { const pa = hallna.some(u => u.namn === n && u.till === Infinity); minns(); hall(pa ? null : n, Number(styrka?.value ?? 1), true); visaLista(); }; }
  let drar = false; // (ett drag i styrkan är en sak att ångra)
  if (styrka) { styrka.oninput = () => { visaStyrka(); const u = hallna.find(x => x.till === Infinity); if (u) { if (!drar) { minns(); drar = true; } u.styrka = Number(styrka.value); stall(); rita(); } };
    styrka.onchange = () => { drar = false; visaLista(); visaTagning(); }; }
  const naraKnapp = document.querySelector<HTMLButtonElement>('#nara-ansiktet'); if (naraKnapp) naraKnapp.onclick = () => { nara('ansikte'); ritaNu(); };
  // En öppnad tagnings uttryck hålls genast, med sin styrka.
  const halls = OPPNAD?.tagning.uttryck.hallet; if (halls) { if (styrka) styrka.value = String(halls.styrka); hall(halls.namn, halls.styrka); }
  visaStyrka(); visaUttryck(); }
// Tagningarna att öppna ur och schemats rörelser hämtas medan bordet laddas; panelen står sedan där han lämnade den, så att
// ett klick som laddar om sidan (en plats, ett kort, en rörelse i schemat) inte kastar honom till panelens topp.
void Promise.all([hamtaTagningar(), visaSchemat()]).finally(() => { const panel = $('#panel');
  const nyckel = () => 'dockan-scroll-' + $('#panelflikar [aria-selected=true]').dataset.flik;
  try { const y = Number(sessionStorage.getItem(nyckel())); if (y > 0) panel.scrollTop = y; } catch { /* utan minne börjar panelen överst */ }
  window.addEventListener('pagehide', () => { try { sessionStorage.setItem(nyckel(), String(panel.scrollTop)); } catch { /* som ovan */ } }); });
const bord = await scen.bord;
// (en öppnad tagnings dolda bord och kortplatser: de finns i scenen först nu)
for (const vad of ['bord', 'platser'] as const) if (!synligt[vad]) scen.synlig(vad, false);
// Armarna över bordskanten: mäts en gång när bordet (och därmed dess kant) är på plats. Rörelsen ändras inte.
laddarText('armarna över bordskanten'); await new Promise(r => setTimeout(r, 0));
const armar = armarOverBordet(foljd, scen, bord);
// Kroppens mått för spärren, på den docka som visas, i vilan (rörelsens första ruta).
laddarText('kroppens mått');
granser = {matt: matKropp(scen, foljd.frames[0], foljd.hip), bord};
$('#laddar').style.display = 'none'; ritaNu(); requestAnimationFrame(steg);
if (query.get('spela') === '1') spela(true); // (ett klick på en rörelse i schemat spelar den genast)
console.log('Kortplatserna, planen mot bordets tryckta (mm):', JSON.stringify(bord));
console.log('Armarna över bordskanten (minsta luft i mm, rutor genom bordet och under luften):', JSON.stringify(armar));
console.log('Kroppens mått för spärren:', granser.matt);

const greppPaHuden = matKortgrepp(scen.hud);
Object.assign(api, {
  kortgrepp: () => greppPaHuden(nu.card),
  setTime: (t: number) => { spela(false); setTime(t); ritaNu(); },
  setKamera: (k: Kamera) => { setKamera(somKamera(k) ?? 'spel'); ritaNu(); },
  nara: (vad: Nara, fran?: V3, vinkel?: number) => { nara(vad, fran, vinkel); ritaNu(); },
  addChange: (a: Partial<Andring> & {led: Led}) => { const id = läggTill(a); ritaNu(); return id; },
  // Som när han släpper musen efter ett drag (slapp ovan): ändringen som den blev, eller null om den inte syns och togs bort.
  slapp: (id: string) => { const a = lager.andringar.find(x => x.id === id); if (!a) return null; minns(); const kvar = slapp(a); ändrat(); ritaNu(); return kvar ? a : null; },
  removeChange: (id: string) => { taBort(id); ritaNu(); },
  undo: () => { ångra(); ritaNu(); },
  // Dockan, kortet och skon har ingen ruta i panelen: de döljs bara av ett verktyg, för bilden av bordet ensamt.
  visa: (vad: Visa | 'docka' | 'kort' | 'sko' | 'slask', på: boolean) => { if (vad === 'docka' || vad === 'kort' || vad === 'sko' || vad === 'slask') scen.synlig(vad, vad === 'kort' && foljd.kallsegment ? false : på); else visaDel(vad, på); ritaNu(); },
  tillGrund: () => { tillGrund(); ritaNu(); },
  fart: (del: number, ganger: number) => { sattFart(del, ganger); ritaNu(); },
  // De små egna rörelserna, de i panelen (rorelse.ts LIVSDELAR); de sparas med tagningen.
  liv: (delar: Livsdel[], fro?: number) => { sattLiv(delar, fro); ritaNu(); },
  // Ansiktsformer på prov ({eyeBlinkLeft: 1, …}; null tar bort dem): bara i bilden, för den som vill se en form på modellen.
  ansikte: (former: Ansikte | null) => { provansikte = former; ritaNu(); },
  // Ett namngivet uttryck (rorelse.ts UTTRYCK; null tar bort alla): utan tid hålls det i bilden genast, med en tid
  // ({fran, till?, in?, ut?}, filmens sekunder) läggs det på tidslinjen och tonas in och ut, också i en inspelning.
  uttryck: (namn: Uttrycksnamn | null, styrka = 1, nar?: {fran: number; till?: number; in?: number; ut?: number}) => {
    if (namn !== null && !UTTRYCK[namn]) throw Error(`Inget uttryck heter ${namn}. De som finns: ${UTTRYCKEN.join(', ')}.`);
    if (namn === null) { lagda = []; hall(null); } else if (nar) lagda.push(lagUttryck(namn, styrka, nar.fran, nar.till, nar)); else hall(namn, styrka);
    ritaNu(); return {hallna: hallna.map(u => ({namn: u.namn, styrka: u.styrka})), lagda};
  },
  // Alla uttryck (eller de nämnda) ett i taget på tidslinjen, `per` sekunder vart från `fran`, i stället för de lagda; skyltarna är deras namn.
  uttrycksserie: (namn?: Uttrycksnamn[], fran = 0, per = 1.5) => { const s = uttrycksserie(namn, fran, per); lagda = s.lagda; ritaNu(); return {skyltar: s.skyltar, langd: s.langd}; },
  spelaIn,
  // Tagningen: det som visas nu som en tagning (tagning.ts), att spara det under ett namn (det han skriver i panelen; skrivOver
  // för en annan tagning med samma namn) och att ta bort den öppna. Svaren är de panelen visar.
  tagning: () => tagningNu(),
  sparaTagning: async (namn: string, skrivOver = false) => { const svar = await sparaTagning(namn, skrivOver); visaTagning(); return svar; },
  taBortTagning: async () => { const svar = await taBortTagning(); visaTagning(); return svar; },
  // Var grundrörelsen själv, utan ändringar, går utanför kroppens gränser (rorelse.ts grundensBrott). Rättar ingenting.
  granskaGrund: () => granser ? grundensBrott(foljd, granser, tak.ut) : null,
  // Var en kula syns i fönstret (bildpunkter), så att kontrollen kan dra i den med musen.
  kula: (led: Led) => { const p = handtag[led].position.clone().project(camera), r = canvas.getBoundingClientRect(); return {x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height}; },
  state: () => {
    const p = (v: T.Vector3) => [v.x, v.y, v.z].map(n => Math.round(n * 10000) / 10000), hips = scen.bone('Hips'), mm = (n: number) => Math.round(n * 1000) / 1000;
    const grundtid = tak.grund(tid);
    // Hur långt modellens fingerleder ligger från rörelsens handpunkter (mm): knoge, mellanled och ytterled per finger,
    // tummen först. Punkterna är rörelsens (handen den är ritad för); lederna är dockans egna, så skillnaden är vad kroppen inte följer.
    const fingrar = Object.fromEntries((['R', 'L'] as const).map(s => [s, FINGRAR.map(([namn, start]) => [1, 2, 3].map(n => Math.round(scen.bone(`${s === 'R' ? 'Right' : 'Left'}Hand${namn}${n}`).distanceTo(new T.Vector3(...(nu[s].p[start + n - 1] as V3))) * 1000)))]));
    const handled = {R: Math.round(scen.bone('RightHand').distanceTo(new T.Vector3(...(nu.R.w as V3))) * 1000), L: Math.round(scen.bone('LeftHand').distanceTo(new T.Vector3(...(nu.L.w as V3))) * 1000)};
    const armbage = {R: Math.round(scen.bone('RightForeArm').distanceTo(new T.Vector3(...(nu.R.e as V3))) * 1000), L: Math.round(scen.bone('LeftForeArm').distanceTo(new T.Vector3(...(nu.L.e as V3))) * 1000)};
    const axel = {R: Math.round(scen.bone('RightArm').distanceTo(new T.Vector3(...(nu.R.s as V3))) * 1000), L: Math.round(scen.bone('LeftArm').distanceTo(new T.Vector3(...(nu.L.s as V3))) * 1000)};
    // Handleden som kroppen ritade den (figure-model.ts measure, grader, höger sedan vänster): hur långt handen står från
    // underarmen (wrist) och hur långt rutans hand bad om (wristAsked); lika när den ritade handen är rutans.
    // Underarmens vridning (grader, höger sedan vänster) och det som blev kvar åt handleden, och om dockan har vridben i underarmarna.
    const {wrist, wristAsked, twist, wristTwist} = scen.figure.measure();
    // (tagningen: den öppna, vad som skiljer det som visas från den, och vad ett byte skulle kasta; rörelsernas märken och
    // de som har gjorts om sedan den öppna tagningen sparades, null när den är äldre än märkena)
    const skiljer = oppen ? skillnader(oppen.tagning, tagningNu()) : [];
    // (en sekvens: rörelserna som de spelas, vägarna som sattes in, skarvarna, rutan där en giv lämnas för sin svans och de lagda korten)
    return {namn: NAMN, docka: DOCKA, kallsegment: FORSTA.kallsegment ?? null, kortet: KORTET, tagning: oppen ? {namn: oppen.namn, titel: oppen.tagning.titel, fast: oppen.fast, sparad: oppen.tagning.sparad, andrad: skiljer.length > 0, skillnader: skiljer} : null, film: OPPNAD?.film ?? null,
      osparat: osparat(), rorelserna: {marken: MARKEN_NU, gjordaOm: gjordaOmNu()}, sekvens: foljd.sekvens ? {rorelser: SPELAS, broar: foljd.sekvens.broar, skarvar: foljd.sekvens.skarvar, klipp: foljd.sekvens.klipp, borjar: foljd.sekvens.borjar, lagda: foljd.sekvens.lagda.map(x => ({ruta: x.ruta, c: x.kort.c}))} : null,
      // (en runda: händelserna, fröet, stegen med varför, och vad som saknas; korten som ligger på bordet i rutan som visas,
      // och om korten är ett lager)
      runda: RUNDA ? {text: RUNDA.text, fro: RUNDA.fro, kort: RUNDA.kort, steg: RUNDA.steg, saknas: RUNDA.saknas} : null, lagdaNu: bilden(foljd, grundtid, lager.andringar, lager.liv, granser, tak, KORTLAGER).lagda.map(k => k.c), kortlager: KORTLAGER, handledGrader: {ritad: wrist, begard: wristAsked}, vridning: {underarm: twist, handled: wristTwist, vridben: scen.figure.about.forearmTwistBones}, fingrarFranPunkternaMm: fingrar, handledFranPunktenMm: handled, armbageFranPunktenMm: armbage, axelFranPunktenMm: axel, plats: PLATS, rorelser: SPELAS, tid, grundtid, langd: DUR, fart: tak.fart, forvaldTakt: tak.forval, kamera, kameraLage: p(camera.position), spelar, vald, andringar: lager.andringar, delar: tak.delar, grunddelar: foljd.delar, platser: bord, stol: scen.stol, armar, synligt, fel,
      // (bildvinkeln i fönstret, och linsen: kamerans egen bildvinkel före fönstrets vidgning, den tagningen bär för den fria,
      // och kameran den fria drogs ur; kamerans vridning som kvaternion, för den som jämför två bilder)
      bildvinkel: Math.round(camera.fov * 100) / 100, lins: Math.round(lins * 1000) / 1000, kameraUr: kamera === 'fri' ? ur : null, kameraVrid: camera.quaternion.toArray().map(n => Math.round(n * 1e5) / 1e5), kortetsUtseende: scen.kortet(),
      // I läget Vrida: åt vilket håll ringarnas x (den som vrider handen kring underarmen) pekar i världen.
      lage, ringensX: lage === 'vrida' && vald ? p(new T.Vector3(1, 0, 0).applyQuaternion(dragpunkt.quaternion)) : null, axelLeder: {hoger: p(scen.bone('RightArm')), vanster: p(scen.bone('LeftArm'))},
      blick: {punkt: nu.g}, synligaFingerleder: fingerpunkter.punkter.visible ? fingerpunkter.antal : 0,
      // De små egna rörelserna som är på, ansiktet i rutan som visas (formernas vikter; null i vila) och formerna dockans modell har.
      liv: lager.liv ?? null, ansikte: visatAnsikte, ansiktsformer: scen.figure.about.faceShapes,
      // Uttrycken: det som visas nu (det senast lagda som ligger vid tiden, annars det som hålls), de lagda och de hållna.
      uttryck: {nu: uttryckVid(lagda, uttrycksklocka ?? tid)?.namn ?? hallna.find(u => u.till === Infinity)?.namn ?? null, lagda, hallna: hallna.map(u => ({namn: u.namn, styrka: u.styrka})), finns: UTTRYCKEN},
      hoft: {rorelsen: foljd.hip, mannen: p(hips), skillnadMm: Math.round(hips.distanceTo(new T.Vector3(...foljd.hip)) * 1000)},
      leder: {hogerHand: p(scen.bone('RightHand')), vansterHand: p(scen.bone('LeftHand')), hogerArmbage: p(scen.bone('RightForeArm')), vansterArmbage: p(scen.bone('LeftForeArm')), huvud: p(scen.bone('Head')), hogerLar: p(scen.bone('RightUpLeg')), hogerKna: p(scen.bone('RightLeg')), hogerFot: p(scen.bone('RightFoot'))},
      malHogerHand: nu.R.w, malVansterHand: nu.L.w, kort: foljd.kallsegment ? null : nu.card.c, vikter: lager.andringar.map(a => ({id: a.id, vikt: vikt(a, grundtid, tak.ut)})),
      // Vad spärren höll emot vid tiden som visas (led, vad som tog emot, hur mycket, och raden i bilden).
      sparr: {klar: !!granser, stopp: stoppNu, matt: granser && (({bal, huvud, armar: a}) => ({balensHojd: [bal.y0, bal.y0 + (bal.skivor.length - 1) * bal.dy].map(mm), skivor: bal.skivor.length, huvud: {c: huvud.c.map(mm), r: mm(huvud.r)},
        armar: Object.fromEntries((['R', 'L'] as const).map(s => [s, {axel: a[s].axel.map(mm), over: mm(a[s].over), under: mm(a[s].under), tjockUnder: a[s].tjockUnder.map(mm)}]))}))(granser.matt)}};
  },
});
api.ready = true;
