// Täckningen: vilka av dockans rörelser en person har på film, i en och samma grundklass, och ett förslag på hur de som
// saknas filmas i så få tagningar som möjligt utan att ta om det som finns (Jakob 2026-12-03: "få in just alla rörelser som
// finns och som kan ske ... en grundbelysning/kvalitet på film/format som ska hållas ... inte massor av serier av olika
// rörelser som redan tagits").
//
//   node filmen/tackning.ts <person> <kamera> [--sekunder 28] [--json]
//
// - Rörelserna är dockans egna filer (dockan/rorelser/lyft-<docka>-*.json): var och en går från ett ankare till ett ankare
//   och har en längd. Schemat (dockan/rorelsekatalog.json) säger vilken rörelse och vilket stadium filen hör till.
// - Grundklassen är klassen de flesta av personens klipp har (modell och upplösning, lagret/filmregister.ts klassAv). En
//   rörelse räknas som filmad när ett klipp i grundklassen, som inte är bortvalt, är gjort efter den; "aktuell" när klippet
//   är gjort efter rörelsens version i dag.
// - Förslaget: tagningar som börjar och slutar i vilan A1, så att varje film ligger mellan samma två ankarbilder, och som går
//   genom så många ofilmade rörelser som ryms (--sekunder per film). En redan filmad rörelse tas bara med som väg mellan två
//   ofilmade, den kortaste; hur många sekunder av varje tagning som är sådan väg sägs. Ordningen följer ankarena: en rörelse
//   börjar där den förra slutade (handbytet och dealerns första kort per källa). Förslaget prövar inte skarvarna: det gör
//   dockans egen sekvens (dockan/editor/rorelse.ts) när tagningen spelas in.
// - Ankarbilderna: vilka ankare personen har en bild av, och vilka ankare tagningarna skärs i. En film som börjar och slutar
//   i ett ankare med bild kan också beställas ur enbart bilderna.
// Läser bara. Lägger inga anrop.
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {egetAv, lasFilmregister, lasKatalog, type Ankarbild, type KlippNu, type Original} from '../lagret/filmregister.ts';

const arg = process.argv.slice(2), ord = arg.filter((a, i) => !a.startsWith('--') && arg[i - 1] !== '--sekunder');
const [person, kamera] = ord, tak = Number(arg[arg.indexOf('--sekunder') + 1] || 28) || 28, somJson = arg.includes('--json');
if (!person || !kamera) throw Error('node filmen/tackning.ts <person> <kamera> [--sekunder 28] [--json]');
const rot = process.cwd(), reg = await lasFilmregister(person, kamera, rot), katalog = await lasKatalog(rot);
const klipp = reg.rader.filter((r): r is KlippNu => r.slag === 'klipp'), original = reg.rader.filter((r): r is Original => r.slag === 'original'), bilder = reg.rader.filter((r): r is Ankarbild => r.slag === 'ankarbild');
const docka = /^lyft-([a-z0-9]+)-/.exec(klipp.find(k => k.rorelse)?.rorelse ?? '')?.[1];
if (!docka) throw Error(`${person} har inga klipp gjorda efter en dockas rörelse.`);

// ---- grundklassen --------------------------------------------------------------------------------------------------
const perKlass = new Map<string, number>(); for (const k of klipp) perKlass.set(k.klass ?? 'okänd', (perKlass.get(k.klass ?? 'okänd') ?? 0) + 1);
const grundklass = [...perKlass].sort((a, b) => b[1] - a[1])[0][0], fps = [...new Set(original.map(o => o.fps))];
const iGrund = klipp.filter(k => (k.klass ?? 'okänd') === grundklass && k.val !== 'bort');
const filmad = new Map<string, {aktuell: boolean}>(); for (const k of iGrund) if (k.rorelse) filmad.set(k.rorelse, {aktuell: (filmad.get(k.rorelse)?.aktuell ?? false) || k.aktuell});

// ---- dockans rörelser ----------------------------------------------------------------------------------------------
type Rorelse = {namn: string; fran: string; till: string; sekunder: number; slag: string[]; stadium: string; filmad: boolean; aktuell: boolean};
const mapp = path.join(rot, 'dockan/rorelser'), pre = `lyft-${docka}-`;
const slagAv = new Map<string, {id: string; stadium: string}[]>();
const hela = JSON.parse(await readFile(path.join(rot, 'dockan/rorelsekatalog.json'), 'utf8')) as {rorelser: {id: string; stadium: string; lyfta?: string[]}[]};
for (const r of hela.rorelser) for (const f of r.lyfta ?? []) slagAv.set(f, [...(slagAv.get(f) ?? []), {id: r.id, stadium: r.stadium}]);
/** Ankaret som nod: handbytet och dealerns första kort är ett per källa (två klipp går bara ihop där från samma källa). */
const nod = (ankare: string, namn: string) => /^(?:A2M|A3DC1)$/.test(ankare) ? `${ankare}:${/(danilo|frasse)/.exec(namn)?.[1] ?? ''}` : ankare;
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
// En giv och handen hem ligger i samma fil; vägarna hem (svansarna) börjar vid kortet. Given spelad fram till kortet är därför
// en väg till kortets ankare (dockans sekvens lämnar given i svansens ruta), ungefär sex tiondelar av filen. Den räknas inte
// som en rörelse för sig, bara som väg, och den finns vare sig given är filmad eller ska filmas i samma plan.
const tillKortet: Rorelse[] = rorelser.filter(r => r.slag.some(s => /^GIV-/.test(s)) && kortankare(r.namn) && r.till !== kortankare(r.namn))
  .map(r => ({...r, namn: `${r.namn} fram till kortet`, till: kortankare(r.namn)!, sekunder: r.sekunder * 0.6, filmad: true}));
const ofilmade = rorelser.filter(r => !r.filmad);

// ---- det spelet behöver ---------------------------------------------------------------------------------------------
// Stegen spelets ordnare kan be om (filmen/spelordnare.ts): vilorna, vägarna mellan vila, sko och handbyte, varje kort till
// sin plats och handen hem till skon därifrån, dealerns kort, vändningen, pekningen, markerna och insamlingen. Ett steg är
// täckt när någon filmad rörelse går det, från vilken källa som helst; en rörelse som bara är den andra källans sätt att göra
// ett täckt steg, eller som spelet aldrig ber om (rätta till kortet, handen direkt hem till vilan eller till nästa kort),
// är en variant. För varje steg som saknas helt väljs en rörelse: den som täcker flest saknade steg, annars den kortaste.
const SPELETS = new Set(['VILA-GRUND', 'INSATS-VILA', 'BYT-VILA', 'SVEP', 'TILL-SKON', 'TILL-VILAN', 'SKON-TILL-BYTET', 'GIV-KORT-1', 'GIV-KORT-2', 'GIV-FRAN-BYTET', 'GIV-EGET', 'HEM-TILL-SKON', 'VAND-EGET', 'PEKA', 'MARKER-UT', 'MARKER-IN', 'KORT-IN']);
const utanKalla = (a: string) => a.replace(/:.*$/, '');
/** Stegen en rörelse går, som nycklar: ankarena utan källa, och för ett steg i ett och samma ankare vad det är (pekningen på plats 4, dealerns kort 3). */
function stegAv(r: Rorelse): string[] {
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
const tackta = new Set(iGrund.flatMap(stegAvKlipp)), alla = new Set(rorelser.flatMap(stegAv));
const saknadeSteg = new Set([...alla].filter(s => !tackta.has(s))), behovs = new Set<Rorelse>();
for (const kvarSteg = new Set(saknadeSteg); kvarSteg.size;) {
  const basta = rorelser.map(r => ({r, n: stegAv(r).filter(s => kvarSteg.has(s)).length})).filter(x => x.n).sort((x, y) => y.n - x.n || x.r.sekunder - y.r.sekunder)[0];
  if (!basta) break;
  behovs.add(basta.r); for (const s of stegAv(basta.r)) kvarSteg.delete(s);
}
const baraLuckor = !arg.includes('--alla');

// ---- förslaget: tagningar från A1 till A1 genom de ofilmade -----------------------------------------------------------
const ut = new Map<string, Rorelse[]>(); for (const r of [...rorelser, ...tillKortet]) ut.set(r.fran, [...(ut.get(r.fran) ?? []), r]);
/** Den kortaste vägen över redan filmade rörelser från ett ankare till ett där villkoret håller (också ankaret självt), eller null. */
function vag(fran: string, mal: (a: string) => boolean): Rorelse[] | null {
  const basta = new Map<string, {s: number; via: Rorelse[]}>([[fran, {s: 0, via: []}]]), klara = new Set<string>();
  for (;;) { let nu: string | null = null; for (const [a, t] of basta) if (!klara.has(a) && (nu === null || t.s < basta.get(nu)!.s)) nu = a;
    if (nu === null) return null; if (mal(nu)) return basta.get(nu)!.via; klara.add(nu);
    for (const r of ut.get(nu) ?? []) { if (!r.filmad || r.fran === r.till) continue; const s = basta.get(nu)!.s + r.sekunder, har = basta.get(r.till); if (!har || s < har.s) basta.set(r.till, {s, via: [...basta.get(nu)!.via, r]}); } }
}
type Tagning = {steg: {namn: string; fran: string; till: string; sekunder: number; ny: boolean}[]; sekunder: number; nya: number; vagSekunder: number};
const kvar = new Set(baraLuckor ? behovs : ofilmade), tagningar: Tagning[] = [], onadda: Rorelse[] = [];
const hem = (a: string) => vag(a, x => x === 'A1'), langd = (v: Rorelse[]) => v.reduce((s, r) => s + r.sekunder, 0);
while (kvar.size) {
  const t: Tagning = {steg: [], sekunder: 0, nya: 0, vagSekunder: 0}; let har = 'A1';
  const lagg = (r: Rorelse, ny: boolean) => { t.steg.push({namn: r.namn, fran: r.fran, till: r.till, sekunder: r.sekunder, ny}); t.sekunder += r.sekunder; if (ny) { t.nya++; kvar.delete(r); } else t.vagSekunder += r.sekunder; har = r.till; };
  for (;;) {
    // (nästa ofilmade: en som börjar här, annars den närmaste över filmade rörelser; bara om den och vägen hem ryms)
    const finnsHar = (a: string) => (ut.get(a) ?? []).some(r => kvar.has(r)), dit = vag(har, finnsHar);
    if (!dit) break;
    const fran = dit.length ? dit.at(-1)!.till : har, nasta = (ut.get(fran) ?? []).filter(r => kvar.has(r)).sort((a, b) => Number(b.fran === b.till) - Number(a.fran === a.till) || a.sekunder - b.sekunder)[0];
    const hemat = nasta.fran === nasta.till ? hem(fran) : hem(nasta.till);
    if (!hemat) { kvar.delete(nasta); onadda.push(nasta); continue; }
    if (t.steg.length && t.sekunder + langd(dit) + nasta.sekunder + langd(hemat) > tak) break;
    for (const r of dit) lagg(r, false); lagg(nasta, true);
  }
  if (!t.nya) { for (const r of kvar) onadda.push(r); kvar.clear(); break; }
  for (const r of hem(har) ?? []) lagg(r, false);
  tagningar.push(t);
}

// ---- ankarbilderna och priset ---------------------------------------------------------------------------------------
const harBild = new Set(bilder.map(b => b.ankare)), skars = new Set(tagningar.flatMap(t => t.steg.flatMap(s => [s.fran, s.till])).map(a => a.replace(/:.*$/, '')));
const dockstyrda = original.filter(o => o.styrd !== 'ankarbilder'), sek = (o: Original) => { const egna = klipp.filter(k => k.original === o.id); return egna.length ? (Math.max(...egna.map(k => k.rutor[1])) + 1) / o.fps : 0; };
const prisPerSekund = dockstyrda.reduce((s, o) => s + o.krediter, 0) / Math.max(1, dockstyrda.reduce((s, o) => s + sek(o), 0));
const nyaSek = tagningar.reduce((s, t) => s + t.sekunder, 0), vagSek = tagningar.reduce((s, t) => s + t.vagSekunder, 0);

const perSlag = new Map<string, {stadium: string; alla: number; filmade: number; aktuella: number; saknas: string[]}>();
for (const r of rorelser) for (const id of r.slag.length ? r.slag : ['(utanför schemat)']) { const p = perSlag.get(id) ?? {stadium: r.stadium, alla: 0, filmade: 0, aktuella: 0, saknas: []}; p.alla++; if (r.filmad) p.filmade++; else p.saknas.push(r.namn.replace(pre, '')); if (r.aktuell) p.aktuella++; perSlag.set(id, p); }
const svar = {person, kamera, docka, grundklass, fps, andraKlasser: [...perKlass].filter(([k]) => k !== grundklass), rorelser: rorelser.length, filmade: rorelser.filter(r => r.filmad).length, aktuella: rorelser.filter(r => r.aktuell).length,
  perSlag: [...perSlag].map(([id, p]) => ({id, ...p})), tagningar, onadda: onadda.map(r => r.namn), ankarbilder: {finns: [...harBild].sort(), tagningarnaSkarsI: [...skars].sort(), saknas: [...skars].filter(a => !harBild.has(a)).sort()},
  pris: {krediterPerSekund: Math.round(prisPerSekund * 10) / 10, sekunder: Math.round(nyaSek), varavVag: Math.round(vagSek), krediter: Math.round(nyaSek * prisPerSekund)}};
if (somJson) console.log(JSON.stringify(svar, null, 1));
else {
  console.log(`${person}, ${kamera}, dockan ${docka}. Grundklassen: ${grundklass}, ${fps.join(' och ')} bilder/s${svar.andraKlasser.length ? `; andra klasser: ${svar.andraKlasser.map(([k, n]) => `${k} (${n} klipp)`).join(', ')}` : '; inga klipp i någon annan klass'}.`);
  console.log(`Dockan har ${rorelser.length} rörelser. Filmade i grundklassen: ${svar.filmade} (${svar.aktuella} efter rörelsens version i dag). Inte filmade: ${ofilmade.length}.\n`);
  console.log('PER RÖRELSE I SCHEMAT (filmade av alla):');
  for (const s of svar.perSlag.sort((a, b) => katalog.stadier.indexOf(a.stadium) - katalog.stadier.indexOf(b.stadium))) console.log(`  ${s.filmade === s.alla ? '✓' : s.filmade ? '·' : '✗'} ${s.stadium.padEnd(14)} ${s.id.padEnd(16)} ${String(s.filmade).padStart(3)} av ${String(s.alla).padStart(3)}${s.saknas.length ? `   saknas: ${s.saknas.slice(0, 6).join(', ')}${s.saknas.length > 6 ? ` … (${s.saknas.length})` : ''}` : ''}`);
  console.log(`\nSPELETS STEG: ${alla.size} steg som spelet kan be om finns som rörelse hos dockan; ${alla.size - saknadeSteg.size} har film, ${saknadeSteg.size} saknar helt. ${behovs.size} rörelser täcker dem (${Math.round([...behovs].reduce((s, r) => s + r.sekunder, 0))} s); de övriga ${ofilmade.length - behovs.size} ofilmade är varianter.`);
  console.log(`  Saknas: ${[...saknadeSteg].sort().join(', ')}`);
  console.log(`\nFÖRSLAG${baraLuckor ? ' (bara det som saknas helt; --alla tar varje ofilmad rörelse)' : ' (alla ofilmade rörelser)'}: ${tagningar.length} tagningar från vilan till vilan, högst ${tak} s var: ${Math.round(nyaSek)} s film, varav ${Math.round(vagSek)} s är redan filmad väg mellan de nya (${Math.round(vagSek / Math.max(1, nyaSek) * 100)} %).`);
  console.log(`  Ungefär ${svar.pris.krediter} krediter med ${svar.pris.krediterPerSekund} krediter per sekund (snittet för personens filmer efter dockan i registret).`);
  tagningar.forEach((t, i) => console.log(`  ${String(i + 1).padStart(2)}. ${t.sekunder.toFixed(1).padStart(5)} s, ${String(t.nya).padStart(2)} nya, ${t.vagSekunder.toFixed(1).padStart(4)} s väg: ${t.steg.slice(0, 5).map(s => `${s.ny ? '' : '('}${s.namn.replace(pre, '')}${s.ny ? '' : ')'}`).join(' → ')}${t.steg.length > 5 ? ` … (${t.steg.length} steg)` : ''}`));
  if (onadda.length) console.log(`  Går inte att nå från vilan och hem över dockans rörelser: ${onadda.map(r => r.namn.replace(pre, '')).join(', ')}`);
  console.log(`\nANKARBILDER: finns för ${svar.ankarbilder.finns.join(', ') || 'inget ankare'}. Tagningarna skärs i ${skars.size} ankare; bild saknas för ${svar.ankarbilder.saknas.length}${svar.ankarbilder.saknas.length ? `: ${svar.ankarbilder.saknas.slice(0, 12).join(', ')}${svar.ankarbilder.saknas.length > 12 ? ' …' : ''}` : ''}.`);
}
