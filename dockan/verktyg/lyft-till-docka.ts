// Ett lyft ur livebordets film (live-bj/data/lyft/) lagt på en docka vid livebordet (grunddockan eller en persons docka,
// dockan/kropp/doll.ts LIVE_DOLLS) som en rörelse dockan kan spela, i dockans eget format (med minen i fältet a) och i
// livebordets linsvärld (standarden/table-live.ts). Dockan bär båda dealrarnas rörelser (Danilos och Frasses, källorna i filmen) i
// en samling (korSamling nedan), källan sist i namnet (<dealer>: danilo, frasse; <docka>: grund eller en persons docka):
//   dockan/rorelser/lyft-<docka>-till-bytet-<dealer>.json   kortet ur skon till handbytet (A2.3 till A2M): samma för alla platser
//   dockan/rorelser/lyft-<docka>-bytet-p<n>-<dealer>.json   bytet till kortplatsen P<n>.C1 och hem (A2M till A2.3); -bytet-p<n>c2 till P<n>.C2;
//                                                            -bytet-p<n>c3 … c7 till radens senare kort, från en källa (RADKORT)
//   dockan/rorelser/lyft-<docka>-p<n>-<dealer>.json         hela given till P<n>.C1 (de två efter varandra, A2.3 till A2.3); -p<n>c2 till P<n>.C2
//   dockan/rorelser/lyft-<docka>-hem-till-skon-p<n>-<dealer>.json    svans till given (kort 1 och 2): från rutan där handen står stillast vid kortet hem till
//                                                            A2.3 med källans vridning; -hem-till-bytet-p<n>-<dealer> direkt till nästa
//                                                            handbyte (A2M). Egna filer bredvid given, som står orörd (svansarna, sist)
//   dockan/rorelser/ankare-byte-<docka>-<dealer>.json       handbytet (A2M), ett per dealer
//   dockan/rorelser/lyft-<docka>-vantan-<dealer>-<n>.json   en väntan i vilan (A1): händerna ligger i vilan och lever lite (VANTAN), huvudet, blicken och minen är källans
//   dockan/rorelser/lyft-<docka>-vila-<dealer>-<n>.json     en kort slinga genom vilan (A1 till A1): ett stycke ur en väntan, källans huvud, blick,
//                                                            min och handled, och en liten egen gest i händerna (VILSLINGOR)
//   dockan/rorelser/lyft-<docka>-till-skon.json             ur vilan till skon (A1 till A2.3), och lyft-<docka>-hem.json tillbaka: vårt eget
//   dockan/rorelser/ankare-vila-<docka>.json                vilan (A1, vår egen: VILAN), och ankare-skon-<docka>.json redo vid skon (A2.3, ur filmen)
//   dockan/rorelser/samling-<docka>.json                    varianterna per kortplats, äkta eller omriktade, och förvalet
//   (rörelserna säger sina ankaren i fältet ankare; huvudets eget mål står i rutornas hv, ögonens i g)
//   Grunddockan (doll.ts GRUND) har samlingen på sin kropp, och en persons docka (doll.ts persondocka: grunddockan skalad efter
//   personen) samma samling på sin.
//
//   node dockan/verktyg/lyft-till-docka.ts --alla                     grunddockans samling och varje persons (kropp/persondockor.ts), ur
//                                                                     lyften i live-bj/data/lyft/
//   node dockan/verktyg/lyft-till-docka.ts --docka <namn>             bara samlingen för grunddockan (grund) eller en persons docka
//        [--lyft <mapp>] [--ut <mapp>]                                lyften ur en annan mapp, rörelserna till en annan (för att pröva;
//                                                                     mapparna räknas från där kommandot körs, allt annat från repots rot;
//                                                                     LYFT_KALLOR=1 skriver där också varje källas hela giv, lyft-<docka>-kalla-<giv>)
//
// DET RÅA LYFTET ÄR SANNINGEN OM VAR HÄNDERNA ÄR (Jakob 2026-11-27, om vänsterhanden i bytet: "en kvarleva från gamla dockan
// eller förra standarddockans rörelsemönster"). Inget här kommer ur den förra standarddockans koreografi (borttagen 2026-11-28): inga egna
// nyckellägen; kortet på högkant med ryggen mot kameran i bytet och nypet i högern är den riktiga dealerns (filmen ruta 48–52). Den riktiga dealerns, ruta för ruta: handledernas
// väg (lyftets, jämnad lugnt där handen är stilla och lätt där den rör sig, se lugna), händernas vinkel (lyftets, med de
// rutor där MediaPipe vänder handen bort och jämnad likadant), fingrarnas form (lyftets riktningar på dockans ben, inom
// hand-rule.ts LIMITS), axlarnas och huvudets rörelse, minen och TIDEN (när vänsterhanden är vid skon, när kortet lämnar
// skon, bytet, när högerns handled stannar vid platsen). Kortet följer händerna, efter spårningen av kort och händer i
// filmens 60 rutor i sekunden (live-bj/data/spar/, SPARAT nedan): i skon tills vänstern drar ut det, plant under vänsterns
// fingrar över filten till högerns fingertoppar, rest mellan händerna bara i bytet (Danilos nästan på högkant en tiondels
// sekund, Frasses knappt), och sedan i HÖGERNS HAND: taget mellan pekfingrets och tummens toppar, fällt in under den lösa
// nävens fyra fingrar med ryggen mot dem, vänt ett halvt varv kring långsidan vid pekfingret, så att det står på kant i
// vecket mellan tummen och pekfingret med framsidan mot tummen, och ned plant under tummen, som skjuter det den sista
// biten och ligger kvar på det tills handen lyfter. Kortet buktar lite i greppet (rutans card.b). Vänstern går efter bytet
// lågt och rakt tillbaka till skon i källans fart.
// HÄNDERNAS FORM I EN GIV ÄR SATT FÖR HAND (Jakob 2026-11-30): fingrarnas och tummens leder, handens lutning mot filten och
// kortets plats i handen är ställningarna i dockan/kropp/handstallningar.ts, och rörelsen går mellan dem i lyftets takt.
// VÅRT EGET, och märkt: dockans ben och mått (doll.ts); vilan (A1, dockan/rorelser/ankare-vila-<docka>.json: händerna liggande
// på filten framför honom, VILAN och handställningen vilar, Jakobs val 2026-11-30) och fingrarnas små lyftningar i en väntan
// (VANTAN); spärren mot rullen vid hans kant i rörelserna vid vilan (overBordet, urRullen, iRullen); bryggorna mellan ankaret och lyftet
// i början och slutet (en mjuk rörelse i stilens fart, rörelsens made.faser säger var); händernas ställningar i en giv
// (handstallningar.ts: lyftets fingrar och handvinkel är osäkra där); handledens djup
// längs synlinjen (en jämn kurva); rättningar vid en kontakt, högst KONTAKT (2 cm) och bara i de rutorna; bålens lutning där
// armen inte når (kropp/lyft.ts rackvidd och bal, jämnad) och axeln som skjuts fram mot handen (axelnFram, jämnad); blicken (ett mål per stycke ur lyftets fält blick, blickMal);
// armbågen (body.ts arm; dess vinkel kring linjen axel–handled väljs för hela rörelsen på en gång, armbagensVag: så nära
// lyftets armbåge i bilden som kroppen tillåter, med underarmen över filten och rullen längs bordets kant, armen utanför
// bålen, handen nära underarmens linje och armbågen där axeln når, och varje ruta nära den förra: det håller för vilken
// kropp som helst, dockan/verktyg/kropp-prov.ts prövar det); högerns väg böjd mot där den riktiga dealerns kort låg
// (kortetIFilmen, siktat). Kortet
// läggs aldrig till rätta: det ligger där handen lägger det, i den vinkel det kom. Det rättningarna inte når står i made.chosen
// och i lyft-kolla.ts, som fynd om lyftet eller bordet.
// Kontrollen är dockan/verktyg/lyft-kolla.ts.
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {CARD, add, cross, dot, length, mul, sub, unit, type Vec3} from '../../standarden/space.ts';
import {LIVE, LIVE_CAMERA, liveSee, liveShoeCard} from '../../standarden/table-live.ts';
import {arm, turned} from '../kropp/body.ts';
import {GRUND, dollFrame, dollNamed, type Doll} from '../kropp/doll.ts';
import {PERSONDOCKOR} from '../kropp/persondockor.ts';
import {axesOf, between, local, placed, type Axes} from '../kropp/hand-pose.ts';
import {FINGERS} from '../kropp/hand-pose.ts';
import {LIMITS, bendsOf, fingerFrom, handFaults} from '../kropp/hand-rule.ts';
import {GANGEN, GIR_I_HANDEN, INNE, VANT_VID, axlarMellan, formAv, hogernsGrepp, kortINypet, riktad, stallning, tummenAn, type Handelse, type Stallning} from '../kropp/handstallningar.ts';
import {BALL, REN, bal, formMellan, jamnVag, mjuk, rackvidd, skivan, smooth, underarmLuft, type Kant} from '../kropp/lyft.ts';

const CASINO = fileURLToPath(new URL('../../', import.meta.url)); // repots rot, hittad från verktygets egen plats
export const DATA = path.join(CASINO, 'dockan/rorelser'), LYFT = path.join(CASINO, 'live-bj/data/lyft');

// ---- typerna --------------------------------------------------------------------------------------------------------
export type Kort = {c: Vec3; l: Vec3; n: Vec3};
type Hand = {a: Axes; w: Vec3; S: Vec3[]};
export type Limb = {s: Vec3; e: Vec3; w: Vec3; k: number; p: Vec3[]};
/** En ruta: card.b (om den finns) är kortets böjning, pilhöjden i meter tvärs kortet (böjt kring långsidan) och längs det, mitten ut åt framsidan positivt; ett kort utan b är plant. g är blickpunkten (ögonen), hv (om den finns) punkten huvudet vänds mot, ht (om den finns) huvudets tippning i grader (toppen mot dockans egen höger positiv): då bär ögonen blicken och huvudet rör sig som dealerns. */
export type Frame = {card: Kort & {id: number; b?: [number, number]}; R: Limb; L: Limb; h: Vec3; g: Vec3; hv?: Vec3; ht?: number; a: Record<string, number>};
type LyftLimb = {s: Vec3; e: Vec3; w: Vec3; p: Vec3[] | null};
export type LyftRuta = {t: number; blick?: string; R: LyftLimb; L: LyftLimb; h: Vec3 | null; g: Vec3 | null; hv?: Vec3 | null; huvud?: Vec3 | null; ansikte?: Vec3 | null; a: Record<string, number> | null; card?: {c: Vec3 | null; l: Vec3 | null; n: Vec3 | null; seen: boolean} | null};
/** En av de riktiga dealrarna i filmen, källorna, vid namn (LIVE.dealer.styles): danilo eller frasse. Ett lyft heter efter honom (live-bj/data/lyft/<källa>-…). */
export type Kallnamn = keyof typeof LIVE.dealer.styles;
export type Lyft = {dealer: Kallnamn; to?: string; kind?: string; left_at?: string; right_at?: string; film_seconds: number[]; fps: number; frameCount: number; leavesShoe?: number; rests?: number; hands?: string; frames: LyftRuta[]};
type Stil = {face: {shapes: Record<string, {verdict: string; usual: number}>}; speed: Record<string, {top_m_s?: {best?: {median: number}}}>};
type Sida = 'R' | 'L';
/** Vad en hand gör i en ruta, i rörelsens made.hand: v vilan (ankaret), b en brygga mellan ankaret och lyftet, l lyftet, k lyftet med en kontakträttning. */
export type Kalla = 'v' | 'b' | 'l' | 'k' | 'a';
export type Fas = {fran: number; till: number; vad: string; kalla: 'ankaret' | 'brygga' | 'lyftet'};

// ---- småsaker -------------------------------------------------------------------------------------------------------
const FPS = 30, UP: Vec3 = [0, 1, 0], HK = CARD.height, WK = CARD.width, T = CARD.thickness;
/** Det största en kontakt får flytta en hand från lyftet (meter): behövs mer är det ett fynd om lyftet eller bordet. */
export const KONTAKT = 0.02;
/** Hur många rutor kroppen tar på sig att resa sig från skon till vilan, sedan händerna är hemma (domaren: minst en halv sekund; dealerns huvud är 6–7 cm lägre medan han ger). */
const KROPP_HEM = 24;
/** Hur många rutor kroppen minst tar på sig att resa sig ur givens lutning till ankaret vid skon, sedan högern har lämnat kortet. */
const KROPP_GIV = 24;
const SIDOR: [Sida, number][] = [['R', 1], ['L', -1]];
const r4 = (v: Vec3): Vec3 => v.map(x => Math.round(x * 10000) / 10000) as Vec3;
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, mul(sub(b, a), t));
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const rad = (d: number) => d * Math.PI / 180, grad = (r: number) => r * 180 / Math.PI;
/**
 * Huvudets vinklar som dealerns i lyftet (live-bj/verktyg/lyft.py huvud): nick (ned positivt), vridning (mot dealerns egen
 * vänster positivt) och tippning (toppen mot hans egen höger positivt), i grader från vilan där han ser in i kameran.
 * huvudMot ger punkten huvudet i h vänds mot med de vinklarna, räknad som lyft.py räknar dealerns: från hållet mot
 * livebordets kamera, på kamerans avstånd (så att vinklarna noll är kameran själv, som i vilan).
 */
const KAMERA: Vec3 = [0, LIVE_CAMERA.height, 0];
const huvudMot = (h: Vec3, v: Vec3): Vec3 => { const c = sub(KAMERA, h), a = Math.atan2(c[0], c[2]) + rad(v[1]), low = Math.atan2(-c[1], Math.hypot(c[0], c[2])) + rad(v[0]);
  return add(h, mul([Math.sin(a) * Math.cos(low), -Math.sin(low), Math.cos(a) * Math.cos(low)], length(c))); };
/** En ton 0–1 med jämn fart i mitten (en fjärdedel upp i fart, en fjärdedel ned): högsta farten är 4/3 av medelfarten. */
const jamnTon = (u: number) => { const x = clamp01(u), a = 0.25, v = 1 / (1 - a); return x < a ? v * x * x / (2 * a) : x > 1 - a ? 1 - v * (1 - x) ** 2 / (2 * a) : v * (a / 2 + x - a); };
const r1 = (x: number) => Math.round(x * 10) / 10;
/** En riktnings höjd (upp positivt) och sida (mot bildens höger, dealerns vänster, positivt) i grader, och riktningen ur dem. */
const hojdSida = (d: Vec3): [number, number] => { const u = unit(d); return [grad(Math.asin(clamp(u[1], -1, 1))), grad(Math.atan2(u[0], u[2]))]; };
const ritningAv = (hojd: number, sida: number): Vec3 => [Math.cos(rad(hojd)) * Math.sin(rad(sida)), Math.sin(rad(hojd)), Math.cos(rad(hojd)) * Math.cos(rad(sida))];
/** Hur riktningen a ligger mot riktningen b: höjd och sida i grader (sidan inom ±180), som en Vec3 med noll sist. */
const vinkelSkillnad = (a: Vec3, b: Vec3): Vec3 => { const x = hojdSida(a), y = hojdSida(b); let s = x[1] - y[1]; while (s > 180) s -= 360; while (s < -180) s += 360; return [x[0] - y[0], s, 0]; };
/** Blickpunkten för ett huvud i h som vetter mot hv, med ögonen vridna `ogon` (höjd, sida i grader) i huvudet: en meter ut. */
const blickAv = (h: Vec3, hv: Vec3, ogon: Vec3): Vec3 => { const [p, s] = hojdSida(sub(hv, h)); return add(h, ritningAv(p + ogon[0], s + ogon[1])); };
/**
 * Dockans nick mot kameran (huvudMot, grader) och vad ansiktsnätet läser på hennes film genom livebordets kamera
 * (live-bj/verktyg/lyft.py dockhuvud; mätt 2026-11-27 med huvudet låst i Danilos ankare vid skon). Dealerns nick läses av
 * samma nät (lyftets ansikte), så dockans nick är den som ger samma tal: domaren ser med nätet och ögat, inte med lyftets
 * vila. Över 40° tar halsen inte mer (figure-model.ts HEAD.most).
 */
const NICK_NAT: [number, number][] = [[0, 11.0], [10, 18.9], [20, 27.2], [30, 33.5], [40, 41.4]];
const nickFranNat = (m: number) => { const k = NICK_NAT, i = m <= k[1][1] ? 0 : m >= k[k.length - 2][1] ? k.length - 2 : k.findIndex((p, j) => j < k.length - 1 && m >= p[1] && m <= k[j + 1][1]);
  const [a, b] = [k[i], k[i + 1]]; return a[0] + (m - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); };
/** Huvudets ton till och från ankaret: högst så många grader per ruta vrider tonen själv huvudet, tillbaka till ankaret i slutet och (ovanpå dealerns egen rörelse) från det i början. */
const HUVUD_UT = 1.0, HUVUD_IN = 0.45;
const huvudTonLangd = (grader: number, fart: number) => Math.max(16, Math.ceil(4 / 3 * grader / fart));
/**
 * Var huvudet i slutet börjar gå från dealerns till ankarets (e0: inte före rutan fran, inte efter lyftets sista) och hur
 * lång rörelsen då blir (N, minst N0): så sent som möjligt utan att rörelsen blir längre än den måste, och tonen vrider
 * huvudet högst HUVUD_UT grader per ruta eller dealerns egen högsta fart i lyftet om den är större. Får rörelsen inte bli
 * längre (en väntan) är det rutan som behöver minst, och tonen får gå fortare.
 */
function huvudetsSlut(HV: Vec3[], A: Vec3, fran: number, N0: number, forlang: boolean) {
  const fart = Math.max(HUVUD_UT, ...HV.slice(1).map((x, i) => length(sub(x, HV[i])))), sist = Math.min(HV.length - 1, forlang ? HV.length - 1 : N0 - 2);
  let bast = {e0: Math.min(fran, sist), N: Infinity};
  for (let e = Math.min(fran, sist); e <= sist; e++) { const N = Math.max(N0, e + huvudTonLangd(length(sub(HV[e], A)), fart) + 1); if (N <= bast.N) bast = {e0: e, N}; }
  return forlang ? bast : {e0: bast.e0, N: N0};
}
const flat = (v: Vec3): Vec3 => unit([v[0], 0, v[2]]);
const mitt = (a: Vec3, b: Vec3): Vec3 => mul(add(a, b), 0.5);
const vinkel = (a: Vec3, b: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b)))));
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const medianV = (v: Vec3[]): Vec3 => [0, 1, 2].map(k => median(v.map(p => p[k]))) as Vec3;
const begrans = (v: Vec3, m: number): Vec3 => length(v) > m ? mul(unit(v), m) : v;
const punkter = (h: Hand) => placed(h.S, h.a, h.w);
const toppMitt = (h: Hand) => { const p = punkter(h); return mitt(p[8], p[12]); };
const kring = (v: Vec3, o: Vec3, ax: Vec3, x: number) => add(o, turned(sub(v, o), ax, x));
const vridAxlar = (A: Axes, ax: Vec3, x: number): Axes => ({forward: turned(A.forward, ax, x), palm: turned(A.palm, ax, x), across: turned(A.across, ax, x)});
const vridHand = (h: Hand, o: Vec3, ax: Vec3, x: number): Hand => ({a: vridAxlar(h.a, ax, x), w: kring(h.w, o, ax, x), S: h.S});
const flyttHand = (h: Hand, d: Vec3): Hand => ({...h, w: add(h.w, d)});
const flyttKort = (k: Kort, d: Vec3): Kort => ({...k, c: add(k.c, d)});
const kortHorn = (k: Kort): Vec3[] => { const a = cross(k.n, k.l); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => add(add(k.c, mul(k.l, u * HK / 2)), mul(a, v * WK / 2))); };
const kortLagst = (k: Kort) => Math.min(...kortHorn(k).map(p => p[1])) - T / 2;
const sha = (fil: string) => createHash('sha256').update(readFileSync(fil)).digest('hex').slice(0, 12);
/** Handens lägsta fingertopp (pek-, lång- eller ringfingrets undersida), höjden över filten: den som ligger an när fingrarna vilar på något. */
const lagstaTopp = (h: Hand) => { const p = punkter(h); return Math.min(...[8, 12, 16].map(k => p[k][1] - BALL(k))); };
/**
 * Var vänsterns fingertoppar (mitten mellan pek- och långfingrets toppar) är mot kortet `K` medan det reses i bytet (andelen
 * s: 0 plant med ryggen upp, 1 rest): på ryggen nära den övre kortsidan medan kortet ligger, runt kortsidan medan det reses,
 * och bakom kortet mot framsidans övre del när det står (spårningen: långfingret mot framsidan 24 mm över kortets mitt i
 * ruta 8336–8339). Så går fingrarna runt kortets kant och aldrig genom det. Ett kort som knappt reses (`rest` falskt,
 * Frasses) har fingrarna kvar på ryggen, nära den kortsida som är längst från högerns fingrar: den nedre (långsidan pekar
 * där åt högerns lillfinger, handstallningar.ts liggande).
 */
/** Hur långt från kortets kant och framsida vänsterns fingertoppar hålls medan kortet reses och står (meter): fingrarna är olika långa och krökta, så med topparnas mitt an mot ytan gick en av dem genom kortet (ruta 27–28 av given till plats 4). */
const FRI_VID_RESNINGEN = 0.012;
const vanstersTopp = (K: Kort, s: number, rest: boolean): Vec3 => { const topp = add(K.c, mul(K.l, HK / 2)), r = BALL(8) + T / 2 + 0.0005, pa = add(sub(topp, mul(K.l, 0.012)), mul(K.n, -r)); if (!rest) return add(sub(K.c, mul(K.l, HK / 2 - 0.012)), mul(K.n, -r));
  const fri = r + FRI_VID_RESNINGEN, runt = add(topp, mul(K.l, fri)), bakom = add(sub(topp, mul(K.l, 0.022)), mul(K.n, fri)), u = clamp01(s); return add(add(mul(pa, (1 - u) * (1 - u)), mul(runt, 2 * u * (1 - u))), mul(bakom, u * u)); };
/** Fingertopparnas trampdynor: mitt emellan pek- och långfingrets toppar, en topps radie ut åt handflatans sida. */
const dynor = (h: Hand) => add(toppMitt(h), mul(h.a.palm, BALL(8)));

// ---- händerna i en giv --------------------------------------------------------------------------------------------------
// Händernas form, handens lutning mot filten och kortets plats i handen är i en giv ställningarna satta för hand i
// dockan/kropp/handstallningar.ts (STALLNINGAR, och gången mellan dem GANGEN): lyftets fingrar är för osäkra för det
// (handen är 40–55 bildpunkter). Härifrån kommer handledernas väg och takten, och kontakterna mot bordet.
/** Hur högt tumtoppens mitt är över kortets ovansida (meter): tummen ligger an. */
const LUFT = 0.0006;
/** Den led i högern som håller kortet från bytet till platsen: tummens topp (FINGERS[0], dealerns tumme på kortet, förlagans ruta 29–76). */
const TUMME = 4;
/** Hur långt axeln högst skjuts fram mot handen när armen annars inte når (meter, skulderbladet); resten tar bålens lutning. */
const AXEL_FRAM = 0.09;
/**
 * Hur axelns väg fram mot handen jämnas (Hz, nollfas): en axel byter inte håll på en trettiondels sekund. Höljet som
 * jämnas är det största behovet inom AXEL_HOLJE rutor (förr fem): brett nog för att det jämnade ska täcka behovet utan att
 * höjas mer än några procent.
 */
const AXEL_JAMN = 2.5, AXEL_HOLJE = 8;
/**
 * Axelns väg fram mot handen genom en rörelse: `saknas` är det armen saknar för att nå i varje ruta (meter, noll i första
 * och sista rutan). Svaret är jämnt (AXEL_JAMN), täcker behovet i varje ruta och är noll i ändarna.
 */
export function axelnFram(saknas: number[]): number[] {
  const N = saknas.length, holje = saknas.map((_, t) => Math.max(0, ...saknas.map((v, j) => v * smooth(1 - Math.abs(t - j) / AXEL_HOLJE)))), jamnt = lagpass(holje, AXEL_JAMN).map(x => Math.max(0, x));
  const hojt = Math.min(1.5, Math.max(1, ...saknas.map((v, t) => v > 0.0005 && jamnt[t] > 1e-6 ? v / jamnt[t] : 1)));
  return jamnt.map((v, t) => t === 0 || t === N - 1 ? 0 : Math.min(AXEL_FRAM, Math.max(v * hojt, saknas[t])));
}
/** Hur stor del av högerns brygga hem den håller sin näve innan den öppnar sig till ankarets platta hand (andel; dealern håller en lös knytnäve från kortet, förlagans ruta 58–65, och domaren 2026-11-28 såg näven bli platt hand på 2–3 rutor när andelen var 0,6). */
const HEM_OPPNA = 0.25;
/** Högerns väg hem till ankaret när den har lämnat kortet är vår egen (dealern i filmen tar oftast nästa kort): i lugn takt, toppfarten högst HEM_FART m/s och minst HEM_MIN rutor (Jakob 2026-11-27: handen tillbaka cirka 0,8 s; domaren 2026-11-28: hem på 0,15 s såg ut som ett ryck). */
const HEM_FART = 0.6, HEM_MIN = 12;
/**
 * DET SPÅRNINGEN SÄGER OM VARJE KÄLLAS HANDBYTE (live-bj/data/spar/<källa>-plats-4-kort-1.json, kortet och händerna följda i
 * filmens 60 rutor i sekunden; filmens rutor inom parentes). En ny källa får sin rad när hennes giv är spårad. (Hur kortet
 * står i bytet är ställningen R.tar i handstallningar.ts, per källa.)
 *   vant: hur långt kortet är vänt i högerns hand (andel av ett halvt varv från ryggen upp; 0,5 är på kant) i rutorna
 *     före det plana, den sista först, i rörelsens 30 rutor i sekunden. Danilo: ruta 8355, 8353, 8351, 8349, 8347 och
 *     8345 (lutning 56°, 66°, 66°, 89°, 119°, 159°). Frasse: ruta 44897, 44895, 44893, 44891, 44889, 44887 och 44885
 *     (8°, 11°, 25°, 33°, 93°, 144°, 138°). Båda är jämnade så att kortet vänds högst 40° på en ruta (kontrollens gräns,
 *     lyft-kolla.ts): i filmen faller Danilos kort de sista 56° på en ruta, och Frasses vänds 100° på två.
 *   vansternFart: vänsterns största fart tillbaka till skon efter bytet (m/s; händelsen vänstern_efter_bytet). Vägen tar då
 *     0,25 s (Danilo, ruta 8341–8356) och 0,37 s (Frasse, ruta 44877–44899).
 */
const SPARAT: Record<Kallnamn, {vant: number[]; vansternFart: number}> = {
  danilo: {vant: [0.79, 0.65, 0.6, 0.5, 0.33, 0.12], vansternFart: 1.46},
  frasse: {vant: [0.95, 0.93, 0.86, 0.78, 0.58, 0.37, 0.18], vansternFart: 1.31}};
/** Vänstern tillbaka till skon efter bytet: lågt och rakt, i källans fart (SPARAT.vansternFart), och minst VANSTER_MIN rutor. */
const VANSTER_MIN = 6;
/** Hur många rutor före bytet högern tar kortet ur vänsterns grepp och vänstern reser det (kortet mjukt från det ena greppet till det andra; dealerns kort ligger plant till ruta 28 och står i 29). */
const TAG = 3;
/** Hur långt bakom bytet, i rutornas antal gånger farten därifrån, en hand som ska rakt in i den farten börjar från stillhet (bygg, tillBytetR): under 0,4 går en mjuk väg (brygga) först bakåt. */
const RAKT_IN = 0.4;
/**
 * Hur mycket ett kort som knappt reses i bytet är lyft i rutan x, av vägen från plant på filten till nypets höjd och lutning
 * (bytet i rutan `meet`, de sista `tag` rutorna): uppe en ruta före bytet, så att kortets kant går över högerns tumme, som
 * ligger mot filten och väntar, och inte genom den, och kvar på filten tills tummen är intill, så att det aldrig svävar.
 */
const lyftsPlatt = (x: number, meet: number, tag: number) => smooth((x - (meet - tag) - 0.75) / Math.max(0.25, tag - 1.75));
/** Hur högt tummen lyfter rakt upp från kortet innan handen går hem (meter). */
const LYFT_FINGER = 0.02;
/** Så långt (meter) filmens handled får gå bortom tummens räckvidd från punkten på kortet innan tummen lyfter (bygg, FINGRET VILAR). */
const TUM_SLAPP = 0.003;
/** Hur högt kortets nedre kant är över filten medan högern bär det (meter): uppe i luften, som i filmen ruta 50–52. */
const KORT_LYFT = 0.02;
type Vandtid = {meet: number; vandFran: number; plan: number; paKant?: number};
/** Kortets nedre kant över filten i rutan x: `iMotet` i bytet (ställningen R.tar), KORT_LYFT tre rutor senare och medan högern bär det, ned till filten först den sista rutan innan det står på kant, så att det inte förs lågt över ett kort som redan ligger (spårningen: lägsta hörnet 3–4 cm över filten i ruta 8341–8344, 1 cm i 8346 och på filten från 8348, där kortet står på kant). */
const lyftVid = (ti: Vandtid, x: number, iMotet = 0) => { const nere = ti.paKant ?? ti.plan, ned = Math.max(ti.vandFran, nere - 1.5); return x >= nere ? 0 : (iMotet + (KORT_LYFT - iMotet) * smooth((x - ti.meet) / 3)) * (1 - smooth((x - ned) / Math.max(0.5, nere - ned))); };

// ---- kortet i högern från bytet till platsen -----------------------------------------------------------------------------
// Så gör den riktiga dealern (Danilos giv till plats 4, spårad i live-bj/data/spar/ och sedd i arken; Jakobs ord i
// domen/DOMAR.md "Händerna och handbytet"): högern väntar lågt på filten, vänstern skjuter kortet plant till dess
// fingertoppar och reser det, högern tar det mellan pekfingrets och tummens toppar (ruta 8336–8341), fäller in det under
// de fyra fingrarna med ryggen mot dem (8341–8347), vänder det kring långsidan vid pekfingret så att det står på kant i
// vecket mellan tummen och pekfingret (8349–8355) och lägger det plant under tummen (8357), som skjuter det på plats och
// ligger kvar tills handen lyfter. Var kortet sitter i handen i vart och ett av de ögonblicken står i handstallningar.ts.
/** Kortets ram: långsidan l och framsidans normal n. */
export type Ram = {l: Vec3; n: Vec3};
const ramMed = (R: Ram) => { const l = unit(R.l), n = unit(R.n); return {l, n, a: unit(cross(n, l))}; };
/** Vridningen som för ramen A till ramen B: axeln och vinkeln (0 till pi). */
function vridning(A: Ram, B: Ram): {ax: Vec3; v: number} {
  const a = ramMed(A), b = ramMed(B), M = [0, 1, 2].map(i => [0, 1, 2].map(j => b.l[i] * a.l[j] + b.n[i] * a.n[j] + b.a[i] * a.a[j]));
  const v = Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1));
  let ax: Vec3 = [M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]];
  // (ett halvt varv: axeln ur den symmetriska delen, R + I = 2 axel axel)
  if (length(ax) < 1e-6) { const i = [0, 1, 2].reduce((p, q) => M[q][q] > M[p][p] ? q : p, 0), col: Vec3 = [M[0][i] + (i === 0 ? 1 : 0), M[1][i] + (i === 1 ? 1 : 0), M[2][i] + (i === 2 ? 1 : 0)]; ax = length(col) > 1e-9 ? col : [1, 0, 0]; }
  return {ax: unit(ax), v};
}

// ---- jämningen --------------------------------------------------------------------------------------------------------
/** Butterworth av andra ordningen, `fc` Hz vid 30 rutor/s, framåt och bakåt (nollfas), med udda spegling i ändarna. */
export function lagpass(x: number[], fc = 6, fs = FPS): number[] {
  const n = x.length; if (n < 4) return x.slice();
  const K = Math.tan(Math.PI * fc / fs), q = Math.SQRT2, nrm = 1 / (1 + q * K + K * K), b0 = K * K * nrm, b1 = 2 * b0, b2 = b0, a1 = 2 * (K * K - 1) * nrm, a2 = (1 - q * K + K * K) * nrm;
  const pad = Math.min(n - 1, 15), ext = [...Array.from({length: pad}, (_, i) => 2 * x[0] - x[pad - i]), ...x, ...Array.from({length: pad}, (_, i) => 2 * x[n - 1] - x[n - 2 - i])];
  const kor = (v: number[]) => { const y: number[] = []; let x1 = v[0], x2 = v[0], y1 = v[0], y2 = v[0]; for (const xi of v) { const y0 = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y0; y.push(y0); } return y; };
  return kor(kor(ext).reverse()).reverse().slice(pad, pad + n);
}
export const jamna = (v: Vec3[], fc = 6): Vec3[] => { const k = [0, 1, 2].map(i => lagpass(v.map(p => p[i]), fc)); return v.map((_, t) => [k[0][t], k[1][t], k[2][t]] as Vec3); };
/**
 * Lugnt men inte suddigt (Jakob 2026-11-27: "han var lite skakig"): där handen i stort är stilla (farten under LUGN.stilla)
 * jämnat hårt (LUGN.lag Hz), där den rör sig (över LUGN.rorlig) lätt (LUGN.hog Hz), så att rörelsens toppar står kvar. Den
 * lätta jämningen gäller fyra rutor före och efter en rörelse. Båda är nollfas; vikten själv är mjukad. Ger också vikten.
 */
export const LUGN = {lag: 1.5, hog: 6, stilla: 0.05, rorlig: 0.25};
export function lugnVikt(v: Vec3[]): number[] {
  const b = jamna(v, LUGN.hog), n = v.length, fart = b.map((_, t) => length(sub(b[Math.min(n - 1, t + 1)], b[Math.max(0, t - 1)])) * FPS / 2);
  const w0 = fart.map(x => smooth((x - LUGN.stilla) / (LUGN.rorlig - LUGN.stilla))), w1 = w0.map((_, t) => Math.max(...w0.slice(Math.max(0, t - 4), t + 5)));
  return lagpass(w1, 3).map(clamp01);
}
export const lugnaMed = (v: Vec3[], w: number[]): Vec3[] => { const a = jamna(v, LUGN.lag), b = jamna(v, LUGN.hog); return v.map((_, t) => lerp(a[t], b[t], w[t])); };
export const lugna = (v: Vec3[]): Vec3[] => lugnaMed(v, lugnVikt(v));
/** Luckorna (null) fyllda mellan närmaste kända rutor; före den första och efter den sista som den. */
export function fyll<X>(v: (X | null | undefined)[], blanda: (a: X, b: X, t: number) => X): X[] {
  const ok = v.flatMap((x, i) => x == null ? [] : [i]); if (!ok.length) throw Error('lyftet saknar det helt');
  return v.map((x, i) => { if (x != null) return x; const fore = ok.filter(j => j < i).at(-1), efter = ok.find(j => j > i);
    if (fore === undefined) return v[efter!]!; if (efter === undefined) return v[fore]!; return blanda(v[fore]!, v[efter]!, (i - fore) / (efter - fore)); });
}
/** En mjuk väg från p0 (farten v0) till p1 (farten v1) på T rutor, i rutan t (femtegradspolynom, accelerationen noll i ändarna). */
const brygga = (p0: Vec3, v0: Vec3, p1: Vec3, v1: Vec3, Tr: number, t: number): Vec3 => {
  const s = clamp01(t / Tr), s3 = s * s * s, s4 = s3 * s, s5 = s4 * s;
  return add(add(mul(p0, 1 - 10 * s3 + 15 * s4 - 6 * s5), mul(v0, (s - 6 * s3 + 8 * s4 - 3 * s5) * Tr)), add(mul(v1, (-4 * s3 + 7 * s4 - 3 * s5) * Tr), mul(p1, 10 * s3 - 15 * s4 + 6 * s5)));
};
/** Hur många rutor en brygga på `d` meter tar i farten `v` (m/s som mest, en mjuk rörelses topp är 1,875 gånger medlet), minst 8. */
const bryggTid = (d: number, v: number) => Math.max(8, Math.round(FPS * 1.875 * d / v));

// ---- handens form ur lyftet ---------------------------------------------------------------------------------------------
/**
 * Lyftets handform (`q`, i handens egna axlar) lagd på dockans hand `bas`: dockans handflata (handleden, tummens rot och
 * knogarna), varje fingerben pekande som lyftets med dockans längd, och fingrarnas leder hållna inom LIMITS (en grad till godo).
 */
export function paDockan(q: Vec3[], bas: Vec3[]): Vec3[] {
  const S = bas.map(v => [...v] as Vec3);
  for (const c of FINGERS) for (let j = 1; j < 4; j++) S[c[j]] = add(S[c[j - 1]], mul(unit(sub(q[c[j]], q[c[j - 1]])), length(sub(bas[c[j]], bas[c[j - 1]]))));
  const b = bendsOf(S), J = [LIMITS.mcp, LIMITS.pip, LIMITS.dip];
  for (let f = 1; f <= 4; f++) { const c = FINGERS[f], x = b[f - 1], lens = [1, 2, 3].map(j => length(sub(bas[c[j]], bas[c[j - 1]])));
    const flex = x.flex.map((v, j) => Math.max(J[j].flex[0] + 1, Math.min(J[j].flex[1] - 1, v))) as [number, number, number], side = x.side.map((v, j) => Math.max(-J[j].side + 1, Math.min(J[j].side - 1, v))) as [number, number, number];
    fingerFrom(S, f, {flex, side}, lens).forEach((p, j) => { S[c[j + 1]] = p; }); }
  return S;
}
/** Handens egna axlar som rummets (across är cross(palm, forward), som hand-pose.ts har dem). */
const ID: Axes = {forward: [1, 0, 0], palm: [0, 1, 0], across: [0, 0, -1]};
/** Fingrar i varandra i formen (hand-rule.ts handFaults 'i varandra'). */
const iVarandra = (S: Vec3[], sign: number) => handFaults(placed(S, ID, [0, 0, 0]), sign, null, null).some(f => f.kind === 'i varandra');

/**
 * Rutor där MediaPipe har vänt handen bort: handens framåt mer än 50 grader eller handflatan mer än 60 från medianen av
 * rutorna omkring (sju åt var sida, rutan själv oräknad: så syns också fyra bortvända rutor i följd). Där räknas handen som
 * inte funnen, och vinkeln och formen fylls från grannrutorna.
 */
function bortvanda(lyft: Lyft, side: Sida): boolean[] {
  const sign = side === 'R' ? 1 : -1, A = lyft.frames.map(f => f[side].p ? axesOf(f[side].p!, sign) : null);
  return A.map((a, t) => { if (!a) return false; const nb = [...A.slice(Math.max(0, t - 7), t), ...A.slice(t + 1, t + 8)].filter(Boolean) as Axes[]; if (nb.length < 5) return false;
    return vinkel(a.forward, medianV(nb.map(x => x.forward))) > rad(50) || vinkel(a.palm, medianV(nb.map(x => x.palm))) > rad(60); });
}
/** Lyftets handform ruta för ruta på dockans ben: jämnad, inom lederna, fylld där den saknas, är bortvänd eller fingrarna går i varandra. */
function lyftetsHander(lyft: Lyft, side: Sida, bas: Vec3[], bort: boolean[]) {
  const sign = side === 'R' ? 1 : -1, P = lyft.frames.map((f, t) => bort[t] ? null : f[side].p);
  const Q = fyll(P.map(p => p ? local(p, axesOf(p, sign)) : null), (a, b, t) => a.map((v, k) => lerp(v, b[k], t)));
  // (fingrarna lugna: lyftets fingrar darrar 14–24 mm mot handleden och byter håll 9–14 gånger i sekunden, så formen jämnas hårt, 2 och 1,5 Hz)
  const Qj = Array.from({length: 21}, (_, k) => jamna(Q.map(q => q[k]), 2)), q = Q.map((_, t) => Qj.map(v => v[t]));
  const S0 = q.map(x => { const S = paDockan(x, bas); return iVarandra(S, sign) ? null : S; });
  const godkand = S0.filter(Boolean).length / S0.length;
  const S1 = S0.some(Boolean) ? fyll(S0, (a, b, t) => formMellan(a, b, t)) : S0.map(() => bas);
  // (jämnat en gång till efter fyllningen, 1,5 Hz, och åter på dockans ben inom lederna)
  const S1j = Array.from({length: 21}, (_, k) => jamna(S1.map(s => s[k]), 1.5)), S = S1.map((_, t) => paDockan(S1j.map(v => v[t]), bas));
  return {S, godkand, saknas: P.filter(p => !p).length / P.length};
}
/** Lyftets handvinkel ruta för ruta: de bortvända rutorna fyllda från grannarna, jämnad som handleden (vikten `w`, lugnaMed). */
function lyftetsVinklar(lyft: Lyft, side: Sida, bort: boolean[], w: number[]): Axes[] {
  const sign = side === 'R' ? 1 : -1, A = fyll(lyft.frames.map((f, t) => f[side].p && !bort[t] ? axesOf(f[side].p!, sign) : null), (a, b, t) => between(a, b, t));
  const fw = lugnaMed(A.map(a => a.forward), w), pm = lugnaMed(A.map(a => a.palm), w);
  return fw.map((f, t) => { const F = unit(f), P = unit(sub(pm[t], mul(F, dot(pm[t], F)))); return {forward: F, palm: P, across: cross(P, F)}; });
}

// ---- kortet -----------------------------------------------------------------------------------------------------------
/** Kortet i skon: i skons front som liveShoeCard() har det, framsidan in mot skon (ryggen ut, där fingrarna tar det). */
export const kortISkon = (): Kort => { const s = liveShoeCard(); return {c: s.centre, l: unit(s.long), n: mul(unit(s.out), -1)}; };
/** Kortet på platsen `id` (LIVE.cards): plant på filten, framsidan upp, långsidan som platsen har den, pekande mot spelaren. */
export function kortPaPlats(id: string): Kort {
  const p = LIVE.cards[id], l: Vec3 = [Math.sin(rad(p.turn)), 0, Math.cos(rad(p.turn))];
  return {c: [p.at[0], T / 2, p.at[2]], l: l[2] >= 0 ? l : mul(l, -1), n: UP};
}
/**
 * KORTET DÄR DEN RIKTIGA DEALERN LADE DET (Jakob 2026-11-27: kortet "ska inte automatiskt läggas i rätt vinkel bara för det
 * inte kom exakt rätt"): lyftets kort när det först syns liggande på filten (live-bj/verktyg/kort.py, kortets hörn i
 * filmens bild lagda på filten), medianen av läget och långsidans vinkel över de åtta första rutorna, med långsidan som
 * kortPaPlats har den (mot spelaren); null om lyftet aldrig ser det ligga. Danilos giv till plats 4: 0,0114 / -1,0225
 * och 174,4°, 5 mm och 3,3° från kortplatsen P4.C1, som själv ligger inom 2 mm och 1° från medianen av de åtta kort till
 * plats 4 som filmen ser lämna skon.
 */
export function kortetIFilmen(lyft: Lyft): Kort | null {
  // (bara kortet som landar i just den här given: live-bj/data/givar.json har varje kort som landade, med sekunden och
  // stället. Ligger ett kort redan på platsen ser kortsökningen det i stället för det nya (domaren 2026-11-27, Danilos giv
  // till plats 6, som då hette plats 2: spader nio i stället för hjärter sju, 110 bildpunkter fel), så lyftets syn räknas bara inom 4 cm
  // från givens landning; ser lyftet det aldrig där ligger kortet där givar.json har det, långsidan som platsens)
  const landat = givensKort(lyft), nara = (c: Vec3) => !landat || Math.hypot(c[0] - landat[0], c[2] - landat[2]) < 0.04;
  const sedd = lyft.frames.flatMap(f => f.card?.seen && f.card.c && f.card.l && nara(f.card.c) ? [{c: f.card.c, l: f.card.l}] : []).slice(0, 8);
  if (!sedd.length) { if (!landat) return null; const seat = /seat (\d)/.exec(lyft.to ?? '')?.[1], id = seat ? Object.keys(LIVE.cards).filter(k => k.startsWith(`P${seat}.`)).sort((x, y) => Math.hypot(LIVE.cards[x].at[0] - landat[0], LIVE.cards[x].at[2] - landat[2]) - Math.hypot(LIVE.cards[y].at[0] - landat[0], LIVE.cards[y].at[2] - landat[2]))[0] : null;
    const l = id ? kortPaPlats(id).l : [0, 0, 1] as Vec3; return {c: [landat[0], T / 2, landat[2]], l, n: UP}; }
  // (vinkeln från z mot x, mot spelaren, och varje ruta inom ett kvarts varv från den första: ett kort är lika åt båda håll)
  const mot = (l: Vec3) => { let a = Math.atan2(l[0], l[2]); if (Math.cos(a) < 0) a += a > 0 ? -Math.PI : Math.PI; return a; }, a0 = mot(sedd[0].l);
  const a = median(sedd.map(x => { let d = mot(x.l) - a0; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return a0 + d; }));
  const l: Vec3 = [Math.sin(a), 0, Math.cos(a)];
  return {c: [median(sedd.map(x => x.c[0])), T / 2, median(sedd.map(x => x.c[2]))], l: l[2] >= 0 ? l : mul(l, -1), n: UP};
}
/** Var kortet som landar i lyftets giv ligger på filten enligt live-bj/data/givar.json (det kort som landar inom lyftets sekunder på lyftets plats; m är x och avståndet fram, z = −m[1]), eller null. */
function givensKort(lyft: Lyft): Vec3 | null {
  const seat = /seat (\d)/.exec(lyft.to ?? '')?.[1], sek = lyft.film_seconds; if (!seat || !sek) return null;
  let g: {cards: unknown}; try { g = JSON.parse(readFileSync(path.join(CASINO, 'live-bj/data/givar.json'), 'utf8')); } catch { return null; }
  const alla = (Array.isArray(g.cards) ? g.cards : Object.values(g.cards as object).flat()) as {landed: number; to: {place: string; m: [number, number]}}[];
  const k = alla.filter(x => x.landed >= sek[0] && x.landed <= sek[1] && x.to?.place === `seat${seat}`).sort((a, b) => b.landed - a.landed)[0];
  return k ? [k.to.m[0], T / 2, -k.to.m[1]] : null;
}
/** Långsidans vinkel på filten i grader, 0 till 180 från z mot x (som LIVE.cards turn). */
const kortVinkel = (l: Vec3) => { let a = grad(Math.atan2(l[0], l[2])); while (a < 0) a += 180; while (a >= 180) a -= 180; return a; };
/** Hur långt två vinklar 0–180 ligger ifrån varandra (grader, högst 90). */
const vinkelMellan = (a: number, b: number) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
/** Kortet i handens egna axlar (läget mot handleden), och tillbaka i rummet. */
type Grepp = {c: Vec3; l: Vec3; n: Vec3};
const inn = (h: Hand, v: Vec3): Vec3 => [dot(v, h.a.forward), dot(v, h.a.palm), dot(v, h.a.across)];
const ut = (h: Hand, q: Vec3): Vec3 => add(add(mul(h.a.forward, q[0]), mul(h.a.palm, q[1])), mul(h.a.across, q[2]));
const iHanden = (h: Hand, k: Kort): Grepp => ({c: inn(h, sub(k.c, h.w)), l: inn(h, k.l), n: inn(h, k.n)});
const urHanden = (h: Hand, g: Grepp): Kort => ({c: add(h.w, ut(h, g.c)), l: unit(ut(h, g.l)), n: unit(ut(h, g.n))});
const ram = (k: {l: Vec3; n: Vec3}): Axes => ({forward: k.l, palm: k.n, across: cross(k.n, k.l)});
/** Mjukt från ett läge till ett annat (läget rakt, vinkeln längs den kortaste vridningen). */
const mellan = <K extends Kort | Grepp>(a: K, b: K, t: number): K => { const A = between(ram(a), ram(b), t); return {...a, c: lerp(a.c, b.c, t), l: A.forward, n: A.palm}; };
/**
 * Kortet på väg upp i bytet: bytets kort `K` fällt bakåt kring sin nedre kortsida till plant med ryggen upp (andelen 0) och
 * rest till `K` (andelen 1), den kortaste vridningen emellan. Svaret är långsidan och framsidans normal.
 */
function resning(K: Kort): (s: number) => {l: Vec3; n: Vec3} {
  const aK = cross(K.n, K.l), ned: Vec3 = [0, -1, 0], fall = Math.atan2(dot(cross(K.n, ned), aK), dot(K.n, ned)), A = ram({l: flat(turned(K.l, aK, fall)), n: ned}), B = ram(K);
  return s => { const R = between(A, B, clamp01(s)); return {l: R.forward, n: R.palm}; };
}
/** Närmaste punkt på kortets yta (mittplanet) till p, `inset` innanför kanterna. */
const paKortet = (k: Kort, p: Vec3, inset = 0.012): Vec3 => { const a = cross(k.n, k.l), d = sub(p, k.c), u = clamp(dot(d, k.l), -(HK / 2 - inset), HK / 2 - inset), v = clamp(dot(d, a), -(WK / 2 - inset), WK / 2 - inset); return add(add(k.c, mul(k.l, u)), mul(a, v)); };

/** Fingrarnas leder och toppar (tummens med), som lyft-kolla.ts prövar stödet med. */
const FINGRAR = [2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16, 18, 19, 20];
/** Var en punkt är mot kortet, ut ur framsidan; null om den inte rör det (inom 1 cm från kanten och 16 mm från ytan): lyft-kolla.ts mot. */
const motKortet = (k: Kort, p: Vec3) => { const d = sub(p, k.c), u = dot(d, k.l), v = dot(d, cross(k.n, k.l)), w = dot(d, k.n); return Math.abs(u) < HK / 2 + 0.01 && Math.abs(v) < WK / 2 + 0.01 && Math.abs(w) < 0.016 ? w : null; };
/** Kortet har stöd av händerna `hs`: fingrar på var sin sida, eller mot filten med ett finger på det, eller liggande (som lyft-kolla.ts). */
const stod = (k: Kort, hs: Hand[]) => { const horn = kortHorn(k); if (horn.every(p => p[1] < 0.004)) return true; const w = hs.flatMap(h => { const p = punkter(h); return FINGRAR.map(j => motKortet(k, p[j])).filter((x): x is number => x !== null); });
  return (w.some(x => x > 0) && w.some(x => x < 0)) || (Math.min(...horn.map(p => p[1])) < 0.004 && w.length > 0); };
/** Hur djupt handens fingrar går i kortet (hand-rule.ts handFaults 'kortet', millimeter sammanlagt, plus en per fel). */
const iKortet = (h: Hand, k: Kort, sign: number) => handFaults(punkter(h), sign, null, k).filter(f => f.kind === 'kortet').reduce((s, f) => s + f.by + 1, 0);
/** Handens lägsta del över filten: handleden 18,5 mm (handflatans tjocklek under handleden), fingrarnas kulor 1,5 mm. */
const overFilten = (h: Hand) => Math.min(h.w[1] - 0.0185, ...punkter(h).map((p, k) => p[1] - BALL(k) - 0.0015));
/** Bordets överkant under en punkt (meter över filten): filten, och bakom dess kant mot dealern rullen (kropp/lyft.ts skivan). Bakom rullen finns inget bord. */
export const bordetUnder = (p: Vec3) => skivan({kantZ: LIVE.edge[2], skivaY: 0}, p[0], p[2]) ?? -Infinity;
/**
 * Handens lägsta del över bordet under den: som overFilten, men med rullen vid dealerns kant under de delar av handen som
 * är över den (Jakob 2026-11-30: "händerna [får] inte gå igenom dennes egna reling vid magen"). För rörelserna som börjar
 * eller slutar i vilan; givarna räknas med overFilten som förut.
 */
const overBordet = (h: Hand) => Math.min(h.w[1] - 0.0185 - bordetUnder(h.w), ...punkter(h).map((p, k) => p[1] - BALL(k) - 0.0015 - bordetUnder(p)));
/**
 * SPÄRREN MOT RELINGEN, som lyft-kolla.ts och testerna mäter den: hur djupt en arm (en rutas R eller L) går i rullen vid
 * dealerns kant (meter; 0 och under: fritt, -Infinity: aldrig över den). `hand`: handens punkter med sin tjocklek, och
 * handloven under handleden (18,5 mm), där de är över rullen (i filten prövas de av de andra spärrarna). `arm`:
 * underarmen med modellens tjocklek över filten och rullen (kropp/lyft.ts underarmLuft, byggets mått utan luft), och den
 * femtedel närmast handleden, som får ligga på filten, med handlovens tjocklek över rullen.
 */
export function iRullen(l: Limb, doll: Doll): {hand: number; arm: number} {
  const over = (p: Vec3, tjock: number) => { const b = bordetUnder(p); return b > 0 ? b - (p[1] - tjock) : -Infinity; };
  const hand = Math.max(over(l.w, 0.0185), ...l.p.map((p, k) => over(p, BALL(k))));
  const narmast = Math.max(...[0.8, 0.85, 0.9, 0.95].map(u => over(lerp(l.e, l.w, u), 0.0185)));
  return {hand, arm: Math.max(narmast, -underarmLuft(l.e, l.w, {z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: 0, handen: 0.2, rulle: true}))};
}

// ---- armen, armbågen och handleden ---------------------------------------------------------------------------------------
/**
 * Bordet för underarmarna (kropp/lyft.ts underarmLuft), som editorn mäter det (editor/armar.ts ARMAR): underarmen så tjock
 * som modellens hud (doll.forearmSkin), minst 1 cm luft under den över filten och över rullen längs kanten, och den
 * femtedel närmast handleden får vila på filten. `vila`: för vilan och rörelserna som börjar eller slutar i den (väntorna,
 * till skon och hem) ligger underarmen an mot rullen (VILAN.luft) i stället för att hållas en centimeter över den.
 */
const kantFor = (doll: Doll, vila = false): Kant => ({z: LIVE.edge[2], y: 0, radie: doll.forearmSkin, luft: vila ? VILAN.luft : 0.01, handen: 0.2, rulle: true});
/**
 * Bordet som armbågen räknades mot till 2026-11-30 (underarmens radie ur dockans form, 4 mm luft över filtens kantlinje,
 * utan rullen): bara för armbageVinkelForr, som händerna i en giv står efter.
 */
const kantForr = (doll: Doll): Kant => ({z: LIVE.edge[2], y: 0, radie: Array.from({length: 10}, (_, i) => doll.shape.forearmRadius[0] + (doll.shape.forearmRadius[1] - doll.shape.forearmRadius[0]) * i / 9), luft: 0.004, handen: 0.3, rulle: false});
/** Hur mycket handen står från underarmen (grader). */
const handled = (e: Vec3, h: Hand) => grad(vinkel(sub(h.w, e), sub(punkter(h)[9], h.w)));
/** Riktningen rakt nedåt vinkelrätt mot linjen axel–handled: där armbågens vinkel räknas från. */
const lodratt = (line: Vec3): Vec3 => { const d = sub([0, -1, 0], mul(line, -line[1])); return length(d) > 1e-6 ? unit(d) : [0, 0, 1]; };
export const armbageSvang = (s: Vec3, w: Vec3, th: number, doll: Doll) => { const line = unit(sub(w, s)); return arm(s, w, turned(lodratt(line), line, th), doll).elbow; };
/**
 * Vad kroppen tål av en armbåge, som armKostnader räknar det. `genom`: underarmen genom bordet, per centimeter. `luft`: den
 * luft som saknas upp till bordets (kantFor), per centimeter: en underarm får stryka nära filten när armen sträcks långt
 * ut, men aldrig gå genom den. `handled`: handen får stå så här många grader från underarmen, och kvadraten på var `per`:e
 * grad över kostar. `axeln`: så långt kring linjen axel–handled kan armbågen stå, grader från rakt ned längs bålen (negativt
 * in mot kroppen, positivt ut och upp; editorns spärr har -40 till 130, dockan/editor/kroppens-granser.ts GRANS.armbage),
 * och kvadraten på var `per`:e grad utanför kostar: en armbåge lyft över axeln eller dragen in under bröstet är ingen
 * dealers. `balen`: armen in i bålen, per centimeter, över `balenFri` (meter); går inget läge i rutan fritt räknas bara
 * det som är mer än `balenLika` över det minsta: det armbågen inte kan undvika (en arm sträckt rakt fram ligger an mot
 * den ritade bålen vid axeln hur armbågen än står) är inte armbågens att rätta, och får inte styra den.
 */
const TAL = {genom: 400, luft: 20, handled: {fri: 40, per: 8}, axeln: {inom: [-30, 115] as const, per: 5}, balen: 4000, balenFri: 0.003, balenLika: 0.005};
/**
 * Armbågens vinkel kring linjen axel–handled, grader från rakt ned längs bålen (lite bakåt där armen pekar rakt ned),
 * negativt in mot kroppen och positivt ut och upp: som editorn räknar den (kroppens-granser.ts armen), med bålens axlar ur
 * rutans axlar `R`, `L` och höften.
 */
export function armbageUt(bal: {R: Vec3; L: Vec3; hip: Vec3}, s: Vec3, e: Vec3, w: Vec3): number {
  const ax = unit(sub(bal.L, bal.R)), az = unit(cross(ax, unit(sub(mitt(bal.R, bal.L), bal.hip)))), ay = cross(az, ax), dir = unit(sub(w, s)), tv = (v: Vec3) => sub(v, mul(dir, dot(v, dir)));
  const ned = unit(tv(add(mul(ay, -1), mul(az, -0.3)))), hoger = length(sub(s, bal.R)) <= length(sub(s, bal.L)), ut = mul(cross(dir, ned), hoger ? -1 : 1), sida = tv(sub(e, s));
  return length(sida) < 1e-9 ? 0 : grad(Math.atan2(dot(sida, ut), dot(sida, ned)));
}
/**
 * Vad varje läge för armbågen kostar för kroppen i en ruta, utan mått (0 är fritt; talen i TAL), för lägena var VAG.steg:e
 * grad kring linjen från axeln `s` till handleden `w` (armbageSvang): underarmen genom bordet eller med mindre luft över
 * det än bordets, handen långt från underarmens linje, armbågen där axeln inte når, och armen in i bålen (`bal`: axlarna och
 * höften i rutan). `fram` är handens riktning från handleden. Svaret har också armbågen i varje läge.
 */
function armKostnader(s: Vec3, w: Vec3, fram: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}, steg = VAG.steg): {e: Vec3; kost: number}[] {
  const balen = bal ? balenI(bal.R, bal.L, bal.hip, doll) : undefined;
  const G = Math.round(360 / steg), lagen = Array.from({length: G}, (_, g) => { const e = armbageSvang(s, w, rad(g * steg), doll), luft = underarmLuft(e, w, kant);
    const v = bal ? armbageUt(bal, s, e, w) : 0, utom = Math.max(0, TAL.axeln.inom[0] - v, v - TAL.axeln.inom[1]);
    return {e, inne: bal ? armIBalenAv(bal.R, bal.L, bal.hip, s, e, w, doll, balen) : -Infinity,
      kost: TAL.genom * Math.max(0, -luft) / 0.01 + TAL.luft * Math.max(0, kant.luft - Math.max(0, luft)) / 0.01 + (Math.max(0, grad(vinkel(sub(w, e), fram)) - TAL.handled.fri) / TAL.handled.per) ** 2 + (utom / TAL.axeln.per) ** 2}; });
  const minst = Math.min(...lagen.map(x => x.inne)), fritt = minst <= TAL.balenFri ? TAL.balenFri : minst + TAL.balenLika;
  return lagen.map(x => ({e: x.e, kost: x.kost + TAL.balen * Math.max(0, x.inne - fritt) / 0.01}));
}
/** Hur långt armbågen `e` är från målet `mal` i livebordets bild (bildpunkter; millimeter där bilden inte ser dem), som kostnad: 25 bildpunkter kostar 1. */
const franMalet = (e: Vec3, mal: Vec3) => { const M = liveSee(mal), P = liveSee(e), px = M && P ? Math.hypot(P.x - M.x, P.y - M.y) : length(sub(e, mal)) * 1000; return (px / 25) ** 2; };
/**
 * Armbågen där filmen har den, i en ensam ruta (ett ankare): av de lägen dockans ben ger för axeln `s` och handen `h` (en
 * cirkel kring linjen axel–handled) det som i livebordets bild ligger närmast `mal` (lyftets armbåge; i vilan väntans), med
 * armen utanför bålen, underarmen över bordets kant och handen högst 40 grader från underarmen så långt det går
 * (armKostnader). Dockans axlar sitter inte där dealerns gör, så där filmens armbåge skulle ligga i dockans bål väljs det
 * närmaste läget utanför den. Vinkeln från lodrätt nedåt (armbageSvang). En rörelses rutor väljs ihop, armbagensVag.
 */
function armbageVinkel(s: Vec3, h: Hand, mal: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}): number {
  let best = 0, kost = Infinity;
  armKostnader(s, h.w, unit(sub(punkter(h)[9], h.w)), doll, kant, bal).forEach((x, g) => { const c = franMalet(x.e, mal) + x.kost; if (c < kost) { kost = c; best = rad(g * VAG.steg); } });
  return best;
}
/**
 * ARMBÅGEN SOM DEN RÄKNADES TILL 2026-11-30, ruta för ruta (av lägena var fjärde grad kring linjen axel–handled det som i
 * livebordets bild ligger närmast `mal`, mot bordet kantForr). Den är inte längre rörelsens armbåge (den väljs för hela
 * rörelsen, armbagensVag), men HÄNDERNA STÅR EFTER DEN: en fri hand vrids i bygg mot underarmens linje, och underarmen
 * där är den här armbågens. Grundsekvensernas händer, kort och handleder är validerade och ska stå tal för tal (Jakob
 * 2026-11-30: en grundsekvens får få och mycket bestämda ändringar, aldrig på måfå), så bara armbågen själv byttes.
 */
function armbageVinkelForr(s: Vec3, h: Hand, mal: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}): number {
  const M = liveSee(mal), fram = unit(sub(punkter(h)[9], h.w)); let best = 0, kost = Infinity;
  for (let g = 0; g < 360; g += 4) { const th = rad(g), e = armbageSvang(s, h.w, th, doll), P = liveSee(e), px = M && P ? Math.hypot(P.x - M.x, P.y - M.y) : length(sub(e, mal)) * 1000;
    const inne = bal ? Math.max(0, armIBalenAv(bal.R, bal.L, bal.hip, s, e, h.w, doll) - BALEN.tol + 0.002) : 0;
    const c = (px / 25) ** 2 + 400 * Math.max(0, kant.luft - underarmLuft(e, h.w, kant)) / 0.01 + (Math.max(0, grad(vinkel(sub(h.w, e), fram)) - 40) / 8) ** 2 + 4000 * inne / 0.01; if (c < kost) { kost = c; best = th; } }
  return best;
}
/**
 * ARMBÅGENS VÄG GENOM EN RÖRELSE (Jakob 2026-11-30, om en persondockas armbåge som gick in i bålen och hoppade tillbaka på
 * en ruta: "grunddockan ska anpassa sin rörelse så att den är kompatibel med aningen större eller mindre" personer):
 * armbågen väljs för alla rutor på en gång, inte ruta för ruta, för grunddockan och för varje persons docka. `steg`: grader mellan de lägen som prövas kring
 * linjen axel–handled (ett jämnt tal av 360). `lugn`: så många grader per ruta kostar lika mycket som att stå 25 bildpunkter från filmens armbåge;
 * dubbla farten kostar fyra gånger så mycket, så ett byte av läge som bordet eller bålen kräver sprids över rutorna intill.
 * `jamnad`: vägen jämnas sedan med ett lågpass (Hz). `onskan`: i en färdig rörelse (armbagarnaJamnt) kostar det 1 att stå
 * så här långt (meter) från armbågen som den var.
 */
const VAG = {steg: 3, lugn: 6, jamnad: 2.5, onskan: 0.03};
/** En arm i en ruta för armbagensVag: axeln, handleden, handens riktning, bålen i rutan, och vad ett läge kostar utöver kroppen (hur långt det är från det filmen eller rörelsen vill). */
type Armruta = {s: Vec3; w: Vec3; fram: Vec3; bal?: {R: Vec3; L: Vec3; hip: Vec3}; vill: (e: Vec3) => number};
/** En vinkel lagd inom ett halvt varv från `nara`. */
const naraVinkel = (v: number, nara: number) => v + 2 * Math.PI * Math.round((nara - v) / (2 * Math.PI));
/**
 * Armbågens vinkel kring linjen axel–handled i varje ruta (från lodrätt nedåt, armbageSvang): den väg genom rutorna som
 * kostar minst av det rutorna vill (`vill`), kroppen (armKostnader) och farten mellan två rutor (kropp/lyft.ts jamnVag),
 * jämnad. `fast`: vinkeln i första och sista rutan när de är ankare; vägen börjar och slutar då exakt där. För vilken kropp
 * som helst följer armbågen så sin förra ruta, och ett läge i bålen eller genom bordet väljs bara där inget annat finns.
 */
function armbagensVag(rutor: Armruta[], doll: Doll, kant: Kant, fast: {forsta?: number; sista?: number} = {}): number[] {
  const G = Math.round(360 / VAG.steg), N = rutor.length, val = (v: number) => ((Math.round(grad(v) / VAG.steg) % G) + G) % G;
  const kost = rutor.map(r => armKostnader(r.s, r.w, r.fram, doll, kant, r.bal).map(x => r.vill(x.e) + x.kost));
  const vag = jamnVag(kost, (VAG.steg / VAG.lugn) ** 2, {forsta: fast.forsta === undefined ? undefined : val(fast.forsta), sista: fast.sista === undefined ? undefined : val(fast.sista)});
  const ra = vag.map(g => rad(g * VAG.steg)); if (fast.forsta !== undefined) ra[0] = naraVinkel(fast.forsta, ra[0]);
  for (let t = 1; t < N; t++) ra[t] = naraVinkel(ra[t], ra[t - 1]);
  if (fast.sista !== undefined) ra[N - 1] = naraVinkel(fast.sista, ra[N - 1]);
  const ut = lagpass(ra, VAG.jamnad), TON = 8;
  // (jämningen rör ändarna lite: det tonas bort över åtta rutor, så att vägen börjar och slutar i ankarets vinkel)
  if (fast.forsta !== undefined) { const d = ra[0] - ut[0]; for (let t = 0; t < Math.min(TON, N); t++) ut[t] += d * (1 - smooth(t / TON)); }
  if (fast.sista !== undefined) { const d = ra[N - 1] - ut[N - 1]; for (let t = 0; t < Math.min(TON, N); t++) ut[N - 1 - t] += d * (1 - smooth(t / TON)); }
  return ut;
}

/** Armen mot bålen (som dockan/editor/kroppens-granser.ts GRANS): armen räknas så tjock av den ritade, överarmens tredjedel närmast axeln prövas inte (den sitter i axeln), och 5 mm räknas inte. */
export const BALEN = {armTjocklek: 0.85, hoppaOver: 1 / 3, tol: 0.005};
/**
 * Hur djupt en kula med radien `r` kring punkten `p` går in i bålen (meter; under 0 utanför). Bålen som scenen ritar den:
 * dockans profil (doll.ts shape.trunk) vriden kring linjen från höften till axlarnas (`R`, `L`)
 * mitt, lika bred som axlarna, djupet en andel av bredden. Samma sak som editorns granskaGrund mäter på huden, på den
 * ritade kroppen i stället: ett mått nära, inte samma tal.
 */
export function iBalen(R: Vec3, L: Vec3, hip: Vec3, p: Vec3, r: number, doll: Doll): number { return balenI(R, L, hip, doll)(p, r); }
/**
 * Bålen i en ruta (iBalen), ställd en gång för axlarna `R`, `L` och höften: svaret mäter hur djupt en kula med radien `r`
 * kring `p` går in i den. Armbågens val prövar tusentals punkter mot samma bål i varje ruta.
 */
export function balenI(R: Vec3, L: Vec3, hip: Vec3, doll: Doll): (p: Vec3, r: number) => number {
  const tr = doll.shape.trunk; if (tr.kind !== 'profile') return () => -Infinity;
  const across = sub(L, R), wide = length(across), ax = unit(across), up0 = sub(mitt(R, L), hip), tall = length(up0), az = unit(cross(ax, unit(up0))), ay = cross(az, ax), pr = tr.profile;
  // (varje punkt räknas tal för tal som förut: grunddockans rörelser ska bli desamma)
  return (p, r) => { const d = sub(p, hip), u = dot(d, ax) / wide, v = dot(d, ay) / tall, z = dot(d, az) / (wide * tr.deep);
    if (v < pr[0][0] || v > pr[pr.length - 1][0]) return -Infinity;
    let rd = 0; for (let i = 1; i < pr.length; i++) if (v <= pr[i][0]) { rd = pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * (v - pr[i - 1][0]) / (pr[i][0] - pr[i - 1][0]); break; }
    const phi = Math.atan2(z, u); return (rd - Math.hypot(u, z)) * wide * Math.hypot(Math.cos(phi), tr.deep * Math.sin(phi)) + r; };
}
/** Hur djupt armen axel `s`, armbåge `e`, handled `w` går in i bålen (meter; under 0 går den fritt), med dockans armtjocklek. lyft-kolla.ts mäter med det. */
export function armIBalenAv(R: Vec3, L: Vec3, hip: Vec3, s: Vec3, e: Vec3, w: Vec3, doll: Doll, inne = balenI(R, L, hip, doll)): number {
  const S = doll.shape; let mest = -Infinity;
  for (let i = 0; i <= 12; i++) { const f = BALEN.hoppaOver + (1 - BALEN.hoppaOver) * i / 12; mest = Math.max(mest, inne(lerp(s, e, f), (S.upperArmRadius[0] + (S.upperArmRadius[1] - S.upperArmRadius[0]) * f) * BALEN.armTjocklek)); }
  for (let i = 0; i <= 12; i++) { const f = i / 12; mest = Math.max(mest, inne(lerp(e, w, f), (S.forearmRadius[0] + (S.forearmRadius[1] - S.forearmRadius[0]) * f) * BALEN.armTjocklek)); }
  return mest;
}

// ---- lyftet läst --------------------------------------------------------------------------------------------------------
/** En punkt längs lyftets synlinje (kameran står över origo) flyttad till djupet z: samma bildpunkt. */
const tillDjup = (p: Vec3, z: number): Vec3 => { const k = z / p[2]; return [p[0] * k, LIVE_CAMERA.height + (p[1] - LIVE_CAMERA.height) * k, z]; };
/** Lyftet läst som det ska läggas: lugnat (handlederna, axlarna, huvudet), luckorna fyllda; axlarna i dockans djup. */
function last(lyft: Lyft, zAxlar: number) {
  const f = lyft.frames, n = f.length;
  const sida = (s: Sida) => {
    const w0 = f.map(x => x[s].w), vikt = lugnVikt(w0), bort = bortvanda(lyft, s);
    const grepp = fyll(f.map(x => x[s].p ? mitt(x[s].p![4], x[s].p![8]) : null), lerp);
    return {s: lugna(f.map(x => tillDjup(x[s].s, zAxlar))), w: lugnaMed(w0, vikt), e: lugna(f.map(x => x[s].e)), vikt, bort, grepp: jamna(grepp), vinklar: lyftetsVinklar(lyft, s, bort, vikt)};
  };
  // (blickens riktning, hårt jämnad: den används bara där en väntan ser på bordet, för var blicken möter filten; målen, blickMal)
  const h = lugna(fyll(f.map(x => x.h), lerp)), riktning = jamna(fyll(f.map(x => x.h && x.g ? unit(sub(x.g, x.h)) : null), lerp), 1).map(unit);
  const a = fyll(f.map(x => x.a), (x, y, t) => Object.fromEntries(Object.keys(x).map(k => [k, x[k] + ((y[k] ?? x[k]) - x[k]) * t])));
  // (huvudets egna vinklar, utan ögonen: lyftets huvud, live-bj/verktyg/lyft.py huvud; saknas de, huvudet i vila)
  // (nicken ur ansiktsnätets egen vinkel mot kameran (lyftets ansikte), omräknad till dockans genom NICK_NAT: så läser nätet
  // samma nick på dockan som på dealern i samma ruta; vridning och tippning som lyftets huvud. Bara Danilos
  // lyft: NICK_NAT är mätt med huvudet i hans ankare vid skon, som dockornas ankare är; Frasses nick är lyftets huvud)
  const huvudV = f.some(x => x.huvud) ? fyll(f.map(x => x.huvud ? (x.ansikte && lyft.dealer === 'danilo' ? [nickFranNat(x.ansikte[0]), x.huvud[1], x.huvud[2]] as Vec3 : x.huvud) : null), lerp) : f.map((): Vec3 => [0, 0, 0]);
  // (ögonen mot huvudet: dealerns blick (h mot g) mot hans huvud (h mot hv), höjd och sida i grader; en ruta där de skiljer
  // mer än 25° är brus och fylls från grannarna; hårt jämnad (1 Hz) och högst ±10°, som ögon kan)
  const ogon0 = f.map(x => { if (!x.h || !x.g || !x.hv) return null; const d = vinkelSkillnad(sub(x.g, x.h), sub(x.hv, x.h)); return Math.abs(d[0]) > 25 || Math.abs(d[1]) > 25 ? null : d; });
  const ogon = jamna(ogon0.some(Boolean) ? fyll(ogon0, lerp) : f.map((): Vec3 => [0, 0, 0]), 1).map(v => [clamp(v[0], -10, 10), clamp(v[1], -10, 10), 0] as Vec3);
  return {n, R: sida('R'), L: sida('L'), h, riktning, huvudV, ogon, a, zAxlar};
}
type Last = ReturnType<typeof last>;
const axelMitt = (L: Last, t: number) => mitt(L.R.s[t], L.L.s[t]);

/**
 * Stilens medel (dealerns, källans) för axlarnas mitt och huvudet mot axlarna, över hans väntor och de tre givar som lyftes
 * först (till mitten och till de två yttersta platserna, `<källa>-mitten|vanster|hoger-plats-<n>`, där vanster och hoger är
 * dealerns egna sidor: vanster vid skon): rörelsen räknas mot dem. Givarna till de
 * andra kortplatserna (`<källa>-plats-<n>-kort-<m>`) räknas inte, så att dealerns hållning i de givar han redan har sett
 * inte flyttas av att fler lyft kommer till. Huvudet ligger på sin synlinje i dockans huvuds djup (`zHuvud`): där bilden
 * har det, så att dealerns hållning följer med i rörelsen.
 */
function kallansMedel(dealer: Kallnamn, zAxlar: number, zHuvud: number, dir = LYFT) {
  const filer = readdirSync(dir).filter(f => new RegExp(`^${dealer}-(mitten|vanster|hoger|vantan)-.*\\.json$`).test(f));
  const mitten: Vec3[] = [], huvud: Vec3[] = [], bredd: number[] = [];
  for (const fil of filer) { const ly = JSON.parse(readFileSync(path.join(dir, fil), 'utf8')) as Lyft;
    for (const f of ly.frames) { const R = tillDjup(f.R.s, zAxlar), L = tillDjup(f.L.s, zAxlar), m = mitt(R, L); mitten.push(m); bredd.push(Math.hypot(L[0] - R[0], L[1] - R[1])); if (f.h) huvud.push(sub(tillDjup(f.h, zHuvud), m)); } }
  // (axlarnas fulla bredd i bilden, i dockans djup: där nio av tio rutor är smalare)
  bredd.sort((a, b) => a - b);
  return {mitt: medianV(mitten), huvud: medianV(huvud), bredd: bredd[Math.floor(bredd.length * 0.9)]};
}

// ---- ankaret ----------------------------------------------------------------------------------------------------------
/** Fingrarnas böjning i den vilande handen (grader i knogen, mellan- och ytterleden): lätt böjda, som en avslappnad hand på bordet. */
const VILFORM: [number, number, number] = [6, 14, 8];
/** Dockans avslappnade hand `bas` med fingrarna lätt böjda (VILFORM) och samlade (raka i sidled, bredvid varandra). */
function vilform(bas: Vec3[]): Vec3[] {
  const S = bas.map(v => [...v] as Vec3), b = bendsOf(S);
  for (let f = 1; f <= 4; f++) { const c = FINGERS[f], lens = [1, 2, 3].map(j => length(sub(S[c[j]], S[c[j - 1]])));
    fingerFrom(S, f, {flex: [...VILFORM] as [number, number, number], side: b[f - 1].side.map(() => 0) as [number, number, number]}, lens).forEach((p, j) => { S[c[j + 1]] = p; }); }
  return S;
}
/**
 * VILAN SOM DEN VAR TILL 2026-11-30, då Jakob valde en annan (ankaret nedan): handlederna där väntans lyft har dem
 * (medianen), handen med handflatan nedåt i den riktning väntans hand pekar längs filten, fingrarna lätt böjda och samlade
 * (vilform), lutad så att handloven och knogarna ligger lika lågt, och flyttad i höjd så att dess lägsta del är 1,5 mm
 * över filten. Den är inte längre dockans vila, men ANKARET VID SKON (A2.3) ÄR BYGGT FRÅN DEN (ankaretVidSkon: stilens giv
 * till mitten lagd med den som ankare, dess hand som handens ben och dess handleder som bryggornas början), och givarna
 * från A2.3. De är grundsekvenser och ska stå tal för tal (Jakob 2026-11-30: få och mycket bestämda ändringar), så den
 * räknas här som förut och går bara dit.
 */
function vilanForr(doll: Doll, dealer: Kallnamn, vantan: Lyft, vantanNamn: string, dir = LYFT) {
  const fr = dollFrame(doll), H = doll.hand!, kant = kantFor(doll), nar = doll.upperArm + doll.forearm - REN.naturlig;
  const limb = (side: Sida) => {
    const sign = side === 'R' ? 1 : -1, s = side === 'R' ? fr.shoulders[0] : fr.shoulders[1], fr2 = vantan.frames.filter(f => f[side].p);
    // (handen ligger plant på filten med handflatan nedåt, i den riktning väntans hand pekar längs filten: lyftets
    // handflata i vilan är osäker (den pekar mot kameran) och gav en hand som stod på fingertopparna, domaren 2026-11-27)
    const fw0 = flat(medianV(fr2.map(f => axesOf(f[side].p!, sign).forward))), palm0: Vec3 = [0, -1, 0], A0: Axes = {forward: fw0, palm: palm0, across: cross(palm0, fw0)};
    const S = vilform(side === 'R' ? H.rest!.right : H.rest!.left);
    const W0 = medianV(vantan.frames.map(f => f[side].w));
    // (lutad kring sin tvärled så att handloven och knogarna ligger lika lågt: handflatan plant på filten, fingrarna lätt böjda ned mot den)
    const lagt = (b: number) => { const h0: Hand = {a: vridAxlar(A0, A0.across, b), w: W0, S}, p = punkter(h0); return {h0, skillnad: (h0.w[1] - 0.0185) - Math.min(...[5, 9, 13, 17].map(k => p[k][1] - BALL(k)))}; };
    let b0 = 0, minst = Infinity; for (let g = -30; g <= 30; g += 0.5) { const x = Math.abs(lagt(rad(g)).skillnad); if (x < minst) { minst = x; b0 = rad(g); } }
    let h: Hand = lagt(b0).h0; const hojd = -overFilten(h); h = flyttHand(h, [0, hojd, 0]);
    // (når armen inte dit utan att bålen lutar, flyttas handen längs filten mot axeln så långt som behövs)
    let flytt = 0; const mot = flat(sub(s, h.w)); while (length(sub(h.w, s)) > nar && flytt < 0.2) { h = flyttHand(h, mul(mot, 0.002)); flytt += 0.002; }
    // (armbågen där väntans armbåge är i bilden)
    const E0 = medianV(vantan.frames.map(f => f[side].e)), e = armbageSvang(s, h.w, armbageVinkel(s, h, E0, doll, kant, {R: fr.shoulders[0], L: fr.shoulders[1], hip: fr.hip}), doll);
    const eForr = armbageSvang(s, h.w, armbageVinkelForr(s, h, E0, doll, kantForr(doll), {R: fr.shoulders[0], L: fr.shoulders[1], hip: fr.hip}), doll);
    return {limb: {s: r4(s), e: r4(e), w: r4(h.w), k: 1, p: punkter(h).map(r4)} as Limb, eForr: r4(eForr), flytt, hojd, fran: length(sub(h.w, W0))};
  };
  const R = limb('R'), L = limb('L'), k = kortISkon();
  const huvud = add(mitt(fr.shoulders[0], fr.shoulders[1]), kallansMedel(dealer, fr.shoulders[0][2], fr.head[2], dir).huvud);
  const frame: Frame = {card: {c: r4(k.c), l: r4(k.l), n: r4(k.n), id: 0}, R: R.limb, L: L.limb, h: r4(huvud), g: [0, LIVE_CAMERA.height, 0], a: {}};
  const mm = (x: number) => Math.round(x * 1000);
  const about = `Vilan vid livebordet för dockan ${doll.name} (${namnFor(dealer)}s): ankaret som dockans alla rörelser (dockan/rorelser/lyft-${doll.name}-*.json) börjar och slutar exakt i. Axlarna där doll.ts har dem (LIVE.dealer.styles.${dealer}). Handlederna där dealerns väntan i ${vantanNamn} har dem (medianen), händerna plant på filten med handflatan nedåt i den riktning väntans hand pekar, fingrarna lätt böjda och samlade, och flyttade i höjd så att handens lägsta del är 1,5 mm över filten: höger ${mm(R.hojd)} mm, vänster ${mm(L.hojd)} mm${R.flytt || L.flytt ? `; flyttad mot axeln så att armen når utan att bålen lutar: höger ${mm(R.flytt)} mm, vänster ${mm(L.flytt)} mm` : ''}. Huvudet där dealern brukar hålla det mot axlarna (medel över stilens lyft, i modellens huvuds djup), blicken mot livebordets kamera, kortet i skons front (liveShoeCard), minen i vila.`;
  return {namn: 'A1' as const, about, doll: doll.name, hip: r4(fr.hip), frame, fran: {R: R.fran, L: L.fran}, armbageForr: {R: R.eForr, L: L.eForr}};
}
/**
 * VILAN (A1) ÄR VÅR EGEN (Jakob 2026-11-30, bland fyra stillbilder: "B kanske bäst som A1"; "dealern helt normal med
 * händerna precis framför sig på bordet"): båda händerna liggande på filten framför honom, lika långt från kroppens mitt.
 *   framfor  handlederna så här långt framför filtens kant mot dealern (meter): underarmen når då över rullen.
 *   isar     handlederna så här långt från kroppens mitt åt var sida, och `inat` grader är handen riktad in mot mitten.
 *            Med 13 cm låg högern 4 cm in över hans första kort (D.C1) när korten ligger på bordet; med 19 cm och 10°
 *            går den fri med 1 cm (vänstern med 7,6: han sitter 4 cm åt sin vänster om kortens mitt), och handleden står
 *            26° från underarmen. Närmare mitten når handen korten, rakare fram knäcks handleden över 30°.
 *            En kropp med bredare axlar än grunddockans har handlederna `utanforAxeln` utanför axelleden i stället (för
 *            grunddockan är det samma 19 cm): annars kommer underarmen snedare in och handleden knäcks (Viktor: 35°).
 *   luft     så mycket luft har underarmen över rullen i vilan med byggets mått (kantFor): den ligger an (Jakob
 *            2026-11-30 om relingen vid magen: händer och armar får inte gå igenom den). Med byggets vanliga centimeter
 *            lyfts armbågarna drygt 3 cm till och handleden knäcks 35°.
 */
export const VILAN = {framfor: 0.10, isar: 0.19, utanforAxeln: 0.025, inat: 10, luft: 0.002};
/**
 * Ankaret: dockans vila vid livebordet. Axlarna där doll.ts har dem (LIVE.dealer); händerna där VILAN säger, liggande på
 * filten i ställningen `vilar` (kropp/handstallningar.ts), lutade så att handloven och knogarna ligger lika lågt och
 * flyttade i höjd så att handens lägsta del är 1,5 mm över filten; armbågen där handleden står minst från underarmen med
 * underarmen an mot rullen och armen utanför bålen; huvudet där källan `dealer` brukar hålla det mot axlarna; blicken
 * mot kameran; kortet i skon.
 */
export function ankaret(doll: Doll, dealer: Kallnamn, dir = LYFT) {
  const fr = dollFrame(doll), H = doll.hand!, kant = kantFor(doll, true), nar = doll.upperArm + doll.forearm - REN.naturlig, bal = {R: fr.shoulders[0], L: fr.shoulders[1], hip: fr.hip};
  const mittX = mitt(fr.shoulders[0], fr.shoulders[1])[0], isar = Math.max(VILAN.isar, (fr.shoulders[1][0] - fr.shoulders[0][0]) / 2 + VILAN.utanforAxeln);
  const limb = (side: Sida) => {
    const ut = side === 'R' ? -1 : 1, s = side === 'R' ? fr.shoulders[0] : fr.shoulders[1], gir = rad(-ut * VILAN.inat);
    const fw0: Vec3 = [Math.sin(gir), 0, Math.cos(gir)], palm0: Vec3 = [0, -1, 0], A0: Axes = {forward: fw0, palm: palm0, across: cross(palm0, fw0)};
    const S = formAv(side === 'R' ? H.rest!.right : H.rest!.left, stallning(side, 'vilar'));
    const W0: Vec3 = [mittX + ut * isar, 0.02, LIVE.edge[2] + VILAN.framfor];
    // (lutad kring sin tvärled så att handloven och knogarna ligger lika lågt, och sedan så högt att dess lägsta del är 1,5 mm över filten)
    const lagt = (b: number) => { const h0: Hand = {a: vridAxlar(A0, A0.across, b), w: W0, S}, p = punkter(h0); return {h0, skillnad: (h0.w[1] - 0.0185) - Math.min(...[5, 9, 13, 17].map(k => p[k][1] - BALL(k)))}; };
    let b0 = 0, minst = Infinity; for (let g = -30; g <= 30; g += 0.1) { const x = Math.abs(lagt(rad(g)).skillnad); if (x < minst) { minst = x; b0 = rad(g); } }
    let h: Hand = lagt(b0).h0; h = flyttHand(h, [0, -overBordet(h), 0]);
    // (når armen inte dit utan att bålen lutar, flyttas handen längs filten mot axeln så långt som behövs)
    let flytt = 0; const mot = flat(sub(s, h.w)); while (length(sub(h.w, s)) > nar && flytt < 0.2) { h = flyttHand(h, mul(mot, 0.002)); flytt += 0.002; }
    // (armbågen: av lägena kring linjen axel–handled det där handen står minst från underarmen, med underarmen an mot rullen och armen utanför bålen)
    const fram = unit(sub(punkter(h)[9], h.w)); let e = armbageSvang(s, h.w, 0, doll), kost = Infinity;
    for (const x of armKostnader(s, h.w, fram, doll, kant, bal, 0.5)) { const c = x.kost * 100 + grad(vinkel(sub(h.w, x.e), fram)); if (c < kost) { kost = c; e = x.e; } }
    return {limb: {s: r4(s), e: r4(e), w: r4(h.w), k: 1, p: punkter(h).map(r4)} as Limb, flytt, lut: grad(b0), handled: handled(e, h), luft: underarmLuft(e, h.w, kant)};
  };
  const R = limb('R'), L = limb('L'), k = kortISkon();
  const huvud = add(mitt(fr.shoulders[0], fr.shoulders[1]), kallansMedel(dealer, fr.shoulders[0][2], fr.head[2], dir).huvud);
  const frame: Frame = {card: {c: r4(k.c), l: r4(k.l), n: r4(k.n), id: 0}, R: R.limb, L: L.limb, h: r4(huvud), g: [0, LIVE_CAMERA.height, 0], a: {}};
  const mm = (x: number) => Math.round(x * 1000), cm1 = (x: number) => Math.round(x * 1000) / 10;
  const about = `Vilan vid livebordet för dockan ${doll.name}: ankaret som dockans väntor och vägarna till och från skon (dockan/rorelser/lyft-${doll.name}-vantan-*, -till-skon, -hem) börjar och slutar exakt i. Vår egen ställning (Jakobs val 2026-11-30): båda händerna liggande på filten framför honom med handflatan ned (handställningen vilar), handlederna ${cm1(VILAN.framfor)} cm framför filtens kant och ${cm1(isar)} cm från kroppens mitt åt var sida, händerna riktade ${VILAN.inat}° in mot mitten, så att de går fria från hans två första kort; handledens mitt ${mm(R.limb.w[1])} mm över filten (höger) och ${mm(L.limb.w[1])} mm (vänster), handens lägsta del 1,5 mm över den${R.flytt || L.flytt ? `; flyttad mot axeln så att armen når utan att bålen lutar: höger ${mm(R.flytt)} mm, vänster ${mm(L.flytt)} mm` : ''}. Underarmarna ligger an mot rullen vid hans kant (luft ${mm(R.luft)} och ${mm(L.luft)} mm), handleden ${Math.round(R.handled)}° och ${Math.round(L.handled)}° från underarmen. Axlarna där doll.ts har dem, huvudet där ${namnFor(dealer)} brukar hålla det mot axlarna (medel över stilens lyft, i modellens huvuds djup), blicken mot livebordets kamera, kortet i skons front (liveShoeCard), minen i vila.`;
  return {namn: 'A1' as const, about, doll: doll.name, hip: r4(fr.hip), frame};
}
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
function vantanHander(lyft: Lyft, s: Sida, ank: Hand, w: Vec3[], N: number, F: number): Hand[] {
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
 */
export type Gest = {hand: Sida; mitt: number; halv: number} & ({slag: 'flytt'; mm: [number, number]} | {slag: 'vrid'; grader: number} | {slag: 'lyft'; fingrar: number[]; grader: number; steg?: number} | {slag: 'spret'; grader: number});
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
 * Ordningen de spelas i står i samlingen (VILORDNING).
 */
export const VILSLINGOR: {kalla: Kallnamn; nr: number; lyft: string; rutor: [number, number]; kallans: string; egetOrd: string; egen: Gest[]}[] = [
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
];
/**
 * ORDNINGEN SLINGORNA SPELAS I, skriven och inte slumpad (Jakob 2026-11-30 om sitt äldre repo: ren slump räckte inte i
 * vilan; aldrig samma klipp två gånger i rad): ett varv på tolv där varje slinga kommer två gånger, källorna turas om,
 * ingen slinga följer på sig själv (inte heller över varvets skarv) och ingen kommer tillbaka förrän minst tre andra har
 * spelats. Den som spelar vilan går varvet runt från där den slutade förra gången.
 */
export const VILORDNING = ['danilo-1', 'frasse-1', 'danilo-2', 'frasse-2', 'danilo-3', 'frasse-3', 'danilo-1', 'frasse-2', 'danilo-3', 'frasse-1', 'danilo-2', 'frasse-3'];
/**
 * En slingas toning (rutor): händerna, och kroppen, huvudet och minen. Slingan börjar och slutar i vilan av sig själv
 * (slingansLyft, sluten); toningen jämnar bara farten i ändarna. BLICKEN ÄR VILANS I HELA SLINGAN, i kameran: en blick ned
 * mot bordet och upp igen (blickMal, tolv rutor åt var håll) blev på en dryg sekund ett ryck (3,9–4,8° fartbyte på en
 * ruta, lyft-kolla.ts), så källans blick mot bordet är inte med.
 */
const SLINGA = {ton: 4, kropp: 6};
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
function sluten(L: Last): Last {
  const slut = (v: Vec3[]) => { const n = v.length, d = sub(v[n - 1], v[0]); return n > 1 ? v.map((x, t) => sub(x, mul(d, t / (n - 1)))) : v; };
  return {...L, R: {...L.R, s: slut(L.R.s), w: slut(L.R.w), e: slut(L.R.e)}, L: {...L.L, s: slut(L.L.s), w: slut(L.L.w), e: slut(L.L.e)}, h: slut(L.h), huvudV: slut(L.huvudV)};
}
/**
 * Handen `s` i varje ruta av en slinga: vilans hand `ank` med källans handled (`w`, slingans lyft, lugnad: rörelsen från
 * första rutan, tvärs synlinjen längs filten, högst VANTAN.handled) och slingans egna gester för den handen (`egen`).
 * Fingrarna lyfter dessutom medan handen glider (VANTAN.medHandleden), och går aldrig under vilan.
 */
function slingansHander(s: Sida, ank: Hand, w: Vec3[], N: number, F: number, egen: Gest[]): Hand[] {
  const ref = w[0], syn = unit(sub(ref, KAMERA)), ton = (t: number) => smooth(Math.min(t, N - 1 - t) / F), n = w.length, ut = s === 'R' ? -1 : 1;
  const puls = (g: Gest, t: number, efter = 0) => { const x = (t - (g.mitt * (N - 1) + efter)) / g.halv; return Math.abs(x) >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * x)) * ton(t); }, mina = egen.filter(g => g.hand === s);
  // KÄLLANS: handledens rörelse från slingans första ruta, tvärs synlinjen och längs filten. VÅRT EGET: gestens glidning ovanpå.
  const flytt = Array.from({length: N}, (_, t): Vec3 => { const x = sub(w[Math.min(t, n - 1)], ref), tv = sub(x, mul(syn, dot(x, syn))), pl: Vec3 = [tv[0], 0, tv[2]], l = length(pl), k: Vec3 = l > 1e-9 ? mul(pl, VANTAN.handled * Math.tanh(l / VANTAN.handled) / l * ton(t)) : pl;
    return mina.reduce((p, g) => g.slag === 'flytt' ? add(p, mul([ut * g.mm[0] / 1000, 0, g.mm[1] / 1000], puls(g, t))) : p, k); });
  const glid = lagpass(flytt.map((_, t) => clamp01(length(sub(flytt[Math.min(N - 1, t + 1)], flytt[Math.max(0, t - 1)])) * FPS / 2 / VANTAN.glid)), 2).map(clamp01), vila = stallning(s, 'vilar');
  return flytt.map((d, t) => {
    // VÅRT EGET: fingrarnas lyft (gesterna, och lite medan handen glider), spretningen och handens vridning kring handleden
    const lyft = [0, 1, 2, 3, 4].map(i => VANTAN.medHandleden * (i === 4 ? VANTAN.tumme : 1) * glid[t] * ton(t) + mina.reduce((v, g) => g.slag === 'lyft' && g.fingrar.includes(i) ? v + g.grader * (i === 4 ? VANTAN.tumme : 1) * puls(g, t, g.fingrar.indexOf(i) * (g.steg ?? 0)) : v, 0));
    const spret = mina.reduce((v, g) => g.slag === 'spret' ? v + g.grader * puls(g, t) : v, 0), vrid = mina.reduce((v, g) => g.slag === 'vrid' ? v + g.grader * puls(g, t) : v, 0);
    const st: Stallning = {...vila, fingrar: vila.fingrar.map((f, i) => [f[0] - lyft[i], f[1], f[2]]) as Stallning['fingrar'], spret: [-spret, -spret / 3, spret / 3, spret], tumme: vila.tumme.map(([u, ned], j) => [u + (j === 0 ? spret : 0), ned - lyft[4]]) as Stallning['tumme']};
    return {a: vrid ? vridAxlar(ank.a, UP, rad(ut * vrid)) : ank.a, w: add(ank.w, d), S: formAv(ank.S, st)}; });
}

// ---- en giv ------------------------------------------------------------------------------------------------------------
/** Rutorna i lyftet där det händer något: tiderna är dealerns. */
function tiderna(lyft: Lyft, L: Last) {
  const n = L.n, leaves = lyft.leavesShoe!, rests = lyft.rests!;
  const fart = (v: Vec3[]) => v.map((p, t) => t ? length(sub(p, v[t - 1])) * FPS : 0);
  const fL = fart(L.L.w), fR = fart(L.R.w);
  // vänsterhanden stilla vid skon före draget: den sista stilla rutan före leaves är draget, den första i samma stillhet är framme
  let pull = leaves - 2; for (let t = leaves - 1; t >= Math.max(1, leaves - 10); t--) if (fL[t] < 0.25) { pull = t; break; }
  pull = Math.max(2, Math.min(leaves - 2, pull));
  let arrive = pull; while (arrive > Math.max(2, pull - 30) && fL[arrive - 1] < 0.25) arrive--;
  // (vänsterns resa till skon: där farten först är över 15 % av sin topp före framme)
  let topp = 1; for (let t = 1; t <= arrive; t++) if (fL[t] > fL[topp]) topp = t; let resa = topp; while (resa > 1 && fL[resa - 1] > 0.15 * fL[topp]) resa--;
  // bytet: händerna är som närmast en tiondels sekund innan vänstern stannar (live-bj stil-*.json handover); kortet byter
  // hand när vänstern har stannat, i den första rutan efter det närmaste där lyftets vänsterhand går under 0,35 m/s
  let narmast = leaves + 4, best = Infinity; for (let t = leaves + 3; t <= rests - 9; t++) { const d = length(sub(L.L.grepp[t], L.R.grepp[t])); if (d < best) { best = d; narmast = t; } }
  let meet = Math.min(rests - 9, narmast + 4); for (let t = narmast; t <= Math.min(rests - 9, narmast + 6); t++) if (fL[t] < 0.35) { meet = t; break; }
  // (högern lämnar kortet: den första rutan efter att det ligger där lyftets högerhand går över 0,3 m/s, högst fyra rutor)
  let vila = Math.min(n - 3, rests + 4); for (let t = rests + 1; t <= Math.min(n - 3, rests + 4); t++) if (fR[t] > 0.3) { vila = t; break; }
  // KORTET LIGGER när högerns handled stannar vid platsen: den första rutan efter bytet, sedan handen har gått ut fortare än
  // 0,5 m/s längs filten, där den går under 0,15 m/s två rutor i följd (lyftets handled, lugnad); högst lyftets rests. Lyftets
  // rests (live-bj/data/givar.json landed) är där kortet först syns liggande i bildens kortsökning, som kommer sent: i Danilos
  // giv till plats 4 ruta 73, medan kortet ligger stilla på platsen i filmen från ruta 63, där handleden stannar.
  const fP = (x: number) => Math.hypot(L.R.w[x][0] - L.R.w[x - 1][0], L.R.w[x][2] - L.R.w[x - 1][2]) * FPS;
  // (och där handleden är högst 4 cm längs filten från där den är när lyftet säger att kortet ligger: en paus på vägen är det inte)
  const nara = (x: number) => Math.hypot(L.R.w[x][0] - L.R.w[rests][0], L.R.w[x][2] - L.R.w[rests][2]) < 0.04;
  let ligger = rests, snabb = false; for (let t = meet + 2; t < rests; t++) { if (fP(t) > 0.5) snabb = true; if (snabb && fP(t) < 0.2 && fP(t + 1) < 0.2 && nara(t)) { ligger = t; break; } }
  // Vändningen (Danilos giv till plats 4 ruta för ruta, live-bj/rutor/jamfor): framsidan syns fem rutor innan kortet ligger
  // (ruta 58), kortet är plant på filten tre rutor innan (60) och skjuts sedan på plats; vändningen börjar sju rutor före
  // det plana (53), högst tre rutor efter bytet.
  const plan = Math.max(meet + 10, ligger - 3), vandFran = Math.max(meet + 3, plan - 7);
  return {n, resa, arrive, pull, leaves, narmast, meet, rests, vila, ligger: Math.max(ligger, plan + 1), vandFran, plan, framsidan: plan - 2, avstandVidBytet: best};
}
type Tider = ReturnType<typeof tiderna>;
/**
 * En giv börjar redo vid skon (domaren 2026-11-27): lyftet från tre rutor innan vänstern är framme vid skon. Det som är
 * före (handen till skon, huvudet ned ur kameran) hör till vägen till skon. `fran` är lyftets ruta där given börjar.
 */
function franSkon(lyft: Lyft, zA: number): Lyft & {fran: number} {
  if (lyft.leavesShoe === undefined) return {...lyft, fran: 0};
  const s = Math.max(0, tiderna(lyft, last(lyft, zA)).arrive - 3), f = (x?: number) => x === undefined ? x : x - s;
  return {...lyft, fran: s, frames: lyft.frames.slice(s), frameCount: lyft.frames.length - s, leavesShoe: f(lyft.leavesShoe), rests: f(lyft.rests), film_seconds: [Math.round((lyft.film_seconds[0] + s / FPS) * 1000) / 1000, lyft.film_seconds[1]]};
}

/** Stilens ansiktsformer som bär, och minen i en ruta: blinkningarna som korta toppar ovanpå en halverad långsam del, eyeSquint dämpad. */
function minen(L: Last, stil: Stil) {
  const bar = Object.entries(stil.face.shapes).filter(([, v]) => v.verdict === 'carries').map(([k]) => k), n = L.n;
  const spar = Object.fromEntries(bar.map(k => [k, L.a.map(a => a[k] ?? 0)]));
  const langsam = (v: number[]) => v.map((_, t) => median(v.slice(Math.max(0, t - 7), t + 8)));
  for (const k of bar.filter(k => k.startsWith('eyeBlink'))) { const v = spar[k], l = langsam(v), topp = v.map((x, t) => x - l[t]), ut0 = l.map(x => 0.5 * x);
    for (let t = 0; t < n; ) { if (topp[t] <= 0.12) { t++; continue; } let e = t; while (e < n && topp[e] > 0.12) e++;
      if (e - t <= 12) for (let i = Math.max(0, t - 1); i < Math.min(n, e + 1); i++) ut0[i] += Math.max(0, topp[i]); t = e; }
    spar[k] = ut0; }
  for (const k of bar.filter(k => k.startsWith('eyeSquint'))) spar[k] = spar[k].map(x => 0.4 * x);
  return {bar, spar};
}

/**
 * Blickens mål ruta för ruta (N rutor, lyftets n): lyftets fält blick (kameran eller annat), jämnat som flertalet över sju
 * rutor och med stycken kortare än åtta rutor uppgångna i grannen; `ram.vila` (de rutor där dockan är i vilan i början och
 * slutet) är kameran. Varje stycke har ett mål (kameran, eller `malFor` för stycket), och målet går mjukt mellan styckena
 * på tolv rutor (0,4 s) kring gränsen.
 */
function blickMal(lyft: Lyft, N: number, n: number, ram: {vila: [number, number]} | null, malFor: (fran: number, till: number) => Vec3, kamera: Vec3): Vec3[] {
  const raa = Array.from({length: N}, (_, t) => lyft.frames[Math.min(t, n - 1)].blick === 'kameran' ? 1 : 0);
  let lab = raa.map((_, t) => { let s = 0, c = 0; for (let k = t - 3; k <= t + 3; k++) if (k >= 0 && k < N) { s += raa[k]; c++; } return s * 2 >= c ? 1 : 0; });
  if (ram) lab = lab.map((x, t) => t <= ram.vila[0] || t >= ram.vila[1] ? 1 : x);
  const runs: {fran: number; till: number; lab: number}[] = [];
  lab.forEach((x, t) => { const r = runs.at(-1); if (r && r.lab === x) r.till = t; else runs.push({fran: t, till: t, lab: x}); });
  for (let i = 0; i < runs.length;) { const r = runs[i]; if (runs.length > 1 && r.till - r.fran + 1 < 8 && r.fran > 0 && r.till < N - 1) { const g = i > 0 ? runs[i - 1] : runs[i + 1]; g.fran = Math.min(g.fran, r.fran); g.till = Math.max(g.till, r.till); runs.splice(i, 1);
    for (let k = 1; k < runs.length;) { if (runs[k].lab === runs[k - 1].lab) { runs[k - 1].till = runs[k].till; runs.splice(k, 1); } else k++; } i = 0; } else i++; }
  const mal = runs.map(r => r.lab ? kamera : malFor(r.fran, r.till));
  const vikter = runs.map((r, i) => Array.from({length: N}, (_, t) => (i ? smooth((t - (r.fran - 0.5) + 6) / 12) : 1) * (i < runs.length - 1 ? 1 - smooth((t - (r.till + 0.5) + 6) / 12) : 1)));
  return Array.from({length: N}, (_, t) => { let s = 0, p: Vec3 = [0, 0, 0]; vikter.forEach((w, i) => { s += w[t]; p = add(p, mul(mal[i], w[t])); }); return s > 1e-6 ? mul(p, 1 / s) : kamera; });
}

/** Ett ankare (rörelseschemats namn, dockan/rorelsekatalog.json): vilan A1 eller redo vid skon A2.3; axelRef: lyftets axlars mitt där ankaret är taget (A2.3), annars stilens medel; huvudVinklar: huvudets nick, vridning och tippning i ankaret (grader från kameran, som huvudMot), annars noll. */
/** `armbageForr`: ankarets armbågar som de räknades till 2026-11-30 (armbageVinkelForr); händerna i en giv står efter dem (bygg). Skrivs inte i ankarets fil. */
export type Ankare = {namn: 'A1' | 'A2.3'; about: string; doll: string; hip: Vec3; frame: Frame; axelRef?: Vec3; huvudVinklar?: Vec3; armbageForr?: Record<Sida, Vec3>};
/**
 * sikte: hur mycket högerns mål på kortet flyttas (meter) för att kortet ska landa där målet är, när handens rättningar flyttade
 * det (siktat nedan). mal: kortplatsen och kortet där handen ska lägga det (malet nedan); utan det kortplatsen närmast där
 * lyftets kort lades, och kortet där den riktiga dealerns kort låg. tillBytet: skon till bytet görs ur den här given (korGivar),
 * så dess del före bytet spelas: en höger som i lyftet kommer till bytet från ett annat kort går då ur ankaret ända fram
 * till bytet (bygg, utanVantan). I en giv som bara är källa till bytet till en plats spelas den delen aldrig.
 */
type Bygg = {doll: Doll; dealer: Kallnamn; stilFil: Stil; lyft: Lyft; ank: Ankare; minen: ReturnType<typeof minen>; dir?: string; sikte?: Vec3; mal?: Mal; tillBytet?: boolean; slinga?: {egen: Gest[]}};
/** Var en giv lägger kortet: kortplatsen (LIVE.cards), kortet plant där, och om det är där den riktiga dealerns kort låg (lyftet) eller kortplatsen själv. */
export type Mal = {plats: string; kort: Kort; kalla: 'lyftet' | 'platsen'};

/**
 * Hur mycket smalare än i väntans egen median axlarna får se ut i bilden innan det räknas som en vridning av bålen (andel).
 * Vinkeln ur bredden är mycket känslig nära noll: 1 % smalare är 8°, och 1 % är också vad axlarna krymper i bilden när
 * han lutar sig knappt 2 cm från kameran (den står 1,75 m från dem). I de fyra väntorna håller sig bredden inom 1,0 %
 * av sin median (0,3–1,0 %), så utan marginalen ryckte bålen 5–9° på det; en bål som verkligen vrids 20° är 6 % smalare.
 */
const VANTAN_SMALARE = 0.02;
/**
 * Kroppen i varje ruta av rörelsen (N rutor, lyftets ruta li(t)): axlarna ur lyftet i dockans djup och bredd, och huvudet
 * (blicken sätts av blickMal); tonade mot ankaret i ändarna. Bålens vridning kring lodlinjen är lyftets: axlarna ser smalare ut i bilden när
 * bålen är vriden (live-bj/README.md "Kroppen följer handen": 12 % smalare vid skon), så vinkeln är den som ger lyftets
 * bredd mot stilens fulla (medel.bredd), högst dockans mostTwist; bröstet vänds åt det håll händerna arbetar (`hall`).
 * I EN VÄNTAN räknas bredden mot väntans egen (medianen, VANTAN_SMALARE): den fulla bredden är mätt i andra stycken av
 * filmen, där han sitter annorlunda, och mot den vred sig dockan 7–18° ur vilan i varje väntan fast källan satt still.
 */
function kroppen(b: Bygg, L: Last, medel: ReturnType<typeof kallansMedel>, zHuvud: number, ton: (t: number) => number, N: number, hall: (t: number) => number) {
  const f0 = b.ank.frame, n = L.n, li = (t: number) => Math.min(t, n - 1), halv = b.doll.place.kind === 'seat' ? b.doll.place.shouldersApart / 2 : 0.18;
  // (ankarets egen hållning där rörelsen är ankarets: axlarnas riktning och huvudet mot axlarna, i vilan som vid skon)
  // (i en slinga genom vilan räknas axlarna och huvudet från slingans egen första ruta, inte från källans medel över andra
  // filmstycken: slingan börjar i vilan utan att först glida till källans hållning i just det stycket)
  const ankMitt = mitt(f0.R.s, f0.L.s), ankDir = unit(sub(f0.L.s, f0.R.s)), ankHuvud = sub(f0.h, ankMitt), ref = b.slinga ? axelMitt(L, 0) : b.ank.axelRef ?? medel.mitt;
  const huvud0 = b.slinga ? sub(sub(tillDjup(L.h[0], zHuvud), axelMitt(L, 0)), ankHuvud) : null;
  const bredder = Array.from({length: n}, (_, j) => { const v = sub(L.L.s[j], L.R.s[j]); return Math.hypot(v[0], v[1]); });
  const full = b.lyft.leavesShoe === undefined ? median(bredder) * (1 - VANTAN_SMALARE) : medel.bredd;
  const vrid = lagpass(bredder.map(wp => Math.min(b.doll.mostTwist, Math.acos(Math.min(1, wp / full)))), 2);
  return Array.from({length: N}, (_, t) => {
    const j = li(t), w = ton(t), m = add(ankMitt, mul(sub(axelMitt(L, j), ref), w)), v = sub(L.L.s[j], L.R.s[j]), r2 = unit([v[0], v[1], 0]), y = Math.max(0, vrid[j]) * hall(t);
    // (bröstet åt +x: höger axel fram, mot spelarna)
    const rikt: Vec3 = unit([r2[0] * Math.cos(y), r2[1], -Math.sin(y)]), dir = unit(lerp(ankDir, rikt, w));
    const S: [Vec3, Vec3] = [sub(m, mul(dir, halv)), add(m, mul(dir, halv))];
    const hm0 = sub(tillDjup(L.h[j], zHuvud), axelMitt(L, j)), hm = huvud0 ? sub(hm0, huvud0) : hm0, h = add(m, lerp(ankHuvud, hm, w));
    return {S, h};
  });
}

/** Rörelsen: en giv eller en väntan, ruta för ruta. */
export function bygg(b: Bygg) {
  const {doll, lyft} = b, fr = dollFrame(doll), zAxlar = fr.shoulders[0][2], L = b.slinga ? sluten(last(lyft, zAxlar)) : last(lyft, zAxlar), n = L.n, kant = kantFor(doll);
  const zHuvud = fr.head[2], medel = kallansMedel(b.dealer, zAxlar, zHuvud, b.dir), F = b.slinga ? SLINGA.ton : 10, f0 = b.ank.frame, giv = lyft.leavesShoe !== undefined;
  const ank: Record<Sida, Hand> = {R: {a: axesOf(f0.R.p, 1), w: f0.R.w, S: local(f0.R.p, axesOf(f0.R.p, 1))}, L: {a: axesOf(f0.L.p, -1), w: f0.L.w, S: local(f0.L.p, axesOf(f0.L.p, -1))}};
  const fri = {R: lyftetsHander(lyft, 'R', ank.R.S, L.R.bort), L: lyftetsHander(lyft, 'L', ank.L.S, L.L.bort)};
  // HÄNDERNA I EN GIV ÄR STÄLLNINGARNA SATTA FÖR HAND (dockan/kropp/handstallningar.ts): i varje ruta två ställningar ur gången
  // (GANGEN) och andelen mellan dem, lagda på dockans egen hand (formAv) med handen riktad längs filten som lyftets
  // (riktad). Handleden är lyftets. `gang` sätts när givens tider är kända (nedan); i en väntan finns ingen gång.
  type Steg = {a: string; b: string; k: number};
  let gang: Record<Sida, (x: number) => Steg> | null = null;
  const former = new Map<string, Vec3[]>(), form = (s: Sida, namn: string) => { const k = `${s}.${namn}`; if (!former.has(k)) former.set(k, formAv(ank[s].S, stallning(s, namn, b.dealer))); return former.get(k)!; };
  /** Hur mycket högern väntar platt på filten i rutan (andel), för armbågen längs relingen. */
  const vantarR = Array<number>(n).fill(0);
  /** Hur mycket högern är vriden kring lodlinjen från lyftets riktning i rutan (radianer): mot platsen, så att kortet ligger i handen som ställningarna har det (lagBar nedan). */
  let girR: (x: number) => number = () => 0;
  const lyftHand = (s: Sida, t: number): Hand => { const j = Math.min(t, n - 1), h: Hand = {a: L[s].vinklar[j], w: L[s].w[j], S: fri[s].S[j]}; if (!gang) return h;
    const g = gang[s](j), ts = s === 'R' ? -1 : 1, a0 = s === 'R' && girR(j) ? vridAxlar(h.a, UP, girR(j)) : h.a;
    return {a: axlarMellan(riktad(a0, stallning(s, g.a, b.dealer), ts), riktad(a0, stallning(s, g.b, b.dealer), ts), g.k), w: h.w, S: formMellan(form(s, g.a), form(s, g.b), g.k)}; };
  /** Högerns kontakt med kortet: tumtoppen, som håller det från nypet i bytet tills handen lämnar det. */
  const kontaktR = (h: Hand): Vec3 => punkter(h)[TUMME];
  const fart = (s: Sida, t: number): Vec3 => { const w = L[s].w, a = Math.max(0, t - 1), c = Math.min(n - 1, t + 1); return mul(sub(w[c], w[a]), 1 / Math.max(1, c - a)); };
  const vTopp = (namn: string, ers: number) => Math.min(1.3, b.stilFil.speed[namn]?.top_m_s?.best?.median ?? ers);

  // ---- tiderna, bryggorna och var varje hand är ----------------------------------------------------------------------
  let ti: Tider | null = null, N = n, plats: string | null = null, malKort: Kort | null = null, malKalla: 'lyftet' | 'platsen' = 'platsen';
  // (kortet i högern från bytet: plant under tummen, tummens plats på det plana kortet, tumtoppens höjd som kortet kräver och greppet i handens axlar; lagBar)
  type Bar = {plant: (tipp: Vec3) => Kort; tumPa: [number, number]; hojd: (x: number) => number; grepp: (x: number, S: Vec3[]) => Grepp};
  let bar: Bar | null = null, lagBar: (() => void) | null = null;
  const barNu = (): Bar => { if (!bar) throw Error('kortet i högern är inte satt'); return bar; };
  const faser: Record<Sida, Fas[]> = {R: [], L: []}, egen: Record<Sida, [number, number] | null> = {R: null, L: null};
  // (bryggorna: från ankaret i rutan t0 till lyftet i t1, och från lyftet i t2 till ankaret i t3)
  const bryggor: Record<Sida, {t0: number; t1: number; t2: number; t3: number}> = {R: {t0: 0, t1: 0, t2: n - 1, t3: n - 1}, L: {t0: 0, t1: 0, t2: n - 1, t3: n - 1}};
  let kvittoGir = {iHanden: 0, handenVriden: 0};
  let vidSkonHem = false, huvudSlut: {e0: number; N: number} | null = null;
  /** Högern väntar inte på kortet före bytet: dess brygga ur ankaret går då ända fram till bytet (nedan). */
  let utanVantan = false;
  if (giv) {
    ti = tiderna(lyft, L); const t = ti, fR = L.R.w.map((p, i) => i ? length(sub(p, L.R.w[i - 1])) * FPS : 0);
    // vänstern: ur vilan till lyftet där dess resa till skon börjar om ankaret ligger nära den (under 6 cm), annars ända fram till skon
    const nara = length(sub(L.L.w[t.resa], ank.L.w)) < 0.06, t1L = nara ? t.resa : t.arrive, TL = bryggTid(length(sub(L.L.w[t1L], ank.L.w)), vTopp('left_to_shoe', 1.1));
    bryggor.L.t1 = t1L; bryggor.L.t0 = Math.max(0, t1L - TL);
    // högern: ur vilan till där den väntar på kortet före bytet (den första rutan i stillheten närmast före bytet, farten
    // under 0,25 m/s), annars till bytet; den går ut medan vänstern går till skon (som dealern gör i 64 och 94 % av turerna,
    // live-bj/README.md), högst dubbelt så långsamt som stilens fart
    let st = t.meet - 1; while (st > 1 && fR[st] < 0.25) st--; st = Math.min(t.meet - 1, st + 1);
    // EN HÖGER SOM KOMMER FRÅN ANDRA HÅLLET (Frasses giv till mitten: han går nästan aldrig hem mellan korten, så lyftets
    // höger kommer till bytet från det förra kortet, 19 cm åt hans vänster, och väntar aldrig: rutan före bytet går den över
    // 0,25 m/s, mot ankaret och inte från det) går ur ankaret ända fram till bytet: lyftet före bytet är vägen från ett
    // annat kort och hör inte till en giv ur ankaret vid skon. När bryggan slutade en ruta före bytet, i lyftets fart från
    // det hållet, gick handen 13 cm förbi bytet åt hans vänster och tillbaka i en krok, med armen 37 mm in i bålen.
    utanVantan = !!b.tillBytet && fR[t.meet - 1] >= 0.25 && dot(fart('R', t.meet - 1), sub(L.R.w[t.meet], ank.R.w)) < 0;
    const TR0 = bryggTid(length(sub(L.R.w[st], ank.R.w)), vTopp('right_out', 1.0)), t1R = utanVantan ? t.meet : Math.max(st, Math.min(t.meet, TR0));
    bryggor.R.t1 = t1R; bryggor.R.t0 = Math.max(0, t1R - 2 * bryggTid(length(sub(L.R.w[t1R], ank.R.w)), vTopp('right_out', 1.0)));
    // hem: högern från rutan den lämnar kortet till vilan; klippet slutar när den är hemma. Vänstern följer lyftet så länge
    // och går hem i en kort brygga från där den då är (står den vid skon efter nästa kort är det märkt).
    const t2R = t.vila, TRh = Math.max(HEM_MIN, bryggTid(length(sub(L.R.w[t2R], ank.R.w)), HEM_FART)), ER = t2R + TRh;
    bryggor.R.t2 = t2R; bryggor.R.t3 = ER;
    let t2L = Math.min(n - 1, ER - 8); for (; t2L > t.meet + 8; t2L--) if (t2L + bryggTid(length(sub(L.L.w[t2L], ank.L.w)), vTopp('left_to_shoe', 1.1)) <= ER) break;
    t2L = Math.max(t.meet + 8, Math.min(n - 1, t2L)); const TLh = bryggTid(length(sub(L.L.w[t2L], ank.L.w)), vTopp('left_to_shoe', 1.1));
    bryggor.L.t2 = t2L; bryggor.L.t3 = Math.max(ER, t2L + TLh);
    vidSkonHem = length(sub(L.L.w[t2L], kortISkon().c)) < 0.15;
    N = Math.max(bryggor.R.t3, bryggor.L.t3) + 1;
    // (kroppen reser sig ur givens lutning på minst KROPP_GIV rutor sedan högern har lämnat kortet: när den fick bara bryggans
    // rutor gick huvudet 19 mm per ruta i en giv där bålen lutade mer, mot dealerns 4)
    N = Math.max(N, Math.min(bryggor.R.t2, bryggor.L.t2) + KROPP_GIV + 1);
    // (huvudet går tillbaka till ankarets först när kortet ligger, och inte fortare än dealern själv vrider sitt: räcker
    // given inte till det blir den så mycket längre, med händerna kvar i ankaret)
    huvudSlut = huvudetsSlut(L.huvudV, b.ank.huvudVinklar ?? [0, 0, 0], t.ligger, N, true); N = huvudSlut.N;
    // platsen: given till (b.mal), annars den kortplats för lyftets plats som ligger närmast där lyftets kort lades
    if (b.mal) { plats = b.mal.plats; malKort = b.mal.kort; malKalla = b.mal.kalla; }
    else { const seat = /seat (\d)/.exec(lyft.to ?? '')![1], landat = lyft.frames[t.rests].card?.c ?? L.R.grepp[t.rests];
      plats = Object.keys(LIVE.cards).filter(id => id.startsWith(`P${seat}.`)).sort((x, y) => Math.hypot(LIVE.cards[x].at[0] - landat[0], LIVE.cards[x].at[2] - landat[2]) - Math.hypot(LIVE.cards[y].at[0] - landat[0], LIVE.cards[y].at[2] - landat[2]))[0];
      // (kortets mål: där den riktiga dealerns kort låg i den här given, annars kortplatsen; handen för det dit, nedan)
      const iFilmen = kortetIFilmen(lyft); malKort = iFilmen ?? kortPaPlats(plats); malKalla = iFilmen ? 'lyftet' : 'platsen'; }
    const malKortet = malKort, malL = malKortet.l;
    // (hur långt kortet är vänt i högerns hand i rutan x: källans egen vändning ur spårningen, SPARAT.vant)
    const VANT = SPARAT[b.dealer].vant, tVand = t.plan - VANT.length, vant = (x: number) => x < tVand ? 0 : x >= t.plan ? 1 : VANT[t.plan - x - 1];
    // GÅNGEN MELLAN STÄLLNINGARNA (handstallningar.ts GANGEN) i den här givens rutor: händelserna är lyftets, kortet är inne
    // i handen INNE rutor efter mötet (högst till vändningen börjar) och på kant där källans egen vändning är halv. Mellan
    // två ställningar går handen mjukt; medan kortet vänds följer den kortets vändning, så att handen är i ställningen
    // för kortet på kant just när kortet är det.
    const tIn = Math.max(t.meet + 2, Math.min(t.meet + INNE, tVand));
    /** Rutan (med bråk) där kortet är vänt `v`. */
    const rutaVidVant = (v: number) => { for (let x = tVand; x <= t.plan; x++) if (vant(x) >= v) { const v0 = x > tVand ? vant(x - 1) : 0; return x - 1 + (v - v0) / Math.max(1e-6, vant(x) - v0); } return t.plan; };
    const rutaFor: Record<Handelse, number> = {draget: t.pull, ute: t.leaves, motet: t.meet, inne: tIn, paKant: rutaVidVant(VANT_VID.paKant!), faller: rutaVidVant(VANT_VID.faller!), plant: t.plan};
    gang = Object.fromEntries((['R', 'L'] as Sida[]).map(s => { const nycklar = GANGEN[s].map(g => ({...g, x: rutaFor[g.vid] + g.rutor}));
      for (let i = 1; i < nycklar.length; i++) nycklar[i].x = Math.max(nycklar[i].x, nycklar[i - 1].x + 0.001);
      return [s, (x: number): Steg => { const i = nycklar.findIndex(g => g.x > x); if (i === 0) return {a: nycklar[0].stallning, b: nycklar[0].stallning, k: 0}; if (i < 0) { const g = nycklar.at(-1)!; return {a: g.stallning, b: g.stallning, k: 0}; }
        const A = nycklar[i - 1], B2 = nycklar[i], vA = A.rutor ? undefined : VANT_VID[A.vid], vB = B2.rutor ? undefined : VANT_VID[B2.vid];
        const k = vA === undefined || vB === undefined ? smooth((x - A.x) / (B2.x - A.x)) : smooth((vant(x) - vA) / (vB - vA));
        return {a: A.stallning, b: B2.stallning, k}; }]; })) as Record<Sida, (x: number) => Steg>;
    lagBar = () => {
      // KORTET I HÖGERNS HAND, I HANDENS EGNA AXLAR (grepp), så att det går med handen i varje ruta. I mötet sitter det i
      // nypet mellan tummen och pekfingret (ställningen R.tar: kortINypet). Sedan fälls det in under den lösa nävens fyra
      // fingrar med ryggen mot dynorna (R.bar), vänds kring långsidan vid pekfingret, gångjärnet, så att det står på kant i
      // vecket mellan tummen och pekfingret med framsidan mot tummen (R.vander), och läggs plant under tummen (R.lagger):
      // greppVant. Kortets vinkel kring handflatans normal är givens: det läggs åt det håll platsen har (ramen S), och
      // ligger så i handen hela vägen (mätt över givarna skiljer den 48° mellan plats 1 och 7, mer än handleden tar).
      const S: Ram = {l: malL, n: UP}, sR = (namn: string) => stallning('R', namn, b.dealer), under = sR('lagger').kort, nyp = sR('tar').kort;
      if (under?.slag !== 'tummen' || nyp?.slag !== 'nyp') throw Error('Ställningen R.lagger ska ha kortet under tummen (slag tummen) och R.tar i nypet (slag nyp): dockan/kropp/handstallningar.ts.');
      // (tummen på det plana kortet: så långt in från den bortre kortsidan och från långsidan åt dealerns vänster)
      const tumPa: [number, number] = [-(HK / 2 - under.fran[0]), WK / 2 - under.fran[1]], m = ramMed(S);
      // (kortets vinkel i handen kring handflatans normal när det läggs är givens: platsens håll mot handens. Ställningarna
      // håller för GIR_I_HANDEN; är vinkeln större vrids handen kring lodlinjen mot platsen med det som är över, mjukt från
      // mötet till att kortet är inne i handen, och står så tills handen lämnar kortet)
      { girR = () => 0; const F0 = flat(lyftHand('R', t.plan).a.forward), gir = grad(Math.atan2(dot(cross(malL, F0), UP), dot(F0, malL))), over = gir - clamp(gir, GIR_I_HANDEN[0], GIR_I_HANDEN[1]);
        if (Math.abs(over) > 0.5) girR = x => -rad(over) * smooth((x - t.meet) / (tIn - t.meet)); kvittoGir = {iHanden: r1(gir - over), handenVriden: r1(over)}; }
      const plant = (tipp: Vec3): Kort => { const E = sub(tipp, mul(m.n, BALL(TUMME) + LUFT + T / 2)); return {c: sub(sub(E, mul(m.l, tumPa[0])), mul(m.a, tumPa[1])), l: m.l, n: m.n}; };
      const H = (x: number) => lyftHand('R', x), hP = H(t.plan), KP = plant(kontaktR(hP)), gLand = iHanden(hP, KP), aH = inn(hP, cross(KP.n, KP.l));   // (aH: kortets tvärled åt tumsidan; handens axlar är ett vänstersystem, så kryssprodukten tas i världen)
      const hM = H(t.meet), KM0 = kortINypet(punkter(hM), hM.a, -1, nyp, BALL(TUMME) + LUFT), iNypet = {...iHanden(hM, KM0), a: inn(hM, cross(KM0.n, KM0.l))};
      const G = hogernsGrepp({tar: form('R', 'tar'), bar: form('R', 'bar'), vander: form('R', 'vander')}, {bar: sR('bar').kort, vander: sR('vander').kort}, iNypet, {c: gLand.c, l: gLand.l, n: gLand.n, a: aH, tumme: tumPa}, BALL, LUFT);
      // (i mötet i nypet; därifrån in under fingrarna till rutan tIn; sedan buret och vänt som källan vänder det)
      const grepp = (x: number, S: Vec3[]): Grepp => x >= tIn ? G.vand(vant(x), S) : x <= t.meet ? G.nyp : G.inn((x - t.meet) / (tIn - t.meet), S);
      // (tumtoppens höjd som kortet kräver: i nypet så högt över filten som ställningen säger, i handen lyft KORT_LYFT, plant på filten när det läggs)
      const hojd = Array.from({length: n + 1}, (_, x) => { if (x >= t.plan) return -kortLagst(plant([0, 0, 0]));
        const y = Math.max(x, t.meet), h = H(Math.min(y, n - 1)); return kontaktR(h)[1] - kortLagst(urHanden(h, grepp(y, h.S))) + lyftVid({...t, paKant: Math.max(t.vandFran + 1, rutaFor.paKant)}, y, nyp.overFilten ?? 0); });
      bar = {plant, tumPa, grepp, hojd: (x: number) => hojd[clamp(Math.round(x), 0, n)]}; };
    const B = bryggor;
    faser.L = [{fran: 0, till: B.L.t0, vad: 'vilan', kalla: 'ankaret'}, {fran: B.L.t0, till: B.L.t1, vad: nara ? 'ur vilan in i lyftet' : 'ur vilan till skon', kalla: 'brygga'},
      ...(nara ? [{fran: t.resa, till: t.arrive, vad: 'till skon', kalla: 'lyftet' as const}] : []), {fran: t.arrive, till: t.pull, vad: 'vid skon', kalla: 'lyftet'}, {fran: t.pull, till: t.leaves, vad: 'drar kortet ur skon', kalla: 'lyftet'},
      {fran: t.leaves, till: t.meet, vad: 'skjuter kortet plant till högern och reser det mot högerns nyp', kalla: 'lyftet'}, {fran: t.meet, till: B.L.t2, vad: 'släpper kortet, fri', kalla: 'lyftet'},
      {fran: B.L.t2, till: B.L.t3, vad: vidSkonHem ? 'hem från skon (lyftets vänster är vid skon efter nästa kort: kan bytas mot vänstern vid skon)' : 'hem', kalla: 'brygga'}, {fran: B.L.t3, till: N - 1, vad: 'vilan', kalla: 'ankaret'}];
    faser.R = [{fran: 0, till: B.R.t0, vad: 'vilan', kalla: 'ankaret'}, {fran: B.R.t0, till: B.R.t1, vad: 'ur vilan in i lyftet', kalla: 'brygga'}, {fran: B.R.t1, till: t.meet, vad: 'väntar på kortet', kalla: 'lyftet'},
      {fran: t.meet, till: t.vandFran, vad: 'tar kortet mellan pekfingret och tummen och fäller in det under fingrarna, ryggen mot dynorna', kalla: 'lyftet'}, {fran: t.vandFran, till: t.plan, vad: 'vänder kortet i handen kring långsidan vid pekfingret, ned på filten med framsidan upp', kalla: 'lyftet'},
      {fran: t.plan, till: t.ligger, vad: 'skjuter kortet på plats med tummen', kalla: 'lyftet'}, {fran: t.ligger, till: B.R.t2, vad: 'tummen vilar på kortet', kalla: 'lyftet'},
      {fran: B.R.t2, till: B.R.t3, vad: 'hem', kalla: 'brygga'}, {fran: B.R.t3, till: N - 1, vad: 'vilan', kalla: 'ankaret'}];
    for (const s of ['R', 'L'] as Sida[]) faser[s] = faser[s].filter(x => x.till > x.fran);
    egen.L = [t.resa, t.meet]; egen.R = [Math.max(B.R.t1, t.meet - 6), t.vila];
  }

  // ---- djupet: förankrat vid kontakterna, längs synlinjen från livebordets kamera -------------------------------------------
  // Ett lyft ur en kamera är säkert tvärs synlinjen (det bilden visar) och osäkert längs den (djupet: 5–7 cm fel i median).
  // Bordets punkter är kända i alla tre led. Där en hand rör kortet (vänstern vid skon, vänstern på filten när kortet är ute,
  // högern i bytet, högern när kortet ligger) flyttas den därför längs sin synlinje så långt kontakten kräver: i filmens
  // bild står den kvar. Flytten tonas mjukt mellan kontakterna och bort efter dem. Det som ändå inte går ihop rättas tvärs
  // synlinjen, högst KONTAKT, och resten är ett fynd om lyftet eller bordet (kvittots kontakt, med bildpunkter).
  const KAM: Vec3 = [0, LIVE_CAMERA.height, 0], syn = (s: Sida, t: number) => unit(sub(L[s].w[Math.min(t, n - 1)], KAM));
  const tvars = (v: Vec3, u: Vec3): Vec3 => sub(v, mul(u, dot(v, u)));
  const pxAv = (a: Vec3, b: Vec3) => { const A = liveSee(a), Bp = liveSee(b); return A && Bp ? Math.round(Math.hypot(A.x - Bp.x, A.y - Bp.y)) : NaN; };
  /** Hur långt längs `u` punkten P0 ska flyttas (högst 25 cm åt vardera hållet) för att `mal` ska bli minst. */
  const langsMed = (P0: Vec3, u: Vec3, mal: (P: Vec3) => number) => { let best = 0, c = Infinity; for (let l = -0.25; l <= 0.25 + 1e-9; l += 0.002) { const x = mal(add(P0, mul(u, l))) + Math.abs(l) * 0.002; if (x < c) { c = x; best = l; } } return best; };
  /** Mjukt genom nycklarna [ruta, värde]; före den första och efter den sista som den. */
  const genom = (keys: [number, number][]) => (t: number) => { if (!keys.length) return 0; if (t <= keys[0][0]) return keys[0][1]; const k = keys.findIndex(([x]) => x >= t); if (k < 0) return keys.at(-1)![1];
    const [a, va] = keys[k - 1], [b2, vb] = keys[k]; return b2 > a ? va + (vb - va) * mjuk((t - a) / (b2 - a)) : vb; };
  const djupF: Record<Sida, (t: number) => number> = {R: () => 0, L: () => 0};
  const sido: Record<Sida, {v: Vec3; w: (t: number) => number}[]> = {R: [], L: []}, andpunkt: {v: Vec3; w: (t: number) => number} = {v: [0, 0, 0], w: () => 0};
  const kontakt: Record<string, {langsMm: number; tvarsMm: number; behovdesMm: number; px: number}> = {};
  const ramp =(t: number, a: number, b: number) => b <= a ? (t >= b ? 1 : 0) : smooth((t - a) / (b - a));
  if (giv && ti && plats && malKort && lagBar) {
    const t = ti, K0 = kortISkon(), KL = malKort, hojdKort = (x: number) => barNu().hojd(x);
    const ryggen =(k: Kort, p: Vec3) => add(paKortet(k, p), mul(k.n, -T / 2));
    const not = (vad: string, l: number, P: Vec3, mal: Vec3, u: Vec3, lat: Vec3) => { kontakt[vad] = {langsMm: Math.round(l * 1000), tvarsMm: Math.round(length(lat) * 1000), behovdesMm: Math.round(length(tvars(sub(mal, P), u)) * 1000), px: pxAv(P, mal)}; };
    // (högern väntar på filten från strax efter att den kommit in i lyftet tills den sluter sig om kortet, fyra rutor före mötet)
    for (let x = 0; x < n; x++) vantarR[x] = smooth((x - bryggor.R.t1) / 6) * (1 - smooth((Math.min(x, t.vila) - (t.meet - 4)) / 4));
    lagBar();
    // (tumtoppens höjd tas med djupet längs synlinjen, nedan, så att den knutna handen står lågt som dealerns)
    // vänstern vid skon: fingertopparnas dynor på kortets rygg i draget
    const uS = syn('L', t.pull), PS0 = dynor(lyftHand('L', t.pull)), lS = langsMed(PS0, uS, P => length(sub(ryggen(K0, P), P))), PS = add(PS0, mul(uS, lS)), latS = begrans(tvars(sub(ryggen(K0, PS), PS), uS), KONTAKT);
    not('vänstern mot kortet i skon', lS, PS, ryggen(K0, PS), uS, latS);
    // vänstern när kortet är ute: dynorna på kortets rygg, kortet plant på filten
    const uU = syn('L', t.leaves), lU = clamp((T - lagstaTopp(lyftHand('L', t.leaves))) / (uU[1] || -1e-6), -0.25, 0.25);
    kontakt['vänstern på kortet när det är ute'] = {langsMm: Math.round(lU * 1000), tvarsMm: 0, behovdesMm: 0, px: 0};
    // bytet: kortet sitter i högerns nyp (ställningen R.tar) så högt som den säger (djupet längs synlinjen), och vänsterns
    // fingertoppar är bakom dess övre del (vanstersTopp), längs sin synlinje och högst KONTAKT tvärs; den släpper först när
    // högern har det
    const uM = syn('R', t.meet), hM0 = lyftHand('R', t.meet), lM = (hojdKort(t.meet) - kontaktR(hM0)[1]) / (uM[1] || -1e-6);
    kontakt['högern mot kortet i bytet'] = {langsMm: Math.round(lM * 1000), tvarsMm: 0, behovdesMm: 0, px: 0};
    const KM = urHanden(flyttHand(hM0, mul(uM, lM)), barNu().grepp(t.meet, hM0.S)), uB = syn('L', t.meet), reses = Math.abs(KM.n[1]) < 0.7, malB = vanstersTopp(KM, 1, reses), PB0 = toppMitt(lyftHand('L', t.meet));
    const lB = langsMed(PB0, uB, P => length(sub(malB, P))), PB = add(PB0, mul(uB, lB)), latB = begrans(tvars(sub(malB, PB), uB), KONTAKT);
    not('vänstern på kortet i bytet', lB, PB, malB, uB, latB);
    // (medan vänstern skjuter kortet plant över filten fram till högern ligger dynorna på kortets rygg, ruta för ruta, och
    // medan den reser det vid kortets övre kortsida, som går upp kring den nedre)
    const tagD = Math.max(3, Math.min(TAG, t.meet - t.leaves - 1)), skjut: [number, number][] = [];
    for (let x = t.leaves + 1; x <= t.meet - tagD; x++) { const uX = syn('L', x); skjut.push([x, clamp((T - lagstaTopp(lyftHand('L', x))) / (uX[1] || -1e-6), -0.25, 0.25)]); }
    { const res = resning(KM), kM = sub(KM.c, mul(KM.l, HK / 2));
      for (let x = t.meet - tagD + 1; x < t.meet; x++) { const u = (x - (t.meet - tagD)) / tagD, sx = 0.5 * u + 0.5 * smooth(u), rx = res(sx), mal = vanstersTopp({c: add(kM, mul(rx.l, HK / 2)), l: rx.l, n: rx.n}, sx, reses), P0 = toppMitt(lyftHand('L', x));
        // (ett kort som knappt reses, Frasses, glider plant under vänsterns fingrar ända fram till bytet: dynorna på ryggen som
        // rutorna före, och upp med den så högt som högern lyfter den, lyftsPlatt)
        if (!reses) { const uX = syn('L', x), hB = malB[1] - BALL(8); skjut.push([x, clamp((T + (hB - T) * lyftsPlatt(x, t.meet, tagD) - lagstaTopp(lyftHand('L', x))) / (uX[1] || -1e-6), -0.25, 0.25)]); continue; }
        skjut.push([x, langsMed(P0, syn('L', x), P => length(sub(mal, P)))]); } }
    // (jämnat, 3 Hz, från att kortet är ute till bytet: handen går mjukt från kortet på filten upp med dess övre kortsida)
    const skjutJ = lagpass([lU, ...skjut.map(([, v]) => v), lB], 3), skjutK = skjut.map(([x], i) => [x, skjutJ[i + 1]] as [number, number]);
    djupF.L = genom([[Math.max(0, Math.min(t.resa, t.arrive - 6)), 0], [t.arrive, lS], [t.pull, lS], [t.leaves, lU], ...skjutK, [t.meet, lB], [t.meet + 12, 0]]);
    sido.L.push({v: latS, w: x => ramp(x, t.arrive - 5, t.arrive) * (1 - ramp(x, t.pull, t.leaves + 3))});
    sido.L.push({v: latB, w: x => ramp(x, t.leaves + 2, t.meet) * (1 - ramp(x, t.meet + 1, t.meet + 6))});
    // platsen: tumtoppen på kortet, vid änden mot dealern (filmens ruta 63–79), på samma ställe på kortet
    // som den har haft sedan bytet (VAND_U, långsidan): kortet glider inte under fingret, det följer det. Där står toppen kvar
    // tills handen lämnar kortet (fingretVilar nedan).
    const tipp = (x: number) => kontaktR(lyftHand('R', x)), uL = KL.l, aL = cross(KL.n, KL.l), [VAND_U, VAND_V] = barNu().tumPa;
    // (ändpunkten: högerns väg böjd mjukt från bytet (noll) till där kortet ligger (helt), så att fingret, och kortet under
    // det, kommer dit den riktiga dealerns kort låg (malKort); det står kvar tills handen har gått hem: undantaget från
    // KONTAKT, redovisat som andpunktMm. Vägen behåller filmens form och takt. Längs synlinjen står handen där pekfingret når
    // kortet, nedan. `sikte` är det handens rättningar sedan flyttar fingret, så att kortet landar på målet: siktat.)
    const malet = add(add(add(add(KL.c, mul(uL, VAND_U)), mul(aL, VAND_V)), [0, T / 2 + BALL(TUMME) + LUFT, 0]), b.sikte ?? [0, 0, 0]), uR = syn('R', t.ligger), dR = sub(malet, tipp(t.ligger));
    andpunkt.v = tvars(dR, uR); andpunkt.w = x => x <= t.meet ? 0 : x >= t.ligger ? 1 : mjuk((x - t.meet) / (t.ligger - t.meet));
    kontakt['högern på kortet när det ligger'] = {langsMm: Math.round(dot(dR, uR) * 1000), tvarsMm: Math.round(length(andpunkt.v) * 1000), behovdesMm: Math.round(length(andpunkt.v) * 1000), px: pxAv(tipp(t.ligger), add(tipp(t.ligger), andpunkt.v))};
    // HÖGERN FRÅN BYTET: tumtoppen där kortet kräver den (hojdKort): kortet på kant på filten i bytet, lyft KORT_LYFT
    // medan högern bär det, tippat ned till framsidan upp, och skjutet på plats. Höjden tas med handens lutning (handleden går
    // som i filmen), på ett djup längs synlinjen som är lugnt (jämnat): det lutningen inte når tas med djupet. I filmens bild
    // står handleden kvar.
    // (djupet går till bytets från högst 20 rutor före, men inte förrän sex rutor efter att handen kommit in i lyftet, där
    // bryggan och ankaret vid skon tar den)
    const fran = Math.max(bryggor.R.t1, Math.min(t.meet - 6, Math.max(bryggor.R.t1 + 6, t.meet - 20)));
    const hojdVid = (x: number) => hojdKort(Math.max(t.meet, Math.min(x, t.vila)));
    const toppVid = (x: number, djup: number) => { const y = Math.min(x, t.vila);
      return add(add(kontaktR(lyftHand('R', y)), mul(andpunkt.v, andpunkt.w(y))), mul(syn('R', y), djup)); };
    // (handleden ska gå lugnt: djupet är en jämn kurva från där högern kommer in i lyftet till där den lämnar kortet, och
    // det tumtoppen då inte når tas med djupet ruta för ruta)
    const uy = (x: number) => syn('R', Math.min(x, t.vila))[1] || -1e-6, alla = Array.from({length: t.vila - fran + 1}, (_, i) => fran + i);
    // (före bytet ligger högern platt på filten och väntar, som dealerns i förlagans ruta 22–27: dess lägsta del just ovanför filten)
    const krav = alla.map(x => x < t.meet ? -overFilten(lyftHand('R', x)) / uy(x) : (hojdVid(x) - toppVid(x, 0)[1]) / uy(x));
    let bas = lagpass(krav, 1.5);
    for (let varv = 0; varv < 4; varv++) { const over = alla.map((x, i) => x >= t.meet ? Math.max(0, bas[i] - krav[i]) : 0);
      const bula = over.map((_, i) => Math.max(0, ...over.map((y, j) => y * smooth(1 - Math.abs(i - j) / 7)))); bas = lagpass(bas.map((v, i) => v - bula[i] * 1.15), 2); }
    const djupSlut = alla.map((x, i) => x < t.meet ? bas[i] : bas[i] + (hojdVid(x) - toppVid(x, bas[i])[1]) / uy(x));
    // (medan högern tar och bär kortet i luften är djupet jämnat (4 Hz), så att handen inte rycker; toppens höjd får där gå
    // någon millimeter från kravet, som kortets vinkel tar upp. KORTET FALLER PLANT PÅ EN RUTA (Danilos vändning går de sista
    // 38° från rutan före planet till planet, SPARAT.vant), och tumtoppen ska då 21 mm ned: när djupet var kravets från planet
    // tog handleden det, 36 mm längs synlinjen på en ruta (fartbytet 24 mm mot dealerns 0,9, i 58 av 91 givar och halvor).
    // Nu går djupet jämnat genom planet och är kravets först när kortet ligger; det toppen däremellan står från kortet, högst
    // några millimeter, tar handen vriden kring handleden (nedan, kortet plant), som en tumme som trycker ned kortet.)
    { const glattD = lagpass(djupSlut, 4);
      alla.forEach((x, i) => { const w = Math.min(smooth((x - (t.meet - 6)) / 3), 1 - smooth((x - t.plan) / Math.max(1, t.ligger - t.plan)));
        if (w > 0) djupSlut[i] += (glattD[i] - djupSlut[i]) * w; }); }
    // (NÄR KORTET LIGGER följer djupet inte längre tumtoppens höjd: tummen vilar på kortet och handen vrids kring handleden dit
    // (fingret vilar, nedan). Kravet efter det följde filmens hand när den lyfte från kortet: i plats 2 kort 2 drog det
    // handleden 31 mm längs synlinjen på en ruta, fartbytet 34 mm mot dealerns 16. Djupets fart när kortet läggs bromsas mjukt
    // till noll på högst fyra rutor, och sedan står djupet, också på vägen hem.)
    if (t.vila > t.ligger && t.ligger > fran) { const iL = t.ligger - fran, vL = djupSlut[iL] - djupSlut[iL - 1], F = Math.min(4, t.vila - t.ligger);
      for (let x = t.ligger + 1; x <= t.vila; x++) { const s = Math.min(x - t.ligger, F); djupSlut[x - fran] = djupSlut[iL] + vL * (s - s * s / (2 * F)); } }
    const djup0 = genom([[Math.max(bryggor.R.t1, fran - 12), 0], [fran, bas[0]]]);
    djupF.R = x => x < fran ? djup0(x) : djupSlut[Math.min(x, t.vila) - fran];
  }
  const andpunktVid = (s: Sida, t: number): Vec3 => s === 'R' ? mul(andpunkt.v, andpunkt.w(t)) : [0, 0, 0];
  /** Handen `h` vriden kring handleden, kortaste vägen, så att tumtoppen pekar mot `mal`; `v` är vridningen (radianer). */
  const tummenMot = (h: Hand, mal: Vec3): {h: Hand; ax: Vec3; v: number} => { const v1 = sub(punkter(h)[TUMME], h.w), v2 = sub(mal, h.w), ax = cross(v1, v2);
    if (length(ax) < 1e-9) return {h, ax: [1, 0, 0], v: 0}; const v = Math.atan2(length(ax), dot(v1, v2)); return {h: vridHand(h, h.w, unit(ax), v), ax: unit(ax), v}; };
  /** Lyftets hand med djupet förankrat (längs synlinjen) och, för högern, ändpunkten på vår plats. */
  const lyftHandD = (s: Sida, t: number): Hand => flyttHand(lyftHand(s, t), add(mul(syn(s, t), djupF[s](t)), andpunktVid(s, t)));

  // ---- händerna: ankaret, bryggorna och lyftet --------------------------------------------------------------------------
  /**
   * HÖGERN UR ANKARET TILL BYTET när den inte väntar i lyftet (utanVantan), i två drag. Först går den ut över filten till
   * ett läge strax bakom bytet och formas på vägen till handen som tar kortet (R.tar), så att den är framme med tummen mot
   * filten. Därifrån glider den de sista rutorna (gångens: så många som från R.vantar till R.tar) längs filten rakt in i
   * den fart handen har från bytet, med djupet förankrat, medan vänstern skjuter in kortet mellan tummen och pekfingret.
   * Läget ligger RAKT_IN gånger rutorna gånger den farten bakom bytet: från minst så långt går en mjuk väg (brygga) in i
   * farten utan att först gå åt andra hållet. En hand som då skulle gå i filten ligger an mot den.
   */
  const tillBytetR = (() => { let lagen: {hQ: Hand; h1: Hand; v1: Vec3; ta: number} | null = null;
    const paFilten = (h: Hand): Hand => { const under = -overFilten(h); return under > 0 ? flyttHand(h, [0, under, 0]) : h; };
    return (x: number): Hand => { const B = bryggor.R, Tr = B.t1 - B.t0;
      if (!lagen) { const h1 = lyftHandD('R', B.t1), v = sub(lyftHandD('R', B.t1 + 1).w, h1.w), v1: Vec3 = [v[0], 0, v[2]], ta = Math.max(2, Math.min(Tr - 2, -Math.min(...GANGEN.R.filter(g => g.vid === 'motet').map(g => g.rutor))));
        const h0 = flyttHand(h1, mul(v1, -RAKT_IN * ta)); lagen = {hQ: flyttHand(h0, [0, -overFilten(h0), 0]), h1, v1, ta}; }
      const {hQ, h1, v1, ta} = lagen, T1 = Tr - ta, i = x - B.t0;
      if (i <= T1) { const m = mjuk(i / T1); return paFilten({a: between(ank.R.a, hQ.a, m), w: brygga(ank.R.w, [0, 0, 0], hQ.w, [0, 0, 0], T1, i), S: formMellan(ank.R.S, hQ.S, m)}); }
      return paFilten({...h1, w: brygga(hQ.w, [0, 0, 0], h1.w, v1, ta, i - T1)}); }; })();
  const kalla: Record<Sida, Kalla[]> = {R: [], L: []};
  const hander: Record<Sida, Hand[]> = {R: [], L: []};
  const vikt: Record<Sida, number[]> = {R: [], L: []};   // (hur mycket handen är lyftets: 1 i lyftet, 0 i ankaret; för armbågen och kroppen)
  for (const [s] of SIDOR) {
    const B = bryggor[s], tonV = (t: number) => smooth(Math.min(t, N - 1 - t) / F);
    // (en väntan: handen ligger i vilan och lever lite, vantanHander; handleden är källans små rörelser, fingrarna våra egna)
    const lever = giv ? null : b.slinga ? slingansHander(s, ank[s], L[s].w, N, F, b.slinga.egen) : vantanHander(lyft, s, ank[s], L[s].w, N, F);
    for (let t = 0; t < N; t++) {
      if (lever) { hander[s].push(lever[t]); kalla[s].push('v'); vikt[s].push(tonV(t)); continue; }
      if (t <= B.t0 || t >= B.t3) { hander[s].push({...ank[s]}); kalla[s].push('v'); vikt[s].push(0); continue; }
      if (t < B.t1 && s === 'R' && utanVantan) { hander[s].push(tillBytetR(t)); kalla[s].push('b'); vikt[s].push(mjuk((t - B.t0) / (B.t1 - B.t0))); continue; }
      if (t < B.t1) { const Tr = B.t1 - B.t0, u = (t - B.t0) / Tr, m = mjuk(u), h1 = lyftHandD(s, B.t1);
        hander[s].push({a: between(ank[s].a, h1.a, m), w: brygga(ank[s].w, [0, 0, 0], h1.w, fart(s, B.t1), Tr, t - B.t0), S: formMellan(ank[s].S, h1.S, m)}); kalla[s].push('b'); vikt[s].push(m); continue; }
      if (t > B.t2) { const Tr = B.t3 - B.t2, u = (t - B.t2) / Tr, m = mjuk(u), h2 = lyftHandD(s, B.t2);
        // (högerns brygga hem går ut i handens fart, med djupets: lyftets fart ensam gav ett fartbyte där djupet ännu rörde sig)
        const v2 = s === 'R' ? add(fart(s, B.t2), mul(syn(s, B.t2), djupF.R(B.t2) - djupF.R(B.t2 - 1))) : fart(s, B.t2);
        hander[s].push({a: between(h2.a, ank[s].a, m), w: brygga(h2.w, v2, ank[s].w, [0, 0, 0], Tr, t - B.t2), S: formMellan(h2.S, ank[s].S, giv && s === 'R' ? smooth((u - HEM_OPPNA) / (1 - HEM_OPPNA)) : m)}); kalla[s].push('b'); vikt[s].push(1 - m); continue; }
      hander[s].push(lyftHandD(s, t)); kalla[s].push(length(andpunktVid(s, t)) > 0.001 ? 'a' : 'l'); vikt[s].push(1);
    }
  }
  // (taket och kontrollen räknar tvärs synlinjen från de händer lyftet och bryggorna ger, med djupet förankrat)
  const fore = {R: hander.R.map(h => h.w), L: hander.L.map(h => h.w)};
  for (const [s] of SIDOR) for (const x of sido[s]) for (let t = 0; t < N; t++) { const w = x.w(t); if (w > 0 && kalla[s][t] !== 'v' && kalla[s][t] !== 'b') { hander[s][t] = flyttHand(hander[s][t], mul(x.v, w)); if (length(x.v) * w > 0.001) kalla[s][t] = 'k'; } }

  // ---- kontakterna och kortet -------------------------------------------------------------------------------------------
  const C: Kort[] = Array.from({length: N}, () => kortISkon()), boj = Array<number>(N).fill(0);   // (boj: kortets pilhöjd tvärs, se Frame)
  const haller: Record<Sida, boolean[]> = {R: Array(N).fill(false), L: Array(N).fill(false)};
  /** Höjden högerns tumtopp hålls över på vägen hem efter att kortet lagts (meter; fingret vilar nedan), annars -Infinity. */
  const tumGolv = Array<number>(N).fill(-Infinity);
  const kvitto = {lutGrader: 0, huvudTon: [0, 0] as number[], handledMest: {R: 0, L: 0}, nadde: {R: 0, L: 0}, kontakt, andpunktMm: 0, langsSynlinjen: {R: {median: 0, mest: 0}, L: {median: 0, mest: 0}}, ur: {R: 0, L: 0}, urFiltenLangs: {R: 0, L: 0}, vridenUrFilten: {R: 0, L: 0}, kortetPaFilten: 0, overGransen: {R: 0, L: 0}, kortetUr: {R: 0, L: 0}, kortetIHanden: {iHanden: 0, handenVriden: 0},
    vandning: null as null | {fran: number; plant: number; framsidan: number; ligger: number}, landning: null as null | {mal: 'lyftet' | 'platsen'; malet: {c: Vec3; vinkel: number}; lagt: {c: Vec3; vinkel: number}; franMaletMm: number; vinkelMotMalet: number; plats: string; franPlatsenMm: number; vinkelMotPlatsen: number; maletFranPlatsenMm: number; sikteMm: number}};
  /** En rättning lagd på handen `s`: `d(t)` meter i rutan t; rutorna med en rättning tvärs synlinjen över en millimeter är kontakter (k). */
  const ratta = (s: Sida, d: (t: number) => Vec3) => { for (let t = 0; t < N; t++) { const x = d(t); if (length(x) < 1e-9) continue; hander[s][t] = flyttHand(hander[s][t], x); if (length(tvars(x, syn(s, t))) > 0.001 && kalla[s][t] === 'l') kalla[s][t] = 'k'; } };
  // (taket: ingen rättning flyttar en handled mer än KONTAKT tvärs synlinjen från där lyftet och bryggorna har den, med
  // djupet förankrat; längs synlinjen fritt. Behövs mer står det i kvittot som overGransen, och det som blir kvar säger lyft-kolla.ts)
  const tak = () => { for (const [s] of SIDOR) hander[s] = hander[s].map((h, x) => { const u = syn(s, x), d = tvars(sub(h.w, fore[s][x]), u), l = length(d); if (l <= KONTAKT + 1e-6) return h; kvitto.overGransen[s] = Math.max(kvitto.overGransen[s], Math.round(l * 1000)); return flyttHand(h, mul(d, KONTAKT / l - 1)); }); };
  /** Handen flyttad längs sin synlinje (mot kameran är minus) så lite som håller den ur filten, högst 15 cm; meter. */
  const urFiltenLangs = (s: Sida, h: Hand, x: number) => { if (overFilten(h) >= 0) return 0; const u = syn(s, x); for (let l = -0.002; l >= -0.15; l -= 0.002) if (overFilten(flyttHand(h, mul(u, l))) >= 0) return l; return -0.15; };
  if (giv && ti && plats && malKort && lagBar) {
    const t = ti, K0 = kortISkon(), KL = malKort, B2 = barNu();
    // ute ur skon: kortet plant på filten, ryggen upp, långsidan som i skon, under vänsterns platta fingrar (mitt emellan
    // dynorna och handleden, som dealerns fingrar ligger på kortet; förlagans ruta 20–26). Räknat på händerna som de är när
    // kortet läggs (kortet(), nedan), efter rättningarna.
    const lUt = flat(K0.l), underVanstern = (h: Hand): Vec3 => { const p = lerp(dynor(h), h.w, 0.15); return [p[0], T / 2, p[2]]; };
    let K1: Kort = {c: underVanstern(hander.L[t.leaves]), l: lUt, n: mul(UP, -1)}, dU = underVanstern(hander.L[t.leaves]);
    // bytet: kortet står på sin kortsida mellan händerna med ryggen mot kameran (förlagans ruta 29), högerns tumtopp nära
    // dess nedre kortsida och vänsterns fingertoppar på dess övre (vänsterns djup ovan).
    const pekfingret = (x: number) => kontaktR(hander.R[x]);
    // (kortet i mötet: i högerns nyp; ett kort som då når filten står på den)
    const K2 = (() => { const k = urHanden(hander.R[t.meet], B2.grepp(t.meet, hander.R[t.meet].S)), under = 0.0005 - kortLagst(k); return under > 0 ? flyttKort(k, [0, under, 0]) : k; })();
    /** Hur många rutor vänstern reser kortet vid högerns fingertoppar: TAG, men inte förrän kortet är ute ur skon. */
    const tag = Math.max(3, Math.min(TAG, t.meet - t.leaves - 1));
    // KORTET TILL BYTET (förlagans ruta 22–29 i förstoring; Jakob 2026-11-27 "Nu ser jag det!"): vänstern skjuter det plant
    // över filten med ryggen upp fram till högerns fingertoppar, och reser det sedan på kant kring dess nedre kortsida, som
    // står kvar på filten vid högern, tills det står i bytet. Reset är bytets kort fällt bakåt mot dealern kring den kortsidan.
    // (resningen börjar vid högerns pekfingertopp, där vänstern har skjutit kortet, och högern tar det in i handen när den
    // knyts efter bytet)
    // (där vänstern lämnar det ligger kortet plant bredvid högerns pekfingertopp, åt dealerns vänster, så att högerns
    // fingrar inte skymmer det: dealerns kort ligger synligt bortom hans fingertoppar i filmens ruta 8330–8332)
    const res2 = resning(K2), kant0 = sub(K2.c, mul(K2.l, HK / 2)), fT = punkter(hander.R[t.meet - tag])[8], kantA: Vec3 = [fT[0] + WK / 2 + 0.005, T / 2, fT[2]];
    const rest = (s: number): Kort => { const r = res2(s); return {c: add(lerp(kantA, kant0, s), mul(r.l, HK / 2)), l: r.l, n: r.n}; };
    // ETT KORT SOM KNAPPT RESES I BYTET (Frasses: spårningen har det 12–17° från plant och mitten högst 1,8 cm över filten i
    // ruta 44871–44881) står aldrig på sin kortsida vid högerns fingertopp. Det glider plant under vänsterns fingrar ända
    // fram till där högern tar det (tSkjut är då bytets ruta), in under högerns pekfinger från tumsidan, och lyfts de sista
    // TAG rutorna bara så mycket som nypet har det.
    const platt = Math.abs(K2.n[1]) >= 0.7, tSkjut = platt ? t.meet : t.meet - tag;
    const Kplan: Kort = platt ? {c: [K2.c[0], T / 2, K2.c[2]], l: res2(0).l, n: res2(0).n} : rest(0), lyfts = vridning(Kplan, K2);
    // (medan vänstern skjuter det följer kortet dess fingrar längs filten, med det som skiljer till där det ska resas lagt på
    // mjukt över hela vägen, och vrids i filtens plan mot hur det ska ligga där; ett halvt varv runt räknas inte, kortet ser
    // likadant ut från ryggen)
    const vinkelAv = (l: Vec3) => Math.atan2(l[0], l[2]), v0 = vinkelAv(K1.l), dv0 = ((vinkelAv(Kplan.l) - v0) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const halvt = Math.abs(dv0) > Math.PI / 2, dv = halvt ? dv0 - Math.sign(dv0) * Math.PI : dv0, l0 = halvt ? mul(K1.l, -1) : K1.l;
    const foljer = (x: number): Vec3 => { const d = sub(underVanstern(hander.L[x]), dU); return [K1.c[0] + d[0], T / 2, K1.c[2] + d[2]]; };
    // KORTET I HÖGERN FRÅN BYTET: i högerns grepp (bar.grepp, handstallningar.ts hogernsGrepp, i handens egna axlar), så att det går med handen i varje ruta
    // och aldrig byter sida mellan två rutor; ett kort som då når filten står på den.
    const lyft = (k: Kort): Kort => { const under = 0.0005 - kortLagst(k); return under > 0 ? flyttKort(k, [0, under, 0]) : k; };
    const iHogersGrepp = (x: number): Kort => lyft(urHanden(hander.R[x], B2.grepp(x, hander.R[x].S)));
    const skjuts = (x: number): Kort => { const w = smooth((x - t.leaves) / Math.max(1, tSkjut - t.leaves)), rest0 = sub(Kplan.c, foljer(tSkjut));
      return {c: add(foljer(x), mul([rest0[0], 0, rest0[2]], w)), l: unit(turned(l0, UP, dv * w)), n: mul(UP, -1)}; };
    /** Det plana kortet k lyft andelen s av vägen till nypets (platt: höjden och lutningen; läget längs filten är k:s). */
    const lyftMot = (k: Kort, s: number): Kort => ({c: add(k.c, mul(sub(K2.c, Kplan.c), s)), l: unit(turned(k.l, lyfts.ax, lyfts.v * s)), n: unit(turned(k.n, lyfts.ax, lyfts.v * s))});
    kvitto.vandning = {fran: t.vandFran, plant: t.plan, framsidan: t.framsidan, ligger: t.ligger}; kvitto.kortetIHanden = kvittoGir;
    // (i högern, från bytet: under handen och vänt där (bar.pose), fram ur handen med framsidan upp, skjutet plant på filten av
    // fingret, och där handen stannar ligger det: där den riktiga dealerns kort låg (malKort), i den vinkel det kom. På filten
    // vrids och glider det inte under fingret (Jakob 2026-11-27).)
    /** Kortet plant på filten under pekfingret i rutan x: på samma ställe under fingret som när det blev plant. */
    const underFingret = (x: number): Kort => { const k = B2.plant(pekfingret(x)); return {...k, c: [k.c[0], T / 2, k.c[2]]}; };
    const kortet = () => {
      const lagt = underFingret(t.ligger), p0 = LIVE.cards[plats!], fran = (c: Vec3, at: Vec3) => Math.round(Math.hypot(c[0] - at[0], c[2] - at[2]) * 10000) / 10;
      kvitto.landning = {mal: malKalla, malet: {c: r4(KL.c), vinkel: r1(kortVinkel(KL.l))}, lagt: {c: r4(lagt.c), vinkel: r1(kortVinkel(lagt.l))}, franMaletMm: fran(lagt.c, KL.c), vinkelMotMalet: r1(vinkelMellan(kortVinkel(lagt.l), kortVinkel(KL.l))),
        plats: plats!, franPlatsenMm: fran(lagt.c, p0.at), vinkelMotPlatsen: r1(vinkelMellan(kortVinkel(lagt.l), p0.turn)), maletFranPlatsenMm: fran(KL.c, p0.at), sikteMm: Math.round(length(b.sikte ?? [0, 0, 0]) * 10000) / 10};
      // (greppen på händerna som de är nu: kortet i vänsterns grepp från draget i skon (G0) till ute ur skon (G1), så att det
      // följer handen jämnt ur skon i stället för att hänga kvar och hoppa ikapp, förlagans ruta 20–22)
      dU = underVanstern(hander.L[t.leaves]); K1 = {...K1, c: dU};
      const G0 = iHanden(hander.L[t.pull], K0), G1 = iHanden(hander.L[t.leaves], K1);
      for (let x = 0; x < N; x++) {
      if (x <= t.pull) C[x] = K0;
      else if (x < t.leaves) { C[x] = urHanden(hander.L[x], mellan(G0, G1, smooth((x - t.pull) / (t.leaves - t.pull)))); haller.L[x] = true; }
      // (plant på filten under vänsterns fingertoppar fram till högern, sedan rest kring den nedre kortsidan de sista TAG
      // rutorna, där högerns fingrar tar det nedifrån: så hoppar det inte i bytets ruta, där skon till bytet och bytet till
      // platsen möts)
      else if (x <= t.meet - tag) { C[x] = skjuts(x); haller.L[x] = true; }
      else if (x < t.meet) { const u = (x - (t.meet - tag)) / tag, s = 0.5 * u + 0.5 * smooth(u); C[x] = platt ? lyftMot(skjuts(x), lyftsPlatt(x, t.meet, tag)) : rest(s); haller.L[x] = haller.R[x] = true; }
      else if (x === t.meet) { C[x] = K2; haller.L[x] = haller.R[x] = true; }
      else if (x < t.plan) { C[x] = iHogersGrepp(x); haller.R[x] = true; }
      else if (x < t.ligger) { C[x] = underFingret(x); haller.R[x] = true; }
      else { C[x] = lagt; if (x <= t.vila) haller.R[x] = true; } }
      // (kortets väg ur skon och fram till högern jämnad över tre rutor, så att det går jämnt som dealerns, förlagans ruta 20–26)
      const vag0 = C.map(k => k.c); for (let x = t.pull + 1; x < t.meet - tag; x++) C[x] = {...C[x], c: mul(add(add(vag0[x - 1], vag0[x]), vag0[x + 1]), 1 / 3)};
      // (kortets buktning i greppet: ställningarnas, i samma andelar som handen har dem; från att vänstern reser det mot nypet)
      const bojAv = (namn: string) => stallning('R', namn, b.dealer).kort?.boj ?? 0;
      for (let x = t.meet - tag + 1; x < t.plan; x++) { const g = gang!.R(Math.min(x, n - 1)); boj[x] = bojAv(g.a) * (1 - g.k) + bojAv(g.b) * g.k; } };
    // KORTET PLANT TILL ATT DET LIGGER: tumtoppen på kortets ovansida. Djupet går där jämnt genom planet (ovan); det toppen
    // står ifrån kortet, högst några millimeter, tas med handen vriden kring handleden i det lodräta planet genom tummen, så att
    // handleden inte rycker när kortet faller plant och tummen ändå skjuter kortet (lyft-kolla.ts: fingertoppen högst 12 mm
    // från det).
    { const yTopp = B2.hojd(t.plan);
      for (let x = t.plan; x < t.ligger; x++) { const h = hander.R[x], v = sub(punkter(h)[TUMME], h.w), r = length(v), dh: Vec3 = [v[0], 0, v[2]], lh = length(dh);
        if (lh < 1e-6 || Math.abs(h.w[1] + v[1] - yTopp) < 1e-5) continue;
        const sy = clamp((yTopp - h.w[1]) / r, -1, 1);
        hander.R[x] = tummenMot(h, add(h.w, add(mul(dh, r * Math.sqrt(1 - sy * sy) / lh), [0, r * sy, 0]))).h; } }
    // FINGRET VILAR: från rutan kortet ligger står tumtoppen still där på kortet, till rutan handen börjar gå (dealerns tumme
    // ligger kvar till ruta 58 och lyfter i 59; att lösa den också i rutan efter gav i andra givar ett hopp på 45–100 mm,
    // 2026-11-28). Handleden går som i filmen i bilden, på djupet ovan (det står när kortet ligger), och handen vrids kring
    // handleden så att toppen når kortet; handleden hålls på handens längd från toppen, kortaste vägen, högst KONTAKT tvärs
    // synlinjen (tummen vilar på kortet och håller inte fast handen).
    // (Jakob 2026-11-30: dockan "småskakar lite för t.ex. plats 1 och C5". Förut ställdes handleden längs synlinjen så att
    // toppen nådde, ruta för ruta, men handen pekar där nästan tvärs synlinjen (65–87° från den), så varje millimeter som
    // filmens handled kröp mot kortet blev 2,5–5 mm längs synlinjen: i plats 1 kort 5 for handleden 19 mm mot kameran och
    // 11 mm upp på rutan efter att kortet låg, fartbytet 27,6 mm mot dealerns 3,8.)
    // TUMMEN LYFTER där filmens handled har gått mer än TUM_SLAPP bortom tummens räckvidd, och senast i rutan lyftet säger
    // att handen går (t.vila): dealern drar ofta handen hem en till tre rutor innan den går fort, i Frasses plats 3–5 upp
    // till 16 mm bortom. Att hålla handleden kvar där gav ett ryck när den släpptes (armbågen 34–42 mm per ruta i plats 1–3),
    // och att släppa toppen lät den glida 14–20 mm längs kortet där. Tummen lyfter LYFT_FINGER rakt upp på fyra rutor
    // (domaren 2026-11-27 såg det glida 4 cm längs kortets kant) och pekar till t.vila mot punkten den lyfter till, så att
    // den inte följer filmens hand när den vrids medan dealern börjar dra den hem (38 mm på två rutor i plats 1). Lyftet och
    // det handleden hölls tonas bort på vägen hem, och handens vridning på fem rutor (när lyftet togs bort efter sex rutor
    // föll handen 18–19 mm på en ruta; när det kom på två rutor bytte handleden fart 10 mm; när vridningen tonades bort på
    // hela vägen hem pekade tummen ned i filten).
    // (Det görs före rättningarna ur filten nedan, så att de ser handen som den går hem, med tummen lyft: när de räknades på
    // handen före lyftet vreds den upp ur en filt den ändå inte nådde: i plats 7 stod den då 58° från underarmen i rutorna
    // efter, nu 53°.)
    const vilar = pekfingret(t.ligger);
    const slapp = (() => { for (let x = t.ligger + 1; x <= t.vila; x++) { const h = hander.R[x]; if (length(sub(h.w, vilar)) - length(sub(punkter(h)[TUMME], h.w)) > TUM_SLAPP) return x - 1; } return t.vila; })();
    const tumLyft = (x: number) => LYFT_FINGER * smooth((x - slapp) / 4) * (1 - mjuk((x - slapp - 4) / Math.max(1, bryggor.R.t3 - slapp - 4)));
    // (vrids handen ned så att tummen når kortet går de andra fingrarna mot filten: då rullas den kring linjen från handleden
    // till tumtoppen, som står kvar, så lite det går, högst 30°, tills de är ovanför den. Utan det låg långfingret 2–10 mm
    // i filten i rutan handen lyfter, plats 6 och 7, och svansarna därifrån ärvde det.)
    const rull = (h: Hand, mal: Vec3): {h: Hand; ax: Vec3; v: number} => { const o0 = overFilten(h); if (o0 >= 0) return {h, ax: [1, 0, 0], v: 0};
      const ax = unit(sub(mal, h.w)); let bast = {h, v: 0, o: o0};
      for (let g = 1; g <= 30 && bast.o < 0; g++) for (const sg of [1, -1]) { const v = rad(g) * sg, h2 = vridHand(h, h.w, ax, v), o = overFilten(h2); if (o > bast.o + 1e-6) bast = {h: h2, v, o}; if (o >= 0) break; }
      return {h: bast.h, ax, v: bast.v}; };
    const tummenOver = (h: Hand, golv: number): Hand => { if (punkter(h)[TUMME][1] >= golv) return h;
      const ax = unit(sub(punkter(h)[9], h.w)), o0 = Math.min(0, overFilten(h)), y = (v: number) => punkter(vridHand(h, h.w, ax, v))[TUMME][1];
      const sg = y(rad(1)) >= y(rad(-1)) ? 1 : -1; let lo = 0, hi = rad(60) * sg;
      if (y(hi) < golv) { for (let g = 1; g <= 60; g++) if (y(rad(g) * sg) > y(lo)) lo = rad(g) * sg; hi = lo; }
      else for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (y(m) >= golv) hi = m; else lo = m; }
      const h2 = vridHand(h, h.w, ax, hi); return overFilten(h2) >= o0 ? h2 : h; };
    const hem = Math.max(1, bryggor.R.t3 - t.vila);
    let sist = {d: [0, 0, 0] as Vec3, ax: [1, 0, 0] as Vec3, v: 0, rax: [1, 0, 0] as Vec3, rv: 0};
    for (let x = t.ligger + 1; x <= Math.min(N - 2, Math.max(t.vila + 6, bryggor.R.t3 - 1)); x++) { const h0 = hander.R[x];
      if (x > t.vila) { const f = 1 - mjuk(Math.min(1, (x - t.vila) / hem)), fv = 1 - smooth((x - t.vila - 1) / 5), h1 = flyttHand(h0, add(mul(sist.d, f), [0, tumLyft(x), 0]));
        const h2 = fv > 0 ? vridHand(vridHand(h1, h1.w, sist.ax, sist.v * fv), h1.w, sist.rax, sist.rv * fv) : h1;
        // (tumtoppen hålls lyft, minst tumLyft över där den låg, med handen vriden kring sin egen längd (handleden till
        // långfingrets rot), så lite det går och utan att något finger går lägre mot filten: filmens hand pekar tummen nedåt
        // på ett djup den inte hade, och i plats 7 gick tummen annars ned till 11 mm över filten mitt i svepet hem. Kring
        // handens längd står den lika långt från underarmen; längs synlinjen ryckte handleden i plats 6 och 7, och ett lyft
        // rakt upp tog taket bort)
        if (x < bryggor.R.t3) tumGolv[x] = vilar[1] + tumLyft(x);
        hander.R[x] = tummenOver(h2, vilar[1] + tumLyft(x)); continue; }
      const mal = add(vilar, [0, tumLyft(x), 0]), hL = flyttHand(h0, [0, tumLyft(x), 0]);
      const u = syn('R', x), r = length(sub(punkter(hL)[TUMME], hL.w)), ifran = sub(hL.w, mal);
      // (handleden på handens längd från toppen medan tummen vilar; när den lyfter bara ifrån toppen, aldrig in mot den)
      let d: Vec3 = x <= slapp || length(ifran) < r ? sub(add(mal, mul(unit(ifran), r)), hL.w) : [0, 0, 0]; const lt = length(tvars(d, u)); if (lt > KONTAKT) d = mul(d, KONTAKT / lt);
      const m = tummenMot(flyttHand(hL, d), mal), q = rull(m.h, mal);
      sist = {d, ax: m.ax, v: m.v, rax: q.ax, rv: q.v}; hander.R[x] = q.h; if (lt > 0.001 && kalla.R[x] === 'l') kalla.R[x] = 'k'; }
    // (händerna ur filten: först längs synlinjen, mot kameran (djupet är det osäkra), mjukt över rutorna intill; det som då
    // återstår vrids bort kring handleden, fingrarna uppåt, högst 25 grader, och höjs till sist, högst KONTAKT tvärs synlinjen.
    // Inte högern medan tummen är på kortet: där vilar den på kortet, ovan.)
    const paKortetR = (x: number) => x >= t.meet && x <= t.vila;
    // (högern rörs inte av rättningarna från att den tar kortet (TAG rutor före bytet) tills den lämnar det, mjukt in och ut)
    const skyddR = (x: number) => x <= t.meet ? 1 - smooth((x - (t.meet - tag)) / tag) : x <= t.vila ? 0 : smooth((x - t.vila) / 4);
    for (const [s] of SIDOR) {
      const langsBehov = hander[s].map((h, x) => kalla[s][x] === 'v' || kalla[s][x] === 'b' || (s === 'R' && paKortetR(x)) ? 0 : -urFiltenLangs(s, h, x));
      const langsJ = langsBehov.map((_, x) => Math.max(0, ...langsBehov.map((y, j) => y * smooth(1 - Math.abs(x - j) / 6))));
      const skydd = (x: number) => s === 'R' ? skyddR(x) : 1;
      hander[s] = hander[s].map((h, x) => langsJ[x] * skydd(x) > 0 ? flyttHand(h, mul(syn(s, x), -langsJ[x] * skydd(x))) : h);
      kvitto.urFiltenLangs[s] = Math.round(Math.max(0, ...langsJ) * 1000);
      const upp = (h: Hand, x: number) => { const ax = unit(h.a.across), a = vridHand(h, h.w, ax, rad(x)), b2 = vridHand(h, h.w, ax, -rad(x)); return toppMitt(a)[1] >= toppMitt(b2)[1] ? a : b2; };
      const vinkelBehov = hander[s].map((h, x) => { if (kalla[s][x] === 'v' || overFilten(h) >= 0 || (s === 'R' && paKortetR(x))) return 0; for (let g = 2; g <= 25; g += 2) if (overFilten(upp(h, g)) >= 0) return g; return 25; });
      const vinkelJ = vinkelBehov.map((_, x) => Math.max(0, ...vinkelBehov.map((y, j) => y * smooth(1 - Math.abs(x - j) / 5))) * skydd(x));
      hander[s] = hander[s].map((h, x) => vinkelJ[x] > 0 ? upp(h, vinkelJ[x]) : h);
      kvitto.vridenUrFilten[s] = Math.round(Math.max(0, ...vinkelJ));
      const brist = hander[s].map((h, x) => kalla[s][x] === 'v' || (s === 'R' && paKortetR(x)) ? 0 : Math.max(0, -overFilten(h)));
      const hoj = brist.map((_, x) => Math.max(0, ...brist.map((y, j) => y * smooth(1 - Math.abs(x - j) / 5))) * skydd(x));
      kvitto.ur[s] = Math.round(Math.max(0, ...hoj) * 1000);
      ratta(s, x => [0, hoj[x], 0]);
    }
    tak(); kortet();
    // TUMMEN AN MOT KORTET medan högern bär och vänder det: ställningarna har tummen där den ska vara, men kortets vinkel i
    // handen är givens, så toppen kan stå någon millimeter från ytan eller i den. Hela tummen vrids då kring sin rot tills
    // dynan ligger an (handstallningar.ts tummenAn): de yttre lederna är ställningens, så ingen led knäcks.
    for (let x = t.meet + 1; x < t.plan; x++) { const h = hander.R[x], g = iHanden(h, C[x]); hander.R[x] = {...h, S: tummenAn(h.S, g, inn(h, cross(C[x].n, C[x].l)), BALL, LUFT)}; }
    // (ett kort som vänstern för lägre än filten ligger på filten: det glider där, och handen ligger an mot det, nedan)
    const kortUpp = C.map((k, x) => x > t.pull && x < t.meet ? Math.max(0, 0.0005 - kortLagst(k)) : 0), kortUppJ = kortUpp.map((_, x) => Math.max(0, ...kortUpp.map((y, j) => y * smooth(1 - Math.abs(x - j) / 3))));
    for (let x = 0; x < N; x++) if (kortUppJ[x] > 0) C[x] = flyttKort(C[x], [0, kortUppJ[x], 0]);
    kvitto.kortetPaFilten = Math.round(Math.max(0, ...kortUpp) * 1000);
    // (vänsterns grepp ur skon till bytet: kortet mellan fingrarna, med fingrar på var sin sida eller kortet mot filten, och
    // inget finger i det: kortet flyttas längs sin normal i handen, högst 2,4 cm, mjukat över rutorna; en fri hand i kortet
    // flyttas ut, högst KONTAKT. Från bytet ligger kortet under högerns tumme, och högern flyttas inte ur det.)
    const sign = (s: Sida) => s === 'R' ? 1 : -1;
    // (bara medan vänstern håller kortet: från bytet hänger det i högerns nyp, mellan pekfingret och tummen)
    const knuffTill = t.meet - 1;
    const knuff = C.map((k, x) => { const h = (['R', 'L'] as Sida[]).filter(s => haller[s][x]); if (!h.length || x > knuffTill) return 0;
      const rakna = h, vikt = x > t.meet ? 600 : 100;
      const kost = (o: number) => { const ko = flyttKort(k, mul(k.n, o)); return (stod(ko, rakna.map(s => hander[s][x])) ? 0 : 100) + rakna.reduce((sum, s) => sum + iKortet(hander[s][x], ko, sign(s)), 0) + Math.abs(o) * vikt + 1e5 * Math.max(0, 0.0005 - kortLagst(ko)); };
      let bast = 0, kb = kost(0); for (let o = -0.024; o <= 0.024 + 1e-9; o += 0.002) { const c = kost(o); if (c < kb - 1e-9) { kb = c; bast = o; } } return bast; });
    const knuffJ = lagpass(knuff, 5);
    for (let x = 0; x < N; x++) if ((haller.L[x] || haller.R[x]) && x <= knuffTill) C[x] = flyttKort(C[x], mul(C[x].n, knuffJ[x] * (x <= t.meet ? 1 : 1 - smooth((x - t.meet) / (knuffTill + 1 - t.meet)))));
    // (ett kort som knuffen förde under filten ligger på filten: det kan inte gå genom den)
    for (let x = t.pull + 1; x < t.meet; x++) { const under = 0.0005 - kortLagst(C[x]); if (under > 0) C[x] = flyttKort(C[x], [0, under, 0]); }
    for (const [s] of SIDOR) {
      // (vänstern också vid skon, där fingrarna ligger mot kortets rygg: ett finger som går in i kortet flyttar handen ut)
      const ut = hander[s].map((h, x) => { if (kalla[s][x] === 'v' || x <= (s === 'L' ? t.arrive - 6 : t.pull) || (s === 'R' && paKortetR(x)) || iKortet(h, C[x], sign(s)) === 0) return null; const k = C[x], d = mul(unit(k.n), Math.sign(dot(sub(h.w, k.c), k.n)) || 1);
        for (let y = 0.002; y <= KONTAKT; y += 0.002) if (iKortet(flyttHand(h, mul(d, y)), k, sign(s)) === 0) return mul(d, y + 0.001); return mul(d, KONTAKT); });
      kvitto.kortetUr[s] = Math.round(Math.max(0, ...ut.map(v => v ? length(v) : 0)) * 1000);
      const d = hander[s].map((_, x) => { let v: Vec3 = [0, 0, 0], m = 0; ut.forEach((u0, j) => { if (!u0) return; const w = smooth(1 - Math.abs(x - j) / 4), l = length(u0) * w; if (l > m) { m = l; v = mul(u0, w); } }); return mul(v, s === 'R' ? skyddR(x) : 1); });
      ratta(s, x => d[x]);
      // (och till sist ur filten igen, där en fri hand flyttades ned)
      const brist = hander[s].map((h, x) => kalla[s][x] === 'v' || haller[s][x] ? 0 : Math.max(0, -overFilten(h)));
      ratta(s, x => [0, Math.max(0, ...brist.map((y, j) => y * smooth(1 - Math.abs(x - j) / 3))), 0]);
    }
    tak();
    // (kortet kan inte gå genom nästa kort i skon, som står kvar i mynningen bakom det: där det dragna kortet annars skär
    // genom det eller ligger i det flyttas det ut ur skons framsida, så långt att hela den del som täcker nästa kort är
    // FRAMFOR framför det, mjukat över rutorna intill. Prövat på punkter över hela kortet, som dockan/tester/editor-sekvens.test.ts.)
    { const ut0 = mul(K0.n, -1), aS = cross(K0.n, K0.l), FRAMFOR = 0.0015;
      const brist = C.map((k, x) => { if (x <= t.pull || x >= t.meet) return 0; const aK = cross(k.n, k.l); let m = 0;
        for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const r = sub(add(add(k.c, mul(aK, (i / 6 - 0.5) * WK)), mul(k.l, (j / 8 - 0.5) * HK)), K0.c);
          if (Math.abs(dot(r, aS)) <= WK / 2 + 0.002 && Math.abs(dot(r, K0.l)) <= HK / 2 + 0.002) m = Math.max(m, FRAMFOR - dot(r, ut0)); }
        return m; });
      const bristJ = brist.map((_, x) => x <= t.pull ? 0 : Math.max(0, ...brist.map((y, j) => y * smooth(1 - Math.abs(x - j) / 3))));
      for (let x = 0; x < N; x++) if (bristJ[x] > 0) C[x] = flyttKort(C[x], mul(ut0, bristJ[x])); }
  } else if (!giv) {
    // (en väntan: över filten och över rullen vid hans kant, overBordet)
    for (const [s] of SIDOR) { const brist = hander[s].map(h => Math.max(0, -overBordet(h))); kvitto.ur[s] = Math.round(Math.max(0, ...brist) * 1000); ratta(s, x => [0, brist[x], 0]); }
  }

  // ---- kroppen: bålen lutar mot den hand som inte når (kropp/lyft.ts rackvidd), jämnat; armbågarna ----------------------
  // (kroppen följer lyftet där båda händerna gör det och tonas mot ankaret medan en hand är i vilan eller i en brygga: så
  // gungar inte bålen in i en arm som vilar)
  const tHem = Math.min(bryggor.R.t2, bryggor.L.t2), vidHem = giv ? Math.min(vikt.R[tHem], vikt.L[tHem]) : 1;
  // (i en väntan går kroppen in i och ut ur dealerns hållning på dubbelt så lång tid som händerna, 2F rutor)
  const tonK = (t: number) => Math.min(smooth(Math.min(t, N - 1 - t) / (giv ? F : b.slinga ? SLINGA.kropp : 2 * F)), !giv ? 1 : t <= tHem ? Math.min(vikt.R[t], vikt.L[t]) : vidHem * (1 - smooth((t - tHem) / (N - 1 - tHem))));
  // (åt vilket håll bröstet vänds: dit händerna arbetar, deras mitt mot axlarnas i sidled, mjukt)
  const axMitt = mitt(f0.R.s, f0.L.s)[0], hallV = lagpass(hander.R.map((h, t) => Math.tanh(((h.w[0] + hander.L[t].w[0]) / 2 - axMitt) / 0.06)), 1);
  const hip = b.ank.hip, kropp = kroppen(b, L, medel, zHuvud, tonK, N, t => hallV[t]);
  // (armen når först med sina egna leder: axeln skjuts fram mot handen högst AXEL_FRAM (skulderbladet), medan huvudet och
  // bålen står där mätningen har dem; bålen lutar bara för det som då återstår. Dockans axlar sitter längre bak än
  // dealerns, live-bj/README.md)
  const behov = kropp.map((k, t) => { let best = {lean: 0, twist: 0, mot: hander.R[t].w};
    for (const [side, i] of [['R', 0], ['L', 1]] as const) { const r = rackvidd(hip, k.S[i], [hander[side][t].w], hander[side][t].w, doll, REN.naturlig - AXEL_FRAM); if (r.lean > best.lean) best = {lean: r.lean, twist: r.twist, mot: hander[side][t].w}; }
    return best; });
  // (lutningen jämnad till en mjuk kurva, 1,5 Hz, och den släpper högst en halv grad per ruta när armen inte längre behöver
  // den: inga knyckar i huvud och axlar. Huvudet och axlarna följer mätningen; det armen ändå inte når tas av armen, nedan)
  const W8 = 8, lutn0 = behov.map((_, t) => Math.max(0, ...behov.map((x, j) => x.lean * smooth(1 - Math.abs(t - j) / (W8 + 1))))), lutn = lagpass(lutn0.reduce<number[]>((y, x, t) => [...y, Math.max(x, t ? y[t - 1] - rad(0.5) : x)], []), 1.5).map((x, t) => Math.max(0, x) * Math.min(smooth(t / F), smooth((N - 1 - t) / (giv ? 2 * F : F))));
  const riktn0 = behov.map((_, t) => { let v: Vec3 = [0, 0, 0], tw = 0, sum = 0; behov.forEach((x, j) => { const w = x.lean * smooth(1 - Math.abs(t - j) / (W8 + 1)); if (w > 0) { v = add(v, mul(flat(sub(x.mot, hip)), w)); tw += (x.twist / (x.lean || 1)) * w; sum += w; } });
    return sum > 0 ? {mot: add(hip, unit(v)), kvot: tw / sum} : null; });
  // (där ingen ruta intill behöver luta men lutningen ännu tonas ut: åt samma håll som i den närmaste ruta som har ett håll,
  // så att bröstet inte vrids om på en ruta)
  const riktn = riktn0.map((r, t) => { if (r) return r; for (let d = 1; d < N; d++) { const x = riktn0[t - d] ?? riktn0[t + d]; if (x) return x; } return {mot: add(hip, [0, 0, 1] as Vec3), kvot: 0}; });
  const kamera: Vec3 = [0, LIVE_CAMERA.height, 0];
  const torsos0 = kropp.map((k, t) => { const torso = bal(hip, riktn[t].mot, lutn[t], riktn[t].kvot * lutn[t]), h = torso(k.h, 0.85); kvitto.lutGrader = Math.max(kvitto.lutGrader, grad(lutn[t]));
    return {S: [torso(k.S[0]), torso(k.S[1])] as [Vec3, Vec3], h}; });
  // BLICKEN: ett mål per stycke och en mjuk vridning mellan målen (0,3 s), inte lyftets vinkel ruta för ruta (den är mest
  // brus: byter håll 18 gånger i sekunden). Lyftets fält blick säger kameran eller bordet, jämnat (flertalet över sju
  // rutor; ett stycke kortare än åtta rutor går upp i grannen). Kameran: livebordets kamera. Bordet: i en giv skon medan
  // vänstern är där, platsen från bytet tills kortet ligger, annars kortet; i en väntan där lyftets blick möter filten.
  // I vilan i början och slutet ser dockan in i kameran, som ankaret.
  const tavla = blickMal(lyft, N, n, {vila: giv ? [Math.max(6, Math.min(bryggor.R.t0, bryggor.L.t0)), Math.min(N - 7, Math.max(bryggor.R.t3, bryggor.L.t3))] : b.slinga ? [N, 0] : [6, N - 7]}, (fran, till) => {
    if (giv && ti && plats) { const k0 = kortISkon(), kl = kortPaPlats(plats), over = (a: number, b2: number) => Math.min(till, b2) - Math.max(fran, a);
      return over(ti.meet, ti.ligger) > 0 ? kl.c : over(ti.arrive, ti.leaves) > 0 ? k0.c : C[Math.round((fran + till) / 2)].c; }
    const p: Vec3[] = []; for (let t = fran; t <= till; t++) { const j = Math.min(t, n - 1), h = kropp[t].h, r = L.riktning[j]; if (r[1] < -0.05) p.push(add(h, mul(r, (h[1] - T) / -r[1]))); }
    return p.length ? medianV(p) : add(kropp[fran].h, [0, -0.45, 0.4]); }, kamera);
  // HUVUDET ÄR DEALERNS EGET (domaren 2026-11-27: dealern vrider huvudet 1–10° mot skon, tippar det 0–8° och vrider det
  // högst 1,5° per ruta; ögonen gör resten): huvudets tre vinklar (nick, vridning, tippning; utan ögonen) är lyftets
  // (live-bj/verktyg/lyft.py huvud), räknade från dockans eget håll mot kameran som lyft.py räknar dealerns. I en giv är de
  // som dealerns; i en väntan dealerns kring hans eget medel, eftersom dockans vila ser in i kameran (Jakob 2026-11-27:
  // blicken mot kameran, inte uppåt; dealern håller där huvudet 11° över kameran). I början går huvudet från ankarets
  // till dealerns, skillnaden tonad bort ovanpå hans egen rörelse (högst HUVUD_IN grader per ruta); i slutet, i en giv
  // först när kortet ligger, går huvudet från där dealerns är till ankarets (högst HUVUD_UT grader per ruta, och given är
  // så lång att det hinner). ÖGONEN I EN GIV ÄR DEALERNS (domaren 2026-11-27: inga egna blickmål; dealern ser aldrig på
  // skon eller platsen, han drar kortet utan att titta): hans blick mot hans huvud (lyftets ogon, högst ±10°, hårt
  // jämnad), lagd på dockans huvud och tonad till och från ankarets på samma rutor som huvudet. I en väntan blickens mål
  // per stycke (blickMal).
  const A = b.ank.huvudVinklar ?? [0, 0, 0], HV = giv ? L.huvudV : (() => { const m = b.slinga ? L.huvudV[0] : medianV(L.huvudV); return L.huvudV.map(x => sub(x, m)); })();
  const Hj = (t: number) => HV[Math.min(t, n - 1)], E0 = Math.min(huvudTonLangd(length(sub(Hj(0), A)), HUVUD_IN), Math.floor((N - 1) / 2));
  const e0 = Math.max(E0, (huvudSlut ?? huvudetsSlut(HV, A, E0, N, false)).e0);
  const vinklar = Array.from({length: N}, (_, t) => t < e0 ? add(Hj(t), mul(sub(A, Hj(0)), 1 - jamnTon(t / E0))) : lerp(Hj(e0), A, jamnTon((t - e0) / (N - 1 - e0))));
  kvitto.huvudTon = [E0, N - 1 - e0];
  const eA: Vec3 = f0.hv ? vinkelSkillnad(sub(f0.g, f0.h), sub(f0.hv, f0.h)) : [0, 0, 0], Oj = (t: number) => L.ogon[Math.min(t, n - 1)];
  const ogonV = Array.from({length: N}, (_, t) => t < e0 ? add(Oj(t), mul(sub(eA, Oj(0)), 1 - jamnTon(t / E0))) : lerp(Oj(e0), eA, jamnTon((t - e0) / (N - 1 - e0))));
  const torsos = torsos0.map((x, t) => {
    const ande = t === 0 || t === N - 1, hv = ande ? f0.hv : huvudMot(x.h, vinklar[t]), ht = ande ? f0.ht : r1(vinklar[t][2]);
    if (!giv) return {...x, g: ande ? kamera : tavla[t], hv, ht};
    return {...x, g: ande ? f0.g : blickAv(x.h, hv!, ogonV[t]), hv, ht}; });
  // HÄNDERNA I EN GIV STÅR EFTER ARMBÅGEN SOM DEN RÄKNADES TILL 2026-11-30 (armbageVinkelForr: där lyftets armbåge är i
  // bilden där handen är lyftets, ankarets i vilan, emellan i bryggorna; vinkeln vald ruta för ruta, utvecklad och jämnad).
  // Rutorna nedan byggs med den, så att händerna, handlederna och kortet blir tal för tal som de var; rörelsens armbåge
  // väljs sedan för hela rörelsen (siktat: armbagensVag, mot målen i armbagsmal) och är det enda som byttes.
  const vrid: Record<Sida, number[]> = {R: [], L: []}, kantF = kantForr(doll), armbagsmal: Record<Sida, Vec3[]> = {R: [], L: []}, vantansArmbage = b.slinga ? {R: L.R.e[0], L: L.L.e[0]} : {R: medianV(L.R.e), L: medianV(L.L.e)};
  /** Ankarets armbågar som de räknades förut (Ankare.armbageForr). */
  const eForr: Record<Sida, Vec3> = {R: b.ank.armbageForr?.R ?? f0.R.e, L: b.ank.armbageForr?.L ?? f0.L.e};
  // (medan högern väntar platt ligger underarmen längs relingen med armbågen ut från kroppen och lågt, som dealerns i
  // förlagans ruta 0–29: armbågens mål där en vågrät underarm åt dealerns höger från handleden skulle ha den)
  for (const [s] of SIDOR) { const ra = hander[s].map((hand, t) => { const S = torsos[t].S, sh = S[s === 'R' ? 0 : 1], j = Math.min(t, n - 1), mal0 = lerp(eForr[s], L[s].e[j], vikt[s][t]), vag = s === 'R' && giv ? vantarR[j] * vikt[s][t] : 0;
    // (målet för rörelsens armbåge, armbagensVag i siktat: samma, men från ankarets armbåge som den är nu)
    // (i en väntan ligger händerna i vilan och inte där källans låg: armbågen vill dit vilans är, med källans egen lilla rörelse kring sin median)
    const malNu = giv ? lerp(f0[s].e, L[s].e[j], vikt[s][t]) : add(f0[s].e, mul(sub(L[s].e[j], vantansArmbage[s]), vikt[s][t])); armbagsmal[s][t] = vag > 0 ? lerp(malNu, add(hand.w, [-doll.forearm, 0, 0]), vag) : malNu;
    return armbageVinkelForr(sh, hand, vag > 0 ? lerp(mal0, add(hand.w, [-doll.forearm, 0, 0]), vag) : mal0, doll, kantF, {R: S[0], L: S[1], hip}); });
    for (let t = 1; t < N; t++) { let d = ra[t] - ra[t - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; ra[t] = ra[t - 1] + d; }
    vrid[s] = lagpass(ra, 2.5);
    // (i en giv går armbågen på vägen hem mjukt till ankarets egen, inte till det närmaste av sökningens lägen: annars
    // hoppade den 15–18 mm på sista rutan, där rörelsen är ankaret, domaren 2026-11-28)
    if (giv) { const line = unit(sub(f0[s].w, f0[s].s)), lod = lodratt(line), sida = unit(tvars(sub(eForr[s], f0[s].s), line)), thA = Math.atan2(dot(cross(line, lod), sida), dot(lod, sida));
      for (let t = bryggor[s].t2 + 1; t < N; t++) { const v = vrid[s][t], a = thA + 2 * Math.PI * Math.round((v - thA) / (2 * Math.PI)); vrid[s][t] = v + (a - v) * (1 - vikt[s][t]); } } }
  /**
   * Hur långt axeln skjuts fram mot handen i rutan (meter): det armen saknar för att nå, högst AXEL_FRAM, mjukt över rutorna
   * intill. BÅLEN VINGLADE HÄR (Jakob 2026-11-30: dockan "småskakar lite för t.ex. plats 1 och C5"): det armen saknar
   * räknas ruta för ruta ur handledens läge, och höljet över rutorna intill (det största behovet inom fem rutor) följde
   * dess brus och hade hörn, så höger axel bytte fart upp till 11 mm på en ruta och axellinjen vinglade en halv grad per
   * ruta medan armen var utsträckt. Nu jämnas höljet (AXEL_JAMN Hz, nollfas) och höjs sedan så mycket att det täcker
   * behovet i varje ruta (2–21 % i grunddockans givar): axeln rör sig som en axel, och armen når lika långt som förut.
   * Handlederna, kortet, landningarna och huvudet står tal för tal; axeln och armbågen flyttas, och en fri hand som
   * vrids mot underarmen följer med några millimeter i fingertopparna.
   */
  const fram = {} as Record<Sida, number[]>;
  for (const [s] of SIDOR) fram[s] = axelnFram(hander[s].map((h, t) => t === 0 || t === N - 1 ? 0 : Math.min(AXEL_FRAM, Math.max(0, length(sub(h.w, torsos[t].S[s === 'R' ? 0 : 1])) - (doll.upperArm + doll.forearm - 0.003)))));
  const frames: Frame[] = [];
  for (let t = 0; t < N; t++) {
    const {S, h, g, hv, ht} = torsos[t], kort = C[t], limbs = {} as Record<Sida, Limb>;
    for (const [s, sign] of SIDOR) {
      if (t === 0 || t === N - 1) { limbs[s] = s === 'R' ? f0.R : f0.L; continue; }
      let sh = s === 'R' ? S[0] : S[1], hand = hander[s][t];
      // (når armen inte handen skjuts axeln fram mot den (fram, jämnat); en fri hand som armen ändå inte når dras in mot
      // axeln. Huvudet och bålen flyttas inte för det)
      { const d = sub(hand.w, sh), l = length(d); if (fram[s][t] > 0 && l > 1e-6) sh = add(sh, mul(unit(d), fram[s][t]));
        const d2 = sub(hand.w, sh), l2 = length(d2), nar = doll.upperArm + doll.forearm - 0.003; if (l2 > nar && !haller[s][t] && kalla[s][t] !== 'v') hand = flyttHand(hand, mul(unit(d2), nar - l2)); }
      let e = armbageSvang(sh, hand.w, vrid[s][t], doll);
      // (en fri hand högst 48 grader från underarmen: vriden kring handleden mot underarmen, så att handleden står kvar, och
      // högern som just har lämnat kortet mjukt in i det på sex rutor, inte på en: i givar där handen stod mer än 48 grader
      // från underarmen på kortet hoppade den 45 mm i rutan efter, 2026-11-28; går den
      // då i filten eller kortet blir den som den var. En hand som håller kortet eller vilar i ankaret rörs inte)
      // HÖGERN PÅ VÄGEN HEM EFTER KORTET (tumGolv) vrids så långt det går utan att tummen går under sitt lyft: att vrida den
      // allt eller inget gav i plats 2 kort 4–5 ett hopp på 31–38 mm i tumtoppen där den första gången fick vridas, och att
      // vrida den så långt filten tillät tryckte ned tummen till filten mitt i svepet hem (plats 2 kort 4–6 och plats 7) och
      // flyttade Frasses godkända skon till bytet 4–6 mm (2026-11-30).
      const golv = s === 'R' ? tumGolv[t] : -Infinity;
      if (!haller[s][t] && kalla[s][t] !== 'v') for (let gang = 0; gang < 3; gang++) { const fore = unit(sub(hand.w, e)), fram = unit(sub(punkter(hand)[9], hand.w)), x = (vinkel(fram, fore) - rad(48)) * (s === 'R' && ti && t > ti.vila ? smooth((t - ti.vila) / 6) : 1); if (x <= 0) break;
        const forra = hand, ax = unit(cross(fram, fore)), tumme0 = punkter(forra)[TUMME][1];
        const gar = (h: Hand) => !(overFilten(h) < Math.min(0, overFilten(forra)) || (giv && t > (ti?.pull ?? 0) && iKortet(h, kort, sign) > iKortet(forra, kort, sign)) || punkter(h)[TUMME][1] < Math.min(golv, tumme0));
        hand = vridHand(forra, forra.w, ax, x);
        if (!gar(hand)) { if (golv === -Infinity) { hand = forra; break; }
          let lo = 0, hi = 1; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (gar(vridHand(forra, forra.w, ax, x * m))) lo = m; else hi = m; }
          hand = vridHand(forra, forra.w, ax, x * lo); e = armbageSvang(sh, hand.w, vrid[s][t], doll); break; }
        e = armbageSvang(sh, hand.w, vrid[s][t], doll); }
      kvitto.handledMest[s] = Math.max(kvitto.handledMest[s], handled(e, hand));
      limbs[s] = {s: r4(sh), e: r4(e), w: r4(hand.w), k: 1, p: punkter(hand).map(r4)};
      if (length(sub(hand.w, sh)) > doll.upperArm + doll.forearm - 0.002) kvitto.nadde[s]++;
    }
    const j = Math.min(t, n - 1), ton = smooth(Math.min(t, N - 1 - t) / F);
    const a = t === 0 || t === N - 1 ? {} : Object.fromEntries(b.minen.bar.map(nm => [nm, Math.round(clamp01(b.minen.spar[nm][j] * ton) * 1000) / 1000]));
    const kortet = {c: r4(kort.c), l: r4(unit(kort.l)), n: r4(unit(kort.n)), id: 0, ...(Math.abs(boj[t]) >= 0.00005 ? {b: [Math.round(boj[t] * 10000) / 10000, 0] as [number, number]} : {})};
    // (första och sista rutan är ankaret; det givna kortet ligger kvar på sin kortplats till och med sista rutan, och nästa kort i
    // skons mynning ritar editorn, dockan/editor/scen.ts nasta: ett kort i rörelsens data flyttas aldrig tillbaka till skon)
    frames.push(t === 0 ? {...f0, card: {...f0.card}} : t === N - 1 ? {...f0, card: kortet} : {card: kortet, R: limbs.R, L: limbs.L, h: r4(h), g: r4(g), ...(hv ? {hv: r4(hv)} : {}), ...(ht ? {ht} : {}), a});
  }
  // (kortets långsida åt samma håll i alla rutor)
  for (let t = 1; t < N; t++) if (dot(frames[t].card.l, frames[t - 1].card.l) < 0) frames[t].card.l = frames[t].card.l.map(x => -x) as Vec3;
  // (hur långt handlederna står från lyftet längs synlinjen, där handen är lyftets: djupet som förankrades)
  kvitto.andpunktMm = Math.round(length(andpunkt.v) * 1000);
  for (const [s] of SIDOR) { const v = frames.flatMap((f, t) => t < n && (kalla[s][t] === 'l' || kalla[s][t] === 'k' || kalla[s][t] === 'a') ? [Math.abs(dot(sub(f[s].w, L[s].w[t]), syn(s, t)))] : []).sort((a, b) => a - b); if (v.length) kvitto.langsSynlinjen[s] = {median: Math.round(v[v.length >> 1] * 1000), mest: Math.round(v[v.length - 1] * 1000)}; }
  const handen = {R: kalla.R.join(''), L: kalla.L.join('')};
  return {frames, armbagsmal, urRullen: {R: 0, L: 0} as Record<Sida, number>, kropp: kropp.map(k => ({S: k.S, h: k.h})), L, tider: ti, plats, kvitto, faser, egen, bryggor, handen, vand: ti ? {fran: ti.vandFran, till: ti.plan} : null, vidSkonHem, hander: {R: {godkand: fri.R.godkand, saknas: fri.R.saknas}, L: {godkand: fri.L.godkand, saknas: fri.L.saknas}}};
}

/**
 * Rörelsen byggd och siktad: handens rättningar efter böjningen (djupet, lutningen, fingret som vilar) flyttar pekfingret
 * några millimeter, och kortet under det med. Så mycket som kortet då landar från målet flyttas högerns mål, och rörelsen
 * byggs om, tills kortet landar inom en millimeter (högst fyra varv). Kortet läggs aldrig till rätta: det är handen som
 * siktar.
 */
export function siktat(b: Bygg) {
  let ut = bygg(b);
  for (let varv = 0; varv < 4 && ut.kvitto.landning && ut.kvitto.landning.franMaletMm > 1; varv++) {
    const l = ut.kvitto.landning; b = {...b, sikte: add(b.sikte ?? [0, 0, 0], [l.malet.c[0] - l.lagt.c[0], 0, l.malet.c[2] - l.lagt.c[2]])}; ut = bygg(b); }
  // RÖRELSENS ARMBÅGAR: valda för hela rörelsen (armbagensVag), mot samma mål i bilden som förut; händerna, handlederna,
  // axlarna och kortet står som bygg lade dem. Kvittots högsta handledsvinkel räknas om mot den armbågen.
  const mal = ut.armbagsmal, rullen = armbagarnaJamnt(ut.frames, b.ank.hip, b.doll, {vila: b.lyft.leavesShoe === undefined, vill: (s, t) => e => franMalet(e, mal[s][t])});
  ut.urRullen = rullen;
  for (const [s] of SIDOR) ut.kvitto.handledMest[s] = Math.max(0, ...ut.frames.slice(1, -1).map(f => grad(vinkel(sub(f[s].w, f[s].e), sub(f[s].p[9], f[s].w)))));
  return ut;
}
type Byggd = ReturnType<typeof bygg>;

// ---- givarna till alla platser: skon till bytet, och bytet till varje kortplats -------------------------------------------
// EN MODELL FÖR ALLA PLATSER (Jakob 2026-11-28: "utifrån det mönstret och system vi använder, kunna skapa delningssekvenser
// till alla platser"): en giv är två klipp mellan ankarbilder. Skon till bytet (A2.3 till A2M) är stilens giv till mitten fram
// till rutan där kortet byter hand, och är samma för alla platser. Bytet till platsen (A2M till A2.3) görs för varje kortplats
// ur en giv i filmen: dealerns egen giv dit där filmen har en ren (vänstern drar, högern lägger), annars den giv vars
// kortplats ligger närmast, riktad om (riktaOm). Högern, kortet och kroppen går från exakt A2M mjukt in i den givens egna
// rörelse (franBytet), vänstern går lugnt tillbaka till skon och ligger där (A3PnCm: vänstern vid skon), och högern går hem.
// Hela given är de två efter varandra, ruta för ruta.

/** Kortplatserna en giv görs till: kort 1 och kort 2 på plats 1–7 (LIVE.cards; plats 1 närmast skon, vid dealerns vänster). */
export const KORTPLATSER = [1, 2, 3, 4, 5, 6, 7].flatMap(p => [`P${p}.C1`, `P${p}.C2`]).filter(id => LIVE.cards[id]);
/**
 * Radens senare kort: kort 3–7 på plats 1–7 (LIVE.cards, lagda av standardens regel). Filmen har nästan inga givar dit, så
 * de görs som Jakob sa (2026-11-29: "samma rörelse ... slutar aningen innan, med liten förskjutning"): en giv till ett
 * annat kort riktad om. För att samlingen inte ska växa med två källor gånger hela given och bytet får vart och ett BARA
 * givens andra halva (bytet till platsen och handen hem, lyft-<docka>-bytet-p<n>c<m>-<källa>), från EN källa: den vars giv
 * riktas om kortast (radensKalla). Hela given är den källans skon till bytet följd av den halvan (samlingens rader säger
 * hur den spelas).
 */
export const RADKORT = [1, 2, 3, 4, 5, 6, 7].flatMap(p => [3, 4, 5, 6, 7].map(c => `P${p}.C${c}`)).filter(id => LIVE.cards[id]);
/** Rörelsens namn för en kortplats: p<n> för kort 1, p<n>c<m> för kort m. */
export const givNamn = (id: string) => { const [, p, c] = /^P(\d)\.C(\d)$/.exec(id)!; return c === '1' ? `p${p}` : `p${p}c${c}`; };
/** Den riktiga dealerns kort ligger på kortplatsen när det är så här nära (meter och grader): då lägger handen det där han lade det (Jakob 2026-11-27: kortet läggs inte till rätta), annars på kortplatsen. */
const PA_PLATSEN = {m: 0.01, grader: 5};
/** Hur mycket kroppen, högern och kortet högst får glida per ruta från A2M:s ställning in i en annan givs rörelse (meter); bryggan är minst FRAN_BYTET_MIN rutor. */
const FRAN_BYTET_STEG = 0.006, FRAN_BYTET_MIN = 6;
const vinkelratt = (v: Vec3, u: Vec3): Vec3 => sub(v, mul(u, dot(v, u)));
/** Åt vilket håll armbågen står från linjen axel–handled (enhetsvektor vinkelrätt mot den). */
const armbagsSida = (l: Limb): Vec3 => { const u = unit(sub(l.w, l.s)), d = vinkelratt(sub(l.e, l.s), u); return length(d) > 1e-9 ? unit(d) : lodratt(u); };
const handAv = (l: Limb, sign: number): Hand => { const a = axesOf(l.p, sign); return {a, w: l.w, S: local(l.p, a)}; };
/** En arm med axeln `s`, handen `h` och armbågen åt `sida` (dockans ben). */
const armAv = (s: Vec3, h: Hand, sida: Vec3, doll: Doll): Limb => ({s: r4(s), e: r4(arm(s, h.w, sida, doll).elbow), w: r4(h.w), k: 1, p: punkter(h).map(r4)});
/** Armbågens vinkel kring linjen axel–handled, från rakt nedåt (som armbageSvang räknar den). */
const armVinkel = (l: Limb): number => { const line = unit(sub(l.w, l.s)), lod = lodratt(line), sida = armbagsSida(l); return Math.atan2(dot(cross(line, lod), sida), dot(lod, sida)); };
/**
 * Armbågarna i en färdig rörelse lagda som en väg (armbagensVag): varje ruta vill ha armbågen där den är (eller det `vill`
 * säger), och vägen går från första rutans vinkel till sista rutans, som är ankare och inte rörs. Rutorna emellan får nya
 * armbågar; axlar, händer och allt annat står kvar. `sidor`: vilka armar (förval båda).
 */
function armbagarnaJamnt(frames: Frame[], hip: Vec3, doll: Doll, val: {sidor?: Sida[]; vila?: boolean; vill?: (s: Sida, t: number) => (e: Vec3) => number} = {}): Record<Sida, number> {
  const N = frames.length, kant = kantFor(doll, val.vila), rattade: Record<Sida, number> = {R: 0, L: 0}; if (N < 3) return rattade;
  for (const s of val.sidor ?? (['R', 'L'] as Sida[])) {
    const vag = armbagensVag(frames.map((f, t) => { const l = f[s], e0 = l.e;
      return {s: l.s, w: l.w, fram: unit(sub(l.p[9], l.w)), bal: {R: f.R.s, L: f.L.s, hip}, vill: val.vill ? val.vill(s, t) : (e: Vec3) => (length(sub(e, e0)) / VAG.onskan) ** 2}; }), doll, kant, {forsta: armVinkel(frames[0][s]), sista: armVinkel(frames[N - 1][s])});
    if (val.vila) rattade[s] = urRullen(frames.map(f => f[s]), vag, doll, kant);
    for (let t = 1; t < N - 1; t++) { const l = frames[t][s]; frames[t] = {...frames[t], [s]: {...l, e: r4(armbageSvang(l.s, l.w, vag[t], doll))}}; }
  }
  return rattade;
}
/**
 * SPÄRREN MOT RELINGEN (Jakob 2026-11-30: "Se bara till att händerna inte kan gå igenom dennes egna reling vid magen"), för
 * underarmen i rörelserna som börjar eller slutar i vilan: armbågens väg (`vag`, vinkeln kring linjen axel–handled i varje
 * ruta) väljs redan så att underarmen går över rullen (armKostnader), men det är en kostnad bland flera. Här är det en
 * spärr: i en ruta där underarmen ändå skulle gå i filten eller rullen (underarmLuft under noll, byggets mått) vrids
 * armbågen till det närmaste läge där den ligger an, och vridningen tonas över rutorna intill så att inget hoppar.
 * Första och sista rutan är ankare och rörs inte. Svaret är hur många rutor som rättades.
 */
export function urRullen(armar: Limb[], vag: number[], doll: Doll, kant: Kant): number {
  const N = armar.length, luft = (t: number, v: number) => underarmLuft(armbageSvang(armar[t].s, armar[t].w, v, doll), armar[t].w, kant);
  const behov = vag.map((v, t) => { if (t === 0 || t === N - 1 || luft(t, v) >= 0) return 0; for (let g = 0.5; g <= 60; g += 0.5) for (const h of [1, -1]) if (luft(t, v + h * rad(g)) >= 0.0005) return h * rad(g); return 0; });
  const rattade = behov.filter(x => x !== 0).length; if (!rattade) return 0;
  for (let t = 1; t < N - 1; t++) { let d = 0; behov.forEach((x, j) => { const y = x * smooth(1 - Math.abs(t - j) / 6); if (Math.abs(y) > Math.abs(d)) d = y; }); vag[t] += d; }
  return rattade;
}
/** Vridningen som för handens axlar A till B (handens fram och handflata som en ram). */
const handVridning = (A: Axes, B: Axes) => vridning({l: A.forward, n: A.palm}, {l: B.forward, n: B.palm});
const vridAx = (A: Axes, ax: Vec3, v: number): Axes => { const f = unit(turned(A.forward, ax, v)), p = unit(turned(A.palm, ax, v)); return {forward: f, palm: p, across: cross(p, f)}; };

/**
 * VÄNSTERN IN I GIVEN UR ANKARET (domaren 2026-11-28: fingrarna ryckte på en ruta mellan givarna): från ankaret vid skon
 * (ruta 0) till lyftets vänster i rutan `T1` en mjuk brygga, med lyftets fart där; armbågen åt ett håll mitt emellan. Ruta 0
 * och rutorna från T1 rörs inte, och inte kroppen.
 */
function vanstersStart(frames: Frame[], T1: number, doll: Doll) {
  const f0 = frames[0].L, f1 = frames[T1].L, A = handAv(f0, -1), B = handAv(f1, -1), v1 = mul(sub(frames[T1 + 1].L.w, frames[T1 - 1].L.w), 0.5), sA = armbagsSida(f0), sB = armbagsSida(f1);
  for (let t = 1; t < T1; t++) { const m = mjuk(t / T1), h: Hand = {a: between(A.a, B.a, m), w: brygga(f0.w, [0, 0, 0], f1.w, v1, T1, t), S: formMellan(A.S, B.S, m)};
    frames[t] = {...frames[t], L: armAv(frames[t].L.s, h, unit(lerp(sA, sB, m)), doll)}; }
}

/**
 * BYTET TILL PLATSEN: från exakt A2M (`fA`, skon till bytets sista ruta; `fA0` rutan före) in i given `B` från dess byte, och
 * hem till ankaret vid skon `a23`. Kroppen, högern och kortet följer B:s rörelse med A2M:s avvikelse från B:s byte tonad bort
 * över de första rutorna (kortet i högerns grepp, så att det går med handen; bryggan är slut innan kortet ligger plant).
 * Vänstern går från A2M lågt och rakt tillbaka till skon i källans fart (SPARAT.vansternFart: 0,25–0,37 s i filmen), med
 * sin fart i A2M, och ligger där i ankarets läge. Sista rutan är ankaret, med det givna kortet kvar på platsen.
 */
function franBytet(Af: Frame[], mA: number, B: Byggd, a23: Ankare, doll: Doll, dealer: Kallnamn) {
  const fA = Af[mA], fA0 = Af[mA - 1];
  const ti = B.tider!, m = ti.meet, F = B.frames, n = F.length - m, fB0 = F[m], ank = a23.frame;
  // (bryggan från A2M in i B: så lång att inget glider mer än FRAN_BYTET_STEG per ruta, och slut innan kortet ligger plant)
  const d = Math.max(length(sub(fA.R.w, fB0.R.w)), length(sub(fA.card.c, fB0.card.c)), length(sub(fA.h, fB0.h)), length(sub(fA.R.s, fB0.R.s)), length(sub(fA.L.s, fB0.L.s)));
  const K = d < 0.0005 ? 0 : Math.min(ti.plan - m - 1, Math.max(FRAN_BYTET_MIN, Math.ceil(1.875 * d / FRAN_BYTET_STEG)));
  const hA = handAv(fA.R, 1), hB0 = handAv(fB0.R, 1), vr = handVridning(hB0.a, hA.a), dw = sub(fA.R.w, hB0.w);
    // (armbågen: B:s vinkel kring linjen axel–handled, med A2M:s skillnad från B:s byte tonad bort; fingrarna: B:s leder, med
  // A2M:s skillnad i varje led tonad bort, så att handen sluts i B:s takt)
  const dth = (() => { let x = armVinkel(fA.R) - armVinkel(fB0.R); while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; })();
  const sidaMed = (s: Vec3, w: Vec3, l: Limb, k: number): Vec3 => { const line = unit(sub(w, s)); return turned(lodratt(line), line, armVinkel(l) + dth * k); };
  // (vänstern: från A2M med sin fart dit, till ankarets läge vid skon)
  const lA = handAv(fA.L, -1), lK = handAv(ank.L, -1), vL = sub(fA.L.w, fA0.L.w), TL = Math.min(n - 2, Math.max(VANSTER_MIN, bryggTid(length(sub(lK.w, lA.w)), SPARAT[dealer].vansternFart))), sLA = armbagsSida(fA.L), sLK = armbagsSida(ank.L);
  // (huvudet och blicken tonas över hela klippet: den riktiga dealern håller huvudet olika i bytet till olika platser, upp till
  // 15 cm åt sidan mot de yttre platserna, och huvudet får inte gå fortare än hans; armarna och axlarna på K rutor, så att
  // armen når där B:s kropp når)
  const KH = d < 0.0005 ? 0 : n - 1;
  // (vänsterns fingrar går genom gångens ställningar efter mötet (handstallningar.ts GANGEN: släpper, hem) och sedan till ankarets)
  const efter = [{x: 0, S: lA.S}, ...GANGEN.L.filter(g => g.vid === 'motet' && g.rutor > 0 && g.rutor < TL).map(g => ({x: g.rutor, S: formAv(lA.S, stallning('L', g.stallning, dealer))})), {x: TL, S: lK.S}];
  const vansterForm = (i: number) => { const j = Math.max(1, efter.findIndex(e => e.x >= i)), A2 = efter[j - 1], B2 = efter[j < 0 ? efter.length - 1 : j]; return formMellan(A2.S, B2.S, smooth((i - A2.x) / (B2.x - A2.x))); };
  // (först händerna, kroppen och kortet ruta för ruta; sedan hur långt varje axel måste skjutas fram för att armen ska nå,
  // mjukat över rutorna intill som i bygg, och armarna)
  const nar = doll.upperArm + doll.forearm - 0.003;
  const rutor = Array.from({length: n}, (_, i) => {
    const fB = F[m + i], k = K ? 1 - mjuk(i / K) : 0, kh = KH ? 1 - mjuk(i / KH) : 0, of = (a: Vec3, b: Vec3, c: Vec3) => add(a, mul(sub(b, c), k)), ofH = (a: Vec3, b: Vec3, c: Vec3) => add(a, mul(sub(b, c), kh));
    const S: [Vec3, Vec3] = [of(fB.R.s, fA.R.s, fB0.R.s), of(fB.L.s, fA.L.s, fB0.L.s)];
    // (handens form och kortet i handen: de första rutorna A:s egna efter bytet (handen som tog kortet i A2M sluter sig och tar in
    // det som där), mjukt till B:s på INNE rutor; handens läge och vridning B:s med A2M:s avvikelse tonad bort på K rutor)
    const KG = Math.min(K, INNE), wg = KG ? mjuk(i / KG) : 1, fAi = Af[Math.min(Af.length - 1, mA + i)], hAi = handAv(fAi.R, 1);
    const hB = handAv(fB.R, 1), hR: Hand = k ? {a: vridAx(hB.a, vr.ax, vr.v * k), w: add(hB.w, mul(dw, k)), S: wg < 1 ? formMellan(hAi.S, hB.S, wg) : hB.S} : hB;
    // (kortet: i högerns grepp medan högern har det, annars som i B)
    // (greppet går till B:s på INNE rutor, som kortet går in i handen, och kortet står aldrig under filten)
    let card: Kort & {b?: [number, number]} = fB.card;
    if (k && i < ti.plan - m) { const g = wg < 1 ? mellan(iHanden(hAi, fAi.card), iHanden(hB, fB.card), wg) : iHanden(hB, fB.card); card = {...urHanden(hR, g), ...(fB.card.b ? {b: fB.card.b} : {})};
      const under = 0.0005 - kortLagst(card); if (under > 0) card = {...card, c: add(card.c, [0, under, 0])}; }
    const mv = mjuk(Math.min(1, i / TL)), hL: Hand = i >= TL ? lK : {a: between(lA.a, lK.a, mv), w: brygga(lA.w, vL, lK.w, [0, 0, 0], TL, i), S: vansterForm(i)};
    const ht = (fB.ht ?? 0) + ((fA.ht ?? 0) - (fB0.ht ?? 0)) * kh;
    return {fB, k, S, hR, hL, card, mv, h: ofH(fB.h, fA.h, fB0.h), g: ofH(fB.g, fA.g, fB0.g), hv: fB.hv ? ofH(fB.hv, fA.hv ?? fA.g, fB0.hv ?? fB0.g) : null, ht,
      ut: {R: k ? Math.max(0, length(sub(hR.w, S[0])) - nar) : 0, L: Math.max(0, length(sub(hL.w, S[1])) - nar)}}; });
  const fram = (s: Sida) => rutor.map((_, i) => i === 0 || i === n - 1 ? 0 : Math.min(AXEL_FRAM, Math.max(0, ...rutor.map((x, j) => x.ut[s] * smooth(1 - Math.abs(i - j) / 5)))));
  const framR = fram('R'), framL = fram('L'), skjut = (s0: Vec3, w: Vec3, x: number) => x > 0 ? add(s0, mul(unit(sub(w, s0)), x)) : s0;
  const ut: Frame[] = rutor.map((x, i) => {
    if (i === 0) return {...fA, card: {...fA.card}};
    const kortet = {c: r4(x.card.c), l: r4(unit(x.card.l)), n: r4(unit(x.card.n)), id: 0, ...(x.card.b ? {b: x.card.b} : {})};
    if (i === n - 1) return {...ank, card: kortet};
    const sR = skjut(x.S[0], x.hR.w, framR[i]), sL = skjut(x.S[1], x.hL.w, framL[i]);
    const R = x.k ? armAv(sR, x.hR, sidaMed(sR, x.hR.w, x.fB.R, x.k), doll) : {...x.fB.R, s: r4(x.S[0])}, Lm = armAv(sL, x.hL, unit(lerp(sLA, sLK, x.mv)), doll);
    return {card: kortet, R, L: Lm, h: r4(x.h), g: r4(x.g), ...(x.hv ? {hv: r4(x.hv)} : {}), ...(Math.round(x.ht * 10) ? {ht: r1(x.ht)} : {}), a: x.fB.a}; });
  const hand = {R: rutor.map((_, i) => i === n - 1 ? 'v' : i < K ? 'b' : B.handen.R[m + i] ?? 'v').join(''), L: rutor.map((_, i) => i === n - 1 ? 'v' : i < TL ? 'b' : 'v').join('')};
  for (let t = 1; t < n; t++) if (dot(ut[t].card.l, ut[t - 1].card.l) < 0) ut[t].card.l = ut[t].card.l.map(x => -x) as Vec3;
  // (armbågarna: som de blev ovan, B:s och bryggornas, lagda som en väg från A2M till ankaret, över bordet och utanför bålen)
  armbagarnaJamnt(ut, a23.hip, doll);
  const sk = (x: number) => x - m;
  const faserR = [...(K ? [{fran: 0, till: K, vad: 'från handbytet (A2M) in i dealerns giv: kroppen, högern och kortet tonas från bytets ställning', kalla: 'brygga' as const}] : []),
    ...B.faser.R.filter(x => x.till > m + K).map(x => ({...x, fran: Math.max(sk(x.fran), K), till: sk(x.till)}))];
  const faserL: Fas[] = [{fran: 0, till: TL, vad: 'släpper kortet och går tillbaka till skon', kalla: 'brygga'}, {fran: TL, till: n - 1, vad: 'vid skon (A2.3) medan högern lägger kortet', kalla: 'ankaret'}];
  const mmAv = (a: Vec3, b: Vec3) => Math.round(length(sub(a, b)) * 1000);
  const delarMm = {hogerHandled: mmAv(fA.R.w, fB0.R.w), kortet: mmAv(fA.card.c, fB0.card.c), huvudet: mmAv(fA.h, fB0.h), hogerAxel: mmAv(fA.R.s, fB0.R.s), vansterAxel: mmAv(fA.L.s, fB0.L.s), handensVridningGrader: r1(grad(vr.v))};
  return {frames: ut, K, TL, hand, faser: {R: faserR, L: faserL}, tider: {vandFran: sk(ti.vandFran), plan: sk(ti.plan), framsidan: sk(ti.framsidan), ligger: sk(ti.ligger), vila: sk(ti.vila)}, flyttMm: Math.round(d * 1000), delarMm};
}

/** Ett lyfts ruta vid den brutna rutan `u` (rakt emellan de två närmaste; det som saknas i någon av dem, och kortet, ur den närmaste). */
function rutaVid(f: LyftRuta[], u: number): LyftRuta {
  const i = clamp(Math.floor(u), 0, f.length - 1), j = Math.min(f.length - 1, i + 1), x = u - i;
  if (x < 1e-6 || i === j) return f[i];
  const a = f[i], b = f[j], nar = x < 0.5 ? a : b, v = (p?: Vec3 | null, q?: Vec3 | null) => p && q ? lerp(p, q, x) : nar === a ? p : q;
  const limb = (A: LyftLimb, Bq: LyftLimb): LyftLimb => ({s: lerp(A.s, Bq.s, x), e: lerp(A.e, Bq.e, x), w: lerp(A.w, Bq.w, x), p: A.p && Bq.p ? A.p.map((p, k) => lerp(p, Bq.p![k], x)) : nar === a ? A.p : Bq.p});
  return {...nar, t: a.t + (b.t - a.t) * x, R: limb(a.R, b.R), L: limb(a.L, b.L), h: v(a.h, b.h) ?? null, g: v(a.g, b.g) ?? null, hv: v(a.hv, b.hv) ?? null, huvud: v(a.huvud, b.huvud) ?? null, ansikte: v(a.ansikte, b.ansikte) ?? null,
    a: a.a && b.a ? Object.fromEntries(Object.keys(a.a).map(k => [k, a.a![k] + ((b.a![k] ?? a.a![k]) - a.a![k]) * x])) : nar.a};
}
/** Långsidans riktning på filten som vinkel från z mot x (radianer), inom ett kvarts varv åt vardera hållet: ett kort är lika åt båda håll. */
const kortRiktning = (l: Vec3) => { let a = Math.atan2(l[0], l[2]); if (Math.cos(a) < 0) a += a > 0 ? -Math.PI : Math.PI; return a; };
const inomKvarts = (a: number) => { let x = a; while (x > Math.PI / 2) x -= Math.PI; while (x <= -Math.PI / 2) x += Math.PI; return x; };
/** Hur en giv riktades om (made.kalla.riktadOm): från var den riktiga dealerns kort låg till kortplatsen. */
export type RiktadOm = {till: string; franKort: Vec3; tillKort: Vec3; flyttMm: number; vridGrader: number; huvudGrader: number; tid: number; rutor: [number, number]};
/**
 * EN GIV RIKTAD OM TILL EN ANNAN KORTPLATS (Jakob 2026-11-28: givar till alla platser "utifrån det mönstret"): lyftet `lyft`
 * (från skon, franSkon) med kortet där den riktiga dealerns låg (`fran`), gjort till en giv till kortplatsen `tillId`. Fram
 * till bytet är det lyftet som det är. Från bytet: tiden från bytet till att kortet ligger följer vägens längd (från kortet i
 * bytet till där det läggs, högst 35 % längre eller 25 % kortare), högerns hand vrids kring handleden lika mycket som kortets
 * långsida skiljer mellan de två ställena (mjukt från bytet till att kortet ligger), och huvudet, blicken och ansiktet vrids
 * mot den nya platsen lika mycket som hållet från huvudet dit skiljer. Själva vägen böjs till platsen av byggets ändpunkt
 * (bygg: andpunkt, högerns väg böjd från bytet till där kortet ligger), som för varje giv. Kortet syns inte längre i lyftet:
 * målet är kortplatsen. `kallRuta(k)` är det lyfts ruta (i `lyft`s egen räkning, med bråk där tiden är sträckt) som det
 * riktade lyftets ruta k är gjord av: så går en riktad rörelses ruta tillbaka till filmens.
 */
export function riktaOm(lyft: Lyft, fran: Kort, tillId: string, zA: number): Lyft & {riktadOm: RiktadOm; kallRuta: (k: number) => number} {
  const L = last(lyft, zA), ti = tiderna(lyft, L), till = kortPaPlats(tillId), m = ti.meet, lig = ti.ligger, f = lyft.frames;
  const g0 = L.R.grepp[m], vag = (c: Vec3) => Math.hypot(c[0] - g0[0], c[2] - g0[2]), r = clamp(vag(till.c) / Math.max(0.05, vag(fran.c)), 0.75, 1.35);
  const nOld = lig - m, nNew = Math.max(4, Math.round(nOld * r)), N = f.length + nNew - nOld;
  const kalla = (k: number) => k <= m ? k : k <= m + nNew ? m + (k - m) * nOld / nNew : lig + (k - m - nNew), tillNy = (x: number) => x <= m ? x : x <= lig ? Math.round(m + (x - m) * nNew / nOld) : x + nNew - nOld;
  const vrid = inomKvarts(kortRiktning(till.l) - kortRiktning(fran.l)), h0 = L.h[m], hall = (c: Vec3) => Math.atan2(c[0] - h0[0], c[2] - h0[2]), huvud = hall(till.c) - hall(fran.c);
  const ramp = (k: number) => mjuk((k - m) / nNew);
  const frames = Array.from({length: N}, (_, k): LyftRuta => {
    const x = rutaVid(f, kalla(k)), w = ramp(k); if (k <= m) return x;
    const R: LyftLimb = {...x.R, p: x.R.p ? x.R.p.map(p => add(x.R.w, turned(sub(p, x.R.w), UP, vrid * w))) : null};
    const kring = (p?: Vec3 | null) => p && x.h ? add(x.h, turned(sub(p, x.h), UP, huvud * w)) : p ?? null, grader = grad(huvud * w);
    return {...x, R, g: kring(x.g), hv: kring(x.hv), huvud: x.huvud ? [x.huvud[0], x.huvud[1] + grader, x.huvud[2]] : x.huvud, ansikte: x.ansikte ? [x.ansikte[0], x.ansikte[1] + grader, x.ansikte[2]] : x.ansikte,
      card: x.card ? {...x.card, seen: false} : x.card}; });
  for (const x of frames) if (x.card) x.card = {...x.card, seen: false};
  const seat = /^P(\d)\./.exec(tillId)![1];
  return {...lyft, to: `seat ${seat}`, frames, frameCount: N, rests: lyft.rests === undefined ? undefined : tillNy(lyft.rests), film_seconds: [lyft.film_seconds[0], lyft.film_seconds[1]], kallRuta: kalla,
    riktadOm: {till: tillId, franKort: r4(fran.c), tillKort: r4(till.c), flyttMm: Math.round(Math.hypot(till.c[0] - fran.c[0], till.c[2] - fran.c[2]) * 1000), vridGrader: r1(grad(vrid)), huvudGrader: r1(grad(huvud)), tid: Math.round(nNew / nOld * 100) / 100, rutor: [m, m + nNew]}};
}

// ---- körningen -----------------------------------------------------------------------------------------------------------
// (--lyft och --ut byter mappen lyften läses ur och mappen rörelserna skrivs till, för att pröva en ändring utan att röra dockan/rorelser/)
let lyftDir = LYFT, utDir = DATA;
const LYFTEN = (): string[] => readdirSync(lyftDir).filter(f => f.endsWith('.json')).sort();
const las = <X>(fil: string): X => JSON.parse(readFileSync(fil, 'utf8')) as X;
const skriv = (fil: string, data: unknown) => writeFileSync(fil, JSON.stringify(data) + '\n');
/**
 * Ett lyft ur sin fil, med rutan där GIVENS EGET kort lämnar skon. Frasse går nästan aldrig hem mellan korten, så hans lyft
 * har ofta slutet av kortet före: två handbyten, och lyftets leavesShoe (kortsökningen i live-bj/verktyg/rorelser.py) är då
 * det förra kortets. Då tog dockan det förra kortets handbyte och bar kortet en omväg, till platsen före och tillbaka
 * (Jakob såg det i givarna till plats 3–5). Givens handbyte är det SISTA mötet mellan händerna före landningen: där
 * avståndet mellan handlederna har mer än en dal mellan leavesShoe och rests (dalar högst 6 cm över den lägsta, med minst
 * 6 cm stigning emellan) flyttas leavesShoe till rutan före den sista dalen där vänsterns handled är närmast där den var
 * vid det förra kortets leavesShoe, alltså vid skon. Två lyft har det: frasse-mitten-plats-4 (ruta 29 blir 55; spårningen
 * av samma giv, live-bj/data/spar/, har kortet ur mynningen i filmens ruta 44864, lyftets ruta 53) och
 * frasse-plats-3-kort-1 (55 blir 81). De andra har ett möte och står som de är.
 */
function lasLyft(fil: string): Lyft {
  const lyft = las<Lyft>(fil), a = lyft.leavesShoe, b = lyft.rests; if (a === undefined || b === undefined) return lyft;
  const fr = lyft.frames, ra = fr.map(f => length(sub(f.L.w, f.R.w))), d = ra.map((_, i) => { const v = ra.slice(Math.max(0, i - 1), i + 2); return v.reduce((x, y) => x + y, 0) / v.length; });
  const lagst = Math.min(...d.slice(a + 2, b - 3)), dalar: number[] = [];
  for (let t = a + 2; t <= b - 4; t++) if (d[t] <= d[t - 1] && d[t] <= d[t + 1] && d[t] < lagst + 0.06) { const sist = dalar.at(-1);
    if (sist !== undefined && Math.max(...d.slice(sist, t + 1)) - Math.max(d[sist], d[t]) < 0.06) { if (d[t] < d[sist]) dalar[dalar.length - 1] = t; } else dalar.push(t); }
  if (dalar.length < 2) return lyft;
  let k = a, bast = Infinity; for (let t = dalar.at(-2)! + 2; t < dalar.at(-1)!; t++) { const x = length(sub(fr[t].L.w, fr[a].L.w)); if (x < bast) { bast = x; k = t; } }
  return {...lyft, leavesShoe: k};
}
const rel = (fil: string) => path.relative(CASINO, fil).split(path.sep).join('/');

/** Stilens giv till mitten (plats 4): ankaret vid skon tas ur den. */
const MITTEN: Record<Kallnamn, string> = {danilo: 'danilo-mitten-plats-4.json', frasse: 'frasse-mitten-plats-4.json'};
const stilFor = (lyft: Lyft) => las<Stil>(path.join(CASINO, `live-bj/data/stil-${lyft.dealer}.json`));
/**
 * Ankaret vid skon (A2.3, rörelseschemats "Redo vid skon": vänstern vid skons mynning, högern redo) för dockan, ur filmen:
 * stilens giv till mitten lagd med vilan som den var till 2026-11-30 som ankare (`a1`: vilanForr, så att A2.3 står tal för
 * tal när vilan byts), i en ruta när vänsterhanden är vid skon. Kroppen, vänsterhanden,
 * huvudet och blicken är dealerns egna i den rutan (framåtlutad, huvudet böjt mot bordet, ögonen där han ser; han ser inte
 * på skon), högerhanden där givens är när den först är filmens. Givarna börjar och slutar här, och rörelserna till-skon och
 * hem går mellan det och vilan.
 */
export function ankaretVidSkon(doll: Doll, dealer: Kallnamn, a1: Ankare): Ankare {
  const lyftFil = path.join(lyftDir, MITTEN[dealer]), fr = dollFrame(doll), zA = fr.shoulders[0][2], lyft = franSkon(lasLyft(lyftFil), zA), stilFil = stilFor(lyft);
  // (rutan: vänstern vid skon och båda händerna i lyftet, så att kroppen är dealerns hållning och inte vilans)
  const ut0 = bygg({doll, dealer, stilFil, lyft, ank: a1, minen: minen(last(lyft, zA), stilFil), dir: lyftDir}), ut = ut0, B0 = ut0.bryggor, ti0 = ut0.tider!;
  const t = Math.min(ti0.pull, Math.max(ti0.arrive, B0.R.t1, B0.L.t1, 10)), f = ut.frames[t], S = ut.kropp[t].S, h = ut.kropp[t].h, kant = kantFor(doll), bal0 = {R: S[0], L: S[1], hip: fr.hip};
  const hand = (p: Vec3[], sign: number, w: Vec3): Hand => ({a: axesOf(p, sign), w, S: local(p, axesOf(p, sign))});
  // (högern redo framför dealern: där givens högerhand är när den först är filmens, och väntar på kortet)
  // (händerna i ankaret är ställningarna satta för hand, handstallningar.ts: högern som den väntar på kortet (R.vantar), där
  // givens högerhand är när den först är filmens, och vänstern redo vid skon (L.vidSkon), där lyftet har den)
  // (i ankaret pekar högern som lyftets hand: vridningen längs relingen hör till given, där armbågen går ut med den)
  const stalld = (h: Hand, s: Sida, namn: string): Hand => { const st0 = stallning(s, namn, dealer), st = st0.hand ? {...st0, hand: {...st0.hand, langsRelingen: 0}} : st0; return {a: riktad(h.a, st, s === 'R' ? -1 : 1), w: h.w, S: formAv(h.S, st)}; };
  const fR = ut.frames[ut.bryggor.R.t1].R, hR0 = stalld(hand(fR.p, 1, fR.w), 'R', 'vantar'), hR1 = flyttHand(hR0, [0, Math.max(0, -overFilten(hR0)), 0]), hL = stalld(hand(f.L.p, -1, f.L.w), 'L', 'vidSkon');
  // (en kropp med kortare armar når inte dit dealerns hand väntar: högern väntar då närmare kroppen, flyttad längs filten mot
  // axeln så långt som behövs för en böjd armbåge, som i vilan (ankaret). Vänstern är vid skon och står kvar: dit lutar bålen)
  const narR = doll.upperArm + doll.forearm - REN.naturlig, motR = flat(sub(S[0], hR1.w)); let hR = hR1, flyttR = 0;
  while (length(sub(hR.w, S[0])) > narR && flyttR < 0.2) { hR = flyttHand(hR, mul(motR, 0.002)); flyttR += 0.002; }
  const eR = armbageSvang(S[0], hR.w, armbageVinkel(S[0], hR, fR.e, doll, kant, bal0), doll), eL = armbageSvang(S[1], hL.w, armbageVinkel(S[1], hL, f.L.e, doll, kant, bal0), doll);
  const kantF = kantForr(doll), armbageForr = {R: r4(armbageSvang(S[0], hR.w, armbageVinkelForr(S[0], hR, fR.e, doll, kantF, bal0), doll)), L: r4(armbageSvang(S[1], hL.w, armbageVinkelForr(S[1], hL, f.L.e, doll, kantF, bal0), doll))};
  // (huvudets hållning och blicken: dealerns egna i samma ruta, när vänstern är vid skon (domaren 2026-11-27: ankaret ett
  // ögonblick ur dealerns egen giv, inte uppe i kameran): huvudets vinklar (lyftets huvud) och ögonen mot huvudet (ogon))
  const V = ut.L.huvudV[t].map(r1) as Vec3, O = ut.L.ogon[t], k = kortISkon(), hvA = huvudMot(h, V);
  const frame: Frame = {card: {c: r4(k.c), l: r4(k.l), n: r4(k.n), id: 0}, R: {s: r4(S[0]), e: r4(eR), w: r4(hR.w), k: 1, p: punkter(hR).map(r4)}, L: {s: r4(S[1]), e: r4(eL), w: r4(hL.w), k: 1, p: punkter(hL).map(r4)},
    h: r4(h), g: r4(blickAv(h, hvA, O)), hv: r4(hvA), ...(V[2] ? {ht: V[2]} : {}), a: {}};
  // (lyftets axlar där ankaret är taget, så att en giv lägger dealerns hållning på samma sätt som från vilan)
  const axelRef = add(kallansMedel(dealer, zA, fr.head[2], lyftDir).mitt, sub(mitt(S[0], S[1]), mitt(a1.frame.R.s, a1.frame.L.s)));
  const about = `Redo vid skon (A2.3) för dockan ${doll.name} (${namnFor(dealer)}s): ankaret som dockans givar börjar och slutar i. Kroppen och vänsterhanden där dealerns giv till mitten (${rel(lyftFil)}) har dem i rutan ${t}, när vänsterhanden är vid skon och båda händerna är dealerns: framåtlutad, huvudet lätt böjt, vänstern vid skons mynning. Högerhanden en lös knytnäve på filten där givens högerhand är när den först är filmens${flyttR ? `, flyttad ${Math.round(flyttR * 1000)} mm mot axeln för att armen ska nå` : ''}. Huvudet och blicken är dealerns egna i samma ruta: huvudet nick ${V[0]}°, vridning ${V[1]}°, tippning ${V[2]}° från kameran (huvudVinklar), ögonen ${r1(O[0])}° i höjd och ${r1(O[1])}° i sidled från huvudets håll. Kortet i skons front.`;
  return {namn: 'A2.3', about, doll: doll.name, hip: a1.hip, frame, axelRef: r4(axelRef), huvudVinklar: V, armbageForr};
}
/** Ankarena för dockan: vilan, vilan som den var (bara för ankaret vid skon, vilanForr), och (lat) ankaret vid skon. */
const ANKARE = new Map<Doll, {a1: Ankare; forr: Ankare; a23?: Ankare}>();
/**
 * Dockans ankaren (vilan och redo vid skon) för grunddockan och varje persons docka: vilan vår egen (ankaret, med huvudet
 * som ankarets källa GRUND_ANKARE, Danilo, håller det), redo vid skon ur hans giv till mitten, byggd från vilan som den
 * var (`forr`), så att den och givarna står tal för tal.
 */
export function ankaretFor(doll: Doll) {
  const dealer: Kallnamn = GRUND_ANKARE, vantan = `${dealer}-vantan-1`, vantanFil = path.join(lyftDir, `${vantan}.json`);
  if (!ANKARE.has(doll)) ANKARE.set(doll, {a1: ankaret(doll, dealer, lyftDir), forr: vilanForr(doll, dealer, lasLyft(vantanFil), vantan, lyftDir)});
  const a = ANKARE.get(doll)!, vidSkon = () => a.a23 ??= ankaretVidSkon(doll, dealer, a.forr);
  return {doll, dealer, ank: a.a1, forr: a.forr, vidSkon, vantanFil};
}
const AXELREF = new Map<Doll, Map<string, Vec3>>();
/**
 * Ankaret vid skon för en giv av dealern `dealer` (källan) på dockan: dockans eget (samma ställning), och är givens dealer en
 * annan än ankarets (grunddockan: Frasses givar, ankaret Danilos) räknas kroppen från hans egen hållning vid skon, axlarnas
 * läge i hans giv till mitten i rutan där ankaret tas (ankaretVidSkon, axelRef). Så rör sig hans bål från ankaret som hans
 * rörde sig från hans, och inte med skillnaden mellan var de två satt i filmen.
 */
function ankaretVidSkonFor(doll: Doll, dealer: Kallnamn): Ankare {
  const {dealer: egen, forr, vidSkon} = ankaretFor(doll), a23 = vidSkon(); if (dealer === egen) return a23;
  const refs = AXELREF.get(doll) ?? new Map<string, Vec3>(), nyckel = `${dealer}|${lyftDir}`; AXELREF.set(doll, refs);
  if (!refs.has(nyckel)) refs.set(nyckel, ankaretVidSkon(doll, dealer, forr).axelRef!);
  return {...a23, axelRef: refs.get(nyckel)!};
}
/**
 * De korta slingorna genom vilan (VILSLINGOR) för dockan, i mappen `ut`: lyft-<docka>-vila-<källa>-<n>, var och en från
 * vilan till vilan. Svaret är det samlingen säger om dem (fältet vila): slingorna, ordningen de spelas i (VILORDNING, som
 * namnen editorns ?sekvens= och titta.ts --sekvens tar) och regeln i ord.
 */
function korSlingor(doll: Doll, ut = utDir) {
  const namn = doll.name, {ank} = ankaretFor(doll), ankFil = path.join(ut, `ankare-vila-${namn}.json`), tabell = path.join(CASINO, 'standarden/table-live.ts'), slingor: {rorelse: string; kalla: string; marke: string; lyft: string; lyftetsRutor: [number, number]; rutor: number; sekunder: number; kallans: string; vartEget: string}[] = [];
  for (const v of VILSLINGOR) { const lyftFil = path.join(lyftDir, `${v.lyft}.json`), lyft = slingansLyft(lasLyft(lyftFil), v.rutor[0], v.rutor[1]), dealer = lyft.dealer, stilFil = stilFor(lyft), L = last(lyft, dollFrame(doll).shoulders[0][2]);
    const ut0 = siktat({doll, dealer, stilFil, lyft, ank, minen: minen(L, stilFil), dir: lyftDir, slinga: {egen: v.egen}}), N = ut0.frames.length, k = ut0.kvitto, rorelse = `lyft-${namn}-vila-${v.kalla}-${v.nr}`, fil = path.join(ut, `${rorelse}.json`);
    skriv(fil, {fps: FPS, frameCount: N, ankare: {borjan: ank.namn, slut: ank.namn}, hip: ank.hip, doll: namn, marke: {kalla: namnFor(dealer)},
      about: `Dockan ${namn} i vilan, en kort slinga (${(N / FPS).toFixed(1)} s) som börjar och slutar exakt i vilan (${rel(ankFil)}): ett stycke ur ${namnFor(dealer)}s väntan i livebordets film (${rel(lyftFil)}, lyftets rutor ${v.rutor[0]}–${v.rutor[1]}, filmens sekunder ${lyft.film_seconds.join('–')}). Källans: ${v.kallans}; huvudet, blicken, minen, axlarna, armbågarna och handledens rörelse tvärs synlinjen längs filten räknas från styckets första ruta, med den raka driften till den sista borttagen. Vårt eget: ${v.egetOrd}. Spelas i den ordning samlingen säger (vila.ordning).`,
      made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: rel(lyftFil), liftFrom: v.rutor[0], doll: namn, from: rel(ankFil), to: rel(ankFil), sources: {[rel(lyftFil)]: sha(lyftFil), 'standarden/table-live.ts': sha(tabell)},
        kalla: {dealer, slag: 'dealerns väntan, ett stycke som en slinga', lyft: rel(lyftFil), lyftetsRutor: v.rutor, filmensSekunder: lyft.film_seconds},
        times: null, liftFrames: 'rörelsens ruta t är lyftets ruta liftFrom + t, med den raka driften från styckets första till dess sista ruta borttagen (slingansLyft)', faser: ut0.faser, egen: ut0.egen, hand: ut0.handen, filter: FILTER, hands: ut0.hander,
        slinga: {kallans: v.kallans, vartEget: v.egetOrd, gester: v.egen, toning: SLINGA, underarmenRattadUrRullen: ut0.urRullen}, chosen: k},
      frames: ut0.frames});
    console.log(`${rorelse}.json: ${N} rutor (${(N / FPS).toFixed(2)} s) ur ${v.lyft} ruta ${v.rutor[0]}–${v.rutor[1]}; handleden högst ${k.handledMest.R.toFixed(0)}/${k.handledMest.L.toFixed(0)}°, underarmen rättad ur rullen i ${ut0.urRullen.R}/${ut0.urRullen.L} rutor`);
    slingor.push({rorelse, kalla: v.kalla, marke: namnFor(dealer), lyft: rel(lyftFil), lyftetsRutor: v.rutor, rutor: N, sekunder: Math.round(N / FPS * 100) / 100, kallans: v.kallans, vartEget: v.egetOrd}); }
  return {slingor, forval: `lyft-${namn}-vila-${VILORDNING[0]}`, ordning: VILORDNING.map(x => `vila-${x}`),
    regel: 'De korta slingorna genom vilan spelas i den skrivna ordningen, ett varv på tolv som börjar om: varje slinga två gånger per varv, källorna turas om, ingen slinga följer på sig själv och ingen kommer tillbaka förrän minst tre andra har spelats. Den som spelar vilan fortsätter varvet där den slutade; ingen slump. Varje slinga börjar och slutar i vilan (A1), så en giv kan börja efter vilken som helst av dem.'};
}
/** Lyftet `lyftFil` på dockan (grunddockan om ingen ges), som körningen nedan gör men utan att skriva något: en giv från ankaret vid skon, en väntan från vilan. Rörelsen räknas i lyftets stil (dealerns). */
export function pa(lyftFil: string, doll: Doll = GRUND) {
  const lyft = lasLyft(lyftFil), {ank: a1} = ankaretFor(doll), dealer = lyft.dealer, stilFil = stilFor(lyft), L = last(lyft, dollFrame(doll).shoulders[0][2]);
  return siktat({doll, dealer, stilFil, lyft, ank: lyft.leavesShoe !== undefined ? ankaretVidSkonFor(doll, dealer) : a1, minen: minen(L, stilFil), dir: lyftDir});
}
/**
 * En väntan (lyftet `lyftFil`, dealern `kallan`) på dockan, i mappen `ut`: från vilan till vilan. Rörelsen heter efter
 * dealern, lyft-<docka>-vantan-<dealer>-<n>, och säger sin källa (made.kalla, marke.kalla); vilan skrivs av korSamling.
 * Rörelsen räknas i lyftets stil: dealerns axlar och huvud kring hans eget medel, lagda på dockans vila.
 */
function kor(lyftFil: string, doll: Doll, kallan: Kallan, ut = utDir) {
  const lyft = lasLyft(lyftFil), namn = doll.name, {ank} = ankaretFor(doll), dealer = lyft.dealer;
  const stilFil = las<Stil>(path.join(CASINO, `live-bj/data/stil-${dealer}.json`)), L = last(lyft, dollFrame(doll).shoulders[0][2]);
  const ut0 = siktat({doll, dealer, stilFil, lyft, ank, minen: minen(L, stilFil), dir: lyftDir});
  const nr = /vantan-(\d)/.exec(lyftFil)![1], fil = path.join(ut, `lyft-${namn}-vantan-${kallan.dealer}-${nr}.json`), ankFil = path.join(ut, `ankare-vila-${namn}.json`), k = ut0.kvitto, N = ut0.frames.length;
  const about = `Dockan ${namn} väntar, lyftat ur livebordets film (${rel(lyftFil)}, filmens sekunder ${lyft.film_seconds.join('–')}; där har dealern vänsterhanden vid "${lyft.left_at}" och högerhanden vid "${lyft.right_at}"): ${kallan.namn}s väntan. Dockan är i sin vila (${rel(ankFil)}) med händerna liggande på filten: handlederna följer hans små rörelser tvärs synlinjen (högst ${Math.round(VANTAN.handled * 1000)} mm från vilan), fingrarna lyfter lite då och då (vårt eget), axlarna och armbågarna följer lyftets små rörelser (jämnade lugnt), och huvudet, blicken och minen är hans. Börjar och slutar exakt i vilan.`;
  // (ankaret i början och slutet, med rörelseschemats namn (dockan/rorelsekatalog.json): en väntan vilan, A1)
  skriv(fil, {fps: FPS, frameCount: N, ankare: {borjan: ank.namn, slut: ank.namn}, hip: ank.hip, doll: namn, marke: {kalla: kallan.namn}, about,
    made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: rel(lyftFil), liftFrom: 0, doll: namn, from: rel(ankFil), to: rel(ankFil), sources: {[rel(lyftFil)]: sha(lyftFil), 'standarden/table-live.ts': sha(path.join(CASINO, 'standarden/table-live.ts'))},
      kalla: {dealer, slag: 'dealerns väntan', lyft: rel(lyftFil), filmensSekunder: lyft.film_seconds},
      times: null, liftFrames: 'rörelsens ruta t är lyftets ruta t (efter lyftets sista ruta: dess sista)', faser: ut0.faser, egen: ut0.egen, hand: ut0.handen, filter: FILTER, hands: ut0.hander,
      vantan: {kallans: 'handledens rörelse tvärs synlinjen och längs filten, mot sin egen median i väntan; axlarnas och armbågarnas små rörelser; huvudet, blicken och minen', vartEget: 'vilan (ankaret) och fingrarnas lyftningar kring den', tal: VANTAN, underarmenRattadUrRullen: ut0.urRullen}, chosen: k},
    frames: ut0.frames});
  console.log(`${path.basename(fil)}: ${N} rutor (lyftet ${lyft.frames.length}); ur filten ${k.ur.R}/${k.ur.L} mm, ur kortet ${k.kortetUr.R}/${k.kortetUr.L} mm, bålen högst ${k.lutGrader.toFixed(1)}°, handleden högst ${k.handledMest.R.toFixed(0)}/${k.handledMest.L.toFixed(0)}°, når inte ${k.nadde.R}/${k.nadde.L}; underarmen rättad ur rullen i ${ut0.urRullen.R}/${ut0.urRullen.L} rutor`);
  return {fil, N};
}
const FILTER = `handlederna, händernas vinkel, axlarna och huvudet: Butterworth 2:a ordningen framåt och bakåt (nollfas), ${LUGN.lag} Hz där handen är stilla och ${LUGN.hog} Hz där den rör sig (lugna)`;

/** En giv i filmen som en annan giv kan göras ur: lyftet från skon, var den riktiga dealerns kort låg, och den kortplats på hans plats (kort 1 eller 2) det låg närmast. */
type Kallgiv = {fil: string; lyft: Lyft & {fran: number}; kort: Kort | null; egen: string | null; franEgenMm: number};
const KORT_I = new Map<string, Kallgiv[]>();
function givarnaI(dealer: Kallnamn, zA: number): Kallgiv[] {
  const nyckel = `${lyftDir}|${dealer}|${zA}`; if (KORT_I.has(nyckel)) return KORT_I.get(nyckel)!;
  const ut = readdirSync(lyftDir).filter(f => f.startsWith(`${dealer}-`) && f.endsWith('.json')).sort().flatMap(f => { const fil = path.join(lyftDir, f), lyft0 = lasLyft(fil); if (lyft0.leavesShoe === undefined) return [];
    const lyft = franSkon(lyft0, zA), kort = kortetIFilmen(lyft), seat = /seat (\d)/.exec(lyft.to ?? '')?.[1];
    const egna = KORTPLATSER.filter(id => id.startsWith(`P${seat}.`)).map(id => ({id, mm: kort ? Math.hypot(LIVE.cards[id].at[0] - kort.c[0], LIVE.cards[id].at[2] - kort.c[2]) * 1000 : Infinity})).sort((a, b) => a.mm - b.mm);
    return [{fil, lyft, kort, egen: egna[0] && Number.isFinite(egna[0].mm) ? egna[0].id : null, franEgenMm: egna[0] ? Math.round(egna[0].mm) : NaN}]; });
  KORT_I.set(nyckel, ut); return ut;
}
const mmMellan = (a: Vec3, b: Vec3) => Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) * 1000);
/**
 * Källan till given till kortplatsen `id`: dealerns egen giv dit (den giv vars kort låg närmast just den kortplatsen), annars
 * den giv vars egen kortplats ligger närmast: avståndet mellan kortplatserna, plus hur långt den givens kort låg från sin
 * egen kortplats (så att en giv som själv lade kortet rätt går före en lika nära som inte gjorde det). Lika långt: den giv
 * som kom först i filmen, så att ordningen hänger på lägena och tiden och aldrig på lyftens filnamn.
 */
function kallorFor(kallor: Kallgiv[], id: string): {kalla: Kallgiv; egen: boolean}[] {
  const at = LIVE.cards[id].at, med = kallor.filter(k => k.kort && k.egen), forst = (a: Kallgiv, b: Kallgiv) => a.lyft.film_seconds[0] - b.lyft.film_seconds[0];
  const egna = med.filter(k => k.egen === id).sort((a, b) => mmMellan(a.kort!.c, at) - mmMellan(b.kort!.c, at) || forst(a, b));
  const varde = (k: Kallgiv) => mmMellan(LIVE.cards[k.egen!].at, at) + k.franEgenMm, nara = med.filter(k => k.egen !== id).sort((a, b) => varde(a) - varde(b) || forst(a, b));
  if (!med.length) throw Error(`Ingen giv i filmen att göra given till ${id} ur.`);
  return [...egna.map(kalla => ({kalla, egen: true})), ...nara.map(kalla => ({kalla, egen: false}))];
}
/** Hur långt kortet som mest glider på en ruta på filten innan det ligger (meter): en giv där handen inte lägger kortet utan det glider dit (ett lyft med fel djup) är ingen källa. */
const KORT_GLIDER = 0.03;
const kortetGlider = (B: Byggd) => { const t = B.tider!; let mest = 0; for (let x = t.plan + 1; x <= t.ligger; x++) mest = Math.max(mest, Math.hypot(B.frames[x].card.c[0] - B.frames[x - 1].card.c[0], B.frames[x].card.c[2] - B.frames[x - 1].card.c[2])); return mest; };
/** Var given lägger kortet: där den riktiga dealerns kort låg om det ligger på kortplatsen (PA_PLATSEN), annars kortplatsen. */
function malFor(k: Kallgiv, id: string): Mal {
  const p = LIVE.cards[id], kort = k.egen === id ? k.kort : null;
  if (kort && Math.hypot(kort.c[0] - p.at[0], kort.c[2] - p.at[2]) <= PA_PLATSEN.m && vinkelMellan(kortVinkel(kort.l), p.turn) <= PA_PLATSEN.grader) return {plats: id, kort, kalla: 'lyftet'};
  return {plats: id, kort: kortPaPlats(id), kalla: 'platsen'};
}
/** Ett lyft riktat om till kortplatsen `tillId` (riktaOm), för lyft-kolla.ts: lyftet ur filen, från skon (franSkon), med kortet där den riktiga dealerns låg. */
export function riktatLyft(lyftFil: string, tillId: string, zA: number) {
  const lyft = franSkon(lasLyft(lyftFil), zA), kort = kortetIFilmen(lyft); if (!kort) throw Error(`${rel(lyftFil)}: lyftet ser aldrig kortet ligga.`);
  return riktaOm(lyft, kort, tillId, zA);
}

/** Tiderna i en del av en rörelse (rutorna a–b), och vilka faser och egna rutor som hör dit. */
const delAv = (faser: Record<Sida, Fas[]>, egen: Record<Sida, [number, number] | null>, handen: {R: string; L: string}, frames: Frame[], a: number, b: number) => ({
  faser: Object.fromEntries((['R', 'L'] as Sida[]).map(s => [s, faser[s].filter(x => x.till > a && x.fran < b).map(x => ({...x, fran: Math.max(x.fran, a) - a, till: Math.min(x.till, b) - a}))])) as Record<Sida, Fas[]>,
  egen: Object.fromEntries((['R', 'L'] as Sida[]).map(s => { const e = egen[s]; return [s, e && e[1] > a && e[0] < b ? [Math.max(e[0], a) - a, Math.min(e[1], b) - a] : null]; })),
  hand: {R: handen.R.slice(a, b + 1), L: handen.L.slice(a, b + 1)}, frames: frames.slice(a, b + 1)});

/**
 * Dealerns (`kallan`) alla givar på dockan (rörelseschemat: SKON-TILL-BYTET och GIV-FRAN-BYTET, och hela given), i mappen
 * `ut`: skon till bytet ur hans giv till mitten, handbytet, och för varje kortplats (KORTPLATSER) bytet till platsen och hela
 * given, ur hans lyft och i hans stil, från dockans eget ankare vid skon (ankaretVidSkonFor). Filerna har hans namn sist
 * (lyft-<docka>-p4-<dealer>, ankare-byte-<docka>-<dealer>) och säger sin källa (made.kalla: dealern, äkta eller
 * omriktad från vilken kortplats; marke.kalla: texten som syns); ankaret vid skon skrivs av korSamling. Svaret är varianterna,
 * för samlingen. `radkort` är de av radens senare kort (RADKORT) som den här dealern är källa till: de får bara bytet till
 * platsen, inte hela given.
 */
function korGivar(doll: Doll, kallan: Kallan, ut = utDir, radkort: string[] = []) {
  const namn = doll.name, {vantanFil} = ankaretFor(doll), dealer = kallan.dealer, ank = ankaretVidSkonFor(doll, dealer), zA = dollFrame(doll).shoulders[0][2], stilFil = las<Stil>(path.join(CASINO, `live-bj/data/stil-${dealer}.json`));
  const sfx = `-${kallan.dealer}`, varianter: Variant[] = [], rader: Variant[] = [];
  const svansar: Svans[] = [];
  const ankFil = path.join(ut, `ankare-skon-${namn}.json`), bytFil = path.join(ut, `ankare-byte-${namn}${sfx}.json`), forsta = path.join(ut, `lyft-${namn}-till-bytet${sfx}.json`), mittFil = path.join(lyftDir, MITTEN[dealer]);
  const tabell = path.join(CASINO, 'standarden/table-live.ts'), kallor = givarnaI(dealer, zA), mitt = kallor.find(k => k.fil === mittFil)!;
  const byggPa = (lyft: Lyft, mal: Mal, tillBytet = false) => siktat({doll, dealer, stilFil, lyft, ank, minen: minen(last(lyft, zA), stilFil), dir: lyftDir, mal, tillBytet});
  // SKON TILL BYTET: stilens giv till mitten fram till bytet, med vänsterns väg ur ankaret mjuk (vanstersStart)
  const malA = malFor(mitt, mitt.egen!), A = byggPa(mitt.lyft, malA, true), tA = A.tider!, m = tA.meet, T1 = Math.max(2, Math.min(tA.pull - 3, Math.max(A.bryggor.L.t1, 10)));
  vanstersStart(A.frames, T1, doll); armbagarnaJamnt(A.frames, ank.hip, doll, {sidor: ['L']});
  const handA = {R: A.handen.R, L: `v${'b'.repeat(T1 - 1)}${A.handen.L.slice(T1)}`};
  const faserA = {R: A.faser.R, L: [{fran: 0, till: T1, vad: 'ur ankaret vid skon in i lyftet', kalla: 'brygga' as const}, ...A.faser.L.filter(x => x.till > T1).map(x => ({...x, fran: Math.max(x.fran, T1)}))]};
  const f1 = delAv(faserA, A.egen, handA, A.frames, 0, m), fA = A.frames[m];
  const kallaA = {[rel(mittFil)]: sha(mittFil), [rel(vantanFil)]: sha(vantanFil), 'standarden/table-live.ts': sha(tabell)};
  // (källan i varje fil, dealern och hans lyft)
  const kallaHalva = {kalla: {dealer, slag: 'dealerns giv till mitten fram till bytet', lyft: rel(mittFil), filmensSekunder: mitt.lyft.film_seconds}};
  skriv(bytFil, {namn: 'A2M', about: `Handbytet (A2M) för dockan ${namn} (${kallan.namn}s): ankaret där skon till bytet slutar och bytet till varje plats börjar. Givens ruta ${m} i ${rel(mittFil)} (${rel(forsta)}, sista rutan): kortet på kant mellan händerna, vänstern på dess övre kortsida och högerns tumme nära dess nedre; kroppen, huvudet och blicken som dealerns i samma ruta. Samma ställning vart kortet än ska. Ett ankare i rörelse och ett per dealer: skon till bytet och bytet till platsen paras bara med samma dealers (${path.basename(forsta, '.json')} och lyft-${namn}-bytet-p<plats>${sfx}).`,
    doll: namn, hip: ank.hip, frame: fA, made: {tool: 'dockan/verktyg/lyft-till-docka.ts', give: rel(mittFil), frame: m, sources: kallaA, ...kallaHalva}});
  skriv(forsta, {fps: FPS, frameCount: m + 1, ankare: {borjan: 'A2.3', slut: 'A2M'}, leavesShoe: tA.leaves, hip: ank.hip, doll: namn, marke: {kalla: kallan.namn},
    about: `Dockan ${namn} drar ett kort ur skon och för det till handbytet: från ankaret vid skon (A2.3, ${rel(ankFil)}) till handbytet (A2M, ${rel(bytFil)}). ${kallan.namn}s giv till mitten (${rel(mittFil)}, filmens sekunder ${mitt.lyft.film_seconds.join('–')}) fram till rutan där kortet byter hand, lyft ruta för ruta: samma för alla platser. Vänstern går ur ankaret in i lyftet på ${T1} rutor. Nästa klipp är bytet till platsen (lyft-${namn}-bytet-p<plats>${sfx}).`,
    made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: rel(mittFil), liftFrom: mitt.lyft.fran, doll: namn, from: rel(ankFil), to: rel(bytFil), sources: kallaA, ...kallaHalva, times: null, liftFrames: 'rörelsens ruta t är lyftets ruta liftFrom + t', faser: f1.faser, egen: f1.egen, hand: f1.hand, filter: FILTER, hands: A.hander}, frames: f1.frames});
  console.log(`${path.basename(forsta)}: ${m + 1} rutor (bytet i givens ruta ${m}, vänstern in ur ankaret på ${T1} rutor); ${path.basename(bytFil)}`);
  // BYTET TILL VARJE KORTPLATS, och hela given
  for (const id of [...KORTPLATSER, ...radkort]) {
    const medHela = !radkort.includes(id);
    // (källorna i ordning: dealerns egen giv dit, sedan den närmaste; en där kortet glider på filten i stället för att läggas väljs bort)
    const bortvalda: {lyft: string; varfor: string}[] = [];
    const valt = (() => { const lista = kallorFor(kallor, id); for (const [i, {kalla, egen}] of lista.entries()) { const mal = malFor(kalla, id), riktad = mal.kalla === 'platsen' ? riktaOm(kalla.lyft, kalla.kort!, id, zA) : null;
      const B = kalla === mitt && mal.kalla === 'lyftet' && id === malA.plats ? A : byggPa(riktad ?? kalla.lyft, mal), glider = kortetGlider(B);
      if (glider <= KORT_GLIDER || i === lista.length - 1) return {kalla, egen, mal, riktad, B};
      bortvalda.push({lyft: rel(kalla.fil), varfor: `kortet glider ${Math.round(glider * 1000)} mm på en ruta på filten innan det ligger: handen lägger det inte (lyftets djup)`}); } throw Error('ingen källa'); })();
    const {kalla, egen, mal, riktad, B} = valt, tB = B.tider!, H = franBytet(A.frames, m, B, ank, doll, dealer), n = H.frames.length, namnet = givNamn(id);
    // (LYFT_KALLOR=1: källans hela giv som den byggs, för att pröva den för sig med lyft-kolla.ts; bara till en provmapp)
    if (process.env.LYFT_KALLOR && ut !== DATA) skriv(path.join(ut, `lyft-${namn}-kalla-${namnet}.json`), {fps: FPS, frameCount: B.frames.length, ankare: {borjan: 'A2.3', slut: 'A2.3'}, leavesShoe: tB.leaves, rests: tB.ligger, hip: ank.hip, doll: namn, to: [id],
      made: {lift: rel(kalla.fil), liftFrom: riktad ? 0 : kalla.lyft.fran, ...(riktad ? {riktadOm: {till: id}} : {}), from: rel(ankFil), to: rel(ankFil), times: tB, hand: B.handen, chosen: {landning: B.kvitto.landning, andpunktMm: B.kvitto.andpunktMm}}, frames: B.frames});
    const andra = path.join(ut, `lyft-${namn}-bytet-${namnet}${sfx}.json`), hela = path.join(ut, `lyft-${namn}-${namnet}${sfx}.json`), k = B.kvitto, l = k.landning!;
    const kallFil = rel(kalla.fil), fran = riktad ? tB.meet : kalla.lyft.fran + tB.meet;
    // (lyftets ruta för varje ruta i rörelsen, i lyftfilens egen räkning: skon till bytet ur stilens giv till mitten, bytet
    // till platsen ur källans giv; en riktad del ur rutan i lyftet den är riktad ur, med bråk där tiden är sträckt. Spegla
    // ställer filmen efter dem)
    const r2 = (x: number) => Math.round(x * 100) / 100;
    const rutorA = Array.from({length: m + 1}, (_, t) => mitt.lyft.fran + t), rutorH = Array.from({length: n}, (_, j) => r2(kalla.lyft.fran + (riktad ? riktad.kallRuta(tB.meet + j) : tB.meet + j)));
    const LYFTETS_RUTOR = 'lyftetsRutor: lyftfilens ruta för varje ruta i delen (för en riktad del rutan i lyftet den är riktad ur, med bråk där tiden är sträckt)';
    // (dealern, och om given är hans egen dit, äkta, eller hans giv till en annan kortplats riktad om; marke.kalla är texten som syns)
    const markeKalla = egen ? kallan.namn : `${kallan.namn}, omriktad från ${kortplatsOrd(kalla.egen!)}`, marke = {hander: 'tva', vands: 'pa-vagen', satts: 'plant', kalla: markeKalla};
    const kallaFor = {dealer, akta: egen, riktadFran: egen ? null : kalla.egen, slag: egen ? 'filmens egen giv till kortplatsen' : `riktad om från ${kalla.egen}`, lyft: kallFil, filmensSekunder: kalla.lyft.film_seconds, kortetIFilmen: kalla.kort ? {c: r4(kalla.kort.c), vinkel: r1(kortVinkel(kalla.kort.l)), kortplats: kalla.egen, franKortplatsenMm: kalla.franEgenMm} : null,
      landningFlyttadMm: kalla.kort ? mmMellan(kalla.kort.c, mal.kort.c) : null, mal: mal.kalla === 'lyftet' ? 'där den riktiga dealerns kort låg (på kortplatsen)' : 'kortplatsen', ...(riktad ? {riktadOm: riktad.riktadOm} : {}),
      franBytet: {rutor: H.K, flyttMm: H.flyttMm, delarMm: H.delarMm}, vanstern: {tillSkon: H.TL}, ...(bortvalda.length ? {bortvalda} : {})};
    const sources = {[kallFil]: sha(kalla.fil), [rel(mittFil)]: sha(mittFil), [rel(vantanFil)]: sha(vantanFil), 'standarden/table-live.ts': sha(tabell)};
    const om = egen ? `dealerns egen giv dit i filmen (${kallFil}, filmens sekunder ${kalla.lyft.film_seconds.join('–')}; hans kort låg ${kalla.franEgenMm} mm från ${id})` : `dealerns giv till ${kalla.egen} i filmen (${kallFil}, filmens sekunder ${kalla.lyft.film_seconds.join('–')}), riktad om: kortet läggs ${riktad!.riktadOm.flyttMm} mm från där hans låg, handen vriden ${riktad!.riktadOm.vridGrader}° med kortets långsida, huvudet ${riktad!.riktadOm.huvudGrader}° mot platsen, och tiden från bytet till att kortet ligger ${riktad!.riktadOm.tid} gånger hans`;
    const lagt = `Kortet ligger ${l.franPlatsenMm} mm och ${l.vinkelMotPlatsen}° från kortplatsen ${id}`;
    skriv(andra, {fps: FPS, frameCount: n, ankare: {borjan: 'A2M', slut: 'A2.3'}, leavesShoe: 0, edge: [H.tider.vandFran, H.tider.plan], folds: H.tider.plan, rests: H.tider.ligger, hip: ank.hip, doll: namn, to: [id], marke,
      about: `Dockan ${namn} tar kortet i handbytet och lägger det på ${id}, och går hem till skon: från handbytet (A2M, ${rel(bytFil)}) till ankaret vid skon (A2.3, ${rel(ankFil)}). Högern, kortet och kroppen är ${kallan.namn}s: ${om}, från rutan där kortet byter hand${H.K ? `, med bytets ställning tonad in i hans på ${H.K} rutor` : ''}. Vänstern går tillbaka till skon på ${H.TL} rutor och ligger där. ${lagt}. Skon till bytet (${rel(forsta)}) går före.`,
      made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: kallFil, liftFrom: fran, ...(riktad ? {riktadOm: {till: id}} : {}), doll: namn, from: rel(bytFil), to: rel(ankFil), sources, kalla: kallaFor, times: null,
        liftFrames: `${riktad ? 'rörelsens ruta t är det riktade lyftets ruta liftFrom + t (lyft-till-docka.ts riktatLyft)' : 'rörelsens ruta t är lyftets ruta liftFrom + t'}; ${LYFTETS_RUTOR}`, lyftetsRutor: rutorH, faser: H.faser, egen: {R: [0, H.tider.vila], L: null}, hand: H.hand, filter: FILTER, hands: B.hander, chosen: {landning: l, andpunktMm: k.andpunktMm}},
      frames: H.frames});
    // hela given: skon till bytet och bytet till platsen efter varandra, bytets ruta en gång (inte för radens senare kort,
    // som bara har bytet till platsen)
    const frames = [...A.frames.slice(0, m + 1), ...H.frames.slice(1)], N = frames.length, s = (x: number) => m + x;
    const times = {n: N, resa: tA.resa, arrive: tA.arrive, pull: tA.pull, leaves: tA.leaves, narmast: tA.narmast, meet: m, vandFran: s(H.tider.vandFran), plan: s(H.tider.plan), framsidan: s(H.tider.framsidan), ligger: s(H.tider.ligger), rests: s(tB.rests - tB.meet), vila: s(H.tider.vila), avstandVidBytet: tA.avstandVidBytet};
    const faser = {R: [...f1.faser.R, ...H.faser.R.map(x => ({...x, fran: s(x.fran), till: s(x.till)}))], L: [...f1.faser.L, ...H.faser.L.map(x => ({...x, fran: s(x.fran), till: s(x.till)}))]};
    if (medHela) skriv(hela, {fps: FPS, frameCount: N, ankare: {borjan: 'A2.3', slut: 'A2.3'}, leavesShoe: tA.leaves, edge: [times.vandFran, times.plan], folds: times.plan, rests: times.ligger, hip: ank.hip, doll: namn, to: [id], marke,
      about: `Dockan ${namn} ger ett kort till ${id} som ${markeKalla}: skon till bytet (${rel(forsta)}, ruta 0–${m}) och bytet till platsen (${rel(andra)}, ruta ${m}–${N - 1}) efter varandra, ruta för ruta, från ankaret vid skon (A2.3, ${rel(ankFil)}) och tillbaka dit. Fram till bytet ${kallan.namn}s giv till mitten lyft ur filmen (${rel(mittFil)}); därefter ${om}. ${lagt}. Vänstern går efter bytet tillbaka till skon och ligger där medan högern lägger kortet och går hem.`,
      made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: rel(mittFil), liftFrom: mitt.lyft.fran, doll: namn, from: rel(ankFil), to: rel(ankFil), sources, kalla: kallaFor,
        delar: [{lift: rel(mittFil), liftFrom: mitt.lyft.fran, rutor: [0, m], lyftetsRutor: rutorA}, {lift: kallFil, liftFrom: fran, ...(riktad ? {riktadOm: {till: id}} : {}), rutor: [m, N - 1], lyftetsRutor: rutorH}],
        times, liftFrames: `delar: rörelsens rutor i varje del är dess lyfts ruta liftFrom och framåt; ${LYFTETS_RUTOR}`, faser, egen: {R: [f1.egen.R?.[0] ?? 0, s(H.tider.vila)], L: f1.egen.L}, hand: {R: f1.hand.R + H.hand.R.slice(1), L: f1.hand.L + H.hand.L.slice(1)}, filter: FILTER, hands: B.hander, chosen: {...k, landning: l}},
      frames});
    // (svansarna bredvid given, som egna filer: källans vridning hem och direkt till nästa kort; korSvansar)
    if (medHela) svansar.push(korSvansar({doll, kallan, id, ut, ank, A: A.frames.slice(0, m + 1), pull: tA.pull, leaves: tA.leaves, B, H, hela, andra, forsta, bytFil, ankFil, lyft: kallFil, liftFrom: fran, riktad: !!riktad, marke: markeKalla, kalla: kallaFor, sources, landning: l}));
    console.log(`${path.basename(medHela ? hela : andra)}: ${medHela ? N : n} rutor, ${id} ur ${path.basename(kalla.fil)} (${egen ? 'filmens egen' : `riktad om från ${kalla.egen}`}${riktad ? `, ${riktad.riktadOm.flyttMm} mm, vriden ${riktad.riktadOm.vridGrader}°, tiden ×${riktad.riktadOm.tid}` : ''}); bryggan från bytet ${H.K} rutor (${H.flyttMm} mm), vänstern till skon ${H.TL}; kortet ${l.franPlatsenMm} mm/${l.vinkelMotPlatsen}° från ${id}`);
    (medHela ? varianter : rader).push({kortplats: id, kalla: kallan.dealer, akta: egen, riktadFran: egen ? null : kalla.egen, flyttMm: riktad ? riktad.riktadOm.flyttMm : 0, hela: path.basename(hela, '.json'), bytet: path.basename(andra, '.json'), marke: markeKalla, lyft: kallFil, rutor: medHela ? N : n});
  }
  return {varianter, rader, svansar, tillBytet: path.basename(forsta, '.json'), byte: path.basename(bytFil, '.json')};
}

/**
 * Hur många grader per ruta en hand i medel högst vrids på vägen mellan vilan och skon (overgang): i vilan pekar händerna
 * rakt fram och vid skon pekar högern längs kanten, 72° ifrån. På handledens 17 rutor vreds den 4 grader per ruta och
 * pekfingertoppen for 23 mm per ruta mot handleden (lyft-kolla.ts fällde det som darr, och ännu med 3 grader och 24 rutor
 * på vägen till skon); med 2,6 tar högern 28 rutor på sig.
 */
const HAND_VRID = 2.6;
/**
 * Vägen mellan vilan (A1) och ankaret vid skon (A2.3), åt något håll: VÅRT EGET, en mjuk rörelse mellan ankarena (filmen har
 * inget lyft av den). Till skon: blicken och huvudet går ned mot skon först, kroppen lutar sig fram och vänstern går till
 * skon. Hem: vänstern går hem från skon, och först när händerna är hemma reser sig kroppen och huvudet mot kameran, på
 * KROPP_HEM rutor (domaren 2026-11-27: minst en halv sekund, och först när händerna är hemma). Händerna går i bryggans
 * mjuka väg, i stilens fart; armbågarna som i en giv.
 */
export function overgang(doll: Doll, fran: Ankare, till: Ankare, hem: boolean) {
  const A = fran.frame, B = till.frame, fr = dollFrame(doll);
  const hand = (l: Limb, sign: number): Hand => ({a: axesOf(l.p, sign), w: l.w, S: local(l.p, axesOf(l.p, sign))});
  // (takten är grunddockans för varje kropp: tiderna räknas på hennes ankaren, så att en persons docka, vars vila ligger
  // efter hennes axlar, får lika många rutor och samma takt som grunddockan)
  const tid = doll === GRUND ? {A, B} : (() => { const g = ankaretFor(GRUND), a1 = g.ank.frame, a23 = g.vidSkon().frame; return hem ? {A: a23, B: a1} : {A: a1, B: a23}; })();
  const T = Math.max(...SIDOR.map(([s]) => bryggTid(length(sub(tid.B[s].w, tid.A[s].w)), 1.0))), start = hem ? 0 : 6, kropp0 = hem ? T + 2 : 0, KT = hem ? KROPP_HEM : Math.max(KROPP_HEM, T + start);
  // (varje hand för sig: på T rutor, handledernas väg i stilens fart, eller så många fler som den behöver för att inte vridas
  // fortare än HAND_VRID. En hand som behöver fler börjar tidigare på vägen till skon och är framme senare på vägen hem;
  // rörelsen blir inte längre för det, och vänstern går till skon och hem i samma takt som förut)
  const Ts = Object.fromEntries(SIDOR.map(([s, sign]) => [s, Math.max(T, Math.ceil(grad(handVridning(hand(tid.A[s], sign).a, hand(tid.B[s], sign).a).v) / HAND_VRID))])) as Record<Sida, number>;
  const starts = Object.fromEntries(SIDOR.map(([s]) => [s, Math.max(0, start + T - Ts[s])])) as Record<Sida, number>;
  const N = Math.max(...SIDOR.map(([s]) => starts[s] + Ts[s]), kropp0 + KT) + 2, frames: Frame[] = [], hv = (f: Frame) => f.hv ?? f.g, mal: Record<Sida, Vec3[]> = {R: [], L: []}, lyft: Record<Sida, number> = {R: 0, L: 0};
  for (let t = 0; t < N; t++) {
    if (t === 0 || t === N - 1) { frames.push(t === 0 ? A : B); mal.R[t] = (t === 0 ? A : B).R.e; mal.L[t] = (t === 0 ? A : B).L.e; continue; }
    const mb = mjuk(clamp01((t - kropp0) / KT)), S: [Vec3, Vec3] = [lerp(A.R.s, B.R.s, mb), lerp(A.L.s, B.L.s, mb)], h = lerp(A.h, B.h, mb);
    const mg = mjuk(clamp01((t - (hem ? kropp0 : 0)) / (hem ? KT : 18))), g = lerp(A.g, B.g, mg), hvt = lerp(hv(A), hv(B), mb);
    const limbs = {} as Record<Sida, Limb>;
    for (const [s, sign] of SIDOR) { const hA = hand(A[s], sign), hB = hand(B[s], sign), u = clamp01((t - starts[s]) / Ts[s]), m = mjuk(u);
      const h0: Hand = {a: between(hA.a, hB.a, m), w: brygga(hA.w, [0, 0, 0], hB.w, [0, 0, 0], Ts[s], t - starts[s]), S: formMellan(hA.S, hB.S, m)}, sh = s === 'R' ? S[0] : S[1];
      // (handen över filten och över rullen vid hans kant hela vägen: det som saknas lyfter den, overBordet)
      const brist = Math.max(0, -overBordet(h0)), h1 = brist > 0 ? flyttHand(h0, [0, brist, 0]) : h0; lyft[s] = Math.max(lyft[s], brist);
      // (armbågen där ankarenas armbågar är i bilden, emellan på vägen; vägen genom rutorna väljs nedan)
      mal[s][t] = lerp(A[s].e, B[s].e, m);
      limbs[s] = {s: r4(sh), e: r4(armbageSvang(sh, h1.w, 0, doll)), w: r4(h1.w), k: 1, p: punkter(h1).map(r4)}; }
    const ht = r1((A.ht ?? 0) + ((B.ht ?? 0) - (A.ht ?? 0)) * mb);
    frames.push({card: {...A.card}, R: limbs.R, L: limbs.L, h: r4(h), g: r4(g), hv: r4(hvt), ...(ht ? {ht} : {}), a: {}});
  }
  const rullen = armbagarnaJamnt(frames, fr.hip, doll, {vila: true, vill: (s, t) => e => franMalet(e, mal[s][t])});
  return {frames, T, Ts, kropp0, KT, rullen, lyft};
}
function korOvergangar(doll: Doll, ut = utDir) {
  const namn = doll.name, {ank: a1, vidSkon, vantanFil} = ankaretFor(doll), a23 = vidSkon();
  for (const [fil, fran, till, hem] of [[`lyft-${namn}-till-skon.json`, a1, a23, false], [`lyft-${namn}-hem.json`, a23, a1, true]] as [string, Ankare, Ankare, boolean][]) {
    const ut0 = overgang(doll, fran, till, hem), N = ut0.frames.length, filA = (a: Ankare) => rel(path.join(ut, a.namn === 'A2.3' ? `ankare-skon-${namn}.json` : `ankare-vila-${namn}.json`));
    const about = hem ? `Dockan ${namn} går från ankaret vid skon (A2.3) hem till vilan (A1): vänstern från skon till vilan på ${ut0.T} rutor, och sedan, när händerna är hemma, reser sig kroppen och huvudet och blicken går till kameran på ${ut0.KT} rutor. Vårt eget: en mjuk rörelse mellan ankarena, inget lyft ur filmen.`
      : `Dockan ${namn} går ur vilan (A1) till ankaret vid skon (A2.3): blicken och huvudet går ned mot skon, kroppen lutar sig fram och vänstern går till skon på ${ut0.T} rutor. Vårt eget: en mjuk rörelse mellan ankarena, inget lyft ur filmen.`;
    skriv(path.join(ut, fil), {fps: FPS, frameCount: N, ankare: {borjan: fran.namn, slut: till.namn}, hip: a1.hip, doll: namn, about,
      made: {tool: 'dockan/verktyg/lyft-till-docka.ts', lift: rel(vantanFil), doll: namn, from: filA(fran), to: filA(till), hand: {R: 'b'.repeat(N), L: 'b'.repeat(N)}, times: null, egen: 'hela rörelsen är vår egen (made.lift är bara stilens väntan, som rycken mäts mot)'}, frames: ut0.frames});
    console.log(`${fil}: ${N} rutor (${fran.namn} till ${till.namn}), händerna på ${ut0.Ts.R}/${ut0.Ts.L} rutor, kroppen ${ut0.kropp0}–${ut0.kropp0 + ut0.KT}; händerna lyfta ur bordet ${Math.round(ut0.lyft.R * 1000)}/${Math.round(ut0.lyft.L * 1000)} mm, underarmen rättad ur rullen i ${ut0.rullen.R}/${ut0.rullen.L} rutor`);
  }
}

// ---- samlingen: en docka, rörelserna från båda dealrarna ----------------------------------------------------------------
// GRUNDDOCKAN (Jakob 2026-11-28: "en enda grunddocka som ... bär alla rörelser, som är plockad från olika dealers. Men då
// måste ju saker och ting kunna 'generaliseras'?"; doll.ts GRUND): en docka som bär varje lyft rörelse ur filmen, från båda
// dealrarna, i en samling där varje rörelse säger varifrån den kommer. Det som generaliseras: händerna, fingrarna, huvudets
// vinklar, blicken och kortet är lyftets, över bordet; bålen är dealerns egen rörelse från hans egen hållning (axlarna mot
// hans medel i en väntan, mot hans hållning vid skon i en giv: ankaretVidSkonFor), lagd på dockans; och varje rörelse börjar
// och slutar exakt i dockans två ankaren, vilan (A1) och redo vid skon (A2.3), båda ur Danilos lyft (GRUND_ANKARE) lagda på
// hennes kropp. Bryggorna i början och slutet går dit, så att en giv, en väntan och vägarna till och från skon kan läggas
// efter varandra fritt mellan källor (lyft-kolla.ts prövar skarvarna). Handbytet (A2M) är ett ankare i rörelse och ett per
// dealer: skon till bytet och bytet till platsen paras inom samma dealers. En persons docka (doll.ts persondocka: grunddockan
// skalad efter personen) får samma samling på samma sätt, på sin egen kropp. Rörelsernas kända fel (vänstern efter bytet,
// kortet som reses lodrätt, omvägen i Frasses givar till de mittersta platserna, väntornas händer) rättas i lyftet eller i
// bygget för alla.
/** Källan samlingens ankaren tas ur: Danilo (Jakobs domar: i vilan ser han in i kameran, vid skon på bordet). */
const GRUND_ANKARE: Kallnamn = 'danilo';
/** En källa i samlingen: en av de riktiga dealrarna i filmen (LIVE.dealer.styles), nyckeln hans lyft heter efter (dealer) och hans namn som det skrivs (namn). */
type Kallan = {dealer: Kallnamn; namn: string};
const stort = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const namnFor = (dealer: Kallnamn) => stort(dealer);
const KALLORNA = (): Kallan[] => (Object.keys(LIVE.dealer.styles) as Kallnamn[]).map(dealer => ({dealer, namn: stort(dealer)}));
/** En kortplats i ord (plats 1 närmast skon): "plats 6", kort 2 "plats 6, kort 2". */
const kortplatsOrd = (id: string) => { const [, p, c] = /^P(\d)\.C(\d)$/.exec(id)!; return `plats ${p}${c === '1' ? '' : `, kort ${c}`}`; };
/** En variant av en giv i samlingen: kortplatsen, dealern, äkta (hans egen giv dit) eller riktad om från en annan kortplats och hur långt, hela given och dess andra halva, och märket som syns. */
type Variant = {kortplats: string; kalla: string; akta: boolean; riktadFran: string | null; flyttMm: number; hela: string; bytet: string; marke: string; lyft: string; rutor: number};
/**
 * STANDARDGIVEN (Jakob 2026-11-30: "Danilos giv [är] standard för den giv som ges idag", till alla platser; Frasses giv är
 * "en variant till Danilos giv"): källan som grunddockans giv bygger på. Hans giv är förvalet för varje kortplats; den
 * andra källans giv finns kvar som variant och väljs med källans namn (p4-frasse, editorns val Danilo eller Frasse,
 * ny_dealer.py --kalla frasse). Bara valet i samlingen (forval) ändrades 2026-11-30: ingen rörelse och ingen av radens
 * kortplatser. Radens senare kort har kvar sin källa (radensKalla).
 */
export const STANDARDGIV: Kallnamn = 'danilo';
/**
 * Kortplatser där standardgiven inte är förvalet, och varför. P7.C1: Danilos giv dit är hans giv till plats 6 riktad om
 * 22 cm, och den vänder kortet lågt över plats 6: i en runda där kortet redan ligger där går ett hörn i det
 * (dockan/tester/editor-sekvens.test.ts, två kort i varandra). Rörelsen är en grundsekvens och rättas inte här; tills
 * den är rättad är Frasses egen giv till plats 7 förvalet där, och Danilos finns som variant.
 */
export const INTE_STANDARD: Record<string, {kalla: Kallnamn; varfor: string}> = {
  'P7.C1': {kalla: 'frasse', varfor: 'Danilos giv dit (riktad om från plats 6) vänder kortet genom ett kort som ligger på plats 6; Frasses egen giv dit tills den är rättad'}};
/**
 * Förvalet för en kortplats: standardgivens variant (STANDARDGIV), äkta eller omriktad, utom där INTE_STANDARD säger en
 * annan källa. Bara där den källan inte har någon giv att göra den ur blir det den andra källans: en äkta före en
 * omriktad, och den som riktas om kortast.
 */
function forvalAv(v: Variant[], id: string, standard: string): {variant: Variant; varfor: string} {
  const hur = (x: Variant) => x.akta ? 'hans egen giv dit i filmen' : `hans giv riktad om från ${x.riktadFran} (${x.flyttMm} mm)`, undantag = INTE_STANDARD[id], annan = undantag && v.find(x => x.kalla === undantag.kalla);
  if (annan) return {variant: annan, varfor: `inte standardgiven: ${stort(annan.kalla)}s, ${hur(annan)}; ${undantag.varfor}`};
  const egen = v.find(x => x.kalla === standard), rang = (x: Variant) => x.akta ? 0 : 1;
  if (egen) return {variant: egen, varfor: `standardgiven: ${stort(standard)}s, ${hur(egen)}`};
  const variant = [...v].sort((a, b) => rang(a) - rang(b) || a.flyttMm - b.flyttMm)[0];
  return {variant, varfor: `${stort(standard)} har ingen giv att göra den ur: ${stort(variant.kalla)}s, ${hur(variant)}`};
}
/**
 * Källan till radens senare kort `id` (RADKORT): dealern vars närmaste giv (kallorFor) riktas om kortast, räknat i hela fem
 * centimeter som förvalet (forvalAv); lika: ankarets dealer. Räknat ur lyften och kortplatserna ensamma, så att varje docka
 * får samma källa.
 */
function radensKalla(id: string, zA: number, ankarDealer: Kallnamn): Kallnamn {
  const flytt = (dealer: Kallnamn) => { const k = kallorFor(givarnaI(dealer, zA), id)[0].kalla; return Math.round(mmMellan(k.kort!.c, LIVE.cards[id].at) / 50); };
  return KALLORNA().map(k => k.dealer).sort((a, b) => flytt(a) - flytt(b) || (a === ankarDealer ? -1 : b === ankarDealer ? 1 : 0))[0];
}
/**
 * Dockans hela samling, i mappen `ut` (förval dockan/rorelser): ankarena (vilan och redo vid skon ur Danilos lyft, gemensamma
 * för alla), för varje dealer väntorna, skon till bytet med handbytet och givarna till varje kortplats (korGivar med källan),
 * vägarna till och från skon, och samlingen (samling-<docka>.json): vad som finns, varifrån det kommer, och förvalet för varje
 * kortplats och väntan. För grunddockan och för varje persons docka, som är grunddockan skalad efter personen: hon får samma
 * samling, räknad på sin egen kropp.
 */
export function korSamling(doll: Doll, ut = utDir) {
  const namn = doll.name, egen = namn === GRUND.name ? 'grunddockans' : `${stort(namn)}s`, {ank: a1, vidSkon, vantanFil, dealer: ankarDealer} = ankaretFor(doll), a23 = vidSkon(), tabell = path.join(CASINO, 'standarden/table-live.ts'), tool = 'dockan/verktyg/lyft-till-docka.ts';
  const kallorna = KALLORNA(), mittFil = path.join(lyftDir, MITTEN[ankarDealer]);
  const vilaFil = path.join(ut, `ankare-vila-${namn}.json`), skonFil = path.join(ut, `ankare-skon-${namn}.json`), sources = (...f: string[]) => Object.fromEntries([...f.map(x => [rel(x), sha(x)]), ['standarden/table-live.ts', sha(tabell)]]);
  // ANKARENA: ett av varje, gemensamma för alla rörelser oavsett källa
  skriv(vilaFil, {namn: a1.namn, about: `${a1.about} Gemensam för alla ${egen} väntor, från vilken källa de än kommer.`, doll: namn, hip: a1.hip, frame: a1.frame,
    made: {tool, vilan: VILAN, kalla: {dealer: ankarDealer, vad: 'bara huvudet: där han brukar hålla det mot axlarna (medel över stilens lyft). Händerna och armarna är vår egen ställning (VILAN, handställningen vilar); blicken mot kameran'}, sources: sources()}});
  skriv(skonFil, {namn: a23.namn, about: `${a23.about} Gemensamt för alla ${egen} givar och vägarna till och från skon, från vilken dealer de än kommer: ${stort(ankarDealer)}s ställning vid skon lagd på ${egen} kropp; en annan dealers giv räknar sin bål från hans egen hållning vid skon.`, doll: namn, hip: a23.hip, frame: a23.frame, axelRef: a23.axelRef, huvudVinklar: a23.huvudVinklar,
    made: {tool, give: rel(mittFil), kalla: {dealer: ankarDealer, lyft: rel(mittFil), vad: 'kroppen, vänstern vid skon, huvudet och blicken som hans i rutan när vänstern är vid skon; högern platt på filten'}, sources: sources(vantanFil)}});
  const vantor: {rorelse: string; kalla: string; marke: string; lyft: string; rutor: number}[] = [], givar: Variant[] = [], radgivar: Variant[] = [], halvor: Record<string, {tillBytet: string; byte: string}> = {};
  // (radens senare kort, kort 3–7: en källa per kort, den vars giv riktas om kortast)
  const zA = dollFrame(doll).shoulders[0][2], radKalla = Object.fromEntries(RADKORT.map(id => [id, radensKalla(id, zA, ankarDealer as Kallnamn)]));
  const svansrader: Svans[] = [];
  for (const k of kallorna) {
    for (const f of LYFTEN()) { const fil = path.join(lyftDir, f), x = lasLyft(fil); if (x.dealer !== k.dealer || x.leavesShoe !== undefined) continue;
      const r = kor(fil, doll, k, ut); vantor.push({rorelse: path.basename(r.fil, '.json'), kalla: k.dealer, marke: k.namn, lyft: rel(fil), rutor: r.N}); }
    const g = korGivar(doll, k, ut, RADKORT.filter(id => radKalla[id] === k.dealer)); givar.push(...g.varianter); radgivar.push(...g.rader); halvor[k.dealer] = {tillBytet: g.tillBytet, byte: g.byte};
    svansrader.push(...g.svansar);
  }
  korOvergangar(doll, ut);
  const vila = korSlingor(doll, ut);
  // SAMLINGEN: varianterna per kortplats och förvalet
  const kortplatser = Object.fromEntries(KORTPLATSER.map(id => { const v = givar.filter(x => x.kortplats === id), {variant, varfor} = forvalAv(v, id, STANDARDGIV); return [id, {forval: variant.hela, varfor, varianter: v}]; }));
  const forstaVantan = (d: string) => vantor.find(v => v.kalla === d)?.rorelse, andra = kallorna.find(k => k.dealer !== ankarDealer)?.dealer;
  const vantan2 = (andra && forstaVantan(andra)) ?? vantor.filter(v => v.kalla === ankarDealer)[1]?.rorelse;
  const forval = {'vantan-1': forstaVantan(ankarDealer), ...(vantan2 ? {'vantan-2': vantan2} : {}), 'till-skon': `lyft-${namn}-till-skon`, hem: `lyft-${namn}-hem`, ...Object.fromEntries(KORTPLATSER.map(id => [givNamn(id), kortplatser[id].forval]))};
  // (radens senare kort: bytet till platsen från en källa, och hur hela given spelas: källans skon till bytet och sedan det)
  const kort = (f: string) => f.replace(`lyft-${namn}-`, '');
  const rader = Object.fromEntries(RADKORT.map(id => { const v = radgivar.find(x => x.kortplats === id)!;
    return [id, {kalla: v.kalla, tillBytet: halvor[v.kalla].tillBytet, bytet: v.bytet, spelas: `${kort(halvor[v.kalla].tillBytet)},${kort(v.bytet)}`, riktadFran: v.riktadFran, flyttMm: v.flyttMm, marke: v.marke, lyft: v.lyft, rutor: v.rutor}]; }));
  const samling = path.join(ut, `samling-${namn}.json`);
  skriv(samling, {about: `${stort(egen)} samling (dockan/verktyg/lyft-till-docka.ts korSamling${namn === GRUND.name ? '' : `: grunddockans samling på ${egen} kropp, grunddockan skalad efter personen`}): rörelserna från ${kallorna.map(k => k.namn).join(' och ')}, var och en med sin källa, alla från och till samma ankaren (vilan ${path.basename(vilaFil, '.json')} och redo vid skon ${path.basename(skonFil, '.json')}, ${stort(ankarDealer)}s); handbytet ett per dealer. Standardgiven är ${stort(STANDARDGIV)}s (standard): den giv grunddockan bygger på, förvalet för varje kortplats utom där varfor säger annat. För varje kortplats en variant per dealer, äkta (hans egen giv dit i filmen) eller omriktad (hans giv till en annan kortplats riktad om); den andra källans giv är en variant och väljs med källans namn (p4-frasse). forval ger rörelsen för ett kort namn (p4, p4c2, vantan-1, till-skon, hem), som editorn och verktygen säger det. rader är radens senare kort (kort 3–7 på varje plats, ur standardens regel): vart och ett har bara givens andra halva (bytet till platsen och handen hem), från den källa vars giv riktas om kortast, och spelas efter den källans skon till bytet (spelas är namnen som editorns ?sekvens= och titta.ts --sekvens tar). Skrivs om vid varje körning och pekar bara på det som finns.`,
    docka: namn, standard: {kalla: STANDARDGIV, namn: stort(STANDARDGIV), varfor: 'Jakob 2026-11-30: Danilos giv är standard för den giv som ges i dag, till alla platser; Frasses giv är en variant till den'}, kallor: kallorna, ankare: {A1: path.basename(vilaFil, '.json'), 'A2.3': path.basename(skonFil, '.json'), A2M: Object.fromEntries(kallorna.map(k => [k.dealer, halvor[k.dealer].byte]))},
    vila,
    vagar: {'till-skon': `lyft-${namn}-till-skon`, hem: `lyft-${namn}-hem`}, vantor, tillBytet: Object.fromEntries(kallorna.map(k => [k.dealer, halvor[k.dealer].tillBytet])), kortplatser, rader, forval,
    svansar: svansarISamlingen(svansrader)});
  console.log(`${path.basename(samling)}: ${givar.length} givar (${givar.filter(x => x.akta).length} äkta), ${radgivar.length} byten till radens senare kort (${kallorna.map(k => `${radgivar.filter(x => x.kalla === k.dealer).length} ${k.namn}`).join(', ')}), ${vantor.length} väntor; förvalen ${KORTPLATSER.map(id => `${givNamn(id)} ${kortplatser[id].forval.split('-').at(-1)}`).join(', ')}`);
}

// ---- svansarna: från kortet hem i källans vridning, eller direkt till nästa handbyte --------------------------------------
// GRUNDEN STÅR ORÖRD (Jakob 2026-11-30: en grundsekvens ändras inte av en justering; justeringar blir varianter som ligger
// bredvid). Hans ord om handens sväng på vägen hem efter varje kort: "Jag vill också att den lilla handrörelse som görs av
// grunddockan med ena handen mellan givar till spelare antingen ska kunna finnas, men om den ska finnas så ska den varieras
// med andra." Svängen är högerns brygga hem i bygg: handen vrids 41–129° i en enda vridning på 12–32 rutor (upp till 14–17°
// på en ruta) och näven öppnas tidigt. En SVANS är en egen fil från rutan där handen står stillast vid kortet med tummen på
// det, mellan att kortet ligger och att handen går (rörelseschemats A3PnCm; svansensRuta, samlingens svansar ruta), och
// den första rutan är givens ruta, tal för tal; svansen går därifrån i givens fart (arv), också huvudet och handens vridning:
//   lyft-<docka>-hem-till-skon-p<n>[c2]-<källa>    KÄLLANS VRIDNING, till A2.3 (HEM-TILL-SKON): samma brygga med egna tal.
//       Handen följer underarmen (vrids med den kring lodlinjen, och resten sprids jämnt över vägen), högst SVANS.vridMest
//       grader per ruta, och näven hålls till sista fjärdedelen. Allt utom högerarmen är givens egna rutor, grundens väg hem
//       jämnt utdragen över handens, i givens egen takt i första och sista rutan.
//   lyft-<docka>-hem-till-bytet-p<n>[c2]-<källa>   DIREKT TILL NÄSTA KORT, till A2M (HEM-TILL-BYTET): högern står kvar vid
//       kortet som källan gör och går sedan till handbytets ställning, i källans egna rutor där lyftet har vägen (sju av
//       de tretton givlyften: hogernILyftet), annars vår egen brygga. Vänstern, kortet, huvudet och blicken är källans
//       första halva (till-bytet-<källa>), med givens hållning tonad bort. Nästa del måste vara bytet-p<m> från samma källa.
// Vilken som spelas säger mönstret i dockan/kropp/svans.ts (i samlingen: svansar.monster). Kort 3–7 har ingen svans än.
// En persons docka går i grunddockans takt (grundensTakt): varje svans är lika lång som grunddockans, ruta för ruta.
import {SVANSMONSTER, SVANSSLAG} from '../kropp/svans.ts';
/**
 * Svansarnas tal. `vridMest`: så många grader vrids handen högst på en ruta på vägen hem (källan: 58° på 0,47 s i Danilos
 * giv till plats 4 på väg till nästa byte, 4 i medel), och `vridMestDirekt` direkt till nästa kort, där källans egen takt
 * går före (hans hand: 52° på nio rutor, upp till 8–10 på en). `oppna`: näven hålls till den andelen av vägen hem
 * (grundens HEM_OPPNA är 0,25), och `landar`: handen sätts ned på filten den sista andelen av vägen. `kvar`: hur länge
 * källans hand står kvar vid kortet innan den går till nästa (sekunder, medianen i live-bj/data/segment.json), räknat
 * från att kortet ligger. `tar`: de sista rutorna före bytet är första halvans egna, där högern tar kortet. `vansterIn`:
 * på så många rutor går vänstern ur ankaret in i första halvans rutor när svansen är kortare än den. `huvudMest`,
 * `axelMest`: huvudet och höger axel går högst så många meter per ruta från givens hållning till bytets. `fartDirekt`:
 * toppfarten (m/s) i vår egen väg direkt till nästa kort (källornas i lyften: 0,8–1,2).
 * `motet`: nästa möte i lyftet är där högern är inom `hoger` och vänstern inom `vanster` meter från där de var i givens
 * eget byte, sedan vänstern har varit vid skon (inom `skon`), i den första rutan där högern går under `stilla` m/s.
 * `armbagen`: armbågen står kvar nära sin vinkel i givens ruta de första `rutor` rutorna (var `per`:e grad därifrån kostar
 * `vikt` i kvadrat, tonat bort), så att den inte hoppar ur ett läge i bålen som given lämnade den i. `handledIn`: på så
 * många rutor från givens ruta tas en hand som står mer än HANDLED_FRI från underarmen in under den (bygg: sex).
 * `lyft`: på så många rutor lyfter tummen LYFT_FINGER rakt upp från kortet när handen går (på tre steg gick handleden 5,3 mm
 * på första rutan ur stillhet och sedan 10, 2026-11-30). `arv`: farten in i svansen (arv): skillnaden mellan givens steg
 * och svansens tonas bort på minst `rutor` rutor, och på fler där den är större, så att steget ändras högst `andras` meter
 * per ruta av det. `start`: hem till skon går handleden i gång med högst så mycket mer per ruta och ruta (meter) längs
 * vägen, så att steget ändras högst cirka 3 mm per ruta med tummens lyft (svansTillSkon).
 */
export const SVANS = {vridMest: 6, vridMestDirekt: 8, oppna: 0.75, landar: 0.15, kvar: {danilo: 0.63, frasse: 0.23} as Record<string, number>, tar: TAG, vansterIn: 4, huvudMest: 0.007, axelMest: 0.01, fartDirekt: 1,
  motet: {hoger: 0.12, vanster: 0.07, skon: 0.08, stilla: 0.3}, armbagen: {vikt: 4000, rutor: 8, per: 10}, handledIn: 6, lyft: 10, arv: {rutor: 8, andras: 0.002}, start: 0.0025};
/**
 * RUTAN DÄR SVANSEN TAR VID (rörelseschemats A3PnCm): den rutan från att kortet ligger (`ligger`) till att lyftet säger att
 * handen går (`gar`, givens made.times.vila) där högerns handled går minst in i rutan. Där står handen vid kortet med tummen
 * på det, och svansen går därifrån ur stillhet. Förut tog svansen vid i `gar`, där lyftets hand redan går 0,3 m/s: handen
 * gick 2–17 mm per ruta in i skarven och stod sedan stilla i svansen, eller fick en egen fart (2026-11-30). Rutan är den
 * stillaste också där handen aldrig står stilla, som i Danilos giv till plats 2 kort 2 där kortet läggs medan handen går
 * (11 mm per ruta): svansen ärver då givens fart (arv). Svaret: rutan, och hur långt handleden går in i den (meter).
 */
export function svansensRuta(G: Frame[], ligger: number, gar: number): {ruta: number; inM: number} {
  let ruta = gar, inM = Infinity;
  for (let x = Math.max(1, ligger); x <= gar; x++) { const d = length(sub(G[x].R.w, G[x - 1].R.w)); if (d < inM - 1e-9) { ruta = x; inM = d; } }
  return {ruta, inM};
}
/**
 * ARVET: en svans börjar i en ruta där given redan rör sig (huvudet nästan alltid, handleden där den inte står stilla), och
 * svansens egen väg börjar i en annan fart. Skillnaden `d` (givens steg in i rutan minus svansens första) läggs på svansen
 * som d·arv(j, K): 0 i första rutan (läget är givens), 1 i nästa (svansens första steg är givens) och borta, mjukt, efter
 * K rutor. Delen bromsar alltså in där den gick fortare än svansen vill, och kommer i gång där den gick långsammare.
 */
const arv = (j: number, K: number) => j <= 0 || j >= K ? 0 : j * (1 - j / K) ** 2 / (1 - 1 / K) ** 2;
/** Så många rutor tar arvet för en skillnad i fart på `d` meter per ruta: steget ändras då högst SVANS.arv.andras per ruta av det. */
const arvRutor = (d: number) => Math.max(SVANS.arv.rutor, Math.ceil(4 * d / SVANS.arv.andras));
/** En följd av lägen med arvet: dess första steg blir `vin` (givens steg in i rutan), och skillnaden är borta senast i ruta `till`. */
const medArv = (p: Vec3[], vin: Vec3, till = p.length - 1): Vec3[] => { if (p.length < 3) return p; const d = sub(vin, sub(p[1], p[0])), K = Math.min(till, arvRutor(length(d)));
  return p.map((x, j) => j > 0 && j < K ? add(x, mul(d, arv(j, K))) : x); };
/** En fri hand står högst så här många grader från underarmen (som i bygg). */
const HANDLED_FRI = 48;
/** En ruta av svansen utan högerarmen: kortet, vänsterarmen, höger axel (innan den skjuts fram), huvudet, blicken och minen. */
type Stomruta = {card: Frame['card']; L: Limb; Rs: Vec3; h: Vec3; g: Vec3; hv?: Vec3; ht?: number; a: Record<string, number>};
/**
 * Högerns plan i en ruta: handleden och hur långt vridningen och formen har gått (0 vid kortet, 1 framme), eller handen som
 * den ska stå (`fast`: framme; med `limb` hela armen som den står i en annan rörelses egen ruta, och armbågen väljs då
 * bara fram till den första sådana rutan).
 */
type Hogerplan = {w: Vec3; vrid: number; form: number} | {fast: Hand; limb?: Limb};
const utveckla = (v: number[]) => { const ut = [v[0]]; for (let i = 1; i < v.length; i++) ut.push(naraVinkel(v[i], ut[i - 1])); return ut; };
const vidBrak = (v: number[], x: number) => { const i = clamp(Math.floor(x), 0, v.length - 1), j = Math.min(v.length - 1, i + 1); return v[i] + (v[j] - v[i]) * clamp01(x - i); };
const vidBrakV = (v: Vec3[], x: number): Vec3 => { const i = clamp(Math.floor(x), 0, v.length - 1), j = Math.min(v.length - 1, i + 1); return lerp(v[i], v[j], clamp01(x - i)); };
/**
 * HÖGERN LAGD LÄNGS SIN PLAN, från `forsta` (givens ruta där svansen tar vid) till `sista` (ankaret): i varje fri ruta
 * handen mellan första rutans och `mot` (ställningen den går till), efter planens andel. Med `medUnderarmen` vrids handen
 * MED UNDERARMEN: det underarmen själv svänger kring lodlinjen på vägen följer handen med i, och bara resten av vridningen
 * går efter planens andel; underarmen beror på armbågen och armbågen på handen, så det räknas tre varv. Handen hålls högst
 * HANDLED_FRI från underarmen, lyfts ur filten och ur korten `kort(j)` (mjukt över rutorna intill), axeln skjuts fram där
 * armen inte når (högst AXEL_FRAM) och en hand som ändå inte nås dras in. Armbågen väljs för hela vägen (armbagensVag) mot
 * `armbage(j)` i bilden, och står kvar nära sin vinkel i första rutan till rutan `gar` och sedan SVANS.armbagen.rutor
 * till (armbågen svängde annars 9 mm på en ruta medan handen stod vid kortet). `gar`: rutan där handen går från kortet
 * och tummen lyfter; så djupt som handen ligger i filten i första rutan får den ligga tills dess, och mjukt bort efter.
 * `fore`: givens ruta före `forsta`; handen vrids då in i svansen i givens fart (arv). Svaret har rutorna och talen:
 * vridningen ruta för ruta (grader), handleden mot underarmen, och lyften.
 */
function laggHogern(o: {doll: Doll; hip: Vec3; forsta: Frame; sista: Frame; stomme: Stomruta[]; plan: Hogerplan[]; mot: Hand; kort: (j: number) => Kort[]; armbage: (j: number) => Vec3; medUnderarmen: boolean; gar?: number; fore?: Frame}) {
  const {doll, forsta, sista, stomme, plan} = o, N = stomme.length, h0 = handAv(forsta.R, 1), nar = doll.upperArm + doll.forearm - 0.003, K = SVANS.armbagen, iFilten0 = Math.max(0, -overFilten(h0));
  const fri = (j: number) => j > 0 && j < N - 1 && !('fast' in plan[j]);
  let framme = plan.findIndex((p, j) => j > 0 && ('fast' in p || p.vrid >= 1 - 1e-9)); if (framme < 0) framme = N - 1;
  // (rutorna från `egen` är en annan rörelses egna, med armen som den står där; sista rutan är det alltid)
  let egen = plan.findIndex((p, j) => j > 0 && 'fast' in p && !!p.limb); if (egen < 0) egen = N - 1;
  let frames: Frame[] = [], gir: number[] | null = null, lyftMest = 0, framMest = 0, inMest = 0;
  for (let varv = 0; varv < 3; varv++) {
    const forra = frames, mot = gir ? vridAxlar(o.mot.a, UP, -(gir[framme] - gir[0])) : o.mot.a;
    let hander = plan.map((p, j): Hand => { if ('fast' in p) return p.fast; const a = between(h0.a, mot, p.vrid);
      return {a: gir ? vridAxlar(a, UP, gir[j] - gir[0]) : a, w: p.w, S: formMellan(h0.S, o.mot.S, p.form)}; });
    // (mjukt in på SVANS.handledIn rutor från givens ruta, som bygg gör när handen går från kortet: står handen där mer än
    // HANDLED_FRI från underarmen, tummen kvar på kortet, vreds den annars allt på första rutan, 6,3–7,6° i plats 4 och 5
    // kort 2 från Frasse, 2026-11-30)
    if (forra.length) hander = hander.map((h, j) => { if (!fri(j)) return h; let x = h; const inTon = smooth(j / SVANS.handledIn);
      for (let g = 0; g < 3; g++) { const fore = unit(sub(x.w, forra[j].R.e)), fram = unit(sub(punkter(x)[9], x.w)), over = (vinkel(fram, fore) - rad(HANDLED_FRI)) * inTon; if (over <= 0) break; x = vridHand(x, x.w, unit(cross(fram, fore)), over); }
      return x; });
    // (så djupt som handen ligger i filten i givens ruta, där tummen vilar på kortet och fingrarna är rullade så lite det
    // går, får den ligga medan tummen lyfter, mjukt bort på SVANS.lyft rutor; annars lyftes den ur filten på en ruta, 11 mm
    // i Danilos giv till plats 7)
    // (handens vridning går in i svansen i givens fart, kring handleden: arvet. Utan det vreds handen 1,5–2,7° per ruta åt
    // ett annat håll i första rutan än i givens sista, i tio av 28 vridningar hem)
    if (o.fore) { const r = (A: Axes, B: Axes) => { const x = handVridning(A, B); return mul(x.ax, x.v); }, d = sub(r(axesOf(o.fore.R.p, 1), h0.a), r(h0.a, hander[1].a)), Kv = Math.min(egen, SVANS.arv.rutor);
      if (length(d) > 1e-9) hander = hander.map((h, j) => fri(j) && j < Kv ? vridHand(h, h.w, unit(d), length(d) * arv(j, Kv)) : h); }
    const lyft = hander.map((h, j) => { if (!fri(j)) return 0; let y = Math.max(0, -overFilten(h) - iFilten0 * (1 - smooth((j - (o.gar ?? 0)) / SVANS.lyft))); const ks = o.kort(j);
      while (y < 0.04 && ks.some(k => iKortet(flyttHand(h, [0, y, 0]), k, 1) > 0)) y += 0.002; return y; });
    const lyftJ = lyft.map((_, j) => fri(j) ? Math.max(0, ...lyft.map((y, i) => y * smooth(1 - Math.abs(i - j) / 3))) : 0);
    hander = hander.map((h, j) => lyftJ[j] > 0 ? flyttHand(h, [0, lyftJ[j], 0]) : h); lyftMest = Math.max(...lyftJ);
    const ut = hander.map((h, j) => j === 0 || j >= egen ? 0 : Math.max(0, length(sub(h.w, stomme[j].Rs)) - nar));
    const framR = ut.map((_, j) => j === 0 || j >= egen ? 0 : Math.min(AXEL_FRAM, Math.max(0, ...ut.map((x, i) => x * smooth(1 - Math.abs(j - i) / 5)))));
    framMest = Math.max(...framR); inMest = 0;
    frames = stomme.map((x, j): Frame => { if (j === 0) return forsta; if (j === N - 1) return sista;
      const p = plan[j], rest = {card: x.card, L: x.L, h: r4(x.h), g: r4(x.g), ...(x.hv ? {hv: r4(x.hv)} : {}), ...(x.ht ? {ht: x.ht} : {}), a: x.a};
      if ('fast' in p && p.limb) return {...rest, R: p.limb};
      let h = hander[j]; const s = framR[j] > 0 ? add(x.Rs, mul(unit(sub(h.w, x.Rs)), framR[j])) : x.Rs, l = length(sub(h.w, s));
      if (l > nar && fri(j)) { inMest = Math.max(inMest, l - nar); h = flyttHand(h, mul(unit(sub(h.w, s)), nar - l)); }
      const sida = forra.length ? armbagsSida(forra[j].R) : unit(lerp(armbagsSida(forsta.R), armbagsSida(sista.R), j / (N - 1)));
      return {...rest, R: armAv(s, h, sida, doll)}; });
    // (armbågens väg, fram till den första rutan som är en annan rörelses egen)
    // (vinkeln den står kvar nära går vidare i den fart armbågen svänger i given och bromsar in: arvet. Svängde den i given
    // stod den annars still på en ruta, och hoppade 22 mm dit, Danilos giv till plats 2)
    const del = frames.slice(0, egen + 1), v0 = armVinkel(forsta.R), ram = del.map(f => ({s: f.R.s, w: f.R.w}));
    const vIn = o.fore ? v0 - naraVinkel(armVinkel(o.fore.R), v0) : 0, Ka = Math.min(egen, Math.max(SVANS.arv.rutor, Math.ceil(4 * Math.abs(grad(vIn))))), vAv = (t: number) => v0 + vIn * arv(t, Ka);
    armbagarnaJamnt(del, o.hip, doll, {sidor: ['R'], vill: (_s, t) => e => { const kvar = 1 - smooth((t - (o.gar ?? 0)) / K.rutor), vt = vAv(t), dv = kvar > 0 ? grad(naraVinkel(armVinkel({...ram[t], e, k: 1, p: []}), vt) - vt) : 0;
      return franMalet(e, o.armbage(t)) + K.vikt * kvar * (dv / K.per) ** 2; }});
    frames.splice(0, egen + 1, ...del);
    gir = o.medUnderarmen ? lagpass(utveckla(frames.map(f => Math.atan2(f.R.w[0] - f.R.e[0], f.R.w[2] - f.R.e[2]))), 3) : null;
  }
  const ax = frames.map(f => axesOf(f.R.p, 1)), steg = ax.map((a, j) => j ? grad(handVridning(ax[j - 1], a).v) : 0);
  const handled = frames.map(f => grad(vinkel(sub(f.R.w, f.R.e), sub(f.R.p[9], f.R.w))));
  return {frames, steg, handled, framme, lyftMm: Math.round(lyftMest * 1000), axelFramMm: Math.round(framMest * 1000), handenInMm: Math.round(inMest * 1000)};
}
/** Den största vridningen på en ruta (grader) och rutan, över rutorna 1 till `till`. */
const mestVrid = (steg: number[], till = steg.length - 1) => { let vid = 1; for (let j = 1; j <= till; j++) if (steg[j] > steg[vid]) vid = j; return {grader: r1(steg[vid] ?? 0), vid}; };
/** Givens rutor vid den brutna rutan `x`, utan högerarmen: rakt emellan de två närmaste (vänsterarmen med sina ben hela). */
function stomrutaVid(G: Frame[], x: number, doll: Doll): Stomruta {
  const i = clamp(Math.floor(x), 0, G.length - 1), a = G[i], b = G[Math.min(G.length - 1, i + 1)], k = x - i, av = (f: Frame): Stomruta => ({card: f.card, L: f.L, Rs: f.R.s, h: f.h, g: f.g, hv: f.hv, ht: f.ht, a: f.a});
  if (k < 1e-9 || a === b) return av(a); if (k > 1 - 1e-9) return av(b);
  const hA = handAv(a.L, -1), hB = handAv(b.L, -1), hL: Hand = {a: between(hA.a, hB.a, k), w: lerp(hA.w, hB.w, k), S: formMellan(hA.S, hB.S, k)}, namn = [...new Set([...Object.keys(a.a ?? {}), ...Object.keys(b.a ?? {})])];
  return {card: k < 0.5 ? a.card : b.card, L: armAv(lerp(a.L.s, b.L.s, k), hL, unit(lerp(armbagsSida(a.L), armbagsSida(b.L), k)), doll), Rs: lerp(a.R.s, b.R.s, k), h: lerp(a.h, b.h, k), g: lerp(a.g, b.g, k),
    hv: a.hv && b.hv ? lerp(a.hv, b.hv, k) : a.hv ?? b.hv, ht: r1((a.ht ?? 0) + ((b.ht ?? 0) - (a.ht ?? 0)) * k), a: Object.fromEntries(namn.map(nm => [nm, Math.round(((a.a?.[nm] ?? 0) + ((b.a?.[nm] ?? 0) - (a.a?.[nm] ?? 0)) * k) * 1000) / 1000]))};
}

/**
 * KÄLLANS VRIDNING HEM (HEM-TILL-SKON): från `G[v]`, givens ruta där handen står stillast vid kortet (svansensRuta), till
 * givens sista ruta (A2.3 med kortet kvar på platsen). Samma brygga som grundens väg hem (bygg: handleden i en mjuk väg,
 * tummen först rakt upp; här från stillhet, med givens sista steg som arv, och i jämn fart (jamnTon), så att underarmen
 * svänger jämnt och handen med den), med egna tal: så lång att handen vrids högst SVANS.vridMest grader per ruta och går i
 * gång med högst SVANS.start, vridningen i jämn fart över hela vägen och med underarmen (laggHogern), och näven
 * hållen till SVANS.oppna av vägen. ALLT UTOM HÖGERARMEN ÄR GIVENS EGNA RUTOR: axlarna, bålen, huvudet, blicken och
 * minen ur grundens Tb rutor hem jämnt utdragna över handens T (så att axeln inte drar sig tillbaka från en hand som ännu
 * är ute), i givens egen takt i första och sista rutan (arv), och när handen är hemma i sin egen takt. `Tb`: på så många
 * rutor går grundens hand hem från svansens ruta (givens fas hem; ur lyftets tider, så samma för varje kropp). `hemPa`: takten
 * given (en persons docka går i grunddockans takt, grundensTakt); annars den kortaste som håller vridningen under taket.
 */
function svansTillSkon(G: Frame[], v: number, Tb: number, doll: Doll, hip: Vec3, hemPa?: number) {
  const n = G.length, forsta = G[v], sista = G[n - 1], h0 = handAv(forsta.R, 1), hA = handAv(sista.R, 1), d = length(sub(hA.w, h0.w)), theta = grad(handVridning(h0.a, hA.a).v);
  // (jamnTon går i gång med 16/3 av vägen per T² och ruta: minst så många rutor att det är högst SVANS.start)
  const T0 = Math.max(Tb, Math.ceil(theta * 4 / 3 / SVANS.vridMest), Math.ceil(Math.sqrt(16 / 3 * d / SVANS.start)));
  for (let T = hemPa ?? T0; ; T += 2) {
    // (givens ruta för varje ruta av svansen: grundens Tb rutor hem, med det grundens hand dröjer vid kortet först, jämnt
    // utdragna över handens T, och i givens egen takt i första och sista rutan (arvet), så att axlarna, bålen, huvudet och
    // vänstern går in i svansen i den fart de har i given och ut i den fart de har när grundens hand är hemma; därefter en
    // ruta per ruta, så att svansen är T + givens rutor efter att grundens hand är hemma, för vilken kropp som helst.
    // Förut var rutan den där grundens hand hade kommit lika långt hem som vår: från stillhet stannade då huvudet i
    // skarven, från 2–7 mm per ruta till 0,2–1, och där grundens hand dröjer hoppade kroppen över dröjandet, huvudet 9 mm
    // på en ruta i Danilos giv till plats 3)
    const rho = Tb / T, Kt = Math.min(SVANS.arv.rutor, Math.floor(T / 2));
    const ruta = Array.from({length: T + 1}, (_, j) => rho * j + (1 - rho) * (arv(j, Kt) - arv(T - j, Kt)));
    for (let j = 1; j < ruta.length; j++) ruta[j] = Math.max(ruta[j], ruta[j - 1]);
    while (ruta.at(-1)! < n - 1 - v) ruta.push(ruta.at(-1)! + 1);
    const N = Math.max(ruta.length, T + 1);
    const stomme = Array.from({length: N}, (_, j) => stomrutaVid(G, v + ruta[j], doll));
    const plan = stomme.map((_, j): Hogerplan => { if (j === 0) return {fast: h0}; if (j >= T) return {fast: hA}; const u = j / T;
      // (handen bärs LYFT_FINGER över sin väg hela vägen hem: tummen rakt upp från kortet på SVANS.lyft rutor, näven öppnas i
      // luften och handen sätts ned de sista SVANS.landar av vägen; öppnades den nere på filten gick fingrarna i den och
      // handen hoppade 2 cm. Näven är öppen strax före sista rutan: öppnades den ända in i den föll handen 8 mm på sista rutan)
      return {w: add(lerp(h0.w, hA.w, jamnTon(u)), [0, LYFT_FINGER * smooth(j / SVANS.lyft) * (1 - smooth((u - (1 - SVANS.landar)) / SVANS.landar)), 0]), vrid: jamnTon(u), form: smooth((u - SVANS.oppna) / (1 - SVANS.landar / 4 - SVANS.oppna))}; });
    // (handleden går in i svansen i givens fart: arvet)
    const wArv = medArv(plan.map(p => 'fast' in p ? p.fast.w : p.w), sub(h0.w, G[v - 1].R.w), T);
    plan.forEach((p, j) => { if (!('fast' in p)) plan[j] = {...p, w: wArv[j]}; });
    // (kortet prövas när tummen har lyft från det: i första rutan vilar den på kortet, och prövades det genast lyftes handen
    // 11 mm på en ruta, Danilos giv till plats 7)
    const ut = laggHogern({doll, hip, forsta, sista, stomme, plan, mot: hA, kort: j => j <= SVANS.lyft ? [] : [stomme[j].card], armbage: j => lerp(forsta.R.e, sista.R.e, jamnTon(Math.min(1, j / T))), medUnderarmen: true, gar: 0, fore: G[v - 1]});
    if (hemPa !== undefined || mestVrid(ut.steg).grader <= SVANS.vridMest + 0.25 || T >= T0 + 16) return {...ut, T, grundensT: Tb, vridGrader: r1(theta), vagM: d};
  }
}
/**
 * HÖGERNS VÄG TILL NÄSTA HANDBYTE I LYFTETS EGNA RUTOR. Sju av de tretton givlyften fortsätter tills högern är framme vid
 * nästa kort (källorna går nästan aldrig hem mellan två kort); bygget kastade de rutorna och byggde vägen hem själv. Nästa
 * möte (SVANS.motet): efter att handen har lämnat kortet och vänstern har varit vid skon, där högern och vänstern är nära
 * där de var i givens eget byte, i den första rutan där högern nästan står still (annars där den är närmast). Svaret är
 * takten och formen från rutan där svansen tar vid (`fran`, i lyftets rutor; svansensRuta) till mötet (`till`): `s` hur
 * långt längs den räta linjen handleden har kommit i varje ruta (0–1, aldrig bakåt), `sido` hur långt den är vid sidan av
 * linjen längs filten (meter; höjden tas inte, den hänger på lyftets djup). null när lyftet slutar innan dess.
 */
function hogernILyftet(B: Byggd, fran: number): {s: number[]; sido: Vec3[]; fran: number; till: number; vagM: number} | null {
  const L = B.L, t = B.tider!, R = L.R.w, V = L.L.w, mR = R[t.meet], mV = V[t.meet], skon = V[t.pull], M = SVANS.motet;
  let vidSkon = false, till = -1, narmast = -1;
  for (let i = t.meet + 1; i < L.n; i++) { if (length(sub(V[i], skon)) < M.skon) vidSkon = true; if (i <= t.vila + 2 || !vidSkon) continue;
    const dR = length(sub(R[i], mR)); if (dR >= M.hoger || length(sub(V[i], mV)) >= M.vanster) { if (narmast >= 0) break; continue; }
    if (narmast < 0 || dR < length(sub(R[narmast], mR))) narmast = i;
    if (length(sub(R[i], R[i - 1])) * FPS < M.stilla) { till = i; break; } }
  if (till < 0) till = narmast; if (till < 0) return null;
  const c = sub(R[till], R[fran]), l = length(c); if (l < 0.03 || till - fran < 3) return null;
  const u = unit(c), s: number[] = [], sido: Vec3[] = []; let hogst = 0;
  for (let i = fran; i <= till; i++) { const dd = sub(R[i], R[fran]), langs = dot(dd, u), tv = sub(dd, mul(u, langs)); hogst = Math.max(hogst, clamp01(langs / l)); s.push(i === till ? 1 : hogst); sido.push([tv[0], 0, tv[2]]); }
  return {s, sido, fran, till, vagM: l};
}
/**
 * NÄR HÖGER AXEL KAN DRAS TILLBAKA (direkt till nästa kort): axeln står i givens ruta `o` från första halvans (givens
 * hållning: bålen lutad över bordet och axeln framskjuten mot kortet), och hållningen tonas bort med en jämn ramp (jamnTon)
 * från rutan `j0` till rutan `slut`, där högern är framme. Medan armen är sträckt mot en hand som står vid kortet kan axeln
 * inte gå bakåt. Togs hållningen bort i tid från att handen gick, sköts axeln fram igen mot handen (AXEL_FRAM, upp till
 * 42 mm), och när handen sedan kom tillbaka följde axeln den i dess fart: 16,8 mm per ruta i Danilos giv till plats 3,
 * 2026-11-30. `j0` är därför den tidigaste rutan (i fjärdedels rutor), från `fran` där handen går från kortet, där rampen
 * hela vägen låter armen nå handen inom AXEL_TOL: `w` handleden ruta för ruta, `x(j)` axeln i första halvans ruta (utan
 * givens hållning), `nar` armens räckvidd. (Före `fran` står axeln kvar medan handen vilar vid kortet: drogs den tillbaka
 * redan där gick armen 8 mm djupare in i bålen, 39 mm, i Danilos giv till plats 2 kort 2.)
 */
const AXEL_TOL = 0.003;
function axelnsStart(w: Vec3[], x: (j: number) => Vec3, o: Vec3, slut: number, nar: number, fran = 0): number {
  const oo = dot(o, o); if (oo < 1e-8) return 0;
  // (hur mycket av hållningen som minst är kvar i ruta j för att armen ska nå handen: |w - x - o·k| <= nar)
  const kmin = w.map((h, j) => { if (j === 0 || j >= slut) return 0; const p = sub(h, x(j)), pp = dot(p, p); if (pp <= nar * nar) return 0;
    const po = dot(p, o), disk = po * po - oo * (pp - nar * nar); return disk < 0 ? 1 : clamp01((po - Math.sqrt(disk)) / oo); });
  const tol = AXEL_TOL / Math.sqrt(oo);
  for (let j0 = Math.min(fran, slut - 4); j0 < slut - 4; j0 += 0.25) if (kmin.every((k, j) => 1 - jamnTon((j - j0) / (slut - j0)) >= k - tol)) return j0;
  return slut - 4;
}
/**
 * DIREKT TILL NÄSTA KORT (HEM-TILL-BYTET): från `G[v]`, givens ruta där handen står stillast vid kortet (svansensRuta), till
 * handbytet (A2M, sista rutan i källans första halva `A`). Allt går in i svansen i givens fart (arv): högerns handled och
 * vridning, huvudet, blicken, axlarna och vänsterns handled. HÖGERN: i lyftets egna rutor där de finns (hogernILyftet,
 * räknade från samma ruta i lyftet, och från där hans hand står när den går: hur länge den står kvar,
 * takten längs vägen och vägens form, lagda mellan våra ändar), annars står den kvar vid kortet som källan (SVANS.kvar,
 * räknat från rutan `ligger`) och går sedan i en mjuk väg med toppfarten SVANS.fartDirekt. Den kommer in i första halvans egna
 * rutor SVANS.tar rutor före bytet, med deras fart, och är sedan dem: där tar den kortet. Handen vrids jämnt i tid medan
 * den går; går det fortare än SVANS.vridMestDirekt per ruta dras vägens takt ut (vår handställning i bytet kräver mer
 * vridning än källans egen hand gör på samma väg). HÖGER AXEL: givens hållning tonas bort först när armen når handen
 * (axelnsStart), och går det fortare än SVANS.axelMest per ruta dras vägens takt ut, så att axeln inte dras med i handens
 * fart. VÄNSTERN, KORTET, HUVUDET, BLICKEN OCH MINEN är första halvans rutor,
 * de sista så många som svansen är lång (är svansen längre väntar vänstern vid skon i ankaret först), med givens hållning
 * i första rutan tonad bort fram till att högern är framme. `pull`: rutan i `A` där vänstern drar kortet; före den går
 * vänstern ur ankaret in i första halvans rutor. Första rutan är givens, utom kortet: svansens kort är nästa kort, i
 * skon; det givna ligger kvar på sin plats (`lagt`). `takt`: rutan där handen går och rutan där den är framme, givna (en
 * persons docka går i grunddockans takt, grundensTakt).
 */
function svansTillBytet(o: {G: Frame[]; v: number; ligger: number; A: Frame[]; pull: number; B: Byggd; doll: Doll; dealer: Kallnamn; hip: Vec3; takt?: {gar: number; framme: number} | null}) {
  const {G, v, A, doll} = o, g0 = G[v], m = A.length - 1, J0 = m - SVANS.tar, lagt: Kort = g0.card, sista: Frame = {...A[m], card: {...A[m].card}};
  const h0 = handAv(g0.R, 1), hJ = handAv(A[J0].R, 1), vJ = mul(sub(A[J0 + 1].R.w, A[J0 - 1].R.w), 0.5), d = length(sub(hJ.w, h0.w)), theta = grad(handVridning(h0.a, hJ.a).v);
  // (källans kurva: först står handen kvar K0 rutor, sedan går den på Tt rutor, s från 0 till 1. Går handen redan in i
  // svansens ruta, fortare än lyftets gräns för en hand som går (SVANS.motet.stilla), står den inte kvar: i Danilos giv
  // till plats 2 kort 2, där kortet läggs medan handen går, bar arvet den annars 41 mm förbi kortet och tillbaka dit)
  const gar0 = length(sub(g0.R.w, G[v - 1].R.w)) * FPS >= SVANS.motet.stilla;
  const egna = hogernILyftet(o.B, v + o.B.tider!.meet), kvarIGiven = v - o.ligger, kvar = egna ? egna.s.filter(s => s < 0.01).length - 1 : gar0 ? 0 : Math.max(0, Math.round((SVANS.kvar[o.dealer] ?? 0.4) * FPS) - kvarIGiven);
  // (vägen räknas från där lyftets hand står när den går: medan den står vid kortet kryper den i lyftet, upp till 13 mm
  // åt sidan i Danilos giv till plats 5, och hela den krypningen kom annars på en ruta när vår hand gick)
  const s0 = egna ? egna.s[kvar] : 0, sido0: Vec3 = egna ? egna.sido[kvar] : [0, 0, 0];
  const Tt = egna ? egna.s.length - 1 - kvar : bryggTid(d, SVANS.fartDirekt), sAv = (x: number) => egna ? (vidBrak(egna.s, kvar + x) - s0) / (1 - s0) : mjuk(x / Tt);
  const sidoAv = (x: number): Vec3 => egna ? mul(sub(vidBrakV(egna.sido, kvar + x), mul(sido0, 1 - sAv(x))), clamp(d / egna.vagM, 0.5, 1.5)) : [0, 0, 0];
  const huvud = Math.max(length(sub(g0.h, A[0].h)), length(sub(g0.h, A[m].h))), axel = Math.max(length(sub(g0.R.s, A[0].R.s)), length(sub(g0.R.s, A[m].R.s))), narL = doll.upperArm + doll.forearm - 0.003;
  const Dmin = Math.max(m - o.pull + SVANS.vansterIn + 1, Math.ceil(4 / 3 * huvud / SVANS.huvudMest) + SVANS.tar);
  // (vägen tar minst källans tid, längre där vår väg är längre än hans (hans fart, inte hans tid), och IN / 2 rutor till för
  // den mjuka starten; längre där handen annars vreds fortare än SVANS.vridMestDirekt, och där axeln annars drogs tillbaka
  // fortare än SVANS.axelMest)
  const IN = 4, Tmin = Math.max(Math.ceil(Tt * (egna ? Math.max(1, d / egna.vagM) : 1) + IN / 2), Math.ceil(theta * 4 / 3 / SVANS.vridMestDirekt), Math.ceil(4 / 3 * axel / SVANS.axelMest));
  for (let Tf = o.takt ? o.takt.framme - o.takt.gar : Tmin; ; Tf++) {
    const jl = o.takt ? o.takt.gar : Math.max(0, Dmin - kvar - Tf - SVANS.tar) + kvar, E = jl - kvar, jJ = jl + Tf, D = jJ + SVANS.tar, N = D + 1;
    // (handen går mjukt i gång: takten går från stillhet till full på de första IN rutorna av vägen, så att en hand som har
    // stått still inte rycker i väg i lyftets fart; vägen har IN / 2 rutor till för det (Tmin). Förut tog handen igen de
    // rutorna strax efter, och farten ändrades upp till 9,8 mm per ruta i svansens ruta 4–8, 2026-11-30)
    const wIn = Math.min(0.5, IN / Tf), gIn = (u: number) => u < wIn ? wIn * ((u / wIn) ** 3 - (u / wIn) ** 4 / 2) : u - wIn / 2, uAv = (j: number) => gIn(clamp01((j - jl) / Tf)) / gIn(1);
    // HÖGERN
    const sj = Array.from({length: N}, (_, j) => j >= jJ ? 1 : sAv(uAv(j) * Tt)), pos = sj.map((s, j) => add(lerp(h0.w, hJ.w, s), sidoAv(uAv(j) * Tt)));
    const K1 = Math.min(5, jJ - 1), dv = sub(vJ, sub(pos[jJ], pos[jJ - 1]));
    const plan = sj.map((s, j): Hogerplan => { if (j === 0) return {fast: h0}; if (j >= jJ) return {fast: handAv(A[J0 + j - jJ].R, 1), limb: A[J0 + j - jJ].R};
      // (in i första halvans rutor med deras fart; tummen rakt upp från kortet på SVANS.lyft rutor när handen går)
      const tau = clamp01((j - (jJ - K1)) / K1), upp = LYFT_FINGER * smooth((j - jl) / SVANS.lyft) * (1 - smooth(s / 0.7));
      return {w: add(add(pos[j], mul(dv, K1 * (tau ** 3 - tau ** 2))), [0, upp, 0]), vrid: jamnTon(clamp01((j - jl) / Tf)), form: smooth(clamp01((j - jl) / Tf))}; });
    // (handleden går in i svansen i givens fart, och skillnaden är borta innan handen är framme: arvet)
    const wArv = medArv(plan.map(p => 'fast' in p ? p.fast.w : p.w), sub(g0.R.w, G[v - 1].R.w), jJ);
    plan.forEach((p, j) => { if (!('fast' in p)) plan[j] = {...p, w: wArv[j]}; });
    // ALLT ANNAT: första halvans rutor, med givens hållning tonad bort
    const aI = (j: number) => D >= m ? Math.max(0, j - (D - m)) : m - D + j, a0 = A[aI(0)], l0 = handAv(g0.L, -1), sL0 = armbagsSida(g0.L);
    // (höger axel: givens hållning tonas bort från rutan j0, där armen når handen hela vägen, till att högern är framme)
    const oR = sub(g0.R.s, a0.R.s), j0 = axelnsStart(wArv, j => A[aI(j)].R.s, oR, jJ, narL, jl);
    const rak0 = Array.from({length: N}, (_, j) => { const x = A[aI(j)], k = 1 - jamnTon(j / jJ), of = (p: Vec3, q: Vec3, r: Vec3, kk = k) => add(p, mul(sub(q, r), kk));
      const hx = handAv(x.L, -1), w = D >= m ? 1 : mjuk(j / SVANS.vansterIn), hL: Hand = w >= 1 ? hx : {a: between(l0.a, hx.a, w), w: lerp(l0.w, hx.w, w), S: formMellan(l0.S, hx.S, w)}, Ls = of(x.L.s, g0.L.s, a0.L.s);
      // (höger axel står kvar medan handen vilar vid kortet och så länge armen är sträckt mot handen, och dras sedan tillbaka
      // i den takt handen låter den: axelnsStart)
      return {x, k, hx, hL, Ls, Rs: of(x.R.s, g0.R.s, a0.R.s, 1 - jamnTon((j - j0) / (jJ - j0))), h: of(x.h, g0.h, a0.h), g: of(x.g, g0.g, a0.g), hv: x.hv ? of(x.hv, g0.hv ?? g0.g, a0.hv ?? a0.g) : undefined, ht: r1((x.ht ?? 0) + ((g0.ht ?? 0) - (a0.ht ?? 0)) * k)}; });
    // (axelns största steg från givens hållning till första halvans, rampens topp: över SVANS.axelMest dras vägens takt ut,
    // så att handen kommer tillbaka långsammare och axeln hinner följa)
    const axelTopp = 4 / 3 * length(oR) / (jJ - j0);
    // (huvudet, blicken, axlarna och vänsterns handled går in i svansen i den fart de har i givens ruta, och skillnaden mot
    // första halvans fart är borta innan högern är framme: arvet. Utan det bytte huvudet fart med upp till 7 mm per ruta i
    // skarven, 2026-11-30)
    const g1 = G[v - 1], hA0 = rak0.map(y => y.h), gA = rak0.map(y => y.g), RsA = medArv(rak0.map(y => y.Rs), sub(g0.R.s, g1.R.s), jJ), LsA = medArv(rak0.map(y => y.Ls), sub(g0.L.s, g1.L.s), jJ), LwA = medArv(rak0.map(y => y.hL.w), sub(g0.L.w, g1.L.w), jJ);
    const hArv = medArv(hA0, sub(g0.h, g1.h), jJ), gArv = medArv(gA, sub(g0.g, g1.g), jJ), hvArv = rak0[0].hv && rak0[1].hv && g0.hv && g1.hv ? medArv(rak0.map(y => y.hv!), sub(g0.hv, g1.hv), jJ) : null;
    const rak = rak0.map((y, j) => { const hL = LwA[j] === y.hL.w ? y.hL : {...y.hL, w: LwA[j]};
      return {...y, hL, Ls: LsA[j], Rs: RsA[j], h: hArv[j], g: gArv[j], hv: hvArv ? hvArv[j] : y.hv, utL: Math.max(0, length(sub(hL.w, LsA[j])) - narL)}; });
    const framL = rak.map((_, j) => j === 0 || j === N - 1 ? 0 : Math.min(AXEL_FRAM, Math.max(0, ...rak.map((y, i) => y.utL * smooth(1 - Math.abs(j - i) / 5)))));
    const minerna = [...new Set([g0, ...A].flatMap(x => Object.keys(x.a ?? {})))];
    const stomme = rak.map((y, j): Stomruta => { const s = framL[j] > 0 ? add(y.Ls, mul(unit(sub(y.hL.w, y.Ls)), framL[j])) : y.Ls, ka = 1 - smooth(j / 6);
      const a = Object.fromEntries(minerna.map(nm => [nm, Math.round(clamp01((y.x.a?.[nm] ?? 0) + ((g0.a?.[nm] ?? 0) - (a0.a?.[nm] ?? 0)) * ka) * 1000) / 1000]));
      // (vänsterns armbåge: åt givens håll i första rutan, åt första halvans när hållningen är tonad bort; där är armen första halvans egen)
      return {card: {...y.x.card}, L: y.k < 1e-9 && y.hL === y.hx && framL[j] === 0 ? y.x.L : armAv(s, y.hL, unit(lerp(sL0, armbagsSida(y.x.L), 1 - y.k)), doll), Rs: y.Rs, h: y.h, g: y.g, hv: y.hv, ht: y.ht, a}; });
    const forsta: Frame = {...g0, card: {...a0.card}}, armbage = (j: number) => j >= jJ ? A[J0 + j - jJ].R.e : lerp(g0.R.e, A[J0].R.e, jamnTon(j / jJ));
    // (det lagda kortet prövas när tummen har lyft från det, som hem till skon)
    const ut = laggHogern({doll, hip: o.hip, forsta, sista, stomme, plan, mot: hJ, kort: j => j <= jl + SVANS.lyft ? [stomme[j].card] : [lagt, stomme[j].card], armbage, medUnderarmen: false, gar: jl, fore: G[v - 1]}), mest = mestVrid(ut.steg, jJ);
    if (o.takt || (mest.grader <= SVANS.vridMestDirekt + 0.25 && axelTopp <= SVANS.axelMest + 0.00025) || Tf >= 3 * Tt + 30) return {...ut, mest, D, framme: jJ, gar: jl, vantar: E, kvar, kvarIGiven, takt: Math.round(Tf / Tt * 100) / 100, vridGrader: r1(theta), vagM: d, lagt,
      axeln: {tillbakaFran: j0, vagMm: Math.round(length(oR) * 1000), mestMm: r1(axelTopp * 1000)},
      egna: egna ? {fran: egna.fran, till: egna.till, vagM: egna.vagM} : null, iA: [aI(0), m] as [number, number]};
  }
}
/**
 * GRUNDDOCKANS TAKT för en svans: en persons docka ärver grunddockans rörelser, ruta för ruta (varje fil lika lång som
 * grunddockans, dockan/tester/persondocka.test.ts), men svansens längd väljs efter hur fort handen vrids, och rutan den tar
 * vid i efter var handen står stillast (svansensRuta), och båda hänger lite på kroppen. Därför väljs rutan och takten en
 * gång, för grunddockan, och en persons docka läser dem ur grunddockans samling:
 * den i mappen som skrivs om den finns där, annars den i dockan/rorelser. null för grunddockan själv och där samlingen
 * inte har kortplatsen: då väljs takten här.
 */
const GRUNDENS = new Map<string, Record<string, Record<string, Svans>> | null>();
function grundensTakt(doll: Doll, ut: string, id: string, kalla: string): {ruta: number; hemPa: number; gar: number; framme: number} | null {
  if (doll.name === GRUND.name) return null;
  const ur = (dir: string) => { if (!GRUNDENS.has(dir)) { let k: Record<string, Record<string, Svans>> | null = null; try { k = las<{svansar?: {kortplatser?: Record<string, Record<string, Svans>>}}>(path.join(dir, `samling-${GRUND.name}.json`)).svansar?.kortplatser ?? null; } catch { /* ingen samling där */ } GRUNDENS.set(dir, k); } return GRUNDENS.get(dir) ?? null; };
  const s = (ur(ut) ?? ur(DATA))?.[id]?.[kalla]; return s ? {ruta: s.rutaIBytet, hemPa: s.vridning.hemPa, gar: s.direkt.gar, framme: s.direkt.framme} : null;
}
/** En kortplats svansar från en källa, för samlingen: givens ruta där svansen tar vid (svansensRuta) och hur långt högerns handled går in i den (mm), och för varje svans filen och talen (rutor, grader per ruta som mest, handleden mot underarmen som mest). */
type Svans = {kortplats: string; kalla: string; giv: string; ruta: number; bytet: string; rutaIBytet: number; handledInMm: number;
  grund: {rutor: number; vridGrader: number; vridMest: number; handledMest: number};
  vridning: {rorelse: string; rutor: number; hemPa: number; vridGrader: number; vridMest: number; handledMest: number};
  direkt: {rorelse: string; rutor: number; hogern: string; kvarVidKortetRutor: number; gar: number; framme: number; vridGrader: number; vridMest: number; handledMest: number; sedan: string}};
/**
 * En givs två svansar skrivna som egna filer bredvid given (som står orörd): källans vridning hem och direkt till nästa
 * kort, från rutan där svansen tar vid i `H` (bytet till platsen; `m` rutor in i hela given): där handen står stillast vid
 * kortet (svansensRuta; en persons docka tar grunddockans ruta). Svaret är raden för samlingen, med grundens egna tal bredvid.
 */
function korSvansar(o: {doll: Doll; kallan: Kallan; id: string; ut: string; ank: Ankare; A: Frame[]; pull: number; leaves: number; B: Byggd; H: ReturnType<typeof franBytet>; hela: string; andra: string; forsta: string; bytFil: string; ankFil: string;
  lyft: string; liftFrom: number; riktad: boolean; marke: string; kalla: object; sources: object; landning: unknown}): Svans {
  const {doll, kallan, id, ut, H} = o, namn = doll.name, dealer = kallan.dealer, kort = givNamn(id), G = H.frames, m = o.A.length - 1, hip = o.ank.hip, tool = 'dockan/verktyg/lyft-till-docka.ts';
  const takt = grundensTakt(doll, ut, id, dealer), v = takt ? takt.ruta : svansensRuta(G, H.tider.ligger, H.tider.vila).ruta, handledInMm = r1(length(sub(G[v].R.w, G[v - 1].R.w)) * 1000);
  const [, plats, nr] = /^P(\d)\.C(\d)$/.exec(id)!, kod = `A3P${plats}C${nr}`, givFil = path.basename(o.hela, '.json'), bytet = path.basename(o.andra, '.json');
  const filV = path.join(ut, `lyft-${namn}-hem-till-skon-${kort}-${dealer}.json`), filD = path.join(ut, `lyft-${namn}-hem-till-bytet-${kort}-${dealer}.json`);
  const gemensamt = (slag: 'vridning' | 'direkt') => ({tool, lift: o.lyft, liftFrom: o.liftFrom + v, ...(o.riktad ? {riktadOm: {till: id}} : {}), doll: namn, from: `${rel(o.hela)}#${m + v}`, to: rel(slag === 'direkt' ? o.bytFil : o.ankFil), sources: o.sources, kalla: o.kalla,
    svans: {slag, schema: SVANSSLAG[slag].schema, giv: givFil, ruta: m + v, bytet, rutaIBytet: v}, times: null, liftFrames: 'svansens ruta t är lyftets ruta liftFrom + t; bara första rutan är givens, resten är vårt eget eller en annan rörelses rutor (made.hogern, made.ovrigt)'});
  const led = (f: Frame) => grad(vinkel(sub(f.R.w, f.R.e), sub(f.R.p[9], f.R.w))), axG = G.map(f => axesOf(f.R.p, 1)), stegG = axG.map((a, j) => j > v ? grad(handVridning(axG[j - 1], a).v) : 0);
  const grund = {rutor: G.length - v, vridGrader: r1(grad(handVridning(axG[v], axG[G.length - 1]).v)), vridMest: r1(Math.max(...stegG)), handledMest: r1(Math.max(...G.slice(v).map(led)))};
  // KÄLLANS VRIDNING
  const V = svansTillSkon(G, v, Math.max(1, (H.faser.R.find(x => x.vad === 'hem')?.till ?? G.length - 1) - v), doll, hip, takt?.hemPa), nV = V.frames.length, mestV = mestVrid(V.steg), handledV = r1(Math.max(...V.handled));
  skriv(filV, {fps: FPS, frameCount: nV, ankare: {borjan: kod, slut: 'A2.3'}, rests: 0, hip, doll: namn, to: [id], marke: {kalla: o.marke}, svans: 'vridning',
    about: `Dockan ${namn} för högern hem från kortet på ${id} med källans vridning (${SVANSSLAG.vridning.vad}): en svans till ${rel(o.hela)}, från dess ruta ${m + v}, där handen står stillast vid kortet (${kod}; handleden går ${handledInMm} mm in i rutan), till ankaret vid skon (A2.3, ${rel(o.ankFil)}). Givens fil står orörd; den här ligger bredvid och väljs av mönstret i samlingen (svansar.monster). Högern går in i svansen i givens fart och hem på ${V.T} rutor och vrids ${V.vridGrader}°, högst ${mestV.grader}° på en ruta (grundens väg: ${grund.vridMest}°); näven hålls till ${Math.round(SVANS.oppna * 100)} % av vägen. Allt utom högerarmen är givens egna rutor: grundens hand går hem på ${V.grundensT} rutor härifrån, och medan den här går på ${V.T} går axlarna, bålen, huvudet och blicken jämnt lika mycket långsammare, med givens egen fart i första och sista rutan.`,
    made: {...gemensamt('vridning'), hand: {R: `${'b'.repeat(Math.min(V.T, nV - 1))}${'v'.repeat(Math.max(1, nV - V.T))}`, L: 'v'.repeat(nV)},
      hogern: {slag: 'eget bygge', vad: 'samma brygga som grundens väg hem, med egna tal (lyft-till-docka.ts svansTillSkon, SVANS)', hemPa: V.T, grundensHemPa: V.grundensT, vridGrader: V.vridGrader, vridMest: mestV.grader, vridMestIRuta: mestV.vid, handledMest: handledV, lyftUrFiltenMm: V.lyftMm, axelFramMm: V.axelFramMm, handenInMm: V.handenInMm},
      ovrigt: 'givens egna rutor (kortet, vänsterarmen, bålen, huvudet, blicken och minen): grundens väg hem jämnt utdragen över handens, med givens egen fart i första och sista rutan, och sedan i sin egen takt', grundens: grund, chosen: {landning: o.landning}},
    frames: V.frames});
  // DIREKT TILL NÄSTA KORT
  const D = svansTillBytet({G, v, ligger: H.tider.ligger, A: o.A, pull: o.pull, B: o.B, doll, dealer, hip, takt}), nD = D.frames.length, handledD = r1(Math.max(...D.handled.slice(0, D.framme)));
  const iSvansen = (rutaIA: number) => rutaIA - D.iA[0] + (D.D >= m ? D.D - m : 0), iLyftet = (i: number) => o.liftFrom + i - o.B.tider!.meet, hogern = D.egna ? 'lyftets egna rutor' : 'eget bygge', sedan = `bytet-p<plats>-${dealer}`;
  const hur = D.egna ? `i källans egna rutor (${o.lyft}, ${o.riktad ? 'det riktade lyftets' : 'lyftets'} ruta ${iLyftet(D.egna.fran)}–${iLyftet(D.egna.till)}, där hans hand går från kortet till nästa handbyte: hur länge den står kvar, takten och vägens form, lagda mellan vårt kort och vårt handbyte)` : `i vår egen brygga, sedan handen har stått kvar vid kortet som källans (${SVANS.kvar[dealer] ?? 0.4} s från att kortet ligger, varav ${D.kvarIGiven} rutor redan i given och ${D.kvar} här): lyftet slutar innan högern når nästa handbyte`;
  skriv(filD, {fps: FPS, frameCount: nD, ankare: {borjan: kod, slut: 'A2M'}, leavesShoe: iSvansen(o.leaves), hip, doll: namn, to: [id], marke: {kalla: o.marke}, svans: 'direkt', lagt: {plats: id, card: D.lagt},
    about: `Dockan ${namn} går från kortet på ${id} ${SVANSSLAG.direkt.vad}: en svans till ${rel(o.hela)}, från dess ruta ${m + v}, där handen står stillast vid kortet (${kod}; handleden går ${handledInMm} mm in i rutan), till handbytet (A2M, ${rel(o.bytFil)}). Givens fil står orörd; den här ligger bredvid och väljs av mönstret i samlingen (svansar.monster). Allt går in i svansen i givens fart. Höger axel dras tillbaka ${D.axeln.vagMm} mm från givens hållning, med början i ruta ${D.axeln.tillbakaFran} där armen når handen, högst ${D.axeln.mestMm} mm per ruta utöver första halvans egen rörelse. Högern går ${hur}${D.vantar ? `, och väntar ${D.vantar} rutor till vid kortet så att vänstern och huvudet hinner` : ''}${D.takt > 1 ? `; vägens takt är utdragen ${D.takt} gånger så att handen vrids högst ${D.mest.grader}° på en ruta (${D.vridGrader}° i allt: vår handställning i bytet kräver mer vridning än källans hand gör)` : ''}. De sista ${SVANS.tar} rutorna är första halvans egna, där högern tar kortet. Vänstern, kortet, huvudet, blicken och minen är ${kallan.namn}s första halva (${rel(o.forsta)}, ruta ${D.iA[0]}–${D.iA[1]}), med givens hållning tonad bort. Svansens kort är NÄSTA kort (i skon, och ur den i ruta ${iSvansen(o.leaves)}); det givna ligger kvar på ${id} (fältet lagt). Nästa del måste vara ${sedan}.`,
    made: {...gemensamt('direkt'), hand: {R: `${'b'.repeat(nD - 1)}v`, L: `${'b'.repeat(nD - 1)}v`},
      hogern: {slag: hogern, ...(D.egna ? {lyftetsRutor: [iLyftet(D.egna.fran), iLyftet(D.egna.till)], vagILyftetMm: Math.round(D.egna.vagM * 1000)} : {kvarVidKortetS: SVANS.kvar[dealer] ?? 0.4, kvarIGiven: D.kvarIGiven, kvarHar: D.kvar}), vagMm: Math.round(D.vagM * 1000), vantarTill: D.vantar, gar: D.gar, taktUtdragen: D.takt, framme: D.framme,
        vridGrader: D.vridGrader, vridMest: D.mest.grader, vridMestIRuta: D.mest.vid, handledMest: handledD, lyftUrFiltenMm: D.lyftMm, axelFramMm: D.axelFramMm, handenInMm: D.handenInMm, axeln: D.axeln},
      ovrigt: {vad: 'källans första halva: vänstern, kortet, huvudet, blicken och minen, med givens hållning i första rutan tonad bort tills högern är framme', rorelse: path.basename(o.forsta, '.json'), rutor: D.iA}, sedan},
    frames: D.frames});
  console.log(`${path.basename(filV)}: ${nV} rutor, hem på ${V.T}, ${V.vridGrader}° och högst ${mestV.grader}° per ruta (grunden ${grund.vridMest}°), handleden ${handledV}°; ${path.basename(filD)}: ${nD} rutor, högern ${hogern}${D.vantar ? `, väntar ${D.vantar}` : ''}${D.takt > 1 ? `, takten ×${D.takt}` : ''}, ${D.vridGrader}° och högst ${D.mest.grader}° per ruta, handleden ${handledD}°`);
  return {kortplats: id, kalla: dealer, giv: givFil, ruta: m + v, bytet, rutaIBytet: v, handledInMm, grund,
    vridning: {rorelse: path.basename(filV, '.json'), rutor: nV, hemPa: V.T, vridGrader: V.vridGrader, vridMest: mestV.grader, handledMest: handledV},
    direkt: {rorelse: path.basename(filD, '.json'), rutor: nD, hogern, kvarVidKortetRutor: D.kvarIGiven + D.gar, gar: D.gar, framme: D.framme, vridGrader: D.vridGrader, vridMest: D.mest.grader, handledMest: handledD, sedan}};
}
/** Samlingens fält svansar: slagen och mönstret (dockan/kropp/svans.ts), talen, och för varje kortplats och källa raden från korSvansar. */
const svansarISamlingen = (rader: Svans[]) => ({
  om: 'Vad högern gör från rutan där den står stillast vid kortet, mellan att kortet ligger och att handen går (rörelseschemats A3PnCm; ruta i given, rutaIBytet i givens andra halva, handledInMm hur långt handleden går in i den). grund är givens egen väg hem, som står kvar i givens fil; vridning och direkt är egna filer som börjar i samma ruta, tal för tal och i givens fart, och slutar i A2.3 och A2M. monster säger vilken som spelas: direkt när nästa kort följer från samma källa, vridning före en paus, grunden bara där den väljs; aldrig slump utan frö (dockan/kropp/svans.ts svansFor). Efter direkt måste nästa del vara bytet-p<plats> från samma källa. Kort 3–7 (rader) har ingen svans än. vridMest är grader per ruta som mest, handledMest handen mot underarmen i grader; hemPa, gar (rutan där handen lämnar kortet) och framme är rutor i svansen, och kvarVidKortetRutor hur länge handen står vid kortet, från att det ligger. En persons docka har samma takt som grunddockan.',
  slag: SVANSSLAG, monster: SVANSMONSTER, forval: {kort: 'direkt', paus: 'vridning'}, tal: {vridMest: SVANS.vridMest, vridMestDirekt: SVANS.vridMestDirekt, navenHalls: SVANS.oppna, kvarVidKortetS: SVANS.kvar},
  kortplatser: Object.fromEntries(KORTPLATSER.map(id => [id, Object.fromEntries(rader.filter(s => s.kortplats === id).map(s => [s.kalla, s]))]))});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), val = (namn: string) => { const i = args.indexOf(namn); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
  const l = val('--lyft'), u = val('--ut'); if (l) lyftDir = path.resolve(l); if (u) { utDir = path.resolve(u); mkdirSync(utDir, {recursive: true}); }
  // (dockorna, var och en med samlingen: grunddockan och varje persons docka, grunddockan skalad efter personen)
  const samlingar = [GRUND.name, ...Object.keys(PERSONDOCKOR)];
  // (ett fel i kommandoraden är en rad, inte en stack)
  const stopp = (rad: string): never => { console.error(rad); process.exit(1); };
  if (args.includes('--alla')) { for (const namn of samlingar) korSamling(dollNamed(namn)); }
  else if (args[0] === '--docka') { const namn = args[1]; if (!samlingar.includes(namn)) stopp(`--docka tar grunddockan (${GRUND.name}) eller en persons docka (dockan/kropp/persondockor.ts: ${samlingar.slice(1).join(', ') || 'ingen finns än'}), inte ${namn ?? 'inget namn'}.`); korSamling(dollNamed(namn)); }
  else stopp('Användning: node dockan/verktyg/lyft-till-docka.ts --alla | --docka <namn> [--lyft <mapp>] [--ut <mapp>]');
}
