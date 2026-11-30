// En del av dockan/verktyg/lyft-till-docka.ts (överst där: vad verktyget gör och vilka delar som bor var): handen över filten
// och rullen vid dealerns kant (overFilten, overBordet, spärren iRullen), armbågen (armbagensVag, armbageVinkel) och bålen
// (iBalen, armIBalenAv). Bordet för underarmarna (kantFor) står i lyft-till-docka.ts vid vilan, VILAN, vars luft det läser.
import {add, cross, dot, length, mul, sub, unit, type Vec3} from '../../../standarden/space.ts';
import {LIVE, liveSee} from '../../../standarden/table-live.ts';
import {arm, turned} from '../../kropp/body.ts';
import type {Doll} from '../../kropp/doll.ts';
import {BALL, jamnVag, skivan, smooth, underarmLuft, type Kant} from '../../kropp/lyft.ts';
import {grad, lerp, mitt, punkter, rad, vinkel, type Hand, type Limb} from './smasaker.ts';
import {lagpass} from './jamningen.ts';

// ---- handen över filten och rullen ---------------------------------------------------------------------------------------
/**
 * Handens lägsta del över filten: handleden 18,5 mm (handflatans tjocklek under handleden), fingrarnas kulor 1,5 mm. Där en
 * del av handen är över rullen vid dealerns kant räknas den över rullen (bordetUnder), i alla rörelser (Jakob 2026-11-30:
 * "händerna [får] inte gå igenom dennes egna reling vid magen"): så ser varje rättning av en hand rullen, också i en giv och
 * en svans, där handen på väg hem går tillbaka över kanten. Bakom rullen räknas filtens plan, som förut.
 */
export const overFilten = (h: Hand) => Math.min(h.w[1] - 0.0185 - Math.max(0, bordetUnder(h.w)), ...punkter(h).map((p, k) => p[1] - BALL(k) - 0.0015 - Math.max(0, bordetUnder(p))));
/** Bordets överkant under en punkt (meter över filten): filten, och bakom dess kant mot dealern rullen (kropp/lyft.ts skivan). Bakom rullen finns inget bord. */
export const bordetUnder = (p: Vec3) => skivan({kantZ: LIVE.edge[2], skivaY: 0}, p[0], p[2]) ?? -Infinity;
/**
 * Handens lägsta del över bordet under den: som overFilten (med rullen vid dealerns kant), men bakom rullen finns inget
 * bord under handen. För vilan och rörelserna som börjar eller slutar i den.
 */
export const overBordet = (h: Hand) => Math.min(h.w[1] - 0.0185 - bordetUnder(h.w), ...punkter(h).map((p, k) => p[1] - BALL(k) - 0.0015 - bordetUnder(p)));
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
 * Bordet som armbågen räknades mot till 2026-11-30 (underarmens radie ur dockans form, 4 mm luft över filtens kantlinje,
 * utan rullen): bara för armbageVinkelForr, som händerna i en giv står efter.
 */
export const kantForr = (doll: Doll): Kant => ({z: LIVE.edge[2], y: 0, radie: Array.from({length: 10}, (_, i) => doll.shape.forearmRadius[0] + (doll.shape.forearmRadius[1] - doll.shape.forearmRadius[0]) * i / 9), luft: 0.004, handen: 0.3, rulle: false});
/** Hur mycket handen står från underarmen (grader). */
export const handled = (e: Vec3, h: Hand) => grad(vinkel(sub(h.w, e), sub(punkter(h)[9], h.w)));
/** Riktningen rakt nedåt vinkelrätt mot linjen axel–handled: där armbågens vinkel räknas från. */
export const lodratt = (line: Vec3): Vec3 => { const d = sub([0, -1, 0], mul(line, -line[1])); return length(d) > 1e-6 ? unit(d) : [0, 0, 1]; };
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
export function armKostnader(s: Vec3, w: Vec3, fram: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}, steg = VAG.steg): {e: Vec3; kost: number}[] {
  const balen = bal ? balenI(bal.R, bal.L, bal.hip, doll) : undefined;
  const G = Math.round(360 / steg), lagen = Array.from({length: G}, (_, g) => { const e = armbageSvang(s, w, rad(g * steg), doll), luft = underarmLuft(e, w, kant);
    const v = bal ? armbageUt(bal, s, e, w) : 0, utom = Math.max(0, TAL.axeln.inom[0] - v, v - TAL.axeln.inom[1]);
    return {e, inne: bal ? armIBalenAv(bal.R, bal.L, bal.hip, s, e, w, doll, balen) : -Infinity,
      kost: TAL.genom * Math.max(0, -luft) / 0.01 + TAL.luft * Math.max(0, kant.luft - Math.max(0, luft)) / 0.01 + (Math.max(0, grad(vinkel(sub(w, e), fram)) - TAL.handled.fri) / TAL.handled.per) ** 2 + (utom / TAL.axeln.per) ** 2}; });
  const minst = Math.min(...lagen.map(x => x.inne)), fritt = minst <= TAL.balenFri ? TAL.balenFri : minst + TAL.balenLika;
  return lagen.map(x => ({e: x.e, kost: x.kost + TAL.balen * Math.max(0, x.inne - fritt) / 0.01}));
}
/** Hur långt armbågen `e` är från målet `mal` i livebordets bild (bildpunkter; millimeter där bilden inte ser dem), som kostnad: 25 bildpunkter kostar 1. */
export const franMalet = (e: Vec3, mal: Vec3) => { const M = liveSee(mal), P = liveSee(e), px = M && P ? Math.hypot(P.x - M.x, P.y - M.y) : length(sub(e, mal)) * 1000; return (px / 25) ** 2; };
/**
 * Armbågen där filmen har den, i en ensam ruta (ett ankare): av de lägen dockans ben ger för axeln `s` och handen `h` (en
 * cirkel kring linjen axel–handled) det som i livebordets bild ligger närmast `mal` (lyftets armbåge; i vilan väntans), med
 * armen utanför bålen, underarmen över bordets kant och handen högst 40 grader från underarmen så långt det går
 * (armKostnader). Dockans axlar sitter inte där dealerns gör, så där filmens armbåge skulle ligga i dockans bål väljs det
 * närmaste läget utanför den. Vinkeln från lodrätt nedåt (armbageSvang). En rörelses rutor väljs ihop, armbagensVag.
 */
export function armbageVinkel(s: Vec3, h: Hand, mal: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}): number {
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
export function armbageVinkelForr(s: Vec3, h: Hand, mal: Vec3, doll: Doll, kant: Kant, bal?: {R: Vec3; L: Vec3; hip: Vec3}): number {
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
export const VAG = {steg: 3, lugn: 6, jamnad: 2.5, onskan: 0.03};
/** En arm i en ruta för armbagensVag: axeln, handleden, handens riktning, bålen i rutan, och vad ett läge kostar utöver kroppen (hur långt det är från det filmen eller rörelsen vill). */
type Armruta = {s: Vec3; w: Vec3; fram: Vec3; bal?: {R: Vec3; L: Vec3; hip: Vec3}; vill: (e: Vec3) => number};
/** En vinkel lagd inom ett halvt varv från `nara`. */
export const naraVinkel = (v: number, nara: number) => v + 2 * Math.PI * Math.round((nara - v) / (2 * Math.PI));
/**
 * Armbågens vinkel kring linjen axel–handled i varje ruta (från lodrätt nedåt, armbageSvang): den väg genom rutorna som
 * kostar minst av det rutorna vill (`vill`), kroppen (armKostnader) och farten mellan två rutor (kropp/lyft.ts jamnVag),
 * jämnad. `fast`: vinkeln i första och sista rutan när de är ankare; vägen börjar och slutar då exakt där. För vilken kropp
 * som helst följer armbågen så sin förra ruta, och ett läge i bålen eller genom bordet väljs bara där inget annat finns.
 */
export function armbagensVag(rutor: Armruta[], doll: Doll, kant: Kant, fast: {forsta?: number; sista?: number} = {}): number[] {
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
