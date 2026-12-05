// Rörelseschemat i editorns panel: varje rörelse i schemat (dockan/rorelsekatalog.json: stadierna och rörelserna) som
// antingen finns för dockan som visas, och då spelas med ett klick, eller saknas (Jakob 2026-11-30: "alla sekvenser som finns
// i kartan som antingen att det finns eller inte finns rörelser för dockan även i Dockan").
// Vad som finns har en källa: rörelsernas filer (editorns lista, GET /dockan/rorelser/). Schemat säger vilka filer en rörelse
// är (fältet lyfta, grunddockans namn), och en persons docka har samma filer med sitt namn i stället för grunddockans. Studions
// Karta läser samma två saker (studion/server/schema-routes.ts); testet dockan/tester/editor-schemat.test.ts håller dem lika.
// Rent: ingen I/O.
import {franTill, vidKort} from '../rorelseschema.ts';
import {slingaEfter, vilordning, type Samling} from './dockval.ts';

/** Det editorn läser av rörelseschemat. */
export type Katalog = {samling?: string; stadier: {id: string; namn: string}[]; rorelser: {id: string; stadium: string; namn: string; skrivs?: string; lyfta?: string[]}[]};
/** En rörelse i schemat för en docka: `filer` är dockans rörelser som är den (tom: den saknas). */
export type Schemarad = {id: string; namn: string; filer: string[]; franKortet: boolean};
export type Schemastadium = {id: string; namn: string; rorelser: Schemarad[]};

/** Dockan schemats namn är skrivna för (grunddockan): ur samlingens namn (samling-grund), annars ur det första lyftets. */
export const schematsDocka = (kat: Katalog): string => /^samling-([a-z0-9]+)$/.exec(kat.samling ?? '')?.[1] ?? /^lyft-([a-z0-9]+)-/.exec(kat.rorelser.flatMap(r => r.lyfta ?? [])[0] ?? '')?.[1] ?? 'grund';
/**
 * Schemat för dockan `docka`: stadierna i schemats ordning, och under vart och ett dess rörelser med de filer dockan har
 * (`finns`: editorns lista över rörelserna). En rörelse utan filer saknas för dockan, vad schemat än säger om den.
 */
export function schematFor(kat: Katalog, finns: ReadonlySet<string>, docka: string, samling?: Samling | null): Schemastadium[] {
  const grund = schematsDocka(kat), egen = (namn: string) => namn.startsWith(`lyft-${grund}-`) ? `lyft-${docka}-${namn.slice(`lyft-${grund}-`.length)}` : namn;
  return kat.stadier.map(s => ({id: s.id, namn: s.namn, rorelser: kat.rorelser.filter(r => r.stadium === s.id).map(r => ({id: r.id, namn: r.namn,
    filer: [...new Set([...(r.lyfta ?? []).map(egen), ...(samling?.moment ?? []).filter(m => m.id === r.id).map(m => m.fil)])].filter(n => n.startsWith(`lyft-${docka}-`) && finns.has(n)),
    // (rörelsen börjar där kortet har landat: i givens fil är den sista delen, handen hem)
    franKortet: vidKort(franTill(r.skrivs)?.fran ?? '')}))}));
}

/** Det han har valt i panelen: platsen, kortet och givens källa (null: samlingens förval). */
export type Valt = {plats: number; kort: number; kalla: string | null};
/**
 * Vilken av en rörelses filer ett klick spelar: den som passar det han har valt i panelen bäst. Platsen väger tyngst (annars
 * den närmaste), sedan kortet, sedan källan han har valt, sedan samlingens förval (det knapparna för plats, kort och väntan
 * spelar: `forval`, och för kort 3–7 `rader`) och sist standardgivens källa; lika bra: den första i schemats ordning. En
 * rörelse vars filer är för flera kort (handen hem efter kortet, från vilket kort som helst) gäller kortet han står på: har
 * ingen av dem det kortet saknas rörelsen för det, och ett annat korts fil spelas aldrig i dess ställe. En rörelse vars
 * filer alla är för ett och samma kort (andra kortet) är det kortet. null när rörelsen saknas.
 */
export function schemaval(filer: readonly string[], docka: string, valt: Valt, samling?: Samling | null): string | null {
  const pre = `lyft-${docka}-`, standard = samling?.standard?.kalla ?? null;
  const forvalda = new Set([...Object.values(samling?.forval ?? {}), ...Object.values(samling?.rader ?? {}).flatMap(r => (r.spelas ?? '').split(',').filter(Boolean).map(x => pre + x))]);
  // (platsen och kortet står i givens namn, i dess andra halvas och i svansens: p4c2, bytet-p4c2, hem-till-bytet-p4c2, hem-till-vilan-p4c2)
  const moment = new Map((samling?.moment ?? []).map(m => [m.fil, m]));
  const givAv = (namn: string) => {
    const sak = moment.get(namn), position = /^(?:P([1-7])|D)(?:\.C([1-7]))?$/.exec(sak?.plats ?? '');
    if (sak && position) return {plats: Number(position[1] ?? 0), kort: sak.kort ?? Number(position[2] ?? 1)};
    const m = /^(?:bytet-|hem-till-skon-|hem-till-bytet-|hem-till-vilan-)?p(\d)(?:c(\d))?(?:-|$)/.exec(namn.slice(pre.length)); return m ? {plats: Number(m[1]), kort: Number(m[2] ?? 1)} : null; };
  const korten = new Set(filer.flatMap(n => givAv(n)?.kort ?? []));
  const kandidater = korten.size > 1 ? filer.filter(n => givAv(n)?.kort === valt.kort) : filer;
  const poang = (namn: string) => {
    const del = namn.slice(pre.length), giv = givAv(namn), kalla = moment.get(namn)?.kalla ?? /-([a-z]+)$/.exec(del)?.[1] ?? /^vantan-([a-z]+)-/.exec(del)?.[1];
    return (giv ? (giv.plats === valt.plats ? 1000 : -100 * Math.abs(giv.plats - valt.plats)) + (giv.kort === valt.kort ? 10 : 0) : 0)
      + (valt.kalla && kalla === valt.kalla ? 4 : 0) + (forvalda.has(namn) ? 2 : 0) + (standard && kalla === standard ? 1 : 0);
  };
  let bast: string | null = null, mest = -Infinity;
  for (const namn of kandidater) { const p = poang(namn); if (p > mest) { mest = p; bast = namn; } }
  return bast;
}
/**
 * Slingorna genom vilan (de små och de större) spelas i samlingens skrivna ordning (`vila.ordning`, namnen efter
 * lyft-<docka>-): ett klick på en rörelse vars filer alla är slingor spelar den första i ordningen, och medan en av dem
 * spelas den som följer på den, så att klick efter klick går varvet runt. Sidan minns inte var i varvet den är, bara vilken
 * slinga som spelas: ordningen är därför skriven med varje slinga en gång per varv (dockan/verktyg/lyft/vantan.ts VILORDNING), så
 * att klicken når alla i samma ordning som vilorna i en runda och börjar om.
 * null när rörelsen inte är slingorna, eller samlingen inte har någon ordning.
 */
export function nastaSlinga(filer: readonly string[], spelas: readonly string[], docka: string, samling?: Samling | null): string | null {
  const ordning = vilordning(docka, samling).filter(n => filer.includes(n));
  if (!ordning.length) return null;
  const fonster = new Set(samling?.moment?.filter(m => m.id === 'VILA-VARIANT').map(m => m.fil));
  if (filer.some(n => !ordning.includes(n) && !fonster.has(n))) return null;
  // (sidan minns inte var i varvet han är: platsen är den första där slingan som spelas står)
  return slingaEfter(ordning, ordning.findIndex(n => spelas.includes(n)))!.rorelse;
}
/** Adressens ord som spelar rörelsens fil `fil`, från början; en rörelse som börjar där kortet har landat börjar i filens sista del. */
export function schemaadress(rad: Pick<Schemarad, 'franKortet'>, fil: string, docka: string): Record<string, string> {
  const plats = /^(?:bytet-|hem-till-skon-|hem-till-bytet-|hem-till-vilan-)?p(\d)/.exec(fil.slice(`lyft-${docka}-`.length))?.[1];
  return {...(plats ? {plats} : {}), giv: fil, ...(rad.franKortet ? {del: 'sist'} : {}), spela: '1'};
}
