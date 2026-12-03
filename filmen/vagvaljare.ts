// Vägväljaren: en väg genom dealerns ankare (['A1', 'A2.3', 'A2M', 'A3P4C1']) och filmregistrets rader in; ut per steg i vägen
// de klipp som går just den sträckan, i sina sekvenser med klass (förval, varianter, oklassade och bortvalda), ett förslag som
// täcker hela vägen, grannkraven och korten vid varje skarv, och i ord det som saknas. Ren: läser ingen disk och ändrar inget,
// så att scenens kontrollplatta (GET /api/klipp/vag, studion/server/klipp-routes.ts) och spelets ordnare frågar samma sak.
// Test: filmen/tester/vagvaljare.test.ts.
//
// - Raderna är registrets som lasFilmregister ger dem (lagret/filmregister.ts), originalen med: sekvenserna, förvalet,
//   varianterna, de bortvalda och filmens klass är registrets egna (sekvenser), inte räknade här.
// - Ett klipp går en bit av vägen när dess ankare, som klippet skrivs (GIV A2.3>A2M>A3P1C1), står i vägen i samma följd. Ett
//   klipp kan alltså gå flera steg, och vägen kan då täckas på flera sätt: varje steg har de bitar som börjar där (steg[i].bitar,
//   den på ett steg först), och satt säger hur många sätt det finns att täcka hela vägen med klipp som inte är bortvalda.
// - Klassen (modell, höjd och styrning i ett ord, klassAv) håller isär det som inte får blandas: en sekvens är en klass, och
//   förslaget byter inte klass utan skäl. Ett klipp utan klass är "okänd" (null).
// - Förslaget (delar) väljs för hela vägen på en gång, så att skarvarna håller: förvalet, annars ett oklassat som är aktuellt
//   och utskuret, annars en utskuren variant, annars ett utskuret oklassat gjort efter en äldre rörelse (scenen spelar dem
//   alla). Färre skarvar går före fler. En skarv vid handbytet eller dealerns första kort (A2M, A3DC1) håller bara mellan
//   klipp från samma källa, ett klipp som är bundet till en granne (bundenTill) vill ha just den, och korten i handen och i
//   slasken ska hänga ihop, och på filten där filmen behåller sina liggande kort (insamlingen); det som inte håller sägs vid
//   skarven (skarvar). Ett klipp som den som frågar har
//   valt (val.valda, vid sin plats i vägen) går före allt annat utom ett bortvalt, som aldrig väljs.
// - Ett steg som inget klipp kan spela blir en lucka (en del utan klipp), och saknas säger varför.
import {liggandeKortTasBort, sekvenser, type Ankarbild, type Bord, type Klipp, type Original} from '../lagret/filmregister.ts';

/**
 * Ett klipp som vägväljaren läser det: registrets klipp, med aktuell (lasFilmregister) och om dess utskurna fil finns
 * (utskuren: false när den saknas; utelämnat är okänt och tas som att den finns) och är gjord som i dag (utskurenNu: false
 * när filen är utskuren i en äldre version; av två klipp som annars är lika föreslås det som är utskuret som i dag).
 */
export type VagKlipp = Klipp & {aktuell?: boolean; utskuren?: boolean; utskurenNu?: boolean};
/**
 * En sekvens i en bit (lagret/filmregister.ts Sekvens): klassen, förvalet, varianterna, de oklassade och de bortvalda (visas,
 * väljs aldrig). forvalHans: förvalet är hans eget (klippets rad säger val forval), inte ett som registret har valt själv.
 */
export type Grupp<T> = {sekvens: string; klass: string | null; forval: T | null; forvalHans: boolean; varianter: T[]; oklassade: T[]; bort: T[]};
/** En bit av vägen: från ankaret vid index fran till det vid index till (till > fran), de skrivningar som går den och dess sekvenser, klass för klass. */
export type Bit<T> = {fran: number; till: number; skrivs: string[]; grupper: Grupp<T>[]};
/** Ett steg i vägen, från ett ankare till nästa: bitarna som börjar här, den på ett steg först. */
export type Steg<T> = {fran: string; till: string; bitar: Bit<T>[]};
/** Varför ett klipp står i förslaget: valt av den som frågar, förvalet, ett aktuellt oklassat, en variant, eller ett gjort efter en äldre rörelse. */
export type Grund = 'vald' | 'forval' | 'aktuellt' | 'variant' | 'aldre';
/** En del av förslaget: biten från index fran till index till, dess klipp (null: en lucka, ett steg som inget klipp kan spela) och dess klass. */
export type Del<T> = {fran: number; till: number; klipp: T | null; grund: Grund | null; klass: string | null};
/** Korten vid en skarv: det förra klippets bord efter mot nästa klipps bord före (filten och ryggarna tomma där spelet lägger korten). */
export type Kortskillnad = {filten: {baraForra: string[]; baraNasta: string[]}; ryggUpp: {baraForra: string[]; baraNasta: string[]}; handen: [number, number] | null; slasken: [number, number] | null};
/**
 * En skarv mellan två delar i följd, vid ankaret vid: källan när den byts vid handbytet eller dealerns första kort, grannkraven
 * som inte håller (bunden.efter: det förra klippet ska följas av det klippet; bunden.fore: nästa ska föregås av det), korten
 * (null där något av dem har korten som lager), och allt det i ord (tom: skarven håller).
 */
export type Skarv = {vid: string; forra: string; nasta: string; kalla: [string, string] | null; bunden: {efter?: string; fore?: string}; kort: Kortskillnad | null; ord: string[]};
export type Vag<T> = {ankare: string[]; steg: Steg<T>[]; satt: number; delar: Del<T>[]; skarvar: Skarv[]; saknas: string[]};
/**
 * klass: bara den klassen föreslås (utelämnat: alla; null: de utan klass); valda: klipp som den som frågar har valt, vid indexet
 * i vägen där klippet börjar; krav: ett klipp går biten från index fran till index till bara när kravet säger ja (spelets
 * ordnare, filmen/spelordnare.ts kravFor: ett steg i ett och samma ankare känns inte igen på ankarena, så VILA A1>A1 och
 * DEALERNS TUR A1>A1 hålls isär här).
 */
export type VagVal<T = VagKlipp> = {klass?: string | null; valda?: readonly {fran: number; id: string}[]; krav?: (klipp: T, fran: number, till: number) => boolean};

/** Ankarena där ett klipp går ihop bara med ett klipp från samma källa (lagret/filmregister.ts PER_KALLA). */
const PER_KALLA = /^(?:A2M|A3DC1)$/;
/** Ett klipps ankare ur skrivningen (STADIUM [Pn] [ut|in] A>B[>C…]), eller null. */
export const ankarenI = (skrivs: string): string[] | null => /(\S+(?:>\S+)+)$/.exec(skrivs)?.[1].split('>') ?? null;
const KALLOR: Record<string, string> = {danilo: 'Danilo', frasse: 'Frasse'};
const kallan = (k: string) => KALLOR[k] ?? k;
/** Korten som bara står i det förra bordet och de som bara står i nästa, var för sig i ordning. */
const skillnad = (forra: readonly string[], nasta: readonly string[]) =>
  ({baraForra: forra.filter(x => !nasta.includes(x)).sort(), baraNasta: nasta.filter(x => !forra.includes(x)).sort()});
/** Korten vid en skarv, eller null när något av klippen saknar sitt bord. */
function kortVid(forra: Bord | undefined, nasta: Bord | undefined): Kortskillnad | null {
  if (!forra || !nasta) return null;
  return {filten: skillnad(forra.paFilten ?? [], nasta.paFilten ?? []), ryggUpp: skillnad(forra.kortMedRyggUpp ?? [], nasta.kortMedRyggUpp ?? []),
    handen: forra.iHanden !== nasta.iHanden ? [forra.iHanden, nasta.iHanden] : null, slasken: forra.iSlasken !== nasta.iSlasken ? [forra.iSlasken, nasta.iSlasken] : null};
}
/**
 * Skarven mellan två klipp i följd vid ankaret vid, med det som inte håller i ord. Där efterarbetet tar bort de liggande korten
 * ur båda klippen (liggandeKortTasBort) lägger spelet korten på filten, så bara handen och slasken hålls mot varandra.
 */
export function skarvMellan(forra: Klipp, nasta: Klipp, vid: string): Skarv {
  const ord: string[] = [];
  const kalla = PER_KALLA.test(vid) && forra.kalla && nasta.kalla && forra.kalla !== nasta.kalla ? [forra.kalla, nasta.kalla] as [string, string] : null;
  if (kalla) ord.push(`Vid ${vid} byts källan från ${kallan(kalla[0])} till ${kallan(kalla[1])}`);
  const bunden: Skarv['bunden'] = {};
  if (forra.bundenTill?.efter !== undefined && forra.bundenTill.efter !== nasta.id) { bunden.efter = forra.bundenTill.efter; ord.push('Klippet före hör ihop med ett annat klipp efter sig'); }
  if (nasta.bundenTill?.fore !== undefined && nasta.bundenTill.fore !== forra.id) { bunden.fore = nasta.bundenTill.fore; ord.push('Klippet efter hör ihop med ett annat klipp före sig'); }
  const kort = forra.korten === 'i bilden' && nasta.korten === 'i bilden' ? kortVid(forra.efter, nasta.fore) : null;
  if (kort && liggandeKortTasBort(forra) && liggandeKortTasBort(nasta)) kort.filten = kort.ryggUpp = {baraForra: [], baraNasta: []};
  if (kort) {
    const filten = kort.filten.baraForra.length + kort.filten.baraNasta.length, rygg = kort.ryggUpp.baraForra.length + kort.ryggUpp.baraNasta.length;
    if (filten) ord.push(`På filten skiljer ${filten} kort`);
    if (kort.handen) ord.push(`I handen ${kort.handen[0]} före, ${kort.handen[1]} efter`);
    if (kort.slasken) ord.push(`I slasken ${kort.slasken[0]} före, ${kort.slasken[1]} efter`);
    if (rygg) ord.push(`Ryggen upp skiljer på ${rygg} kort`);
  }
  return {vid, forra: forra.id, nasta: nasta.id, kalla, bunden, kort, ord};
}
/** Vad en skarv kostar i förslaget: källan som byts väger tyngst, sedan grannkraven, en ny klass, och korten i handen, i slasken och på filten. */
function skarvensKostnad(s: Skarv, klassForra: string | null, klassNasta: string | null): number {
  let k = (s.kalla ? 1000 : 0) + (s.bunden.efter !== undefined ? 500 : 0) + (s.bunden.fore !== undefined ? 500 : 0);
  if (s.kort) k += (s.kort.handen ? 4 : 0) + (s.kort.slasken ? 2 : 0) + (s.kort.filten.baraForra.length + s.kort.filten.baraNasta.length ? 1 : 0) + (s.kort.ryggUpp.baraForra.length + s.kort.ryggUpp.baraNasta.length ? 1 : 0);
  return k + (klassForra !== null && klassNasta !== null && klassForra !== klassNasta ? 50 : 0);
}
/** Kostnaden för en del i förslaget utöver klippets eget: varje del en skarv till, så att ett klipp över två steg går före två. */
const DEL = 2, LUCKA = 100000, VALD = -2000, BUNDEN = 500;
type Roll = 'forval' | 'variant' | 'oklassad' | 'bort';

/**
 * Vägväljaren: för vägen ankare (två eller fler) och registrets rader (lasFilmregister: originalen och klippen), varje stegs
 * klipp, förslaget, skarvarna och det som saknas (se filens huvud). Sekvensernas och klippens ordning i svaret är registrets.
 */
export function valjVag<T extends VagKlipp>(ankare: readonly string[], rader: readonly (T | Original | Ankarbild)[], val: VagVal<T> = {}): Vag<T> {
  const n = ankare.length, vag = [...ankare];
  if (n < 2) return {ankare: vag, steg: [], satt: 0, delar: [], skarvar: [], saknas: [n ? 'Vägen behöver ett ankare till' : 'Vägen har inga ankare']};
  // Registrets sekvenser: varje klipps roll i sin sekvens (förval, variant, oklassat, bortvalt) och dess klass. Förvalet är
  // det sekvensen spelar (spelas): hans eget, annars det automatiska, räknat med vilka klipp som är utskurna i dagens version,
  // som Klippen räknar det (lagret/filmregister.ts sekvenser); står det också bland de andra är det förvalet.
  const utskurna = new Set(rader.filter((r): r is T => (r as T).slag === 'klipp' && (r as T).utskurenNu === true).map(r => r.id));
  const grupper = sekvenser<T>(rader, {utskurna}), roll = new Map<T, Roll>(), klassAv = new Map<T, string | null>(), gruppAv = new Map<T, number>();
  grupper.forEach((s, g) => {
    for (const [r, k] of [...(s.spelas ? [[s.spelas, 'forval'] as const] : []), ...s.varianter.map(r => [r, 'variant'] as const), ...s.oklassade.map(r => [r, 'oklassad'] as const), ...s.bort.map(r => [r, 'bort'] as const)]) {
      if (roll.has(r)) continue;
      roll.set(r, k); klassAv.set(r, s.klass); gruppAv.set(r, g);
    }
  });
  const klipp = rader.filter((r): r is T => roll.has(r as T)), klass = (r: T) => klassAv.get(r) ?? null;
  // Bitarna: varje plats i vägen där ett klipps ankare står i följd.
  const bitar = new Map<string, {fran: number; till: number; rader: T[]}>();
  for (const r of klipp) {
    const k = ankarenI(r.skrivs);
    if (!k) continue;
    for (let i = 0; i + k.length <= n; i++) if (k.every((a, x) => a === vag[i + x]) && (!val.krav || val.krav(r, i, i + k.length - 1))) {
      const nyckel = `${i}>${i + k.length - 1}`, b = bitar.get(nyckel) ?? {fran: i, till: i + k.length - 1, rader: []};
      b.rader.push(r); bitar.set(nyckel, b);
    }
  }
  const per = Array.from({length: n - 1}, () => [] as {fran: number; till: number; rader: T[]}[]);
  for (const b of bitar.values()) per[b.fran].push(b);
  for (const p of per) p.sort((a, b) => a.till - b.till);
  // En bits sekvenser, klass för klass i den ordning klasserna först står, med bara bitens egna klipp.
  const gruppera = (rs: readonly T[]): Grupp<T>[] => {
    const ider = [...new Set(rs.map(r => gruppAv.get(r)!))], klassordning = [...new Set(ider.map(g => grupper[g].klass))];
    return ider.sort((a, b) => klassordning.indexOf(grupper[a].klass) - klassordning.indexOf(grupper[b].klass) || a - b).map(g => {
      const s = grupper[g], forval = s.spelas && rs.includes(s.spelas) ? s.spelas : null, har = (r: T) => rs.includes(r) && r !== forval;
      return {sekvens: s.sekvens, klass: s.klass, forval, forvalHans: !!forval && !s.automatiskt, varianter: s.varianter.filter(har), oklassade: s.oklassade.filter(har), bort: s.bort.filter(har)};
    });
  };
  const steg: Steg<T>[] = per.map((p, i) => ({fran: vag[i], till: vag[i + 1], bitar: p.map(b => ({fran: b.fran, till: b.till, skrivs: [...new Set(b.rader.map(r => r.skrivs))], grupper: gruppera(b.rader)}))}));

  // Sätten att täcka vägen med klipp som inte är bortvalda.
  const satt = Array<number>(n).fill(0); satt[0] = 1;
  for (let i = 0; i < n - 1; i++) for (const b of per[i]) if (b.rader.some(r => roll.get(r) !== 'bort')) satt[b.till] = Math.min(Number.MAX_SAFE_INTEGER, satt[b.till] + satt[i]);

  // Förslaget: den billigaste följden av delar genom vägen, där varje tillstånd är platsen i vägen och klippet som slutar där.
  const valda = new Set((val.valda ?? []).map(v => `${v.fran}>${v.id}`));
  const rang = (r: T, fran: number): [number, Grund] | null => {
    const rl = roll.get(r);
    if (rl === 'bort') return null;
    if (valda.has(`${fran}>${r.id}`)) return [VALD, 'vald'];
    if (val.klass !== undefined && klass(r) !== val.klass) return null;
    // (hans eget förval före ett som registret har valt själv)
    if (rl === 'forval') return [(r.val === 'forval' ? 0 : 1) + (r.utskuren === false ? 5 : 0), 'forval'];
    if (r.utskuren === false) return null;
    const aldreFil = r.utskurenNu === false ? 1 : 0;
    if (rl === 'variant') return [(r.aktuell ? 20 : 35) + aldreFil, 'variant'];
    return r.aktuell ? [10 + aldreFil, 'aktuellt'] : [30 + aldreFil, 'aldre'];
  };
  type Tillstand = {kostnad: number; sist: T | null; fore: Tillstand | null; del: Del<T> | null};
  const basta: Map<string, Tillstand>[] = Array.from({length: n}, () => new Map());
  basta[0].set('', {kostnad: 0, sist: null, fore: null, del: null});
  const prova = (i: number, nyckel: string, t: Tillstand) => { const har = basta[i].get(nyckel); if (!har || t.kostnad < har.kostnad) basta[i].set(nyckel, t); };
  for (let i = 0; i < n - 1; i++) for (const [, t] of basta[i]) {
    for (const b of per[i]) for (const r of b.rader) {
      const rg = rang(r, i);
      if (!rg) continue;
      // (i början av vägen och efter en lucka har klippet inget före sig: ett som är bundet till ett klipp före bryter mot det)
      const skarv = t.sist ? skarvensKostnad(skarvMellan(t.sist, r, vag[i]), klass(t.sist), klass(r)) : r.bundenTill?.fore !== undefined ? BUNDEN : 0;
      prova(b.till, r.id, {kostnad: t.kostnad + rg[0] + DEL + skarv, sist: r, fore: t, del: {fran: i, till: b.till, klipp: r, grund: rg[1], klass: klass(r)}});
    }
    prova(i + 1, '', {kostnad: t.kostnad + LUCKA, sist: null, fore: t, del: {fran: i, till: i + 1, klipp: null, grund: null, klass: null}});
  }
  let slut: Tillstand | null = null, slutets = Infinity;
  for (const t of basta[n - 1].values()) { const k = t.kostnad + (t.sist?.bundenTill?.efter !== undefined ? BUNDEN : 0); if (k < slutets) { slut = t; slutets = k; } }
  const delar: Del<T>[] = [];
  for (let t = slut; t?.del; t = t.fore) delar.unshift(t.del);

  // Skarvarna mellan delar i följd (en lucka emellan är ingen skarv), och det som saknas i ord.
  const skarvar: Skarv[] = [];
  delar.forEach((d, k) => { const f = delar[k - 1]; if (k && f.klipp && d.klipp) skarvar.push(skarvMellan(f.klipp, d.klipp, vag[d.fran])); });
  const saknas: string[] = [];
  for (let i = 0; i < n - 1; i++) {
    const over = [...bitar.values()].filter(b => b.fran <= i && i < b.till).flatMap(b => b.rader);
    if (!over.length) saknas.push(`Inget klipp går från ${vag[i]} till ${vag[i + 1]}`);
    else if (over.every(r => roll.get(r) === 'bort')) saknas.push(`Bara bortvalda klipp går från ${vag[i]} till ${vag[i + 1]}`);
    else if (delar.some(d => !d.klipp && d.fran === i)) {
      const andraKlasser = val.klass !== undefined && over.some(r => roll.get(r) !== 'bort' && r.utskuren !== false && klass(r) !== val.klass);
      saknas.push(andraKlasser ? `Inget klipp i klassen ${val.klass ?? 'okänd'} går från ${vag[i]} till ${vag[i + 1]}` : `Inget klipp från ${vag[i]} till ${vag[i + 1]} är utskuret`);
    }
  }
  // (ett förval som föreslås fast det inte är utskuret, hans eget eller det automatiska när inget annat finns: scenen kan inte
  // spela det, och det sägs)
  for (const d of delar) if (d.klipp?.utskuren === false) saknas.push(`Klippet från ${vag[d.fran]} till ${vag[d.till]} är inte utskuret`);
  if (delar[0].klipp?.bundenTill?.fore !== undefined) saknas.push(`Klippet från ${vag[0]} hör ihop med ett klipp före sig, som vägen inte har`);
  if (delar.at(-1)!.klipp?.bundenTill?.efter !== undefined) saknas.push(`Klippet till ${vag[n - 1]} hör ihop med ett klipp efter sig, som vägen inte har`);
  const klasser = [...new Set(delar.filter(d => d.klipp).map(d => d.klass))];
  if (klasser.length > 1) saknas.push(`Vägen blandar klasser: ${klasser.map(k => k ?? 'okänd').join(', ')}`);
  return {ankare: vag, steg, satt: satt[n - 1], delar, skarvar, saknas};
}
