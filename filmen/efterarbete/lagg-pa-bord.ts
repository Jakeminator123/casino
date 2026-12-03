// Lägger en dealer som är filmad i nyckelfärger (editorns utseende nyckel: grönt överallt) på vårt eget bord: dealern
// och stolen klipps ut ur den gröna filmen och läggs på en bild av bordet ensamt, tagen genom samma kamera, och kortet
// ritas av oss. Bordet, bakgrunden och ljuset är då samma bildpunkter i varje klipp, hur filmmodellen än har ritat det
// gröna, och bara dealern kommer ur filmen (Jakob 2026-11-26: "bordet och allt omkring bli grönt och sedan ska vi lägga
// in den utskurne avataren ovanpå ... tillbaka till 3d-bordet. Så gör väl dealer").
//
//   node filmen/efterarbete/lagg-pa-bord.ts <grön film.mp4> [<fler filmer> …] --platta <bordet ensamt.png>
//        (--ut <film.mp4> | --ut-mapp <mapp>)   flera filmer (klippen ur en tagning) läggs i en körning, med samma namn i mappen
//        [--docka <rörelse.json> [--takt <takt.json>] [--valor H7] [--visa]]   kortet ritas av oss (Kortet nedan): rörelsen
//                         som filmen är gjord efter, och vilken dockruta varje filmruta är (i-dockans-takt.ts --takt; utan
//                         den är filmens ruta dockans ruta). --valor är framsidan med kortatlasens namn (H7, SK, D10 …), och
//                         --visa skriver kortets läge i varje ruta. --rygg-ur-filmen: filmen är gjord med kortets rygg redan
//                         röd med vit kant (dockans film och ankarbilderna med röd rygg); ryggen står kvar ur filmen och bara
//                         framsidan ritas av oss (Kortet nedan). Kortets röda mäts i --sko-ruta
//        [--kortspar <fil.json>]   med --docka: kortets läge i bilden skrivs ruta för ruta (Kortspåret nedan), så att spelet
//                         kan rita kortet självt, med den valör det har, under dealerns film
//        [--skugga 1]     hur mycket av dealerns skugga på filten som läggs på vårt bord (0 ingen, 1 som i filmen, men
//                         aldrig mörkare än SKUGGA_TAK)
//        [--falt <film>]  det rena gröna mäts i den filmen i stället: hela tagningen, när filmen som läggs är ett klipp
//                         ur den (i ett kort klipp ligger skuggan kvar på samma ställe och räknas annars som rent grönt)
//        [--hall 46,52]   de rutorna (räknat från 0) ersätts av rutan före: en ruta som filmmodellen har ritat fel, som när
//                         Kling ritade mannen större på en enda ruta (ruta 46, 2026-11-27)
//        [--egen-sko <bordet med vår sko.png> [--sko-ruta 30]]   skon och kortleken är våra: där den plattan skiljer sig
//                         från --platta i en klump (skon, med en marginal) tas ur filmen bara handen och ärmen (hud, och dealerns
//                         färger där filmen har ändrats sedan --sko-ruta); filmens sko, kortlek och glaskanter byts mot
//                         plattans (domaren 2026-11-27: Klings kortlek blev trappstegig och prickig). Filmens stilla sko
//                         och kortlek mäts i --sko-ruta, där handen inte är vid skon
//        [--utskuren]     ingen platta läggs under: dealern och hans skugga skrivs ut som en utskuren film med genomskinlighet,
//                         som scenens filmlager tar den (scenen/film.ts): VP9 med alfa i WebM (KOD_ALFA, ändelsen .webm), färgen
//                         rak och inte förmultiplicerad, skuggan en svart bildpunkt som är delvis genomskinlig, och allt grönt,
//                         bordet och bakgrunden helt genomskinligt. Med --egen-sko räknas också den klara biten, lådan och
//                         skärkortet (LIVE, upp till sin höjd) till skons område, där bara handen, ärmen och kortet som dras ur
//                         filmen tas, på filmens glas bara det som är minst sju bildpunkter brett (GLAS, SMAL), och dealerns
//                         skugga bara på det som ligger plant (PLAN): scenen har sin egen sko och låda. Arbetet görs i
//                         filmens storlek. Efterarbetet "utskuren" för en rad i filmregistret (filmen/klipp.ts): klippet,
//                         originalet och utfilen,
//                           node filmen/efterarbete/lagg-pa-bord.ts <klipp.mp4> --utskuren --original <original.mp4> --ut <fil.webm>
//                         med plattorna i plattor/, --egen-sko, --sko-ruta 0 och --rygg-ur-filmen som förval, och svarar
//                         {"rutor", "bild": [bredd, höjd], "fil", "efterarbete": {"namn", "version"}} på sista raden (UTSKUREN). Originalet är mätfilmen (--falt): det
//                         rena gröna och filtens eget ljus i varje bildpunkt (REF) mäts över hela tagningen
//
// Spärren mot hål (HAL_GRANS), i båda lägena: det som blev genomskinligt ska hänga ihop med skärmens gröna, bildens kant, skons
// område eller filmens borttagna kort. En ruta med ett hål inne i dealern gör att utfilen tas bort och verktyget stannar med
// kod 1 och säger rutorna; ett trasigt klipp blir aldrig färdigt.
//
// Dealerns färger mäts i filmen själv, inget antas om skjortan: allt som inte är grönt i tagningens första ruta (kortet ligger
// då i skon), utom skons område och spårkortet, är dealern (hud, hår, skjorta och stolen). Det avgör vad som är handen och
// ärmen vid skon och framför vårt kort.
//
// Plattorna ligger fast i filmen/efterarbete/plattor/ (utanför Git): platta-bord-ensamt.png (--platta) och platta-bord-med-sko.png
// (--egen-sko), livebordet genom sin egen kamera i 1728 x 972. De görs om när bordet eller rummet ändras, båda i en
// körning (på en rad): editorn filmar en stilla ruta utan docka, kort, sko och stol, visar skon och filmar en till,
//   node dockan/verktyg/titta.ts --utan docka,kort,sko,stol --kor "(async () => [await window.editor.spelaIn(['spel'], 0, 0, {namn: 'platta-bord-ensamt', stilla: 0.04}), window.editor.visa('sko', true), await window.editor.spelaIn(['spel'], 0, 0, {namn: 'platta-bord-med-sko', stilla: 0.04})])()"
// och för var och en av de två (dockan/inspelningar/<namn>-kameran-grund.mp4) blir rutan plattan och filmen tas bort:
//   ffmpeg -i dockan/inspelningar/<namn>-kameran-grund.mp4 -frames:v 1 -y filmen/efterarbete/plattor/<namn>.png
// Arbetet görs i plattans storlek, och filmen skalas till den. Två knep:
//  - Det gröna mäts i varje ruta för sig, på ett ställe på filten och ett i bakgrunden som ingenting går över i filmen
//    (bordet läses ur table-live.ts LIVE genom livebordets kamera), och varje bildpunkts grönhet räknas mot bordets eller
//    bakgrundens. Utklippet följer då med när filmmodellen låter det gröna glida i ton under en lång tagning.
//  - Skuggan läggs som en kvot: hur mycket mörkare en grön bildpunkt är än det rena gröna på samma ställe (det ljusaste
//    stället har haft under hela filmen, eftersom skuggorna flyttar sig) gånger vårt bord. Skuggan följer då händerna,
//    men bordets egen färg och tryck är våra. Den jämnas bara mellan helt gröna bildpunkter (SV), och den blir aldrig
//    mörkare än SKUGGA_TAK: mjuk och aldrig ogenomskinlig.
//
// Kortet (--docka; Jakob 2026-11-27: inget "rött överlägg", ryggen "ska i och för sig vara mönstrat röd", och kortet
// slätt och lika stort hela filmen). Filmens spårkort (gul rygg, vit framsida, turkos ram, rosa märke, och det grå och
// vita innanför dem) tas bort helt, också dess kant mot det gröna, och vårt eget kort ritas i dess ställe:
// ryggen och framsidan ur kortatlasen som bordets kort (dockan/bygge/modeller/bord/kort/kortatlas.png, samma
// mönstrade röda rygg som korten i vår sko), i kortets riktiga storlek (space.ts CARD) genom livebordets kamera
// (table-live.ts LIVE_CAMERA), med runda hörn, rätt perspektiv och utan kant.
//  - Läget är dockans kort (rörelsens frames[].card) i dockrutan som filmrutan svarar mot, men filmens kort avgör: i varje
//    ruta söks den dockruta (inom 12 rutor) och den förskjutning på filten (högst 12 cm och 40 grader kring lodlinjen) där
//    vårt kort bäst täcker kärnan av filmens kort, så att kortet sitter i handen. Att vårt kort sticker ut över det gröna
//    väger lätt, eftersom filmmodellen ritar kortet mindre än ett riktigt; filmens kort vid dealerns hud väger fyra gånger,
//    eftersom filmmodellens kort inte har ett riktigt korts form och vårt ska ligga där fingrarna håller det. I en ruta där
//    filmens kort inte syns (i skon, bakom handen, på kant) följer kortet dockan med förskjutningen från rutorna omkring.
//    Kortet i skon förskjuts inte: där ligger det som vår sko har det. Läget jämnas över rutan före och efter, ett plant
//    kort under fingret längs en rät linje genom tre rutor åt varje håll, och där kortet ligger still får det ett enda läge.
//  - Filmens kort är också det grå i skugga innanför det (under tummen), men inte grått som når långt ut över kortet (en
//    ärm). Skuggan på filmens kort läggs på vårt som en kvot mot kortets vita, så att tummen har sin skugga på vårt kort.
//  - Fingrarna och handen ligger framför kortet där de täcker det. Där ett finger och filmens gula kort är blandade i
//    samma bildpunkt (kanten mellan dem, och ett finger som är suddigt över kortet) hör bildpunkten till dealern så mycket
//    som dess ton är hud och inte gult (HUD, hudDel), och det gula tas ur dess färg; likadant vid skons mynning mot
//    kortlekens gula. Filmens kort tas bort också där det är utsmetat (blekt gult, eller en fläck av spårfärg blandad i
//    det gröna) och där det är mörkt i handens skugga.
//  - I farten ritas inget kort: där kortet rör sig fort med ryggen mot kameran och filmens kort inte är skarpt (ur skon
//    till bytet) är hand och kort utsmetade i varandra, och filmens egen hand och eget kort står kvar med kortets gula
//    omfärgat till vår rygg (MALA i koden). Att skära isär dem bildpunkt för bildpunkt gav ett prickigt kort med hål.
//  - Med --rygg-ur-filmen (filmen ritar kortets röda rygg själv, också i farten; en persons film med gult spårkort fälldes fyra
//    gånger där hand och kort var utsmetade i varandra, och varken utskärning eller omfärgning höll) ritas, tas bort eller
//    färgas inget kort så länge filmen visar ryggen: filmens röda kort hör till bilden som handen. Kortets röda mäts i
//    filmen själv, på skons nästa kort i rutan med den stilla skon (--sko-ruta), och är aldrig dealerns färg eller hud
//    (kortRott). Vid skon byts filmens stilla kortlek (det röda där i den rutan) mot vår sko, men kortet som dras ut ur
//    mynningen följer med ur filmen: det röda och vita som har ändrats sedan den rutan, utanför den stilla kortleken.
//    Framsidan är filmens spårkort (vit, turkos ram, rosa märke); den söks, tas bort med den röda ryggen intill och ritas av
//    oss som förut, men bara från den första till den sista ruta där filmens framsida är funnen och dockans kort visar
//    framsidan, så att filmens röda rygg och vår framsida aldrig syns samtidigt när filmen ligger före eller efter dockan.
//    Rosa hud (tummen) har kortets ton men är mindre mättad och räknas inte som kortet, och det gulbruna i en hand i skugga
//    eller i farten räknas inte som spårkortets gula rygg, som inte finns. Handens kant mot det gröna i farten skiljs från
//    det gröna mjukt, utan ja eller nej per bildpunkt.
//  - Den del av kortet som ännu är inne i skon (bakom skons front och mellan dess väggar, LIVE.shoe) ritas inte: där
//    syns vår skos nästa kort, och kortet kommer ut genom mynningen under fingrarna.
//  - Kortets ljus: ryggen i skons fönster lika ljus som skons nästa kort i plattan med vår sko, framsidan med samma ljus
//    utan färg, och något mörkare ju mer kortet står på kant. Där kortet rör sig fort blir det suddigt som handen: slutaren
//    är öppen så länge kortet hinner gå den kortare av vägen före och vägen efter rutan (högst en kvarts ruta åt varje håll),
//    så att ett kort som just landar eller just börjar röra sig är skarpt.
//
// Kortspåret (--kortspar, Jakob 2026-12-03: kortens valör ska inte ligga i filmen utan väljas av spelet): för varje ruta där
// vårt kort ritas, kortets fyra hörn i bilden som andelar av bredden och höjden (0–1; hörnen i kortbildens ordning: uppe
// till vänster, nere till vänster, nere till höger, uppe till höger), ett läge per steg av slutaren (flera där kortet rör
// sig: ritade med lika vikt ger de rörelseoskärpan), och sist kortets läge där klippet slutar (vila), också i rummet (c, l,
// n i meter). Med --utskuren har dealerns film då ett hål där filmens eget kort låg, med fingrarna kvar framför, och tummens
// skugga på kortet ligger i filmen som skuggan på filten: den som ritar kortet under filmen får samma bild som vårt ritade
// kort, vilken valör det än är. Filmen behöver inte göras om för en annan valör.
// Kräver FFmpeg på datorn (FFMPEG och FFPROBE pekar ut dem om de inte ligger i sökvägen).
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {CARD, type Vec3} from '../../standarden/space.ts';
import {LIVE, LIVE_CAMERA, liveFrame, liveObstacles, liveShoeCard} from '../../standarden/table-live.ts';

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const forstaVal = process.argv.findIndex((x, i) => i >= 2 && x.startsWith('--')), filmer = process.argv.slice(2, forstaVal < 0 ? undefined : forstaVal), film = filmer[0];
const utskuren = process.argv.includes('--utskuren'), PLATTOR = path.join(import.meta.dirname, 'plattor');
const platta = arg('--platta') ?? (utskuren ? path.join(PLATTOR, 'platta-bord-ensamt.png') : undefined), ut = arg('--ut'), utMapp = arg('--ut-mapp'), skugga = Number(arg('--skugga') ?? '1'), falt = arg('--falt') ?? arg('--original') ?? film, egenSko = arg('--egen-sko') ?? (utskuren ? path.join(PLATTOR, 'platta-bord-med-sko.png') : undefined), skoRuta = Number(arg('--sko-ruta') ?? (utskuren ? '0' : '30')), hall = new Set((arg('--hall') ?? '').split(',').filter(Boolean).map(Number));
const kortsparFil = arg('--kortspar');
const dockFil = arg('--docka'), taktFil = arg('--takt'), valor = (arg('--valor') ?? 'H7').toUpperCase(), visa = process.argv.includes('--visa'), ryggUrFilmen = process.argv.includes('--rygg-ur-filmen') || utskuren;
if (process.argv.includes('--kortfarger')) throw Error('--kortfarger finns inte längre: kortet ritas av oss med --docka <rörelse.json> --takt <takt.json>.');
if (!film || !platta || !(filmer.length === 1 ? ut || utMapp : utMapp) || !(skugga >= 0 && skugga <= 1) || (taktFil && !dockFil)) throw Error('node filmen/efterarbete/lagg-pa-bord.ts <grön film.mp4> [<fler filmer> …] --platta <bordet ensamt.png> (--ut <film.mp4> | --ut-mapp <mapp>) [--docka <rörelse.json> [--takt <takt.json>] [--valor H7] [--rygg-ur-filmen] [--visa]] [--skugga 1] [--falt <hela tagningen.mp4>] [--hall <ruta,ruta>] [--egen-sko <bordet med vår sko.png> [--sko-ruta 30]]');
const FFMPEG = process.env.FFMPEG || 'ffmpeg', FFPROBE = process.env.FFPROBE || 'ffprobe';
const mat = (fil: string) => spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0', fil], {encoding: 'utf8'}).stdout.trim().split(',');
const [W, H] = mat(utskuren ? film : platta).slice(0, 2).map(Number), takt = mat(film)[2];
if (!(W > 0 && H > 0)) throw Error(`${utskuren ? film : platta} gick inte att läsa.`);
if (!takt) throw Error(`${film} gick inte att läsa.`);
const N = W * H * 3, WH = W * H;

/** Filmens (eller bildens) rutor som rå RGB i plattans storlek, en i taget. En film som FFmpeg inte läser till slut, eller
 *  som inte har en enda ruta, kastar: en klippfil som försvann under körningen gav annars en tom utfil och svaret klart
 *  (2026-12-02, när klippen byttes mot nya under en körning). Färgen, som filmen har i halv upplösning (yuv420p), läses
 *  utjämnad (full_chroma_int): läst ruta för ruta om 2 x 2 bildpunkter blev grönheten och därmed dealerns kant trappig. */
async function* rutor(fil: string): AsyncGenerator<Buffer> {
  const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', fil, '-vf', `scale=${W}:${H}:flags=lanczos+full_chroma_int+full_chroma_inp+accurate_rnd`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true});
  const slut = once(p, 'close'); let kvar: Buffer = Buffer.alloc(0), n = 0;
  for await (const bit of p.stdout) { kvar = kvar.length ? Buffer.concat([kvar, bit as Buffer]) : bit as Buffer; while (kvar.length >= N) { yield kvar.subarray(0, N); kvar = kvar.subarray(N); n++; } }
  const [kod] = await slut; if (kod !== 0 || !n) throw Error(`${fil} gick inte att läsa${kod !== 0 ? ` (FFmpeg slutade med kod ${kod})` : ': den har inga rutor'}.`);
}
const ljus = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const LO = 0.12, HI = 0.5;
/** Hur grön en bildpunkt är mot rutans rena gröna (0 inte alls, 1 helt): grönt över det största av rött och blått. */
// Det gröna i djup skugga är lika grönt som det rena, bara mörkare: mätt mot det rena gröna i hela dess ljus räknades det
// som halvt dealer och blev en mörk, trasig rand kring en hand i farten (domaren 2026-11-27). Grönheten mäts därför också mot
// bildpunktens eget ljus (andelen grönt över rött och blått, mot samma andel i det rena gröna, GRON_ANDEL som mäts i varje
// ruta), och den största av de två gäller. Skuggan läggs sedan på vårt bord som en kvot (S). I det nästan svarta (grönt
// högst 24) räknas andelen bara när det gröna står minst fem steg över rött och blått: där är en andel av ett par steg
// bara brus (håret är svart utan grönt i, 10 10 10), men skuggan i armhålan mot det gröna (0 9 0, 1 12 5) är grön och
// blev annars en kolsvart kil mellan armen och kroppen (domaren 2026-11-28).
// Andelen mot eget ljus gäller bara det som har det gröna ljusets egen färg, där rött är lika litet som i det rena gröna
// (ROD_ANDEL, rött mot grönt på filten, mäts i varje ruta): ett mörkt tyg som har fått ett grönt sken från bordet och
// bakgrunden har det grönas andel men inte dess färg, för rött står kvar som i ett grått tyg. Viktors mörka skjorta i skuggan
// intill armen, (23, 29, 21) i Runways film och (18, 30, 16) efter omkodningarna, blev annars genomskinlig i nästan varje
// ruta, ett hål i skjortan i scenen (Jakob 2026-12-02); skuggan i armhålan, (1, 12, 5), har rött som det gröna. Rött över
// det gröna ljusets eget upp till 15 hundradelar av grönt räknas som det gröna, från 35 som tyg, mjukt emellan; andelen mot
// rutans rena gröna (d / ren) gäller som förut.
let GRON_ANDEL = 0.55, ROD_ANDEL = 0.1;
const gron = (r: number, g: number, b: number, ren: number) => { const d = g - Math.max(r, b), e = (r - ROD_ANDEL * g) / Math.max(1, g), farg = Math.min(1, Math.max(0, (0.35 - e) / 0.2));
  const s = Math.max(d / ren, g > 24 || d >= 5 ? farg * d / g / GRON_ANDEL : 0); return s <= LO ? 0 : s >= HI ? 1 : (s - LO) / (HI - LO); };

// Livebordets kamera i arbetets bildpunkter (plattans storlek; bildpunkternas mitt räknas, som i table-live.ts).
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3) => mul(a, 1 / Math.hypot(a[0], a[1], a[2])), lerp = (a: Vec3, b: Vec3, u: number) => add(a, mul(sub(b, a), u));
const RAM = liveFrame(LIVE_CAMERA), sk = W / LIVE_CAMERA.film.width, FOK = LIVE_CAMERA.focalPx * sk, CX = (LIVE_CAMERA.centre.x + 0.5) * sk - 0.5, CY = (LIVE_CAMERA.centre.y + 0.5) * sk - 0.5;
if (Math.abs(H - LIVE_CAMERA.film.height * sk) > 1) throw Error(`Plattan (${W} x ${H}) har inte livebordets bildform (${LIVE_CAMERA.film.width} x ${LIVE_CAMERA.film.height}).`);
/** Var kameran ritar punkten p. */
const se = (p: Vec3): [number, number] => { const d = sub(p, RAM.position), z = Math.max(1e-6, dot(d, RAM.forward)); return [CX + FOK * dot(d, RAM.right) / z, CY - FOK * dot(d, RAM.up) / z]; };

// Bordet i bilden, ur livebordet (table-live.ts LIVE) genom kameran. SKIVA är bordets skiva: filten, relingen runt den (ut till
// relingens bredd i filtens höjd och halva bredden i dess topp) och hyllan bakom dealerns kant vid hans höger, ut till
// relingens yttre kant. Där får dealerns skugga falla, aldrig på golvet eller väggen (Kling 2026-11-27: skuggan lades där
// som ett rutmönster). BORD är skivan och bordets sida under den ner till bildens underkant; där räknas det gröna mot
// filtens gröna, och annars mot bakgrundens.
const {felt, rail, shelf} = LIVE, SKIVA = new Uint8Array(WH), BORD = new Uint8Array(WH);
/** Ligger punkten p på skivan, med relingen ut till w från filtens kant? */
const paSkivan = (p: Vec3, w: number) => (Math.hypot(p[0] - felt.centre[0], p[2] - felt.centre[2]) <= felt.radius + w && p[2] >= felt.edgeZ - w)
  || (p[0] >= felt.centre[0] - felt.radius - rail.width && p[0] <= shelf.left && p[2] <= felt.edgeZ && p[2] >= felt.edgeZ - shelf.back);
/** Var strålen genom bildpunkten (x, y) når höjden h över filten, eller null. */
const nar = (x: number, y: number, h: number): Vec3 | null => { const d = add(RAM.forward, add(mul(RAM.right, (x - CX) / FOK), mul(RAM.up, -(y - CY) / FOK))), t = (h - RAM.position[1]) / d[1]; return t > 0 ? add(RAM.position, mul(d, t)) : null; };
for (let x = 0; x < W; x++) { let ovan = H;
  for (let y = 0; y < H; y++) { const p0 = nar(x, y, 0), p1 = nar(x, y, rail.above); if ((p0 && paSkivan(p0, rail.width)) || (p1 && paSkivan(p1, rail.width / 2))) { SKIVA[y * W + x] = 1; if (y < ovan) ovan = y; } }
  for (let y = ovan; y < H; y++) BORD[y * W + x] = 1; }
// (--utskuren: bara filten själv bär dealerns skugga, mjukt ut mot sin kant (FILT: 0 tre millimeter innanför kanten, 1 en
// och en halv centimeter innanför). Relingens rundning och hyllans mörka golv är ingen skugga, och utan plattan under syntes de
// som ett grått bord i scenen; likaså filtens brus mot sitt eget ljus (REF, nedan; knä: en mörkning upp till sex hundradelar
// räknas inte, över sexton helt, mjukt emellan)
const FILT = new Float32Array(WH), knä = (d: number) => { const u = Math.min(1, Math.max(0, (d - 0.06) / 0.1)); return d * u * u * (3 - 2 * u); };
if (utskuren) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = nar(x, y, 0); if (!p) continue;
  const inne = Math.min(felt.radius - Math.hypot(p[0] - felt.centre[0], p[2] - felt.centre[2]), p[2] - felt.edgeZ); FILT[y * W + x] = Math.min(1, Math.max(0, (inne - 0.003) / 0.012)); }
// Där det rena gröna mäts i varje ruta: en ruta på filten och en i bakgrunden som ingenting går över i filmen. Filtens
// ställen ligger 10 cm innanför relingen mot var och en av spelarnas platser (LIVE.betMarks), framför kortplatserna där
// dealerns händer, korten och skon inte når när han ger; bakgrundens i bildens två övre hörn, om de ligger utanför bordet.
// Av dem tas det som var grönast i sin sämsta ruta under filmen, alltså det som ingenting gick över.
const RUTA = 32, medel = (f: Buffer, x0: number, y0: number) => { let r = 0, g = 0, b = 0; for (let y = y0; y < y0 + RUTA; y++) for (let x = x0; x < x0 + RUTA; x++) { const o = (y * W + x) * 3; r += f[o]; g += f[o + 1]; b += f[o + 2]; } const n = RUTA * RUTA; return [r / n, g / n, b / n]; };
const helt = (x0: number, y0: number, i: Uint8Array, ja: number) => { if (x0 < 0 || y0 < 0 || x0 + RUTA > W || y0 + RUTA > H) return false; for (let y = y0; y < y0 + RUTA; y++) for (let x = x0; x < x0 + RUTA; x++) if (i[y * W + x] !== ja) return false; return true; };
const STALLEN = {filt: LIVE.betMarks.map(m => { const d = Math.hypot(m[0] - felt.centre[0], m[2] - felt.centre[2]), r = felt.radius - 0.1, [x, y] = se([felt.centre[0] + (m[0] - felt.centre[0]) * r / d, 0, felt.centre[2] + (m[2] - felt.centre[2]) * r / d]); return [Math.round(x - RUTA / 2), Math.round(y - RUTA / 2)]; }).filter(([x, y]) => helt(x, y, SKIVA, 1)),
  bakgrund: [[8, 8], [W - 8 - RUTA, 8]].filter(([x, y]) => helt(x, y, BORD, 0))};
// Första varvet: var det gröna mäts (och tagningens första ruta, där dealerns färger mäts, och rutan där skon står orörd).
const samst = {filt: STALLEN.filt.map(() => Infinity), bakgrund: STALLEN.bakgrund.map(() => Infinity)};
let skoBild: Buffer | null = null, forstaBild: Buffer | null = null, varv1 = 0;
for await (const f of rutor(falt)) {
  if (!varv1) forstaBild = Buffer.from(f);
  if (varv1++ === skoRuta) skoBild = Buffer.from(f);
  for (const slag of ['filt', 'bakgrund'] as const) STALLEN[slag].forEach(([x, y], i) => { const [r, g, b] = medel(f, x, y); samst[slag][i] = Math.min(samst[slag][i], g - Math.max(r, b)); });
}
const valt = (slag: 'filt' | 'bakgrund') => { let i = -1; samst[slag].forEach((s, j) => { if (i < 0 || s > samst[slag][i]) i = j; }); if (i < 0 || !(samst[slag][i] > 30)) throw Error(`${falt}: hittar inget rent grönt ${slag === 'filt' ? 'på bordets filt' : 'i bakgrunden'} genom livebordets kamera. Är filmen inspelad i utseendet nyckel vid livebordet?`); return STALLEN[slag][i]; };
const MATT_FILT = valt('filt'), MATT_BAK = valt('bakgrund');
/** Rutans rena gröna: i bakgrunden (ru) och på filten (rn), och filtens ljus. */
const renaGrona = (f: Buffer) => { const u = medel(f, MATT_BAK[0], MATT_BAK[1]), n = medel(f, MATT_FILT[0], MATT_FILT[1]), rn = n[1] - Math.max(n[0], n[2]);
  GRON_ANDEL = Math.max(0.2, rn / Math.max(1, n[1])); ROD_ANDEL = Math.min(0.5, n[0] / Math.max(1, n[1])); return {ru: u[1] - Math.max(u[0], u[2]), rn, ln: ljus(n[0], n[1], n[2]), gu: u, gn: n}; };
if (visa) console.log(`det gröna mäts på filten vid (${MATT_FILT.map(v => v + RUTA / 2).join(', ')}) och i bakgrunden vid (${MATT_BAK.map(v => v + RUTA / 2).join(', ')})`);

// Andra varvet, på var fjärde bildpunkt: bordets rena gröna ljus per ställe (det ljusaste en helt grön bildpunkt där har
// varit under filmen, räknat mot rutans eget gröna på filten så att filmens glidning i ton inte räknas in).
const C = 4, cw = Math.ceil(W / C), ch = Math.ceil(H / C), rent = new Float32Array(cw * ch), iBord = (i: number, j: number) => BORD[Math.min(H - 1, j * C) * W + Math.min(W - 1, i * C)] === 1;
// (--utskuren: dessutom filtens eget ljus i varje bildpunkt, ur högst 32 rutor jämnt över filmen där den är helt grön:
// sju tiondelar upp bland dem, REF. Mot det ljusaste på ett rutnät blev filtens eget mönster och rutnätet en skugga)
const PROV = utskuren ? Math.min(32, varv1) : 0, provSteg = Math.max(1, Math.ceil(varv1 / Math.max(1, PROV))), FILTPROV = new Uint8Array(PROV * WH), REF = new Float32Array(utskuren ? WH : 0);
let varv2 = 0;
for await (const f of rutor(falt)) { const {rn, ln} = renaGrona(f);
  for (let y = 0; y < H; y += C) for (let x = 0; x < W; x += C) { const o = (y * W + x) * 3, r = f[o], g = f[o + 1], b = f[o + 2]; if (!BORD[y * W + x] || gron(r, g, b, rn) < 1) continue; const k = (y / C | 0) * cw + (x / C | 0), l = ljus(r, g, b) / ln; if (l > rent[k]) rent[k] = l; }
  const j = varv2 / provSteg; if (PROV && Number.isInteger(j) && j < PROV) for (let q = 0; q < WH; q++) { if (!FILT[q]) continue; const o = q * 3, r = f[o], g = f[o + 1], b = f[o + 2]; if (gron(r, g, b, rn) >= 1 && g - Math.max(r, b) >= 0.85 * GRON_ANDEL * g) FILTPROV[j * WH + q] = Math.max(1, Math.min(255, Math.round(ljus(r, g, b) / ln * 127))); }
  varv2++; }
if (PROV) { const v: number[] = []; for (let q = 0; q < WH; q++) { if (!FILT[q]) continue; v.length = 0; for (let j = 0; j < PROV; j++) { const x = FILTPROV[j * WH + q]; if (x) v.push(x); }
  if (v.length >= 4) { v.sort((a, b) => a - b); REF[q] = v[Math.min(v.length - 1, Math.floor(v.length * 0.7))] / 127; } }
  // (där ett kort låg under hela mätfilmen fylls filtens ljus i från filten omkring, steg för steg utåt)
  for (let varv = 0, tomma = 1; tomma && varv < 200; varv++) { tomma = 0; const forra = REF.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (!FILT[q] || forra[q] > 0) continue; let s = 0, n = 0;
      for (const p of [q - 1, q + 1, q - W, q + W]) if (forra[p] > 0) { s += forra[p]; n++; } if (n) REF[q] = s / n; else tomma++; } } }
// Ställen på bordet som aldrig var rent gröna (under skon, vid kanten) får grannarnas värde; sedan jämnas fältet ut, så att
// en skugga som låg kvar på ett ställe hela filmen fylls i av det omkring.
for (let varv = 0; varv < 40; varv++) { let tomma = 0; const forra = rent.slice(); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = j * cw + i; if (forra[k] > 0 || !iBord(i, j)) continue; let s = 0, n = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + dx, y = j + dy; if (x < 0 || x >= cw || y < 0 || y >= ch) continue; const v = forra[y * cw + x]; if (v > 0) { s += v; n++; } } if (n) rent[k] = s / n; else tomma++; } if (!tomma) break; }
for (let varv = 0; varv < 3; varv++) { const forra = rent.slice(), R = 6; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { if (!iBord(i, j)) continue; let s = 0, n = 0, m = 0;
  for (let dy = -R; dy <= R; dy += 3) for (let dx = -R; dx <= R; dx += 3) { const x = i + dx, y = j + dy; if (x < 0 || x >= cw || y < 0 || y >= ch || !iBord(x, y)) continue; const v = forra[y * cw + x]; if (v > 0) { s += v; n++; if (v > m) m = v; } }
  if (n) rent[j * cw + i] = (s / n + m) / 2; } }

// Plattorna, och det som är samma för varje film.
const forstaRutan = async (fil: string) => { for await (const f of rutor(fil)) return Buffer.from(f); throw Error(`${fil} gick inte att läsa.`); };
const P = await forstaRutan(platta);
const KOD = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'];
// (--utskuren: VP9 med alfa i WebM, det som Chrome spelar med genomskinlighet och som scenens VideoTexture läser med alfa;
// fast kvalitet utan bithastighetstak, ingen alt-ref, som alfan i VP9 kräver, och samma färgmatris som H.264-filmen)
// (efterarbetet utskuren och dess version, som filmregistret säger det: höjs när utfilen blir en annan)
const UTSKUREN = {namn: 'utskuren', version: 4};
const KOD_ALFA = ['-an', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '16', '-deadline', 'good', '-cpu-used', '1', '-row-mt', '1', '-auto-alt-ref', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
if (utMapp) mkdirSync(utMapp, {recursive: true});
const K = new Float32Array(WH), A = new Float32Array(WH), S = new Float32Array(WH), T = new Float32Array(WH), D = new Uint8ClampedArray(N);
// (skuggan: hur mycket varje bildpunkt säger om den, SV, och hur mörk den högst blir, SKUGGA_KNA och SKUGGA_TAK; se där S jämnas)
const SV = new Float32Array(WH), SKUGGA_KNA = 0.4, SKUGGA_TAK = 0.6;
// (det gröna som når något tydligt grönt, NAD, och kön som letar fram det, KO; dealerns täckning i rutan, TACK, som spärren
// mot hål läser)
const NAD = new Uint8Array(WH), KO = new Int32Array(WH), TACK = new Float32Array(WH);
// (det gröna på stället, för kantens blandning: andelen helt gröna bildpunkter inom sex bildpunkter, LGN, och deras färg, LGR LGG LGB)
const LGN = new Float32Array(WH), LGR = new Float32Array(WH), LGG = new Float32Array(WH), LGB = new Float32Array(WH);
// (och dealerns egen färg på stället: andelen bildpunkter inom sex som inte är gröna alls, LDN, och deras färg, LDR LDG LDB)
const LDN = new Float32Array(WH), LDR = new Float32Array(WH), LDG = new Float32Array(WH), LDB = new Float32Array(WH);
/** Finns både det gröna och dealerns egen färg intill stället q? (Inte i skons område: där avgör masken M vad som är handen.) */
const ldIntill = (q: number) => !SKO[q] && LDN[q] > 0.02 && LGN[q] > 0.02 && LGG[q] - Math.max(LGR[q], LGB[q]) > 8 * LGN[q];
/** Det grönas del i bildpunkten (r, g, b) på stället q mätt mot dealerns egen färg intill (LD) och inte mot ett grått utan
 *  grönt: bildpunktens grönt över rött och grönt över blått som en blandning av det grönas (LG) och dealerns. −1 där inte
 *  båda finns intill. */
const gronMotDealern = (q: number, r: number, g: number, b: number) => { if (!ldIntill(q)) return -1; const n = LGN[q], m = LDN[q];
  const Gr = LGR[q] / n, Gg = LGG[q] / n, Gb = LGB[q] / n, Fu = (LDG[q] - LDR[q]) / m, Fv = (LDG[q] - LDB[q]) / m, u = Gg - Gr - Fu, v = Gg - Gb - Fv;
  return Math.min(1, Math.max(0, ((g - r - Fu) * u + (g - b - Fv) * v) / (u * u + v * v))); };
// Spärren mot hål i dealern: i varje ruta prövas att det som blev genomskinligt hänger ihop med något som är tydligt grönt i
// filmen (skärmen syns där), med bildens kant, med filmens sko och låda eller med filmens kort som tas bort. Det som inte gör
// det är ett hål i dealern, som skjortan i Viktors öppningsgiv i 416 av 449 rutor (2026-12-02: körningen mätte korten och
// sade "inget föll"). Över HAL_GRANS bildpunkter i en ruta blir filmen inte färdig: utfilen tas bort och verktyget stannar
// och säger rutorna, så att ett trasigt klipp aldrig når scenen.
const HAL_GRANS = 30;
// (--utskuren: dealerns täckning, MM, och samma utjämnad, MJ)
const MM = new Float32Array(utskuren ? WH : 0), MJ = new Float32Array(utskuren ? WH : 0);
/** Det rena gröna ljuset på stället (rutnätet `rent`), läst mjukt mellan rutnätets punkter och inte i rutor. */
const rentVid = (x: number, y: number) => { const fx = x / C - 0.5, fy = y / C - 0.5, i = Math.max(0, Math.min(cw - 2, Math.floor(fx))), j = Math.max(0, Math.min(ch - 2, Math.floor(fy))), u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fy - j));
  return (rent[j * cw + i] * (1 - u) + rent[j * cw + i + 1] * u) * (1 - v) + (rent[(j + 1) * cw + i] * (1 - u) + rent[(j + 1) * cw + i + 1] * u) * v || 1; };
/** Fältet v jämnat med en låda på 2R + 1 bildpunkter i båda led. */
const lada = (v: Float32Array, R: number) => { const n = 2 * R + 1;
  for (let y = 0; y < H; y++) { const r0 = y * W; let s = 0; for (let x = -R; x <= R; x++) s += v[r0 + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { T[r0 + x] = s / n; s += v[r0 + Math.min(W - 1, x + R + 1)] - v[r0 + Math.max(0, x - R)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y <= R; y++) s += T[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { v[y * W + x] = s / n; s += T[Math.min(H - 1, y + R + 1) * W + x] - T[Math.max(0, y - R) * W + x]; } } };
// Vår egen sko (--egen-sko): plattan med skon, och skons område där den skiljer sig från plattan utan sko, med marginal.
const P2 = egenSko ? await forstaRutan(egenSko) : null, SKO = new Uint8Array(WH), M = new Float32Array(WH), M2 = new Float32Array(WH);
if (P2) { const s = new Float32Array(WH); for (let q = 0; q < WH; q++) { const o = q * 3; s[q] = Math.abs(P2[o] - P[o]) + Math.abs(P2[o + 1] - P[o + 1]) + Math.abs(P2[o + 2] - P[o + 2]) > 24 ? 1 : 0; }
  // (bara där plattorna skiljer sig i en klump, i minst tre tiondelar av rutan 5 x 5 kring bildpunkten: de skiljer sig också
  // i enstaka bildpunkter ute på filten, renderingens brus, och varje sådan blev en skarp ruta av skons område, utan skugga
  // och med bara hud ur filmen, i handens skugga och kortet vid plats 4 och 5, 2026-12-02)
  lada(s, 2); for (let q = 0; q < WH; q++) s[q] = s[q] > 0.3 ? 1 : 0;
  lada(s, 6); for (let q = 0; q < WH; q++) SKO[q] = s[q] > 0.02 ? 1 : 0; }
// (--utskuren: skon, den klara biten, lådan och skärkortet ur livebordet, upp till sin höjd och med sex bildpunkters marginal,
// hör också till skons område; scenen ritar sina egna, och ingenting av filmens får synas)
// (den klara biten och skärkortet ligger plant på filten, PLAN: dealerns skugga faller över dem som över filten. Utan skugga
// där blev de skarpa ljusa rutor i armens skugga, 2026-12-02; bara skon och lådan står upp ur den)
const PLAN = new Uint8Array(WH);
if (P2 && utskuren) for (const o of liveObstacles()) {
  const h = o.name === 'skon' ? LIVE.shoe.backHeight : o.name === 'lådan' ? LIVE.box.height : 0.004, m = 6, kors = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const p = [...o.outline, ...o.outline.map(v => [v[0], h, v[2]] as Vec3)].map(se).sort((a, b) => a[0] - b[0] || a[1] - b[1]), lo: [number, number][] = [], hi: [number, number][] = [];
  for (const q of p) { while (lo.length >= 2 && kors(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && kors(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  const hull = [...lo.slice(0, -1), ...hi.slice(0, -1)], x0 = Math.max(0, Math.floor(p[0][0] - m)), x1 = Math.min(W - 1, Math.ceil(p[p.length - 1][0] + m)), ys = p.map(v => v[1]), y0 = Math.max(0, Math.floor(Math.min(...ys) - m)), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys) + m));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (hull.every((a, i) => { const b = hull[(i + 1) % hull.length]; return kors(a, b, [x, y]) >= -m * Math.hypot(b[0] - a[0], b[1] - a[1]); })) { const q = y * W + x; PLAN[q] = h > 0.004 ? 0 : SKO[q] ? PLAN[q] : 1; SKO[q] = 1; } }
/** Spårkortets färger i filmen (gul rygg, vit framsida, turkos ram), också mjukt blandade som en filmmodell ritar dem. */
const kortFarg = (r: number, g: number, b: number) => (r > 100 && Math.min(r, g) - b > 25 && b < 0.65 * g) || (Math.min(r, g, b) > 190 && Math.max(r, g, b) - Math.min(r, g, b) < 40) || (b > 120 && r < 0.72 * g && g > 0.86 * b);
if ((P2 || ryggUrFilmen) && !skoBild) throw Error(`--sko-ruta ${skoRuta} finns inte i ${falt}.`);
// Kortets röda (--rygg-ur-filmen): ryggen på skons nästa kort i skons fönster (liveShoeCard), sex tiondelar av kortet kring
// dess mitt, i rutan med den stilla skon (--sko-ruta), utan det gröna och det som inte är tydligt rött (glasets kanter).
let ROD: Ton | null = null, RODMATT = 0, RODLJUS = 0;
if (ryggUrFilmen && skoBild) { const sc = liveShoeCard(), {ru, rn} = renaGrona(skoBild), s = [0, 0, 0]; let n = 0;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const [x, y] = se(add(sc.centre, add(mul(sc.long, (i / 20 - 0.5) * 0.6 * CARD.height), mul(sc.short, (j / 20 - 0.5) * 0.6 * CARD.width)))), q = Math.round(y) * W + Math.round(x), o = q * 3, r = skoBild[o], g = skoBild[o + 1], b = skoBild[o + 2];
    if (q < 0 || q >= WH || gron(r, g, b, BORD[q] ? rn : ru) > 0 || r < Math.max(g, b) + 30) continue; s[0] += r; s[1] += g; s[2] += b; n++; }
  if (n < 40) throw Error(`--rygg-ur-filmen: hittar inte kortets röda rygg i skons fönster i ruta ${skoRuta} av ${falt}. Är kortets rygg röd i filmen, och står skon orörd i den rutan (--sko-ruta)?`);
  const f = s.map(v => v / n); ROD = [f[0] - f[1], f[1] - f[2]]; RODMATT = ROD[0] / f[0]; RODLJUS = f[0]; if (visa) console.log(`kortets röda i filmen: ${f.map(Math.round).join(', ')} (${n} punkter i skons fönster)`); }

// ---- kortet (--docka) ---------------------------------------------------------------------------------------------------
type Kort = {c: Vec3; l: Vec3; n: Vec3};
/** Kortets läge i en filmruta: dockruta t (med bråk), flyttat dx och dz meter på filten och vridet v radianer kring lodlinjen. */
type Lage = {t: number; dx: number; dz: number; v: number};
const rorelse = dockFil ? JSON.parse(readFileSync(dockFil, 'utf8')) as {frameCount: number; frames: {card: Kort}[]} : null, SIST = rorelse ? rorelse.frames.length - 1 : 0;
const ankare = taktFil ? (JSON.parse(readFileSync(taktFil, 'utf8')) as {ankare: {dockruta: number; filmruta: number}[]}).ankare : null;
if (ankare && ankare.length < 2) throw Error(`${taktFil}: färre än två ankare.`);
/** Dockrutan som filmrutan f svarar mot: rakt mellan ankarna i --takt, annars samma ruta. */
const dockrutaVid = (f: number) => { if (!ankare) return Math.min(SIST, f); let i = 0; while (i < ankare.length - 2 && f > ankare[i + 1].filmruta) i++;
  const a = ankare[i], b = ankare[i + 1]; return Math.max(0, Math.min(SIST, a.dockruta + (f - a.filmruta) * (b.dockruta - a.dockruta) / (b.filmruta - a.filmruta))); };
/** Dockans kort vid dockruta t: mitten rakt mellan rutorna, riktningarna mjukt. */
const dockKort = (t: number): Kort => { const F = rorelse!.frames, i = Math.max(0, Math.min(SIST, Math.floor(t))), j = Math.min(SIST, i + 1), u = Math.max(0, Math.min(1, t - i)), a = F[i].card, b = F[j].card;
  const l = unit(lerp(a.l, b.l, u)), n0 = lerp(a.n, b.n, u); return {c: lerp(a.c, b.c, u), l, n: unit(sub(n0, mul(l, dot(n0, l))))}; };
/** Kortet i läget L. Förskjutningen gäller fullt först när dockans kort har lämnat sitt första läge med 2 cm: i skon ligger kortet som vår sko har det. */
const kortVid = (L: Lage): Kort => { const k = dockKort(L.t), w = Math.min(1, Math.hypot(...sub(k.c, rorelse!.frames[0].card.c)) / 0.02), c = Math.cos(L.v * w), s = Math.sin(L.v * w);
  const r = (p: Vec3): Vec3 => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; return {c: [k.c[0] + L.dx * w, k.c[1], k.c[2] + L.dz * w], l: r(k.l), n: r(k.n)}; };
/** Kortets fyra hörn i bilden, runt om. */
const horn = (k: Kort) => { const a = cross(k.n, k.l), h = CARD.height / 2, w = CARD.width / 2; return [[-h, -w], [h, -w], [h, w], [-h, w]].map(([u, v]) => se(add(k.c, add(mul(k.l, u), mul(a, v))))); };
/** Kortets längd i bilden: den längre diagonalen mellan hörnen. */
const langd = (q: [number, number][]) => Math.max(Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]), Math.hypot(q[3][0] - q[1][0], q[3][1] - q[1][1]));
/** Ligger (x, y) i den konvexa fyrhörningen q? */
const iFyra = (q: [number, number][], x: number, y: number) => { let pos = 0, neg = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) & 3], c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c > 0) pos++; else if (c < 0) neg++; } return !pos || !neg; };
type Lada = {x0: number; y0: number; x1: number; y1: number};
const ladaKring = (pts: [number, number][], marg: number): Lada => ({x0: Math.max(0, Math.floor(Math.min(...pts.map(p => p[0])) - marg)), y0: Math.max(0, Math.floor(Math.min(...pts.map(p => p[1])) - marg)), x1: Math.min(W, Math.ceil(Math.max(...pts.map(p => p[0])) + marg + 1)), y1: Math.min(H, Math.ceil(Math.max(...pts.map(p => p[1])) + marg + 1))});
// Skons front: en punkt bakom den och mellan skons väggar är inne i skon.
const [fd, fp, , td] = LIVE.shoe.frontCorners as Vec3[], langs = sub(fp, fd), bred = Math.hypot(...langs), framUt = (() => { const n = unit(cross(langs, sub(td, fd))); return dot(sub(LIVE.shoe.foot.back, fd), n) > 0 ? mul(n, -1) : n; })();
const iSkon = (p: Vec3) => { const d = sub(p, fd), s = dot(d, langs) / bred, b = dot(d, framUt); return b < 0 && b > -LIVE.shoe.length - 0.02 && s > -0.004 && s < bred + 0.004 && p[1] < LIVE.shoe.backHeight + 0.01; };
// Kortatlasen: 13 x 5 rutor, spader, hjärter, ruter och klöver ess till kung, och sist baksidan; i linjärt ljus.
const ATLAS = path.join(import.meta.dirname, '../../dockan/bygge/modeller/bord/kort/kortatlas.png'), RANGER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], farg = 'SHDC'.indexOf(valor[0]), rang = RANGER.indexOf(valor.slice(1));
if (rorelse && (farg < 0 || rang < 0)) throw Error(`--valor ${valor}: färgen S, H, D eller C och valören A, 2–10, J, Q eller K, som H7 eller SK.`);
const LIN = Float32Array.from({length: 256}, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const tillByte = (l: number) => { const c = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, c * 255)); };
type Bild = {w: number; h: number; px: Float32Array};
const cellen = (i: number): Bild => { const [aw, ah] = mat(ATLAS).slice(0, 2).map(Number), w = Math.round(aw / 13), h = Math.round(ah / 5);
  const raw = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', ATLAS, '-vf', `crop=${w}:${h}:${(i % 13) * w}:${Math.floor(i / 13) * h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 1 << 28, windowsHide: true}).stdout as Buffer;
  if (!raw || raw.length !== w * h * 3) throw Error(`${ATLAS} gick inte att läsa.`); return {w, h, px: Float32Array.from(raw, v => LIN[v])}; };
const FRAM = rorelse ? cellen(farg * 13 + rang) : null, RYGG = rorelse ? cellen(52) : null;
/** Bilden läst mjukt i (x, y), in i ut. */
const prov = (B: Bild, x: number, y: number, ut: number[]) => { x = Math.max(0, Math.min(B.w - 1.001, x)); y = Math.max(0, Math.min(B.h - 1.001, y)); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = (j * B.w + i) * 3, o2 = o + B.w * 3;
  for (let c = 0; c < 3; c++) ut[c] = (B.px[o + c] * (1 - u) + B.px[o + 3 + c] * u) * (1 - v) + (B.px[o2 + c] * (1 - u) + B.px[o2 + 3 + c] * u) * v; };
// Kortets ljus mot plattan: skons nästa kort (liveShoeCard, ryggen ut) i plattan med vår sko mot kortatlasens rygg, som en
// förstärkning och ett neutralt lyft lika i alla färger (olika förstärkning per färg gör kortets vita kant turkos).
const vinkelLjus = (syns: Vec3) => 0.8 + 0.2 * Math.max(0, syns[1]);
let ljusGang = 1, ljusLyft = 0;
if (rorelse && P2) { const s = liveShoeCard(), q = horn({c: s.centre, l: s.long, n: mul(s.out, -1)}), mx = q.reduce((a, p) => a + p[0] / 4, 0), my = q.reduce((a, p) => a + p[1] / 4, 0), inre = q.map(([x, y]) => [mx + (x - mx) * 0.6, my + (y - my) * 0.6] as [number, number]), b = ladaKring(inre, 0);
  const pm = [0, 0, 0], am = [0, 0, 0]; let n = 0; for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) if (iFyra(inre, x, y)) { const o = (y * W + x) * 3; for (let c = 0; c < 3; c++) pm[c] += LIN[P2[o + c]]; n++; }
  let m = 0; for (let y = RYGG!.h * 0.2 | 0; y < RYGG!.h * 0.8; y++) for (let x = RYGG!.w * 0.2 | 0; x < RYGG!.w * 0.8; x++) { const o = (y * RYGG!.w + x) * 3; for (let c = 0; c < 3; c++) am[c] += RYGG!.px[o + c]; m++; }
  // (plattan = förstärkning gånger atlasen plus lyft, minsta kvadrat över de tre färgerna, i kortets eget ljus i fönstret)
  if (n > 20) { const l = vinkelLjus(s.out), p = pm.map(x => x / n / l), a = am.map(x => x / m), ma = (a[0] + a[1] + a[2]) / 3, mp = (p[0] + p[1] + p[2]) / 3;
    const kov = a.reduce((s, x, c) => s + (x - ma) * (p[c] - mp), 0), va = a.reduce((s, x) => s + (x - ma) ** 2, 0); ljusGang = Math.max(0.2, kov / va); ljusLyft = Math.max(0, mp - ljusGang * ma); }
  if (visa) console.log(`kortets ljus: förstärkning ${ljusGang.toFixed(2)}, lyft ${ljusLyft.toFixed(3)} (skons kort i plattan över ${n} bildpunkter)`); }
/** Vår kortryggs medelfärg som den ritas (kortatlasens rygg i kortets ljus), för kortet som färgas om i farten (se Kortet). */
const RYGGFARG: number[] = RYGG ? (() => { const s = [0, 0, 0]; let n = 0; for (let y = RYGG.h * 0.2 | 0; y < RYGG.h * 0.8; y++) for (let x = RYGG.w * 0.2 | 0; x < RYGG.w * 0.8; x++) { const o = (y * RYGG.w + x) * 3; for (let c = 0; c < 3; c++) s[c] += RYGG.px[o + c]; n++; }
  return s.map(v => tillByte(Math.min(1, v / n * ljusGang + ljusLyft))); })() : [190, 60, 60];
/** Så många bildpunkter på en halv ruta rör sig kortet minst när det räknas som i farten. */
const FART = 8;
/** Spårkortets gula rygg, också blekt av rörelseoskärpa (Kling 2026-11-27: kortet i farten var 245, 214, 122, och
 * verktyget såg det då inte och ritade vårt kort efter dockan, bredvid handen): blått under hälften av grönt, eller upp till
 * 0,62 av grönt när rött och grönt är nära varandra, vilket hud och hud blandad med det gröna inte är. */
const gul = (r: number, g: number, b: number) => r > 100 && Math.min(r, g) - b > 25 && (b < 0.5 * g || (b < 0.62 * g && r - g < 0.2 * r));
/** Filmens kortrygg är gul: inte med --rygg-ur-filmen, där ryggen är röd. Hud i skugga och hud blandad med det gröna i farten
 * har samma gulbruna ton (Kling 2026-11-27: tummens och nävens undersida i farten, 168, 151, 89 och 112, 107, 60) och
 * togs annars bort som kortet. */
const kortGul = (r: number, g: number, b: number) => !ryggUrFilmen && gul(r, g, b);
/** Spårkortets egna färger (gul rygg, turkos ram, rosa märke), också mjukt blandade och blekta mot det vita (ramen blir
 * ljust turkos: grönt och blått lika, rött under). */
const sparFarg = (r: number, g: number, b: number) => kortGul(r, g, b) || (b > 120 && r < 0.72 * g && g > 0.86 * b) || (r > 140 && b > 110 && g < Math.min(r, b) - 30)
  || (Math.min(g, b) > 170 && Math.abs(g - b) < 12 && r < Math.min(g, b) - 10) || (b > 50 && r < 0.6 * Math.min(g, b) && g > 0.8 * b && g < 1.25 * b);
/** Vitt eller grått utan färg, ljusare än min (kortets framsida, också i skugga; och en ljus skjorta). */
const graVit = (r: number, g: number, b: number, min: number) => Math.min(r, g, b) > min && Math.max(r, g, b) - Math.min(r, g, b) < 35;
/** Hur stor del av bildpunktens ton som är kortets röda rygg (0–1), när tonen ses som dealerns hud (HUD) plus kortets röda
 * (ROD, --rygg-ur-filmen); 0 utan den och för det som inte är varmt. Hud har grönt tydligt över blått, kortets röda inte,
 * hur blekt (mot kortets vita kant) eller mörkt det än är. */
const rodDel = (r: number, g: number, b: number) => { if (!ROD || r < g + 15) return 0; const u = r - g, v = g - b, det = HUD.ton[0] * ROD[1] - ROD[0] * HUD.ton[1]; if (Math.abs(det) < 200) return 0;
  const s = (u * ROD[1] - ROD[0] * v) / det, a = (HUD.ton[0] * v - HUD.ton[1] * u) / det; return a <= 0 ? 0 : s <= 0 ? 1 : a / (s + a); };
/** Kortets röda rygg: mer än sex tiondelar kortets ton (hellre hud än kort när det är oklart), mättad närmare kortets röda än
 * dealerns hud (rött över grönt mot rött, mitt emellan de två mätta): rosa hud har samma ton som kortet, grönt och blått
 * lika (en persons tumme 243, 182, 182 där den ligger på kortet, 2026-11-27, som skars bort som kortet och blev ett hack), och en
 * vit hand eller skjorta med ett rosa skimmer av kortet är inte kortet; och minst sex tiondelar så ljust som kortets röda
 * i filmen. Stolens rygg har samma ton men är mörk (rött 41–97 mot kortets 150–250 i en persons film 2026-11-27): utan
 * ljusgränsen räknades stolen som kort, föll ur dealerns färger och skars bort när framsidan ritades. */
const kortRott = (r: number, g: number, b: number) => r >= 0.6 * RODLJUS && rodDel(r, g, b) > 0.6 && (r - g) / r >= (RODMATT + (HUD.farg[0] - HUD.farg[1]) / HUD.farg[0]) / 2;
/** Hud: varm, inte gul, inte kortets vita, inte rosa som märket och inte kortets röda rygg. */
const hud = (r: number, g: number, b: number) => r > 80 && r > g + 20 && r - b > 25 && b > 0.68 * g && b <= g + 8 && g > 0.6 * r && (Math.min(r, g) < 190 || b > 0.75 * g) && Math.min(r, g, b) < 225 && !kortRott(r, g, b);
// Dealerns färger (se huvudet): färgerna, utan det gröna som spiller över, i rutor om 16 steg per färg, där minst 3 på 10 000
// av den första rutans inre bildpunkter ligger (inte vid det gröna, inte vid spårkortet, inte i skons område), och rutorna
// ett steg bort i en enda färg, men inte en annan färgton eller det vitaste (kortets gula blandat i det gröna blir annars
// en ljusgrå skjorta, och kortets vita framsida en vit skjortas högdager).
const fack = (r: number, g: number, b: number) => (r >> 4) << 8 | (g >> 4) << 4 | b >> 4, PERSON = new Uint8Array(4096);
// Finger och gult kort i samma bildpunkt (kanten mellan dem, och ett finger som är suddigt över kortet). En färgs ton utan
// grått är rött över grönt och grönt över blått; den är densamma hur blek eller mörk färgen än är. Tonen ses som en blandning
// av dealerns hud (HUD, mätt i första rutan) och det gula (filmens kort i rutan, eller skons kortlek), och bildpunkten hör
// till dealern så mycket som den är hud: under 0,3 inte alls, över 0,8 helt. Förut avgjordes det med ja eller nej, och
// fingrarna över vårt kort blev borta eller fick gula flagor (domaren 2026-11-27: kortet "ligger ovanpå fingrarna").
type Ton = [number, number];
const HUD = {ton: [55, 30] as Ton, farg: [213, 158, 128], ljus: 170};
/** Det gula i ett område: medelfärgen över de gula bildpunkterna (minst 30), eller null. */
const gulFargI = (bild: Uint8Array | Uint8ClampedArray, med: (q: number) => boolean, b: Lada): number[] | null => { const s = [0, 0, 0]; let n = 0;
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; if (!med(q)) continue; const o = q * 3, r = bild[o], g = bild[o + 1], bl = bild[o + 2]; if (gul(r, g, bl)) { s[0] += r; s[1] += g; s[2] += bl; n++; } }
  return n >= 30 ? s.map(v => v / n) : null; };
const tonAv = (f: number[]): Ton => [f[0] - f[1], f[1] - f[2]];
/** Det gula i ett område som ton, eller null. */
const gultI = (bild: Uint8Array | Uint8ClampedArray, med: (q: number) => boolean, b: Lada): Ton | null => { const f = gulFargI(bild, med, b); return f ? tonAv(f) : null; };
/** Hur stor del av bildpunktens ton som är det gula Y (0–1), när tonen ses som hud plus gult; 0 för det kalla. */
const gulDel = (r: number, g: number, b: number, Y: Ton) => { const u = r - g, v = g - b, det = HUD.ton[0] * Y[1] - Y[0] * HUD.ton[1]; if (r < g - 5 || Math.abs(det) < 200) return 0;
  return Math.max(0, Math.min(1, (HUD.ton[0] * v - HUD.ton[1] * u) / det)); };
/** Hur stor del av bildpunkten som är dealerns hud (0–1) när dess ton är en blandning av hud och det gula Y, eller null när
 * den inte är en sådan blandning (kall eller grå). */
const hudDel = (r: number, g: number, b: number, Y: Ton) => { const u = r - g, v = g - b, det = HUD.ton[0] * Y[1] - Y[0] * HUD.ton[1]; if (r < g - 5 || Math.abs(det) < 200) return null;
  const s = Math.max(0, (Y[1] * u - Y[0] * v) / det), a = Math.max(0, (HUD.ton[0] * v - HUD.ton[1] * u) / det); if (s + a < 0.25) return null;
  return Math.max(0, Math.min(1, (s / (s + a) - 0.3) / 0.5)); };
/** Det gula som är kvar i en bildpunkt som delvis är hud tas ned: blått minst tre fjärdedelar av grönt (bildpunktens eget
 * ljus och mönster står kvar; att måla den i hudens färg gav rosa och orange fläckar, domaren 2026-11-27). */
const utanGult = (o: number) => { if (D[o + 2] < 0.75 * D[o + 1]) D[o + 2] = 0.75 * D[o + 1]; };
if (P2 || rorelse) { const f = forstaBild!, {ru, rn} = renaGrona(f), gr = new Uint8Array(WH), sp = new Float32Array(WH), n = new Float64Array(4096), h = [0, 0, 0]; let alla = 0, hn = 0;
  for (let q = 0; q < WH; q++) { const o = q * 3, r = f[o], b = f[o + 2]; let g = f[o + 1]; gr[q] = gron(r, g, b, BORD[q] ? rn : ru) > 0 ? 1 : 0; if (g > Math.max(r, b)) g = Math.max(r, b); sp[q] = !gr[q] && sparFarg(r, g, b) ? 1 : 0; }
  lada(sp, 12);
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const q = y * W + x; if (gr[q] || gr[q - 3] || gr[q + 3] || gr[q - 3 * W] || gr[q + 3 * W] || sp[q] > 0 || SKO[q]) continue;
    const o = q * 3, r = f[o], b = f[o + 2], g = Math.min(f[o + 1], Math.max(r, b)); if (kortRott(r, g, b)) continue;   // (kortets röda rygg, --rygg-ur-filmen, är aldrig dealern)
    n[fack(r, g, b)]++; alla++; if (hud(r, g, b)) { h[0] += r; h[1] += g; h[2] += b; hn++; } }
  if (hn > 200) { HUD.farg = h.map(v => v / hn); HUD.ton = [HUD.farg[0] - HUD.farg[1], HUD.farg[1] - HUD.farg[2]]; HUD.ljus = ljus(HUD.farg[0], HUD.farg[1], HUD.farg[2]); }
  const minst = Math.max(8, alla * 3e-4);
  for (let i = 0; i < 4096; i++) { if (n[i] < minst) continue; const r = i >> 8, g = (i >> 4) & 15, b = i & 15;
    for (const [dr, dg, db] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const R = r + dr, G = g + dg, B = b + db; if (R >= 0 && R < 16 && G >= 0 && G < 16 && B >= 0 && B < 16 && !kortRott(R * 16 + 8, G * 16 + 8, B * 16 + 8)) PERSON[R << 8 | G << 4 | B] = 1; } }
  if (visa) console.log(`dealerns färger: ${PERSON.reduce((s, v) => s + v, 0)} av 4096 färgrutor, ur ${alla} bildpunkter i första rutan; huden ${HUD.farg.map(v => Math.round(v)).join(', ')} (${hn} bildpunkter)`); }
/** Kortets färger i filmen: spårkortets, eller med --rygg-ur-filmen kortets röda rygg och dess vita kant. */
const kortetsFarg = (r: number, g: number, b: number) => ryggUrFilmen ? kortRott(r, g, b) || graVit(r, g, b, 150) : kortFarg(r, g, b);
// Filmens stilla kortlek (DEKK): kortfärgat i skons område i en ruta där handen inte är vid skon (--sko-ruta, 30), med
// marginal; med --rygg-ur-filmen bara kortets röda (skons glaskanter och den klara biten framför den är lika vita som kortets
// kant, och kortet som dras ut över dem skars annars bort). Kortfärgat utanför den är kortet som dras. STILL är den rutan
// utan det gröna som spiller över.
const DEKK = new Uint8Array(WH), STILL = new Uint8Array(P2 ? N : 0);
if (P2 && skoBild) { const d = new Float32Array(WH);
  for (let q = 0; q < WH; q++) { const o = q * 3; let r = skoBild[o], g = skoBild[o + 1], b = skoBild[o + 2]; if (g > Math.max(r, b)) g = Math.max(r, b); STILL[o] = r; STILL[o + 1] = g; STILL[o + 2] = b; d[q] = SKO[q] && (ryggUrFilmen ? kortRott(r, g, b) : kortFarg(r, g, b)) ? 1 : 0; }
  lada(d, 3); for (let q = 0; q < WH; q++) DEKK[q] = d[q] > 0.02 ? 1 : 0; }
// (--utskuren: filmens glas, GLAS: det i skons område som i rutan med den stilla skon varken är helt grönt eller kortets röda,
// alltså skons och lådans glaskanter och den klara biten. Där säger bildpunktens färg inte om handen ligger över: glaset i
// fingrarnas skugga blir skjortans grå, och dess kanter speglar huden och blir hud, så att glaskanten följde med fingret som
// ett grått streck (2026-12-02); se SMAL nedan)
const GLAS = new Uint8Array(utskuren && P2 ? WH : 0), SMAL = 3, OPP = new Float32Array(utskuren && P2 ? WH : 0), OPP2 = new Float32Array(utskuren && P2 ? WH : 0);
if (utskuren && P2 && skoBild) { const {ru, rn} = renaGrona(skoBild);
  for (let q = 0; q < WH; q++) { const o = q * 3; GLAS[q] = SKO[q] && !kortRott(STILL[o], STILL[o + 1], STILL[o + 2]) && gron(skoBild[o], skoBild[o + 1], skoBild[o + 2], BORD[q] ? rn : ru) < 1 ? 1 : 0; } }
/** Avståndet i bildpunkter från varje bildpunkt där ja är 1 till den närmaste där ja är 0, i v (rakt 3, snett 4, i tredjedelar:
 *  nära det raka avståndet åt alla håll). */
const avstand = (ja: Float32Array, v: Float32Array) => { for (let q = 0; q < WH; q++) v[q] = ja[q] ? 1e7 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; if (!v[q]) continue; let d = v[q]; if (x > 0) d = Math.min(d, v[q - 1] + 3);
    if (y > 0) { d = Math.min(d, v[q - W] + 3); if (x > 0) d = Math.min(d, v[q - W - 1] + 4); if (x < W - 1) d = Math.min(d, v[q - W + 1] + 4); } v[q] = d; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const q = y * W + x; if (!v[q]) continue; let d = v[q]; if (x < W - 1) d = Math.min(d, v[q + 1] + 3);
    if (y < H - 1) { d = Math.min(d, v[q + W] + 3); if (x < W - 1) d = Math.min(d, v[q + W + 1] + 4); if (x > 0) d = Math.min(d, v[q + W - 1] + 4); } v[q] = d; }
  for (let q = 0; q < WH; q++) v[q] /= 3; };
/** Kortlekens färg i skon som fingrarna vid mynningen blandas med: det gula, eller kortets röda (--rygg-ur-filmen). */
const DEKK_GULT = !P2 ? null : ryggUrFilmen ? ROD : gultI(STILL, q => DEKK[q] === 1, {x0: 0, y0: 0, x1: W, y1: H});
/** Dealerns (färgen utan det gröna som spiller över): hud, eller dealerns färger mätta i filmen. Säkert dealerns är en
 * bildpunkt först när den är hud eller har dealerns färg utan något grönt inblandat (rent: kortets kant blandad i det gröna
 * kan få en ljus skjortas färg). */
const person = (r: number, g: number, b: number, rent = true) => hud(r, g, b) || (rent && PERSON[fack(r, g, b)] === 1);
/** Dealerns färger mjukt (0–1): färgrutorna lästa rakt mellan sina mittpunkter i alla tre färgerna, så att gränsen mellan
 * hans färger och andra inte går i trappsteg om 16. */
const personMjuk = (r: number, g: number, b: number) => { const fr = Math.max(0, Math.min(14.999, r / 16 - 0.5)), fg = Math.max(0, Math.min(14.999, g / 16 - 0.5)), fb = Math.max(0, Math.min(14.999, b / 16 - 0.5));
  const ir = fr | 0, ig = fg | 0, ib = fb | 0, ur = fr - ir, ug = fg - ig, ub = fb - ib; let s = 0;
  for (let dr = 0; dr < 2; dr++) for (let dg = 0; dg < 2; dg++) for (let db = 0; db < 2; db++) s += PERSON[(ir + dr) << 8 | (ig + dg) << 4 | (ib + db)] * (dr ? ur : 1 - ur) * (dg ? ug : 1 - ug) * (db ? ub : 1 - ub);
  return s; };
// Filmens kort i en ruta, inom en låda: SPAR 1 är kortet, 2 helt grönt, 0 annat. Kortet är spårfärgerna (i skons område bara
// det gula som inte är filmens stilla kortlek) och det vita och grå som hänger ihop med dem. Det vita och grå som har
// dealerns färger räknas bara innanför kortet: i det konvexa höljet kring spårfärgernas kärna (spårkortets ram går runt
// båda sidor), med en tolftedels kortlängds marginal (fingrar över ramen skär höljets hörn), eller i vårt eget kort (inne). En ljus skjorta är lika vit och grå som kortets
// framsida och skiljs bara så, av var den ligger: utanför kortet följer den aldrig med. Vitt som dealern inte har följer
// kortet också utanför höljet (Kling ritar ibland ramen bara på två sidor).
const SPAR = new Uint8Array(WH), KAR = new Uint8Array(WH), DEL = new Int32Array(WH), NARA = new Float32Array(WH), SKUG = new Float32Array(WH), stack: number[] = [];
/** Det konvexa höljet (moturs i bilden) kring kärnans största del och de delar som är minst en tiondel så stora och ligger
 * inom ett korts längd d från den: kärnans inre (kärnan på alla fyra sidor), så att en tunn gul eller turkos kant längs
 * handen eller skjortan inte räknas. */
const holje = (b: Lada, d: number): [number, number][] => {
  const delar: {n: number; mx: number; my: number; pts: [number, number][]}[] = []; DEL.fill(0, b.y0 * W, b.y1 * W);
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q0 = y * W + x; if (!KAR[q0] || DEL[q0]) continue;
    const del = {n: 0, mx: 0, my: 0, pts: [] as [number, number][]}, rad = new Map<number, [number, number]>(); delar.push(del); DEL[q0] = delar.length; stack.push(q0);
    while (stack.length) { const q = stack.pop()!, qx = q % W, qy = q / W | 0; del.n++; del.mx += qx; del.my += qy; const r = rad.get(qy); if (!r) rad.set(qy, [qx, qx]); else { if (qx < r[0]) r[0] = qx; if (qx > r[1]) r[1] = qx; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const px = qx + dx, py = qy + dy, p = py * W + px; if (px >= b.x0 && px < b.x1 && py >= b.y0 && py < b.y1 && KAR[p] && !DEL[p]) { DEL[p] = delar.length; stack.push(p); } } }
    del.mx /= del.n; del.my /= del.n; for (const [y2, [x0, x1]] of rad) del.pts.push([x0, y2], [x1, y2]); }
  if (!delar.length) return [];
  const st = delar.reduce((a, c) => c.n > a.n ? c : a), pts = delar.filter(c => c.n >= st.n / 10 && Math.hypot(c.mx - st.mx, c.my - st.my) <= d).flatMap(c => c.pts).sort((a, c) => a[0] - c[0] || a[1] - c[1]);
  const kors = (o: [number, number], a: [number, number], c: [number, number]) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]), ner: [number, number][] = [], upp: [number, number][] = [];
  for (const p of pts) { while (ner.length >= 2 && kors(ner[ner.length - 2], ner[ner.length - 1], p) <= 0) ner.pop(); ner.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (upp.length >= 2 && kors(upp[upp.length - 2], upp[upp.length - 1], p) <= 0) upp.pop(); upp.push(p); }
  return [...ner.slice(0, -1), ...upp.slice(0, -1)]; };
/** Ligger (x, y) i höljet h, med marginalen m bildpunkter? */
const iHoljet = (h: [number, number][], x: number, y: number, m: number) => { if (h.length < 3) return false;
  for (let i = 0; i < h.length; i++) { const a = h[i], c = h[(i + 1) % h.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if ((c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]) < -m * l) return false; } return true; };
const filmKortet = (f: Buffer, b: Lada, ru: number, rn: number, kMax: number, d: number, inne?: Float32Array) => {
  for (let y = b.y0; y < b.y1; y++) { for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, o = q * 3, r = f[o], bl = f[o + 2]; let g = f[o + 1]; const k = gron(r, g, bl, BORD[q] ? rn : ru); if (g > Math.max(r, bl)) g = Math.max(r, bl);
    let v = k >= 1 ? 2 : 0; if (!v) { const s = P2 && SKO[q];
      // (kortets kärna är där det gröna är litet inblandat; det mer gröna (upp till kMax: kortets suddiga kant) räknas bara
      // inom åtta bildpunkter från kärnan, eftersom handens och skjortans kant mot det gröna också blir gul och turkos; det
      // vita och grå i vårt kort är kärna (7) men räknas inte när det avgörs vad som är innanför kortet)
      if (k < kMax && (s ? !DEKK[q] && kortGul(r, g, bl) : sparFarg(r, g, bl))) v = k < 0.35 ? 1 : 4;
      else if (!s && k <= 0 && graVit(r, g, bl, 110)) v = inne && inne[q] > 0 && graVit(r, g, bl, 150) ? 7 : PERSON[fack(r, g, bl)] ? 3 : 8;
      // (när filmens kort tas bort: mörkt som varken är grönt eller dealerns färg är kortet i handens skugga, som den svarta
      // kanten som stack ut ur näven när Kling bar kortet 2026-11-27; det räknas som spårfärg med grönt inblandat, 4)
      else if (inne && !s && k < 0.35 && Math.max(r, g, bl) < 60 && !PERSON[fack(r, g, bl)]) v = 4;
      // (grått utan färg, också mörkt, är kortets framsida i skugga, som under tummen där den ligger på kortet: räknas som
      // det vita och grå med dealerns färger (3), bara innanför kortet. Mörkare än kortets vita räknades det som en grå
      // skjorta och blev en svart klump på vårt kort, domaren 2026-11-27)
      else if (!s && k <= 0 && graVit(r, g, bl, 0)) v = 3;
      // (--rygg-ur-filmen, när filmens framsida tas bort: kortets röda rygg är samma kort, i vändningen, men bara nära
      // framsidans hölje (9, avgörs nedan): längre bort kan det vara stolen eller läpparna)
      else if (inne && !s && ryggUrFilmen && k < kMax && kortRott(r, g, bl)) v = 9; }
    SPAR[q] = v; } }
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; KAR[q] = SPAR[q] === 1 && x > b.x0 && x < b.x1 - 1 && y > b.y0 && y < b.y1 - 1 && SPAR[q - 1] === 1 && SPAR[q + 1] === 1 && SPAR[q - W] === 1 && SPAR[q + W] === 1 ? 1 : 0; }
  const h = holje(b, d);
  // (det grå som hänger ihop med grått mer än ett korts längd utanför höljet, eller vid lådans kant, är en ärm eller skjortan
  // som går in över kortet, inte kortet i skugga: det följer aldrig med, 10)
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; if (SPAR[q] === 3 && (x === b.x0 || x === b.x1 - 1 || y === b.y0 || y === b.y1 - 1 || !iHoljet(h, x, y, d))) { SPAR[q] = 10; stack.push(q); } }
  while (stack.length) { const q = stack.pop()!, x = q % W, y = q / W | 0; for (const [p, px, py] of [[q - 1, x - 1, y], [q + 1, x + 1, y], [q - W, x, y - 1], [q + W, x, y + 1]]) if (px >= b.x0 && px < b.x1 && py >= b.y0 && py < b.y1 && SPAR[p] === 3) { SPAR[p] = 10; stack.push(p); } }
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; if (SPAR[q] === 1 || SPAR[q] === 7) { SPAR[q] = 1; stack.push(q); } }
  while (stack.length) { const q = stack.pop()!, x = q % W; for (const p of [x > b.x0 ? q - 1 : -1, x < b.x1 - 1 ? q + 1 : -1, q - W, q + W]) { if (p < 0 || p >= WH) continue; const py = (p / W) | 0; if (py < b.y0 || py >= b.y1) continue; if (SPAR[p] === 8 || (SPAR[p] === 3 && ((inne && inne[p] > 0) || iHoljet(h, p % W, py, Math.max(2, d / 12))))) { SPAR[p] = 1; stack.push(p); } } }
  // (spårfärg med grönt inblandat, 4: en fläck av den som är minst tre bildpunkter tjock (6) är filmens kort i farten, utsmetat
  // över det gröna, som när Kling lät kortet flyga in i näven på två rutor 2026-11-27 och en olivgul fläck blev kvar på vårt
  // bord; en tunn rand av den är handens eller skjortans kant mot det gröna och räknas bara nära kortet)
  for (let y = b.y0 + 1; y < b.y1 - 1; y++) for (let x = b.x0 + 1; x < b.x1 - 1; x++) { const q = y * W + x; if (SPAR[q] !== 4) continue;
    const tjock = (p: number) => SPAR[p] === 1 || SPAR[p] === 4 || SPAR[p] === 6; if (tjock(q - 1) && tjock(q + 1) && tjock(q - W) && tjock(q + W)) SPAR[q] = 6; }
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; if (SPAR[q] !== 4) continue;
    for (let dy = -8; dy <= 8 && SPAR[q] === 4; dy++) for (let dx = -8; dx <= 8; dx++) { const yy = y + dy, xx = x + dx; if (yy >= b.y0 && yy < b.y1 && xx >= b.x0 && xx < b.x1 && (SPAR[yy * W + xx] === 1 || SPAR[yy * W + xx] === 6)) { SPAR[q] = 5; break; } } }
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, v = SPAR[q]; if (v === 5 || v === 6) SPAR[q] = 1; else if (v === 3 || v === 4 || v === 8 || v === 10) SPAR[q] = 0;
    else if (v === 9) SPAR[q] = iHoljet(h, x, y, d / 3) ? 1 : 0; }
  return h; };
/** Var vårt kort ska ligga i rutan f: dockruta och förskjutning där det bäst täcker filmens kort (se huvudet), eller null om filmens kort inte syns. */
const sok = (f: Buffer, t0: number, forra: Lage | null) => {
  const {ru, rn} = renaGrona(f), pts: [number, number][] = [];
  for (let t = Math.max(0, t0 - 12); t <= Math.min(SIST, t0 + 12); t++) pts.push(...horn(dockKort(t)));
  const dl = langd(horn(dockKort(t0))), b = ladaKring(pts, 100); b.x0 &= ~1; b.y0 &= ~1; filmKortet(f, b, ru, rn, 0.35, dl);
  // (bara kortets kärna räknas, kort på alla fyra sidor: Kling ritar handens och skjortans kant gul och turkos)
  for (let y = b.y0 + 1; y < b.y1 - 1; y++) for (let x = b.x0 + 1; x < b.x1 - 1; x++) { const q = y * W + x; KAR[q] = SPAR[q] === 1 && SPAR[q - 1] === 1 && SPAR[q + 1] === 1 && SPAR[q - W] === 1 && SPAR[q + W] === 1 ? 1 : 0; }
  // (filmens kort vid dealerns hud, inom en åttondels kortlängd från den, väger fyra gånger: Klings kort har inte ett riktigt
  // korts form, och vårt läggs då där fingrarna håller filmens, så att det som blir över av filmens kort hamnar på bortre
  // sidan, där det bara är bord. Annars syntes bordet mellan tummen och vårt kort, domaren 2026-11-27)
  NARA.fill(0); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, o = q * 3, r = f[o], bl = f[o + 2], g = Math.min(f[o + 1], Math.max(r, bl)); if (hud(r, g, bl) && gron(f[o], f[o + 1], bl, BORD[q] ? rn : ru) < 1) NARA[q] = 1; }
  lada(NARA, Math.max(1, Math.round(dl / 8)));
  const tyngd = (p: number) => NARA[p] > 0 ? 4 : 1;
  let nF = 0, nV = 0, mx = 0, my = 0; for (let y = b.y0 + 2; y < b.y1 - 1; y += 2) for (let x = b.x0 + 2; x < b.x1 - 1; x += 2) { const p = y * W + x; if (KAR[p]) { nF++; nV += tyngd(p); mx += x; my += y; } }
  if (nF < 40) return {L: null, nF, tackt: 0, ute: 0, b};
  mx /= nF; my /= nF; const MAX = 0.12, VMAX = 0.7; let st = 2;
  const rakna = (L: Lage) => { const q = horn(kortVid(L)), l = ladaKring(q, 1); let inne = 0, inneV = 0, ute = 0;
    for (let y = Math.max(b.y0 + 2, l.y0 & ~1); y < Math.min(b.y1 - 1, l.y1); y += st) for (let x = Math.max(b.x0 + 2, l.x0 & ~1); x < Math.min(b.x1 - 1, l.x1); x += st) if (iFyra(q, x, y)) { const p = y * W + x; if (KAR[p]) { inne++; inneV += tyngd(p); } else if (SPAR[p] === 2 && !SKO[p]) ute++; }
    return {inne: inne * st * st / 4, inneV: inneV * st * st / 4, ute: ute * st * st / 4}; };
  // (filmens kort som vårt inte täcker, vägt, och vårt som sticker ut över det gröna, lättare eftersom filmmodellen ritar kortet
  // mindre än ett riktigt; plus hur långt kortet har flyttats från dockans väg och vridits, och en liten dragning mot dockans ruta)
  const kost = (L: Lage) => { const {inneV, ute} = rakna(L); return nV - inneV + 0.3 * ute + 1e4 * (L.dx ** 2 + L.dz ** 2) + 0.05 * (L.t - t0) ** 2 + 100 * L.v ** 2; };
  let basta: Lage = {t: t0, dx: 0, dz: 0, v: 0}, bk = kost(basta);
  const prova = (L: Lage) => { L = {t: Math.max(0, Math.min(SIST, L.t)), dx: Math.max(-MAX, Math.min(MAX, L.dx)), dz: Math.max(-MAX, Math.min(MAX, L.dz)), v: Math.max(-VMAX, Math.min(VMAX, L.v))}; const k = kost(L); if (k < bk) { bk = k; basta = L; return true; } return false; };
  // (början: för varje dockruta flyttat så att kortets mitt ligger på mitten av filmens kort, i några vridningar)
  const d: Vec3 = add(RAM.forward, add(mul(RAM.right, (mx - CX) / FOK), mul(RAM.up, -(my - CY) / FOK)));
  for (let t = Math.max(0, t0 - 12); t <= Math.min(SIST, t0 + 12); t += 0.5) { const c = dockKort(t).c;
    if (d[1] < -1e-6) { const p = add(RAM.position, mul(d, (c[1] - RAM.position[1]) / d[1])); for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) prova({t, dx: p[0] - c[0], dz: p[2] - c[2], v}); }
    prova({t, dx: 0, dz: 0, v: 0}); if (forra) prova({...forra, t}); }
  // (sedan små steg åt alla håll, de två sista varven på varje bildpunkt)
  for (const s of [1, 0.5, 0.25, 0.125, 0.0625]) { if (s < 0.2 && st === 2) { st = 1; bk = kost(basta); }
    for (let varv = 0, battre = true; battre && varv < 20; varv++) { battre = false;
      for (const e of [-1, 1]) { battre = prova({...basta, t: basta.t + e * s}) || battre; battre = prova({...basta, dx: basta.dx + e * 0.01 * s}) || battre; battre = prova({...basta, dz: basta.dz + e * 0.01 * s}) || battre; battre = prova({...basta, v: basta.v + e * 0.08 * s}) || battre; } } }
  // (täcker vårt kort inte ens en tredjedel av det funna är det inte kortet i ett läge vi kan lägga vårt i, som när bara en
  // strimma av framsidan sticker fram under handen: rutan följer då rutorna omkring)
  const {inne, ute} = rakna(basta); return {L: inne >= nF / 3 ? basta : null, nF, tackt: inne / nF, ute, b};
};
// Kortet ritat (CL linjärt ljus gånger täckning, CA täckning) och filmens kort som tas bort (BORT).
const CL = new Float32Array(N), CA = new Float32Array(WH), BORT = new Float32Array(WH), HM = new Float32Array(WH), NK = new Float32Array(WH), SAK = new Uint8Array(WH);
/** Ritar kortet k med vikten w in i CL och CA: 4 x 4 strålar per bildpunkt, runda hörn, inget inne i skon. */
const rita = (k: Kort, w: number, l: Lada) => {
  const syns = dot(k.n, sub(RAM.position, k.c)) > 0, B = syns ? FRAM! : RYGG!, nS = syns ? k.n : mul(k.n, -1), vl = vinkelLjus(nS);
  const a = cross(k.n, k.l), h2 = CARD.height / 2, w2 = CARD.width / 2, rh = CARD.corner, den0 = dot(sub(k.c, RAM.position), k.n), c = [0, 0, 0], ws = w / 16;
  for (let y = l.y0; y < l.y1; y++) for (let x = l.x0; x < l.x1; x++) { const q = y * W + x; let ack = 0; const sum = [0, 0, 0];
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) { const px = (x + (sx + 0.5) / 4 - 0.5 - CX) / FOK, py = -(y + (sy + 0.5) / 4 - 0.5 - CY) / FOK, d: Vec3 = add(RAM.forward, add(mul(RAM.right, px), mul(RAM.up, py))), dn = dot(d, k.n);
      if (Math.abs(dn) < 1e-9) continue; const t = den0 / dn; if (t <= 0) continue; const p = add(RAM.position, mul(d, t)), e = sub(p, k.c), u = dot(e, k.l), v = dot(e, a), au = Math.abs(u), av = Math.abs(v);
      if (au > h2 || av > w2 || (au > h2 - rh && av > w2 - rh && (au - h2 + rh) ** 2 + (av - w2 + rh) ** 2 > rh * rh) || iSkon(p)) continue;
      prov(B, ((syns ? v : -v) / CARD.width + 0.5) * B.w - 0.5, (u / CARD.height + 0.5) * B.h - 0.5, c); for (let i = 0; i < 3; i++) sum[i] += Math.min(1, (c[i] * ljusGang + ljusLyft) * vl); ack++; }
    if (!ack) continue; CA[q] += ack * ws; for (let i = 0; i < 3; i++) CL[q * 3 + i] += sum[i] * ws; } };
/** Kortet med framsidan mot kameran: vänt ett halvt varv kring sin långsida om det visar ryggen. */
const framat0 = (k: Kort): Kort => dot(k.n, sub(RAM.position, k.c)) <= 0 ? {...k, n: mul(k.n, -1)} : k;
/** Kortet vid filmruta x (med bråk), rakt mellan rutornas kort. */
const kortMellan = (kort: Kort[], x: number): Kort => { const i = Math.max(0, Math.min(kort.length - 1, Math.floor(x))), j = Math.min(kort.length - 1, i + 1), u = Math.max(0, Math.min(1, x - i)), a = kort[i], b = kort[j];
  const l = unit(lerp(a.l, b.l, u)), n0 = lerp(a.n, b.n, u); return {c: lerp(a.c, b.c, u), l, n: unit(sub(n0, mul(l, dot(n0, l))))}; };

for (const en of filmer) {
const mal0 = utMapp ? path.join(utMapp, path.basename(en)) : ut!, mal = utskuren ? mal0.replace(/\.[^./\\]+$/, '') + '.webm' : mal0;
// (en ruta som filmmodellen har ritat fel, --hall: den förra i dess ställe)
const hallen = async function* (): AsyncGenerator<Buffer> { let forra: Buffer | null = null, nr = 0; for await (const f0 of rutor(en)) { const f: Buffer = hall.has(nr++) && forra ? forra : f0; forra = Buffer.from(f); yield f; } };

// Kortets läge ruta för ruta: sökt där filmens kort syns, och däremellan dockans med förskjutningen från rutorna omkring.
let kort: Kort[] = [], teckna: boolean[] = []; const sokLador: Lada[] = [], sokVikt: number[] = [];   // (sokVikt: hur mycket av filmens kort som sågs i rutan, i sökningens bildpunkter)
if (rorelse) { const lagen: Lage[] = [];
  const sokt: (Lage | null)[] = [], t0: number[] = [], vikt: number[] = [], rad: string[] = []; let forra: Lage | null = null;
  for await (const f of hallen()) { const nr = sokt.length, t = dockrutaVid(nr), s = sok(f, t, forra); sokt.push(s.L); t0.push(t); vikt.push(s.L ? s.nF : 0); sokVikt.push(s.L ? s.nF : 0); sokLador.push(s.b); if (s.L) forra = s.L;
    rad.push(`ruta ${String(nr).padStart(3)}  dockruta ${t.toFixed(1).padStart(5)}${s.L ? ` → ${s.L.t.toFixed(1).padStart(5)}  flyttat ${(s.L.dx * 1000).toFixed(0).padStart(3)} ${(s.L.dz * 1000).toFixed(0).padStart(3)} mm  vridet ${(s.L.v * 180 / Math.PI).toFixed(0).padStart(3)}°  filmens kort ${String(s.nF * 4).padStart(5)} bp, täckt ${(s.tackt * 100).toFixed(0).padStart(3)} %, utanför ${s.ute * 4} bp` : `  (filmens kort syns inte: ${s.nF * 4} bp)`}`); }
  const n = sokt.length, fran = sokt.map((L, i) => L ? i : -1).filter(i => i >= 0);
  // (--rygg-ur-filmen: vårt kort ritas bara från den första till den sista rutan där filmens framsida är funnen och dockans
  // kort visar framsidan inom två dockrutor från det funna läget. Annars är filmens röda rygg kortet, och två kort syns aldrig
  // samtidigt när filmen ligger en ruta före eller efter dockan)
  // (också där filmens framsida är funnen över minst sex tiondelar av kortets yta i bilden, fast dockans kort ännu visar
  // ryggen: filmmodellen vänder ibland kortet en ruta före dockan, och filmens vita spårkort stod då kvar i den rutan,
  // Viktors giv till plats 4, 2026-12-03)
  const ytan = (q: [number, number][]) => Math.abs(q.reduce((s, p, i) => { const n2 = q[(i + 1) % 4]; return s + p[0] * n2[1] - n2[0] * p[1]; }, 0)) / 2;
  // (och aldrig på en liten fläck: under en fjärdedel av kortets yta är det funna inte en framsida att lägga vårt kort på. I
  // Viktors giv till plats 4 ur insatsfilmen togs 252 bildpunkter vitt i ruta 16 för framsidan, 60 mm från dockans kort, och
  // vårt kort ritades stående på kant bredvid handen i fyra rutor medan filmens hand ännu höll sitt kort, 2026-12-03)
  // (och bara nära dockans egen tid, inom fyra dockrutor: en rest av ett äldre liggande kort på filten, som borttagningen av
  // liggande kort lämnar där ett nytt kort landar på det, är vit och stor som ett kort och passar dockans kort där det
  // landar, tolv rutor fram. Vårt kort ritades då på bordet från klippets första rutor, innan handen var framme med kortet:
  // Viktors tredje och sjunde kort till plats 4, 2026-12-03)
  // (villkoret om tiden gäller bara var vårt kort börjar ritas: mot klippets slut ligger filmen ibland längre från dockans
  // tid, och med villkoret också där slutade vårt kort ritas två rutor före slutet i det sjätte kortet till plats 4)
  if (ryggUrFilmen) { const fram = sokt.map((L, i) => !!L && vikt[i] * 4 >= 0.25 * ytan(horn(kortVid(L))) && (vikt[i] * 4 >= 0.6 * ytan(horn(kortVid(L))) || [-2, -1, 0, 1, 2].some(e => { const k = kortVid({...L, t: Math.max(0, Math.min(SIST, L.t + e))}); return dot(k.n, sub(RAM.position, k.c)) > 0; })));
    const forst = fram.findIndex((f, i) => f && Math.abs(sokt[i]!.t - t0[i]) <= 4), sist = fram.lastIndexOf(true); teckna = fram.map((_, i) => forst >= 0 && i >= forst && i <= sist);
    for (let i = 0; i < n; i++) rad[i] += teckna[i] ? '  [vårt kort]' : '  [filmens rygg]'; }
  // (mellan sökta rutor: dockrutans avvikelse och förskjutningen rakt emellan; före den första är tiden den första funnas,
  // eftersom filmmodellen ligger lika mycket efter dockan redan innan kortet syns (Kling 2026-11-27: kortet i handen kom ur
  // skon en till två rutor efter dockans), och förskjutningen växer från ingenting i ruta 0; efter den sista som den)
  const del = (i: number): Lage => { const L = sokt[i]!; return {t: L.t - t0[i], dx: L.dx, dz: L.dz, v: L.v}; }, noll: Lage = {t: 0, dx: 0, dz: 0, v: 0};
  for (let i = 0; i < n; i++) { if (sokt[i]) { lagen.push(sokt[i]!); continue; } const f = [...fran].reverse().find(j => j < i), e = fran.find(j => j > i);
    const a = f === undefined ? noll : del(f), b = e === undefined ? a : del(e), fa = f ?? 0, u = e === undefined ? 0 : (i - fa) / (e - fa), m = {t: f === undefined ? b.t : a.t + (b.t - a.t) * u, dx: a.dx + (b.dx - a.dx) * u, dz: a.dz + (b.dz - a.dz) * u, v: a.v + (b.v - a.v) * u};
    lagen.push({t: Math.max(0, Math.min(SIST, t0[i] + m.t)), dx: m.dx, dz: m.dz, v: m.v}); }
  // (kortet jämnas över rutan före och efter, vägt efter hur mycket av filmens kort som syns, så att det inte darrar; bara
  // med rutor där kortet är inom 2 cm: ett kort i farten, 6 cm per ruta ur skon, drogs annars mot grannarna och hamnade
  // framför handen)
  const ra = lagen.map(kortVid), nara = (a: Kort, b: Kort) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]) < 0.02;
  kort = ra.map((_, i) => { let c: Vec3 = [0, 0, 0], l: Vec3 = [0, 0, 0], m: Vec3 = [0, 0, 0], ws = 0;
    for (const [j, k] of [[i - 1, 1], [i, 2], [i + 1, 1]]) { if (j < 0 || j >= n || !nara(ra[j], ra[i])) continue; const w = k * (vikt[j] + 1); c = add(c, mul(ra[j].c, w)); l = add(l, mul(ra[j].l, w)); m = add(m, mul(ra[j].n, w)); ws += w; }
    const lu = unit(l); return {c: mul(c, 1 / ws), l: lu, n: unit(sub(m, mul(lu, dot(m, lu))))}; });
  // (ett kort som ligger platt på filten under fingret hoppar inte: där jämnas läget över tre rutor åt varje håll, så att ett
  // språng i filmmodellens kort blir en vridning under fingret; Kling vred kortet rakt på en ruta 2026-11-27. Också här
  // bara med rutor där kortet är inom 2 cm: kortet som skjuts plant över filten från skon ligger också platt. Läget är en rät
  // linje genom rutorna, inte deras medel: där kortet just har landat och glider vidare under fingret finns bara rutorna
  // efter, och medlet släpade då efter filmens kort, så att bordet syntes mellan tummen och vårt kort, domaren 2026-11-27)
  const platt = (k: Kort) => Math.abs(k.n[1]) > 0.97 && k.c[1] < 0.005, fore = kort.slice();
  kort = fore.map((k, i) => { if (!platt(k)) return k; const js: [number, number][] = [];
    for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) if (platt(fore[j]) && nara(fore[j], k)) js.push([j, (4 - Math.abs(j - i)) * (vikt[j] + 1)]);
    let sw = 0, sx = 0, sxx = 0; for (const [j, w] of js) { sw += w; sx += w * (j - i); sxx += w * (j - i) ** 2; } const det = sw * sxx - sx * sx;
    /** Den vägda räta linjens värde i ruta i (medlet när rutorna inte spänner upp en linje). */
    const linje = (v: (k: Kort) => Vec3): Vec3 => { let sy: Vec3 = [0, 0, 0], sxy: Vec3 = [0, 0, 0]; for (const [j, w] of js) { sy = add(sy, mul(v(fore[j]), w)); sxy = add(sxy, mul(v(fore[j]), w * (j - i))); }
      return det > 1e-9 * sw * sw ? mul(sub(mul(sy, sxx), mul(sxy, sx)), 1 / det) : mul(sy, 1 / sw); };
    const lu = unit(linje(k => k.l)), m = linje(k => k.n); return {c: linje(k => k.c), l: lu, n: unit(sub(m, mul(lu, dot(m, lu))))}; });
  // (där kortet ligger still, hörnen inom 3 bildpunkter i minst fem rutor i rad, får det ett enda läge: rutornas medel)
  for (let i = 0; i < n;) { const h0 = horn(kort[i]); let j = i + 1; while (j < n && horn(kort[j]).every((p, k) => Math.hypot(p[0] - h0[k][0], p[1] - h0[k][1]) < 3)) j++;
    if (j - i >= 5) { let c: Vec3 = [0, 0, 0], l: Vec3 = [0, 0, 0], m: Vec3 = [0, 0, 0], ws = 0; for (let k = i; k < j; k++) { const w = vikt[k] + 1; c = add(c, mul(kort[k].c, w)); l = add(l, mul(kort[k].l, w)); m = add(m, mul(kort[k].n, w)); ws += w; }
      const lu = unit(l), still: Kort = {c: mul(c, 1 / ws), l: lu, n: unit(sub(m, mul(lu, dot(m, lu))))}; for (let k = i; k < j; k++) kort[k] = still; if (visa) console.log(`stilla i ruta ${i}–${j - 1}`); }
    i = j; }
  if (visa) for (let i = 0; i < n; i++) console.log(`${rad[i]}${sokt[i] ? '' : `   → ${lagen[i].t.toFixed(1)}`}`);
}

const kod = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', utskuren ? 'rgba' : 'rgb24', '-s', `${W}x${H}`, '-r', takt, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', ...(utskuren ? KOD_ALFA : KOD), mal], {stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true});
const klar = once(kod, 'close'), bild = Buffer.alloc(utskuren ? WH * 4 : N), halRutor: string[] = []; let antal = 0, nr = 0;
/** Kortets hörn som andelar av bilden, i kortbildens ordning (rita läser bilden så: bredden längs n × l, höjden längs l). */
const andelar = (k: Kort) => horn(k).flatMap(([x, y]) => [Math.round((x + 0.5) / W * 1e5) / 1e5, Math.round((y + 0.5) / H * 1e5) / 1e5]);
const spar: {ruta: number; lagen: number[][]}[] = [];
// (en film som inte går att läsa till slut ger ingen utfil: FFmpeg som skriver stoppas och det halvskrivna tas bort)
try {
for await (const f of hallen()) {
  const {ru, rn, ln, gu, gn} = renaGrona(f);
  for (let q = 0; q < WH; q++) { const o = q * 3; K[q] = gron(f[o], f[o + 1], f[o + 2], BORD[q] ? rn : ru); }
  // Det gröna hänger ihop med det som är tydligt grönt (grönt över rött och blått minst hälften av rutans rena gröna på
  // stället): skärmen syns genom en glipa, och dess skugga ligger intill den. En ö som bara är grön i det nästan svarta och
  // inte når något tydligt grönt är dealern: i skjortans djupaste veck är färgen brus kring svart, (4, 12, 0), lika grön som
  // skuggan i armhålan, och blev rutiga hål mitt i skjortan (Viktor 2026-12-02). Ön får ingen grönhet och ingen skugga.
  { let n = 0; NAD.fill(0);
    for (let q = 0; q < WH; q++) { if (K[q] <= 0) continue; const o = q * 3; if (f[o + 1] - Math.max(f[o], f[o + 2]) >= 0.5 * (BORD[q] ? rn : ru)) { NAD[q] = 1; KO[n++] = q; } }
    while (n) { const q = KO[--n], x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && !NAD[p] && K[p] > 0) { NAD[p] = 1; KO[n++] = p; } }
    for (let q = 0; q < WH; q++) if (K[q] > 0 && !NAD[q]) K[q] = 0; }
  for (let q = 0; q < WH; q++) { const ja = K[q] >= 1 ? 1 : 0, o = q * 3; LGN[q] = ja; LGR[q] = ja * f[o]; LGG[q] = ja * f[o + 1]; LGB[q] = ja * f[o + 2]; }
  lada(LGN, 6); lada(LGR, 6); lada(LGG, 6); lada(LGB, 6);
  // Filten där Runway ritar den helt svart i handens djupaste skugga, under handleden och i vecket där näven ligger mot
  // filten, är inte dealern: det nästan svarta (inget över åtta hundradelar av filtens ljus) på filten, utanför skons område,
  // som hänger ihop med det gröna räknas som grönt och får skuggan (nedan), i stället för att bli en ogenomskinlig svart
  // fläck under handen (2026-12-02). Efter LG, så att det inte räknas in i det gröna på stället.
  { let n = 0; const svart = (p: number) => K[p] < 1 && (utskuren ? FILT[p] > 0 : SKIVA[p] === 1) && !(P2 && SKO[p]) && Math.max(f[p * 3], f[p * 3 + 1], f[p * 3 + 2]) < 0.08 * ln;
    for (let q = 0; q < WH; q++) { if (K[q] < 1) continue; const x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && svart(p)) { K[p] = 1; KO[n++] = p; } }
    while (n) { const q = KO[--n], x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && svart(p)) { K[p] = 1; KO[n++] = p; } } }
  // (dealerns egen färg på stället, LD, efter det svarta på filten ovan: det är filt i skugga och inte hans färg)
  for (let q = 0; q < WH; q++) { const nej = K[q] <= 0 ? 1 : 0, o = q * 3; LDN[q] = nej; LDR[q] = nej * f[o]; LDG[q] = nej * f[o + 1]; LDB[q] = nej * f[o + 2]; }
  lada(LDN, 6); lada(LDR, 6); lada(LDG, 6); lada(LDB, 6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 3, q = y * W + x; let r: number = f[o], g: number = f[o + 1], b: number = f[o + 2], k = K[q], hudRakad = false;
    // Kanten mot det gröna: en kall bildpunkt (blåare än röd) bredvid helt grönt är skärmens grönt blandat i skjortan eller
    // kortets ram och lyser som en ljus turkos rand mot vårt mörka bord (Klings film 2026-11-27); den räknas till bordet.
    // Skärmens grönt har mer blått än rött, så en skjorta i vilken färg som helst blir kall där; hud och dockans vita blir
    // det inte förrän det gröna tar över, så fingrarna tunnas inte ut.
    if (k < 1 && b > r + 10 && Math.min(g, b) > 90 && x > 0 && y > 0 && x < W - 1 && y < H - 1 && (K[q - 1] >= 1 || K[q + 1] >= 1 || K[q - W] >= 1 || K[q + W] >= 1)) k = Math.max(k, 0.9);
    // Dealerns skugga på filten: där det gröna är mörkare än det rena gröna på stället (jämnas nedan). Bara en helt grön
    // bildpunkt säger hur mörk skuggan är (SV 1); där dealern täcker filten, och i hans kant mot den, är den okänd (SV 0), och
    // utanför filten finns ingen (SV 1, S 1).
    S[q] = k > 0 && (utskuren ? FILT[q] > 0 : SKIVA[q]) && skugga > 0 ? 1 - skugga * (utskuren ? FILT[q] * knä(1 - Math.min(1, ljus(r, g, b) / (ln * (REF[q] || rentVid(x, y))))) : 1 - Math.min(1, ljus(r, g, b) / (ln * rentVid(x, y)))) : 1;
    SV[q] = k >= 1 || !(utskuren ? FILT[q] > 0 : SKIVA[q]) ? 1 : 0;
    // Hud och skärmens gröna i samma bildpunkt: handens kant mot det gröna, och en hand som är suddig av farten. Grönheten
    // ovan ser det gröna först när det är mer än en tredjedel, och kanten blev då en gulgrön eller mörk, trasig rand
    // (domaren 2026-11-27). Bildpunktens ton (rött över grönt, grönt över blått) ses som hudens ton plus det grönas ton:
    // det grönas del tas ur färgen, hur mörkt det gröna än är i handens skugga, och det som blir kvar är huden. Bildpunkten
    // täcker så mycket som den huden lyser mot dealerns hud (fyra femtedelar av dess ljus räknas som helt täckt); resten är
    // genomskinligt. Inte kortets gula, och inte en färg dealern själv har (ett varmt tyg ska inte bli genomskinligt).
    if (k < 1 && r > b + 10) { const gk = Math.min(g, Math.max(r, b)), dealersEgen = ryggUrFilmen ? personMjuk(r, gk, b) : PERSON[fack(r, gk, b)];
      if (!kortGul(r, gk, b) && dealersEgen < 1) { const G = BORD[q] ? gn : gu, gu1 = G[0] - G[1], gv1 = G[1] - G[2], u = r - g, v = g - b, det = HUD.ton[0] * gv1 - gu1 * HUD.ton[1];
        const hudA = det ? (gv1 * u - gu1 * v) / det : 0, gronA = det ? (HUD.ton[0] * v - HUD.ton[1] * u) / det : 0;
        // (bara när det som blir kvar är hud: kortets gula blandat med det gröna har samma ton som hud plus grönt, och blev
        // annars en orange krans kring kortet)
        if (gronA > 0.04 && hudA > 0.1) { const r1 = Math.max(0, r - gronA * G[0]), g1 = Math.max(0, g - gronA * G[1]), b1 = Math.max(0, b - gronA * G[2]), tacker = Math.min(1, ljus(r1, g1, b1) / (0.8 * HUD.ljus));
          // (hur mycket bildpunkten är hud plus grönt, w: med filmens gula kortrygg bara där det som blir kvar är hud, ja
          // eller nej. Med --rygg-ur-filmen finns inget gult som har samma ton, och då avgör bara hur grått det som blir kvar
          // är mot dealerns hud (e: det gråa över hudens färg i samma ton, mot hudens ljus), mjukt: ett ja eller nej nära
          // gränsen växlade från bildpunkt till bildpunkt och gav bruna prickar och en trasig rand kring handen i farten,
          // domaren 2026-11-27. Mer mättat än hud går det inte att bli i den tonen (−0,76); mer än hälften grått är inte hud;
          // och w växer med det grönas del, så att det inte blir en kant där det gröna just börjar räknas. Dealerns egna färger
          // (ett varmt tyg ska inte bli genomskinligt) räknas också mjukt, mellan färgrutorna: som ja eller nej i rutor om 16
          // steg låg de som öar i tummen i farten och gav gula och bruna fläckar om vartannat, domaren 2026-11-27)
          let w = 0;
          if (tacker > 0.05) { if (ryggUrFilmen) { const e = (r1 - hudA * HUD.farg[0]) / (hudA * HUD.ljus); w = (1 - dealersEgen) * Math.max(0, Math.min(1, (e + 0.7) / 0.1, (1 - e) / 0.2, (gronA - 0.04) / 0.1)); }
            else w = hud(Math.min(255, r1 / tacker), Math.min(255, g1 / tacker), Math.min(255, b1 / tacker)) ? 1 : 0; }
          // (filmen som den är och filmen utan det gröna, blandade efter w och lagda som täckning gånger färg. Intill det gröna är
          // den del som inte är hud filmen utan det gröna mätt mot dealerns egen färg intill (gronMotDealern), inte filmen som den
          // är: brunt hår har mindre grönt än rött, (98, 69, 53) i Viktors, och en hårslinga med en fjärdedel grönt i räknades
          // inte som grön alls (k 0) och hade med det gröna nedtaget hans egen grå färg (skägget), så att w blev litet. Den stod
          // kvar hel med det grönas ljus i, en ljus olivgrå kant kring håret mot mörkt (Jakob 2026-12-02, anteckning 348: "håret
          // mot det ljusare"). Kanten var vår och inte filmens motljus: den var lika ljus på båda sidor om huvudet)
          if (w > 0) { const aF = gronMotDealern(q, r, g, b), n = LGN[q], t0 = aF < 0 ? 1 - k : 1 - aF, g0 = Math.min(g, Math.max(r, b)), t = w * tacker + (1 - w) * t0;
            const rd = aF < 0 ? t0 * r : Math.max(0, r - aF * LGR[q] / n), gd = aF < 0 ? t0 * g0 : Math.max(0, g - aF * LGG[q] / n), bd = aF < 0 ? t0 * b : Math.max(0, b - aF * LGB[q] / n);
            if (t > 0.01) { r = (w * r1 + (1 - w) * rd) / t; g = (w * g1 + (1 - w) * gd) / t; b = (w * b1 + (1 - w) * bd) / t; k = Math.max(k, 1 - t); hudRakad = true; } } } } }
    // Kanten mot det gröna, där dealern och det gröna är blandade i samma bildpunkt (tyg, hår): det grönas del mäts mot det
    // gröna på stället (LG, medlet av de helt gröna bildpunkterna intill) och tas ur färgen i just den mängden, så att det som
    // blir kvar är dealerns egen färg och täckningen hans del av bildpunkten. Med bara det gröna nedtaget (nedan) blev kanten
    // för mörk, en mörk kontur mot scenens ljusa vägg, och täckningen ur grönheten (LO–HI) en hård, smal kant (2026-12-02).
    if (k > 0 && k < 1 && !hudRakad && LGN[q] > 0.02) { const n = LGN[q], Gr = LGR[q] / n, Gg = LGG[q] / n, Gb = LGB[q] / n, dG = Gg - Math.max(Gr, Gb);
      if (dG > 8) { const a = Math.min(1, Math.max(0, (g - Math.max(r, b)) / dG)), t = 1 - a, ren = (v: number, c: number) => Math.max(0, Math.min(255, (v - a * c) / t));
        if (t > 0.04) { r = ren(r, Gr); g = ren(g, Gg); b = ren(b, Gb); } k = a; } }
    // (den del av en kantbildpunkt som var grön, k, får dealerns egen färg intill (LD) och inte det som blev kvar när det gröna
    // togs ur: filmens färg är mjukare än dess ljus, och i Viktors hår närmast det gröna hade det som blev kvar det grönas ljus,
    // hårdelen i kantens 2 x 2 block omkring 110 i ljus mot hårets 85–90 innanför, lika på båda sidor om huvudet; kanten blev
    // ljus mot mörkt, 2026-12-02)
    if (k > 0 && k < 1 && ldIntill(q)) { const m = LDN[q]; r += k * (LDR[q] / m - r); g += k * (LDG[q] / m - g); b += k * (LDB[q] / m - b); }
    A[q] = k;
    // Dealern: det gröna som spiller över i kanten tas ned till det största av rött och blått.
    if (g > Math.max(r, b)) g = Math.max(r, b);
    D[o] = r; D[o + 1] = g; D[o + 2] = b; }
  // (skuggan jämnas bara mellan det som säger något om den: mörkningen gånger SV, genom SV jämnad. Jämnad med S 1 under
  // handen blev den ljus intill handen och mörkast en bit ut, en lös fläck i fickan mellan näven och pekfingret i stället för
  // en skugga som hänger i handen. Den blir sedan aldrig mörkare än SKUGGA_TAK: upp till SKUGGA_KNA som i filmen, därovan
  // mjukt mot taket. Runway ritar filten under näven nästan svart, åtta till nio tiondelar mörkare, och den blev nästan
  // ogenomskinliga svarta fläckar på scenens filt (vid plats 4 till 6, 2026-12-02; Jakob: mjuk och aldrig ogenomskinlig))
  if (skugga > 0) { for (let q = 0; q < WH; q++) S[q] = (1 - S[q]) * SV[q]; lada(S, 4); lada(SV, 4);
    for (let q = 0; q < WH; q++) { const d = SV[q] > 1e-3 ? S[q] / SV[q] : 0; S[q] = 1 - (d <= SKUGGA_KNA ? d : SKUGGA_KNA + (SKUGGA_TAK - SKUGGA_KNA) * (1 - Math.exp(-(d - SKUGGA_KNA) / (SKUGGA_TAK - SKUGGA_KNA)))); } }
  // (i skons område: bara handen och ärmen ur filmen: hud, och dealerns färger där filmen har ändrats sedan rutan med den
  // stilla skon (--sko-ruta), eftersom filmens glaskanter kan ha skjortans vita och grå, och aldrig filmens gula kortlek i
  // handens skugga; hål i handen fylls och lösa prickar tas bort i rutan 5 x 5, och kanten mjukas en bildpunkt)
  // (masken räknas över hela bilden och används bara i skons område, så att dess kant inte skär en linje genom handen;
  // utan --docka släpps filmens kort som dras fram som handen)
  if (P2) {
    for (let q = 0; q < WH; q++) { const o = q * 3, r = D[o], g = D[o + 1], b = D[o + 2], skillnad = Math.abs(r - STILL[o]) + Math.abs(g - STILL[o + 1]) + Math.abs(b - STILL[o + 2]), andrad = skillnad > 60;
      // (--utskuren: också huden bara där filmen har ändrats sedan rutan med den stilla skon, och inget vitt kort: skons glas
      // är stilla, och dess vita och rosa kanter vid fingrarna låg annars kvar som en ram framför handen; korten har röd rygg)
      // (huden räknas också som ändrad där den stilla skon inte var hud och filmen har ändrats något: fingret i skons fönster,
      // (219, 134, 122), skiljer sig bara 38–48 från kortets röda bakom, (224, 101, 112), och fingertopparna blev lösa klumpar,
      // avskurna tvärs över, 2026-12-02; under 20 är det brus kring hudens gräns)
      M[q] = A[q] < 1 && ((hud(r, g, b) && (andrad || !utskuren || (skillnad > 20 && !hud(STILL[o], STILL[o + 1], STILL[o + 2])))) || (person(r, g, b) && andrad && !(DEKK[q] && r > 100 && Math.min(r, g) - b > 25 && b < 0.65 * g))
        || (!rorelse && !utskuren && SKO[q] && !DEKK[q] && kortFarg(r, g, b))
        // (--rygg-ur-filmen: kortet som dras ut ur mynningen följer med ur filmen, med sin röda rygg och vita kant, där filmen
        // har ändrats sedan rutan med den stilla skon och utanför den stilla kortleken, som byts mot vår sko; också där ett
        // finger och kortet är blandade i samma bildpunkt, eftersom båda kommer ur filmen: den blev annars ett svart hål i
        // kortet mellan fingrarna, domaren 2026-11-27)
        // (--utskuren: bara kortets röda, inte dess vita kant: skons glaskanter är lika vita och ändras när handen är där)
        || (ryggUrFilmen && !DEKK[q] && andrad && ((utskuren ? kortRott(r, g, b) : kortetsFarg(r, g, b)) || hudDel(r, g, b, ROD!) !== null))) ? 1 : 0; }
    M2.set(M); lada(M2, 4); for (let q = 0; q < WH; q++) if (M2[q] < 0.3) M[q] = 0;
    M2.set(M); lada(M2, 2); for (let q = 0; q < WH; q++) if (M2[q] > 0.8) M[q] = 1;
    // (fingertopparna vid mynningen är blandade med kortlekens gula och är då varken hud eller dealerns färg: intill handen
    // hör en sådan bildpunkt till handen så mycket som den är hud, så att vårt kort ligger under fingrarna och inte över dem)
    if (DEKK_GULT) for (let q = 0; q < WH; q++) { if (!SKO[q] || M[q] >= 1 || A[q] >= 1 || M2[q] < 0.1) continue; const o = q * 3, del = hudDel(D[o], D[o + 1], D[o + 2], DEKK_GULT);
      if (del) { M[q] = del; if (del < 1) utanGult(o); } }
    // (--utskuren: på filmens glas (GLAS) står bara det kvar som ligger i en rund fläck om 2 · SMAL + 1 bildpunkter där allt
    // är dealern, en hand eller ett finger som ligger över glaset åt vilket håll det än pekar; en glaskant i fingrarnas skugga
    // är smalare och sitter bara fast i fingret. Kortets röda står kvar: kortet som dras ut över glaset syns bara som en smal
    // remsa så länge resten av det ligger framför kortleken. Efter fingertopparna ovan, som räknar glasets grå som hud mot
    // kortets röda)
    if (utskuren) { for (let q = 0; q < WH; q++) OPP[q] = M[q] >= 0.5 ? 1 : 0; avstand(OPP, OPP2);
      for (let q = 0; q < WH; q++) OPP[q] = OPP2[q] > SMAL ? 0 : 1; avstand(OPP, OPP2);
      for (let q = 0; q < WH; q++) if (GLAS[q] && OPP2[q] > SMAL + 0.01 && !kortRott(D[q * 3], D[q * 3 + 1], D[q * 3 + 2])) M[q] = 0; }
    lada(M, 1);
    // (--utskuren: i skons område bara det som hänger ihop med dealern utanför det, hans arm, hand och kortet i handen;
    // skons glaskanter och lådans innehåll har ibland skjortans grå och vita och ändras när handen är nära)
    if (utskuren) { const nad = new Uint8Array(WH), kö: number[] = [];
      for (let q = 0; q < WH; q++) if (SKO[q] && M[q] > 0.05) { const x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && !SKO[p] && A[p] < 0.5) { nad[q] = 1; kö.push(q); break; } }
      while (kö.length) { const q = kö.pop()!, x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && SKO[p] && !nad[p] && M[p] > 0.05) { nad[p] = 1; kö.push(p); } }
      for (let q = 0; q < WH; q++) if (SKO[q] && !nad[q]) M[q] = 0; } }
  // Kortet: vårt ritat i rutans läge (med rörelseoskärpa över en halv ruta), och filmens borttaget med sin kant. Med
  // --rygg-ur-filmen bara där framsidan ritas av oss (teckna); annars står filmens kort kvar som handen.
  let rl: Lada | null = null; CA.fill(0); BORT.fill(0); SKUG.fill(1);
  if (rorelse && (!ryggUrFilmen || teckna[nr])) { CL.fill(0);
    // (rörelseoskärpan: slutaren är öppen kring rutans läge så länge som kortet hinner gå den kortare av vägen före och vägen
    // efter, så att ett kort som just stannar eller just börjar röra sig ritas skarpt; vägen mäts i små steg, eftersom kortet
    // mellan ett läge på kant och ett plant inte går rakt, och proven ligger högst en och en halv bildpunkt isär längs den.
    // Över hela den halva rutan kring läget blev det dubbla kanter och skuggkopior av hjärtana när kortet landade, domaren 2026-11-27)
    const vid = (o: number) => horn(kortMellan(kort, nr + o)), vag = (a: number, c: number) => { let s = 0, p = vid(a); for (let i = 1; i <= 8; i++) { const n2 = vid(a + (c - a) * i / 8); s += Math.max(...p.map((u, j) => Math.hypot(u[0] - n2[j][0], u[1] - n2[j][1]))); p = n2; } return s; };
    const vFore = vag(-0.25, 0), vEfter = vag(0, 0.25), vMin = Math.min(vFore, vEfter), a0 = vFore > 0 ? -0.25 * vMin / vFore : 0, a1 = vEfter > 0 ? 0.25 * vMin / vEfter : 0, ns = Math.max(1, Math.min(96, Math.ceil(2 * vMin / 1.5) + 1));
    const svep: [number, number][] = []; for (let i = 0; i <= 8; i++) svep.push(...vid(a0 + (a1 - a0) * i / 8));
    rl = ladaKring([...svep, ...vid(0)], 2);
    // I farten, med ryggen mot kameran, är filmens hand och kort utsmetade i varandra, och att skära isär dem bildpunkt för
    // bildpunkt och rita ett skarpt kort under handen gav ett prickigt kort med hål (domaren 2026-11-27). Där står filmens
    // egen hand och eget kort kvar, och kortets gula färgas om till vår rygg (MALA): varje bildpunkt så mycket som dess ton
    // är det gula, ramens turkos blir vit och märkets rosa röd. Framsidan ritas alltid av oss, den bär kortets valör.
    // (farten är dockans egen i rutan, hörnens väg över sex tiondels dockruta: kortets sökta läge darrar mellan rutorna och
    // säger inget om farten. Omfärgningen gäller bara kring kortets läge, 45 bildpunkter: handens gulgröna kant mot det gröna
    // längre bort är inte kortet)
    const td = dockrutaVid(nr), d0 = horn(dockKort(Math.max(0, td - 0.3))), d1 = horn(dockKort(Math.min(SIST, td + 0.3))), dockFart = Math.max(...d0.map((p, i) => Math.hypot(p[0] - d1[i][0], p[1] - d1[i][1])));
    // (inte där filmens kort är skarpt och helt: funnet över minst sex tiondelar av kortets yta i bilden. Där ritas vårt.)
    const h4 = vid(0), yta = Math.abs(h4.reduce((s, p, i) => { const n2 = h4[(i + 1) % 4]; return s + p[0] * n2[1] - n2[0] * p[1]; }, 0)) / 2, skarpt = (sokVikt[nr] ?? 0) * 4 >= 0.6 * yta;
    const mitten = kortMellan(kort, nr), mala = !ryggUrFilmen && dot(mitten.n, sub(RAM.position, mitten.c)) <= 0 && dockFart >= FART && !skarpt, zon = ladaKring([[rl.x0, rl.y0], [rl.x1, rl.y1]], 45);
    // (--rygg-ur-filmen: där vårt kort ritas visar filmen framsidan, så den ritas också när dockans kort ännu visar ryggen,
    // kortet vänt ett halvt varv kring sin långsida i samma läge)
    const framat = (k: Kort): Kort => ryggUrFilmen && dot(k.n, sub(RAM.position, k.c)) <= 0 ? {...k, n: mul(k.n, -1)} : k;
    if (!mala) { const lagen: number[][] = [];
      for (let s = 0; s < ns; s++) { const k = framat(kortMellan(kort, nr + (ns > 1 ? a0 + (a1 - a0) * s / (ns - 1) : 0))); rita(k, 1 / ns, rl); lagen.push(andelar(k)); }
      spar.push({ruta: nr, lagen}); }
    // (filmens kort letas där vårt ligger och där sökningen letade, så att det tas bort också där vårt kort inte hamnade)
    const v = ladaKring([[rl.x0, rl.y0], [rl.x1, rl.y1]], 60), s = sokLador[nr], b = s ? {x0: Math.min(v.x0, s.x0), y0: Math.min(v.y0, s.y0), x1: Math.max(v.x1, s.x1), y1: Math.max(v.y1, s.y1)} : v; const hol = filmKortet(f, b, ru, rn, 1, langd(vid(0)), CA);
    if (mala) { const gf = gulFargI(D, q => SPAR[q] === 1, b), Y = gf ? tonAv(gf) : null;
      NK.fill(0); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; NK[q] = SPAR[q] === 1 ? 1 : 0; } lada(NK, 12);
      if (gf && Y) for (let y = Math.max(b.y0, zon.y0); y < Math.min(b.y1, zon.y1); y++) for (let x = Math.max(b.x0, zon.x0); x < Math.min(b.x1, zon.x1); x++) { const q = y * W + x, o = q * 3; if (A[q] >= 1 || NK[q] <= 0.001) continue; const r = D[o], g = D[o + 1], bl = D[o + 2];
        if (SPAR[q] === 1) { if (P2 && SKO[q]) M[q] = 1;                                   // (kortet som dras fram vid skon står kvar som handen)
          if (bl > r + 20) { const l = Math.min(255, ljus(r, g, bl) * 1.1); D[o] = l; D[o + 1] = l; D[o + 2] = l; continue; }                               // ramens turkos: vit
          if (!gul(r, g, bl) && r > g + 30) { const k = ljus(r, g, bl) / Math.max(1, ljus(RYGGFARG[0], RYGGFARG[1], RYGGFARG[2])); for (let c = 0; c < 3; c++) D[o + c] = RYGGFARG[c] * k; continue; } }   // märkets rosa: ryggens röda
        const a = SPAR[q] === 1 && gul(r, g, bl) ? 1 : gulDel(r, g, bl, Y); if (a > 0.15) for (let c = 0; c < 3; c++) D[o + c] = D[o + c] + a * (RYGGFARG[c] - gf[c]); } }
    else {
    // (skuggan på filmens kort, som tummens där den ligger på kortet, läggs på vårt som en kvot, som bordets skugga: filmkortets
    // grå i bildpunkten mot kortets vita i rutan (det ljusaste av dess grå, nio tiondelar upp), i linjärt ljus. Bara det
    // grå och vita utan grönt: ramens turkos, märkets rosa och kanten mot det gröna och handen säger inget om skuggan)
    const ljusa: number[] = [];
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, o = q * 3; if (SPAR[q] === 1 && K[q] <= 0 && graVit(D[o], D[o + 1], D[o + 2], 0)) ljusa.push(ljus(D[o], D[o + 1], D[o + 2])); }
    if (ljusa.length > 30) { ljusa.sort((a, c) => a - c); const vitt = LIN[Math.round(ljusa[Math.floor(ljusa.length * 0.9)])];
      for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, o = q * 3; if (CA[q] > 0 && SPAR[q] === 1 && K[q] <= 0 && graVit(D[o], D[o + 1], D[o + 2], 0)) SKUG[q] = Math.min(1, LIN[Math.round(ljus(D[o], D[o + 1], D[o + 2]))] / vitt); } }
    // (säkert dealern (SAK 2): dealerns färg, hopkopplad genom det som inte är grönt eller filmens kort med dealern utanför
    // filmens kort; en hudfärgad fläck helt inne i kortet är kortets märke blandat i det gula. I vårt kort bara där minst
    // halva rutan 5 x 5 runt om är dealern, så att märket inte blir prickar)
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x, o = q * 3;
      SAK[q] = A[q] >= 1 || SPAR[q] === 1 ? 0 : !person(D[o], D[o + 1], D[o + 2], A[q] <= 0) ? 3 : iHoljet(hol, x, y, 2) ? 1 : 2; if (SAK[q] === 2) stack.push(q); }
    while (stack.length) { const q = stack.pop()!, x = q % W, y = q / W | 0; for (const [p, px, py] of [[q - 1, x - 1, y], [q + 1, x + 1, y], [q - W, x, y - 1], [q + W, x, y + 1]]) if (px >= b.x0 && px < b.x1 && py >= b.y0 && py < b.y1 && (SAK[p] === 1 || SAK[p] === 3)) { SAK[p] = SAK[p] === 1 ? 2 : 4; stack.push(p); } }
    HM.fill(0); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; HM[q] = SAK[q] === 2 ? 1 : 0; } lada(HM, 2);
    const gult = gultI(D, q => SPAR[q] === 1, b);
    // (nära kortet, NK: inom tolv bildpunkter från filmens kort eller vårt)
    NK.fill(0); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; NK[q] = SPAR[q] === 1 || CA[q] > 0 ? 1 : 0; } lada(NK, 12);
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const q = y * W + x; if (SPAR[q] === 1) { BORT[q] = 1; continue; }
      // (finger och filmens gula kort i samma bildpunkt, nära kortet och där den hänger ihop med dealern: kvar så mycket som
      // den är hud. Bara nära kortet: längre bort är det gulvita något annat, som manschettknappen som annars skars bort)
      if (gult && NK[q] > 0.001 && (SAK[q] === 2 || SAK[q] === 4)) { const o = q * 3, del = hudDel(D[o], D[o + 1], D[o + 2], gult);
        if (del !== null && (del < 1 || SAK[q] === 4)) { BORT[q] = 1 - del; if (del > 0 && del < 1) utanGult(o); continue; } }
      // (nära kortet är det som varken är dealerns färg eller hud filmens kort: spårkortets märke blandat i det gula blir
      // orange och rött, och låg kvar som krokiga streck när kortet flög in i näven)
      if (NK[q] > 0.001 && (SAK[q] === 3 || SAK[q] === 4)) { BORT[q] = 1; continue; }
      // (kortets kant: två bildpunkter runt det utom där det säkert är dealern, och fem där det gröna är inblandat (Kling ritar
      // kortet suddigt i det snabba); i vårt kort bara dealern; det som är dealerns färg men inte hänger ihop med dealern tas bort)
      const h = SAK[q] === 2; if ((CA[q] > 0 || SAK[q] === 1) && (!h || HM[q] < 0.5)) { BORT[q] = 1; continue; } if (h) continue; const R = A[q] > 0 ? 5 : 2; let nara = false;
      for (let dy = -R; dy <= R && !nara; dy++) for (let dx = -R; dx <= R; dx++) { const p = q + dy * W + dx; if (p >= 0 && p < WH && SPAR[p] === 1 && x + dx >= b.x0 && x + dx < b.x1 && y + dy >= b.y0 && y + dy < b.y1) { nara = true; break; } }
      if (nara) BORT[q] = 1; }
    lada(BORT, 1); } }
  // (--utskuren: dealerns täckning mjukas en bildpunkt inåt men aldrig utåt, så att kanten inte blir en hård klippt linje:
  // utanför honom är färgen svart, och en kant som växte utåt blev en mörk rand)
  if (utskuren) { for (let q = 0; q < WH; q++) MM[q] = (P2 && SKO[q] ? M[q] : 1) * (1 - A[q]) * (1 - BORT[q]); MJ.set(MM); lada(MJ, 1); for (let q = 0; q < WH; q++) MM[q] = Math.min(MM[q], MJ[q]); }
  for (let q = 0; q < WH; q++) { const o = q * 3, k = A[q], s = S[q], iSko = P2 && SKO[q], Pb = iSko ? P2 : P;
    let br = Pb[o] * s, bg = Pb[o + 1] * s, bb = Pb[o + 2] * s;
    if (rl && CA[q] > 0) { const a = Math.min(1, CA[q]), sk = SKUG[q] / CA[q]; br = br * (1 - a) + tillByte(CL[o] * sk) * a; bg = bg * (1 - a) + tillByte(CL[o + 1] * sk) * a; bb = bb * (1 - a) + tillByte(CL[o + 2] * sk) * a; }
    // (plattan med skon får dealerns skugga på filten som plattan utan, så att skons fot inte får en ljus kant)
    const m = utskuren ? MM[q] : (iSko ? M[q] : 1) * (1 - k) * (1 - BORT[q]); TACK[q] = m;
    // (--utskuren: över en bakgrund B blir bildpunkten dealern gånger m plus B gånger skuggan där dealern inte täcker, alltså
    // täckningen 1 − (1 − m)·s och färgen dealerns gånger m genom täckningen; skuggan ensam är svart och delvis genomskinlig,
    // och det helt genomskinliga är svart, så att inget grönt blöder in när filmen läses mjukt mellan bildpunkterna)
    // (i skons område ingen skugga: där står scenens egen sko och låda; men på det som ligger plant, PLAN)
    // (där vårt kort ligger i hålet efter filmens: skuggan på filmens kort, SKUG, i ljus som en bildskärm blandar det)
    if (utskuren) { const a = 1 - (1 - m) * (iSko && !PLAN[q] ? 1 : s) * (rl && CA[q] > 0 && SKUG[q] < 1 ? Math.max(0, SKUG[q]) ** (1 / 2.2) : 1), o4 = q * 4; if (a < 0.5 / 255) { bild[o4] = bild[o4 + 1] = bild[o4 + 2] = bild[o4 + 3] = 0; continue; }
      const f = m / a; bild[o4] = Math.round(D[o] * f); bild[o4 + 1] = Math.round(D[o + 1] * f); bild[o4 + 2] = Math.round(D[o + 2] * f); bild[o4 + 3] = Math.round(a * 255); continue; }
    bild[o] = D[o] * m + br * (1 - m); bild[o + 1] = D[o + 1] * m + bg * (1 - m); bild[o + 2] = D[o + 2] * m + bb * (1 - m); }

  // (spärren mot hål: från det tydligt gröna, bildens kant, skons område och det borttagna kortet genom allt genomskinligt och
  // allt som nyckeln räknade som grönt: filten i djup skugga där armen möter den, (1, 16, 0), är genomskinlig men skild från den
  // öppna filten av dealerns mjuka kant, och är ingen öppning i honom)
  { let n = 0, hal = 0, x0 = W, y0 = H, x1 = -1, y1 = -1; NAD.fill(0);
    for (let q = 0; q < WH; q++) { if (TACK[q] >= 0.5) continue; const o = q * 3, x = q % W, y = q / W | 0;
      if (f[o + 1] - Math.max(f[o], f[o + 2]) >= 0.5 * (BORD[q] ? rn : ru) || !x || !y || x === W - 1 || y === H - 1 || (P2 && SKO[q]) || BORT[q] > 0) { NAD[q] = 1; KO[n++] = q; } }
    while (n) { const q = KO[--n], x = q % W; for (const p of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (p >= 0 && p < WH && !NAD[p] && (TACK[p] < 0.5 || K[p] > 0)) { NAD[p] = 1; KO[n++] = p; } }
    for (let q = 0; q < WH; q++) if (TACK[q] < 0.5 && !NAD[q]) { hal++; const x = q % W, y = q / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (hal > HAL_GRANS) halRutor.push(`ruta ${nr}: ${hal} bildpunkter mellan (${x0}, ${y0}) och (${x1}, ${y1})`); }
  nr++; antal++; if (!kod.stdin.write(bild)) await once(kod.stdin, 'drain');
}
} catch (e) { kod.stdin.destroy(); kod.kill(); await klar; rmSync(mal, {force: true}); throw e; }
kod.stdin.end(); const [slut] = await klar; if (slut !== 0) throw Error('FFmpeg kunde inte skriva filmen.');
if (halRutor.length) { rmSync(mal, {force: true}); throw Error(`${path.basename(en)}: dealern har hål, genomskinligt inne i honom som inte hänger ihop med skärmens gröna, i ${halRutor.length} rutor; filmen blev inte färdig:\n  ${halRutor.join('\n  ')}`); }
if (kortsparFil && rorelse) { const sist = kort[kort.length - 1], k = sist && framat0(sist);
  writeFileSync(kortsparFil, JSON.stringify({film: path.basename(mal), rutor: antal, bild: [W, H], fps: takt, valorRitad: utskuren ? null : valor, kort: spar,
    vila: k ? {horn: andelar(k), c: k.c, l: k.l, n: k.n} : null})); }
if (utskuren) console.log(JSON.stringify({rutor: antal, bild: [W, H], fil: path.basename(mal), efterarbete: UTSKUREN}));
else console.log(`${antal} rutor lagda på ${platta}: ${mal} (det gröna mätt på filten och i bakgrunden genom livebordets kamera)${rorelse ? `, kortet ${valor} ritat efter ${path.basename(dockFil!)}` : ''}`);
}
