// Rörelseschemat i editorns panel: varje rörelse i schemat (dockan/rorelsekatalog.json: stadierna och rörelserna) som
// antingen finns för dockan som visas, och då spelas med ett klick, eller saknas (Jakob 2026-11-30: "alla sekvenser som finns
// i kartan som antingen att det finns eller inte finns rörelser för dockan även i Dockan").
// Vad som finns har en källa: rörelsernas filer (editorns lista, GET /dockan/rorelser/). Schemat säger vilka filer en rörelse
// är (fältet lyfta, grunddockans namn), och en persons docka har samma filer med sitt namn i stället för grunddockans. Studions
// Karta läser samma två saker (studion/server/schema-routes.ts); testet dockan/tester/editor-schemat.test.ts håller dem lika.
// Rent: ingen I/O.
import {slingaEfter, vilordning, type Samling} from './dockval.ts';

/** Det editorn läser av rörelseschemat. */
export type Katalog = {samling?: string; stadier: {id: string; namn: string}[]; rorelser: {id: string; stadium: string; namn: string; fran: string; till: string; lyfta?: string[]}[]};
/** En rörelse i schemat för en docka: `filer` är dockans rörelser som är den (tom: den saknas). */
export type Schemarad = {id: string; namn: string; filer: string[]; franKortet: boolean};
export type Schemastadium = {id: string; namn: string; rorelser: Schemarad[]};

/** Dockan schemats namn är skrivna för (grunddockan): ur samlingens namn (samling-grund), annars ur det första lyftets. */
export const schematsDocka = (kat: Katalog): string => /^samling-([a-z0-9]+)$/.exec(kat.samling ?? '')?.[1] ?? /^lyft-([a-z0-9]+)-/.exec(kat.rorelser.flatMap(r => r.lyfta ?? [])[0] ?? '')?.[1] ?? 'grund';
/**
 * Schemat för dockan `docka`: stadierna i schemats ordning, och under vart och ett dess rörelser med de filer dockan har
 * (`finns`: editorns lista över rörelserna). En rörelse utan filer saknas för dockan, vad schemat än säger om den.
 */
export function schematFor(kat: Katalog, finns: ReadonlySet<string>, docka: string): Schemastadium[] {
  const grund = schematsDocka(kat), egen = (namn: string) => namn.startsWith(`lyft-${grund}-`) ? `lyft-${docka}-${namn.slice(`lyft-${grund}-`.length)}` : namn;
  return kat.stadier.map(s => ({id: s.id, namn: s.namn, rorelser: kat.rorelser.filter(r => r.stadium === s.id).map(r => ({id: r.id, namn: r.namn,
    filer: [...new Set((r.lyfta ?? []).map(egen))].filter(n => n.startsWith(`lyft-${docka}-`) && finns.has(n)),
    // (rörelsen börjar där kortet har landat: i givens fil är den sista delen, handen hem)
    franKortet: /^A3/.test(r.fran)}))}));
}

/** Det han har valt i panelen: platsen, kortet och givens källa (null: samlingens förval). */
export type Valt = {plats: number; kort: number; kalla: string | null};
/**
 * Vilken av en rörelses filer ett klick spelar: den som passar det han har valt i panelen bäst. Platsen väger tyngst (annars
 * den närmaste), sedan kortet, sedan källan han har valt, sedan samlingens förval (det knapparna för plats och väntan spelar)
 * och sist standardgivens källa; lika bra: den första i schemats ordning. null när rörelsen saknas.
 */
export function schemaval(filer: readonly string[], docka: string, valt: Valt, samling?: Samling | null): string | null {
  const forvalda = new Set(Object.values(samling?.forval ?? {})), standard = samling?.standard?.kalla ?? null;
  const poang = (namn: string) => {
    // (platsen och kortet står i givens namn, i dess andra halvas och i svansens: p4c2, bytet-p4c2, hem-till-bytet-p4c2)
    const del = namn.slice(`lyft-${docka}-`.length), giv = /^(?:bytet-|hem-till-skon-|hem-till-bytet-)?p(\d)(?:c(\d))?(?:-|$)/.exec(del), kalla = /-([a-z]+)$/.exec(del)?.[1] ?? /^vantan-([a-z]+)-/.exec(del)?.[1];
    return (giv ? (Number(giv[1]) === valt.plats ? 1000 : -100 * Math.abs(Number(giv[1]) - valt.plats)) + (Number(giv[2] ?? 1) === valt.kort ? 10 : 0) : 0)
      + (valt.kalla && kalla === valt.kalla ? 4 : 0) + (forvalda.has(namn) ? 2 : 0) + (standard && kalla === standard ? 1 : 0);
  };
  let bast: string | null = null, mest = -Infinity;
  for (const namn of filer) { const p = poang(namn); if (p > mest) { mest = p; bast = namn; } }
  return bast;
}
/**
 * Slingorna genom vilan (de små och de större) spelas i samlingens skrivna ordning (`vila.ordning`, namnen efter
 * lyft-<docka>-): ett klick på en rörelse vars filer alla är slingor spelar den första i ordningen, och medan en av dem
 * spelas den som följer på den, så att klick efter klick går varvet runt. Sidan minns inte var i varvet den är, bara vilken
 * slinga som spelas: ordningen är därför skriven så att varje slinga står en gång innan någon kommer igen, och den som
 * kommer igen först är den första (lyft-till-docka.ts VILORDNING), så att klicken når alla och börjar om.
 * null när rörelsen inte är slingorna, eller samlingen inte har någon ordning.
 */
export function nastaSlinga(filer: readonly string[], spelas: readonly string[], docka: string, samling?: Samling | null): string | null {
  const ordning = vilordning(docka, samling).filter(n => filer.includes(n));
  if (!ordning.length || !filer.every(n => ordning.includes(n))) return null;
  // (sidan minns inte var i varvet han är: platsen är den första där slingan som spelas står)
  return slingaEfter(ordning, ordning.findIndex(n => spelas.includes(n)))!.rorelse;
}
/** Adressens ord som spelar rörelsens fil `fil`, från början; en rörelse som börjar där kortet har landat börjar i filens sista del. */
export function schemaadress(rad: Pick<Schemarad, 'franKortet'>, fil: string, docka: string): Record<string, string> {
  const plats = /^(?:bytet-|hem-till-skon-|hem-till-bytet-)?p(\d)/.exec(fil.slice(`lyft-${docka}-`.length))?.[1];
  return {...(plats ? {plats} : {}), giv: fil, ...(rad.franKortet ? {del: 'sist'} : {}), spela: '1'};
}
