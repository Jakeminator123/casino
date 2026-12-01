// Armarna över bordets kant, mätta på dockan som visas: hur mycket luft underarmens hud har över filten och rullen längs
// kanten i varje ruta (Jakobs regel, domen/DOMAR.md: armarna går aldrig genom bordets kant). Editorn rättar inget: armbågen
// läggs över bordet där rörelsen görs (dockan/verktyg/lyft/armen.ts armbagensVag, med samma bord och samma tjocklek på
// underarmen), och här står bara talen, så att det som spelas är rörelsen som den är. (Till 2026-11-30 vreds armbågen här
// ruta för ruta kring linjen axel–handled tills underarmen gick fri; för en kropp med andra mått än grunddockans vreds den åt
// fel håll, in i bålen, och hoppade tillbaka på en ruta.)
// Här mäts också kroppens mått för spärren i kroppens-granser.ts (matKropp), på samma sätt.
import * as T from 'three';
import {CARD} from '../../standarden/space.ts';
import {qexp, qrot, type Foljd, type Frame, type V3} from './rorelse.ts';
import {balensAxlar, iBalensAxlar, skivan, type Arm, type Bord, type Kroppsmatt} from './kroppens-granser.ts';

/**
 * luft: minsta luft under underarmen över bordet (meter). handen: den del av underarmen närmast handleden som får ligga
 * på filten (handen vilar där). Rörelserna byggs med samma tal (lyft-till-docka.ts kantFor).
 */
export const ARMAR = {luft: 0.01, handen: 0.2};
export type Kropp = {pose(f: Frame, hip: number[]): void; bone(name: string): T.Vector3; hud: T.SkinnedMesh};
const SIDOR = [['R', 'Right'], ['L', 'Left']] as const;

/** Det ben som väger tyngst för varje punkt på huden (index i skelettets benlista). */
function tyngstaBen(m: T.SkinnedMesh): Int32Array {
  const idx = m.geometry.attributes.skinIndex, vikt = m.geometry.attributes.skinWeight, ut = new Int32Array(idx.count).fill(-1);
  for (let i = 0; i < idx.count; i++) { let bv = 0; for (let j = 0; j < 4; j++) { const w = vikt.getComponent(i, j); if (w > bv) { bv = w; ut[i] = idx.getComponent(i, j); } } }
  return ut;
}
/** Avstånd från den ritade fingertoppshuden till det plana kortet, i millimeter. */
export function matKortgrepp(m: T.SkinnedMesh) {
  const ben = tyngstaBen(m), fingrar = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
  const horn = fingrar.map(f => {
    const b = m.skeleton.bones.findIndex(x => x.name.endsWith('LeftHand' + f + '3'));
    return b < 0 ? [] : Array.from(ben.keys()).filter(i => ben[i] === b);
  });
  return (card: Frame['card']) => {
    const c = new T.Vector3().fromArray(card.c), n = new T.Vector3().fromArray(card.n).normalize();
    const lang = new T.Vector3().fromArray(card.l).normalize(), tvar = new T.Vector3().crossVectors(n, lang).normalize();
    const p = new T.Vector3();
    m.updateWorldMatrix(true, false);
    m.skeleton.update();
    return Object.fromEntries(fingrar.map((finger, f) => {
      let gap = Infinity, sida = 0;
      for (const i of horn[f]) {
        m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).sub(c);
        const djup = p.dot(n), d = Math.hypot(Math.max(0, Math.abs(djup) - CARD.thickness / 2),
          Math.max(0, Math.abs(p.dot(lang)) - CARD.height / 2), Math.max(0, Math.abs(p.dot(tvar)) - CARD.width / 2));
        if (d < gap) { gap = d; sida = djup; }
      }
      return [finger, {gapMm: Number.isFinite(gap) ? Math.round(gap * 10000) / 10 : null, sidaMm: Math.round(sida * 10000) / 10}];
    }));
  };
}
/**
 * Ett bens tjocklek (radie i meter) i tio fack längs det, från leden `E` (0) till leden `W` (1), mätt på huden som den
 * sitter nu: den hud vars tyngsta ben är ett av `namn` (underarmen är ForeArm och, i dockor som har dem, vridbenen
 * ForeArmTwist1 och 2, som bär det mesta av dess hud).
 */
function fack(k: Kropp, namn: readonly string[], E: T.Vector3, W: T.Vector3): number[] {
  const m = k.hud, ben = new Set(namn.map(n => m.skeleton.bones.findIndex(b => b.name === n)).filter(i => i >= 0)), d = W.clone().sub(E), L = d.length();
  d.normalize(); m.skeleton.update();
  const tyngst = tyngstaBen(m), fack = new Array<number>(10).fill(0), p = new T.Vector3();
  for (let i = 0; i < tyngst.length; i++) {
    if (!ben.has(tyngst[i])) continue;
    m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld); const r = p.clone().sub(E), along = r.dot(d), s = along / L; if (s < 0 || s > 1) continue;
    const f = Math.min(9, Math.floor(s * 10)); fack[f] = Math.max(fack[f], r.sub(d.clone().multiplyScalar(along)).length());
  }
  const störst = Math.max(...fack); for (let f = 0; f < 10; f++) if (!fack[f]) fack[f] = störst; // tomma fack (ingen hud räknad dit): den tjockaste delen
  return fack;
}
/** Underarmens ben: ForeArm och vridbenen, där dockan har dem. */
const UNDERARM = (sida: 'Right' | 'Left') => [`${sida}ForeArm`, `${sida}ForeArmTwist1`, `${sida}ForeArmTwist2`];
/** Underarmens tjocklek (radie i meter) längs den, från armbågen (0) till handleden (1), mätt på huden som den sitter nu. */
function tjocklek(k: Kropp, sida: 'Right' | 'Left'): (s: number) => number {
  const f = fack(k, UNDERARM(sida), k.bone(`${sida}ForeArm`), k.bone(`${sida}Hand`));
  return s => f[Math.min(9, Math.max(0, Math.floor(s * 10)))];
}

/** Bålens ben (huden som hänger tyngst på dem är bålen) och huvudets (Head och benen under det, ansiktets). */
const BAL = new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'neck']);
/**
 * Bålens prov för hur skivorna följer axlarna (matKropp): axlarna lutade `luta` grader framåt och vridna `vrida` grader
 * kring lodlinjen genom höften, en vanlig ställning när han lägger ett kort långt ut.
 */
const BOJ = {luta: 12, vrida: 25};
/** Ställningen `f` lutad och vriden som en stel kropp kring höften (först framåt, sedan kring lodlinjen). */
function vridenKringHoften(f: Frame, hip: number[], luta: number, vrida: number): Frame {
  const a = qexp([luta * Math.PI / 180, 0, 0]), b = qexp([0, vrida * Math.PI / 180, 0]), rikt = (v: number[]) => qrot(b, qrot(a, v)), punkt = (v: number[]) => { const r = rikt([v[0] - hip[0], v[1] - hip[1], v[2] - hip[2]]); return [hip[0] + r[0], hip[1] + r[1], hip[2] + r[2]] as V3; };
  const lem = (l: Frame['R']) => ({...l, s: punkt(l.s), e: punkt(l.e), w: punkt(l.w), p: l.p.map(punkt)});
  return {...f, R: lem(f.R), L: lem(f.L), h: punkt(f.h), g: punkt(f.g), card: {...f.card, c: punkt(f.card.c), l: rikt(f.card.l), n: rikt(f.card.n)}};
}
/**
 * Kroppens mått för spärren (kroppens-granser.ts), mätta på huden en gång i ställningen `f`, i bålens egna axlar. Bålen: skivor
 * var 2 cm på höjden, från det lägsta till det högsta av huden som hänger på bålens ben; varje skiva har sin mitt
 * (mitt i dess utbredning) och sin radie åt 24 håll (den yttersta huden åt det hållet; tomma håll fylls från grannarna,
 * tomma skivor från närmaste skiva), och hur mycket den följer axlarna när ryggen böjs: huden i skivan ställd med
 * axlarna lutade och vridna kring höften (BOJ), mot där den skulle vara om den stod med höften och om den följde
 * axlarna. Huvudet: en kula kring huden på huvudets ben, med radien som medlet av dess tre halva mått. Armarna: modellens
 * axelleder, benlängderna och tjockleken längs överarmen och underarmen. Varje docka mäts för sig av samma kod.
 */
export function matKropp(k: Kropp, f: Frame, hip: number[]): Kroppsmatt {
  k.pose(f, hip); const m = k.hud; m.skeleton.update();
  const a = balensAxlar(f, hip), tyngst = tyngstaBen(m), ben = m.skeleton.bones, p = new T.Vector3();
  const iHuvudet = ben.map(b => { for (let x: T.Object3D | null = b; x; x = x.parent) if (x.name === 'Head') return true; return false; }), iBal = ben.map(b => BAL.has(b.name));
  const bal: V3[] = [], balHorn: number[] = [], huvud: V3[] = [];
  for (let i = 0; i < tyngst.length; i++) { const b = tyngst[i]; if (b < 0 || !(iBal[b] || iHuvudet[b])) continue;
    m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld); const q = iBalensAxlar(a, [p.x, p.y, p.z]); if (iBal[b]) { bal.push(q); balHorn.push(i); } else huvud.push(q); }
  const DY = 0.02, N = 24; let lagst = Infinity, hogst = -Infinity; for (const q of bal) { lagst = Math.min(lagst, q[1]); hogst = Math.max(hogst, q[1]); }
  const antal = Math.max(2, Math.ceil((hogst - lagst) / DY) + 1), lager: V3[][] = Array.from({length: antal}, () => []), lagerHorn: number[][] = Array.from({length: antal}, () => []);
  bal.forEach((q, j) => { const l = Math.min(antal - 1, Math.round((q[1] - lagst) / DY)); lager[l].push(q); lagerHorn[l].push(balHorn[j]); });
  const skivor = lager.map(l => { if (!l.length) return null;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const q of l) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = new Array<number>(N).fill(0);
    for (const q of l) { const j = ((Math.round(Math.atan2(q[2] - z, q[0] - x) / (2 * Math.PI) * N) % N) + N) % N; r[j] = Math.max(r[j], Math.hypot(q[0] - x, q[2] - z)); }
    const har = r.map((v, j) => v > 0 ? j : -1).filter(j => j >= 0);
    const fylld = r.map((v, j) => { if (v > 0) return v; const fore = [...har].reverse().find(i => i < j) ?? har[har.length - 1] - N, efter = har.find(i => i > j) ?? har[0] + N;
      const rf = r[(fore + N) % N], re = r[efter % N]; return rf + (re - rf) * (j - fore) / (efter - fore); });
    return {x, z, r: fylld}; });
  const finns = skivor.map((s, i) => s ? i : -1).filter(i => i >= 0);
  const hela = skivor.map((s, i) => s ?? skivor[finns.reduce((b, j) => Math.abs(j - i) < Math.abs(b - i) ? j : b, finns[0])]!);
  let lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const q of huvud) { lo = lo.map((v, i) => Math.min(v, q[i])) as V3; hi = hi.map((v, i) => Math.max(v, q[i])) as V3; }
  const armar = Object.fromEntries(SIDOR.map(([s, namn]) => { const S = k.bone(`${namn}Arm`), E = k.bone(`${namn}ForeArm`), W = k.bone(`${namn}Hand`);
    return [s, {axel: iBalensAxlar(a, [S.x, S.y, S.z]), over: S.distanceTo(E), under: E.distanceTo(W), tjockOver: fack(k, [`${namn}Arm`], S, E), tjockUnder: fack(k, UNDERARM(namn), E, W)} as Arm]; })) as Record<'R' | 'L', Arm>;
  // Hur mycket varje skiva följer axlarna: skivans hud i provet mot där den stod (med höften, som står still) och där den
  // vore om den följde axlarna. En skiva utan hud eller där de två ligger för nära varandra får grannarnas.
  const vilaVarld = (i: number) => m.getVertexPosition(i, new T.Vector3()).applyMatrix4(m.matrixWorld), medel = (h: number[], las: (i: number) => T.Vector3) => h.reduce((s, i) => s.add(las(i)), new T.Vector3()).multiplyScalar(1 / h.length);
  const fore = lagerHorn.map(h => h.length ? medel(h, vilaVarld) : null), prov = vridenKringHoften(f, hip, BOJ.luta, BOJ.vrida), b = balensAxlar(prov, hip);
  k.pose(prov, hip); m.skeleton.update();
  const folj = lagerHorn.map((h, l) => { const P = fore[l]; if (!P) return null; const q = iBalensAxlar(a, [P.x, P.y, P.z]), S = new T.Vector3(...b.o).addScaledVector(new T.Vector3(...b.x), q[0]).addScaledVector(new T.Vector3(...b.y), q[1]).addScaledVector(new T.Vector3(...b.z), q[2]);
    const nu = medel(h, vilaVarld), d = S.clone().sub(P); return d.length() < 0.005 ? null : Math.max(0, Math.min(1, nu.sub(P).dot(d) / d.lengthSq())); });
  const harFolj = folj.map((s, i) => s === null ? -1 : i).filter(i => i >= 0), fylldFolj = folj.map((s, i) => s ?? (harFolj.length ? folj[harFolj.reduce((x, j) => Math.abs(j - i) < Math.abs(x - i) ? j : x, harFolj[0])]! : 1));
  k.pose(f, hip);
  return {bal: {y0: lagst, dy: DY, skivor: hela, folj: fylldFolj.map(s => Math.round(s * 1000) / 1000)}, huvud: {c: lo.map((v, i) => (v + hi[i]) / 2) as V3, r: ((hi[0] - lo[0]) + (hi[1] - lo[1]) + (hi[2] - lo[2])) / 6}, armar, vila: a};
}

/**
 * Minsta luft under underarmen från armbågen E till handleden W där den är över bordet: över filten, och över rullen längs
 * kanten mot dealern, som står LIVE.rail.above över filten (kroppens-granser.ts skivan); Infinity om den inte är över bordet.
 */
function luftUnder(E: T.Vector3, W: T.Vector3, r: (s: number) => number, bord: Bord): number {
  let minst = Infinity; const P = new T.Vector3();
  for (let k = 0; k <= 24; k++) { const s = k / 24 * (1 - ARMAR.handen); P.copy(E).lerp(W, s); const y = skivan(bord, P.x, P.z); if (y === null) continue; minst = Math.min(minst, P.y - r(s) - y); }
  return minst;
}
/**
 * Armarna över bordet genom hela följden, som den är: minsta luft under varje underarm (millimeter, negativ: genom bordet),
 * hur många rutor den går genom bordet och hur många den har mindre än ARMAR.luft. Ändrar ingenting.
 */
export function armarOverBordet(f: Foljd, k: Kropp, bord: Bord) {
  k.pose(f.frames[0], f.hip);
  const r = {R: tjocklek(k, 'Right'), L: tjocklek(k, 'Left')};
  const luft = f.frames.map(frame => { k.pose(frame, f.hip); return Object.fromEntries(SIDOR.map(([s, namn]) => [s, luftUnder(k.bone(`${namn}ForeArm`), k.bone(`${namn}Hand`), r[s], bord)])) as Record<'R' | 'L', number>; });
  return Object.fromEntries(SIDOR.map(([s]) => { const l = luft.map(x => x[s]).filter(Number.isFinite);
    return [s, {minstMm: l.length ? Math.round(Math.min(...l) * 1000) : null, genomRutor: l.filter(x => x < 0).length, underLuftRutor: l.filter(x => x < ARMAR.luft - 0.0005).length}]; })) as Record<'R' | 'L', {minstMm: number | null; genomRutor: number; underLuftRutor: number}>;
}
