// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): källans väg
// direkt hem till vilan efter ett kort (rörelseschemats HEM-TILL-VILAN), ur de två lyft där handen går dit (VILAN_KALLOR),
// som takt och form att lägga mellan dockans kort och dockans vila (kallansVagHem), och kroppens takt med den (kroppensTid),
// och bålen som följer handen så långt högerarmen behöver för att hänga (balensBehov, balMedHanden).
// Svansen själv byggs i lyft-till-docka.ts (svansTillVilan, korVilan).
import {dot, length, sub, type Vec3} from '../../../standarden/space.ts';
import type {Doll} from '../../kropp/doll.ts';
import {mjuk, type Kant} from '../../kropp/lyft.ts';
import {FPS, clamp, lerp, type Kallnamn} from './smasaker.ts';
import {armKostnader, franMalet} from './armen.ts';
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
 * hand syns inte i 14 av 30 rutor); öppnad som hem till skon (0,75–0,96) gick fingrarna upp till 36 mm i filten. Den öppnas
 * på minst `rutor` rutor, tidigare på vägen där vägen är kort: på vägarna hem från plats 6 och 7 (17–18 rutor) öppnades den
 * annars på sex rutor, och pekfingertoppen gick 30 mm på en ruta och darrade mer än dealerns (lyft-kolla.ts); men aldrig
 * före ruta `tidigast`: öppnad medan tummen ännu lyfts ur kortet trycktes fingrarna mot filten, och handleden fick fart för
 * tidigt (hem från plats 5 kort 2 ändrades steget 3,5 mm i svansens tredje ruta och 9,1 i den sjätte). `landar`:
 * handen sätts ned på minst så många rutor (annars SVANS.landar av vägen). `efter`: axlarna och huvudet går högst så många
 * rutor efter att handen är hemma (i lyften rör de sig 10 och 9 rutor efter, till lyftets slut). `armarIsar`: sedda uppifrån
 * håller sig armarna två underarmars tjocklek vid handleden och så många meter till isär: vänstern väntar vid skon tills
 * högerns arm har passerat (från plats 1 korsade armarna annars varandra). `handledMarginal`: taket
 * för handen mot underarmen tas in mjukt så många grader under HANDLED_FRI (laggHogern). `blickByte`: blickens fart ändras
 * högst så många grader per ruta när den går till kameran (lyft-kolla.ts spärrar över 3). `armbageUnder`: höger armbåge
 * hänger minst så många meter under axeln (givens egen de sista 40 rutorna före svansen: 45–89 mm, svansen hem till skon
 * 54–117, källornas 191–251): bålen kommer så långt hem som det behövs för det (balensBehov), i högst `balenFart` gånger
 * SVANS.axelMest per ruta (huvudet SVANS.huvudMest), jämnad över `balenJamnas` rutor åt var håll (balensVag). Armbågens väg
 * genom hela rörelsen (armbagensVag, jämn och utan hopp) kan ligga upp till 30 mm högre än det bästa läget i varje ruta för
 * sig: hänger den ändå inte så långt under axeln räknas behovet om med armbågen en centimeter lägre, upp till
 * `armbageMarginal` meter, och först sedan dras handens takt ut (svansTillVilan).
 */
export const VILAN_SVANS = {stilla: 0.1, skala: {minst: 0.5, mest: 1}, minst: 12, blicken: 4, ryck: {forst: 0.003, sedan: 0.008}, oppna: {fran: 0.35, till: 0.75, rutor: 10, tidigast: 4}, landar: 5, efter: 12, armarIsar: 0.02, handledMarginal: 2, blickByte: 2.5, armbageUnder: 0.04, armbageMarginal: 0.04, balenFart: 0.8, balenJamnas: 3};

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

/**
 * HUR LÅNGT HEM BÅLEN MÅSTE HA KOMMIT FÖR ATT HÖGERARMEN SKA HÄNGA (Jakob 2026-11-26: ingen arm genom bålen; källornas armbåge
 * hänger 19–25 cm under axeln hela vägen hem, live-bj/data/lyft/danilo-plats-2-kort-2 och frasse-plats-1-kort-2). Givens bål är
 * vriden och lutad mot platsen, upp till 33° kring lodlinjen vid plats 2, så långt som armen behövde för att nå kortet (bygget,
 * kropp/lyft.ts rackvidd; källans axlar är mätta i bildens plan och vrids inte). Där handen sedan går tvärs framför bröstet
 * medan bålen ännu står vriden finns inget läge för armbågen utanför bålen utom lyft över axeln: med bålen i källans mjuka takt
 * stod armbågen upp till 75 mm över axeln från plats 1–3 (Danilo), med överarmen vågrät och underarmen hängande. Svaret är för
 * varje ruta `j` (1 till `till`, handen `w[j]` med riktningen `fram[j]` från handleden) den minsta andelen av axlarnas väg från
 * givens ruta (`R0`, `L0`) till vilans (`RA`, `LA`) där armbågen, vald som armbagensVag väljer den i en ruta (det kroppen tål,
 * armKostnader, och närmast målet `mal[j]` i bilden), hänger minst VILAN_SVANS.armbageUnder (och `marginal`) under axeln.
 */
export function balensBehov(o: {doll: Doll; hip: Vec3; kant: Kant; R0: Vec3; RA: Vec3; L0: Vec3; LA: Vec3; w: Vec3[]; fram: Vec3[]; mal: Vec3[]; till: number; marginal?: number}): number[] {
  const under = VILAN_SVANS.armbageUnder + (o.marginal ?? 0), fri = (j: number, k: number) => { const R = lerp(o.R0, o.RA, k), L = lerp(o.L0, o.LA, k); let e = R, bast = Infinity;
    for (const x of armKostnader(R, o.w[j], o.fram[j], o.doll, o.kant, {R, L, hip: o.hip}, 6)) { const c = x.kost + franMalet(x.e, o.mal[j]); if (c < bast) { bast = c; e = x.e; } }
    return e[1] - R[1] <= -under; };
  // (där armen inte hänger fritt ens med bålen hemma, som när handen ännu är ute vid platsen, är det inte bålens att rätta)
  return o.w.map((_, j) => { if (j < 1 || j > o.till || fri(j, 0) || !fri(j, 1)) return 0;
    for (let i = 1; i < 20; i++) if (fri(j, i / 20)) return i / 20; return 1; });
}
/**
 * BÅLEN DÄR ARMEN BEHÖVER DEN: bålens (eller huvudets) andel av vägen hem i varje ruta. I källans mjuka takt (`bas`), utom där
 * högerarmen behöver bålen längre hem (`behov`, balensBehov): där har bålen kommit dit i tid, i högst `vMest` av vägen per ruta,
 * och går aldrig tillbaka (huvudet följer samma behov, i sin egen högsta fart). Den stannar inte heller på vägen: när den har
 * kommit före källans takt går den vidare med källans fart på det som är kvar (1 − andelen), som max(bas, behovet) stod den
 * still i sex rutor mitt på vägen och gick sedan igen (Danilos plats 3 kort 2). Allt jämnas över VILAN_SVANS.balenJamnas rutor
 * åt var håll (ett glidande medel, som inte går under behovet: behovet räknas från de rutorna före), så att farten inte byter på
 * en ruta. Hinner bålen inte dit från svansens första ruta (strax efter att handen har lämnat kortet, där behovet kan komma
 * fortare än bålen får gå) går den så fort den får och når behovet så snart den kan. Svaret: andelarna, och hur mycket som mest
 * de ligger före källans takt. Behöver armen inget före källans takt är svaret `bas` som det är.
 */
export function balensVag(bas: number[], behov: number[], vMest: number): {b: number[]; fore: number} {
  const N = bas.length, h = VILAN_SVANS.balenJamnas, krav = bas.map((_, j) => Math.max(0, ...behov.slice(j, j + h + 1)));
  const fram = new Array<number>(N).fill(0); let x = 0;
  for (let j = N - 1; j >= 0; j--) { x = Math.max(krav[j], x - vMest); fram[j] = x; }
  fram[0] = 0; for (let j = 1; j < N; j++) fram[j] = Math.max(fram[j - 1], Math.min(fram[j], fram[j - 1] + vMest));
  if (fram.every((y, j) => y <= bas[j] + 1e-9)) return {b: bas, fore: 0};
  const b0 = [0]; for (let j = 1; j < N; j++) b0.push(Math.max(bas[j], fram[j], b0[j - 1] + (bas[j] - bas[j - 1]) * (1 - b0[j - 1]) / Math.max(1e-9, 1 - bas[j - 1])));
  const b = b0.map((_, j) => { const w = Math.min(j, N - 1 - j, h); let s = 0; for (let i = j - w; i <= j + w; i++) s += b0[i]; return Math.min(1, s / (2 * w + 1)); });
  return {b, fore: Math.max(0, ...b.map((y, j) => y - bas[j]))};
}
