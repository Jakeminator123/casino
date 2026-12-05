// Rörelseschemat som kod: den enda läsaren av trädet i dockan/rorelsekatalog.json. Ankarena är noderna, och varje par av
// ankare i följd i en rörelses skrivna form (skrivs) är ett steg mellan dem, i formens stadium. Allt som behöver trädet
// läser det härifrån: registrets kontroll (lagret/filmregister.ts), spelets ordnare (filmen/spelordnare.ts), vägväljaren
// (filmen/vagvaljare.ts), spelets steg, setet och täckningen (filmen/spelsteg.ts, filmen/tackning.ts) och studions Karta
// (studion/server/schema-routes.ts). Ingen av dem har ett eget mönster för ett ankare, en egen lista över ankare eller en
// egen läsare av en skrivning.
//
// Ren: läser ingen disk (lasKatalog i lagret/filmregister.ts läser filen), så studions sidor kan importera den.
// Test: dockan/tester/rorelseschema.test.ts.

/** En plats vid bordet: 1–7 är spelarna (1 närmast skon), D är dealern. */
export type Plats = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'D';
/** Det trädet behöver ur schemat: stadierna, ankarena och varje rörelses former (skrivs) och filer (lyfta). */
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

// ---- en skrivning --------------------------------------------------------------------------------------------------
/** Ett klipps skrivning i delar: STADIUM [Pn] [ut|in] ANKARE>ANKARE[>ANKARE…]. */
export type Skrivet = {stadium: string; plats: number | null; riktning: 'ut' | 'in' | null; ankare: string[]};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const stadierna = (stadier: readonly string[]) => [...stadier].sort((a, b) => b.length - a.length).map(esc).join('|');
/** En skrivning i delar, eller null när den inte har formen (stadiet ett av schemats; två har mellanslag i namnet). */
export function lasSkrivs(skrivs: string, stadier: readonly string[]): Skrivet | null {
  if (!stadier.length) return null;
  const m = new RegExp(`^(${stadierna(stadier)}) (?:P([1-7]) )?(?:(ut|in) )?([^ >]+(?:>[^ >]+)+)$`).exec(skrivs);
  return m ? {stadium: m[1], plats: m[2] ? Number(m[2]) : null, riktning: (m[3] as 'ut' | 'in' | undefined) ?? null, ankare: m[4].split('>')} : null;
}
/** Ankarena i en skrivning, för den som inte har stadierna till hands, eller null när den inte slutar i ANKARE>ANKARE. */
export const ankarenI = (skrivs: string): string[] | null => /(\S+(?:>\S+)+)$/.exec(skrivs)?.[1].split('>') ?? null;
/**
 * Var en rörelse i schemat börjar och slutar: det första och det sista ankaret i den första formen i radens skrivs (formerna
 * står med komma emellan), som schemat skriver dem (A3PnCm). Raderna har inga egna fält för det.
 */
export function franTill(skrivs: unknown): {fran: string; till: string} | null {
  const a = typeof skrivs === 'string' ? ankarenI(skrivs.split(',')[0].trim()) : null;
  return a ? {fran: a[0], till: a.at(-1)!} : null;
}
/** Platsen en skrivning säger: Pn efter stadiet, annars det sista ankaret som är vid en plats (A3P4C1, A3DC2, A4P6, A4D). */
export function platsAv(s: Skrivet): Plats | null {
  if (s.plats !== null) return s.plats as Plats;
  for (const a of [...s.ankare].reverse()) {
    const p = /^A[34]P([1-7])(?:C[1-7])?$/.exec(a); if (p) return Number(p[1]) as Plats;
    if (/^A3DC[1-7]$|^A4D$/.test(a)) return 'D';
  }
  return null;
}

// ---- ankarena ------------------------------------------------------------------------------------------------------
/** Ett ankare i schemat som mönster: n är platsen 1–7 och m kortet 1–7 (A3PnCm är A3P4C1). */
export const ankarMonster = (id: string) => esc(id).replace('Pn', 'P[1-7]').replace('Cm', 'C[1-7]');
const helt = (id: string) => new RegExp(`^${ankarMonster(id)}$`);
/** En form ur schemat som mönster: samma n och samma m överallt i formen (TILLBAKA A3PnCm>A3PnCm är samma kort). */
export function formMonster(form: string): RegExp {
  let n = false, m = false;
  const ut = esc(form).replace(/Pn|Cm/g, t => t === 'Pn' ? (n ? 'P\\k<n>' : (n = true, 'P(?<n>[1-7])')) : (m ? 'C\\k<m>' : (m = true, 'C(?<m>[1-7])')));
  return new RegExp(`^${ut}$`);
}
/** Ankarena där ett klipp går ihop bara med ett klipp från samma källa: handbytet, och dealerns första kort (rorelsekatalog.json ankare). */
export const PER_KALLA = /^(?:A2M|A3DC1)$/;
/** Handbytet: kortet är i handen, så därifrån går handen bara ut till en plats, och ingen väg går genom det till något annat. */
const HANDBYTET = 'A2M';
/** Ankaret är vid ett kort som har landat (A3P4C1, A3DC2). */
export const vidKort = (a: string) => /^A3/.test(a);

// ---- stegen: trädets kanter ------------------------------------------------------------------------------------------
/**
 * Ett steg i schemat: två ankare i följd i en rörelses skrivna form. rorelse: raden i schemat. fran och till: ankarena som
 * schemat skriver dem (A3PnCm), a och b samma som mönster. samma: steget börjar och slutar i ett och samma ankare (en slinga).
 */
export type Kant = {rorelse: string; stadium: string; plats: boolean; riktning: 'ut' | 'in' | null; fran: string; till: string; a: RegExp; b: RegExp; samma: boolean};
/** Schemats steg, i schemats ordning. */
export function kanterAv(katalog: Katalog): Kant[] {
  const stadier = stadierna(katalog.stadier);
  if (!stadier) return [];
  const form = new RegExp(`^(${stadier}) (?:(Pn) )?(?:(ut|in) )?([^ ]+)$`), ut: Kant[] = [];
  for (const r of katalog.rorelser) for (const f of r.skrivs) {
    const m = form.exec(f); if (!m) continue;
    const ankare = m[4].split('>');
    for (let i = 0; i + 1 < ankare.length; i++) ut.push({rorelse: r.id, stadium: m[1], plats: !!m[2], riktning: (m[3] as 'ut' | 'in' | undefined) ?? null,
      fran: ankare[i], till: ankare[i + 1], a: helt(ankare[i]), b: helt(ankare[i + 1]), samma: ankare[i] === ankare[i + 1]});
  }
  return ut;
}
/** Ankarena som någon form går genom, som schemat skriver dem. */
const iNagonForm = (kanter: readonly Kant[]) => new Set(kanter.flatMap(k => [k.fran, k.till]));
/**
 * De fasta ankarena: en ställning, inte en per plats eller kort (inget Pn eller Cm), som någon form går genom. Det är
 * mellan dem vägarna väljs (vilan, insatsvilan, väntan, skon, handbytet).
 */
export const fastaAnkare = (katalog: Katalog, kanter: readonly Kant[] = kanterAv(katalog)): string[] => {
  const i = iNagonForm(kanter);
  return katalog.ankare.filter(a => !/Pn|Cm/.test(a) && i.has(a));
};
/**
 * Filmankarena: de fasta ankare där dealern kan stå (schemat har en slinga där), med tomma händer. Där börjar och slutar
 * en film, och där tas en ankarbild med tomt bord. Handbytet är inget: kortet är i handen, och ställningen är en per källa.
 */
export const filmankare = (katalog: Katalog, kanter: readonly Kant[] = kanterAv(katalog)): string[] =>
  fastaAnkare(katalog, kanter).filter(a => !PER_KALLA.test(a) && kanter.some(k => k.samma && k.fran === a));
/** Klippunkterna: ankarena som ingen form går genom (A4D och A4Pn i insamlingen). Ett klipp får börja och sluta där. */
export const klippunkter = (katalog: Katalog, kanter: readonly Kant[] = kanterAv(katalog)): string[] => {
  const i = iNagonForm(kanter);
  return katalog.ankare.filter(a => !i.has(a));
};

/** Om något klipp går steget från a till b. Utan: alla steg räknas lika. */
export type Finns = (a: string, b: string) => boolean;
/** Trädet för ett schema: stegen, de fasta ankarena och vägarna mellan dem. */
export function tradAv(katalog: Katalog) {
  const kanter = kanterAv(katalog), fasta = fastaAnkare(katalog, kanter);
  /** Steget från a till b (i stadiet, när det är sagt), eller null. */
  const kant = (a: string, b: string, stadium?: string): Kant | null => kanter.find(k => (a === b) === k.samma && k.a.test(a) && k.b.test(b) && (!stadium || k.stadium === stadium)) ?? null;
  /** Slingan i ankaret a i ett stadium, med eller utan plats och åt ett håll: schemats första rörelse som har den. */
  const slinga = (stadium: string, a: string, plats: boolean, riktning: 'ut' | 'in' | null): Kant | null =>
    kanter.find(k => k.samma && k.stadium === stadium && k.plats === plats && k.riktning === riktning && k.a.test(a)) ?? null;
  // En förflyttning: ett steg mellan två olika ankare som inte lägger ett kort och inte är uppgörelsen, så att handen kan gå det
  // utan att spelet har ropat något. Från handbytet går ingen sådan: kortet i handen ska till en plats.
  const forflyttning = (a: string, b: string): Kant | null => a !== b && !vidKort(b) && a !== HANDBYTET ? kanter.find(k => !k.samma && k.stadium !== 'AVSLUT' && k.a.test(a) && k.b.test(b)) ?? null : null;
  /** Vägen från ett ankare till ett av de fasta, över förflyttningar: den billigaste (ett steg med klipp 1, ett utan 40), eller null när trädet inte har någon. */
  function vag(fran: string, till: string, finns: Finns = () => true): string[] | null {
    if (fran === till) return [];
    const basta = new Map<string, {kostnad: number; fore: string | null}>([[fran, {kostnad: 0, fore: null}]]), klara = new Set<string>();
    for (;;) {
      let nu: string | null = null;
      for (const [a, t] of basta) if (!klara.has(a) && (nu === null || t.kostnad < basta.get(nu)!.kostnad)) nu = a;
      if (nu === null) return null;
      if (nu === till) break;
      klara.add(nu);
      for (const b of fasta) {
        if (!forflyttning(nu, b) || (b === HANDBYTET && till !== HANDBYTET)) continue;
        const kostnad = basta.get(nu)!.kostnad + (finns(nu, b) ? 1 : 40), har = basta.get(b);
        if (!har || kostnad < har.kostnad) basta.set(b, {kostnad, fore: nu});
      }
    }
    const ut: string[] = [];
    for (let a: string | null = till; a && a !== fran; a = basta.get(a)!.fore) ut.unshift(a);
    return ut;
  }
  return {kanter, fasta, kant, slinga, forflyttning, vag};
}
export type Trad = ReturnType<typeof tradAv>;

// ---- kontrollen: står skrivningen i schemat ---------------------------------------------------------------------------
/**
 * En form ur schemat: rörelserna den hör till (två när den är två former efter varandra), huvudet före ankarena
 * ("SPELARENS TUR Pn "), ankarena som schemat skriver dem och hela formen som mönster.
 */
type Form = {rorelser: string[]; stadium: string; plats: boolean; riktning: 'ut' | 'in' | null; huvud: string; ankare: string[]; monster: RegExp};
export type Former = {ar: (a: string) => boolean; klippunkt: (a: string) => boolean; former: Form[]; filer: Map<string, Set<string>>};
/** Schemats former och ankare, en gång per prövning. */
export function formerAv(k: Katalog): Former {
  const ankare = k.ankare.map(a => ({id: a, re: helt(a)}));
  const stadier = stadierna(k.stadier);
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
  // Ett ankare som ingen form går genom är en klippunkt (A4D och A4Pn i insamlingen): ett klipp får börja och sluta där.
  const iForm = new Set(egna.flatMap(f => f.ankare)), punkter = ankare.filter(a => !iForm.has(a.id));
  return {ar: a => ankare.some(x => x.re.test(a)), klippunkt: a => punkter.some(x => x.re.test(a)), former: [...egna, ...kedjor], filer};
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
/** skrivsFel med formerna redan räknade (formerAv), för den som prövar många skrivningar. */
export function skrivsFelI(f: Former, katalog: Katalog, skrivs: unknown, rorelse: string | null): string | null {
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
