// ORDNAREN: en rundas händelser blir listan av rörelser att spela, från vilan och tillbaka till vilan (Jakob 2026-11-30:
// "Alla sekvenser i rörelseschemat ska kunna gå ihop och allt börjar och slutar i A1"). En ren funktion: samma händelser,
// samma docka och samma frö ger samma lista, och den läser ingenting själv (rörelserna som finns och dockans samling ges in).
// För varje steg säger den varför det valdes (`varfor`), och för det som inte går att spela säger den vad som saknas
// (`saknas`) i stället för att krascha eller hoppa över det tyst.
//
// Rundan: ur vilan (A1) till skon (A2.3), korten i den ordning de ges, och hem till vilan. Vägen efter ett kort väljs av
// mönstret i dockan/kropp/svans.ts (svansFor), efter vad som följer: direkt till källans handbyte (A2M) när nästa kort
// följer från samma källa, då nästa kort spelas från handbytet (givens andra halva); direkt hem till vilan (A1) före en vila
// och efter rundans sista kort; källans lugnare vridning hem till skon före en paus och före ett kort från en annan källa;
// grundens väg bara där den väljs vid namn. Hem över skon (vägen hem) går handen bara där given saknar vägen direkt hem.
// En giv följd av en svans lämnas i rutan där högern lämnar kortet (`tillRuta`; rorelse.ts sekvens klipper den där).
// Kort 3–7 har en giv från handbytet och egna vägar därifrån till nästa handbyte och hem till vilan. I vilan spelas de korta slingorna i
// samlingens skrivna ordning (vila.ordning; dockval.ts slingaEfter, samma väg som ett klick i listan Alla rörelser), en per
// vila, varvet runt. Fröet väljer bara det som inte följer av rundan själv: var i det varvet rundan börjar. Utan frö börjar
// den med den första, och ingenting slumpas.
// Testet dockan/tester/ordnare.test.ts håller att varje steg börjar där det förra slutade.
import {svansFor, type Svansslag} from '../kropp/svans.ts';
import {dockord, forbigangen, fransSkon, kortetsOrd, rorelseFor, rorelseFran, slingaEfter, vagensOrd, vilordning, type Moment, type Samling, type Svansarna} from './dockval.ts';
import {slump, type Ankaret} from './rorelse.ts';

/**
 * En händelse i rundan. `kort`: ett kort ges till en plats (1–7) eller till dealern ('D'); vilket av mottagarens kort det är
 * räknas ur ordningen (det första till platsen är kort 1) om inte `kort` säger det; `kalla` är källan vars giv spelas (utan:
 * den som gäller för rundan, annars samlingens förval) och `svans` ett val vid namn av vägen efter kortet. `paus`: spelet
 * väntar, och handen går hem till skon först. `vila`: dealern vilar i vilan en stund.
 */
export type Handelse = {slag: 'kort'; till: number | 'D'; kort?: number; kalla?: string | null; svans?: Svansslag | null} | {slag: 'paus'} | {slag: 'vila'};
/** Vad ett steg är: en stund i vilan, vägen ur vilan till skon, källans väg från skon till handbytet, ett kort, en svans, eller vägen hem. */
export type Stegslag = 'vila' | 'till-skon' | 'till-bytet' | 'kort' | 'svans' | 'hem' | 'paus';
/**
 * Ett steg: rörelsen (filens namn utan .json), händelsen det hör till (null för det ordnaren lägger till själv), ankarena
 * det spelas mellan, och varför det valdes. `tillRuta`: rörelsen spelas bara till och med den rutan, där svansen tar vid
 * (då är `till` ankaret där kortet har landat, A3P<plats>C<kort>); null när den spelas till sitt slut.
 */
export type Steg = {rorelse: string; vad: Stegslag; handelse: number | null; fran: Ankaret; till: Ankaret; tillRuta: number | null; varfor: string};
/** Något rundan bad om som inte finns: händelsen (null: rundan som helhet) och vad som saknas, i vanliga ord. */
export type Saknad = {handelse: number | null; vad: string};
/** En ordnad runda: stegen i den ordning de spelas, vad som saknas, och hur många kort som ges. */
export type Runda = {docka: string; fro: number | null; steg: Steg[]; saknas: Saknad[]; kort: number};

const ORDNING = ['första', 'andra', 'tredje', 'fjärde', 'femte', 'sjätte', 'sjunde'];
const A1: Ankaret = {namn: 'A1', kalla: null}, SKON: Ankaret = {namn: 'A2.3', kalla: null}, handbytet = (kalla: string | null): Ankaret => ({namn: 'A2M', kalla});
const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Ett kort som går att spela: rörelserna från skon (A2.3) och från källans handbyte (A2M), och givens svansar. */
type Kortet = {plats: number; kort: number; ord: string; kalla: string | null; franSkon: string[]; franBytet: string | null; svansar: Svansarna | null; not: string};
type Sak = {slag: 'kort'; i: number; svans: Svansslag | null; k: Kortet} | {slag: 'dealerkort'; i: number; kort: Moment; hemvagar: Moment[]} | {slag: 'paus'; i: number} | {slag: 'vila'; i: number};

/**
 * Ordnar en runda. `finns` är rörelserna dockan har (editorns lista, utan .json), `samling` hennes samling
 * (dockan/rorelser/samling-<docka>.json), `kalla` källan vars givar spelas där en händelse inte säger sin egen, och `fro`
 * fröet (ett heltal; utan det slumpas ingenting).
 */
export function ordna(handelser: readonly Handelse[], o: {docka: string; finns: ReadonlySet<string>; samling?: Samling | null; kalla?: string | null; fro?: number | null}): Runda {
  const {docka, finns} = o, samling = o.samling ?? null, fro = typeof o.fro === 'number' && Number.isFinite(o.fro) ? Math.round(o.fro) : null;
  const pre = `lyft-${docka}-`, Dockan = dockord(docka).namn, steg: Steg[] = [], saknas: Saknad[] = [];

  // ---- korten: vad varje kort är, innan något ordnas (vägen efter ett kort beror på nästa) --------------------------
  // (antal: hur många kort varje mottagare har fått; lagda: platserna där ett kort ligger, de som har spelats)
  const antal = new Map<number | 'D', number>(), lagda = new Set<number>();
  const kortet = (h: Extract<Handelse, {slag: 'kort'}>, i: number): Kortet | null => {
    const nr = Number.isInteger(h.kort) ? h.kort! : (antal.get(h.till) ?? 0) + 1, raknat = () => antal.set(h.till, Math.max(nr, antal.get(h.till) ?? 0));
    const plats = h.till;
    if (plats === 'D') return null;
    if (!Number.isInteger(plats) || plats < 1 || plats > 7 || nr < 1 || nr > 7) { saknas.push({handelse: i, vad: `Kort ${nr} till plats ${String(plats)}: platserna är 1–7 och tar högst sju kort var.`}); return null; }
    raknat();
    const id = `P${plats}.C${nr}`, ord = kortetsOrd(plats, nr), onskad = h.kalla ?? o.kalla ?? null, inget = () => { saknas.push({handelse: i, vad: `${stor(ord)}: ${Dockan} har inte den given än.`}); return null; };
    const svansarFor = (kalla: string | null, giv: string) => {
      const rad = kalla ? samling?.svansar?.kortplatser?.[id]?.[kalla] : undefined;
      if (!rad || rad.giv !== giv) return null;
      const har = (x?: {rorelse: string}) => x && finns.has(x.rorelse) ? x : undefined;
      return {...rad, vridning: har(rad.vridning), direkt: har(rad.direkt), vilan: har(rad.vilan)};
    };
    if (nr <= 2) {
      // (kort 1 och 2: en hel giv från skon, en variant per källa, och givens andra halva från handbytet; en giv samlingen
      // går förbi spelas inte där ett kort som redan ligger är i dess väg, utan förvalet: dockval.ts forbigangen)
      const del = `p${plats}${nr === 2 ? 'c2' : ''}`, hela = rorelseFran(finns, docka, del, onskad, samling, lagda); if (!finns.has(hela)) return inget();
      const kalla = new RegExp(`^${pre}${del}-([a-z]+)$`).exec(hela)?.[1] ?? null, halva = `${pre}bytet-${del}-${kalla}`;
      const forbi = forbigangen(docka, del, samling);
      return {plats, kort: nr, ord, kalla, franSkon: [hela], franBytet: kalla && finns.has(halva) ? halva : null, svansar: svansarFor(kalla, hela),
        not: !onskad || kalla === onskad ? '' : forbi?.giv === `${pre}${del}-${onskad}` && forbi.forval === hela ? ` (${stor(onskad)}s giv dit spelas inte när ${vagensOrd(forbi)}: ${forbi.skal || 'samlingen går förbi den där'})` : ` (${stor(onskad)} har ingen giv dit)`};
    }
    // (kort 3–7: som samlingen säger, källans väg från skon till handbytet följd av givens andra halva)
    const rad = samling?.rader?.[id], namn = (rad?.spelas ?? '').split(',').filter(Boolean).map(x => pre + x); if (!namn.length || !namn.every(n => finns.has(n))) return inget();
    const kalla = rad?.kalla ?? null, bytet = namn.at(-1)!;
    return {plats, kort: nr, ord, kalla, franSkon: namn, franBytet: namn.length > 1 ? bytet : null, svansar: svansarFor(kalla, bytet), not: onskad && kalla && kalla !== onskad ? ` (finns bara från ${stor(kalla)})` : ''};
  };
  const saker: Sak[] = [];
  const moment = (samling?.moment ?? []).filter(m => finns.has(m.fil));
  handelser.forEach((h, i) => {
    if (h?.slag === 'kort' && h.till === 'D') {
      const nr = h.kort ?? (antal.get('D') ?? 0) + 1;
      antal.set('D', Math.max(nr, antal.get('D') ?? 0));
      const val = moment.filter(m => m.id === 'GIV-EGET' && m.kort === nr && m.fran === 'A2.3');
      const kort = val.find(m => m.kalla === (h.kalla ?? o.kalla ?? samling?.standard?.kalla)) ?? val[0];
      if (!kort) { saknas.push({handelse: i, vad: `Dealerns ${ORDNING[nr - 1] ?? `${nr}:e`} kort: rörelsen är inte byggd än.`}); return; }
      const behoverHem = kort.till !== 'A2.3' && kort.till !== 'A1';
      const hemvagar = behoverHem ? moment.filter(r => r.fran === kort.till && (r.till === 'A1' || r.till === 'A2.3')
        && r.id !== 'GIV-EGET' && (!r.kalla || !kort.kalla || r.kalla === kort.kalla)) : [];
      if (behoverHem && !hemvagar.length) { saknas.push({handelse: i, vad: `Dealerns kort ${nr}: vägen tillbaka från ${kort.till} saknas.`}); return; }
      saker.push({slag: 'dealerkort', i, kort, hemvagar});
    }
    else if (h?.slag === 'kort') { const k = kortet(h, i); if (k) { lagda.add(k.plats); saker.push({slag: 'kort', i, svans: h.svans ?? null, k}); } }
    else if (h?.slag === 'paus' || h?.slag === 'vila') saker.push({slag: h.slag, i});
    else saknas.push({handelse: i, vad: `En händelse av slaget ”${String((h as {slag?: unknown} | null)?.slag)}” finns inte: den spelas inte.`});
  });

  // ---- vilan: vilken slinga dockan vilar i ------------------------------------------------------------------------
  // (de korta slingorna genom vilan i samlingens skrivna ordning, de dockan har; en docka utan slingor vilar i samlingens
  // förvalda väntor, i tur och ordning)
  const slingor = vilordning(docka, samling).filter(n => finns.has(n)), vantor = ['vantan-1', 'vantan-2'].map(x => rorelseFor(docka, x, samling)).filter(n => finns.has(n));
  const vilor = slingor.length ? slingor : vantor, vad = slingor.length ? 'slingan' : 'väntan';
  // (platsen i varvet där den senaste står; fröet säger var varvet börjar, och sedan följer ordningen)
  let plats = fro === null || !vilor.length ? -1 : Math.floor(slump(fro)() * vilor.length) - 1;
  const vilan = (): {rorelse: string; varfor: string} | null => {
    const nasta = slingaEfter(vilor, plats); if (!nasta) return null;
    plats = nasta.plats;
    return {rorelse: nasta.rorelse, varfor: `vilan: ${vad} på plats ${plats + 1} av ${vilor.length} i samlingens ordning${fro === null ? '' : ` (fröet ${fro} säger var varvet börjar)`}`};
  };

  // ---- stegen -----------------------------------------------------------------------------------------------------
  /** Ankaret dockan står i, där nästa steg börjar. */
  let star: Ankaret = A1, givna = 0;
  const lagg = (rorelse: string, vad: Stegslag, handelse: number | null, fran: Ankaret, till: Ankaret, varfor: string) => { steg.push({rorelse, vad, handelse, fran, till, tillRuta: null, varfor}); star = till; };
  const TILLSKON = rorelseFor(docka, 'till-skon', samling), HEM = rorelseFor(docka, 'hem', samling);
  // (hem från skon till vilan: där ett kort följdes av en svans hem till skon, eller dockan väntade vid skon)
  const hem = (handelse: number | null, varfor: string) => {
    if (star.namn !== 'A2.3') return;
    if (finns.has(HEM)) lagg(HEM, 'hem', handelse, SKON, A1, varfor); else { saknas.push({handelse, vad: `Vägen från skon hem till vilan: ${Dockan} har den inte.`}); star = A1; }
  };
  saker.forEach((sak, j) => {
    if (sak.slag === 'vila') {
      hem(sak.i, 'dealern vilar: från skon hem till vilan');
      const v = vilan(); if (v) lagg(v.rorelse, 'vila', sak.i, A1, A1, v.varfor); else saknas.push({handelse: sak.i, vad: `Vilan: ${Dockan} har ingen rörelse i vilan.`});
      return;
    }
    if (sak.slag === 'paus') {
      const vantan = moment.find(m => m.fran === star.namn && m.till === star.namn && (star.namn === 'A2.3' ? m.id === 'REDO-GRUND' : m.id === 'INSATS-VILA'));
      if (vantan) lagg(vantan.fil, 'paus', sak.i, star, star, 'dealern väntar medan spelet pågår');
      else if (star.namn === 'A2.3') saknas.push({handelse: sak.i, vad: 'Pausen: en väntan vid skon medan spelet väntar är inte byggd, så dockan går vidare utan uppehåll.'});
      return;
    }
    const i = sak.i, nasta = saker[j + 1] as Sak | undefined;
    if (star.namn === 'A1') {
      if (finns.has(TILLSKON)) lagg(TILLSKON, 'till-skon', i, A1, SKON, givna ? 'ur vilan till skon igen, före nästa kort' : 'ur vilan till skon, före rundans första kort');
      else { saknas.push({handelse: i, vad: `Vägen ur vilan till skon: ${Dockan} har den inte.`}); star = SKON; }
    }
    if (sak.slag === 'dealerkort') {
      const {kort, hemvagar} = sak;
      const mal = !nasta || nasta.slag === 'vila' ? 'A1' : 'A2.3';
      const tillbaka = hemvagar.find(r => r.till === mal) ?? hemvagar[0];
      lagg(kort.fil, 'kort', i, SKON, {namn: kort.till, kalla: kort.till === 'A3DC1' ? kort.kalla ?? null : null}, `dealerns ${ORDNING[(kort.kort ?? 1) - 1]} kort till den egna kortplatsen`);
      givna++;
      if (tillbaka) lagg(tillbaka.fil, 'hem', i, star, {namn: tillbaka.till, kalla: null}, 'handen tillbaka när dealerns kort ligger');
      return;
    }
    const {k} = sak, foljer = nasta?.slag === 'kort' ? nasta.k : null, Ord = stor(k.ord), fran = k.kalla ? `, ${stor(k.kalla)}s giv` : '';
    // Kortet: från handbytet när handen redan står där (efter svansen direkt dit), annars från skon.
    if (star.namn === 'A2M') lagg(k.franBytet!, 'kort', i, star, SKON, `${Ord}${fran}${k.not}: från handbytet, dit handen gick direkt från förra kortet`);
    else k.franSkon.forEach((namn, x) => { const sist = x === k.franSkon.length - 1;
      lagg(namn, sist ? 'kort' : 'till-bytet', i, x ? handbytet(k.kalla) : SKON, sist ? SKON : handbytet(k.kalla), sist ? `${Ord}${fran}${k.not}: ${x ? 'från handbytet' : 'hela given, från skon'}` : `${Ord}: kort 3–7 har bara givens andra halva, så först källans väg från skon till handbytet`); });
    givna++;
    // Vägen efter kortet: mönstret väljer efter vad som följer (det som saknas och hoppas över räknas inte): ett kort, en
    // paus, eller en vila (också när rundan är slut efter kortet).
    const kortsteg = steg[steg.length - 1], foreVila = !nasta || nasta.slag === 'vila';
    const utanVilan = 'vägen direkt hem till vilan finns inte för den given, så handen går hem till skon och därifrån till vilan';
    if (!k.svansar) { saknas.push({handelse: i, vad: `${Ord} har ingen svans än: handen går grundens väg hem till skon${foljer ? ', också när nästa kort följer' : foreVila ? ' och därifrån till vilan, inte direkt hem till vilan' : ''}.`}); return; }
    const direktGar = !!foljer && foljer.kalla === k.kalla && !!foljer.franBytet && k.svansar.direkt;
    const val = svansFor({nasta: foljer ? 'kort' : foreVila ? 'vila' : 'paus', kalla: k.kalla ?? '', nastaKalla: foljer?.kalla ?? null, vald: sak.svans}, {vridning: k.svansar.vridning, direkt: direktGar, vilan: k.svansar.vilan});
    const hoppade = (nasta ? nasta.i : handelser.length) - i - 1, sedan = !nasta ? 'rundans sista kort' : nasta.slag === 'vila' ? 'sedan vilar dealern' : nasta.slag === 'paus' ? 'sedan väntar spelet' : nasta.slag === 'dealerkort' ? 'sedan ges dealerns eget kort' : `sedan ${foljer!.ord}`;
    const skal = `${sedan}${hoppade > 0 ? ` (${hoppade === 1 ? 'en händelse' : `${hoppade} händelser`} däremellan saknas)` : ''}; ${val.varfor}`;
    if (foreVila && !sak.svans && val.slag !== 'vilan') saknas.push({handelse: i, vad: `${Ord}: ${utanVilan}.`});
    if (val.slag === 'grund') { kortsteg.varfor += `; hem går handen grundens väg, i givens egen fil (${skal})`; return; }
    const ruta = kortsteg.rorelse === k.svansar.giv ? k.svansar.ruta : kortsteg.rorelse === k.svansar.bytet ? k.svansar.rutaIBytet : null;
    if (ruta === null) { saknas.push({handelse: i, vad: `${Ord}: svansen hör inte till den given, så handen går grundens väg hem till skon.`}); return; }
    const landat: Ankaret = {namn: `A3P${k.plats}C${k.kort}`, kalla: null};
    kortsteg.till = landat; kortsteg.tillRuta = ruta;
    const SVANSEN = {direkt: ['handen direkt till nästa handbyte', handbytet(k.kalla)], vilan: ['handen direkt hem till vilan, högern från kortet och vänstern från skon', A1], vridning: ['handen lugnt hem till skon, källans vridning', SKON]} as const;
    lagg(k.svansar[val.slag]!.rorelse, 'svans', i, landat, SVANSEN[val.slag][1], `${SVANSEN[val.slag][0]}: ${skal}`);
  });
  hem(null, 'rundan är slut: från skon hem till vilan');
  return {docka, fro, steg, saknas, kort: givna};
}

/** Rundans rörelser som en sekvens i adressens ord (?sekvens=): namnen efter lyft-<docka>-, i den ordning de spelas. */
export const rundansSekvens = (r: Runda): string[] => r.steg.map(s => s.rorelse.slice(`lyft-${r.docka}-`.length));

/**
 * Öppningen av en runda till platserna `platser`: dealern vilar, ett första kort till var och en närmast skon först, som en
 * dealer ger dem, och ett till dealern, sedan ett andra till var och en och till dealern, och dealern vilar.
 */
export function oppningen(platser: readonly number[]): Handelse[] {
  const varv = (): Handelse[] => [...fransSkon(platser).map((till): Handelse => ({slag: 'kort', till})), {slag: 'kort', till: 'D'}];
  return [{slag: 'vila'}, ...varv(), ...varv(), {slag: 'vila'}];
}

// ---- rundan i adressen (?runda=) ----------------------------------------------------------------------------------
/**
 * Så många händelser den fria rundtexten i adressen tar. Ett kort med en vila efter är som mest
 * fem: ett tredje kort (till skon, källans väg till handbytet, halvan, hem och vilan). Kort 1 och 2 går direkt hem till
 * vilan: fyra (till skon, kortet, svansen och vilan).
 */
export const RUNDA_MEST = 32;
/**
 * En runda som adressens ord: mottagarna i den ordning korten ges (1–7, d för dealern), och orden paus och vila, med komma
 * emellan: vila,4,6,d,4,6,d,vila. Händelser som säger sitt eget kort, sin källa eller sin svans har inget ord här.
 */
export const rundtext = (handelser: readonly Handelse[]): string => handelser.map(h => h.slag === 'kort' ? String(h.till).toLowerCase() : h.slag).join(',');
/** Händelserna ur adressens ord (rundtext), eller varför de inte går att läsa, i vanliga ord. */
export function handelserAv(text: string): {handelser: Handelse[]; fel: null} | {handelser: null; fel: string} {
  const ord = text.toLowerCase().split(',').map(x => x.trim()).filter(Boolean), handelser: Handelse[] = [];
  for (const x of ord) {
    if (/^[1-7]$/.test(x)) handelser.push({slag: 'kort', till: Number(x)}); else if (x === 'd') handelser.push({slag: 'kort', till: 'D'}); else if (x === 'paus' || x === 'vila') handelser.push({slag: x});
    else return {handelser: null, fel: `En runda skrivs som platserna korten ges till, i ordning (1–7, d för dealern, och orden paus och vila), som vila,4,6,d,4,6,d,vila: ”${x.slice(0, 20)}” är inget av dem.`};
  }
  if (!handelser.length || handelser.length > RUNDA_MEST) return {handelser: null, fel: `En runda har mellan 1 och ${RUNDA_MEST} händelser.`};
  return {handelser, fel: null};
}
