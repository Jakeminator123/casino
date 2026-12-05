// Täckningen och setet: vilka av dockans rörelser en person har på film, i en och samma grundklass, och tagningarna som
// filmar det som saknas, eller hela setet från noll, med så lite upprepning som möjligt (Jakob 2026-12-03: "få in just alla
// rörelser som finns och som kan ske ... en grundbelysning/kvalitet på film/format som ska hållas ... inte massor av serier
// av olika rörelser som redan tagits"; 2026-12-05: "så många unika rörelser som möjligt ... och så lite tidigare inspelade
// rörelser som möjligt", "det mest och bästa schemat för att kunna få in alla tagningar ... grunddockan alltid gör" och
// "ankarbilder på de lämpligaste ställena ... alltid ska tas också för att senare kunna skapa varianter").
//
//   node filmen/tackning.ts <person> <kamera> [--fran-noll] [--alla] [--kort 5] [--upplosning 1080p] [--kort-kvar]
//        [--kommandon] [--docka <docka>] [--filmankare A1,A1S,A1V,A2.3] [--sekunder 26] [--json]
//
// - Rörelserna är dockans egna filer (dockan/rorelser/lyft-<docka>-*.json): var och en går från ett ankare till ett ankare
//   och har en längd. Schemat (dockan/rorelsekatalog.json) säger vilken rörelse och vilket stadium filen hör till. Varje docka
//   ärver grunddockans rörelser med samma namn och längder, så setet är detsamma för alla: dockan är personens, och
//   grunddockan för en person som ingen har än.
// - Grundklassen är klassen de flesta av personens klipp har (modell och upplösning, lagret/filmregister.ts klassAv). En
//   rörelse räknas som filmad när ett klipp i grundklassen, som inte är bortvalt, är gjort efter den; "aktuell" när klippet
//   är gjort efter rörelsens version i dag.
// - Det betalda: vad filmerna som finns gick till, i sekunder: första filmen av ett steg spelet ber om, en variant han har
//   valt, en upprepning av ett steg som redan fanns, eller ett steg spelet aldrig ber om.
// - Tagningarna börjar och slutar i ett filmankare (vilan A1, insatsvilan A1S, väntan A1V eller redo vid skon A2.3), där
//   dockan står stilla med tomt bord: personens ankarbild där är filmens första och sista bild, och en tagning som ändå
//   står vid skon behöver inte gå hem till vilan och tillbaka. Var och en går genom så många ofilmade rörelser som ryms
//   under taket: --sekunder, annars det längsta som håller en tagning inom fullmaktens gräns för ett anrop (26 s i 720p,
//   17 s i 1080p). Några tak strax under prövas, och planen med minst betald film väljs. Vägen mellan två ofilmade är
//   det som måste tas om, och den väljs så att den ger något ändå: hellre över en rörelse som aldrig är filmad (en ny
//   variant) eller vars klipp är gjort efter en äldre version av rörelsen (klippet förnyas) än över en som redan har ett
//   aktuellt klipp (ren upprepning); sekunderna av varje slag sägs.
// - Ordningen följer dockans egen sekvens (dockan/editor/rorelse.ts): en rörelse börjar där den förra slutade, handbytet och
//   dealerns första kort hos samma källa, och vägen från ett kort (svansen) bara efter sin egen giv, som lämnas i rutan där
//   handen lämnar kortet (filens made.svans). Varje tagning prövas till sist i den sekvensen: går den ihop är längden den
//   dockan spelar, annars står felet på tagningen.
// - Korten är ett lager redan i dockans film (Jakob 2026-12-03 och 2026-12-05: "korten ska ju försvinna i en lång sekvens
//   där fler kort läggs ut när de landat ... för att ankarbilderna ska bli bra, men också för att om man spelar ett enskilt
//   klipp efteråt så ska dessa inte inkludera random kort"): ett kort som har landat försvinner när handen har nått nästa
//   ankare. Bordet är därför tomt i varje ankare, och personens ankarbilder går in som mellanbilder genom tagningen, högst
//   åtta. Vändningen börjar sin tagning, med dealerns dolda kort i första bilden. --kort-kvar är det andra sättet: korten
//   ligger kvar tagningen ut och tas bort ur klippen efteråt; då får en plats sina kort i stigande ordning och ingen
//   kortplats två kort, och vändningen kommer efter sitt kort.
// - Det som har egna saker på bordet filmas för sig: markerna (stapeln ut till en plats och in igen i följd) och
//   insamlingen (korten på bordet i första bilden, i lådan i den sista). Kort 6 och 7 på en plats ligger sist i egna
//   tagningar: de är sällsynta och kan vänta. --kort 5 tar bort dem helt.
// - --fran-noll räknar som om ingenting vore filmat: hela setet för en ny person eller kamera, eller för en docka vars
//   rörelser har gjorts om. --alla tar varje ofilmad rörelse, också varianterna. --kommandon skriver kommandot som spelar
//   in varje tagning.
// - Ankarbilderna, standarden för en person och kamera: en bild med tomt bord i varje filmankare (tagningarnas första och
//   sista bild, och det varianter görs ur senare: en slinga i ankaret eller vägen mellan två av dem, utan dockans film), och
//   de som en ny variant av en giv går genom (handbytet hos varje källa, kort 1 på varje plats, dealerns första kort).
//   Vilka som finns och vilka som saknas sägs, och vilka varje tagning går genom som mellanbilder. Det en tagning har på
//   bordet i sin första eller sista bild läggs på ankarbilden ur dockans ruta, utan kostnad.
// Läser bara. Lägger inga anrop.
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {langd, sekvens, type Motion} from '../dockan/editor/rorelse.ts';
import {PERSONDOCKOR} from '../dockan/kropp/persondockor.ts';
import {egetAv, lasFilmregister, lasKatalog, type Ankarbild, type KlippNu, type Original} from '../lagret/filmregister.ts';

const BRUK = 'node filmen/tackning.ts <person> <kamera> [--fran-noll] [--alla] [--kort 5] [--upplosning 1080p] [--kort-kvar] [--kommandon] [--docka <docka>] [--filmankare A1,A1S,A1V,A2.3] [--sekunder 26] [--json]';
const VARDEN = ['--sekunder', '--kort', '--docka', '--filmankare', '--upplosning'];
const arg = process.argv.slice(2), ord = arg.filter((a, i) => !a.startsWith('--') && !VARDEN.includes(arg[i - 1])), flagga = (n: string) => { const i = arg.indexOf(n); return i < 0 ? null : arg[i + 1] ?? null; };
const [person, kamera] = ord, hogstKort = Number(flagga('--kort')) || 7, franNoll = arg.includes('--fran-noll'), somJson = arg.includes('--json'), kommandon = arg.includes('--kommandon'), kortKvar = arg.includes('--kort-kvar');
/** Ankarena en tagning får börja och sluta i: dockan står stilla där med tomt bord, och personen har (eller får) en ankarbild där. */
const FILMANKARE = (flagga('--filmankare') ?? 'A1,A1S,A1V,A2.3').split(',').map(a => a.trim()).filter(Boolean);
if (!person || !kamera) throw Error(BRUK);
const rot = process.cwd(), reg = await lasFilmregister(person, kamera, rot), katalog = await lasKatalog(rot);
const klipp = reg.rader.filter((r): r is KlippNu => r.slag === 'klipp'), original = reg.rader.filter((r): r is Original => r.slag === 'original'), bilder = reg.rader.filter((r): r is Ankarbild => r.slag === 'ankarbild');
// (dockan: den klippen är gjorda efter, annars personens, annars grunddockan)
const docka = flagga('--docka') ?? /^lyft-([a-z0-9]+)-/.exec(klipp.find(k => k.rorelse)?.rorelse ?? '')?.[1] ?? Object.entries(PERSONDOCKOR).find(([, d]) => d.person === person)?.[0] ?? 'grund';

// ---- grundklassen --------------------------------------------------------------------------------------------------
const perKlass = new Map<string, number>(); for (const k of klipp) perKlass.set(k.klass ?? 'okänd', (perKlass.get(k.klass ?? 'okänd') ?? 0) + 1);
const grundklass = [...perKlass].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'ingen', fps = [...new Set(original.map(o => o.fps))];
const iGrund = klipp.filter(k => (k.klass ?? 'okänd') === grundklass && k.val !== 'bort');
// (--fran-noll: ingenting räknas som filmat, så att förslaget blir hela setet)
const filmad = new Map<string, {aktuell: boolean}>(); if (!franNoll) for (const k of iGrund) if (k.rorelse) filmad.set(k.rorelse, {aktuell: (filmad.get(k.rorelse)?.aktuell ?? false) || k.aktuell});

// ---- priset och taket per tagning -------------------------------------------------------------------------------------
// Priset per sekund: pristabellens rad för grundklassen med dockans film som referens (filmen/fullmakt.json; Kling 4 i 720p
// för en person utan filmer, --upplosning väljer en annan höjd), annars snittet för personens filmer efter dockan i registret.
const [modell, klassHojd] = grundklass.includes(' · ') ? grundklass.split(' · ') : ['kling_4', '720p'], hojd = flagga('--upplosning') ?? klassHojd;
const fullmakt = JSON.parse(await readFile(path.join(rot, 'filmen/fullmakt.json'), 'utf8')) as {mandate?: {askAbove?: number; perDayCredits?: number}; prices?: {model?: string; ratio?: string; withInputFilm?: {perSecond: number; perInputSecond: number}}[]};
const prisrad = fullmakt.prices?.find(p => p.model === modell && p.ratio === `auto_${hojd}`)?.withInputFilm;
const dockstyrda = original.filter(o => o.styrd !== 'ankarbilder'), sek = (o: Original) => { const egna = klipp.filter(k => k.original === o.id); return egna.length ? (Math.max(...egna.map(k => k.rutor[1])) + 1) / o.fps : 0; };
const filmadeSek = dockstyrda.reduce((s, o) => s + sek(o), 0);
const prisPerSekund = prisrad ? prisrad.perSecond + prisrad.perInputSecond : filmadeSek && hojd === klassHojd ? dockstyrda.reduce((s, o) => s + o.krediter, 0) / filmadeSek : null;
const prisord = prisrad ? `pristabellens rad för ${modell} i ${hojd} med dockans film som referens` : 'snittet för personens filmer efter dockan i registret';
// Taket: det sagda (--sekunder), annars det längsta som håller varje tagning inom fullmaktens gräns för ett anrop utan hans
// ja (askAbove), högst 28 s (filmmodellen tar 30). Kortare tagningar kostar nästan inget mer, för en tagning får börja och
// sluta vid skon.
const perAnrop = fullmakt.mandate?.askAbove ?? null, perDygn = fullmakt.mandate?.perDayCredits ?? null, sagtTak = Number(flagga('--sekunder')) || null;
const tak = sagtTak ?? Math.max(10, Math.min(28, prisPerSekund && perAnrop ? Math.floor(perAnrop / prisPerSekund) : 28));

// ---- dockans rörelser ----------------------------------------------------------------------------------------------
/**
 * borjar: noderna rörelsen kan börja i (fran är den första). bord: det rörelsen har på bordet utöver sitt kort (stapeln med
 * marker, korten som samlas in), eller null. lagger: kortplatsen rörelsen lägger ett kort på (P4.C3, D.C2), eller null.
 * tar: kortplatsen vars liggande kort rörelsen tar i (vändningen av dealerns dolda kort), eller null. bas: för en giv spelad
 * bara fram till kortet, givens hela rörelse.
 */
type Rorelse = {namn: string; fran: string; borjar: string[]; till: string; sekunder: number; fps: number; slag: string[]; stadium: string; filmad: boolean; aktuell: boolean; bord: 'marker' | 'kortbunt' | null; lagger: string | null; tar: string | null; bas?: Rorelse};
const mapp = path.join(rot, 'dockan/rorelser'), pre = `lyft-${docka}-`, utanDocka = (namn: string) => namn.replace(/^lyft-[a-z0-9]+-/, '');
const slagAv = new Map<string, {id: string; stadium: string}[]>();
const hela = JSON.parse(await readFile(path.join(rot, 'dockan/rorelsekatalog.json'), 'utf8')) as {rorelser: {id: string; stadium: string; lyfta?: string[]}[]};
for (const r of hela.rorelser) for (const f of r.lyfta ?? []) slagAv.set(f, [...(slagAv.get(f) ?? []), {id: r.id, stadium: r.stadium}]);
const kallaAv = (namn: string) => /(danilo|frasse)/.exec(namn)?.[1] ?? null;
/**
 * Ankaret som nod, som dockans sekvens räknar det (dockan/editor/rorelse.ts ankaret, klippFor): handbytet och dealerns första
 * kort är ett per källa, och kortet hos en spelare ett per giv, eftersom vägen därifrån (svansen) och rättningen av kortet
 * börjar i en ruta ur just den given (kortnod).
 */
const PER_KALLA = /^(?:A2M|A3DC1)$/;
const kortnod = (ankare: string, giv: string) => `${ankare}@${utanDocka(giv)}`, utanKalla = (a: string) => a.replace(/[:@].*$/, '');
/** Kortets ankare för en giv, ur filens namn (p4c2 är A3P4C2, eget-c3 är A3DC3), eller null. */
const kortankare = (namn: string) => { const p = /(?:^|-)p([1-7])(?:c([1-7]))?-(?:danilo|frasse)/.exec(namn); if (p) return `A3P${p[1]}C${p[2] ?? 1}`; const d = /eget-c([2-7])-/.exec(namn); return d ? `A3DC${d[1]}` : null; };
/** Per giv (namnet utan docka): kortets ankare och rutan där handen lämnar kortet, som svansarna och rättningen säger den. */
const klippruta = new Map<string, {ankare: string; ruta: number}>();
const rorelser: Rorelse[] = [], perNamn = new Map<string, Rorelse>();
for (const fil of (await readdir(mapp)).filter(f => f.startsWith(pre) && f.endsWith('.json')).sort()) {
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
  const r: Rorelse = {namn, fran: borjar[0], borjar, till, sekunder: Math.max(0, rutor - 1) / m.fps!, fps: m.fps!, slag: slag.map(s => s.id), stadium: slag[0]?.stadium ?? 'utanför schemat',
    filmad: filmad.has(namn), aktuell: filmad.get(namn)?.aktuell ?? false, bord: m.frames?.[0]?.bord?.[0]?.slag ?? null,
    lagger: /^A3/.test(m.ankare.borjan) ? null : [m.to ?? []].flat()[0] ?? null, tar: m.made?.moment?.id === 'VAND-EGET' ? m.made.moment.plats ?? null : null};
  rorelser.push(r); perNamn.set(namn, r);
}
if (!rorelser.length) throw Error(`Dockan ${docka} har inga rörelser i dockan/rorelser/.`);
// En giv och handen hem ligger i samma fil; vägarna hem (svansarna) börjar vid kortet. Given spelad fram till kortet är därför
// en väg till kortets nod: dockans sekvens lämnar given i rutan svansen säger. Den räknas inte som en rörelse för sig, bara
// som väg.
const tillKortet: Rorelse[] = [...klippruta].flatMap(([giv, k]) => { const r = perNamn.get(pre + giv); return r ? [{...r, namn: `${r.namn} fram till kortet`, till: kortnod(k.ankare, giv), sekunder: k.ruta / r.fps, bas: r}] : []; });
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
// steg som saknas helt väljs en rörelse: den som täcker flest saknade steg, sedan hans val (hansVal), sedan samlingens
// källa, sedan den kortaste.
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
const saknadeSteg = new Set([...alla].filter(s => !tackta.has(s))), behovs = new Set<Rorelse>();
// Hans val där flera rörelser går samma steg (domen/DOMAR.md): turen visas med pekfingret (nr 313) och markerna lyfts och
// bärs till spelaren (2026-12-02); och rörelsen bakom ett klipp han har satt som förval hos personen.
const HANS_VAL = [/-peka-pekfinger-p[1-7]$/, /-marker-lyft-(?:ut|in)-p[1-7]$/], forval = new Set(iGrund.filter(k => k.val === 'forval').map(k => k.rorelse));
const hansVal = (r: Rorelse) => HANS_VAL.some(re => re.test(r.namn)) || forval.has(r.namn);
for (const kvarSteg = new Set(saknadeSteg); kvarSteg.size;) {
  const basta = rorelser.map(r => ({r, n: stegAv(r).filter(s => kvarSteg.has(s)).length})).filter(x => x.n)
    .sort((x, y) => y.n - x.n || Number(hansVal(y.r)) - Number(hansVal(x.r)) || Number(samlingens(y.r)) - Number(samlingens(x.r)) || x.r.sekunder - y.r.sekunder || x.r.namn.localeCompare(y.r.namn))[0];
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

// ---- tagningarna: från ett filmankare till ett filmankare genom de ofilmade -------------------------------------------
// Vad ett steg i en tagning är: ny (en rörelse förslaget ska filma), variant (på vägen, aldrig filmad förut), fornyar (på
// vägen, filmad efter en äldre version av rörelsen) eller upprepning (på vägen, och har redan ett aktuellt klipp).
type Slag = 'ny' | 'variant' | 'fornyar' | 'upprepning';
/**
 * Delarna har egna tagningar, i ordningen de visas: grundsetet, markerna och insamlingen (egna saker på bordet, som ska stå
 * i tagningens första och sista bild), och sist kort 6 och 7 på en plats (sällsynta: de tagningarna kan vänta eller utgå
 * utan att de andra ändras). De planeras efter grundsetet, före markerna (PLANERAS).
 */
const DELAR = ['grund', 'markerna', 'insamlingen', 'kort 6 och 7'] as const, SENA_KORT = 6;
type Del = typeof DELAR[number];
const PLANERAS: Del[] = ['grund', 'kort 6 och 7', 'markerna', 'insamlingen'];
/**
 * steg.lagger: kortplatsen steget lägger ett kort på. sekvens: rörelsernas namn utan docka, som titta.ts --sekvens tar dem.
 * rutor, skarvMm och fel: dockans egen sekvens svar. mellanbilder: ankarbilderna tagningen går genom på vägen (ankarpass:
 * alla ställen där en av standardens bilder passar), i ordning, med tiden och steget de kommer efter.
 */
type Tagning = {del: Del; fran: string; till: string; steg: {namn: string; fran: string; till: string; sekunder: number; slag: Slag; lagger: string | null}[]; sekvens: string[]; sekunder: number; rutor: number | null; skarvMm: number | null; fel: string | null; nya: number; per: Record<Slag, number>; ankarpass: number; mellanbilder: Mellanbild[]};
type Mellanbild = {efterSteg: number; sekunder: number; ankare: string; vad: string};
const kortnr = (r: Rorelse) => Math.max(0, ...stegAv(r).map(kortI), Number(/C([1-7])$/.exec(kortankare(r.namn) ?? '')?.[1] ?? 0));
const delAv = (r: Rorelse): Del => r.bord === 'marker' ? 'markerna' : r.bord === 'kortbunt' ? 'insamlingen' : kortnr(r) >= SENA_KORT ? 'kort 6 och 7' : 'grund';
const arSlinga = (r: Rorelse) => r.borjar.includes(r.till);
const ut = new Map<string, Rorelse[]>(), slingor = new Map<string, Rorelse[]>();
for (const r of [...rorelser, ...tillKortet]) for (const a of r.borjar) { const m = arSlinga(r) ? slingor : ut; m.set(a, [...(m.get(a) ?? []), r]); }
/** Vad en sekund av rörelsen väger som väg till nästa ofilmade: det som ger något ändå väger lättare. */
const VIKT: Record<Slag, number> = {ny: 0.25, variant: 0.5, fornyar: 0.6, upprepning: 1};
const langdAv = (v: Rorelse[]) => v.reduce((s, r) => s + r.sekunder, 0);
/**
 * Ett kort som ligger hindrar ett nytt på samma plats med samma eller lägre nummer (P4.C3 hindrar P4.C1–C3): korten på en
 * plats läggs i stigande ordning, som i spelet, så att inget kort läggs på eller under ett som redan ligger.
 */
const hindrar = (ligger: string, nytt: string) => ligger.split('.')[0] === nytt.split('.')[0] && Number(ligger.slice(-1)) >= Number(nytt.slice(-1));
/**
 * Tagningarna för det som ska filmas, med högst `tak` sekunder i var och en. Med korten som ett lager (förvalet) är bordet
 * tomt i varje ankare och ordningen fri; bara vändningen, som har dealerns dolda kort från sin första ruta, börjar sin
 * tagning. Med korten kvar (--kort-kvar) följer bordet med genom tagningen: en plats får sina kort i stigande ordning och
 * högst ett på varje kortplats (lagda, hindrar), och vändningen kommer efter rörelsen som lade kortet (foljd).
 */
function planera(tak: number): {tagningar: Tagning[]; onadda: Rorelse[]} {
  const ogjorda = new Set(baraLuckor ? behovs : ofilmade), planerad = new Set<string>(), tagningar: Tagning[] = [], onadda: Rorelse[] = [];
  let nuDel: Del | null = null, lagda = new Set<string>(), tom = true;
  // (en giv fram till kortet vars hela rörelse filmas i setet är en upprepning av den, inte en ny variant)
  const slagFor = (r: Rorelse): Slag => ogjorda.has(r) ? 'ny' : planerad.has(r.namn) || (r.bas && (planerad.has(r.bas.namn) || ogjorda.has(r.bas))) ? 'upprepning' : !r.filmad ? 'variant' : !r.aktuell ? 'fornyar' : 'upprepning';
  const vikt = (r: Rorelse) => VIKT[slagFor(r)], upptagen = (r: Rorelse) => kortKvar && r.lagger !== null && [...lagda].some(l => hindrar(l, r.lagger!));
  /**
   * Den lättaste vägen från en nod till en där villkoret håller (också noden själv), eller null. vikt: vad en sekund av en
   * rörelse väger (utan: sekunderna själva). En rörelse med egna saker på bordet är aldrig bara väg, och ingen väg lägger
   * ett kort där ett redan ligger.
   */
  function vag(fran: string, mal: (a: string) => boolean, vikt: (r: Rorelse) => number = () => 1): Rorelse[] | null {
    const basta = new Map<string, {s: number; via: Rorelse[]}>([[fran, {s: 0, via: []}]]), klara = new Set<string>();
    for (;;) { let nu: string | null = null; for (const [a, t] of basta) if (!klara.has(a) && (nu === null || t.s < basta.get(nu)!.s)) nu = a;
      if (nu === null) return null; if (mal(nu)) return basta.get(nu)!.via; klara.add(nu);
      for (const r of ut.get(nu) ?? []) { if (r.bord || upptagen(r) || (kortKvar && basta.get(nu)!.via.some(x => x.lagger !== null && r.lagger !== null && hindrar(x.lagger, r.lagger)))) continue;
        const s = basta.get(nu)!.s + r.sekunder * vikt(r), har = basta.get(r.till); if (!har || s < har.s) basta.set(r.till, {s, via: [...basta.get(nu)!.via, r]}); } }
  }
  // (vägen till närmaste filmankare är den kortaste i sekunder, så att det som ryms i en tagning inte ändras medan den fylls)
  const tillFilmankare = (a: string) => vag(a, x => FILMANKARE.includes(x));
  const borjarHar = (a: string) => [...(ut.get(a) ?? []), ...(slingor.get(a) ?? [])].filter(r => ogjorda.has(r) && delAv(r) === nuDel && !upptagen(r) && !(r.tar && !kortKvar && !tom));
  const nasta = (a: string) => borjarHar(a).sort((x, y) => Number(!!y.tar) - Number(!!x.tar) || Number(arSlinga(y)) - Number(arSlinga(x)) || x.sekunder - y.sekunder || x.namn.localeCompare(y.namn))[0];
  /** Var dockan står efter rörelserna, från noden den stod i (en rörelse i ett och samma ankare lämnar den där). */
  const efter = (fran: string, led: Rorelse[]) => led.reduce((a, r) => arSlinga(r) ? a : r.till, fran);
  /**
   * Det som spelas för att filma en rörelse, från noden den börjar i: rörelsen ensam; stapeln ut till en plats och in igen i
   * följd (den står kvar där den ställdes); eller, för en rörelse som tar i ett liggande kort som inte ligger där än, vägen
   * till den som lägger det, den, vägen tillbaka och rörelsen. null: det går inte att ordna.
   */
  function foljd(r: Rorelse, fran: string): Rorelse[] | null {
    const m = /^(.*-marker-(?:lyft-)?)(?:ut|in)(-p[1-7])$/.exec(r.namn);
    if (m) return ['ut', 'in'].flatMap(x => perNamn.get(m[1] + x + m[2]) ?? []);
    if (!r.tar || !kortKvar || lagda.has(r.tar)) return [r];
    const lagger = rorelser.filter(x => x.lagger === r.tar).sort((x, y) => Number(ogjorda.has(y)) - Number(ogjorda.has(x)) || Number(behovs.has(y)) - Number(behovs.has(x)) || x.sekunder - y.sekunder)[0];
    const dit = lagger && vag(fran, a => lagger.borjar.includes(a), vikt), hem = dit && vag(efter(fran, [...dit, lagger]), a => r.borjar.includes(a), vikt);
    return dit && hem ? [...dit, lagger, ...hem, r] : null;
  }
  for (const del of PLANERAS) {
    const aktiv = () => [...ogjorda].some(r => delAv(r) === del) ? del : null;
    while ((nuDel = aktiv()) !== null) {
      lagda = new Set(); tom = true;
      // (tagningen börjar i det filmankare som nästa ofilmade ligger närmast)
      // (med korten som ett lager börjar vändningen sin tagning: dealerns dolda kort ligger då i tagningens första bild)
      const vands = kortKvar ? undefined : [...ogjorda].find(r => r.tar && delAv(r) === nuDel && FILMANKARE.includes(r.fran));
      const start = vands ? {h: vands.fran} : FILMANKARE.flatMap(h => { const v = vag(h, a => borjarHar(a).length > 0, vikt); return v ? [{h, s: v.reduce((s, r) => s + r.sekunder * vikt(r), 0)}] : []; }).sort((x, y) => x.s - y.s)[0];
      if (!start) { for (const r of [...ogjorda]) if (delAv(r) === nuDel) { ogjorda.delete(r); onadda.push(r); } continue; }
      const t: Tagning = {del, fran: start.h, till: start.h, steg: [], sekvens: [], sekunder: 0, rutor: null, skarvMm: null, fel: null, nya: 0, per: {ny: 0, variant: 0, fornyar: 0, upprepning: 0}, ankarpass: 0, mellanbilder: []}; let har = start.h;
      const lagg = (r: Rorelse) => { const slag = slagFor(r); t.steg.push({namn: r.namn, fran: r.fran, till: r.till, sekunder: r.sekunder, slag, lagger: r.lagger}); t.sekunder += r.sekunder; t.per[slag] += r.sekunder; if (slag === 'ny') t.nya++;
        ogjorda.delete(r); planerad.add(r.namn); if (r.lagger) lagda.add(r.lagger); har = efter(har, [r]); tom = false; };
      while ((nuDel = aktiv()) !== null) {
        // (nästa ofilmade: en som börjar här, annars den närmaste; bara om den och vägen till ett filmankare ryms)
        const dit = vag(har, a => borjarHar(a).length > 0, vikt);
        if (!dit) break;
        // (korten som vägen dit lägger ligger när rörelsen väljs: den får inte lägga ett kort som de hindrar)
        const fran = efter(har, dit), utanVagen = borjarHar(fran), fore = lagda; lagda = new Set([...lagda, ...dit.flatMap(r => r.lagger ?? [])]);
        const mal = nasta(fran) as Rorelse | undefined, led = mal ? foljd(mal, fran) : null, hemat = led && tillFilmankare(efter(fran, led));
        lagda = fore;
        if (!mal || !led || !hemat) { const bort = mal ?? utanVagen[0]; ogjorda.delete(bort); onadda.push(bort); continue; }
        if (t.steg.length && t.sekunder + langdAv(dit) + langdAv(led) + langdAv(hemat) > tak) break;
        for (const r of [...dit, ...led]) lagg(r);
      }
      if (!t.nya) continue;
      for (const r of tillFilmankare(har) ?? []) lagg(r);
      t.till = har; tagningar.push(t);
    }
  }
  return {tagningar: tagningar.sort((a, b) => DELAR.indexOf(a.del) - DELAR.indexOf(b.del)), onadda};
}
// Taket prövas i halva sekunder ned till fyra under det sagda: den plan väljs som når allt och ger minst betald film (varje
// tagning räknad i hela sekunder), vid lika den med färst tagningar.
const betaldaI = (p: {tagningar: Tagning[]}) => p.tagningar.reduce((s, t) => s + Math.ceil(t.sekunder - 1e-9), 0);
const {tagningar, onadda} = Array.from({length: 9}, (_, i) => planera(tak - i / 2)).sort((a, b) => a.onadda.length - b.onadda.length || betaldaI(a) - betaldaI(b) || a.tagningar.length - b.tagningar.length)[0];
// Varje tagning prövas i dockans egen sekvens, utan vägar att sätta in: går den ihop är rutorna och längden de dockan spelar.
const lasta = new Map<string, Motion>();
const las = async (namn: string) => lasta.get(namn) ?? lasta.set(namn, JSON.parse(await readFile(path.join(mapp, `${namn}.json`), 'utf8')) as Motion).get(namn)!;
for (const t of tagningar) {
  t.sekvens = t.steg.map(s => utanDocka(s.namn.replace(/ fram till kortet$/, '')));
  try {
    const f = sekvens(await Promise.all(t.sekvens.map(async n => ({namn: pre + n, rorelse: await las(pre + n)}))));
    t.rutor = f.frames.length; t.sekunder = langd(f); t.skarvMm = Math.max(0, ...(f.sekvens?.skarvar ?? []).map(s => s.mm));
  } catch (e) { t.fel = String((e as Error).message ?? e); }
}

// ---- ankarbilderna -----------------------------------------------------------------------------------------------------
// Standarden för en person och kamera, som alltid görs med setet (Jakob 2026-12-05): en bild med tomt bord i varje
// filmankare, som är första och sista bild i tagningarna och det en variant görs ur senare (en slinga i ankaret, vägen
// mellan två av dem); och bilderna en ny variant av en giv går genom: handbytet hos varje källa i setet, kort 1 på varje
// plats och dealerns första kort. Bara de är betalda, en gång var. Det en tagning har på bordet i sin första eller sista
// bild (stapeln med marker, korten som samlas in, korten den själv delade ut) läggs på ankarbilden ur dockans ruta, utan
// kostnad (personen/rundfilm.py ruta_med_korten).
type Bildbehov = {ankare: string; vad: string; tagningar: number[]; finns: string[]};
const tomt = (b: Ankarbild) => !b.bord.paFilten.length && !b.bord.iHanden && !b.bord.iSlasken && !b.bord.treMarker;
const iFilmankare: Bildbehov[] = FILMANKARE.map(a => ({ankare: a, vad: 'tomt bord', tagningar: tagningar.flatMap((t, i) => t.fran === a || t.till === a ? [i + 1] : []), finns: bilder.filter(b => b.ankare === a && tomt(b)).map(b => b.id)}));
const kallorISetet = [...new Set(tagningar.flatMap(t => t.steg.flatMap(s => [s.fran, s.till])).filter(a => a.startsWith('A2M:')).map(a => a.slice(4)))].sort();
const forGivar: Bildbehov[] = [...kallorISetet.map(k => ({ankare: 'A2M', vad: `handbytet hos ${k}`, tagningar: [], finns: bilder.filter(b => b.ankare === 'A2M' && (b.id.includes(k) || (!/danilo|frasse/.test(b.id) && k === (samling?.standard?.kalla ?? 'danilo')))).map(b => b.id)})),
  ...['A3P1C1', 'A3P2C1', 'A3P3C1', 'A3P4C1', 'A3P5C1', 'A3P6C1', 'A3P7C1', 'A3DC1'].map(a => ({ankare: a, vad: a === 'A3DC1' ? 'dealerns första kort' : `kort 1 på plats ${a[3]}`, tagningar: [], finns: bilder.filter(b => b.ankare === a).map(b => b.id)}))];
const standardbilder = [...iFilmankare, ...forGivar], saknadeBilder = standardbilder.filter(b => !b.finns.length);
const bildpris = bilder.length ? Math.round(bilder.reduce((s, b) => s + b.krediter, 0) / bilder.length) : 9;
/** Det tagningen har på bordet i sin första eller sista bild utöver ankarbilden, eller null (tomt bord). */
const laggerKort = (t: Tagning) => t.steg.some(s => s.lagger);
// (med korten som ett lager har en rörelse sitt eget kort i bilden till sin sista ruta: en giv, vägen från ett kort, vändningen)
const egetKort = (namn: string) => { const r = perNamn.get(namn.replace(/ fram till kortet$/, '')); return !!r && (r.lagger !== null || r.tar !== null || /^A3[^:]*@/.test(r.fran)); };
const palagt = (t: Tagning, vid: 'forsta' | 'sista') => t.del === 'markerna' ? 'stapeln med marker' : t.del === 'insamlingen' ? vid === 'forsta' ? 'korten som samlas in' : 'korten i lådan'
  : kortKvar ? vid === 'sista' && laggerKort(t) ? 'korten som delades ut i tagningen' : null
  : vid === 'forsta' ? perNamn.get(t.steg[0]?.namn ?? '')?.tar ? 'dealerns dolda kort' : null : egetKort(t.steg.at(-1)?.namn ?? '') ? 'kortet ur tagningens sista rörelse' : null;
// Mellanbilderna: med korten som ett lager är bordet tomt varje gång handen står i ett ankare, så personens ankarbilder passar
// också mitt i tagningen: tomt bord i filmankarena, kortet i handen i handbytet, kort 1 under handen på platsen. Filmmodellen
// tar högst åtta, i ordning och utan tid per bild: går tagningen genom fler väljs åtta jämnt spridda i tiden.
const HOGST_MELLAN = 8;
const bildI = (nod: string): {ankare: string; vad: string} | null => FILMANKARE.includes(nod) ? {ankare: nod, vad: 'tomt bord'} : nod.startsWith('A2M:') ? {ankare: 'A2M', vad: `handbytet hos ${nod.slice(4)}`}
  : /^A3P[1-7]C1@/.test(nod) ? {ankare: utanKalla(nod), vad: `kort 1 på plats ${nod[3]}`} : nod.startsWith('A3DC1:') ? {ankare: 'A3DC1', vad: 'dealerns första kort'} : null;
for (const t of tagningar) {
  if (kortKvar || t.del === 'markerna' || t.del === 'insamlingen') continue;
  const pass: Mellanbild[] = []; let nod = t.fran, tid = 0;
  t.steg.forEach((g, i) => { tid += g.sekunder; if (g.till !== g.fran) nod = g.till; const b = bildI(nod); if (b && i < t.steg.length - 1) pass.push({efterSteg: i + 1, sekunder: Math.round(tid * 100) / 100, ...b}); });
  t.ankarpass = pass.length;
  const valda = new Set<Mellanbild>();
  if (pass.length <= HOGST_MELLAN) pass.forEach(b => valda.add(b));
  else for (let k = 1; k <= HOGST_MELLAN; k++) { const mal = k * tid / (HOGST_MELLAN + 1), b = pass.filter(x => !valda.has(x)).sort((x, y) => Math.abs(x.sekunder - mal) - Math.abs(y.sekunder - mal))[0]; if (b) valda.add(b); }
  t.mellanbilder = pass.filter(b => valda.has(b));
}
// (filmmodellen tar längden i hela sekunder: varje tagning fylls ut till nästa hela)
const hela_ = (t: Tagning) => Math.ceil(t.sekunder - 1e-9), krediterFor = (ts: Tagning[]) => prisPerSekund === null ? null : Math.round(ts.reduce((s, t) => s + hela_(t), 0) * prisPerSekund);
const summa = (slag: Slag) => tagningar.reduce((s, t) => s + t.per[slag], 0), spelatSek = tagningar.reduce((s, t) => s + t.sekunder, 0), betaldaSek = tagningar.reduce((s, t) => s + hela_(t), 0);
const avrunda = (x: number) => Math.round(x * 10) / 10;

const perSlag = new Map<string, {stadium: string; alla: number; filmade: number; aktuella: number; saknas: string[]}>();
for (const r of rorelser) for (const id of r.slag.length ? r.slag : ['(utanför schemat)']) { const p = perSlag.get(id) ?? {stadium: r.stadium, alla: 0, filmade: 0, aktuella: 0, saknas: []}; p.alla++; if (r.filmad) p.filmade++; else p.saknas.push(r.namn.replace(pre, '')); if (r.aktuell) p.aktuella++; perSlag.set(id, p); }
// Kommandot som spelar in tagningen, med korten som ett lager redan i dockans film (Jakob 2026-12-03 och 2026-12-05: ett
// kort som har landat försvinner när handen har nått nästa ankare, så att klippen aldrig har andras kort och ankarbilderna
// passar i varje ankare). --kort-kvar: korten ligger kvar tagningen ut och tas bort ur klippen efteråt
// (efterarbete/utan-liggande-kort.py), som i rundorna som har hans Bra.
const inspelning = (t: Tagning) => `node dockan/verktyg/titta.ts --docka ${docka} --sekvens ${t.sekvens.join(',')} --spela-in hela --bildtakt 24 --kamera ${kamera} --utseende nyckel --rygg rod --adress "${kortKvar ? '' : 'kortlager=1 '}slask=1"`;
const overGransen = perAnrop === null || prisPerSekund === null ? [] : tagningar.flatMap((t, i) => hela_(t) * prisPerSekund > perAnrop ? [i + 1] : []);
const svar = {person, kamera, docka, franNoll, hogstKort, filmankare: FILMANKARE, tak, kortlager: !kortKvar, grundklass, fps, andraKlasser: [...perKlass].filter(([k]) => k !== grundklass), rorelser: rorelser.length, filmade: rorelser.filter(r => r.filmad).length, aktuella: rorelser.filter(r => r.aktuell).length,
  perSlag: [...perSlag].map(([id, p]) => ({id, ...p})),
  betalt: {forsta: avrunda(betalt.forsta), valda: avrunda(betalt.valda), upprepning: avrunda(betalt.upprepning), utanfor: avrunda(betalt.utanfor),
    upprepat: [...upprepat].sort((a, b) => b[1].sekunder - a[1].sekunder).map(([steg, u]) => ({steg, antal: u.antal, sekunder: avrunda(u.sekunder)})), utanforSpelet: [...utanfor].sort((a, b) => b[1] - a[1]).map(([steg, s]) => ({steg, sekunder: avrunda(s)}))},
  spelet: {steg: alla.size, saknas: [...saknadeSteg].sort(), rorelser: behovs.size},
  tagningar: tagningar.map((t, i) => ({nr: i + 1, ...t, betaldaSekunder: hela_(t), krediter: krediterFor([t]), forstaBild: {ankare: t.fran, palagt: palagt(t, 'forsta')}, sistaBild: {ankare: t.till, palagt: palagt(t, 'sista')}, inspelning: inspelning(t)})),
  onadda: onadda.map(r => r.namn),
  ankarbilder: {finns: [...new Set(bilder.map(b => b.ankare))].sort(), iFilmankare, forGivar, saknas: saknadeBilder.map(b => `${b.ankare} (${b.vad})`), krediterPerBild: bildpris, krediter: saknadeBilder.length * bildpris},
  pris: {modell, upplosning: hojd, krediterPerSekund: prisPerSekund === null ? null : avrunda(prisPerSekund), efter: prisPerSekund === null ? null : prisord, perAnropUtanJa: perAnrop, perDygn, overGransen, sekunder: betaldaSek, nya: Math.round(summa('ny')), varianter: Math.round(summa('variant')), fornyar: Math.round(summa('fornyar')), upprepning: Math.round(summa('upprepning')),
    krediter: krediterFor(tagningar), perDel: DELAR.map(d => ({del: d, tagningar: tagningar.filter(t => t.del === d).length, sekunder: tagningar.filter(t => t.del === d).reduce((s, t) => s + hela_(t), 0), krediter: krediterFor(tagningar.filter(t => t.del === d))})).filter(d => d.tagningar)}};
if (somJson) console.log(JSON.stringify(svar, null, 1));
else {
  const s0 = (x: number) => `${Math.round(x)} s`, kort = (n: string) => n.replace(pre, ''), andel = (x: number, av: number) => `${Math.round(x / Math.max(1, av) * 100)} %`;
  console.log(`${person}, ${kamera}, dockan ${docka}. ${klipp.length ? `Grundklassen: ${grundklass}, ${fps.join(' och ')} bilder/s${svar.andraKlasser.length ? `; andra klasser: ${svar.andraKlasser.map(([k, n]) => `${k} (${n} klipp)`).join(', ')}` : '; inga klipp i någon annan klass'}.` : 'Inga klipp i registret.'}`);
  if (franNoll) console.log(`Räknat från noll: ingenting räknas som filmat. Dockan har ${rorelser.length} rörelser, samma för varje docka.`);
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
  console.log(`\n${franNoll ? 'SETET (allt spelet ber om, från noll)' : baraLuckor ? 'FÖRSLAG (bara det som saknas helt; --alla tar varje ofilmad rörelse)' : 'FÖRSLAG (alla ofilmade rörelser)'}: ${tagningar.length} tagningar mellan filmankarena ${FILMANKARE.join(', ')}, högst ${tak} s var${sagtTak || tak >= 28 ? '' : ' (det som ryms i fullmaktens gräns för ett anrop)'}: ${betaldaSek} s film.`);
  console.log(`  ${s0(summa('ny'))} är rörelserna som saknas, ${s0(summa('variant'))} väg över rörelser som aldrig är filmade (nya varianter), ${s0(summa('fornyar'))} väg som förnyar ett klipp gjort efter en äldre version, ${s0(summa('upprepning'))} ren upprepning (${andel(summa('upprepning'), spelatSek)}).`);
  console.log(prisPerSekund === null ? '  Inget pris: varken en rad i pristabellen för klassen eller filmer efter dockan i registret att räkna snittet ur.' : `  Ungefär ${svar.pris.krediter} krediter för filmerna med ${svar.pris.krediterPerSekund} krediter per sekund (${prisord})${saknadeBilder.length ? `, och ungefär ${saknadeBilder.length * bildpris} för de ${saknadeBilder.length} ankarbilder som saknas` : ''}.`);
  if (prisPerSekund !== null && perAnrop !== null) console.log(`  Fullmakten: ${overGransen.length ? `tagning ${overGransen.join(', ')} kostar mer än ${perAnrop} krediter och kräver ditt ja var för sig` : `varje tagning ryms i gränsen för ett anrop utan ditt ja (${perAnrop} krediter; den dyraste cirka ${Math.max(0, ...tagningar.map(t => krediterFor([t]) ?? 0))})`}${perDygn ? `; hela förslaget är ${Math.ceil((svar.pris.krediter ?? 0) / perDygn)} dygn av fullmaktens ${perDygn} per dygn, eller ett ja från dig` : ''}.`);
  const felaktiga = tagningar.filter(t => t.fel).length, skarv = Math.max(0, ...tagningar.map(t => t.skarvMm ?? 0));
  console.log(`  Prövade i dockans egen sekvens: ${tagningar.length - felaktiga} av ${tagningar.length} tagningar går ihop${felaktiga ? '' : `, största skarven ${skarv} mm`}.`);
  const tecken: Record<Slag, [string, string]> = {ny: ['', ''], variant: ['+', ''], fornyar: ['~', ''], upprepning: ['(', ')']};
  console.log(`  I listan: + ny variant på vägen, ~ förnyar ett äldre klipp, (inom parentes) ren upprepning.${kommandon ? '' : ' --kommandon skriver hela tagningen som kommandot som spelar in den.'}`);
  const DELORD: Record<Del, string> = {grund: 'Grundsetet', markerna: 'Markerna, för sig: stapeln står i bilden från första till sista rutan', insamlingen: 'Insamlingen, för sig: korten ligger på bordet i första bilden och i lådan i den sista', 'kort 6 och 7': 'Kort 6 och 7 på en plats, sist: de är sällsynta och kan vänta'};
  let forra: Del | null = null;
  tagningar.forEach((t, i) => {
    if (t.del !== forra) { const d = svar.pris.perDel.find(d => d.del === t.del)!; console.log(`  ${DELORD[t.del]} (${d.tagningar} ${d.tagningar === 1 ? 'tagning' : 'tagningar'}, ${d.sekunder} s${d.krediter === null ? '' : `, cirka ${d.krediter} krediter`}):`); forra = t.del; }
    console.log(`  ${String(i + 1).padStart(2)}. ${`${t.fran} → ${t.till}`.padEnd(11)} ${t.sekunder.toFixed(1).padStart(5)} s, ${String(t.nya).padStart(2)} nya, ${t.per.upprepning.toFixed(1).padStart(4)} s upprepning${kortKvar ? '' : `, ${String(t.mellanbilder.length).padStart(1)} mellanbilder`}: ${t.steg.slice(0, 5).map(s => `${tecken[s.slag][0]}${kort(s.namn)}${tecken[s.slag][1]}`).join(' → ')}${t.steg.length > 5 ? ` … (${t.steg.length} steg)` : ''}`);
    if (t.fel) console.log(`      GÅR INTE IHOP i dockans sekvens: ${t.fel}`);
    if (kommandon) console.log(`      ${inspelning(t)}`);
  });
  if (onadda.length) console.log(`  Går inte att nå från ett filmankare och tillbaka över dockans rörelser: ${onadda.map(r => kort(r.namn)).join(', ')}`);
  console.log(`  Korten: ${kortKvar ? 'i dockans film ligger varje kort kvar där det lades, tagningen ut (--kort-kvar), och tas bort ur klippen efteråt. En plats får sina kort i stigande ordning, och ingen kortplats två kort i samma tagning' : 'i dockans film är korten ett lager: ett kort som har landat försvinner när handen har nått nästa ankare, så att bordet är tomt i varje ankare och inget klipp har ett annat klipps kort. Vändningen börjar sin tagning, med dealerns dolda kort i första bilden'}.`);
  const finns = (b: Bildbehov) => b.finns.length ? 'finns' : 'SAKNAS', lagg = tagningar.flatMap((t, i) => (['forsta', 'sista'] as const).flatMap(vid => { const p = palagt(t, vid); return p ? [{nr: i + 1, vid, p}] : []; }));
  console.log(`\nANKARBILDER (bilden av personen i ett ankare, en gång per person och kamera, cirka ${bildpris} krediter styck). Standarden är ${standardbilder.length} bilder: ${standardbilder.length - saknadeBilder.length} finns, ${saknadeBilder.length} saknas${saknadeBilder.length ? ` (cirka ${saknadeBilder.length * bildpris} krediter)` : ''}.`);
  console.log(`  I filmankarena, tomt bord: ${iFilmankare.map(b => `${b.ankare}${b.tagningar.length ? ` (tagning ${b.tagningar.join(', ')})` : ''} ${finns(b)}`).join('; ')}.`);
  console.log('    Bilden är första och sista bild i tagningarna som börjar eller slutar där. Ur samma bilder görs varianter senare, utan dockans film: en slinga i ankaret, eller vägen mellan två av dem.');
  console.log(`  För en ny variant av en giv senare: ${forGivar.map(b => `${b.vad} ${finns(b)}`).join(', ')}.`);
  if (lagg.length) { const per = new Map<string, number[]>(); for (const l of lagg) per.set(`${l.p} i ${l.vid === 'forsta' ? 'första' : 'sista'} bilden`, [...(per.get(`${l.p} i ${l.vid === 'forsta' ? 'första' : 'sista'} bilden`) ?? []), l.nr]);
    console.log(`  Läggs på ankarbilden ur dockans ruta, utan kostnad: ${[...per].map(([vad, nr]) => `${vad} (tagning ${nr.join(', ')})`).join('; ')}.`); }
  const medMellan = tagningar.filter(t => t.ankarpass);
  if (medMellan.length) console.log(`  Som mellanbilder genom tagningarna (filmmodellen tar högst ${HOGST_MELLAN}, i ordning): ${medMellan.reduce((n, t) => n + t.mellanbilder.length, 0)} av ${medMellan.reduce((n, t) => n + t.ankarpass, 0)} ställen där handen står i ett ankare med en bild i standarden${medMellan.some(t => t.ankarpass > HOGST_MELLAN) ? `; tagning ${tagningar.flatMap((t, i) => t.ankarpass > HOGST_MELLAN ? [i + 1] : []).join(', ')} går genom fler än ${HOGST_MELLAN} och får dem jämnt spridda` : ''}.`);
}
