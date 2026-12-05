// Spelets steg och täckningen: stegen spelets ordnare kan be om (filmen/spelordnare.ts spelstegAv, ur schemat), vilka av
// dockans rörelser som går dem, och vilka av dem en persons klipp går. Setet (filmen/tackning.ts) planerar tagningarna ur samma steg, och studion visar
// täckningen i Karta (studion/server/tackning-routes.ts).
//
// Täckningen räknas nerifrån och upp (Jakob 2026-12-05: "med bottom up logik klipp av respektive dealer kommer att
// markeras som typ gul eller röd om vissa delar i Kartan/nodträdet inte finns"). Längst ned står steget: det har film
// när ett klipp i personens grundklass går det, och klippet varken är bortvalt eller har hans Inte bra (på klippet eller
// på filmen det är skuret ur; ett klipp han själv har valt som förval eller variant räknas ändå). Allt ovanför räknas ur stegen som hör dit, och
// är helt (alla har film), delvis (något saknas) eller saknas (inget har film): en rörelsefil hos dockan, en rörelse i
// schemat, ett ankare, en kortplats, en spelares plats, ett stadium och till sist hela spelet. Det spelet aldrig ber
// om (varianterna) har inga steg och ingen färg.
//
// Läser bara: dockans rörelser (dockan/rorelser/lyft-<docka>-*.json), schemat (dockan/rorelsekatalog.json) och personens
// filmregister (filmen/bibliotek/<person>/<kamera>.json).
import {readFile, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import type {Motion} from '../dockan/editor/rorelse.ts';
import {PERSONDOCKOR} from '../dockan/kropp/persondockor.ts';
import {PER_KALLA, katalogAv, lasSkrivs, type Katalog} from '../dockan/rorelseschema.ts';
import {allaFilmregister, egetAv, lasFilmregister, type Ankarbild, type KlippNu, type OriginalNu} from '../lagret/filmregister.ts';
import {ordnare, spelstegAv} from './spelordnare.ts';

// ---- dockans rörelser ----------------------------------------------------------------------------------------------
/**
 * En av dockans rörelser. borjar: noderna rörelsen kan börja i (fran är den första). bord: det rörelsen har på bordet
 * utöver sitt kort (stapeln med marker, korten som samlas in), eller null. lagger: kortplatsen rörelsen lägger ett kort på
 * (P4.C3, D.C2), eller null. tar: kortplatsen vars liggande kort rörelsen tar i (vändningen av dealerns dolda kort), eller
 * null. slag: raderna i schemat som nämner filen, stadium: den förstas.
 */
export type Dockrorelse = {namn: string; fran: string; borjar: string[]; till: string; sekunder: number; fps: number; slag: string[]; stadium: string; bord: 'marker' | 'kortbunt' | null; lagger: string | null; tar: string | null};
/**
 * klippruta: per giv (namnet utan docka), kortets ankare och rutan där handen lämnar kortet, som svansarna och rättningen
 * säger den. stadier: stadiet för varje rad i schemat. spelet: spelets steg ur samma schema.
 */
export type Dockrorelser = {docka: string; pre: string; rorelser: Dockrorelse[]; klippruta: Map<string, {ankare: string; ruta: number}>; stadier: Map<string, string>; spelet: Spelschema};

export const utanDocka = (namn: string) => namn.replace(/^lyft-[a-z0-9]+-/, '');
export const kallaAv = (namn: string) => /(danilo|frasse)/.exec(namn)?.[1] ?? null;
/**
 * Ankaret som nod, som dockans sekvens räknar det (dockan/editor/rorelse.ts ankaret, klippFor): handbytet och dealerns första
 * kort är ett per källa, och kortet hos en spelare ett per giv, eftersom vägen därifrån (svansen) och rättningen av kortet
 * börjar i en ruta ur just den given (kortnod).
 */
export const kortnod = (ankare: string, giv: string) => `${ankare}@${utanDocka(giv)}`;
export const utanKalla = (a: string) => a.replace(/[:@].*$/, '');
/** Kortets ankare för en giv, ur filens namn (p4c2 är A3P4C2, eget-c3 är A3DC3), eller null. */
export const kortankare = (namn: string) => { const p = /(?:^|-)p([1-7])(?:c([1-7]))?-(?:danilo|frasse)/.exec(namn); if (p) return `A3P${p[1]}C${p[2] ?? 1}`; const d = /eget-c([2-7])-/.exec(namn); return d ? `A3DC${d[1]}` : null; };

// (lästa en gång per docka så länge filerna är desamma: servern frågar ofta, och en dockas rörelser är flera hundra filer)
const minne = new Map<string, {signatur: string; svar: Dockrorelser}>();
/** Dockans rörelser som setet och täckningen räknar dem, ur filerna som de ligger nu. */
export async function lasDockrorelser(rot: string, docka: string): Promise<Dockrorelser> {
  const mapp = path.join(rot, 'dockan/rorelser'), pre = `lyft-${docka}-`, katalogfil = path.join(rot, 'dockan/rorelsekatalog.json');
  const filer = (await readdir(mapp)).filter(f => f.startsWith(pre) && f.endsWith('.json')).sort();
  const matt = await Promise.all([katalogfil, ...filer.map(f => path.join(mapp, f))].map(async f => { const s = await stat(f); return `${s.size}:${s.mtimeMs}`; }));
  const signatur = `${filer.join('|')}#${matt.join('|')}`, nyckel = `${mapp}#${docka}`, minns = minne.get(nyckel);
  if (minns?.signatur === signatur) return minns.svar;
  const slagAv = new Map<string, {id: string; stadium: string}[]>(), stadier = new Map<string, string>();
  const hela = JSON.parse(await readFile(katalogfil, 'utf8')) as {rorelser: {id: string; stadium: string; lyfta?: string[]}[]}, spelet = spelschemaAv(katalogAv(hela));
  for (const r of hela.rorelser) { stadier.set(r.id, r.stadium); for (const f of r.lyfta ?? []) slagAv.set(f, [...(slagAv.get(f) ?? []), {id: r.id, stadium: r.stadium}]); }
  const klippruta = new Map<string, {ankare: string; ruta: number}>(), rorelser: Dockrorelse[] = [];
  for (const fil of filer) {
    const namn = fil.slice(0, -5), m = JSON.parse(await readFile(path.join(mapp, fil), 'utf8')) as Partial<Motion>;
    if (!m.ankare?.borjan || !m.ankare.slut || !(m.fps! > 0)) continue;
    const kalla = m.made?.kalla?.dealer ?? m.doll ?? '', nod = (a: string) => PER_KALLA.test(a) ? `${a}:${kalla}` : a;
    const svans = m.made?.svans, rattar = m.made?.moment?.id === 'RATTA' ? /(?:^|\/)([^/]+)\.json#(\d+)$/.exec(m.made.from ?? '') : null;
    let borjar = [nod(m.ankare.borjan)], till = nod(m.ankare.slut);
    if (svans) {
      borjar = [...new Set([kortnod(m.ankare.borjan, svans.giv), kortnod(m.ankare.borjan, svans.bytet)])];
      klippruta.set(utanDocka(svans.giv), {ankare: m.ankare.borjan, ruta: svans.ruta}); klippruta.set(utanDocka(svans.bytet), {ankare: m.ankare.borjan, ruta: svans.rutaIBytet});
    } else if (rattar) { borjar = [kortnod(m.ankare.borjan, rattar[1])]; till = borjar[0]; klippruta.set(utanDocka(rattar[1]), {ankare: m.ankare.borjan, ruta: Number(rattar[2])}); }
    const slag = slagAv.get(namn.replace(pre, 'lyft-grund-')) ?? [], rutor = m.frameCount ?? m.frames?.length ?? 0;
    // (längden som sekvensen spelar den: en rörelse med n rutor är n − 1 steg, för skarvrutan delas med nästa)
    rorelser.push({namn, fran: borjar[0], borjar, till, sekunder: Math.max(0, rutor - 1) / m.fps!, fps: m.fps!, slag: slag.map(s => s.id), stadium: slag[0]?.stadium ?? 'utanför schemat',
      bord: m.frames?.[0]?.bord?.[0]?.slag ?? null, lagger: /^A3/.test(m.ankare.borjan) ? null : [m.to ?? []].flat()[0] ?? null, tar: m.made?.moment?.id === 'VAND-EGET' ? m.made.moment.plats ?? null : null});
  }
  const svar = {docka, pre, rorelser, klippruta, stadier, spelet};
  minne.set(nyckel, {signatur, svar});
  return svar;
}

// ---- det spelet behöver ---------------------------------------------------------------------------------------------
// Stegen spelet kan be om räknar spelets ordnare själv ur schemat (filmen/spelordnare.ts spelstegAv): vilorna där spelet
// väntar, vägarna mellan vila, sko och handbyte, varje kort till sin plats och handen hem till skon därifrån, handen direkt
// till nästa kort i öppningsgiven, dealerns kort, vändningen, pekningen, markerna och insamlingen. De krävs. En genväg
// spelas när klippet finns (handen direkt hem till vilan efter ett kort till), och det spelet aldrig ber om är en variant:
// att rätta till kortet, insatsvilans slinga och svepet (spelet väntar i vilan mellan rundorna), och handen direkt till
// nästa kort efter kort 3–7 eller från plats 7.
type Klippt = Pick<KlippNu, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string};
/** Spelets steg ur ett schema, som nycklar: de som krävs, genvägarna, och stegen ett klipp går. */
export type Spelschema = {kravs: ReadonlySet<string>; genvagar: ReadonlySet<string>; stegAvKlipp: (k: Klippt) => string[]};
export function spelschemaAv(katalog: Katalog): Spelschema {
  const alla = spelstegAv(katalog), {nyckel} = ordnare(katalog);
  return {kravs: new Set(alla.filter(s => s.kravs).map(s => s.nyckel)), genvagar: new Set(alla.filter(s => !s.kravs).map(s => s.nyckel)),
    // Stegen ett klipp går är dess skrivning, inte allt i rörelsen det är gjort efter: ur en giv, som hos dockan är kortet ut
    // och handen hem i en fil, har filmen ofta bara kortet ut, följt av handen direkt till nästa kort. Räknat per rörelsefil
    // såg handen hem till skon filmad ut för kort där den aldrig är det (2026-12-03).
    stegAvKlipp: k => {
      const s = lasSkrivs(k.skrivs, katalog.stadier), lagger = egetAv(k).lagger.find(x => x.startsWith('D.')) ?? null;
      return s ? s.ankare.slice(1).map((b, i) => nyckel({stadium: s.stadium, ankare: [s.ankare[i], b], plats: s.plats, riktning: s.riktning, lagger: s.ankare[i] === b ? lagger : null})) : [];
    }};
}
/**
 * Stegen en rörelse går bland spelets (de som krävs, eller genvägarna), som nycklar: ankarena utan källa, och för ett steg i
 * ett och samma ankare vad det är (pekningen på plats 4, dealerns kort 3). En giv är hos dockan kortet ut och handen hem i
 * en fil: två steg.
 */
export function stegAv(r: Pick<Dockrorelse, 'namn' | 'fran' | 'till' | 'slag'>, spelets: ReadonlySet<string>): string[] {
  const a = utanKalla(r.fran), b = utanKalla(r.till), k = kortankare(r.namn), plats = /-p([1-7])$/.exec(r.namn)?.[1];
  const steg = a === b && !(k && !k.startsWith('A3D')) ? r.slag.map(s => `${a}>${b}|${s}${plats ? `|P${plats}` : ''}${k ? `|${k}` : ''}`)
    : k && a !== k && b !== k ? [`${a === 'A2.3' ? 'A2M' : a}>${k}`, `${k}>${b}`] : [`${a}>${b}`];
  return steg.filter(s => spelets.has(s));
}
/** Kortet ett steg gäller (A3P4C6 är 6), eller 0. */
export const kortI = (steg: string) => Number(/A3(?:P[1-7]|D)C([1-7])/.exec(steg)?.[1] ?? 0);

const NAMN: Record<string, string> = {A1: 'vilan', A1S: 'insatsvilan', A1V: 'väntan', 'A2.3': 'skon', A2M: 'handbytet'};
const kortOrd = (a: string) => { const p = /^A3P([1-7])C([1-7])$/.exec(a); if (p) return `kort ${p[2]} på plats ${p[1]}`; const d = /^A3DC([1-7])$/.exec(a); return d ? `dealerns kort ${d[1]}` : null; };
/** Steget i vanliga ord, som studion visar det: "Kort 2 till plats 4", "Handen hem till skon efter kort 2 på plats 4". */
export function stegOrd(steg: string): string {
  const [vag, slag, ...mer] = steg.split('|'), [a, b] = vag.split('>'), plats = mer.find(m => /^P[1-7]$/.test(m))?.slice(1), eget = mer.find(m => m.startsWith('A3DC'))?.slice(-1);
  if (slag) return ({'VILA-GRUND': a === 'A1V' ? 'Väntan medan spelarna väljer' : 'Vilan', 'INSATS-VILA': 'Vilan under insatserna', PEKA: `Pekar på plats ${plats}`, 'MARKER-UT': `Betalar plats ${plats}`,
    'MARKER-IN': `Tar insatsen på plats ${plats}`, 'VAND-EGET': 'Vänder det dolda kortet', 'GIV-EGET': `Dealerns kort ${eget}`} as Record<string, string>)[slag] ?? `${slag} i ${NAMN[a] ?? a}`;
  if (vag === 'A1>A1S') return 'Korten samlas in';
  const fran = kortOrd(a), till = kortOrd(b);
  if (till) return till.startsWith('dealerns') ? `D${till.slice(1)}` : `K${till.slice(1).replace(' på ', ' till ')}`;
  if (fran) return b === 'A2M' ? `Handen direkt till nästa kort efter ${fran}` : `Handen hem till ${NAMN[b] ?? b} efter ${fran}`;
  return `Från ${NAMN[a] ?? a} till ${NAMN[b] ?? b}`;
}

// ---- täckningen, nerifrån och upp -------------------------------------------------------------------------------------
export type Tackt = 'hel' | 'delvis' | 'saknas';
/** finns av av steg har film. status är null där spelet inte ber om något (av är 0). */
export type Andel = {finns: number; av: number; status: Tackt | null};
/**
 * Ett steg spelet kan be om. rorelser och stadier: raderna i schemat och stadierna steget hör till. ankare: schemats ankare
 * steget rör (A3PnCm för ett kort hos en spelare). kortplats: P4.C2 eller D.C3. klipp: antalet klipp som går steget.
 * underkanda: klippen som går steget men har hans Inte bra, och därför inte räknas som film.
 */
export type Stegrad = {steg: string; ord: string; rorelser: string[]; stadier: string[]; ankare: string[]; kortplats: string | null; spelarplats: number | null; klipp: number; underkanda: number};
/**
 * steg: stegen som krävs; allt annat här räknas ur dem. genvagar: stegen spelet spelar när klippet finns och annars går
 * runt (handen direkt hem till vilan); de ändrar ingen färg.
 * filer: per rörelsefil hos dockan (namnet utan lyft-<docka>-), och film: om något klipp är gjort efter just den filen.
 * ankare.bilder: antalet ankarbilder personen har i ankaret.
 */
export type Tackning = {
  person: string; kamera: string | null; docka: string; grundklass: string | null; klipp: number; steg: Stegrad[]; genvagar: Stegrad[]; hela: Andel;
  stadier: Record<string, Andel>; rorelser: Record<string, Andel>; ankare: Record<string, Andel & {bilder: number}>;
  kortplatser: Record<string, Andel>; spelarplatser: Record<string, Andel>; filer: Record<string, Andel & {film: boolean}>;
};
const andel = (finns: number, av: number): Andel => ({finns, av, status: av === 0 ? null : finns === av ? 'hel' : finns === 0 ? 'saknas' : 'delvis'});
/** Schemats ankare för ett ankare i ett steg: A3P4C2 är A3PnCm, A3DC3 är A3DCm. */
export const schemaankare = (a: string) => /^A3P[1-7]C[1-7]$/.test(a) ? 'A3PnCm' : /^A3DC[1-7]$/.test(a) ? 'A3DCm' : a;

/**
 * Raderna i schemat ett steg hör till, bland dem som nämner filen. En giv är hos dockan kortet ut och handen hem i en fil,
 * som schemat nämner på båda ställena: kortet ut hör till givens rader, handen hem från kortet till TILLBAKA:s.
 */
function raderFor(steg: string, ids: readonly string[], stadier: ReadonlyMap<string, string>): readonly string[] {
  const [a, b] = steg.split('|')[0].split('>'), hem = (id: string) => stadier.get(id) === 'TILLBAKA';
  const vid = a.startsWith('A3') === b.startsWith('A3') ? ids : ids.filter(id => hem(id) === a.startsWith('A3'));
  return vid.length ? vid : ids;
}

/** Täckningen ur det som är läst: dockans rörelser och personens klipp i grundklassen. Ren, så att den går att pröva utan filer. */
export function tackningAv(d: Pick<Dockrorelser, 'rorelser' | 'stadier' | 'spelet'>, klipp: readonly Klippt[], bilder: readonly Pick<Ankarbild, 'ankare'>[] = [], underkanda: readonly (Pick<KlippNu, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string})[] = []): Omit<Tackning, 'person' | 'kamera' | 'docka' | 'grundklass'> {
  const raknade = (rader: typeof klipp) => { const n = new Map<string, number>(); for (const k of rader) for (const s of new Set(d.spelet.stegAvKlipp(k))) n.set(s, (n.get(s) ?? 0) + 1); return n; };
  const gar = raknade(klipp), underkant = raknade(underkanda);
  const efter = new Set(klipp.map(k => k.rorelse).filter(Boolean));
  const filer: Tackning['filer'] = {};
  for (const r of d.rorelser) { const steg = stegAv(r, d.spelet.kravs); filer[utanDocka(r.namn)] = {...andel(steg.filter(s => gar.has(s)).length, steg.length), film: efter.has(r.namn)}; }
  const radlista = (spelets: ReadonlySet<string>): Stegrad[] => {
    const rader = new Map<string, Set<string>>();
    for (const r of d.rorelser) for (const s of stegAv(r, spelets)) { const har = rader.get(s) ?? new Set<string>(); for (const id of raderFor(s, r.slag, d.stadier)) har.add(id); rader.set(s, har); }
    return [...rader].map(([s, ids]) => {
      const noder = [...s.split('|')[0].split('>'), ...s.split('|').slice(1).filter(m => m.startsWith('A3'))], kort = noder.find(n => n.startsWith('A3')) ?? null;
      const kortplats = kort ? `${kort.startsWith('A3D') ? 'D' : kort.slice(2, 4)}.${kort.slice(-2)}` : null, plats = /\|P([1-7])/.exec(s)?.[1] ?? (kortplats?.startsWith('P') ? kortplats[1] : null);
      return {steg: s, ord: stegOrd(s), rorelser: [...ids].sort(), stadier: [...new Set([...ids].map(id => d.stadier.get(id)).filter((x): x is string => !!x))], ankare: [...new Set(noder.map(schemaankare))], kortplats, spelarplats: plats ? Number(plats) : null, klipp: gar.get(s) ?? 0, underkanda: underkant.get(s) ?? 0};
    }).sort((x, y) => x.steg.localeCompare(y.steg, 'sv', {numeric: true}));
  };
  const steg = radlista(d.spelet.kravs), genvagar = radlista(d.spelet.genvagar);
  const per = (nycklar: (s: Stegrad) => (string | number | null)[]) => {
    const tal = new Map<string, [number, number]>();
    for (const s of steg) for (const n of new Set(nycklar(s))) { if (n === null) continue; const t = tal.get(String(n)) ?? [0, 0]; t[1]++; if (s.klipp) t[0]++; tal.set(String(n), t); }
    return Object.fromEntries([...tal].sort(([x], [y]) => x.localeCompare(y, 'sv', {numeric: true})).map(([n, [finns, av]]) => [n, andel(finns, av)]));
  };
  const perAnkare = per(s => s.ankare), bildantal = new Map<string, number>(); for (const b of bilder) bildantal.set(schemaankare(b.ankare), (bildantal.get(schemaankare(b.ankare)) ?? 0) + 1);
  return {klipp: klipp.length, steg, genvagar, hela: andel(steg.filter(s => s.klipp).length, steg.length), stadier: per(s => s.stadier), rorelser: per(s => s.rorelser),
    ankare: Object.fromEntries([...new Set([...Object.keys(perAnkare), ...bildantal.keys()])].map(a => [a, {...(perAnkare[a] ?? andel(0, 0)), bilder: bildantal.get(a) ?? 0}])),
    kortplatser: per(s => [s.kortplats]), spelarplatser: per(s => [s.spelarplats]), filer};
}

/** Personens docka: den klippen är gjorda efter, annars personens egen, annars grunddockan. */
export const dockaFor = (person: string, klipp: readonly {rorelse?: string}[]) => /^lyft-([a-z0-9]+)-/.exec(klipp.find(k => k.rorelse)?.rorelse ?? '')?.[1] ?? Object.entries(PERSONDOCKOR).find(([, d]) => d.person === person)?.[0] ?? 'grund';
/**
 * Grundklassen: klassen de flesta av personens klipp har (modell och upplösning). iGrund: klippen i den som räknas som
 * film: inte bortvalda och inte underkända. underkanda: klippen i klassen med hans Inte bra, på klippet eller, när klippet
 * inte har någon egen bedömning, på filmen det är skuret ur (original); ett klipp han har valt som förval eller variant
 * är hans val och räknas som film.
 */
export function grundklassAv<T extends Pick<KlippNu, 'klass' | 'val' | 'bedomning' | 'original'>>(klipp: readonly T[], original: readonly Pick<OriginalNu, 'id' | 'bedomning'>[] = []): {grundklass: string | null; iGrund: T[]; underkanda: T[]; perKlass: Map<string, number>} {
  const perKlass = new Map<string, number>(); for (const k of klipp) perKlass.set(k.klass ?? 'okänd', (perKlass.get(k.klass ?? 'okänd') ?? 0) + 1);
  const grundklass = [...perKlass].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null, filmens = new Map(original.map(o => [o.id, o.bedomning ?? null]));
  const iKlassen = klipp.filter(k => (k.klass ?? 'okänd') === grundklass && k.val !== 'bort'), underkand = (k: T) => !k.val && (k.bedomning ?? filmens.get(k.original) ?? null) === 'inte-bra';
  return {grundklass, iGrund: iKlassen.filter(k => !underkand(k)), underkanda: iKlassen.filter(underkand), perKlass};
}

/**
 * En persons täckning från en kamera, ur filerna som de ligger nu. Utan kamera (null), eller utan register för kameran, har
 * personen ingen film alls: då är varje steg som personens docka kan göra utan film.
 */
export async function lasTackning(person: string, kamera: string | null, rot = process.cwd()): Promise<Tackning> {
  const rader = kamera === null ? [] : (await lasFilmregister(person, kamera, rot)).rader, klipp = rader.filter((r): r is KlippNu => r.slag === 'klipp');
  const {grundklass, iGrund, underkanda} = grundklassAv(klipp, rader.filter((r): r is OriginalNu => r.slag === 'original')), docka = dockaFor(person, klipp);
  return {person, kamera, docka, grundklass, ...tackningAv(await lasDockrorelser(rot, docka), iGrund, rader.filter((r): r is Ankarbild => r.slag === 'ankarbild'), underkanda)};
}

/** En dealer i listan: personen, dockan och kamerorna personen har ett filmregister från, med hur mycket av spelet som har film. */
export type Dealer = {person: string; docka: string; kameror: {kamera: string; klipp: number; hela: Andel}[]};
/** Alla dealrar: var och en som har en docka eller ett filmregister, i bokstavsordning. */
export async function lasDealrar(rot = process.cwd()): Promise<Dealer[]> {
  const register = await allaFilmregister(rot), personer = [...new Set([...Object.values(PERSONDOCKOR).map(d => d.person), ...register.map(r => r.person)])].sort();
  return Promise.all(personer.map(async person => {
    const kameror = await Promise.all(register.filter(r => r.person === person).map(async r => { const t = await lasTackning(person, r.kamera, rot); return {kamera: r.kamera, klipp: t.klipp, hela: t.hela}; }));
    return {person, docka: dockaFor(person, register.filter(r => r.person === person).flatMap(r => r.rader.filter((x): x is KlippNu => x.slag === 'klipp'))), kameror};
  }));
}
