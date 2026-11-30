// Kroppsprovet: håller rörelserna för en annan kropp än grunddockans? (Jakob 2026-11-30: "Tänk om nästa person är
// tjock/smal/lång/kort/kvinna".) En persondocka är grunddockan skalad efter en persons mått, och den ärver alla rörelser:
// här görs hela samlingen för ett antal påhittade kroppar i ytterkanterna av vad en vuxen har (KROPPAR, GRANSER), i en
// egen mapp i slasken, och varje rörelse prövas ruta för ruta mot kroppen. Inget skrivs i dockan/rorelser/ eller i
// dockan/kropp/persondockor.ts. Samma prövning körs på en riktig persons docka (--docka), och personen/ny_dealer.py steg 4
// stannar på dess hårda fel.
//
//   node dockan/verktyg/kropp-prov.ts                         alla ytterkantskroppar och grunddockans mått som jämförelse (cirka en minut per kropp)
//   node dockan/verktyg/kropp-prov.ts --kropp korta-armar,liten   bara de kropparna (namnen i KROPPAR)
//   node dockan/verktyg/kropp-prov.ts --docka viktor          en docka som finns (dockan/kropp/doll.ts LIVE_DOLLS): hennes rörelser i dockan/rorelser/, som de är
//        [--ut <mapp>]    var de påhittade kropparnas rörelser läggs (förval slask/dockan/kropp-prov/; prövade rörelser ligger kvar där)
//        [--json]         svaret som JSON i stället för text
//        [--alla-rader]   varje rörelse med fel, inte bara de värsta per slag
//   Slutkoden är 1 när någon kropp har ett hårt fel.
//
// VAD PROVET FÄLLER, per kropp och rörelse, i vanliga ord (FEL nedan har talen):
//   armbågen hoppar          armbågen flyttar sig på en ruta mycket längre än både handen och axeln gör          HÅRT
//   handen når inte           handleden ligger längre från axeln än armen är lång, eller kortet landar inte på sin plats  HÅRT
//   armen går in i bålen      armbågen eller underarmen går in i den ritade bålen
//   handleden är knäckt       handen står mer än 50 grader från underarmens linje (modellens hand kan inte ritas så)
//   armen är fullt utsträckt  armen är rak (över 99 % av sin längd): handen når, men bara med låst armbåge
// De hårda felen är de som syns som ett fel i en film och som ingen filmmodell rättar: de stoppar en ny dealer före
// dockfilmen. De andra sägs, och jämförs med grunddockans egna tal: också hon har dem (STATUS.md).
// Bålen här är den ritade (lyft-till-docka.ts iBalen), inte modellens hud: för en docka med en modell mäter editorn
// också på huden (titta.ts --kor "window.editor.granskaGrund()").
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {dot, length, sub, unit, type Vec3} from '../../standarden/space.ts';
import {GRUND, LIVE_DOLLS, persondocka, type Doll} from '../kropp/doll.ts';
import {DATA, iBalen, korSamling, type Frame} from './lyft-till-docka.ts';

const CASINO = fileURLToPath(new URL('../../', import.meta.url));

// ---- kropparna ------------------------------------------------------------------------------------------------------
/** En kropps mått som dockan har dem (dockan/kropp/doll.ts): axellederna isär, överarm, underarm, bålen från höftled till axlarnas mitt, och huvudets radie; meter. */
export type Kroppsmatt = {shouldersApart: number; upperArm: number; forearm: number; trunk: number; headRadius: number};
/**
 * Gränserna för en vuxen kropp, i dockans egna mått: [minst, mest]. Satta efter mätserier av vuxna (USA:s armés
 * ANSUR II, från kvinnornas 5:e percentil till männens 95:e), räknade om till dockans leder med grunddockans egna
 * förhållanden, och vidgade så att de dockor som finns ryms:
 * - axellederna isär: bredden mellan skulderhöjderna är 33–45 cm; dockans axelleder sitter innanför dem, cirka 0,8 av
 *   den bredden (grunddockan 33,0 cm). Viktors mätta 38,9 cm är redan över männens 95:e percentil räknat så, så gränsen
 *   är satt till 41.
 * - överarmen: skulderhöjd till armbåge är 28–37 cm; dockans led till led är cirka 0,8 av det (grunddockan 27,0).
 * - underarmen: armbåge till handled är 22–29 cm, och dockans mäts likadant (grunddockan 26,1).
 * - bålen: höftled till axlar följer kroppslängden, 152–187 cm mot grunddockans cirka 176 (43,3 cm), med lite till för
 *   en lång bål.
 * - huvudet: grunddockan 10,5 cm, Camila 11,1, Viktor 11,8.
 * Mätseriernas tal är tagna ur minnet och inte slagna upp på nytt: de är till för att sätta ytterkanter, inte för att
 * mäta en person. Axlarnas höjd över filten är densamma för alla dockor (de sitter där grunddockan sitter), så en kort
 * eller lång kropp skiljer här i bålen, armarna och axlarna, inte i hur högt den står vid bordet.
 */
export const GRANSER: Record<keyof Kroppsmatt, [number, number]> = {shouldersApart: [0.28, 0.41], upperArm: [0.23, 0.30], forearm: [0.22, 0.295], trunk: [0.37, 0.49], headRadius: [0.095, 0.12]};
const G: Kroppsmatt = {shouldersApart: GRUND.place.shouldersApart, upperArm: GRUND.upperArm, forearm: GRUND.forearm, trunk: GRUND.place.trunk, headRadius: GRUND.place.headRadius};
const lo = (k: keyof Kroppsmatt) => GRANSER[k][0], hi = (k: keyof Kroppsmatt) => GRANSER[k][1];
/**
 * Ytterkantskropparna: grunddockans mått med ett mått i taget i sin ytterkant, och de två där allt är litet eller allt
 * stort. `grundens-matt` är grunddockans egna mått genom samma väg, som jämförelse.
 */
export const KROPPAR: Record<string, {ord: string; matt: Kroppsmatt}> = {
  'grundens-matt': {ord: 'grunddockans egna mått', matt: G},
  'kort-bal': {ord: 'kort bål', matt: {...G, trunk: lo('trunk')}},
  'lang-bal': {ord: 'lång bål', matt: {...G, trunk: hi('trunk')}},
  'smala-axlar': {ord: 'smala axlar', matt: {...G, shouldersApart: lo('shouldersApart')}},
  'breda-axlar': {ord: 'breda axlar', matt: {...G, shouldersApart: hi('shouldersApart')}},
  'korta-armar': {ord: 'korta armar', matt: {...G, upperArm: lo('upperArm'), forearm: lo('forearm')}},
  'langa-armar': {ord: 'långa armar', matt: {...G, upperArm: hi('upperArm'), forearm: hi('forearm')}},
  'litet-huvud': {ord: 'litet huvud', matt: {...G, headRadius: lo('headRadius')}},
  'stort-huvud': {ord: 'stort huvud', matt: {...G, headRadius: hi('headRadius')}},
  liten: {ord: 'liten kropp: allt i sin nedre kant', matt: {shouldersApart: lo('shouldersApart'), upperArm: lo('upperArm'), forearm: lo('forearm'), trunk: lo('trunk'), headRadius: lo('headRadius')}},
  stor: {ord: 'stor kropp: allt i sin övre kant', matt: {shouldersApart: hi('shouldersApart'), upperArm: hi('upperArm'), forearm: hi('forearm'), trunk: hi('trunk'), headRadius: hi('headRadius')}},
};
/** En påhittad kropp som en docka vid bordet: grunddockan med de måtten, huvudet flyttat med sin storlek, händerna grunddockans. Rent: inget skrivs. */
export function kroppAv(namn: string, m: Kroppsmatt): Doll {
  const k = m.headRadius / GRUND.place.headRadius, h = GRUND.place.head;
  return persondocka(namn, {person: 'påhittad', model: 'ingen modell', shouldersApart: m.shouldersApart, head: [h[0], Math.round(h[1] * k * 10000) / 10000, Math.round(h[2] * k * 10000) / 10000], headRadius: m.headRadius,
    upperArm: m.upperArm, forearm: m.forearm, trunk: m.trunk, neck: GRUND.place.neck, hand: GRUND.hand!, about: {all: `påhittad kropp för kroppsprovet (dockan/verktyg/kropp-prov.ts): ${namn}`}});
}
const mattAv = (d: Doll): Kroppsmatt => ({shouldersApart: d.place.shouldersApart, upperArm: d.upperArm, forearm: d.forearm, trunk: d.place.trunk, headRadius: d.place.headRadius});
/** Vilka av en dockas mått som ligger utanför gränserna, i ord. */
export function utanfor(d: Doll): string[] {
  const ORD: Record<keyof Kroppsmatt, string> = {shouldersApart: 'axlarna', upperArm: 'överarmen', forearm: 'underarmen', trunk: 'bålen', headRadius: 'huvudet'}, m = mattAv(d), cm = (x: number) => (x * 100).toFixed(1).replace('.', ',');
  return (Object.keys(GRANSER) as (keyof Kroppsmatt)[]).filter(k => m[k] < lo(k) - 0.0005 || m[k] > hi(k) + 0.0005).map(k => `${ORD[k]} ${cm(m[k])} cm (provet är gjort för ${cm(lo(k))}–${cm(hi(k))})`);
}

// ---- räkningen ------------------------------------------------------------------------------------------------------
/**
 * Talen provet fäller på. hopp: så mycket längre än handleden och axeln flyttar armbågen sig på en ruta (meter). nar: så
 * nära armens fulla längd räknas handleden som utom räckhåll (meter; bygget håller armen 3 mm kortare än benen), och så
 * långt från sitt mål får kortet landa (millimeter). balen: så djupt går armbågen eller underarmen in i den ritade bålen
 * (meter; överarmens två övre tredjedelar prövas inte, de ligger an mot bålens sida). knackt: grader mellan handen och
 * underarmens linje (modellen ritar en hand högst 50 grader ut). strackt: andelen av armens längd där armen räknas som rak.
 */
export const FEL = {hopp: 0.03, nar: 0.002, landar: 3, balen: 0.01, armTjocklek: 0.85, knackt: 50.5, strackt: 0.99};
export type Slag = 'armbagen-hoppar' | 'handen-nar-inte' | 'armen-i-balen' | 'handleden-knackt' | 'armen-utstrackt';
/** De hårda felen: de stoppar en ny dealer före dockfilmen (personen/ny_dealer.py steg 4). */
export const HARDA: readonly Slag[] = ['armbagen-hoppar', 'handen-nar-inte'];
export const SLAGEN: Record<Slag, string> = {'armbagen-hoppar': 'armbågen hoppar', 'handen-nar-inte': 'handen når inte dit den ska', 'armen-i-balen': 'armen går in i bålen', 'handleden-knackt': 'handleden är knäckt', 'armen-utstrackt': 'armen är fullt utsträckt'};
/** Ett fynd i en rörelse: slaget, armen, i hur många rutor, det värsta talet och rutan det står i, och samma sak i ord. */
export type Fynd = {slag: Slag; hard: boolean; arm: 'höger' | 'vänster'; rutor: number; varst: number; vid: number; ord: string};
/** En rörelse som provet läser den: rutorna, höften, och (i en giv) var kortet landade mot sitt mål. */
export type Provad = {frames: Frame[]; hip: Vec3; made?: {chosen?: {landning?: {franMaletMm: number} | null} | null} | null};
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cm = (m: number) => (Math.round(m * 1000) / 10).toString().replace('.', ',');

/** Hur djupt armbågen och underarmen (och överarmens nedre tredjedel) går in i den ritade bålen i en ruta (meter; under 0 fritt). */
export function armbagenIBalen(f: Frame, hip: Vec3, s: 'R' | 'L', doll: Doll): number {
  const l = f[s], S = doll.shape, tj = (r: [number, number], k: number) => (r[0] + (r[1] - r[0]) * k) * FEL.armTjocklek; let djup = -Infinity;
  for (let i = 0; i <= 6; i++) { const k = 2 / 3 + i / 18; djup = Math.max(djup, iBalen(f.R.s, f.L.s, hip, lerp(l.s, l.e, k), tj(S.upperArmRadius, k), doll)); }
  for (let i = 0; i <= 12; i++) { const k = i / 12; djup = Math.max(djup, iBalen(f.R.s, f.L.s, hip, lerp(l.e, l.w, k), tj(S.forearmRadius, k), doll)); }
  return djup;
}
/** En rörelse prövad mot kroppen, ruta för ruta: fynden per slag och arm (FEL), i vanliga ord. Ren: läser bara rutorna. */
export function provaRorelse(m: Provad, doll: Doll): Fynd[] {
  const L = doll.upperArm + doll.forearm, ut: Fynd[] = [];
  for (const [s, arm] of [['R', 'höger'], ['L', 'vänster']] as const) {
    const sam: Record<Slag, {rutor: number; varst: number; vid: number}> = Object.fromEntries((Object.keys(SLAGEN) as Slag[]).map(k => [k, {rutor: 0, varst: 0, vid: 0}])) as Record<Slag, {rutor: number; varst: number; vid: number}>;
    const not = (k: Slag, by: number, t: number) => { const x = sam[k]; x.rutor++; if (by > x.varst) { x.varst = by; x.vid = t; } };
    m.frames.forEach((f, t) => { const l = f[s], d = length(sub(l.w, l.s));
      if (d > L - FEL.nar) not('handen-nar-inte', d - L, t); else if (d > L * FEL.strackt) not('armen-utstrackt', d / L, t);
      const v = Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(l.w, l.e)), unit(sub(l.p[9], l.p[0])))))) * 180 / Math.PI; if (v > FEL.knackt) not('handleden-knackt', v, t);
      const djup = armbagenIBalen(f, m.hip, s, doll); if (djup > FEL.balen) not('armen-i-balen', djup, t);
      if (t) { const y = m.frames[t - 1][s], over = length(sub(l.e, y.e)) - Math.max(length(sub(l.w, y.w)), length(sub(l.s, y.s))); if (over > FEL.hopp) not('armbagen-hoppar', length(sub(l.e, y.e)), t); } });
    const ord: Record<Slag, (x: {rutor: number; varst: number; vid: number}) => string> = {
      'armbagen-hoppar': x => `${arm} armbåge hoppar ${cm(x.varst)} cm på en ruta medan handen och axeln nästan står still (ruta ${x.vid}${x.rutor > 1 ? `, och ${x.rutor - 1} till` : ''})`,
      'handen-nar-inte': x => `${arm} hand når inte: armen är ${cm(Math.max(0, x.varst))} cm för kort som mest (${x.rutor} rutor, värst ruta ${x.vid})`,
      'armen-i-balen': x => `${arm} arm går ${cm(x.varst)} cm in i bålen (${x.rutor} rutor, värst ruta ${x.vid})`,
      'handleden-knackt': x => `${arm} handled är knäckt, ${Math.round(x.varst)}° från underarmens linje (${x.rutor} rutor, värst ruta ${x.vid})`,
      'armen-utstrackt': x => `${arm} arm är fullt utsträckt, rak, i ${x.rutor} rutor`};
    for (const k of Object.keys(SLAGEN) as Slag[]) if (sam[k].rutor) ut.push({slag: k, hard: HARDA.includes(k), arm, ...sam[k], varst: Math.round(sam[k].varst * 10000) / 10000, ord: ord[k](sam[k])});
  }
  // (kortet som inte landar på sitt mål: handen kom inte dit; bygget siktar annars om tills det ligger rätt)
  const fran = m.made?.chosen?.landning?.franMaletMm ?? 0;
  if (fran > FEL.landar) ut.push({slag: 'handen-nar-inte', hard: true, arm: 'höger', rutor: 1, varst: fran / 1000, vid: m.frames.length - 1, ord: `kortet landar ${Math.round(fran)} mm från sitt mål: höger hand når inte dit`});
  return ut;
}

/** En kropps hela samling prövad: varje rörelse med sina fynd, summan per slag, och givarna till första kortet på plats 1–7 från standardgiven var för sig (når den dit?). */
export type Kroppssvar = {kropp: string; ord: string; matt: Kroppsmatt; utanforGranserna: string[]; rorelser: number; rutor: number;
  summa: Record<Slag, {rorelser: number; rutor: number; varst: number; varstI: string}>; harda: {rorelse: string; ord: string}[];
  platser: Record<string, {rorelse: string; nar: boolean; utstracktRutor: number; balenLutarGrader: number | null; fel: string[]}>; fynd: {rorelse: string; fynd: Fynd[]}[]};
export function provaSamling(dir: string, doll: Doll, ord = ''): Kroppssvar {
  const namn = doll.name, filer = readdirSync(dir).filter(f => new RegExp(`^lyft-${namn}-.*\\.json$`).test(f)).sort();
  if (!filer.length) throw Error(`${dir} har inga rörelser för ${namn} (lyft-${namn}-*.json).`);
  const summa = Object.fromEntries((Object.keys(SLAGEN) as Slag[]).map(k => [k, {rorelser: 0, rutor: 0, varst: 0, varstI: ''}])) as Kroppssvar['summa'];
  const fynd: Kroppssvar['fynd'] = [], harda: Kroppssvar['harda'] = [], platser: Kroppssvar['platser'] = {}; let rutor = 0;
  const forval = (() => { try { return (JSON.parse(readFileSync(path.join(dir, `samling-${namn}.json`), 'utf8')) as {forval: Record<string, string>}).forval; } catch { return {} as Record<string, string>; } })();
  for (const f of filer) {
    const m = JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as Provad & {made?: {chosen?: {lutGrader?: number}}}, r = f.replace(/\.json$/, ''), x = provaRorelse(m, doll); rutor += m.frames.length;
    if (x.length) fynd.push({rorelse: r, fynd: x});
    // (ett slag räknas en gång per rörelse, också när båda armarna har det)
    for (const slag of new Set(x.map(y => y.slag))) { const s = summa[slag]; s.rorelser++; for (const y of x.filter(z => z.slag === slag)) { s.rutor += y.rutor; if (y.varst > s.varst) { s.varst = y.varst; s.varstI = r; } } }
    for (const y of x) if (y.hard) harda.push({rorelse: r, ord: y.ord});
    const plats = Object.entries(forval).find(([k, v]) => /^p[1-7]$/.test(k) && v === r)?.[0];
    if (plats) platser[plats] = {rorelse: r, nar: !x.some(y => y.slag === 'handen-nar-inte'), utstracktRutor: x.filter(y => y.slag === 'armen-utstrackt').reduce((n, y) => n + y.rutor, 0),
      balenLutarGrader: typeof m.made?.chosen?.lutGrader === 'number' ? Math.round(m.made.chosen.lutGrader * 10) / 10 : null, fel: x.filter(y => y.slag !== 'armen-utstrackt').map(y => y.ord)};
  }
  return {kropp: namn, ord, matt: mattAv(doll), utanforGranserna: utanfor(doll), rorelser: filer.length, rutor, summa, harda, platser, fynd};
}

/** Svaret i vanliga ord, för den som inte programmerar. `mot`: grunddockans tal att jämföra med (samma prövning). */
export function iOrd(s: Kroppssvar, val: {mot?: Kroppssvar | null; allaRader?: boolean} = {}): string {
  const c = (x: number) => (x * 100).toFixed(1).replace('.', ','), m = s.matt, rader: string[] = [];
  rader.push(`${s.kropp}${s.ord ? ` (${s.ord})` : ''}: axlarna ${c(m.shouldersApart)} cm, överarmen ${c(m.upperArm)}, underarmen ${c(m.forearm)}, bålen ${c(m.trunk)}, huvudet ${c(m.headRadius)}; ${s.rorelser} rörelser, ${s.rutor} rutor.`);
  if (s.utanforGranserna.length) rader.push(`  OBS utanför det provet är gjort för: ${s.utanforGranserna.join('; ')}.`);
  rader.push(s.harda.length ? `  HÅRDA FEL i ${new Set(s.harda.map(h => h.rorelse)).size} rörelser:` : '  Inga hårda fel: ingen armbåge hoppar, och handen når överallt.');
  const visa = val.allaRader ? s.harda : s.harda.slice(0, 8); for (const h of visa) rader.push(`    ${h.rorelse}: ${h.ord}`); if (visa.length < s.harda.length) rader.push(`    … och ${s.harda.length - visa.length} till (--alla-rader)`);
  for (const k of Object.keys(SLAGEN) as Slag[]) { const x = s.summa[k], g = val.mot?.summa[k]; if (!x.rorelser && !g?.rorelser) continue;
    const tal = k === 'handleden-knackt' ? `${Math.round(x.varst)}°` : k === 'armen-utstrackt' ? '' : `${c(x.varst)} cm`;
    rader.push(`  ${SLAGEN[k]}: ${x.rorelser} rörelser, ${x.rutor} rutor${tal && x.rorelser ? `, värst ${tal} (${x.varstI})` : ''}${g ? `; grunddockans mått: ${g.rorelser} rörelser, ${g.rutor} rutor` : ''}`); }
  const pl = Object.entries(s.platser).sort(); if (pl.length) rader.push(`  första kortet till varje plats (standardgiven): ${pl.map(([p, x]) => `${p} ${x.nar ? 'når' : 'NÅR INTE'}${x.balenLutarGrader !== null ? `, bålen lutar ${String(x.balenLutarGrader).replace('.', ',')}°` : ''}, rak arm ${x.utstracktRutor} rutor`).join('; ')}.`);
  if (val.allaRader) for (const f of s.fynd) rader.push(`    ${f.rorelse}: ${f.fynd.map(y => y.ord).join('; ')}`);
  return rader.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; }, flag = (n: string) => process.argv.includes(n);
  const stopp = (rad: string): never => { console.error(rad); process.exit(2); };
  const svar: Kroppssvar[] = [], docka = arg('--docka');
  if (docka) {
    const d = LIVE_DOLLS[docka] ?? stopp(`--docka tar en docka som finns (${Object.keys(LIVE_DOLLS).join(', ')}), fick ${docka}.`);
    svar.push(provaSamling(arg('--rorelser') ? path.resolve(arg('--rorelser')!) : DATA, d, docka === GRUND.name ? 'grunddockan' : 'en persons docka'));
  } else {
    const vilka = arg('--kropp')?.split(',').filter(Boolean) ?? Object.keys(KROPPAR), okanda = vilka.filter(k => !KROPPAR[k]);
    if (okanda.length) stopp(`--kropp tar ${Object.keys(KROPPAR).join(', ')}; fick ${okanda.join(', ')}.`);
    const ut = path.resolve(arg('--ut') ?? path.join(CASINO, 'slask/dockan/kropp-prov'));
    for (const k of vilka) { const namn = k.replace(/[^a-z0-9]/g, ''), dir = path.join(ut, k), d = kroppAv(namn, KROPPAR[k].matt); mkdirSync(dir, {recursive: true});
      // (bygget skriver sina egna rader: de hör inte till svaret)
      const logg = console.log; console.log = () => {}; try { korSamling(d, dir); } finally { console.log = logg; }
      const s = {...provaSamling(dir, d, KROPPAR[k].ord), kropp: k}; svar.push(s); writeFileSync(path.join(dir, 'kropp-prov.json'), JSON.stringify(s, null, 1));
      if (!flag('--json')) console.error(`${k}: prövad (${s.rorelser} rörelser)`); }
  }
  if (flag('--json')) console.log(JSON.stringify(svar, null, 1));
  else { const mot = svar.find(s => s.kropp === 'grundens-matt') ?? null; for (const s of svar) console.log(iOrd(s, {mot: s === mot ? null : mot, allaRader: flag('--alla-rader')}) + '\n'); }
  if (svar.some(s => s.harda.length)) process.exitCode = 1;
}
