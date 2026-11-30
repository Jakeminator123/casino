// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): händerna i vilan,
// i en väntan (VANTAN, vantanHander) och i de korta slingorna genom vilan (VILSLINGOR, ordningen VILORDNING, slingansLyft
// och slingansHander). Rörelserna själva byggs i lyft-till-docka.ts (bygg, korSlingor).
import {add, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {formAv, stallning, type Stallning} from '../../kropp/handstallningar.ts';
import {smooth} from '../../kropp/lyft.ts';
import {FPS, KAMERA, UP, clamp, clamp01, medianV, rad, vridAxlar, type Hand, type Kallnamn, type Lyft, type LyftLimb, type LyftRuta, type Sida} from './smasaker.ts';
import {lagpass} from './jamningen.ts';
import type {Last} from './lyftet.ts';

// ---- händerna i en väntan -----------------------------------------------------------------------------------------------
/**
 * HÄNDERNA I EN VÄNTAN (Jakob 2026-11-30: "händerna ska vara i rörelse lite titt som tätt så det ska gå enkelt att återvända
 * hit"): handen ligger i vilan och lever lite. Vad som är källans och vad som är vårt eget:
 *   handled       KÄLLANS: lyftets handled mot sin egen median i väntan (lugnad som lyftet lugnas), den del som går tvärs
 *                 synlinjen och längs filten, lagd på vilans handled. Djupet längs synlinjen tas inte med: en kamera
 *                 skiljer inte höjd från djup (1 cm höjd är 2,5 cm djup). Högst så här långt från vilan (meter), mjukt.
 *   lyft          VÅRT EGET (lyftets fingrar bär inte: handen är 40–55 bildpunkter och fingrarna darrar 14–24 mm mot
 *                 handleden): varje finger sträcks då och då lite i knogen ur viloställningen och sjunker tillbaka, så
 *                 många grader som mest (minst, mest; toppen lyfter cirka 1,4 mm per grad, alltså 3,5–8 mm: med 1,2–3,2
 *                 grader lyfte den 2–4 mm, som är 2–4 bildpunkter genom livebordets kamera och inte syns). Aldrig åt
 *                 andra hållet: ett finger går inte i filten.
 *   langd, mellan en lyftnings längd i rutor, och rutorna mellan två lyftningar av samma finger (minst, mest), ur ett frö
 *                 som är väntans eget: samma väntan blir samma varje gång den görs.
 *   medHandleden  så många grader lyfter alla fingrar när handleden glider `glid` m/s längs filten eller fortare: handen
 *                 släpar inte fingrarna över filten.
 *   tumme         tummen lyfter så här stor del av ett fingers.
 * De första och sista F rutorna tonas allt till vilan, som väntan börjar och slutar exakt i.
 */
export const VANTAN = {handled: 0.015, lyft: [2.5, 5.5], langd: [26, 46], mellan: [40, 110], glid: 0.03, medHandleden: 1.5, tumme: 0.6};
/** Jämnt fördelade tal 0–1 ur ett frö (mulberry32 på en FNV-summa av fröets tecken). */
const slump = (fro: string) => { let a = [...fro].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Fingrarnas egna lyftningar i en väntan på N rutor (VANTAN): grader sträckning i knogen per finger (pek- till lillfingret, tummen sist) och ruta; `glid` är hur mycket handen glider i rutan (0–1). */
function fingrarnasLiv(N: number, F: number, fro: string, glid: number[]): number[][] {
  const r = slump(fro), mellan = (a: number[]) => a[0] + (a[1] - a[0]) * r();
  return [0, 1, 2, 3, 4].map(f => { const v = Array<number>(N).fill(0), del = f === 4 ? VANTAN.tumme : 1;
    for (let c = F + mellan(VANTAN.mellan) * r(); c < N - F; c += mellan(VANTAN.mellan)) { const halv = mellan(VANTAN.langd) / 2, topp = mellan(VANTAN.lyft) * del;
      for (let t = Math.max(0, Math.floor(c - halv)); t <= Math.min(N - 1, Math.ceil(c + halv)); t++) v[t] = Math.max(v[t], topp * 0.5 * (1 + Math.cos(Math.PI * clamp((t - c) / halv, -1, 1)))); }
    return v.map((x, t) => (x + VANTAN.medHandleden * del * glid[t]) * smooth(Math.min(t, N - 1 - t) / F)); });
}
/** Handen `s` i varje ruta av en väntan (VANTAN): vilans hand `ank` med källans handled (`w`, lyftets, lugnad) och våra egna fingrar. */
export function vantanHander(lyft: Lyft, s: Sida, ank: Hand, w: Vec3[], N: number, F: number): Hand[] {
  const ref = medianV(w), syn = unit(sub(ref, KAMERA)), ton = (t: number) => smooth(Math.min(t, N - 1 - t) / F), n = w.length;
  // KÄLLANS: handledens rörelse tvärs synlinjen, längs filten
  const flytt = Array.from({length: N}, (_, t): Vec3 => { const x = sub(w[Math.min(t, n - 1)], ref), tv = sub(x, mul(syn, dot(x, syn))), pl: Vec3 = [tv[0], 0, tv[2]], l = length(pl); return l > 1e-9 ? mul(pl, VANTAN.handled * Math.tanh(l / VANTAN.handled) / l * ton(t)) : pl; });
  const glid = lagpass(flytt.map((_, t) => clamp01(length(sub(flytt[Math.min(N - 1, t + 1)], flytt[Math.max(0, t - 1)])) * FPS / 2 / VANTAN.glid)), 2).map(clamp01);
  // VÅRT EGET: fingrarnas lyftningar kring viloställningen
  const liv = fingrarnasLiv(N, F, `${lyft.dealer} ${lyft.film_seconds.join('-')} ${s}`, glid), vila = stallning(s, 'vilar');
  return flytt.map((d, t) => { const st: Stallning = {...vila, fingrar: vila.fingrar.map((f, i) => [f[0] - liv[i][t], f[1], f[2]]) as Stallning['fingrar'], tumme: vila.tumme.map(([ut, ned]) => [ut, ned - liv[4][t]]) as Stallning['tumme']};
    return {a: ank.a, w: add(ank.w, d), S: formAv(ank.S, st)}; });
}

// ---- de korta slingorna genom vilan ---------------------------------------------------------------------------------------
/**
 * EN GEST I EN SLINGA, VÅR EGEN (inte källans): något litet en hand gör och gör ogjort, så att händerna syns röra sig
 * genom livebordets kamera (en millimeter är knappt en bildpunkt där). `mitt` är när den är som störst (andel av slingan,
 * 0–1) och `halv` hur många rutor den växer och avtar på (en mjuk puls, noll utanför).
 *   flytt  handleden glider längs filten: så många millimeter utåt från kroppens mitt och framåt mot spelarna, och tillbaka.
 *   vrid   handen vrids kring handleden med handflatan kvar på filten: grader utåt, och tillbaka.
 *   lyft   fingrarna (0 pekfingret … 3 lillfingret, 4 tummen) sträcks i knogen så att topparna lyfter (cirka 1,4 mm per
 *          grad) och sjunker tillbaka; med `steg` börjar varje finger så många rutor efter det förra (en våg).
 *   spret  fingrarna spretar så många grader (pek- och lillfingret mest, tummen med) och går ihop.
 * FÖR DE STÖRRE SLINGORNA (Jakob 2026-11-30: "där ska också händerna röra en del saker för att komma tillbaka"): `hall` är
 * hur många rutor gesten står kvar som störst mellan att den växer och avtar, och
 *   flytt  har ett tredje tal: så många millimeter lyfts handleden från filten.
 *   lut    handen tippas kring handleden: fingertopparna så många grader upp.
 *   rulle  handen vänds kring sin egen längdriktning med tummen uppåt först, som underarmen vrider den: 180 är handflatan upp.
 *   boj    fingrarna böjs så många grader till i varje led, tummen hälften (minus: de sträcks, som i en hand som visas öppen).
 *   till   handleden glider längs filten till en plats på bordet (x och z i meter, bordets egna mått) och tillbaka: för en
 *          gest som rör vid något på bordet, så att handen kommer dit också på en docka vars vila ligger bredare.
 */
export type Gest = {hand: Sida; mitt: number; halv: number; hall?: number} & ({slag: 'flytt'; mm: [number, number] | [number, number, number]} | {slag: 'vrid'; grader: number} | {slag: 'lut'; grader: number} | {slag: 'rulle'; grader: number} | {slag: 'lyft'; fingrar: number[]; grader: number; steg?: number} | {slag: 'spret'; grader: number} | {slag: 'boj'; grader: number} | {slag: 'till'; plats: [number, number]});
/**
 * DE KORTA SLINGORNA GENOM VILAN (Jakob 2026-11-30: "flera klipp där fler saker sker och framförallt ska dealern röra
 * händerna medan, men dessa sekvenser eller varianter till VILA ska vara typ ensekundersklipp där händerna inte ska vara
 * fixerade, men måste passera denna A1 ofta så att det inte tar för lång tid innan en hand kan komma att spelas"). Var och
 * en är ett stycke ur en väntan i filmen (`lyft`, lyftets rutor `rutor`), valt där källan gör något och kommer tillbaka,
 * och börjar och slutar exakt i vilan (A1).
 *   KÄLLANS (`kallans` säger vad): huvudet, blicken, minen, axlarna, armbågarna och handledens rörelse tvärs synlinjen
 *     längs filten, alla räknade från styckets första ruta, med den raka driften från första till sista rutan borttagen
 *     så att slingan sluter sig (slingansLyft).
 *   VÅRT EGET (`egen`, i ord `egetOrd`): en gest per slinga, olika i varje, och fingrarna som lyfter medan handen glider.
 *     Filmen bär inga gester i vilan (mätningens korta stycken i vilan, live-bj/data/lyft/fler/, 2026-11-30): händerna
 *     flyttar sig 1–3 cm och kommer tillbaka på en till två sekunder, och fingrarnas punkter är för brusiga att bära. Det
 *     är förlagan för gesternas storlek och takt: en hand glider högst 16 mm, en fingertopp lyfter högst 15 mm, och en
 *     hand som vrids flyttar fingertopparna 2 cm, så att det syns genom livebordets kamera (en millimeter är knappt en
 *     bildpunkt där) utan att vara större än det en riktig dealer gör.
 * DE STÖRRE (`stor`, Jakob 2026-11-30 om de sex små: "Bra. men vi kan ha lite andra slingor/varianter, där ska också
 * händerna röra en del saker för att komma tillbaka.. men dessa är såklart bra"): en andra grupp bredvid de små, 1,1–2,0 s,
 * där en hand eller båda gör något som syns genom livebordets kamera och kommer tillbaka till vilan. Genom kameran ändras
 * bilden i de fyra nästan tre gånger så mycket per ruta som i de små (ljusstyrkans skillnad mellan två rutor, medel 0,155
 * mot 0,056; var och en 0,12–0,20, mot högst 0,086 bland de små; 2026-11-30, ffmpeg tblend och signalstats). Två till
 * prövades och togs bort samma dag, sedda i närbild: vänstern som lyfts med hängande fingrar och vrids i luften (inget en
 * dealer gör), och högerns fingrar som trummar (syntes inte mer än de små genom kameran, 0,045). Förlagorna är
 * mätningens korta stycken i vilan (live-bj/data/lyft/fler/, lästa härifrån som `fler/<namn>`):
 *   - Den enda gest filmen bär är Frasses högerhand i frasse-vila-1 (ruta 41–62): handleden glider 6 cm åt hans höger och
 *     tillbaka på 0,7 s, medan långfingertoppen går 12 cm åt sidan och 4–5 cm upp (handen vrids cirka 18° utåt och
 *     fingrarna lyfter). Den är slingan frasse-4: handleden är lyftets egen (`handled`: taket för källans handled i just
 *     den slingan), vridningen och tippningen är satta efter hans fingertopp. Hans vänster går samtidigt till hans dolda
 *     kort, som dockan inte har: den armen följs inte (`utan`).
 *   - I frasse-vila-2 flyttar han båda händerna 13–14 cm på 0,4 s och låter dem ligga. Det är måttet för hur långt och
 *     fort en hand får gå i våra egna: högst 13 cm längs filten, på minst 0,4 s åt var håll.
 *   - Resten är VÅRA EGNA GESTER kring de förlagorna (Jakobs ord, och hans tillåtelse att bygga dem av dockans egna
 *     rörelser): det en dealer med tomma händer gör vid bordet mellan givarna. Huvudet, blicken, minen och axlarna är
 *     källans också i dem.
 * Händerna håller sig utanför hans två första kortplatser (D.C1 och D.C2) eller över dem, aldrig svepande längs filten
 * över dem, och går aldrig genom rullen vid hans kant (lyft-kolla.ts, tester/lyft-till-docka.test.ts).
 * Ordningen de spelas i står i samlingen (VILORDNING).
 */
export const VILSLINGOR: {kalla: Kallnamn; nr: number; lyft: string; rutor: [number, number]; kallans: string; egetOrd: string; egen: Gest[]; stor?: true; handled?: number; utan?: Sida[]}[] = [
  {kalla: 'danilo', nr: 1, lyft: 'danilo-vantan-1', rutor: [48, 96], kallans: 'huvudet vrids 12° åt sidan, tippas 9° och går tillbaka; han blinkar',
    egetOrd: 'vänsterns pek- och långfinger lyfter en gång och sjunker', egen: [{hand: 'L', slag: 'lyft', fingrar: [0, 1], grader: 11, mitt: 0.45, halv: 13}]},
  {kalla: 'danilo', nr: 2, lyft: 'danilo-vantan-2', rutor: [84, 122], kallans: 'han blinkar, och huvudet vrids ett par grader',
    egetOrd: 'högern rättar till sig: glider 16 mm utåt och tillbaka, med fingrarna lätt lyfta', egen: [{hand: 'R', slag: 'flytt', mm: [16, 4], mitt: 0.5, halv: 12}, {hand: 'R', slag: 'lyft', fingrar: [0, 1, 2, 3, 4], grader: 4, mitt: 0.5, halv: 12}]},
  {kalla: 'danilo', nr: 3, lyft: 'danilo-vantan-2', rutor: [60, 84], kallans: 'vänsterns handled glider 4 mm åt sidan och tillbaka',
    egetOrd: 'vänstern vrids lite inåt kring handleden och tillbaka', egen: [{hand: 'L', slag: 'vrid', grader: -6, mitt: 0.5, halv: 10}, {hand: 'L', slag: 'lyft', fingrar: [0, 1, 2, 3], grader: 3, mitt: 0.5, halv: 10}]},
  {kalla: 'frasse', nr: 1, lyft: 'frasse-vantan-1', rutor: [30, 84], kallans: 'högerns handled glider 9 mm åt sidan och tillbaka; han blinkar',
    egetOrd: 'högerns tumme och pekfinger öppnar sig lite medan handen glider', egen: [{hand: 'R', slag: 'spret', grader: 7, mitt: 0.5, halv: 18}]},
  {kalla: 'frasse', nr: 2, lyft: 'frasse-vantan-1', rutor: [102, 144], kallans: 'han blinkar långsamt flera gånger; axlarna rör sig ett par millimeter',
    egetOrd: 'högerns fingrar lyfter ett i taget från lillfingret till pekfingret, lugnt', egen: [{hand: 'R', slag: 'lyft', fingrar: [3, 2, 1, 0], grader: 9, steg: 5, mitt: 0.3, halv: 9}]},
  {kalla: 'frasse', nr: 3, lyft: 'frasse-vantan-2', rutor: [63, 99], kallans: 'nästan stilla; han blinkar två gånger',
    egetOrd: 'vänstern glider 15 mm utåt och framåt och tillbaka, och högerns pekfinger lyfter efteråt', egen: [{hand: 'L', slag: 'flytt', mm: [14, 6], mitt: 0.36, halv: 12}, {hand: 'L', slag: 'lyft', fingrar: [0, 1, 2, 3, 4], grader: 4, mitt: 0.36, halv: 12}, {hand: 'R', slag: 'lyft', fingrar: [0], grader: 10, mitt: 0.74, halv: 9}]},
  // ---- de större ----
  {kalla: 'frasse', nr: 4, stor: true, lyft: 'fler/frasse-vila-1', rutor: [36, 69], handled: 0.25, utan: ['L'], kallans: 'högerns handled glider 6 cm åt hans höger längs filten och tillbaka på 0,7 s (den enda gest filmen bär i vilan)',
    egetOrd: 'handen vrids 18° utåt och fingrarna lyfter medan den är ute, satt efter hans långfingertopp (12 cm åt sidan och 4–5 cm upp)', egen: [{hand: 'R', slag: 'vrid', grader: 18, mitt: 0.45, halv: 10}, {hand: 'R', slag: 'lut', grader: 12, mitt: 0.45, halv: 9}, {hand: 'R', slag: 'spret', grader: 5, mitt: 0.45, halv: 10}]},
  {kalla: 'danilo', nr: 4, stor: true, lyft: 'fler/danilo-vila-1', rutor: [0, 60], kallans: 'vänsterns handled glider en dryg centimeter åt sidan och tillbaka; han blinkar två gånger',
    egetOrd: 'vänstern glider ut mot skon (grunddockan 12 cm) och lite hemåt tills handens kant rör vid den klara biten framför skon, ligger där ett ögonblick och kommer tillbaka', egen: [{hand: 'L', slag: 'till', plats: [0.345, -1.48], mitt: 0.5, halv: 18, hall: 6}, {hand: 'L', slag: 'vrid', grader: 4, mitt: 0.5, halv: 18, hall: 6}]},
  {kalla: 'frasse', nr: 5, stor: true, lyft: 'frasse-vantan-2', rutor: [100, 150], kallans: 'nästan stilla; han blinkar en gång',
    egetOrd: 'båda händerna stryker 7 cm utåt över filten och tillbaka, med fingrarna lätt lyfta och lite isär', egen: [{hand: 'R', slag: 'flytt', mm: [70, 5], mitt: 0.48, halv: 16, hall: 2}, {hand: 'R', slag: 'vrid', grader: 8, mitt: 0.48, halv: 16, hall: 2}, {hand: 'R', slag: 'spret', grader: 5, mitt: 0.48, halv: 16},
      {hand: 'L', slag: 'flytt', mm: [70, 5], mitt: 0.52, halv: 16, hall: 2}, {hand: 'L', slag: 'vrid', grader: 8, mitt: 0.52, halv: 16, hall: 2}, {hand: 'L', slag: 'spret', grader: 5, mitt: 0.52, halv: 16}]},
  {kalla: 'danilo', nr: 5, stor: true, lyft: 'danilo-vantan-2', rutor: [0, 59], kallans: 'han blinkar, och huvudet vrids och tippas ett par grader',
    egetOrd: 'han lyfter båda händerna 5–6 cm, vänder handflatorna upp och visar dem tomma med fingrarna raka och lite isär, vänder tillbaka och lägger ned dem', egen: (['R', 'L'] as Sida[]).flatMap((hand): Gest[] => [{hand, slag: 'flytt', mm: [15, 0, 55], mitt: 0.5, halv: 12, hall: 26}, {hand, slag: 'rulle', grader: 165, mitt: 0.5, halv: 20, hall: 8}, {hand, slag: 'boj', grader: -4, mitt: 0.5, halv: 12, hall: 24}, {hand, slag: 'spret', grader: 8, mitt: 0.5, halv: 12, hall: 24}])},
];
/**
 * ORDNINGEN SLINGORNA SPELAS I, skriven och inte slumpad (Jakob 2026-11-30 om sitt äldre repo: ren slump räckte inte i
 * vilan; aldrig samma klipp två gånger i rad). DE SMÅ går sitt varv på sex och DE STÖRRE sitt på fyra, i båda turas
 * källorna om, och bland de större gör samma ensamma hand aldrig två i följd. VILORDNING är de två varven flätade med
 * DE STÖRRE JÄMNT SPRIDDA bland de små: den k:te större (räknat från 1) kommer efter den lilla med numret k gånger de
 * smås antal delat med de störres, avrundat uppåt. Med sex och fyra blir det liten, liten, större, liten, större, och
 * samma igen: varvet börjar med samma två små som förr (danilo-1, frasse-1), efter varje större kommer omväxlande en och
 * två små, och två större kommer aldrig efter varandra. Ett varv är tio där varje slinga kommer en gång, så ingen följer
 * på sig själv (inte heller över varvets skarv) och ingen kommer tillbaka förrän de nio andra har spelats.
 * EN GÅNG PER VARV är för att listan i editorn inte minns var i varvet den är, bara vilken slinga som spelas: ett klick
 * spelar den som följer efter dess första plats i ordningen (editor/schemat.ts nastaSlinga, dockval.ts slingaEfter). Kom
 * någon slinga två gånger i varvet skulle klicken gå runt bland dem som står före den andra gången och aldrig nå resten
 * (ett varv på arton med de små två gånger nådde bara nio av tolv), och listans klick och rundans vilor skulle skiljas
 * åt. Den som spelar vilan i en runda (editor/ordnare.ts) går varvet runt från där den slutade förra gången.
 */
export const VILORDNING_SMA = ['danilo-1', 'frasse-1', 'danilo-2', 'frasse-2', 'danilo-3', 'frasse-3'];
export const VILORDNING_STORA = ['frasse-4', 'danilo-4', 'frasse-5', 'danilo-5'];
export const VILORDNING = VILORDNING_SMA.flatMap((x, i) => [x, ...VILORDNING_STORA.filter((_, k) => Math.ceil((k + 1) * VILORDNING_SMA.length / VILORDNING_STORA.length) - 1 === i)]);
/**
 * En slingas toning (rutor): händerna, och kroppen, huvudet och minen. Slingan börjar och slutar i vilan av sig själv
 * (slingansLyft, sluten); toningen jämnar bara farten i ändarna. BLICKEN ÄR VILANS I HELA SLINGAN, i kameran: en blick ned
 * mot bordet och upp igen (blickMal, tolv rutor åt var håll) blev på en dryg sekund ett ryck (3,9–4,8° fartbyte på en
 * ruta, lyft-kolla.ts), så källans blick mot bordet är inte med.
 */
export const SLINGA = {ton: 4, kropp: 6};
/**
 * Lyftets rutor `fran`–`till` som ett eget lyft som sluter sig: varje punkt och varje vinkel (axlar, armbågar, handleder,
 * händernas punkter, huvudet, blicken) har den raka driften från första till sista rutan borttagen, så att sista rutan
 * är som den första. Det källan gör däremellan står kvar. Minen rörs inte (den tonas i ändarna).
 */
export function slingansLyft(lyft: Lyft, fran: number, till: number): Lyft {
  const f = lyft.frames.slice(fran, till + 1), n = f.length, A = f[0], B = f[n - 1];
  const utan = (x: Vec3 | null | undefined, a: Vec3 | null | undefined, b: Vec3 | null | undefined, u: number): Vec3 | null => x == null ? null : a == null || b == null ? x : sub(x, mul(sub(b, a), u));
  const lem = (x: LyftLimb, a: LyftLimb, b: LyftLimb, u: number): LyftLimb => ({s: utan(x.s, a.s, b.s, u)!, e: utan(x.e, a.e, b.e, u)!, w: utan(x.w, a.w, b.w, u)!, p: x.p && a.p && b.p ? x.p.map((q, k) => utan(q, a.p![k], b.p![k], u)!) : x.p});
  const frames = f.map((x, t): LyftRuta => { const u = n > 1 ? t / (n - 1) : 0; return {...x, R: lem(x.R, A.R, B.R, u), L: lem(x.L, A.L, B.L, u), h: utan(x.h, A.h, B.h, u), g: utan(x.g, A.g, B.g, u), hv: utan(x.hv, A.hv, B.hv, u), huvud: utan(x.huvud, A.huvud, B.huvud, u), ansikte: utan(x.ansikte, A.ansikte, B.ansikte, u)}; });
  const s0 = lyft.film_seconds[0], sek = (t: number) => Math.round((s0 + t / lyft.fps) * 1000) / 1000;
  return {...lyft, frames, frameCount: n, film_seconds: [sek(fran), sek(till)]};
}
/**
 * Det lästa lyftet (last: lugnat) slutet till en slinga: axlarna, armbågarna, handlederna, huvudet och huvudets vinklar
 * har den raka driften från första till sista rutan borttagen också efter lugnandet (som rör ändarna lite), så att allt
 * som räknas från första rutan är exakt noll i den sista.
 */
export function sluten(L: Last): Last {
  const slut = (v: Vec3[]) => { const n = v.length, d = sub(v[n - 1], v[0]); return n > 1 ? v.map((x, t) => sub(x, mul(d, t / (n - 1)))) : v; };
  return {...L, R: {...L.R, s: slut(L.R.s), w: slut(L.R.w), e: slut(L.R.e)}, L: {...L.L, s: slut(L.L.s), w: slut(L.L.w), e: slut(L.L.e)}, h: slut(L.h), huvudV: slut(L.huvudV)};
}
/**
 * Handen `s` i varje ruta av en slinga: vilans hand `ank` med källans handled (`w`, slingans lyft, lugnad: rörelsen från
 * första rutan, tvärs synlinjen längs filten, högst VANTAN.handled) och slingans egna gester för den handen (`egen`).
 * Fingrarna lyfter dessutom medan handen glider (VANTAN.medHandleden), och går aldrig under vilan.
 */
export function slingansHander(s: Sida, ank: Hand, w: Vec3[], N: number, F: number, egen: Gest[], tak = VANTAN.handled): Hand[] {
  const ref = w[0], syn = unit(sub(ref, KAMERA)), ton = (t: number) => smooth(Math.min(t, N - 1 - t) / F), n = w.length, ut = s === 'R' ? -1 : 1;
  // (en gest som står kvar som störst, hall: pulsen är ett i de rutorna och växer och avtar utanför dem)
  const puls = (g: Gest, t: number, efter = 0) => { const d = t - (g.mitt * (N - 1) + efter), x = (g.hall ? Math.sign(d) * Math.max(0, Math.abs(d) - g.hall / 2) : d) / g.halv; return Math.abs(x) >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * x)) * ton(t); }, mina = egen.filter(g => g.hand === s);
  const summa = (slag: 'spret' | 'vrid' | 'lut' | 'rulle' | 'boj', t: number) => mina.reduce((v, g) => g.slag === slag ? v + g.grader * puls(g, t) : v, 0);
  // KÄLLANS: handledens rörelse från slingans första ruta, tvärs synlinjen och längs filten (högst `tak`). VÅRT EGET: gestens glidning och lyft ovanpå.
  const flytt = Array.from({length: N}, (_, t): Vec3 => { const x = sub(w[Math.min(t, n - 1)], ref), tv = sub(x, mul(syn, dot(x, syn))), pl: Vec3 = [tv[0], 0, tv[2]], l = length(pl), k: Vec3 = l > 1e-9 ? mul(pl, tak * Math.tanh(l / tak) / l * ton(t)) : pl;
    return mina.reduce((p, g) => g.slag === 'flytt' ? add(p, mul([ut * g.mm[0] / 1000, ((g.mm as number[])[2] ?? 0) / 1000, g.mm[1] / 1000], puls(g, t))) : g.slag === 'till' ? add(p, mul([g.plats[0] - ank.w[0], 0, g.plats[1] - ank.w[2]], puls(g, t))) : p, k); });
  const glid = lagpass(flytt.map((_, t) => clamp01(length(sub(flytt[Math.min(N - 1, t + 1)], flytt[Math.max(0, t - 1)])) * FPS / 2 / VANTAN.glid)), 2).map(clamp01), vila = stallning(s, 'vilar');
  return flytt.map((d, t) => {
    // VÅRT EGET: fingrarnas lyft (gesterna, och lite medan handen glider), spretningen och böjningen, och handens vridning, tippning och vändning kring handleden
    const lyft = [0, 1, 2, 3, 4].map(i => VANTAN.medHandleden * (i === 4 ? VANTAN.tumme : 1) * glid[t] * ton(t) + mina.reduce((v, g) => g.slag === 'lyft' && g.fingrar.includes(i) ? v + g.grader * (i === 4 ? VANTAN.tumme : 1) * puls(g, t, g.fingrar.indexOf(i) * (g.steg ?? 0)) : v, 0));
    const spret = summa('spret', t), vrid = summa('vrid', t), lut = summa('lut', t), rulle = summa('rulle', t), boj = summa('boj', t);
    const st: Stallning = {...vila, fingrar: vila.fingrar.map((f, i) => boj ? [f[0] - lyft[i] + boj, f[1] + boj, f[2] + boj] : [f[0] - lyft[i], f[1], f[2]]) as Stallning['fingrar'], spret: [-spret, -spret / 3, spret / 3, spret], tumme: vila.tumme.map(([u, ned], j) => [u + (j === 0 ? spret : 0), boj ? ned - lyft[4] + boj / 2 : ned - lyft[4]]) as Stallning['tumme']};
    let a = vrid ? vridAxlar(ank.a, UP, rad(ut * vrid)) : ank.a; if (lut) a = vridAxlar(a, a.across, rad(lut)); if (rulle) a = vridAxlar(a, a.forward, rad(-ut * rulle));
    return {a, w: add(ank.w, d), S: formAv(ank.S, st)}; });
}
