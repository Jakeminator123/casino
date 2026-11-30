// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): källans väg
// direkt hem till vilan efter ett kort (rörelseschemats HEM-TILL-VILAN), ur de två lyft där handen går dit (VILAN_KALLOR),
// som takt och form att lägga mellan dockans kort och dockans vila (kallansVagHem), och kroppens takt med den (kroppensTid).
// Svansen själv byggs i lyft-till-docka.ts (svansTillVilan, korVilan).
import {dot, length, sub, type Vec3} from '../../../standarden/space.ts';
import {mjuk} from '../../kropp/lyft.ts';
import {FPS, clamp, type Kallnamn} from './smasaker.ts';
import type {Last} from './lyftet.ts';

/**
 * DE TVÅ LYFTEN DÄR HANDEN GÅR DIREKT HEM TILL VILAN efter ett kort (live-bj/data/segment.json: Danilo 381,68–382,35 s,
 * plats 2; Frasse 585,68–586,45 s, plats 1; båda efter ett extra kort i spelarnas tur). Givens kortplats säger vilken av
 * källans givar som är lyftet: dess svans börjar i samma ruta i lyftet som given lämnas i, och vägen därifrån till där
 * handen stannar är källans. Övriga kortplatser har ingen lyft väg hem: källans takt och form riktas om dit.
 */
export const VILAN_KALLOR: Record<Kallnamn, {kortplats: string; lyft: string}> = {
  danilo: {kortplats: 'P2.C2', lyft: 'danilo-plats-2-kort-2.json'},
  frasse: {kortplats: 'P1.C2', lyft: 'frasse-plats-1-kort-2.json'}};
/**
 * Vägen hem till vilans tal. `stilla`: källans hand är hemma i den första rutan efter toppfarten där den går under så
 * många m/s (Danilo ruta 88, 0,06 m/s; Frasse ruta 81, 0,04). `skala`: källans böj åt kroppen följer vägens längd, högst
 * och minst så många gånger källans. Aldrig större än källans: Danilos väg längs filten är i lyftet bara 13 cm (hans vila
 * ligger närmare mitten, och djupet är osäkert), och hans böj gjord 1,5 gånger större svängde underarmen ut och tillbaka så
 * mycket att handen från plats 1 behövde 1,5 s för att vridas högst SVANS.vridMest per ruta (filmen: 0,8 s). `minst`: högern går hem
 * på minst så många rutor (som HEM_MIN: hem på 0,15 s såg ut som ett ryck, granskaren 2026-11-28). `blicken`: blicken går
 * till kameran under så många rutor före och efter att handen är hemma (Frasse ser i kameran i samma ruta som handen
 * stannar, 586,48 mot 586,45 s; i segment.json kommer KAMERAN 0,13 s före till 0,40 s efter i 9 av 11). `ryck`: handledens
 * steg ändras högst `forst` meter per ruta i de två rutorna efter skarvens första (svansarnas test håller 3,5 mm) och högst
 * `sedan` till SVANS.arv.rutor: källans egen start (Frasses steg växer 7–8 mm per ruta i ruta 62–64). `oppna`: näven öppnas
 * från och till de andelarna av vägen, i luften innan handen sätts ned (Frasses handflata är nedåt hela vägen hem; Danilos
 * hand syns inte i 14 av 30 rutor); öppnad som hem till skon (0,75–0,96) gick fingrarna upp till 36 mm i filten. `landar`:
 * handen sätts ned på minst så många rutor (annars SVANS.landar av vägen). `efter`: axlarna och huvudet går högst så många
 * rutor efter att handen är hemma (i lyften rör de sig 10 och 9 rutor efter, till lyftets slut). `armarIsar`: sedda uppifrån
 * håller sig armarna två underarmars tjocklek vid handleden och så många meter till isär: vänstern väntar vid skon tills
 * högerns arm har passerat (från plats 1 korsade armarna annars varandra). `handledMarginal`: taket
 * för handen mot underarmen tas in mjukt så många grader under HANDLED_FRI (laggHogern). `blickByte`: blickens fart ändras
 * högst så många grader per ruta när den går till kameran (lyft-kolla.ts spärrar över 3).
 */
export const VILAN_SVANS = {stilla: 0.1, skala: {minst: 0.5, mest: 1}, minst: 12, blicken: 4, ryck: {forst: 0.003, sedan: 0.008}, oppna: {fran: 0.35, till: 0.75}, landar: 5, efter: 12, armarIsar: 0.02, handledMarginal: 2, blickByte: 2.5};

/** Riktningen åt kroppen (−z) vinkelrätt mot vägens riktning `u` längs filten; dess längd är |u.x| (noll där vägen går rakt mot kroppen). */
export const motKroppen = (u: Vec3): Vec3 => [u[2] * u[0], 0, -1 + u[2] * u[2]];

/**
 * KÄLLANS VÄG HEM i lyftet `L` (läst som bygget läser det, lyftet.ts last), från rutan `fran` (där svansen tar vid) till
 * rutan där handen stannar (VILAN_SVANS.stilla), ruta för ruta: `s` hur stor del av sin väg i rummet handleden har gått
 * (0–1: källans form på farten, så att vår hand går fortast där hans gick fortast), `sido` böjen vid sidan av den räta linjen
 * längs filten, åt kroppen (meter längs motKroppen av linjen, delad med dess längd: så kan den läggas på en annan linje),
 * `hojd` handledens höjd över den räta linjen mellan början och slutet (meter), `vagM` linjens längd längs filten och
 * `langdM` handledens väg i rummet, `fart` dess medelfart (m/s) och `toppM` dess största steg på en ruta (meter). `axlar`
 * och `huvud`: hur stor del av sin väg till lyftets sista ruta höger axel och huvudets mitt har gått när handen stannar (de
 * rör sig ännu där, så andelen är som mest så stor).
 */
export function kallansVagHem(L: Last, fran: number) {
  const R = L.R.w, n = R.length, fart = (i: number) => length(sub(R[i], R[i - 1])) * FPS;
  let topp = fran + 1; for (let i = fran + 1; i < n; i++) if (fart(i) > fart(topp)) topp = i;
  let till = n - 1; for (let i = topp + 1; i < n; i++) if (fart(i) < VILAN_SVANS.stilla) { till = i; break; }
  const c: Vec3 = [R[till][0] - R[fran][0], 0, R[till][2] - R[fran][2]], vagM = Math.hypot(c[0], c[2]), u: Vec3 = [c[0] / vagM, 0, c[2] / vagM], P = motKroppen(u), PP = dot(P, P);
  const langs: number[] = [0]; for (let i = fran + 1; i <= till; i++) langs.push(langs.at(-1)! + length(sub(R[i], R[i - 1])));
  const langdM = langs.at(-1)!, s = langs.map(x => x / langdM), sido: number[] = [], hojd: number[] = [];
  for (let i = fran; i <= till; i++) { const d = sub(R[i], R[fran]), dx: Vec3 = [d[0], 0, d[2]], si = s[i - fran];
    sido.push(i === till ? 0 : dot(dx, P) / PP); hojd.push(i === till ? 0 : R[i][1] - (R[fran][1] + (R[till][1] - R[fran][1]) * si)); }
  const andel = (X: Vec3[]) => { const hela = length(sub(X[n - 1], X[fran])); return hela > 1e-6 ? clamp(length(sub(X[till], X[fran])) / hela, 0, 1) : 1; };
  return {fran, till, rutor: till - fran, s, sido, hojd, vagM, langdM, fart: langdM / ((till - fran) / FPS), toppM: Math.max(...langs.slice(1).map((x, i) => x - langs[i])), bageM: Math.max(...sido.map(x => Math.abs(x))) * Math.sqrt(PP), hogstM: Math.max(...hojd), axlar: andel(L.R.s), huvud: andel(L.h)};
}
export type KallansVag = ReturnType<typeof kallansVagHem>;

/**
 * KROPPENS TID MED HANDEN: axlarna och huvudet går från givens ställning till vilans i en mjuk rörelse (mjuk: utan ryck i ändarna) som har gått
 * `andel` av vägen när högern är hemma i ruta `T` (källans: kallansVagHem axlar och huvud). Svaret är rörelsens längd i
 * rutor (minst T + 1).
 */
export function kroppensTid(T: number, andel: number): number {
  const a = clamp(andel, 0.05, 0.99); let lo = 0, hi = 1;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (mjuk(m) < a) lo = m; else hi = m; }
  return Math.max(T + 1, T / ((lo + hi) / 2));
}
