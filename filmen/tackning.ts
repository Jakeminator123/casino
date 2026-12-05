// Täckningen: vilka av dockans rörelser en person har på film, i en och samma grundklass, och ett förslag på hur de som
// saknas filmas i så få tagningar som möjligt utan att ta om det som finns (Jakob 2026-12-03: "få in just alla rörelser som
// finns och som kan ske ... en grundbelysning/kvalitet på film/format som ska hållas ... inte massor av serier av olika
// rörelser som redan tagits"; 2026-12-05: "så många unika rörelser som möjligt ... och så lite tidigare inspelade rörelser
// som möjligt").
//
//   node filmen/tackning.ts <person> <kamera> [--alla] [--fran-noll] [--kort 5] [--docka <docka>] [--sekunder 28] [--json]
//
// - Rörelserna är dockans egna filer (dockan/rorelser/lyft-<docka>-*.json): var och en går från ett ankare till ett ankare
//   och har en längd. Schemat (dockan/rorelsekatalog.json) säger vilken rörelse och vilket stadium filen hör till.
// - Grundklassen är klassen de flesta av personens klipp har (modell och upplösning, lagret/filmregister.ts klassAv). En
//   rörelse räknas som filmad när ett klipp i grundklassen, som inte är bortvalt, är gjort efter den; "aktuell" när klippet
//   är gjort efter rörelsens version i dag.
// - Det betalda: vad filmerna som finns gick till, i sekunder: första filmen av ett steg spelet ber om, en variant han har
//   valt, en upprepning av ett steg som redan fanns, eller ett steg spelet aldrig ber om.
// - Förslaget: tagningar som börjar och slutar i vilan A1, så att varje film ligger mellan samma två ankarbilder, och som går
//   genom så många ofilmade rörelser som ryms (--sekunder per film). Vägen mellan två ofilmade är det som måste tas om, och
//   den väljs så att den ger något ändå: hellre över en rörelse som aldrig är filmad (en ny variant) eller vars klipp är
//   gjort efter en äldre version av rörelsen (klippet förnyas) än över en som redan har ett aktuellt klipp (ren upprepning);
//   sekunderna av varje slag sägs. Ordningen följer ankarena: en rörelse börjar där den förra slutade (handbytet, dealerns
//   första kort och kortet hos en spelare per källa). Förslaget prövar inte skarvarna: det gör dockans egen sekvens
//   (dockan/editor/rorelse.ts) när tagningen spelas in.
// - --fran-noll räknar som om ingenting vore filmat: hela setet för en ny person eller kamera, eller för en docka vars
//   rörelser har gjorts om (--docka säger dockan när personen inte har några klipp). --kort 5 tar bara kort 1–5 på varje
//   plats: sex och sju kort i en hand är mycket sällsynta, och de kostar lika mycket film som de vanliga.
// - Ankarbilderna: vilka ankare personen har en bild av, och vilka ankare tagningarna skärs i. En film som börjar och slutar
//   i ett ankare med bild kan också beställas ur enbart bilderna.
// Läser bara. Lägger inga anrop.
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {egetAv, lasFilmregister, lasKatalog, type Ankarbild, type KlippNu, type Original} from '../lagret/filmregister.ts';

const VARDEN = ['--sekunder', '--kort', '--docka'];
const arg = process.argv.slice(2), ord = arg.filter((a, i) => !a.startsWith('--') && !VARDEN.includes(arg[i - 1])), flagga = (n: string) => { const i = arg.indexOf(n); return i < 0 ? null : arg[i + 1] ?? null; };
const [person, kamera] = ord, tak = Number(flagga('--sekunder')) || 28, hogstKort = Number(flagga('--kort')) || 7, franNoll = arg.includes('--fran-noll'), somJson = arg.includes('--json');
if (!person || !kamera) throw Error('node filmen/tackning.ts <person> <kamera> [--alla] [--fran-noll] [--kort 5] [--docka <docka>] [--sekunder 28] [--json]');
const rot = process.cwd(), reg = await lasFilmregister(person, kamera, rot), katalog = await lasKatalog(rot);
const klipp = reg.rader.filter((r): r is KlippNu => r.slag === 'klipp'), original = reg.rader.filter((r): r is Original => r.slag === 'original'), bilder = reg.rader.filter((r): r is Ankarbild => r.slag === 'ankarbild');
const docka = flagga('--docka') ?? /^lyft-([a-z0-9]+)-/.exec(klipp.find(k => k.rorelse)?.rorelse ?? '')?.[1];
if (!docka) throw Error(`${person} har inga klipp gjorda efter en dockas rörelse. Säg dockan med --docka <docka>.`);

// ---- grundklassen --------------------------------------------------------------------------------------------------
const perKlass = new Map<string, number>(); for (const k of klipp) perKlass.set(k.klass ?? 'okänd', (perKlass.get(k.klass ?? 'okänd') ?? 0) + 1);
const grundklass = [...perKlass].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'ingen', fps = [...new Set(original.map(o => o.fps))];
const iGrund = klipp.filter(k => (k.klass ?? 'okänd') === grundklass && k.val !== 'bort');
// (--fran-noll: ingenting räknas som filmat, så att förslaget blir hela setet)
const filmad = new Map<string, {aktuell: boolean}>(); if (!franNoll) for (const k of iGrund) if (k.rorelse) filmad.set(k.rorelse, {aktuell: (filmad.get(k.rorelse)?.aktuell ?? false) || k.aktuell});

// ---- dockans rörelser ----------------------------------------------------------------------------------------------
/** bas: för en giv spelad bara fram till kortet, givens hela rörelse. */
type Rorelse = {namn: string; fran: string; till: string; sekunder: number; slag: string[]; stadium: string; filmad: boolean; aktuell: boolean; bas?: Rorelse};
const mapp = path.join(rot, 'dockan/rorelser'), pre = `lyft-${docka}-`;
const slagAv = new Map<string, {id: string; stadium: string}[]>();
const hela = JSON.parse(await readFile(path.join(rot, 'dockan/rorelsekatalog.json'), 'utf8')) as {rorelser: {id: string; stadium: string; lyfta?: string[]}[]};
for (const r of hela.rorelser) for (const f of r.lyfta ?? []) slagAv.set(f, [...(slagAv.get(f) ?? []), {id: r.id, stadium: r.stadium}]);
const KALLOR = ['danilo', 'frasse'], kallaAv = (namn: string) => /(danilo|frasse)/.exec(namn)?.[1] ?? null;
/**
 * Ankaret som nod: handbytet och dealerns första kort är ett per källa (två klipp går bara ihop där från samma källa), och
 * hos dockan också kortet hos en spelare: vägen från kortet (svansen) börjar i en ruta ur sin egen källas giv. En rörelse
 * utan källa i namnet (att rätta till kortet) får noden utan källa och hör till båda (noder).
 */
const PER_KALLA = /^(?:A2M|A3DC1|A3P[1-7]C[1-7])$/;
const nod = (ankare: string, namn: string) => PER_KALLA.test(ankare) ? `${ankare}:${kallaAv(namn) ?? ''}` : ankare;
const noder = (a: string) => a.endsWith(':') ? KALLOR.map(k => a + k) : [a], utanKalla = (a: string) => a.replace(/:.*$/, '');
/** Kortets ankare för en giv, ur filens namn (p4c2 är A3P4C2, eget-c3 är A3DC3), eller null. */
const kortankare = (namn: string) => { const p = /(?:^|-)p([1-7])(?:c([1-7]))?-(?:danilo|frasse)/.exec(namn); if (p) return `A3P${p[1]}C${p[2] ?? 1}`; const d = /eget-c([2-7])-/.exec(namn); return d ? `A3DC${d[1]}` : null; };
const rorelser: Rorelse[] = [];
for (const fil of (await readdir(mapp)).filter(f => f.startsWith(pre) && f.endsWith('.json')).sort()) {
  const namn = fil.slice(0, -5), m = JSON.parse(await readFile(path.join(mapp, fil), 'utf8')) as {fps?: number; frameCount?: number; ankare?: {borjan?: string; slut?: string}};
  if (!m.ankare?.borjan || !m.ankare.slut || !(m.fps! > 0)) continue;
  const slag = slagAv.get(namn.replace(pre, 'lyft-grund-')) ?? [];
  rorelser.push({namn, fran: nod(m.ankare.borjan, namn), till: nod(m.ankare.slut, namn), sekunder: (m.frameCount ?? 0) / m.fps!, slag: slag.map(s => s.id), stadium: slag[0]?.stadium ?? 'utanför schemat',
    filmad: filmad.has(namn), aktuell: filmad.get(namn)?.aktuell ?? false});
}
if (!rorelser.length) throw Error(`Dockan ${docka} har inga rörelser i dockan/rorelser/.`);
// En giv och handen hem ligger i samma fil; vägarna hem (svansarna) börjar vid kortet. Given spelad fram till kortet är därför
// en väg till kortets ankare (dockans sekvens lämnar given i svansens ruta), ungefär sex tiondelar av filen. Den räknas inte
// som en rörelse för sig, bara som väg.
const tillKortet: Rorelse[] = rorelser.filter(r => r.slag.some(s => /^GIV-/.test(s)) && kortankare(r.namn) && utanKalla(r.till) !== kortankare(r.namn))
  .map(r => ({...r, namn: `${r.namn} fram till kortet`, till: nod(kortankare(r.namn)!, r.namn), sekunder: r.sekunder * 0.6, bas: r}));
const ofilmade = rorelser.filter(r => !r.filmad);
// Samlingen (dockan/rorelser/samling-<docka>.json) säger vilken källas giv som ges till varje kortplats (kortplatsernas förval
// och raderna för kort 3–7) och vilken källa som är standard. Där två rörelser går samma steg väljs samlingens.
const samling = await readFile(path.join(mapp, `samling-${docka}.json`), 'utf8').then(s => JSON.parse(s), () => null) as {standard?: {kalla?: string}; kortplatser?: Record<string, {forval?: string}>; rader?: Record<string, {kalla?: string}>} | null;
const kallaFor = new Map<string, string>();
for (const [plats, v] of Object.entries(samling?.kortplatser ?? {})) { const k = kallaAv(v?.forval ?? ''); if (k) kallaFor.set('A3' + plats.replace('.', ''), k); }
for (const [plats, v] of Object.entries(samling?.rader ?? {})) if (v?.kalla) kallaFor.set('A3' + plats.replace('.', ''), v.kalla);
const samlingens = (r: Rorelse) => { const k = kallaAv(r.namn); return !k || k === (kallaFor.get(kortankare(r.namn) ?? '') ?? samling?.standard?.kalla ?? null); };

// ---- det spelet behöver ---------------------------------------------------------------------------------------------
// Stegen spelets ordnare kan be om (filmen/spelordnare.ts): vilorna, vägarna mellan vila, sko och handbyte, varje kort till
// sin plats och handen hem till skon därifrån, handen direkt till nästa kort i öppningsgiven, dealerns kort, vändningen,
// pekningen, markerna och insamlingen. Ett steg är täckt när någon filmad rörelse går det, från vilken källa som helst; en
// rörelse som bara är den andra källans sätt att göra ett täckt steg, eller som spelet aldrig ber om, är en variant: att
// rätta till kortet, handen direkt hem till vilan, och handen direkt till nästa kort efter kort 3–7 eller från plats 7
// (efter ett extra kort väntar spelet på spelaren, och efter plats 7 kommer dealern, så handen går till skon). För varje
// steg som saknas helt väljs en rörelse: den som täcker flest saknade steg, sedan en som personen redan har film av (också
// med --fran-noll: det som valdes förra gången, som de lyfta markerna), sedan samlingens källa, sedan den kortaste.
const SPELETS = new Set(['VILA-GRUND', 'INSATS-VILA', 'BYT-VILA', 'SVEP', 'TILL-SKON', 'TILL-VILAN', 'SKON-TILL-BYTET', 'GIV-KORT-1', 'GIV-KORT-2', 'GIV-FRAN-BYTET', 'GIV-EGET', 'HEM-TILL-SKON', 'VAND-EGET', 'PEKA', 'MARKER-UT', 'MARKER-IN', 'KORT-IN']);
/** Stegen en rörelse går, som nycklar: ankarena utan källa, och för ett steg i ett och samma ankare vad det är (pekningen på plats 4, dealerns kort 3). */
function stegAv(r: Rorelse): string[] {
  const direkt = r.slag.includes('HEM-TILL-BYTET') ? /-hem-till-bytet-p([1-6])(?:c([12]))?-(?:danilo|frasse)$/.exec(r.namn) : null;
  if (direkt) return [`A3P${direkt[1]}C${direkt[2] ?? 1}>A2M`];
  if (!r.slag.some(s => SPELETS.has(s))) return [];
  const a = utanKalla(r.fran), b = utanKalla(r.till), k = kortankare(r.namn), plats = /-p([1-7])$/.exec(r.namn)?.[1];
  if (a === b && !(k && !k.startsWith('A3D'))) return [`${a}>${b}|${r.slag.find(s => SPELETS.has(s))}${plats ? `|P${plats}` : ''}${k ? `|${k}` : ''}`];
  if (k && a !== k && b !== k) return [`${a === 'A2.3' ? 'A2M' : a}>${k}`, `${k}>${b}`];
  // (en svans: bara vägen hem till skon räknas till spelets steg)
  return /^A3P/.test(a) && b !== 'A2.3' ? [] : [`${a}>${b}`];
}
// Täckta är stegen som klippen i grundklassen faktiskt går (deras skrivning), inte allt i rörelsen de är gjorda efter: ur en
// giv, som hos dockan är kortet ut och handen hem i en fil, har filmen ofta bara kortet ut, följt av handen direkt till nästa
// kort. Räknat per rörelsefil såg handen hem till skon filmad ut för kort där den aldrig är det (2026-12-03).
const LOOPAR: [RegExp, string][] = [[/^VILA /, 'VILA-GRUND'], [/^INSATSER /, 'INSATS-VILA'], [/^SPELARENS TUR /, 'PEKA'], [/^AVSLUT P[1-7] ut /, 'MARKER-UT'], [/^AVSLUT P[1-7] in /, 'MARKER-IN'], [/^DEALERNS TUR /, 'VAND-EGET'], [/^GIV /, 'GIV-EGET']];
function stegAvKlipp(k: KlippNu): string[] {
  const a = /(\S+(?:>\S+)+)$/.exec(k.skrivs)?.[1].split('>') ?? [], ut: string[] = [];
  for (let i = 0; i + 1 < a.length; i++) {
    if (a[i] !== a[i + 1]) { ut.push(`${a[i]}>${a[i + 1]}`); continue; }
    const slag = LOOPAR.find(([re]) => re.test(k.skrivs))?.[1], plats = /^(?:SPELARENS TUR|AVSLUT) P([1-7]) /.exec(k.skrivs)?.[1], lagger = egetAv(k).lagger[0];
    if (slag) ut.push(`${a[i]}>${a[i]}|${slag}${plats ? `|P${plats}` : ''}${slag === 'GIV-EGET' && lagger ? `|A3DC${lagger.slice(-1)}` : ''}`);
  }
  return ut;
}
/** Kortet ett steg gäller (A3P4C6 är 6), eller 0: --kort tar bort stegen för högre kort. */
const kortI = (steg: string) => Number(/A3(?:P[1-7]|D)C([1-7])/.exec(steg)?.[1] ?? 0);
const tackta = new Set(franNoll ? [] : iGrund.flatMap(stegAvKlipp)), alla = new Set(rorelser.flatMap(stegAv).filter(s => kortI(s) <= hogstKort));
const saknadeSteg = new Set([...alla].filter(s => !tackta.has(s))), behovs = new Set<Rorelse>(), harFilm = new Set(iGrund.map(k => k.rorelse));
const valdForr = (r: Rorelse) => r.fran === r.till && !kortankare(r.namn) && harFilm.has(r.namn);
for (const kvarSteg = new Set(saknadeSteg); kvarSteg.size;) {
  const basta = rorelser.map(r => ({r, n: stegAv(r).filter(s => kvarSteg.has(s)).length})).filter(x => x.n)
    .sort((x, y) => y.n - x.n || Number(valdForr(y.r)) - Number(valdForr(x.r)) || Number(samlingens(y.r)) - Number(samlingens(x.r)) || x.r.sekunder - y.r.sekunder)[0];
  if (!basta) break;
  behovs.add(basta.r); for (const s of stegAv(basta.r)) kvarSteg.delete(s);
}
const baraLuckor = franNoll || !arg.includes('--alla');

// ---- det betalda: vad filmerna som finns gick till ---------------------------------------------------------------------
// Varje klipp i grundklassen, i registrets ordning, delat i sina steg: första filmen av ett steg spelet ber om, en variant
// eller ett förval han har valt av ett steg som redan fanns, en upprepning, eller ett steg spelet inte ber om. Insamlingen
// (registret delar den i bitar plats för plats, A4…) filmas med korten kvar och är en egen för varje bord: aldrig en upprepning.
const betalt = {forsta: 0, valda: 0, upprepning: 0, utanfor: 0}, sedda = new Set<string>(), upprepat = new Map<string, {antal: number; sekunder: number}>(), utanfor = new Map<string, number>();
const allman = (s: string) => s.replace(/P[1-7]/g, 'Pn').replace(/C[1-7]/g, 'Cm').replace(/\|.*$/, ''), iOrd = (s: string) => s.replaceAll('|', ' ');
for (const k of iGrund) {
  const steg = stegAvKlipp(k).map(s => /A4/.test(s) ? 'A1>A1S' : s), del = (k.rutor[1] - k.rutor[0]) / k.fps / Math.max(1, steg.length);
  for (const s of steg) {
    if (!alla.has(s)) { betalt.utanfor += del; utanfor.set(allman(s), (utanfor.get(allman(s)) ?? 0) + del); }
    else if (!sedda.has(s) || s === 'A1>A1S') { sedda.add(s); betalt.forsta += del; }
    else if (k.val) betalt.valda += del;
    else { betalt.upprepning += del; const u = upprepat.get(s) ?? {antal: 0, sekunder: 0}; u.antal++; u.sekunder += del; upprepat.set(s, u); }
  }
}

// ---- förslaget: tagningar från A1 till A1 genom de ofilmade -----------------------------------------------------------
// Vad ett steg i en tagning är: ny (en rörelse förslaget ska filma), variant (på vägen, aldrig filmad förut), fornyar (på
// vägen, filmad efter en äldre version av rörelsen) eller upprepning (på vägen, och har redan ett aktuellt klipp).
type Slag = 'ny' | 'variant' | 'fornyar' | 'upprepning';
type Tagning = {steg: {namn: string; fran: string; till: string; sekunder: number; slag: Slag}[]; sekunder: number; nya: number; per: Record<Slag, number>};
const ut = new Map<string, Rorelse[]>(); for (const r of [...rorelser, ...tillKortet]) if (r.fran !== r.till) ut.set(r.fran, [...(ut.get(r.fran) ?? []), r]);
const slingor = new Map<string, Rorelse[]>(); for (const r of rorelser) if (r.fran === r.till) for (const a of noder(r.fran)) slingor.set(a, [...(slingor.get(a) ?? []), r]);
const kvar = new Set(baraLuckor ? behovs : ofilmade), planerad = new Set<string>(), tagningar: Tagning[] = [], onadda: Rorelse[] = [];
const slagFor = (r: Rorelse): Slag => kvar.has(r) ? 'ny' : planerad.has(r.namn) || (r.bas && planerad.has(r.bas.namn)) ? 'upprepning' : !r.filmad ? 'variant' : !r.aktuell ? 'fornyar' : 'upprepning';
/** Vad en sekund av rörelsen väger som väg till nästa ofilmade: det som ger något ändå väger lättare. En giv som själv ska filmas spelas hel, inte bara fram till kortet. */
const VIKT: Record<Slag, number> = {ny: 0.25, variant: 0.5, fornyar: 0.6, upprepning: 1};
const vikt = (r: Rorelse) => r.bas && kvar.has(r.bas) ? 1 : VIKT[slagFor(r)];
/** Den lättaste vägen från ett ankare till ett där villkoret håller (också ankaret självt), eller null. vikt: vad en sekund av en rörelse väger (utan: sekunderna själva). */
function vag(fran: string, mal: (a: string) => boolean, vikt: (r: Rorelse) => number = () => 1): Rorelse[] | null {
  const basta = new Map<string, {s: number; via: Rorelse[]}>([[fran, {s: 0, via: []}]]), klara = new Set<string>();
  for (;;) { let nu: string | null = null; for (const [a, t] of basta) if (!klara.has(a) && (nu === null || t.s < basta.get(nu)!.s)) nu = a;
    if (nu === null) return null; if (mal(nu)) return basta.get(nu)!.via; klara.add(nu);
    for (const r of ut.get(nu) ?? []) { const s = basta.get(nu)!.s + r.sekunder * vikt(r), har = basta.get(r.till); if (!har || s < har.s) basta.set(r.till, {s, via: [...basta.get(nu)!.via, r]}); } }
}
// (vägen hem är den kortaste i sekunder, så att det som ryms i en tagning inte ändras medan den fylls)
const hem = (a: string) => vag(a, x => x === 'A1'), langd = (v: Rorelse[]) => v.reduce((s, r) => s + r.sekunder, 0);
const borjarHar = (a: string) => [...(ut.get(a) ?? []), ...(slingor.get(a) ?? [])].filter(r => kvar.has(r));
while (kvar.size) {
  const t: Tagning = {steg: [], sekunder: 0, nya: 0, per: {ny: 0, variant: 0, fornyar: 0, upprepning: 0}}; let har = 'A1';
  // (en rörelse i ett och samma ankare lämnar dockan där den stod)
  const lagg = (r: Rorelse) => { const slag = slagFor(r); t.steg.push({namn: r.namn, fran: r.fran, till: r.till, sekunder: r.sekunder, slag}); t.sekunder += r.sekunder; t.per[slag] += r.sekunder; if (slag === 'ny') t.nya++; kvar.delete(r); planerad.add(r.namn); if (r.fran !== r.till) har = r.till; };
  for (;;) {
    // (nästa ofilmade: en som börjar här, annars den närmaste; bara om den och vägen hem ryms)
    const dit = vag(har, a => borjarHar(a).length > 0, vikt);
    if (!dit) break;
    const fran = dit.length ? dit.at(-1)!.till : har, nasta = borjarHar(fran).sort((a, b) => Number(b.fran === b.till) - Number(a.fran === a.till) || a.sekunder - b.sekunder)[0];
    const hemat = hem(nasta.fran === nasta.till ? fran : nasta.till);
    if (!hemat) { kvar.delete(nasta); onadda.push(nasta); continue; }
    if (t.steg.length && t.sekunder + langd(dit) + nasta.sekunder + langd(hemat) > tak) break;
    for (const r of dit) lagg(r); lagg(nasta);
  }
  if (!t.nya) { for (const r of kvar) onadda.push(r); kvar.clear(); break; }
  for (const r of hem(har) ?? []) lagg(r);
  tagningar.push(t);
}

// ---- ankarbilderna och priset ---------------------------------------------------------------------------------------
const harBild = new Set(bilder.map(b => b.ankare)), skars = new Set(tagningar.flatMap(t => t.steg.flatMap(s => [s.fran, s.till])).map(utanKalla));
const dockstyrda = original.filter(o => o.styrd !== 'ankarbilder'), sek = (o: Original) => { const egna = klipp.filter(k => k.original === o.id); return egna.length ? (Math.max(...egna.map(k => k.rutor[1])) + 1) / o.fps : 0; };
const filmadeSek = dockstyrda.reduce((s, o) => s + sek(o), 0), prisPerSekund = filmadeSek ? dockstyrda.reduce((s, o) => s + o.krediter, 0) / filmadeSek : null;
// (filmmodellen tar längden i hela sekunder: varje tagning fylls ut till nästa hela)
const summa = (slag: Slag) => tagningar.reduce((s, t) => s + t.per[slag], 0), spelatSek = tagningar.reduce((s, t) => s + t.sekunder, 0), betaldaSek = tagningar.reduce((s, t) => s + Math.ceil(t.sekunder), 0);
const avrunda = (x: number) => Math.round(x * 10) / 10;

const perSlag = new Map<string, {stadium: string; alla: number; filmade: number; aktuella: number; saknas: string[]}>();
for (const r of rorelser) for (const id of r.slag.length ? r.slag : ['(utanför schemat)']) { const p = perSlag.get(id) ?? {stadium: r.stadium, alla: 0, filmade: 0, aktuella: 0, saknas: []}; p.alla++; if (r.filmad) p.filmade++; else p.saknas.push(r.namn.replace(pre, '')); if (r.aktuell) p.aktuella++; perSlag.set(id, p); }
const svar = {person, kamera, docka, franNoll, hogstKort, grundklass, fps, andraKlasser: [...perKlass].filter(([k]) => k !== grundklass), rorelser: rorelser.length, filmade: rorelser.filter(r => r.filmad).length, aktuella: rorelser.filter(r => r.aktuell).length,
  perSlag: [...perSlag].map(([id, p]) => ({id, ...p})),
  betalt: {forsta: avrunda(betalt.forsta), valda: avrunda(betalt.valda), upprepning: avrunda(betalt.upprepning), utanfor: avrunda(betalt.utanfor),
    upprepat: [...upprepat].sort((a, b) => b[1].sekunder - a[1].sekunder).map(([steg, u]) => ({steg, antal: u.antal, sekunder: avrunda(u.sekunder)})), utanforSpelet: [...utanfor].sort((a, b) => b[1] - a[1]).map(([steg, s]) => ({steg, sekunder: avrunda(s)}))},
  spelet: {steg: alla.size, saknas: [...saknadeSteg].sort(), rorelser: behovs.size}, tagningar, onadda: onadda.map(r => r.namn),
  ankarbilder: {finns: [...harBild].sort(), tagningarnaSkarsI: [...skars].sort(), saknas: [...skars].filter(a => !harBild.has(a)).sort()},
  pris: {krediterPerSekund: prisPerSekund === null ? null : avrunda(prisPerSekund), sekunder: betaldaSek, nya: Math.round(summa('ny')), varianter: Math.round(summa('variant')), fornyar: Math.round(summa('fornyar')), upprepning: Math.round(summa('upprepning')),
    krediter: prisPerSekund === null ? null : Math.round(betaldaSek * prisPerSekund)}};
if (somJson) console.log(JSON.stringify(svar, null, 1));
else {
  const s0 = (x: number) => `${Math.round(x)} s`, kort = (n: string) => n.replace(pre, ''), andel = (x: number, av: number) => `${Math.round(x / Math.max(1, av) * 100)} %`;
  console.log(`${person}, ${kamera}, dockan ${docka}. ${klipp.length ? `Grundklassen: ${grundklass}, ${fps.join(' och ')} bilder/s${svar.andraKlasser.length ? `; andra klasser: ${svar.andraKlasser.map(([k, n]) => `${k} (${n} klipp)`).join(', ')}` : '; inga klipp i någon annan klass'}.` : 'Inga klipp i registret.'}`);
  if (franNoll) console.log(`Räknat från noll: ingenting räknas som filmat. Dockan har ${rorelser.length} rörelser.`);
  else {
    console.log(`Dockan har ${rorelser.length} rörelser. Filmade i grundklassen: ${svar.filmade} (${svar.aktuella} efter rörelsens version i dag). Inte filmade: ${ofilmade.length}.\n`);
    console.log('PER RÖRELSE I SCHEMAT (filmade av alla):');
    for (const s of svar.perSlag.sort((a, b) => katalog.stadier.indexOf(a.stadium) - katalog.stadier.indexOf(b.stadium))) console.log(`  ${s.filmade === s.alla ? '✓' : s.filmade ? '·' : '✗'} ${s.stadium.padEnd(14)} ${s.id.padEnd(16)} ${String(s.filmade).padStart(3)} av ${String(s.alla).padStart(3)}${s.saknas.length ? `   saknas: ${s.saknas.slice(0, 6).join(', ')}${s.saknas.length > 6 ? ` … (${s.saknas.length})` : ''}` : ''}`);
    const hela = betalt.forsta + betalt.valda + betalt.upprepning + betalt.utanfor;
    console.log(`\nDET BETALDA: ${s0(hela)} klipp i grundklassen. ${s0(betalt.forsta)} är första filmen av ett steg spelet ber om, ${s0(betalt.valda)} varianter och förval du har valt, ${s0(betalt.upprepning)} upprepar ett steg som redan fanns (${andel(betalt.upprepning, hela)}), ${s0(betalt.utanfor)} är steg spelet inte ber om (${andel(betalt.utanfor, hela)}).`);
    if (svar.betalt.upprepat.length) console.log(`  Mest upprepat: ${svar.betalt.upprepat.slice(0, 6).map(u => `${iOrd(u.steg)} ${u.antal} gånger till (${s0(u.sekunder)})`).join(', ')}`);
    if (svar.betalt.utanforSpelet.length) console.log(`  Spelet ber inte om: ${svar.betalt.utanforSpelet.slice(0, 6).map(u => `${u.steg} (${s0(u.sekunder)})`).join(', ')}`);
  }
  console.log(`\nSPELETS STEG${hogstKort < 7 ? ` (kort 1–${hogstKort} på varje plats)` : ''}: ${alla.size} steg som spelet kan be om finns som rörelse hos dockan; ${alla.size - saknadeSteg.size} har film, ${saknadeSteg.size} saknar helt. ${behovs.size} rörelser täcker dem (${s0([...behovs].reduce((s, r) => s + r.sekunder, 0))})${franNoll ? '' : `; de övriga ${ofilmade.length - behovs.size} ofilmade är varianter`}.`);
  if (!franNoll && saknadeSteg.size) console.log(`  Saknas: ${[...saknadeSteg].sort().map(iOrd).join(', ')}`);
  console.log(`\nFÖRSLAG${franNoll ? ' (hela setet från noll)' : baraLuckor ? ' (bara det som saknas helt; --alla tar varje ofilmad rörelse)' : ' (alla ofilmade rörelser)'}: ${tagningar.length} tagningar från vilan till vilan, högst ${tak} s var: ${betaldaSek} s film.`);
  console.log(`  ${s0(summa('ny'))} är rörelserna som saknas, ${s0(summa('variant'))} väg över rörelser som aldrig är filmade (nya varianter), ${s0(summa('fornyar'))} väg som förnyar ett klipp gjort efter en äldre version, ${s0(summa('upprepning'))} ren upprepning (${andel(summa('upprepning'), spelatSek)}).`);
  console.log(prisPerSekund === null ? '  Inget pris: personen har inga filmer efter dockan i registret att räkna snittet ur.' : `  Ungefär ${svar.pris.krediter} krediter med ${svar.pris.krediterPerSekund} krediter per sekund (snittet för personens filmer efter dockan i registret).`);
  const tecken: Record<Slag, [string, string]> = {ny: ['', ''], variant: ['+', ''], fornyar: ['~', ''], upprepning: ['(', ')']};
  console.log('  I listan: + ny variant på vägen, ~ förnyar ett äldre klipp, (inom parentes) ren upprepning.');
  tagningar.forEach((t, i) => console.log(`  ${String(i + 1).padStart(2)}. ${t.sekunder.toFixed(1).padStart(5)} s, ${String(t.nya).padStart(2)} nya, ${t.per.upprepning.toFixed(1).padStart(4)} s upprepning: ${t.steg.slice(0, 5).map(s => `${tecken[s.slag][0]}${kort(s.namn)}${tecken[s.slag][1]}`).join(' → ')}${t.steg.length > 5 ? ` … (${t.steg.length} steg)` : ''}`));
  if (onadda.length) console.log(`  Går inte att nå från vilan och hem över dockans rörelser: ${onadda.map(r => kort(r.namn)).join(', ')}`);
  console.log(`\nANKARBILDER: finns för ${svar.ankarbilder.finns.join(', ') || 'inget ankare'}. Tagningarna skärs i ${skars.size} ankare; bild saknas för ${svar.ankarbilder.saknas.length}${svar.ankarbilder.saknas.length ? `: ${svar.ankarbilder.saknas.slice(0, 12).join(', ')}${svar.ankarbilder.saknas.length > 12 ? ' …' : ''}` : ''}.`);
}
