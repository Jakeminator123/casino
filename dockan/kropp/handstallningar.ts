// HANDBYTETS HANDSTÄLLNINGAR, SATTA FÖR HAND (Jakob 2026-11-30: "de få frames för händerna som tycks vara så svåra lite
// mera handkurerade ... borde rimligtvis alla klipp kunna bli bra"). Handbytet är samma få ögonblick i varje giv: vänstern
// drar kortet ur skon och skjuter det plant över filten, händerna möts, högern tar kortet mellan pekfingret och tummen,
// bär det inne i en lös näve, vänder det och lägger det under tummen, och vänstern går hem. Varje ögonblick är en
// ställning med namn här: fingrarnas och tummens leder i grader, handens lutning mot filten och, där handen håller
// kortet, var kortet sitter i den. dockan/verktyg/lyft-till-docka.ts går mellan ställningarna i lyftets takt (gången
// står i GANGEN nedan) och lägger dem på varje dockas egen hand (formAv), så en ändring här följer med i alla givar och
// alla dockor när rörelserna görs om (lyft-till-docka.ts --alla). Handledernas väg och takten är lyftets, inte härifrån.
// Här står också VILANS HAND (vilar, samma för båda händerna): handen liggande på filten i A1 och i väntorna.
//
// SÅ JUSTERAS EN STÄLLNING: ändra talen i STALLNINGAR (eller i KALLANS för en källa som gör annorlunda), se den med
//   node dockan/verktyg/stallning.ts <hand> <namn>      (lederna, topparna och, där handen håller kortet, hur långt varje
//                                                       fingertopp är från kortets yta; fel mot hand-rule.ts sägs)
// gör om rörelserna och titta i närbild (skillen granska-rorelse). Lederna hålls inom hand-rule.ts (LIMITS och TUMME).
// Ren: ingen I/O och ingen three.js.
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {FINGERS, between, type Axes} from './hand-pose.ts';
import {LIMITS, TUMME, fingerFrom} from './hand-rule.ts';

type Tre = [number, number, number];
/** Ett av tummens ben som riktning: grader ut åt tumsidan och ned åt handflatans håll. */
type Tum = [number, number];
/**
 * En hand i ett ögonblick. Vinklar i grader.
 *   fingrar  pekfingret, långfingret, ringfingret och lillfingret: knogen, mellanleden och ytterleden, böjda mot handflatan.
 *   spret    hur mycket varje finger spretar i knogen (0: fingrarna ihop, parallella med handen; + mot lillfingrets sida).
 *   tumme    tummens tre ben från roten ut (rotbenet, mellanbenet, ytterbenet), vart och ett som en riktning: `ut` grader åt
 *            tumsidan från handens riktning (minus: in över handflatan mot fingrarna) och `ned` grader åt det håll handflatan
 *            ser. Vinkeln mellan två ben är ledens böjning (hand-rule.ts TUMME: mellanleden högst 60, ytterleden 80).
 *   hand     handen mot filten, där ställningen bestämmer den (annars lyftets): handflatan nedåt, `lut` knogarna lägre än
 *            handleden, `rull` tumsidan nedåt (minus: tumsidan upp), riktad längs filten som lyftets hand och `langsRelingen`
 *            av vägen därifrån till att peka längs relingen åt dealerns vänster.
 *   kort     var kortet sitter i handen (Kortfaste).
 */
export type Stallning = {vad: string; fingrar: [Tre, Tre, Tre, Tre]; spret?: [number, number, number, number]; tumme: [Tum, Tum, Tum];
  hand?: {lut: number; rull: number; langsRelingen?: number}; kort?: Kortfaste};
/**
 * Kortet i handen som håller det. Riktningar i handens egna axlar som [fram längs handen, dit handflatan ser, åt tumsidan].
 *   nyp     mellan tummen och pekfingret: långsidan `l` och framsidans håll `n`, och var på kortet tumtoppens dyna ligger an
 *           mot framsidan (`tumme`: meter från kortets mitt längs långsidan och tvärs, plus mot den långsida som är åt
 *           handens fram); pekfingrets dyna ligger mot ryggen mitt emot. `overFilten`: hur högt kortets lägsta hörn är över
 *           filten i mötet (meter).
 *   under   under den lösa nävens fyra fingrar, ryggen mot dynorna: kortets mitt `inat` meter mot handleden från dynornas
 *           mitt, och långsidan vid pekfingret `bredvid` meter utanför pekfingret åt tumsidan. Tummen under den kanten.
 *   kant    på kant i vecket mellan tummen och pekfingret, framsidan mot tummen, som ligger an mot den: `tumme` är var på
 *           kortet tumtoppens dyna ligger (meter från kortets mitt längs långsidan, plus mot den bortre kortsidan, och
 *           tvärs, plus mot den långsida som är nedåt, från pekfingrets knoge).
 *   faller  kortet lutar med sin bortre långsida på filten där den ska ligga och faller plant kring den; tummen är fri
 *           strax över framsidan (spårningen: tummen vid kortets kant i ruta 8355–8356 och på framsidan först i 8357).
 *   tummen  plant på filten med framsidan upp, under tumtoppen: `fran` meter in från den bortre kortsidan och in från
 *           långsidan åt dealerns vänster.
 * `boj` är kortets buktning i greppet: pilhöjden tvärs kortet i meter, plus när mitten buktar ut åt framsidan (från
 * fingrarna), som Jakob såg det i filmen (2026-11-29: "Buktning åt exakt fel håll ... bara tvärtom", när mitten buktade
 * mot fingrarna).
 */
export type Kortfaste = ({slag: 'nyp'; l: Vec3; n: Vec3; tumme: [number, number]; overFilten?: number} | {slag: 'under'; inat: number; bredvid: number} | {slag: 'kant'; tumme: [number, number]} | {slag: 'faller'} | {slag: 'tummen'; fran: [number, number]}) & {boj?: number};

const rad = (d: number) => d * Math.PI / 180, grad = (r: number) => r * 180 / Math.PI;
/** Ett kort som står i handen: långsidan uppåt (från handflatan) lutad `bak` grader åt tumsidan och `snett` grader framåt längs handen, framsidan mot tumsidan. */
const staende = (bak: number, snett: number): {l: Vec3; n: Vec3} => {
  const l0: Vec3 = [0, -Math.cos(rad(bak)), Math.sin(rad(bak))], n: Vec3 = [0, Math.sin(rad(bak)), Math.cos(rad(bak))], fram: Vec3 = [1, 0, 0];
  return {l: unit(add(mul(l0, Math.cos(rad(snett))), mul(fram, Math.sin(rad(snett))))), n};
};
/**
 * Ett kort som ligger i handen, nästan plant med ryggen upp: långsidan tvärs handen, från tumsidan mot lillfingrets sida,
 * med änden vid lillfingret vriden `snett` grader framåt mot fingertopparna, och långsidan vid fingertopparna `lutar`
 * grader lägre än den vid handloven; framsidan åt handflatans håll. (Långsidan pekar åt lillfingrets sida: därifrån är det
 * kortast till hur kortet ligger när handen bär det, längs handen, så det vrids den vägen in under fingrarna.)
 */
const liggande = (lutar: number, snett: number): {l: Vec3; n: Vec3} => {
  const fram: Vec3 = [Math.cos(rad(lutar)), Math.sin(rad(lutar)), 0], n: Vec3 = [-Math.sin(rad(lutar)), Math.cos(rad(lutar)), 0], lill: Vec3 = [0, 0, -1];
  return {l: unit(add(mul(lill, Math.cos(rad(snett))), mul(fram, Math.sin(rad(snett))))), n};
};

/**
 * VILAN (A1), samma för båda händerna (Jakob 2026-11-30: händerna liggande på filten framför honom): handflatan ned med
 * handloven och pekfingrets knoge an mot filten, fingrarna ihop och nästan raka, tummen längs pekfingret. Handloven är
 * tjockare än knogarna (18,5 mot 10,5 mm under ledens mitt), så handflatan sluttar lite framåt och varje finger är
 * sträckt i knogen just så mycket att toppen ligger an mot filten (räknat på dockans hand 2026-11-30: topparnas undersida
 * 1,5–2,3 mm över filten; testet om vilan i tester/lyft-till-docka.test.ts håller det); mellan- och ytterleden lätt böjda. Tummens tre ben pekar 30,
 * 14 och 4 grader ut från handens riktning och 2 ned, så att toppen ligger på filten intill pekfingrets första ben. Var
 * handen ligger och hur den är riktad står i dockan/verktyg/lyft-till-docka.ts (VILAN, ankaret); lutningen räknas där.
 */
const VILAR: Stallning = {vad: 'vilan (A1): handen liggande på filten med handflatan ned, fingrarna ihop och nästan raka med topparna an mot filten, tummen längs pekfingret',
  fingrar: [[-11, 10, 6], [-3, 10, 6], [-2, 10, 6], [-9, 10, 6]], tumme: [[30, 2], [14, 2], [4, 2]]};
/**
 * Ställningarna. Högern (R) och vänstern (L) är dealerns egna. Det som är mätt står i orden: spårningen av kort och händer
 * i två givar (live-bj/data/spar/, filmens rutor i 60 per sekund) och arken över dem; resten är satt för hand efter dem.
 */
export const STALLNINGAR: {R: Record<string, Stallning>; L: Record<string, Stallning>} = {
  R: {
    vantar: {vad: 'högern väntar på kortet: vilar på filten, handflatan nedåt, fingrarna löst böjda och ihop (filmens ruta 8321–8331)',
      fingrar: [[14, 24, 12], [16, 26, 13], [18, 28, 14], [20, 30, 15]], tumme: [[30, 12], [24, 20], [18, 30]], hand: {lut: 0, rull: 0, langsRelingen: 0.6}},
    tar: {vad: 'överlämningen: högern tar kortet mellan pekfingrets och tummens toppar, de andra fingrarna löst krökta under handen (spårningen: tumtoppen och pekfingertoppen 14 mm isär i ruta 8336–8339 och 24 mm i 8341–8344, tummen mot kortets kant)',
      fingrar: [[43, 68, 30], [50, 70, 34], [54, 72, 36], [56, 74, 38]], tumme: [[26, 36], [22, 40], [-34, 55]], hand: {lut: -10, rull: 0, langsRelingen: 0.6},
      kort: {slag: 'nyp', ...staende(22, 15), tumme: [-0.028, -0.024], overFilten: 0.012, boj: 0.002}},
    bar: {vad: 'högern bär kortet: en lös näve med kortet inne i handen, ryggen mot de fyra fingrarnas dynor och tummen under kanten vid pekfingret (spårningen: pek-, lång- och ringfingret på ryggen i ruta 8347–8349)',
      fingrar: [[50, 70, 40], [54, 72, 42], [55, 65, 40], [58, 68, 42]], tumme: [[60, 53], [26, 48], [-49, 36]], hand: {lut: 4, rull: 0},
      kort: {slag: 'under', inat: 0.015, bredvid: 0.004, boj: 0.004}},
    vander: {vad: 'vändningen: kortet på kant i vecket mellan tummen och pekfingret, framsidan mot tummen, som ligger mot den (spårningen: tummen 3–25 mm från kortets mitt i ruta 8351–8355)',
      fingrar: [[58, 80, 48], [62, 82, 50], [62, 84, 50], [64, 84, 52]], tumme: [[64, 20], [4, 20], [-24, 30]], hand: {lut: 2, rull: 0},
      kort: {slag: 'kant', tumme: [-0.007, 0.015], boj: 0.002}},
    faller: {vad: 'kortet faller från på kant mot filten med framsidan upp, bredvid näven: tummen har sträckts ut åt sidan och är fri strax över kortet tills det ligger (filmens ruta 8355–8357: kortet faller de sista 56° på en ruta)',
      fingrar: [[64, 84, 50], [68, 86, 52], [68, 86, 52], [70, 86, 52]], tumme: [[60, -20], [44, 4], [12, 50]], hand: {lut: -2, rull: 0},
      kort: {slag: 'faller', boj: 0.001}},
    lagger: {vad: 'landningen: kortet plant under tummen, som skjuter det på plats och ligger kvar; handen en lös näve intill (filmens ruta 8357–8396)',
      fingrar: [[66, 86, 52], [70, 88, 54], [70, 88, 54], [72, 88, 54]], tumme: [[54, 10], [40, 20], [8, 62]], hand: {lut: -6, rull: 0},
      kort: {slag: 'tummen', fran: [0.014, 0.018]}},
    vilar: VILAR,
  },
  L: {
    vilar: VILAR,
    vidSkon: {vad: 'vänstern redo vid skon (A2.3): varken slapp eller lyft och spänd, fingrarna ihop och lätt böjda mot kortet i mynningen',
      fingrar: [[20, 26, 14], [18, 24, 13], [22, 28, 15], [26, 32, 16]], tumme: [[26, 14], [21, 22], [16, 32]]},
    drar: {vad: 'vänstern drar kortet ur skon: lång- och ringfingrets dynor mot kortets rygg (spårningen: tummen 10–50 mm utanför kortet från skon till bytet)',
      fingrar: [[16, 22, 12], [14, 20, 11], [18, 24, 13], [24, 30, 15]], tumme: [[28, 12], [22, 20], [17, 30]]},
    skjuter: {vad: 'vänstern skjuter kortet plant över filten med ryggen upp: fingrarna ihop och nästan raka, dynorna på kortet, inget finger pekar (filmens ruta 8321–8332)',
      fingrar: [[12, 20, 11], [14, 22, 12], [14, 22, 12], [18, 26, 13]], tumme: [[28, 8], [22, 14], [16, 22]], hand: {lut: 14, rull: 0}},
    lamnar: {vad: 'mötet: vänstern reser kortet mot högerns nyp, fingrarna ihop mot kortets övre del (spårningen: lång- och ringfingret på kortet i ruta 8336–8339)',
      fingrar: [[14, 22, 12], [16, 24, 13], [16, 24, 13], [20, 28, 14]], tumme: [[34, 4], [28, 10], [20, 18]], hand: {lut: 10, rull: 0}},
    slapper: {vad: 'vänstern släpper kortet: fingrarna drar sig löst krökta upp mot handflatan, inte utsträckta, så att kortet går fritt under dem när högern fäller in det (spårningen: vänsterns sista fingertopp lämnar kortet i ruta 8341, och handleden står kvar till 8346)',
      fingrar: [[36, 46, 24], [38, 48, 26], [40, 50, 26], [42, 52, 27]], tumme: [[30, 10], [24, 18], [18, 26]], hand: {lut: 14, rull: 0}},
    hem: {vad: 'vänstern hem till skon: avslappnad, fingrarna ihop och löst böjda, inget finger pekar',
      fingrar: [[22, 30, 15], [22, 30, 15], [24, 32, 16], [26, 34, 17]], tumme: [[28, 14], [22, 22], [17, 32]]},
  },
};
/** Det en källa gör annorlunda än Danilo, per hand och ställning: bara det som skiljer. */
export const KALLANS: Record<string, {R?: Record<string, Partial<Stallning>>; L?: Record<string, Partial<Stallning>>}> = {
  // FRASSES HANDBYTE (spårningen av hans giv till plats 4, live-bj/data/spar/frasse-plats-4-kort-1.json, och lyftet av samma
  // giv). Han reser knappt kortet: det är 7–18° från plant med ryggen upp och mitten 1,6–1,9 cm över filten i ruta
  // 44877–44881, med långsidan mot högerns handlov högst, och ligger tvärs högerns fingrar, långsidan mot spelarna (2–18°
  // från det i ruta 44864–44871, där kortet är sett plant). Vänstern skjuter det med handen platt och låg: handleden 3–4 cm
  // upp i lyftets ruta 56–61, mot Danilos 7–9 cm. Högerns tumme och pekfinger är vid kortets kant från ruta 44871, tummen
  // under och pekfingret över, och vänsterns fingertoppar ligger kvar på kortets bortre del till 44886.
  // (En R.tar med platt hand och kortet under alla fingrarna prövades 2026-11-30 och togs bort: kortet låg rutorna före vid
  // pekfingrets topp och hoppade in under handen, och vänstern måste in över högern. Här ligger kortet på tumsidan av
  // pekfingret, som i filmen, och glider dit under vänsterns fingrar: lyft-till-docka.ts, platt.)
  frasse: {
    R: {tar: {vad: 'Frasses överlämning: högern tar det nästan plana kortet nedifrån med tummen under kanten vid handloven och pekfingrets dyna på ryggen, kortet tvärs handen på tumsidan av pekfingret; handleden över kortet, fingrarna löst böjda ned mot det',
      fingrar: [[13, 21, 12], [15, 23, 13], [16, 24, 13], [24, 30, 16]], tumme: [[30, 46], [12, 44], [-22, 12]], hand: {lut: 10, rull: 0, langsRelingen: 0.6},
      kort: {slag: 'nyp', ...liggande(0, 15), tumme: [0.007, -0.026], overFilten: 0.014, boj: 0.001}}},
    L: {drar: {vad: 'Frasses drag ur skon: pek- och långfingrets dynor mot kortets rygg, ring- och lillfingret rakare och lillfingret lite ut, så att de går utanför kortets kant och inte genom det (hans hand kommer 5 cm längre åt hans höger till skon än Danilos)',
        fingrar: [[16, 22, 12], [14, 20, 11], [12, 16, 9], [8, 12, 7]], spret: [0, 0, 0, 8]},
      skjuter: {vad: 'Frasse skjuter kortet med handen platt och låg över filten, fingrarna ihop och nästan raka, dynorna på ryggen',
        fingrar: [[6, 12, 7], [7, 13, 7], [7, 13, 7], [10, 16, 8]], hand: {lut: 0, rull: 0}},
      lamnar: {vad: 'Frasses möte: vänsterns fingrar ligger kvar platt på kortets rygg medan högern lyfter kanten vid sin handlov',
        fingrar: [[6, 12, 7], [7, 13, 7], [7, 13, 7], [10, 16, 8]], tumme: [[28, 8], [22, 14], [16, 22]], hand: {lut: 2, rull: 0}},
      slapper: {vad: 'Frasse släpper kortet: handen platt och låg, fingrarna löst böjda; högern drar kortet åt sidan under dem',
        fingrar: [[14, 22, 12], [15, 23, 12], [16, 24, 13], [19, 27, 14]], hand: {lut: 0, rull: 0}},
      hem: {vad: 'Frasses vänster hem till skon: låg över filten (spårningen: handleden 3,7–8,8 cm upp på vägen), fingrarna ihop och löst böjda',
        fingrar: [[16, 24, 13], [16, 24, 13], [18, 26, 14], [20, 28, 15]], hand: {lut: 2, rull: 0}}},
  },
};
/**
 * GÅNGEN: vilken ställning varje hand har vid givens händelser, och rörelsen går mjukt mellan dem. Händelserna är lyftets
 * (lyft-till-docka.ts tiderna): framme vid skon, draget, kortet ute ur skon, mötet (bytets ruta), kortet inne i handen
 * (INNE rutor efter mötet), vändningen (kortets egen vändning ur spårningen: på kant mitt i den, fallande vid tre
 * fjärdedelar, VANT_VID) och kortet plant.
 * `rutor` räknas från händelsen. Före den första och efter den sista gäller den ställningen.
 */
export const GANGEN: {R: {vid: Handelse; rutor: number; stallning: string}[]; L: {vid: Handelse; rutor: number; stallning: string}[]} = {
  R: [{vid: 'motet', rutor: -4, stallning: 'vantar'}, {vid: 'motet', rutor: 0, stallning: 'tar'}, {vid: 'inne', rutor: 0, stallning: 'bar'}, {vid: 'paKant', rutor: 0, stallning: 'vander'}, {vid: 'faller', rutor: 0, stallning: 'faller'}, {vid: 'plant', rutor: 0, stallning: 'lagger'}],
  L: [{vid: 'draget', rutor: -4, stallning: 'vidSkon'}, {vid: 'draget', rutor: 0, stallning: 'drar'}, {vid: 'ute', rutor: 1, stallning: 'skjuter'}, {vid: 'motet', rutor: -4, stallning: 'skjuter'}, {vid: 'motet', rutor: 0, stallning: 'lamnar'}, {vid: 'motet', rutor: 2, stallning: 'slapper'}, {vid: 'motet', rutor: 7, stallning: 'hem'}],
};
export type Handelse = 'draget' | 'ute' | 'motet' | 'inne' | 'paKant' | 'faller' | 'plant';
/** Hur långt kortet är vänt i högerns hand vid de händelser som hör till vändningen (0 buret med ryggen mot fingrarna, 0,5 på kant, 1 plant med framsidan upp). */
export const VANT_VID: Partial<Record<Handelse, number>> = {inne: 0, paKant: 0.5, faller: 0.75, plant: 1};
/**
 * Hur kortet får ligga vridet i högerns hand kring handflatans normal när det läggs (grader; plus när kortets bortre
 * kortsida är vriden åt lillfingrets sida): ställningarna R.bar och R.vander är satta för det (stallning.ts --gir prövar
 * dem). Platsens håll mot handens ger i givarna −10 till 38; det som är över tar handen genom att vridas mot platsen.
 */
export const GIR_I_HANDEN: [number, number] = [-10, 12];
/** Hur många rutor efter mötet kortet är inne i högerns hand (högst till vändningen börjar). */
export const INNE = 4;

/** Ställningen `namn` för handen `sida` som källan `kalla` gör den (KALLANS över STALLNINGAR). */
export function stallning(sida: 'R' | 'L', namn: string, kalla?: string): Stallning {
  const s = STALLNINGAR[sida][namn]; if (!s) throw Error(`Ingen handställning heter ${sida}.${namn} (dockan/kropp/handstallningar.ts).`);
  return {...s, ...(kalla ? KALLANS[kalla]?.[sida]?.[namn] : undefined)};
}

/** Åt vilket håll tummen sitter i handens tredje axel (hand-pose.ts across): −1 i högern, +1 i vänstern. */
const tumsida = (bas: Vec3[]) => Math.sign(bas[1][2]) || 1;
/**
 * Ställningen `st` på en dockas hand: `bas` är dockans egen hand i sina axlar (hand-pose.ts local; vilken form som helst av
 * den: handflatans punkter och benens längder tas därifrån). Svaret är handens 21 punkter i samma axlar.
 */
export function formAv(bas: Vec3[], st: Stallning): Vec3[] {
  const S = bas.map(v => [...v] as Vec3), ts = tumsida(bas), len = (a: number, b: number) => length(sub(bas[b], bas[a]));
  for (let f = 1; f <= 4; f++) { const c = FINGERS[f], u = unit(sub(S[c[0]], S[0])), ihop = -grad(Math.atan2(u[2], u[0])), ut = (st.spret?.[f - 1] ?? 0) * -ts;
    fingerFrom(S, f, {flex: [...st.fingrar[f - 1]] as Tre, side: [ihop + ut, 0, 0]}, [1, 2, 3].map(j => len(c[j - 1], c[j]))).forEach((p, j) => { S[c[j + 1]] = p; }); }
  const c = FINGERS[0];
  st.tumme.forEach(([ut, ned], j) => { const d: Vec3 = [Math.cos(rad(ned)) * Math.cos(rad(ut)), Math.sin(rad(ned)), ts * Math.cos(rad(ned)) * Math.sin(rad(ut))]; S[c[j + 1]] = add(S[c[j]], mul(d, len(c[j], c[j + 1]))); });
  return S;
}
/** Vad i ställningen som går bortom vad en hand kan (hand-rule.ts LIMITS och TUMME), i ord; tom när allt håller. */
export function utanforLederna(st: Stallning): string[] {
  const ut: string[] = [], J = [LIMITS.mcp, LIMITS.pip, LIMITS.dip], namn = ['pekfingret', 'långfingret', 'ringfingret', 'lillfingret'], led = ['knogen', 'mellanleden', 'ytterleden'];
  st.fingrar.forEach((f, i) => f.forEach((v, j) => { if (v < J[j].flex[0] || v > J[j].flex[1]) ut.push(`${namn[i]} ${led[j]} ${v}° (${J[j].flex[0]} till ${J[j].flex[1]})`); }));
  st.spret?.forEach((v, i) => { if (Math.abs(v) > LIMITS.mcp.side) ut.push(`${namn[i]} spretar ${v}° (högst ${LIMITS.mcp.side})`); });
  const ben = st.tumme.map(([u, n]): Vec3 => [Math.cos(rad(n)) * Math.cos(rad(u)), Math.sin(rad(n)), Math.cos(rad(n)) * Math.sin(rad(u))]);
  [0, 1].forEach(j => { const v = Math.round(grad(Math.acos(Math.max(-1, Math.min(1, dot(ben[j], ben[j + 1])))))), most = (j ? TUMME.ip : TUMME.mcp)[1]; if (v > most) ut.push(`tummens ${j ? 'ytterled' : 'mellanled'} ${v}° (högst ${most})`); });
  return ut;
}
/**
 * Handens axlar när ställningen bestämmer dem (`st.hand`): handflatan nedåt, riktad längs filten som `a` (lyftets hand),
 * lutad och rullad som ställningen säger. Utan `st.hand` är det `a` själv. `ts` är tumsidan (−1 högern, +1 vänstern).
 */
export function riktad(a: Axes, st: Stallning, ts: number): Axes {
  const h = st.hand; if (!h) return a;
  const plan = (v: Vec3): Vec3 => unit([v[0], 0, v[2]]), F0 = plan(a.forward), Fl = h.langsRelingen ? unit([F0[0] + (1 - F0[0]) * h.langsRelingen, 0, F0[2] * (1 - h.langsRelingen)]) : F0;
  const F = unit([Fl[0] * Math.cos(rad(h.lut)), -Math.sin(rad(h.lut)), Fl[2] * Math.cos(rad(h.lut))]), ned: Vec3 = [0, -1, 0], P0 = unit(sub(ned, mul(F, dot(ned, F))));
  const tum = mul(cross(P0, F), ts), P = unit(sub(mul(P0, Math.cos(rad(h.rull))), mul(tum, Math.sin(rad(h.rull)))));
  return {forward: F, palm: P, across: cross(P, F)};
}
/** Axlarna en andel `k` av vägen mellan två ställningars (den kortaste vridningen). */
export const axlarMellan = (a: Axes, b: Axes, k: number): Axes => k <= 0 ? a : k >= 1 ? b : between(a, b, k);

/** En riktning i handens axlar [fram, handflatans håll, tumsidan] ut i rummet, för handen med axlarna `a` och tumsidan `ts`. */
export const urHandensAxlar = (v: Vec3, a: Axes, ts: number): Vec3 => add(add(mul(a.forward, v[0]), mul(a.palm, v[1])), mul(a.across, v[2] * ts));
/**
 * Kortet i en nypande hand (Kortfaste nyp) i rummet: handens 21 punkter `p`, dess axlar `a` och tumsida `ts`, tumtoppens
 * radie `topp` (meter; så långt är toppens punkt från det den rör). Kortets mitt, långsida och framsidans normal.
 */
export function kortINypet(p: Vec3[], a: Axes, ts: number, k: Extract<Kortfaste, {slag: 'nyp'}>, topp: number): {c: Vec3; l: Vec3; n: Vec3} {
  const l = unit(urHandensAxlar(k.l, a, ts)), n0 = urHandensAxlar(k.n, a, ts), n = unit(sub(n0, mul(l, dot(n0, l)))), tvars = cross(n, l);
  // (tvärs: plus mot den långsida som är åt handens fram)
  const t = dot(tvars, a.forward) >= 0 ? 1 : -1, yta = sub(p[4], mul(n, topp + CARD.thickness / 2));
  return {c: sub(sub(yta, mul(l, k.tumme[0])), mul(tvars, t * k.tumme[1])), l, n};
}

const mjukt = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const vriden = (v: Vec3, axis: Vec3, angle: number): Vec3 => add(add(mul(v, Math.cos(angle)), mul(cross(axis, v), Math.sin(angle))), mul(axis, dot(axis, v) * (1 - Math.cos(angle))));
/** Kortet i handens egna axlar (hand-pose.ts local): mitten mot handleden, långsidan och framsidans normal. */
export type Grepp = {c: Vec3; l: Vec3; n: Vec3};
/**
 * KORTET I HÖGERNS HAND FRÅN NYPET TILL DET PLANA, i handens egna axlar (hand-pose.ts local), fäst i handens
 * kontaktpunkter så att det går med fingrarna och inget finger går genom det:
 *   nypet    i mötet sitter kortet mellan tummens och pekfingrets dynor (`nyp`: ställningen R.tar, kortINypet).
 *   in       därifrån fälls det in under fingrarna (andelen k) kring pekfingrets topp, som ligger an mot ryggen hela vägen.
 *   vand     buret (vänt 0) ligger det under den lösa nävens fingrar med ryggen mot den lägsta dynan (R.bar, Kortfaste
 *            under). Det vänds kring den långsida som ligger vid pekfingret: fram till på kant (vänt 0,5) går det mot
 *            ställningen R.vander (under tumtoppens dyna, Kortfaste kant) och hålls på ryggens sida fritt från fingrarna där
 *            de är i rutan; från på kant går det till att luta med sin bortre långsida där den ska ligga (R.faller), och
 *            faller plant kring den (vänt 1), där tummen ligger på det (`land`).
 * `former` är ställningarna på dockans hand (formAv), `land` kortet plant under tummen: mitten, långsidan, framsidans
 * normal, tvärleden `a` åt tumsidan och tummens plats på kortet längs långsidan och tvärs (given bestämmer det: kortet läggs
 * åt det håll platsen har, så kortets vinkel kring handflatans normal följer given och resten handen). `S` är handens
 * form i rutan, `radie` hur tjock punkten k ritas, `luft` tumtoppens luft över kortet.
 */
export function hogernsGrepp(former: {tar: Vec3[]; bar: Vec3[]; vander: Vec3[]}, faste: {bar?: Kortfaste; vander?: Kortfaste}, nyp: Grepp & {a: Vec3}, land: Grepp & {a: Vec3; tumme: [number, number]}, radie: (k: number) => number, luft: number) {
  const fb = faste.bar, fv = faste.vander; if (fb?.slag !== 'under' || fv?.slag !== 'kant') throw Error('Ställningen R.bar ska ha kortet under fingrarna (slag under) och R.vander på kant (slag kant).');
  const {l: lH, n: nH, a: aH} = land, HK = CARD.height, WK = CARD.width, T = CARD.thickness, sB = former.bar, sV = former.vander, rTum = radie(4) + luft + T / 2;
  const hall = dot(vriden(aH, lH, Math.PI / 2), nH) < 0 ? 1 : -1, psi = (v: number) => hall * Math.PI * (1 - v), nVid = (v: number) => vriden(nH, lH, psi(v)), aVid = (v: number) => vriden(aH, lH, psi(v));
  // (buret: ryggen mot den lägsta dynan, mitten `inat` mot handleden från dynornas mitt, långsidan vid pekfingret `bredvid` utanför det)
  const under = [6, 7, 8, 10, 11, 12, 14, 15, 16], rygg = Math.min(...under.map(k => dot(sB[k], nH) - radie(k)));
  const Q0 = add(add(mul(lH, under.reduce((sum, k) => sum + dot(sB[k], lH), 0) / under.length - fb.inat), mul(aH, Math.max(...[5, 6, 7, 8].map(k => dot(sB[k], aH))) + fb.bredvid)), mul(nH, rygg - T / 2));
  const cUnder = add(Q0, mul(aVid(0), WK / 2));
  // (på kant: under tumtoppen i ställningen R.vander)
  const medTummen = (S: Vec3[], v: number, pa: [number, number]): Vec3 => sub(sub(sub(S[4], mul(nVid(v), rTum)), mul(lH, pa[0])), mul(aVid(v), pa[1]));
  const cKant = medTummen(sV, 0.5, fv.tumme);
  /** Kortet flyttat ut åt framsidan så långt att inget finger i formen `S` går in i ryggen. */
  const friFranFingrarna = (c: Vec3, v: number, S: Vec3[]): Vec3 => { const n = nVid(v), a2 = aVid(v); let ut = 0;
    for (let k = 5; k <= 20; k++) { const q = sub(S[k], c), r = radie(k); if (Math.abs(dot(q, lH)) > HK / 2 + r * 0.5 || Math.abs(dot(q, a2)) > WK / 2 + r * 0.5) continue; const d = -dot(q, n); if (d > -r) ut = Math.max(ut, r + T / 2 + 0.0003 - d); }
    return ut > 0 ? add(c, mul(n, ut)) : c; };
  /** Kortet flyttat ut åt ryggen så långt att tummen i formen `S` inte går in i framsidan. */
  const friFranTummen = (c: Vec3, v: number, S: Vec3[]): Vec3 => { const n = nVid(v), a2 = aVid(v); let ut = 0;
    for (const k of [3, 4]) { const q = sub(S[k], c), r = radie(k); if (Math.abs(dot(q, lH)) > HK / 2 + r * 0.5 || Math.abs(dot(q, a2)) > WK / 2 + r * 0.5) continue; const d = dot(q, n); if (d > -r) ut = Math.max(ut, r + T / 2 + luft - d); }
    return ut > 0 ? sub(c, mul(n, ut)) : c; };
  /**
   * Kortet flyttat fram längs sin långsida så långt att tummens två inre ben i formen `S` går bakom dess bakre kortsida och
   * inte genom dess hörn (högst 3 cm): medan kortet vänds upp på kant går tummen från att gripa om långsidan till att
   * ligga mot framsidan, och dess rot passerar då kortets bakre hörn. Bara medan kortet ännu är lyft (före på kant): nere
   * vid filten skulle det skjutas in i ett kort som redan ligger på platsen intill.
   */
  const fram = Math.sign(lH[0]) || 1, friFranTumroten = (c: Vec3, v: number, S: Vec3[]): Vec3 => { const n = nVid(v), a2 = aVid(v), m = radie(2) * 0.85; let ut = 0;
    for (const [x, y] of [[1, 2], [2, 3]]) for (let i = 0; i <= 4; i++) { const q = sub(add(S[x], mul(sub(S[y], S[x]), i / 4)), c), uu = fram * dot(q, lH); if (Math.abs(dot(q, n)) > radie(2) || Math.abs(dot(q, a2)) > WK / 2 + m || uu > 0) continue; ut = Math.max(ut, uu + HK / 2 + m); }
    return ut > 0 ? add(c, mul(lH, fram * Math.min(ut, 0.03))) : c; };
  // (från på kant till plant: kortet går från tummen i vecket till att luta med sin bortre långsida där den ska ligga
  // (R.faller, vänt VANT_VID.faller), och faller sedan plant kring den långsidan)
  const vF = VANT_VID.faller!, lutar = (v: number): Vec3 => sub(add(land.c, mul(aH, WK / 2)), mul(aVid(v), WK / 2));
  // (in under fingrarna, och från buret till på kant: kring pekfingrets topp, som ligger mot ryggen; var på kortet toppen
  // ligger och hur långt från ryggen går rakt mellan de två ändarnas)
  const A = {forward: nyp.l, palm: nyp.n, across: nyp.a}, B = {forward: lH, palm: nVid(0), across: aVid(0)}, kryss = Math.sign(dot(cross(nyp.n, nyp.l), nyp.a)) || 1;
  const pekPa = (S: Vec3[], c: Vec3, l: Vec3, n: Vec3, a2: Vec3) => { const q = sub(S[8], c); return [dot(q, l), dot(q, a2), -dot(q, n)]; }, p0 = pekPa(former.tar, nyp.c, nyp.l, nyp.n, nyp.a), p1 = pekPa(sB, cUnder, lH, nVid(0), aVid(0));
  const pK = pekPa(sV, cKant, lH, nVid(0.5), aVid(0.5));
  const kringPekfingret = (v: number, S: Vec3[]): Vec3 => { const k = mjukt(v / 0.5), p = p1.map((x, i) => x + (pK[i] - x) * k); return add(sub(sub(S[8], mul(lH, p[0])), mul(aVid(v), p[1])), mul(nVid(v), p[2])); };
  const inn = (k: number, S: Vec3[]): Grepp => { const R = between(A, B, Math.max(0, Math.min(1, k))), l = R.forward, n = R.palm, a2 = mul(cross(n, l), kryss), p = p0.map((x, i) => x + (p1[i] - x) * k);
    return {c: add(sub(sub(S[8], mul(l, p[0])), mul(a2, p[1])), mul(n, p[2])), l, n}; };
  const vand = (v: number, S: Vec3[]): Grepp => { const w = mjukt((v - 0.5) / (vF - 0.5)), m = medTummen(S, Math.min(v, vF), fv.tumme);
    const c = v >= vF ? lutar(v) : v >= 0.5 ? friFranTummen(add(m, mul(sub(lutar(v), m), w)), v, S) : friFranFingrarna(kringPekfingret(v, S), v, S);
    return {c: v > 0 && v < 0.5 ? friFranTumroten(c, v, S) : c, l: lH, n: nVid(v)}; };
  return {nyp: {c: nyp.c, l: nyp.l, n: nyp.n} as Grepp, inn, vand};
}
/**
 * TUMMEN AN MOT KORTET: handens form `S` med hela tummen vriden kring sin rot (sadelleden; de yttre lederna behåller sin
 * böjning, så ingen led knäcks) så att tumtoppens dyna ligger an mot kortets framsida i greppet `g`, högst `mest` grader.
 * Där toppen redan ligger an, eller är utanför kortets kanter, är formen som den var.
 */
export function tummenAn(S: Vec3[], g: Grepp, a: Vec3, radie: (k: number) => number, luft: number, mest = 20): Vec3[] {
  const c = FINGERS[0], rot = S[c[0]], r = radie(c[3]) + luft + CARD.thickness / 2, over = (q: Vec3) => dot(sub(q, g.c), g.n) - r;
  const q0 = sub(S[c[3]], g.c); if (Math.abs(dot(q0, g.l)) > CARD.height / 2 + 0.004 || Math.abs(dot(q0, a)) > CARD.width / 2 + 0.004) return S;
  const d0 = over(S[c[3]]); if (Math.abs(d0) < 0.0003) return S;
  // (axeln: tvärs tummen i kortets plan, så att toppen går rakt mot eller från ytan)
  const arm = sub(S[c[3]], rot), ax0 = cross(arm, g.n); if (length(ax0) < 1e-9) return S; const ax = unit(ax0);
  const vrid = (v: number) => S.map((p, k) => k === c[1] || k === c[2] || k === c[3] ? add(rot, vriden(sub(p, rot), ax, v)) : p);
  let lo = -rad(mest), hi = rad(mest); const f = (v: number) => over(vrid(v)[c[3]]), flo = f(lo), fhi = f(hi);
  if (flo * fhi > 0) return vrid(Math.abs(flo) < Math.abs(fhi) ? lo : hi);
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) * flo <= 0) hi = m; else lo = m; }
  return vrid((lo + hi) / 2);
}
